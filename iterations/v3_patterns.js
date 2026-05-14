// ============================================================
//  V3 — DESIGN PATTERNS: Strategy + Observer + Builder
//
//  Changes from V2:
//    ✓ STRATEGY PATTERN — Discount calculation is now a swappable
//      strategy object. Adding "seasonal 15%" or "coupon $10 off"
//      means writing one small object, not editing an if/else chain.
//    ✓ OBSERVER PATTERN — An EventEmitter decouples the cart from
//      notification logic. Listeners subscribe to events like
//      "item:added" or "price:dropped"; the cart never knows who
//      is listening or how many listeners there are.
//    ✓ BUILDER PATTERN — ProductBuilder lets callers construct
//      complex Product objects step-by-step with validation,
//      optional fields, and defaults — without a 6-argument
//      constructor.
//    ✓ All modules are fully testable in isolation.
// ============================================================

// ─────────────────────────────────────────────────
//  OBSERVER PATTERN — EventEmitter
// ─────────────────────────────────────────────────

class EventEmitter {
  #listeners = new Map();

  on(event, fn) {
    if (!this.#listeners.has(event)) this.#listeners.set(event, new Set());
    this.#listeners.get(event).add(fn);
    return () => this.#listeners.get(event).delete(fn); // unsubscribe
  }

  emit(event, payload) {
    for (const fn of this.#listeners.get(event) ?? []) {
      try { fn(payload); } catch (e) { console.error(`[EventEmitter] ${event}:`, e); }
    }
  }
}

// ─────────────────────────────────────────────────
//  STRATEGY PATTERN — Discount Strategies
// ─────────────────────────────────────────────────

// Each strategy is a plain object with { name, isApplicable, apply }.
// The engine picks the FIRST applicable strategy in priority order.

const VipDiscount = {
  name: "VIP 20%",
  isApplicable: (_subtotal, customer) => customer.isVip === true,
  apply: (subtotal) => ({ total: subtotal * 0.8, saved: subtotal * 0.2 }),
};

const BulkDiscount = {
  name: "Bulk 10%",
  isApplicable: (subtotal) => subtotal > 100,
  apply: (subtotal) => ({ total: subtotal * 0.9, saved: subtotal * 0.1 }),
};

const FlatFiveDiscount = {
  name: "$5 off",
  isApplicable: (subtotal) => subtotal > 50,
  apply: (subtotal) => ({ total: subtotal - 5, saved: 5 }),
};

const SeasonalDiscount = {
  name: "Seasonal 15%",
  isApplicable: (subtotal) => subtotal > 200,
  apply: (subtotal) => ({ total: subtotal * 0.85, saved: subtotal * 0.15 }),
};

const NoDiscount = {
  name: null,
  isApplicable: () => true, // always matches as fallback
  apply: (subtotal) => ({ total: subtotal, saved: 0 }),
};

class DiscountEngine {
  #strategies;

  /** @param {Array} strategies — ordered by priority (first match wins) */
  constructor(strategies = []) {
    this.#strategies = strategies;
  }

  addStrategy(strategy) {
    this.#strategies.push(strategy);
    return this;
  }

  calculate(subtotal, customer) {
    for (const s of this.#strategies) {
      if (s.isApplicable(subtotal, customer)) {
        const result = s.apply(subtotal);
        return { ...result, label: s.name };
      }
    }
    return { total: subtotal, saved: 0, label: null };
  }
}

// ─────────────────────────────────────────────────
//  BUILDER PATTERN — ProductBuilder
// ─────────────────────────────────────────────────

class ProductBuilder {
  #data = {};

  constructor(name) {
    if (!name) throw new Error("Product name is required");
    this.#data.name = name;
  }

  price(value) {
    if (value < 0) throw new Error("Price cannot be negative");
    this.#data.price = value;
    return this;
  }

  quantity(value) {
    if (!Number.isInteger(value) || value < 1) throw new Error("Quantity must be a positive integer");
    this.#data.qty = value;
    return this;
  }

  category(value) {
    this.#data.category = value;
    return this;
  }

  brand(value) {
    this.#data.brand = value;
    return this;
  }

  weight(kg) {
    this.#data.weight = kg;
    return this;
  }

  build() {
    // Defaults for optional fields
    const product = {
      qty: 1,
      category: "general",
      brand: null,
      weight: null,
      ...this.#data,
    };
    if (product.price == null) throw new Error(`Price is required for "${product.name}"`);
    return Object.freeze(product);
  }
}

// Convenience shorthand
function product(name) {
  return new ProductBuilder(name);
}

// ─────────────────────────────────────────────────
//  CART (emits events for Observer subscribers)
// ─────────────────────────────────────────────────

class Cart {
  #items = [];
  #events;

  constructor(eventEmitter) {
    this.#events = eventEmitter;
  }

  add(product) {
    const idx = this.#items.findIndex((i) => i.name === product.name);
    if (idx !== -1) {
      const old = this.#items[idx];
      this.#items[idx] = { ...old, qty: old.qty + product.qty };
    } else {
      this.#items.push({ ...product });
    }
    this.#events.emit("item:added", { product });
  }

  remove(name) {
    const idx = this.#items.findIndex((i) => i.name === name);
    if (idx === -1) return;
    const removed = this.#items.splice(idx, 1)[0];
    this.#events.emit("item:removed", { product: removed });
  }

