import { describe, it, expect } from "vitest";
import { buildStoreLayout, aislesNear, copiesFor, slotWorld } from "./layout.js";
import { fixtureFor, packTypeFor } from "./classify.js";
import { STORE_CONFIG } from "./config.js";

const products = (n, prefix = "p", extra = {}) =>
  Array.from({ length: n }, (_, i) => ({ _id: `${prefix}${String(i).padStart(4, "0")}`, name: `Item ${String(i).padStart(4, "0")}`, price: 100, discountPrice: null, stock: 10, ...extra }));
const cat = (name, n, prefix = name.slice(0, 2)) => ({ _id: `c-${name}`, name, products: products(n, prefix) });

const CAP = STORE_CONFIG.gondolaLevels * STORE_CONFIG.slotsPerLevel; // 16

describe("fixtures and pack shapes", () => {
  it("picks fixtures by category keyword", () => {
    expect(fixtureFor("Dairy, Breads & Eggs")).toBe("chiller");
    expect(fixtureFor("Frozen Food")).toBe("chiller");
    expect(fixtureFor("Fruits and Vegetables")).toBe("produce");
    expect(fixtureFor("Atta, Daal & Chaawal")).toBe("gondola");
    expect(fixtureFor("Cleaning Essentials")).toBe("gondola");
  });
  it("picks pack shapes", () => {
    expect(packTypeFor("Cold Drinks & Juices", "Cola 1L")).toBe("bottle");
    expect(packTypeFor("Atta, Daal & Chaawal", "Atta 5kg")).toBe("pouch");
    expect(packTypeFor("Bath & Body", "Soap")).toBe("box");
  });
});

describe("slot filling", () => {
  it("fills left to right, top level first, then wraps to the next bay", () => {
    const layout = buildStoreLayout([cat("Snacks", CAP + 3)]);
    const [first, second] = layout.bays;
    expect(first.slots).toHaveLength(CAP);
    expect(first.slots[0]).toMatchObject({ level: 0, col: 0 });
    expect(first.slots[3]).toMatchObject({ level: 0, col: 3 });
    expect(first.slots[4]).toMatchObject({ level: 1, col: 0 });
    expect(first.slots[CAP - 1]).toMatchObject({ level: 3, col: 3 });
    expect(second.slots).toHaveLength(3);
    expect(second.slots[0].productId).toBe(`Sn${String(CAP).padStart(4, "0")}`);
  });
  it("sorts products by name inside a category", () => {
    const c = { _id: "c", name: "Snacks", products: [{ _id: "b", name: "Beta", price: 1, stock: 1 }, { _id: "a", name: "Alpha", price: 1, stock: 1 }] };
    expect(buildStoreLayout([c]).bays[0].slots.map((s) => s.productId)).toEqual(["a", "b"]);
  });
  it("alternates bays between the left and right side of the aisle", () => {
    const layout = buildStoreLayout([cat("Snacks", CAP * 3)]);
    const xs = layout.bays.map((b) => Math.sign(b.position[0] - layout.aisles[0].x));
    expect(xs).toEqual([-1, 1, -1]);
  });
  it("is deterministic and independent of input order", () => {
    const a = buildStoreLayout([cat("Snacks", 20), cat("Dairy", 20)]);
    const b = buildStoreLayout([cat("Dairy", 20), cat("Snacks", 20)]);
    expect(JSON.stringify(a)).toBe(JSON.stringify(b));
  });
});

