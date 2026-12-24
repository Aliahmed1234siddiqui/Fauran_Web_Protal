import { describe, it, expect } from "vitest";
import { formatPKR, discountPercent, effectivePrice } from "./format.js";

describe("formatPKR", () => {
  it("formats whole rupees with separators", () => {
    expect(formatPKR(1250)).toBe("Rs 1,250");
    expect(formatPKR(0)).toBe("Rs 0");
    expect(formatPKR(1234567)).toBe("Rs 1,234,567");
  });
  it("keeps paisa only when present", () => {
    expect(formatPKR(99.5)).toBe("Rs 99.50");
  });
  it("is safe on bad input", () => {
    expect(formatPKR(undefined)).toBe("Rs 0");
    expect(formatPKR("abc")).toBe("Rs 0");
  });
});

describe("discounts", () => {
  it("computes percent and effective price like the server", () => {
    const p = { price: 200, discountPrice: 150 };
    expect(discountPercent(p)).toBe(25);
    expect(effectivePrice(p)).toBe(150);
  });
  it("ignores null or invalid discounts", () => {
    expect(discountPercent({ price: 100, discountPrice: null })).toBe(0);
    expect(discountPercent({ price: 100, discountPrice: 120 })).toBe(0);
    expect(effectivePrice({ price: 100, discountPrice: null })).toBe(100);
  });
});
