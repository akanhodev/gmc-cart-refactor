// ============================================================
//  Test Suite — validates every pattern and module in V3
// ============================================================

import { strict as assert } from "node:assert";
import {
  EventEmitter,
  DiscountEngine,
  VipDiscount, BulkDiscount, FlatFiveDiscount, NoDiscount,
  ProductBuilder, product,
  Cart,
} from "../iterations/v3_patterns.js";

let passed = 0;
let failed = 0;

async function test(name, fn) {
  try {
    await fn();
    console.log(`  ✅  ${name}`);
    passed++;
  } catch (err) {
    console.log(`  ❌  ${name}`);
    console.log(`      ${err.message}`);
    failed++;
  }
}

console.log("\n╔══════════════════════════════════════════════╗");
console.log("║          Shopping Cart — Test Suite          ║");
console.log("╚══════════════════════════════════════════════╝\n");

// ── Builder Pattern ─────────────────────────────

console.log("── Builder Pattern: ProductBuilder ──");

await test("builds a product with all fields", () => {
  const p = product("Monitor")
    .price(299.99)
    .quantity(2)
    .category("electronics")
    .brand("ViewMax")
    .weight(4.5)
    .build();

  assert.equal(p.name, "Monitor");
  assert.equal(p.price, 299.99);
  assert.equal(p.qty, 2);
  assert.equal(p.brand, "ViewMax");
  assert.equal(p.weight, 4.5);
});

await test("applies defaults for optional fields", () => {
  const p = product("Pen").price(1.50).build();
  assert.equal(p.qty, 1);
  assert.equal(p.category, "general");
  assert.equal(p.brand, null);
});

await test("built product is frozen (immutable)", () => {
  const p = product("Pen").price(1).build();
  assert.throws(() => { p.price = 999; }, TypeError);
});

await test("rejects missing name", () => {
  assert.throws(() => product(""), /name is required/);
});

await test("rejects negative price", () => {
  assert.throws(() => product("X").price(-5), /cannot be negative/);
});

await test("rejects non-integer quantity", () => {
  assert.throws(() => product("X").price(1).quantity(2.5), /positive integer/);
});

await test("rejects missing price on build", () => {
  assert.throws(() => product("X").build(), /Price is required/);
});

// ── Observer Pattern ────────────────────────────

console.log("\n── Observer Pattern: EventEmitter ──");

await test("delivers events to subscribers", () => {
  const emitter = new EventEmitter();
  let received = null;
  emitter.on("test", (data) => { received = data; });
  emitter.emit("test", { x: 1 });
  assert.deepStrictEqual(received, { x: 1 });
});

await test("supports multiple listeners on same event", () => {
  const emitter = new EventEmitter();
  const calls = [];
  emitter.on("e", () => calls.push("a"));
  emitter.on("e", () => calls.push("b"));
  emitter.emit("e");
  assert.deepStrictEqual(calls, ["a", "b"]);
});

await test("unsubscribe stops delivery", () => {
  const emitter = new EventEmitter();
  let count = 0;
  const unsub = emitter.on("e", () => count++);
  emitter.emit("e");
  unsub();
  emitter.emit("e");
  assert.equal(count, 1);
});

await test("isolates listener errors", () => {
  const emitter = new EventEmitter();
  let secondRan = false;
  emitter.on("e", () => { throw new Error("boom"); });
  emitter.on("e", () => { secondRan = true; });
  emitter.emit("e"); // should not throw
  assert.equal(secondRan, true);
});

// ── Strategy Pattern ────────────────────────────

console.log("\n── Strategy Pattern: DiscountEngine ──");

await test("VIP gets 20% off", () => {
  const engine = new DiscountEngine([VipDiscount, NoDiscount]);
  const result = engine.calculate(100, { isVip: true });
  assert.equal(result.total, 80);
  assert.equal(result.label, "VIP 20%");
});

await test("Bulk 10% when subtotal > 100", () => {
  const engine = new DiscountEngine([BulkDiscount, NoDiscount]);
  const result = engine.calculate(200, { isVip: false });
  assert.equal(result.total, 180);
});

await test("Flat $5 off when subtotal > 50", () => {
  const engine = new DiscountEngine([FlatFiveDiscount, NoDiscount]);
  const result = engine.calculate(75, { isVip: false });
  assert.equal(result.total, 70);
});

await test("NoDiscount is the fallback", () => {
  const engine = new DiscountEngine([NoDiscount]);
  const result = engine.calculate(30, { isVip: false });
  assert.equal(result.total, 30);
  assert.equal(result.label, null);
});

await test("first applicable strategy wins (priority order)", () => {
  // VIP should win even though Bulk also applies
  const engine = new DiscountEngine([VipDiscount, BulkDiscount, NoDiscount]);
  const result = engine.calculate(200, { isVip: true });
  assert.equal(result.label, "VIP 20%");
});

await test("adding a strategy at runtime", () => {
  const custom = {
    name: "Half off!",
    isApplicable: () => true,
    apply: (s) => ({ total: s / 2, saved: s / 2 }),
  };
  const engine = new DiscountEngine([]).addStrategy(custom);
  const result = engine.calculate(100, {});
  assert.equal(result.total, 50);
});

// ── Cart + Observer integration ─────────────────

console.log("\n── Integration: Cart emits events ──");

await test("add emits item:added", () => {
  const events = new EventEmitter();
  const cart = new Cart(events);
  let emitted = null;
  events.on("item:added", (e) => { emitted = e; });

  const p = product("Book").price(12).build();
  cart.add(p);

  assert.equal(emitted.product.name, "Book");
  assert.equal(cart.size, 1);
});

await test("remove emits item:removed", () => {
  const events = new EventEmitter();
  const cart = new Cart(events);
  let emitted = null;
  events.on("item:removed", (e) => { emitted = e; });

  cart.add(product("Book").price(12).build());
  cart.remove("Book");

  assert.equal(emitted.product.name, "Book");
  assert.equal(cart.size, 0);
});

await test("updatePrice emits price:dropped", () => {
  const events = new EventEmitter();
  const cart = new Cart(events);
  let emitted = null;
  events.on("price:dropped", (e) => { emitted = e; });

  cart.add(product("Tablet").price(500).build());
  cart.updatePrice("Tablet", 399);

  assert.equal(emitted.oldPrice, 500);
  assert.equal(emitted.newPrice, 399);
  assert.equal(cart.getSubtotal(), 399);
});

await test("duplicate add merges quantity", () => {
  const events = new EventEmitter();
  const cart = new Cart(events);

  cart.add(product("Pen").price(2).quantity(3).build());
  cart.add(product("Pen").price(2).quantity(2).build());

  const items = cart.getItems();
  assert.equal(items.length, 1);
  assert.equal(items[0].qty, 5);
  assert.equal(cart.getSubtotal(), 10);
});

await test("clear empties the cart and emits", () => {
  const events = new EventEmitter();
  const cart = new Cart(events);
  let cleared = false;
  events.on("cart:cleared", () => { cleared = true; });

  cart.add(product("A").price(1).build());
  cart.add(product("B").price(2).build());
  cart.clear();

  assert.equal(cart.size, 0);
  assert.equal(cleared, true);
});

// ── Summary ─────────────────────────────────────

console.log("\n══════════════════════════════════════════════");
console.log(`  Results: ${passed} passed, ${failed} failed, ${passed + failed} total`);
console.log("══════════════════════════════════════════════\n");

process.exit(failed > 0 ? 1 : 0);
