import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { slotSpec } from "./layout.js";

/** Geometries are built once per shape and shared by every bay of that shape. */
const cache = new Map();
const cached = (key, make) => {
  if (!cache.has(key)) cache.set(key, make());
  return cache.get(key);
};
export function disposeGeometries() {
  cache.forEach((g) => g.dispose());
  cache.clear();
}

const BRAND = "#0d8577";
const DARK = "#08403a";
const AMBER = "#fdae8b";

/** A coloured box (vertex colours let a whole fixture be a single draw call). */
function part(w, h, d, x, y, z, color, rotX = 0) {
  const g = new THREE.BoxGeometry(w, h, d);
  if (rotX) g.rotateX(rotX);
  g.translate(x, y, z);
  const c = new THREE.Color(color);
  const colors = new Float32Array(g.attributes.position.count * 3);
  for (let i = 0; i < colors.length; i += 3) {
    colors[i] = c.r;
    colors[i + 1] = c.g;
    colors[i + 2] = c.b;
  }
  g.setAttribute("color", new THREE.BufferAttribute(colors, 3));
  return g;
}

const merge = (parts) => {
  const g = mergeGeometries(parts, false);
  parts.forEach((p) => p.dispose());
  return g;
};

/** Metal / wood frame of a bay, local space: x across, y up, z towards the customer. */
export function frameGeometry(bay) {
  const { kind, width: W, depth: D, height: H, levels } = bay;
  return cached(`frame:${kind}:${W}:${D}:${H}:${levels}`, () => {
    const parts = [];
    if (kind === "island") {
      parts.push(part(W, 0.6, D, 0, 0.3, 0, DARK));
      parts.push(part(W * 0.97, 0.04, D * 0.97, 0, 0.62, 0, AMBER));
      parts.push(part(W * 0.8, 0.33, D * 0.6, 0, 0.78, -0.1, BRAND));
      parts.push(part(W * 0.78, 0.04, D * 0.58, 0, 0.96, -0.1, AMBER));
      return merge(parts);
    }
    if (kind === "produce") {
      parts.push(part(W, 1.5, 0.04, 0, 0.75, -D / 2 + 0.02, "#a5784a")); // back board
      parts.push(part(W - 0.04, 0.5, D, 0, 0.25, 0, "#c79a63")); // lower crate
      parts.push(part(W - 0.02, 0.05, D + 0.02, 0, 0.5, 0, "#8a5f35")); // crate rim
      parts.push(part(W - 0.04, 0.04, D * 0.97, 0, 0.84, 0, "#b98b5a", 0.3)); // sloped tray
      parts.push(part(W - 0.04, 0.16, 0.03, 0, 0.7, D / 2 - 0.02, "#c79a63")); // tray apron
      parts.push(part(0.06, 0.9, 0.06, -(W / 2 - 0.05), 0.45, -D / 2 + 0.08, "#8a5f35"));
      parts.push(part(0.06, 0.9, 0.06, W / 2 - 0.05, 0.45, -D / 2 + 0.08, "#8a5f35"));
      parts.push(part(W, 0.09, D * 0.4, 0, 1.5, -D / 2 + 0.1, GREEN_AWNING()));
      return merge(parts);
    }
    const chiller = kind === "chiller";
    const post = chiller ? "#3a474d" : BRAND;
    parts.push(part(W, H, 0.03, 0, H / 2, -D / 2 + 0.015, chiller ? "#cfe6ef" : "#eef2f0")); // back panel
    parts.push(part(0.06, H, D, -(W / 2 - 0.03), H / 2, 0, post));
    parts.push(part(0.06, H, D, W / 2 - 0.03, H / 2, 0, post));
    parts.push(part(W, chiller ? 0.22 : 0.1, D, 0, H - (chiller ? 0.11 : 0.05), 0, chiller ? "#d9e2e6" : DARK)); // canopy / header
    parts.push(part(W - 0.1, 0.18, D - 0.04, 0, 0.09, -0.01, chiller ? "#46555c" : "#cfd5d1")); // kick plate
    // header: amber stripe under the canopy and a warm light strip, like a lit supermarket gondola
    if (!chiller) {
      parts.push(part(W, 0.022, D + 0.01, 0, H - 0.111, 0, AMBER));
      parts.push(part(W - 0.12, 0.012, 0.05, 0, H - 0.126, D / 2 - 0.12, "#fff4cf"));
    }
    parts.push(part(W - 0.1, 0.03, D - 0.02, 0, 0.195, -0.01, chiller ? "#2aa9c4" : AMBER)); // base accent line
    const slotW = W / bay.slotsPerLevel; // same slot width the products use
    for (let level = 0; level < levels; level++) {
      const y = slotSpec(kind, level, levels).y;
      parts.push(part(W - 0.1, 0.025, D - 0.04, 0, y - 0.0125, -0.01, chiller ? "#e6f1f5" : "#dfe4e0"));
      parts.push(part(W - 0.1, 0.09, 0.02, 0, y - 0.055, D / 2 - 0.01, chiller ? "#2aa9c4" : "#d7ddd9")); // price rail lip (the tags sit on it)
      // thin dividers keep each product in its own bay
      for (let c = 1; c < bay.slotsPerLevel; c++) {
        parts.push(part(0.008, 0.33, D - 0.12, -W / 2 + c * slotW, y + 0.165, -0.04, chiller ? "#b9d3dd" : "#c9d0cc"));
      }
    }
    return merge(parts);
  });
}

