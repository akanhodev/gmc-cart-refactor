// ============================================================
//  V2 — MODULAR ARCHITECTURE
//
//  Changes from V1:
//    ✓ Eliminated all global mutable state
//    ✓ Encapsulated cart state inside a Cart module (closure)
//    ✓ Separated concerns: Cart, DiscountCalculator, ReceiptPrinter
//    ✓ Made DiscountCalculator a pure function (no side-effects)
//    ✓ Isolated notification stubs from business logic
//    ✓ Each module has a single responsibility
//
//  Still improvable:
//    • Discount rules are still an if/else chain → Strategy pattern
//    • Notifications are fire-and-forget calls → Observer pattern
//    • Product creation is just plain objects → Builder pattern
// ============================================================

// ── Product helper ──────────────────────────────

function createProduct(name, price, qty, category) {
  return Object.freeze({ name, price, qty, category });
}

// ── Discount Calculator (pure, no side-effects) ─

const DiscountCalculator = {
  calculate(subtotal, customer) {
    if (customer.isVip) {
      return { total: subtotal * 0.8, label: "VIP 20%", saved: subtotal * 0.2 };
    }
    if (subtotal > 100) {
      return { total: subtotal * 0.9, label: "Bulk 10%", saved: subtotal * 0.1 };
    }
    if (subtotal > 50) {
      return { total: subtotal - 5, label: "$5 off", saved: 5 };
    }
    return { total: subtotal, label: null, saved: 0 };
  },
};

// ── Cart Module (encapsulated state) ────────────

function createCart() {
  const items = [];

  return {
    add(product) {
      const existing = items.find((i) => i.name === product.name);
      if (existing) {
        // Replace with updated qty (products are frozen, so we rebuild).
        const idx = items.indexOf(existing);
        items[idx] = createProduct(
          existing.name,
          existing.price,
          existing.qty + product.qty,
          existing.category
        );
      } else {
        items.push(product);
      }
    },

    remove(name) {
      const idx = items.findIndex((i) => i.name === name);
      if (idx !== -1) items.splice(idx, 1);
    },

    updatePrice(name, newPrice) {
      const idx = items.findIndex((i) => i.name === name);
      if (idx === -1) return null;
      const old = items[idx];
      items[idx] = createProduct(old.name, newPrice, old.qty, old.category);
      return { oldPrice: old.price, newPrice };
    },

    clear() {
      items.length = 0;
    },

    getItems() {
      return [...items]; // defensive copy
    },

    getSubtotal() {
      return items.reduce((sum, i) => sum + i.price * i.qty, 0);
    },
  };
}

// ── Receipt Printer (presentation only) ─────────

const ReceiptPrinter = {
  print(cart, customer) {
    const items = cart.getItems();
    const subtotal = cart.getSubtotal();
    const discount = DiscountCalculator.calculate(subtotal, customer);

    console.log("====== RECEIPT ======");
    console.log(`Customer: ${customer.name}${customer.isVip ? " ⭐ VIP" : ""}`);

    for (const item of items) {
      const line = item.price * item.qty;
      console.log(`  ${item.name} x${item.qty} @ $${item.price} = $${line.toFixed(2)}`);
    }

    console.log(`  Subtotal: $${subtotal.toFixed(2)}`);
    if (discount.label) {
      console.log(`  Discount: ${discount.label} (-$${discount.saved.toFixed(2)})`);
    }
    console.log(`  TOTAL:    $${discount.total.toFixed(2)}`);
    console.log("=====================");
  },
};

// ── Notification stub ───────────────────────────

function notify(message) {
  console.log(`  📬 ${message}`);
}

// ── Demo ────────────────────────────────────────

console.log("=== V2: Modular Architecture ===\n");

const customer = { name: "John", email: "john@mail.com", isVip: false };
const cart = createCart();

cart.add(createProduct("Laptop", 999.99, 1, "electronics"));
cart.add(createProduct("Phone Case", 15.99, 3, "accessories"));
cart.add(createProduct("USB Cable", 8.50, 2, "accessories"));
notify("3 products added to cart");

ReceiptPrinter.print(cart, customer);

console.log("\nDropping price on Laptop:");
const change = cart.updatePrice("Laptop", 799.99);
if (change) notify(`Laptop: $${change.oldPrice} → $${change.newPrice}`);

ReceiptPrinter.print(cart, customer);

cart.remove("USB Cable");
notify("USB Cable removed");

console.log("\nFinal receipt:");
ReceiptPrinter.print(cart, customer);
