import { describe, expect, it } from "vitest";
import { normalizeCatalog } from "./catalog.js";

describe("normalizeCatalog", () => {
  it("moves sub-category products into the main category", () => {
    const { categories } = normalizeCatalog({
      categories: [{ _id: "dairy", products: [{ name: "Butter", category: "dairy" }], subCategories: [{ _id: "milk", products: [{ name: "Almond Milk", category: "milk" }] }] }],
    });
    expect(categories[0].products.map((p) => [p.name, p.category])).toEqual([["Almond Milk", "dairy"], ["Butter", "dairy"]]);
    expect(categories[0].productCount).toBe(2);
    expect(categories[0].subCategories).toBeUndefined();
  });
  it("accepts an empty catalog (no store)", () => {
    expect(normalizeCatalog({ store: null, categories: [] })).toEqual({ store: null, categories: [] });
  });
});
