/**
 * Procedural store layout. Pure and deterministic: the same catalog always gives the same store.
 *
 * World: x runs left/right, z runs into the store (the entrance wall is at z = 0, the store is at
 * negative z), y is up. A bay "faces" local +z; its rotationY turns that towards the aisle.
 *
 *   catalog categories -> aisles (one per category, split when too long)
 *   aisle              -> bays on its left and right side (alternating)
 *   bay                -> slots, filled left to right, top level first
 */
import { STORE_CONFIG } from "./config.js";
import { fixtureFor, packTypeFor } from "./classify.js";

const byName = (a, b) => a.name.localeCompare(b.name);

function chunk(list, size) {
  const out = [];
  for (let i = 0; i < list.length; i += size) out.push(list.slice(i, i + size));
  return out;
}

export function levelsFor(kind, cfg = STORE_CONFIG) {
  if (kind === "chiller") return cfg.chillerLevels;
  if (kind === "produce") return cfg.produceLevels;
  if (kind === "island") return 2;
  return cfg.gondolaLevels;
}

/** Where a shelf level sits inside its bay (local space): surface height, tilt and forward offset. */
export function levelSpec(kind, level) {
  if (kind === "produce") return level === 0 ? { y: 0.86, tilt: 0.3, z: 0.0 } : { y: 0.5, tilt: 0, z: 0.02 };
  if (kind === "island") return level === 0 ? { y: 0.95, tilt: 0, z: 0 } : { y: 0.6, tilt: 0, z: 0.3 };
  return null; // shelf kinds: computed from the level count
}

export function shelfY(level, levels) {
  return 0.22 + (levels - 1 - level) * 0.42; // level 0 is the top shelf
}

export function slotSpec(kind, level, levels) {
  return levelSpec(kind, level) || { y: shelfY(level, levels), tilt: 0, z: 0.04 };
}

/** How many packs of one product stand side by side in its slot (more stock = fuller shelf). */
export function copiesFor(stock) {
  if (stock <= 0) return 2;
  return Math.min(3, Math.max(1, Math.ceil(stock / 6)));
}

function makeSlots(products, capacity, slotsPerLevel, categoryName) {
  return products.slice(0, capacity).map((product, k) => ({
    productId: product._id,
    level: Math.floor(k / slotsPerLevel), // 0 = top shelf
    col: k % slotsPerLevel, // 0 = left, as the customer sees it
    copies: copiesFor(product.stock),
    packType: packTypeFor(categoryName, product.name),
  }));
}

/** Local slot position -> world position and the direction the bay faces. */
export function slotWorld(bay, slot) {
  const slotW = bay.width / bay.slotsPerLevel;
  const spec = slotSpec(bay.kind, slot.level, bay.levels);
  const lx = -bay.width / 2 + (slot.col + 0.5) * slotW;
  const lz = spec.z;
  const c = Math.cos(bay.rotationY);
  const s = Math.sin(bay.rotationY);
  // rotation about Y: x' = x cos + z sin, z' = -x sin + z cos
  return {
    x: bay.position[0] + lx * c + lz * s,
    y: spec.y + 0.15,
    z: bay.position[2] - lx * s + lz * c,
    normal: [Math.sin(bay.rotationY), Math.cos(bay.rotationY)], // direction the shelf faces (x, z)
  };
}

function bayObstacle(position, rotationY, width, depth) {
  const turned = Math.abs(Math.sin(rotationY)) > 0.5;
  const hx = (turned ? depth : width) / 2;
  const hz = (turned ? width : depth) / 2;
  return { minX: position[0] - hx, maxX: position[0] + hx, minZ: position[2] - hz, maxZ: position[2] + hz };
}

/**
 * @param categories [{ _id, name, products:[{ _id, name, price, discountPrice, stock, ... }] }]
 * @returns the whole floor plan, see the fields at the bottom
 */
