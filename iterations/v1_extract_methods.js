// ============================================================
//  V1 — EXTRACT METHODS, RENAME, REMOVE DEAD CODE
//
//  Changes from V0:
//    ✓ Renamed cryptic variables (n→name, p→price, q→qty, c→category)
//    ✓ Replaced `var` with `let`/`const`
//    ✓ Removed dead code (calcTax, doSomething, unused `temp`)
//    ✓ Extracted duplicated discount logic into `applyDiscount()`
//    ✓ Extracted subtotal calculation into `calcSubtotal()`
//    ✓ Used strict equality (=== instead of ==)
//    ✓ Used array methods (.find, .filter, .reduce) over manual loops
//    ✓ Consistent naming (camelCase throughout)
//
//  Still messy:
//    • Global state remains
//    • Notification logic still hardcoded in add/dropPrice
//    • Discount rules are a long if/else chain
//    • No way to build complex products
// ============================================================

let cart = [];
const customer = { name: "John", email: "john@mail.com", isVip: false };

// ── Extracted: subtotal for one item ────────────

function calcLineTotal(item) {
  return item.price * item.qty;
}

// ── Extracted: raw cart subtotal ─────────────────

function calcSubtotal() {
  return cart.reduce((sum, item) => sum + calcLineTotal(item), 0);
}

// ── Extracted: discount logic (single source of truth) ──

function applyDiscount(subtotal) {
  if (customer.isVip) {
    return { total: subtotal * 0.8, label: "VIP 20%" };
  }
  if (subtotal > 100) {
    return { total: subtotal * 0.9, label: "Bulk 10%" };
  }
  if (subtotal > 50) {
    return { total: subtotal - 5, label: "$5 off" };
  }
  return { total: subtotal, label: null };
}

// ── Cart operations ─────────────────────────────

function addItem(name, price, qty, category) {
  const existing = cart.find((item) => item.name === name);
  if (existing) {
    existing.qty += qty;
  } else {
    cart.push({ name, price, qty, category });
  }
  console.log(`NOTIFICATION: ${name} was added to cart`);
}

function removeItem(name) {
  cart = cart.filter((item) => item.name !== name);
  console.log(`NOTIFICATION: ${name} removed from cart`);
}

function clearCart() {
  cart = [];
}

function getTotal() {
  const subtotal = calcSubtotal();
  const { total, label } = applyDiscount(subtotal);
  if (label) console.log(`Discount applied: ${label}`);
  return total;
}

// ── Receipt (now calls shared helpers) ──────────

function printReceipt() {
  console.log("====== RECEIPT ======");
  console.log(`Customer: ${customer.name}`);

  for (const item of cart) {
    const lineTotal = calcLineTotal(item);
    console.log(`${item.name} x${item.qty} @ $${item.price} = $${lineTotal.toFixed(2)}`);
  }

  const subtotal = calcSubtotal();
  const { total, label } = applyDiscount(subtotal);

  if (label) console.log(`Discount: ${label}`);
  console.log(`TOTAL: $${total.toFixed(2)}`);
  console.log("=====================");
}

// ── Price drop (still tightly coupled) ──────────

function dropPrice(name, newPrice) {
  const item = cart.find((i) => i.name === name);
  if (!item) return;

  const oldPrice = item.price;
  item.price = newPrice;
  console.log(`PRICE DROP: ${name} $${oldPrice} → $${newPrice}`);
  console.log(`Sending email to ${customer.email}: Price dropped on ${name}!`);
}

// ── Demo ────────────────────────────────────────

console.log("=== V1: Extracted Methods & Renamed Variables ===\n");

addItem("Laptop", 999.99, 1, "electronics");
addItem("Phone Case", 15.99, 3, "accessories");
addItem("USB Cable", 8.50, 2, "accessories");

printReceipt();

console.log("\nDropping price on Laptop:");
dropPrice("Laptop", 799.99);

printReceipt();

removeItem("USB Cable");
console.log("\nAfter removing USB Cable:");
printReceipt();