  updatePrice(name, newPrice) {
    const idx = this.#items.findIndex((i) => i.name === name);
    if (idx === -1) return;
    const oldPrice = this.#items[idx].price;
    this.#items[idx] = { ...this.#items[idx], price: newPrice };
    this.#events.emit("price:dropped", { name, oldPrice, newPrice });
  }

  clear() {
    this.#items.length = 0;
    this.#events.emit("cart:cleared", {});
  }

  getItems()    { return [...this.#items]; }
  getSubtotal() { return this.#items.reduce((s, i) => s + i.price * i.qty, 0); }
  get size()    { return this.#items.length; }
}

// ─────────────────────────────────────────────────
//  RECEIPT PRINTER
// ─────────────────────────────────────────────────

class ReceiptPrinter {
  #discountEngine;

  constructor(discountEngine) {
    this.#discountEngine = discountEngine;
  }

  print(cart, customer) {
    const items    = cart.getItems();
    const subtotal = cart.getSubtotal();
    const discount = this.#discountEngine.calculate(subtotal, customer);

    const lines = [];
    lines.push("╔══════════════════════════════╗");
    lines.push("║         RECEIPT              ║");
    lines.push("╠══════════════════════════════╣");
    lines.push(`  Customer: ${customer.name}${customer.isVip ? " ⭐ VIP" : ""}`);
    lines.push("");

    for (const item of items) {
      const line = item.price * item.qty;
      const extra = item.brand ? ` [${item.brand}]` : "";
      lines.push(`  ${item.name}${extra} x${item.qty} @ $${item.price} = $${line.toFixed(2)}`);
    }

    lines.push("");
    lines.push(`  Subtotal: $${subtotal.toFixed(2)}`);
    if (discount.label) {
      lines.push(`  Discount: ${discount.label} (-$${discount.saved.toFixed(2)})`);
    }
    lines.push(`  TOTAL:    $${discount.total.toFixed(2)}`);
    lines.push("╚══════════════════════════════╝");

    console.log(lines.join("\n"));
    return discount; // return for testability
  }
}

// ─────────────────────────────────────────────────
//  NOTIFICATION LISTENERS (Observer subscribers)
// ─────────────────────────────────────────────────

function attachLoggerListeners(events) {
  events.on("item:added",   ({ product }) => console.log(`  📦 Added: ${product.name} (x${product.qty})`));
  events.on("item:removed", ({ product }) => console.log(`  🗑️  Removed: ${product.name}`));
  events.on("cart:cleared",  ()           => console.log(`  🧹 Cart cleared`));
}

function attachEmailListeners(events, customer) {
  events.on("price:dropped", ({ name, oldPrice, newPrice }) => {
    console.log(`  ✉️  Email → ${customer.email}: ${name} dropped from $${oldPrice} to $${newPrice}!`);
  });
}

function attachAnalyticsListeners(events) {
  const log = [];
  events.on("item:added",    (e) => log.push({ type: "add",    ...e }));
  events.on("item:removed",  (e) => log.push({ type: "remove", ...e }));
  events.on("price:dropped", (e) => log.push({ type: "price",  ...e }));
  return log; // exposed for inspection / testing
}

// ─────────────────────────────────────────────────
//  DEMO — everything wired together
// ─────────────────────────────────────────────────

console.log("=== V3: Strategy + Observer + Builder ===\n");

// 1. Create the event bus (Observer hub)
const events = new EventEmitter();

// 2. Create the discount engine with strategies in priority order (Strategy)
const discounts = new DiscountEngine([
  VipDiscount,
  SeasonalDiscount, // new! didn't exist in V0
  BulkDiscount,
  FlatFiveDiscount,
  NoDiscount,       // fallback
]);

// 3. Wire cart and receipt printer
const customer = { name: "John", email: "john@mail.com", isVip: false };
const cart     = new Cart(events);
const receipt  = new ReceiptPrinter(discounts);

// 4. Attach observers
attachLoggerListeners(events);
attachEmailListeners(events, customer);
const analyticsLog = attachAnalyticsListeners(events);

// 5. Build products with the Builder pattern
const laptop = product("Laptop")
  .price(999.99)
  .quantity(1)
  .category("electronics")
  .brand("TechPro")
  .weight(1.8)
  .build();

const phoneCase = product("Phone Case")
  .price(15.99)
  .quantity(3)
  .category("accessories")
  .build();

const usbCable = product("USB Cable")
  .price(8.50)
  .quantity(2)
  .category("accessories")
  .brand("CableCo")
  .build();

// 6. Use the cart
console.log("── Adding products ──\n");
cart.add(laptop);
cart.add(phoneCase);
cart.add(usbCable);

console.log("");
receipt.print(cart, customer);

console.log("\n── Dropping price on Laptop ──\n");
cart.updatePrice("Laptop", 799.99);

console.log("");
receipt.print(cart, customer);

console.log("\n── Removing USB Cable ──\n");
cart.remove("USB Cable");

console.log("");
receipt.print(cart, customer);

// 7. Show analytics log captured by the observer
console.log("\n── Analytics Log (captured by Observer) ──\n");
for (const entry of analyticsLog) {
  console.log(` ${JSON.stringify(entry)}`);
}

console.log(`\n  Total events captured: ${analyticsLog.length}`);

// ─────────────────────────────────────────────────
//  EXPORTS for testing (ignored when run directly)
// ─────────────────────────────────────────────────

export {
  EventEmitter,
  DiscountEngine,
  VipDiscount, BulkDiscount, FlatFiveDiscount, SeasonalDiscount, NoDiscount,
  ProductBuilder, product,
  Cart,
  ReceiptPrinter,
};