export function buildStoreLayout(categories, config = {}) {
  const cfg = { ...STORE_CONFIG, ...config };

  // ---- 1. aisles: one per category (split when it has more products than maxBaysPerAisle bays hold)
  const defs = [];
  for (const category of [...(categories || [])].sort(byName)) {
    const kind = fixtureFor(category.name);
    const levels = levelsFor(kind, cfg);
    const capacity = levels * cfg.slotsPerLevel;
    const products = [...(category.products || [])].sort(byName);
    const parts = products.length ? chunk(products, cfg.maxBaysPerAisle * capacity) : [[]];
    parts.forEach((part, i) =>
      defs.push({
        id: i ? `${category._id}-${i + 1}` : String(category._id),
        categoryId: String(category._id),
        name: i ? `${category.name} (${i + 1})` : category.name,
        kind, levels, capacity, products: part, empty: part.length === 0,
      })
    );
  }
  if (!defs.length) {
    defs.push({ id: "empty", categoryId: "empty", name: "Coming soon", kind: "gondola", levels: cfg.gondolaLevels, capacity: cfg.gondolaLevels * cfg.slotsPerLevel, products: [], empty: true });
  }

  for (const def of defs) {
    def.bayCount = def.empty ? 2 : Math.ceil(def.products.length / def.capacity);
    def.rows = Math.max(cfg.minAisleBays, Math.ceil(def.bayCount / 2));
    def.length = def.rows * cfg.bayWidth;
  }

  // ---- 2. floor plan: aisles in a grid
  const cols = Math.min(defs.length, cfg.maxAislesPerRow);
  const gridRows = Math.ceil(defs.length / cols);
  const pitch = cfg.walkway + 2 * cfg.bayDepth + cfg.aisleGap;
  const rowLength = [];
  for (let r = 0; r < gridRows; r++) rowLength.push(Math.max(...defs.slice(r * cols, (r + 1) * cols).map((d) => d.length)));

  const aisles = [];
  const bays = [];
  const obstacles = [];
  const productIndex = {};
  let zStart = -cfg.frontZone;

  for (let r = 0; r < gridRows; r++) {
    const rowDefs = defs.slice(r * cols, (r + 1) * cols);
    rowDefs.forEach((def, c) => {
      const x = (c - (rowDefs.length - 1) / 2) * pitch;
      const aisle = { id: def.id, categoryId: def.categoryId, name: def.name, empty: def.empty, kind: def.kind, x, zStart, zEnd: zStart - def.length, length: def.length, width: cfg.walkway + 2 * cfg.bayDepth, productCount: def.products.length, bayIds: [] };
      aisles.push(aisle);

      for (let i = 0; i < def.bayCount; i++) {
        const left = i % 2 === 0;
        const row = Math.floor(i / 2);
        const offset = cfg.walkway / 2 + cfg.bayDepth / 2;
        const bay = {
          id: `${def.id}:${i}`,
          aisleId: def.id,
          kind: def.kind,
          levels: def.levels,
          slotsPerLevel: cfg.slotsPerLevel,
          width: cfg.bayWidth,
          depth: cfg.bayDepth,
          height: cfg.bayHeight,
          position: [x + (left ? -offset : offset), 0, zStart - (row + 0.5) * cfg.bayWidth],
          rotationY: left ? Math.PI / 2 : -Math.PI / 2,
          slots: makeSlots(def.products.slice(i * def.capacity, (i + 1) * def.capacity), def.capacity, cfg.slotsPerLevel, def.name),
        };
        bays.push(bay);
        aisle.bayIds.push(bay.id);
        obstacles.push(bayObstacle(bay.position, bay.rotationY, bay.width, bay.depth));
        bay.slots.forEach((slot) => {
          const w = slotWorld(bay, slot);
          productIndex[slot.productId] = { bayId: bay.id, aisleId: def.id, x: w.x, y: w.y, z: w.z, normal: w.normal, standX: w.x + w.normal[0] * 1.7, standZ: w.z + w.normal[1] * 1.7 };
        });
      }
    });
    zStart -= rowLength[r] + cfg.crossAisle;
  }

  // ---- 3. promo island near the entrance (discounted, in-stock products)
  const all = (categories || []).flatMap((c) => c.products || []);
  const deals = all
    .filter((p) => p.discountPrice && p.discountPrice < p.price && p.stock > 0)
    .sort((a, b) => b.price - b.discountPrice - (a.price - a.discountPrice) || a.name.localeCompare(b.name))
    .slice(0, cfg.islandMaxProducts);

  const halfWidth = Math.max(cfg.minHalfWidth, (cols * pitch) / 2 + cfg.sideMargin);
  const depth = -(zStart + cfg.crossAisle) + cfg.backMargin; // zStart is now past the last row
  let island = null;
  if (deals.length) {
    const width = cfg.islandSlots * 0.4;
    island = {
      id: "island", aisleId: "island", kind: "island", levels: 2, slotsPerLevel: cfg.islandSlots,
      width, depth: 1.2, height: 1.1, position: [-halfWidth * 0.42, 0, -4.4], rotationY: 0,
      slots: makeSlots(deals, 2 * cfg.islandSlots, cfg.islandSlots, "deals"),
    };
    obstacles.push(bayObstacle(island.position, 0, island.width, island.depth));
    island.slots.forEach((slot) => {
      const w = slotWorld(island, slot);
      productIndex[`island:${slot.productId}`] = { bayId: "island", x: w.x, y: w.y, z: w.z };
    });
  }

  // ---- 4. checkout counter by the entrance
  const counter = { position: [halfWidth * 0.5, 0, -3.2], width: 3.4, depth: 0.9, rotationY: 0 };
  obstacles.push({ minX: counter.position[0] - counter.width / 2, maxX: counter.position[0] + counter.width / 2, minZ: counter.position[2] - counter.depth / 2, maxZ: counter.position[2] + counter.depth / 2 });

  // the cashier stands behind the counter (entrance side), facing the shop floor
  const cashier = { position: [counter.position[0] + 0.2, 0, counter.position[2] + counter.depth / 2 + 0.4] };
  obstacles.push({ minX: cashier.position[0] - 0.3, maxX: cashier.position[0] + 0.3, minZ: cashier.position[2] - 0.3, maxZ: cashier.position[2] + 0.3 });

  return {
    config: cfg,
    aisles, bays, island, counter, cashier, obstacles, productIndex,
    bounds: { minX: -halfWidth, maxX: halfWidth, minZ: -depth, maxZ: -0.7 },
    halfWidth, depth,
    spawn: { x: 0, z: -3.8, yaw: 0 },
    productCount: all.length,
  };
}

/** Which aisles to keep mounted for a player position: the one they are in plus its neighbours. */
export function aislesNear(layout, x, z, radius = 20) {
  const ids = [];
  for (const a of layout.aisles) {
    const dx = Math.max(Math.abs(x - a.x) - a.width / 2, 0);
    const dz = z > a.zStart ? z - a.zStart : z < a.zEnd ? a.zEnd - z : 0;
    if (Math.hypot(dx, dz) <= radius) ids.push(a.id);
  }
  return ids;
}
