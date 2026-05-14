# Refactoring Summary Report

## Overview

This project takes an intentionally messy shopping cart (`v0_messy.js`) through
three refactoring iterations, ending with a clean, pattern-driven architecture
(`v3_patterns.js`). Each version stays runnable — nothing was broken between
steps.

---

## Iteration Log

### V0 → V1: Extract Methods, Rename, Remove Dead Code

**Code smells identified in V0:**

- Cryptic one-letter parameter names (`n`, `p`, `q`, `c`)
- `var` everywhere with function-scoped hoisting risks
- Loose equality (`==` instead of `===`)
- Two separate copies of the discount if/else chain (in `getTotal` and
  `printReceipt`)
- Dead functions (`calcTax`, `doSomething`) and an unused `temp` variable
- Manual `for` loops where `.find`, `.filter`, `.reduce` would be clearer
- Notification logic embedded directly inside `add()` and `dropPrice()`

**What changed:**

- Renamed every variable and parameter to be self-documenting
- Replaced `var` with `const`/`let`
- Deleted all dead code
- Extracted `calcLineTotal()`, `calcSubtotal()`, and `applyDiscount()` so the
  discount logic exists in exactly one place
- Switched to strict equality and array higher-order methods

### V1 → V2: Modular Architecture

**Remaining smells in V1:**

- All state was still global (`let cart`, `const customer`)
- Functions operated on the global array by side-effect
- No separation of concerns — cart logic, discount logic, and display logic
  were interleaved

**What changed:**

- Encapsulated cart state inside a `createCart()` closure (Module pattern) so
  nothing leaks to the global scope
- Split code into three distinct units: `Cart` (state), `DiscountCalculator`
  (pure computation), `ReceiptPrinter` (presentation)
- Products became frozen objects — immutable once created
- Added a standalone `notify()` function to start separating notification
  concerns

### V2 → V3: Design Patterns (Strategy + Observer + Builder)

**Strategy Pattern — Discount Calculation**

The V2 discount calculator was a pure function but still used a rigid if/else
chain. Adding a new rule (e.g. "seasonal 15%") meant editing that chain and
risking regressions. V3 replaces it with a `DiscountEngine` that holds an
ordered list of strategy objects. Each strategy has `isApplicable()` and
`apply()` — the engine picks the first match. Adding a new discount is now one
small object; nothing existing is modified (Open/Closed Principle).

**Observer Pattern — Event-Driven Notifications**

In V0–V2, notification logic was hardcoded inside cart operations. V3 introduces
an `EventEmitter` that the `Cart` emits events through (`item:added`,
`item:removed`, `price:dropped`, `cart:cleared`). Listeners subscribe
independently: a logger, an email notifier, and an analytics tracker all react
to the same events without the cart knowing they exist. Adding push
notifications tomorrow means writing one new listener — zero changes to the
cart.

**Builder Pattern — Product Construction**

V0–V2 created products via positional arguments (`createProduct("Laptop",
999.99, 1, "electronics")`), which became unreadable with optional fields like
`brand` and `weight`. V3's `ProductBuilder` uses a fluent chain:
`product("Laptop").price(999.99).brand("TechPro").build()`. It validates
each field at the point of assignment (negative prices, non-integer quantities)
and applies sensible defaults, catching errors before they reach the cart.

---

## Clean Code Principles Followed

| Principle                   | How it shows up in V3                                    |
| --------------------------- | -------------------------------------------------------- |
| Single Responsibility       | Cart, DiscountEngine, ReceiptPrinter, EventEmitter each do one thing |
| Open/Closed                 | New discounts are added without modifying DiscountEngine  |
| Don't Repeat Yourself       | Discount logic exists in one place; V0 had it in two     |
| Encapsulation               | Cart state is private (`#items`); no external mutation    |
| Immutability                | Built products are `Object.freeze`d                      |
| Dependency Injection        | Cart receives its EventEmitter; ReceiptPrinter receives its DiscountEngine |
| Meaningful Names            | Every variable, method, and class name reads as English   |

---

## How Patterns Improved the Design

1. **Extensibility** — Adding a "coupon code" discount, a "Slack notifier", or
   a "gift wrap" product field each require writing one new, isolated piece of
   code. Nothing existing is edited.

2. **Testability** — Every module can be tested in isolation by injecting stubs.
   The test suite has 22 focused assertions that run without any I/O.

3. **Readability** — The demo in V3 reads almost like a user story: "create
   events, create discounts, wire cart, attach listeners, build products, add to
   cart, print receipt."

4. **Maintainability** — A bug in discount calculation can only live inside a
   strategy object. A broken notification can only live inside a listener. The
   blast radius of any change is contained.