describe("catalog sizes", () => {
  it("handles an empty catalog with a Coming soon aisle", () => {
    const layout = buildStoreLayout([]);
    expect(layout.aisles).toHaveLength(1);
    expect(layout.aisles[0]).toMatchObject({ name: "Coming soon", empty: true });
    expect(layout.bays.every((b) => b.slots.length === 0)).toBe(true);
  });
  it("shows an empty category as an empty aisle", () => {
    const layout = buildStoreLayout([{ _id: "x", name: "Bath & Body", products: [] }]);
    expect(layout.aisles[0].empty).toBe(true);
    expect(layout.aisles[0].length).toBeGreaterThanOrEqual(STORE_CONFIG.minAisleBays * STORE_CONFIG.bayWidth);
  });
  it("handles a single product", () => {
    const layout = buildStoreLayout([cat("Snacks", 1)]);
    expect(layout.bays).toHaveLength(1);
    expect(layout.bays[0].slots).toHaveLength(1);
    expect(Object.keys(layout.productIndex)).toEqual(["Sn0000"]);
  });
  it("places every product of a 300+ catalog exactly once, with no bay overflow", () => {
    const cats = [cat("Atta", 120), cat("Dairy", 90), cat("Snacks", 70), cat("Cleaning", 40)];
    const layout = buildStoreLayout(cats);
    const ids = layout.bays.flatMap((b) => b.slots.map((s) => s.productId));
    expect(ids).toHaveLength(320);
    expect(new Set(ids).size).toBe(320);
    for (const bay of layout.bays) expect(bay.slots.length).toBeLessThanOrEqual(bay.levels * bay.slotsPerLevel);
  });
  it("splits a huge category into numbered aisles", () => {
    const layout = buildStoreLayout([cat("Snacks", STORE_CONFIG.maxBaysPerAisle * CAP + 5)]);
    expect(layout.aisles.map((a) => a.name)).toEqual(["Snacks", "Snacks (2)"]);
  });
});

describe("floor plan", () => {
  it("never overlaps two shelf bays and keeps them inside the walls", () => {
    const layout = buildStoreLayout([cat("A", 200), cat("B", 80), cat("C", 30), cat("D", 5), cat("E", 60), cat("F", 60), cat("G", 60), cat("H", 12)]);
    const rects = layout.bays.map((b) => {
      const turned = Math.abs(Math.sin(b.rotationY)) > 0.5;
      const hx = (turned ? b.depth : b.width) / 2 - 0.001;
      const hz = (turned ? b.width : b.depth) / 2 - 0.001;
      return [b.position[0] - hx, b.position[0] + hx, b.position[2] - hz, b.position[2] + hz];
    });
    for (let i = 0; i < rects.length; i++) {
      const [x0, x1, z0, z1] = rects[i];
      expect(x0).toBeGreaterThanOrEqual(layout.bounds.minX);
      expect(x1).toBeLessThanOrEqual(layout.bounds.maxX);
      expect(z0).toBeGreaterThanOrEqual(layout.bounds.minZ);
      for (let j = i + 1; j < rects.length; j++) {
        const [a0, a1, b0, b1] = rects[j];
        expect(x0 < a1 && x1 > a0 && z0 < b1 && z1 > b0).toBe(false);
      }
    }
  });
  it("keeps the spawn point clear of every obstacle", () => {
    const layout = buildStoreLayout([cat("A", 40), cat("B", 40)]);
    const { x, z } = layout.spawn;
    expect(layout.obstacles.some((o) => x > o.minX && x < o.maxX && z > o.minZ && z < o.maxZ)).toBe(false);
  });
  it("adds a promo island only when something is discounted", () => {
    expect(buildStoreLayout([cat("A", 10)]).island).toBeNull();
    const deals = { _id: "d", name: "Deals", products: products(3, "d", { discountPrice: 80 }) };
    expect(buildStoreLayout([deals]).island.slots).toHaveLength(3);
  });
});

describe("helpers", () => {
  it("makes fuller shelves for higher stock", () => {
    expect(copiesFor(0)).toBe(2);
    expect(copiesFor(3)).toBe(1);
    expect(copiesFor(100)).toBe(3);
  });
  it("faces slots towards the aisle centre", () => {
    const layout = buildStoreLayout([cat("A", 40)]);
    const aisleX = layout.aisles[0].x;
    for (const bay of layout.bays) {
      const w = slotWorld(bay, bay.slots[0]);
      expect(Math.sign(w.normal[0])).toBe(Math.sign(aisleX - bay.position[0]));
    }
  });
  it("streams only aisles near the player", () => {
    const layout = buildStoreLayout(Array.from({ length: 12 }, (_, i) => cat(`Cat${String(i).padStart(2, "0")}`, 20)));
    const near = aislesNear(layout, layout.aisles[0].x, layout.aisles[0].zStart - 2, 6);
    expect(near).toContain(layout.aisles[0].id);
    expect(near.length).toBeLessThan(layout.aisles.length);
  });
});
