// ============================================================
//  V0 — THE MESSY STARTING POINT
//
//  Code smells present:
//    • Global mutable state everywhere
//    • Duplicated discount logic
//    • Magic numbers / magic strings
//    • Long functions doing too many things
//    • Inconsistent naming (camelCase / snake_case / abbreviations)
//    • Dead code (unused variables and functions)
//    • Console.log used for "notifications" — tight coupling
//    • No separation of concerns at all
// ============================================================

var cart = [];
var usr = { name: "John", email: "john@mail.com", vip: false };
var notif_list = [];
var temp = 0; // unused

// add product to cart
function add(n, p, q, c) {
  // n = name, p = price, q = quantity, c = category
  var found = false;
  for (var i = 0; i < cart.length; i++) {
    if (cart[i].n == n) {
      cart[i].q = cart[i].q + q;
      found = true;
    }
  }
  if (found == false) {
    cart.push({ n: n, p: p, q: q, c: c });
  }
  // notify
  console.log("NOTIFICATION: " + n + " was added to cart");
  for (var i = 0; i < notif_list.length; i++) {
    console.log("Notifying: " + notif_list[i]);
  }
}

function remove(n) {
  var newCart = [];
  for (var i = 0; i < cart.length; i++) {
    if (cart[i].n != n) {
      newCart.push(cart[i]);
    }
  }
  cart = newCart;
  console.log("NOTIFICATION: " + n + " removed from cart");
}

// calculate total with discount — copy-pasted logic everywhere
function getTotal() {
  var t = 0;
  for (var i = 0; i < cart.length; i++) {
    var item_total = cart[i].p * cart[i].q;
    t = t + item_total;
  }

  // discount logic duplicated and hardcoded
  if (usr.vip == true) {
    t = t - t * 0.2; // 20% VIP discount
    console.log("VIP discount applied: 20%");
  } else if (t > 100) {
    t = t - t * 0.1; // 10% bulk discount
    console.log("Bulk discount applied: 10%");
  } else if (t > 50) {
    t = t - 5; // flat $5 off
    console.log("$5 discount applied");
  }

  return t;
}

// print receipt — way too long, duplicates discount calc
function printReceipt() {
  console.log("====== RECEIPT ======");
  console.log("Customer: " + usr.name);
  var t = 0;
  for (var i = 0; i < cart.length; i++) {
    var item_total = cart[i].p * cart[i].q;
    console.log(cart[i].n + " x" + cart[i].q + " @ $" + cart[i].p + " = $" + item_total.toFixed(2));
    t = t + item_total;
  }

  // DUPLICATED discount logic (same as getTotal)
  var disc = "";
  if (usr.vip == true) {
    t = t - t * 0.2;
    disc = "VIP 20%";
  } else if (t > 100) {
    t = t - t * 0.1;
    disc = "Bulk 10%";
  } else if (t > 50) {
    t = t - 5;
    disc = "$5 off";
  }

  if (disc) console.log("Discount: " + disc);
  console.log("TOTAL: $" + t.toFixed(2));
  console.log("=====================");
}

// dead code — never called
function calcTax(amount) {
  return amount * 0.15;
}
function doSomething() {
  var x = 42;
  return x;
}

// price drop notification — tightly coupled
function dropPrice(n, newP) {
  for (var i = 0; i < cart.length; i++) {
    if (cart[i].n == n) {
      var oldP = cart[i].p;
      cart[i].p = newP;
      console.log("PRICE DROP: " + n + " went from $" + oldP + " to $" + newP);
      // hardcoded email notification
      console.log("Sending email to " + usr.email + ": Price dropped on " + n + "!");
    }
  }
}

// ── Demo ────────────────────────────────────────
console.log("=== V0: Messy Shopping Cart ===\n");

add("Laptop", 999.99, 1, "electronics");
add("Phone Case", 15.99, 3, "accessories");
add("USB Cable", 8.50, 2, "accessories");

printReceipt();

console.log("\nDropping price on Laptop:");
dropPrice("Laptop", 799.99);

printReceipt();

remove("USB Cable");
console.log("\nAfter removing USB Cable:");
printReceipt();