const GREEN_AWNING = () => "#0d8577";

/** One quad per shelf level, in front of the rail lip, UV-mapped into the bay's price-tag canvas. */
export function priceRailGeometry(bay) {
  const { kind, width: W, depth: D, levels } = bay;
  return cached(`rail:${kind}:${W}:${D}:${levels}`, () => {
    const quads = [];
    for (let level = 0; level < levels; level++) {
      let y;
      let z = D / 2 + 0.004;
      let width = W - 0.1;
      let height = 0.09;
      if (kind === "produce") {
        y = level === 0 ? 0.7 : 0.3;
        height = 0.15;
      } else if (kind === "island") {
        y = level === 0 ? 0.42 : 0.18;
        z = D / 2 + 0.004;
        height = 0.2;
        width = W * 0.96;
      } else {
        y = slotSpec(kind, level, levels).y - 0.055;
      }
      const g = new THREE.PlaneGeometry(width, height);
      const uv = g.attributes.uv;
      const v1 = 1 - level / levels;
      const v0 = 1 - (level + 1) / levels;
      for (let i = 0; i < uv.count; i++) uv.setY(i, uv.getY(i) > 0.5 ? v1 : v0);
      g.translate(0, y, z);
      quads.push(g);
    }
    const g = mergeGeometries(quads, false);
    quads.forEach((q) => q.dispose());
    return g;
  });
}

// ------------------------------------------------------------------ packs

/** The photo / label only shows on the front; the other faces sample a plain corner of the texture (like cardboard). */
function frontOnly(g) {
  const n = g.attributes.normal;
  const uv = g.attributes.uv;
  for (let i = 0; i < uv.count; i++) if (n.getZ(i) < 0.35) uv.setXY(i, 0.03, 0.03);
  return g;
}

/**
 * One product slot = `copies` packs side by side, merged into one geometry (one draw call per product).
 * Base sits at y = 0. Box for most things, upright bottles for drinks and liquids, flat pouches for bags.
 */
export function packGeometry(type, copies, slotWidth) {
  return cached(`pack:${type}:${copies}:${slotWidth.toFixed(3)}`, () => {
    const w = (slotWidth * 0.96) / copies;
    const parts = [];
    for (let i = 0; i < copies; i++) {
      const cx = -slotWidth * 0.48 + w * (i + 0.5);
      // every product is a box with its picture on the front
      const g = frontOnly(new RoundedBoxGeometry(w * 0.94, 0.3, 0.2, 3, 0.012));
      g.translate(cx, 0.15, 0);
      parts.push(g);
    }
    const merged = mergeGeometries(parts, false);
    parts.forEach((p) => p.dispose());
    return merged;
  });
}
