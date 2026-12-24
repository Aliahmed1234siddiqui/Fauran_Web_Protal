import { describe, it, expect } from "vitest";
import { conflictsWithCart, cartVendorId, maxAddable } from "./cartRules.js";

const cart = { vendor: { _id: "v1" }, items: [{ product: { _id: "p1" }, quantity: 2 }] };

describe("one-vendor cart rule", () => {
  it("has no conflict for an empty cart", () => {
    expect(conflictsWithCart(null, "v2")).toBe(false);
    expect(conflictsWithCart({ vendor: "v1", items: [] }, "v2")).toBe(false);
  });
  it("allows the same vendor", () => {
    expect(conflictsWithCart(cart, "v1")).toBe(false);
  });
  it("flags another vendor", () => {
    expect(conflictsWithCart(cart, "v2")).toBe(true);
    expect(cartVendorId(cart)).toBe("v1");
  });
});

describe("maxAddable", () => {
  it("subtracts what is already in the cart", () => {
    expect(maxAddable({ _id: "p1", stock: 5 }, cart)).toBe(3);
    expect(maxAddable({ _id: "p2", stock: 5 }, cart)).toBe(5);
    expect(maxAddable({ _id: "p1", stock: 1 }, cart)).toBe(0);
  });
});
