import { useEffect, useState } from "react";
import * as THREE from "three";
import { imageUrl } from "../utils/images.js";
import { formatPKR, discountPercent, effectivePrice } from "../utils/format.js";

const TEX = 512; // shelf textures: big enough that the picture and label read clearly up close

/** Textures are shared between slots; a texture is disposed when its last user unmounts. */
const entries = new Map();

function acquire(key, create) {
  let entry = entries.get(key);
  if (!entry) {
    entry = { refs: 0, texture: null, dead: false };
    entries.set(key, entry);
    create(entry);
  }
  entry.refs += 1;
  return entry;
}

function release(key) {
  const entry = entries.get(key);
  if (!entry) return;
  entry.refs -= 1;
  if (entry.refs <= 0) {
    entry.dead = true;
    entry.texture?.dispose();
    entries.delete(key);
  }
}

export function disposeAllTextures() {
  entries.forEach((e) => e.texture?.dispose());
  entries.clear();
}

function toTexture(canvas) {
  const t = new THREE.CanvasTexture(canvas);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

function wrapText(ctx, text, maxWidth, maxLines) {
  const lines = [];
  let line = "";
  for (const word of String(text).split(/\s+/)) {
    const test = line ? `${line} ${word}` : word;
    if (ctx.measureText(test).width > maxWidth && line) {
      lines.push(line);
      line = word;
    } else line = test;
  }
  if (line) lines.push(line);
  return lines.slice(0, maxLines);
}

const PALETTE = ["#0d8577", "#0a6459", "#2f74c0", "#c26a12", "#6a58d8", "#cf4d80"];

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

/** Packaging-style placeholder for products without an image (the corners stay plain: the pack sides use them). */
function placeholderCanvas(product) {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = TEX;
  const ctx = canvas.getContext("2d");
  let hash = 0;
  for (const ch of `${product.name}${product.unit}`) hash = (hash * 31 + ch.charCodeAt(0)) >>> 0;
  const base = PALETTE[hash % PALETTE.length];

  ctx.fillStyle = base;
  ctx.fillRect(0, 0, TEX, TEX);
  const shine = ctx.createLinearGradient(0, 0, TEX, 0);
  shine.addColorStop(0, "rgba(255,255,255,0)");
  shine.addColorStop(0.28, "rgba(255,255,255,.16)");
  shine.addColorStop(0.5, "rgba(255,255,255,0)");
  ctx.fillStyle = shine;
  ctx.fillRect(14, 0, TEX - 14, TEX);
  ctx.fillStyle = "rgba(255,255,255,.07)";
  ctx.beginPath();
  ctx.arc(TEX - 40, 90, 70, 0, Math.PI * 2);
  ctx.fill();

  // brand strip
  ctx.fillStyle = "rgba(0,0,0,.28)";
  ctx.fillRect(14, 14, TEX - 28, 40);
  ctx.fillStyle = "#fdae8b";
  ctx.fillRect(14, 54, TEX - 28, 5);
  ctx.fillStyle = "#fff";
  ctx.textAlign = "center";
  ctx.font = "700 21px Plus Jakarta Sans, Arial, sans-serif";
  ctx.fillText(product.brand ? product.brand.toUpperCase() : "FAURAN MART", TEX / 2, 42);

  // white label card with the product name
  ctx.fillStyle = "#ffffff";
  roundRect(ctx, 26, 78, TEX - 52, 118, 14);
  ctx.fill();
  ctx.fillStyle = base;
  ctx.fillRect(26, 78, TEX - 52, 8);
  ctx.fillStyle = "#12261f";
  let size = 30;
  let lines;
  do {
    ctx.font = `700 ${size}px Plus Jakarta Sans, Arial, sans-serif`;
    lines = wrapText(ctx, product.name, TEX - 84, 3);
    size -= 2;
  } while (size > 16 && (lines.length > 2 || lines.some((l) => ctx.measureText(l).width > TEX - 84)));
  const lineH = size + 10;
  const top = 86 + (110 - lines.length * lineH) / 2 + lineH * 0.75;
  lines.forEach((l, i) => ctx.fillText(l, TEX / 2, top + i * lineH));

  // unit pill
  if (product.unit) {
    ctx.font = "700 20px Plus Jakarta Sans, Arial, sans-serif";
    const w = Math.min(TEX - 60, ctx.measureText(product.unit).width + 36);
    ctx.fillStyle = "#fdae8b";
    roundRect(ctx, (TEX - w) / 2, 206, w, 32, 16);
    ctx.fill();
    ctx.fillStyle = "#08403a";
    ctx.fillText(product.unit, TEX / 2, 229);
  }
  return canvas;
}

/** Real photo drawn "contain" on a white 256 px square so the aspect ratio is never stretched. */
function loadImageTexture(url, entry) {
  const img = new Image();
  img.crossOrigin = "anonymous";
  img.decoding = "async";
  img.onload = () => {
    if (entry.dead) return;
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = TEX;
    const ctx = canvas.getContext("2d");
    ctx.fillStyle = "#fff";
    ctx.fillRect(0, 0, TEX, TEX);
    const scale = Math.min(TEX / img.width, TEX / img.height) * 0.94;
    const w = img.width * scale;
    const h = img.height * scale;
    ctx.drawImage(img, (TEX - w) / 2, (TEX - h) / 2, w, h);
    entry.texture = toTexture(canvas);
    entry.listeners?.forEach((fn) => fn(entry.texture));
  };
  img.onerror = () => entry.listeners?.forEach((fn) => fn(null));
  img.src = url;
}

/** Placeholder at once, real photo when it has loaded. */
export function useProductTexture(product) {
  const url = imageUrl(product, TEX);
  const placeholderKey = `ph:${product._id}:${product.name}:${product.unit}`;
  const imageKey = url ? `img:${url}` : null;
  const [real, setReal] = useState(null);
  const [placeholder, setPlaceholder] = useState(null);

  useEffect(() => {
    const ph = acquire(placeholderKey, (e) => (e.texture = toTexture(placeholderCanvas(product))));
    setPlaceholder(ph.texture);
    return () => release(placeholderKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [placeholderKey]);

  useEffect(() => {
    if (!imageKey) {
      setReal(null);
      return undefined;
    }
    const entry = acquire(imageKey, (e) => {
      e.listeners = new Set();
      loadImageTexture(url, e);
    });
    const onDone = (t) => setReal(t);
    if (entry.texture) setReal(entry.texture);
    else entry.listeners?.add(onDone);
    return () => {
      entry.listeners?.delete(onDone);
      setReal(null);
      release(imageKey);
    };
  }, [imageKey, url]);

  return real || placeholder;
}

// ------------------------------------------------------------------ labels and price tags

export function labelTexture(text, { bg = "#08403a", fg = "#fff", sub, w = 768, h = 192, accent = "#fdae8b" } = {}) {
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = accent;
  ctx.fillRect(0, h - 14, w, 14);
  ctx.fillStyle = fg;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  let size = sub ? 76 : 88;
  ctx.font = `700 ${size}px Plus Jakarta Sans, Arial, sans-serif`;
  while (ctx.measureText(text).width > w - 60 && size > 26) {
    size -= 4;
    ctx.font = `700 ${size}px Plus Jakarta Sans, Arial, sans-serif`;
  }
  ctx.fillText(text, w / 2, sub ? h / 2 - 22 : h / 2 - 6);
  if (sub) {
    ctx.font = "600 38px Plus Jakarta Sans, Arial, sans-serif";
    ctx.fillStyle = accent;
    ctx.fillText(sub, w / 2, h / 2 + 46);
  }
  return toTexture(canvas);
}

export const TAG_W = 320; // px per slot (the shelf strip is about 3 to 4 times wider than tall)

/** Size of the shelf-edge strip each kind of bay uses (must match priceRailGeometry in geometry.js). */
export function railSize(bay) {
  if (bay.kind === "produce") return { w: bay.width - 0.1, h: 0.15 };
  if (bay.kind === "island") return { w: bay.width * 0.96, h: 0.2 };
  return { w: bay.width - 0.1, h: 0.09 };
}

/** Pixel height of one price tag so the canvas keeps the strip's real proportions (no stretching). */
export function tagHeight(bay) {
  const { w, h } = railSize(bay);
  return Math.round((TAG_W * h) / (w / bay.slotsPerLevel));
}

function truncate(ctx, text, maxWidth) {
  let t = String(text);
  if (ctx.measureText(t).width <= maxWidth) return t;
  while (t.length > 2 && ctx.measureText(`${t}...`).width > maxWidth) t = t.slice(0, -1);
  return `${t.trimEnd()}...`;
}

function pill(ctx, x, y, w, h, color) {
  ctx.fillStyle = color;
  roundRect(ctx, x, y, w, h, h / 2);
  ctx.fill();
}

/** Tiny barcode, pure decoration that makes the tag read as a real shelf label. */
function barcode(ctx, x, y, w, h, seed) {
  ctx.fillStyle = "#6b7570";
  let cx = x;
  let n = seed;
  while (cx < x + w) {
    n = (n * 1103515245 + 12345) >>> 0;
    const bar = 1 + ((n >> 8) % 3);
    ctx.fillRect(cx, y, bar, h);
    cx += bar + 1 + ((n >> 12) % 2);
  }
}

/**
 * One canvas for all price tags of a bay: levels stacked top to bottom, slots left to right.
 * Each tag is a white shelf-edge label: name, pack size, big price, old price struck through,
 * a red -x% badge, "FEW LEFT" and a dark "OUT OF STOCK" label.
 */
export function priceTagTexture(bay, productsById) {
  const TAG_H = tagHeight(bay);
  const canvas = document.createElement("canvas");
  canvas.width = TAG_W * bay.slotsPerLevel;
  canvas.height = TAG_H * bay.levels;
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "#e4e9e6";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  const FONT = "Plus Jakarta Sans, Arial, sans-serif";
  const S = TAG_H; // everything below scales with the tag height

  for (const slot of bay.slots) {
    const p = productsById.get(slot.productId);
    if (!p) continue;
    const x = slot.col * TAG_W;
    const y = slot.level * TAG_H;
    const out = p.stock <= 0;
    const off = discountPercent(p);
    const accent = out ? "#6b7570" : off ? "#d62828" : "#0d8577";
    const left = x + 26;

    // card with a coloured edge
    ctx.fillStyle = out ? "#2b3430" : "#ffffff";
    roundRect(ctx, x + 3, y + 3, TAG_W - 6, TAG_H - 6, S * 0.1);
    ctx.fill();
    ctx.fillStyle = accent;
    roundRect(ctx, x + 3, y + 3, 14, TAG_H - 6, S * 0.1);
    ctx.fill();
    ctx.fillRect(x + 12, y + 3, 5, TAG_H - 6);

    ctx.textAlign = "left";
    ctx.textBaseline = "alphabetic";

    // name
    ctx.font = `700 ${S * 0.21}px ${FONT}`;
    ctx.fillStyle = out ? "#c9d1cc" : "#12261f";
    ctx.fillText(truncate(ctx, p.name, TAG_W - 48), left, y + S * 0.3);

    // pack size + barcode
    if (p.unit) {
      ctx.font = `500 ${S * 0.16}px ${FONT}`;
      ctx.fillStyle = out ? "#8d9893" : "#5e6865";
      ctx.fillText(truncate(ctx, p.unit, TAG_W - 150), left, y + S * 0.5);
    }
    barcode(ctx, x + TAG_W - 92, y + S * 0.36, 70, S * 0.14, p.name.length * 7919 + p.price);

    if (out) {
      ctx.textAlign = "center";
      ctx.font = `800 ${S * 0.27}px ${FONT}`;
      ctx.fillStyle = "#e7ece9";
      ctx.fillText("OUT OF STOCK", x + TAG_W / 2 + 6, y + S * 0.86);
      continue;
    }

    // price (+ the old price struck through)
    const price = formatPKR(effectivePrice(p));
    ctx.font = `800 ${S * 0.36}px ${FONT}`;
    ctx.fillStyle = off ? "#d62828" : "#08403a";
    ctx.fillText(price, left, y + S * 0.86);
    if (off > 0) {
      const px = left + ctx.measureText(price).width + 10;
      ctx.font = `600 ${S * 0.16}px ${FONT}`;
      const old = formatPKR(p.price);
      ctx.fillStyle = "#8d9893";
      ctx.fillText(old, px, y + S * 0.84);
      ctx.fillRect(px, y + S * 0.79, ctx.measureText(old).width, 2);
    }

    // badge: discount, or low stock
    ctx.textAlign = "center";
    if (off > 0) {
      pill(ctx, x + TAG_W - 98, y + S * 0.6, 80, S * 0.28, "#d62828");
      ctx.font = `800 ${S * 0.19}px ${FONT}`;
      ctx.fillStyle = "#fff";
      ctx.fillText(`${off}% OFF`, x + TAG_W - 58, y + S * 0.6 + S * 0.2);
    } else if (p.stock <= 5) {
      pill(ctx, x + TAG_W - 104, y + S * 0.6, 86, S * 0.28, "#fdae8b");
      ctx.font = `800 ${S * 0.17}px ${FONT}`;
      ctx.fillStyle = "#08403a";
      ctx.fillText("FEW LEFT", x + TAG_W - 61, y + S * 0.6 + S * 0.2);
    }
  }
  const t = toTexture(canvas);
  t.anisotropy = 8;
  return t;
}
