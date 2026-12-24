import { useEffect, useMemo } from "react";
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { useCart } from "../hooks/useShop.js";
import { useProductTexture } from "./textures.js";

/**
 * The metal shopping trolley the customer pushes (first person): wire basket, black grip, lower tray and wheels.
 * It is drawn on top of the store (depth test off) so a shelf can never poke through it, so each part has a renderOrder:
 * items inside first, then the wire in front of them.
 */
const ORDER = { items: 20, steel: 22, black: 23 };
const noRaycast = () => null;

// trolley size in metres, local space: x across, y up, z away from the customer. The handle is at z = HANDLE_Z.
const H = 0.32; // basket height
const TOP_W = 0.58;
const BOT_W = 0.42;
const Z_BACK = -0.3; // basket back wall (nearest to the customer)
const Z_FRONT = -1.05; // basket front wall
const TRAY_Y = -0.38;
const HANDLE_Y = H + 0.3;
const HANDLE_Z = Z_BACK + 0.2;

const halfWidthAt = (y) => (BOT_W + (TOP_W - BOT_W) * (y / H)) / 2;

/** A thin straight metal rod from a to b. */
function rod(a, b, thickness = 0.007) {
  const from = new THREE.Vector3(...a);
  const to = new THREE.Vector3(...b);
  const dir = to.clone().sub(from);
  const g = new THREE.BoxGeometry(thickness, dir.length(), thickness);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.clone().normalize()));
  const mid = from.clone().add(to).multiplyScalar(0.5);
  g.translate(mid.x, mid.y, mid.z);
  return g;
}

const merge = (parts) => {
  const g = mergeGeometries(parts, false);
  parts.forEach((p) => p.dispose());
  return g;
};

/** All the steel: wire basket (walls + floor grid), rim, handle, uprights, lower tray and legs. */
function buildSteel() {
  const p = [];
  const levels = [0, H * 0.25, H * 0.5, H * 0.75, H];

  // horizontal wires around the walls (the top one is the thicker rim)
  levels.forEach((y) => {
    const hw = halfWidthAt(y);
    const t = y === H ? 0.016 : 0.007;
    p.push(rod([-hw, y, Z_BACK], [hw, y, Z_BACK], t));
    p.push(rod([-hw, y, Z_FRONT], [hw, y, Z_FRONT], t));
    p.push(rod([-hw, y, Z_BACK], [-hw, y, Z_FRONT], t));
    p.push(rod([hw, y, Z_BACK], [hw, y, Z_FRONT], t));
  });

  // vertical wires: side walls every 0.1 m, front and back walls every 0.09 m
  for (let z = Z_BACK; z >= Z_FRONT - 0.001; z -= (Z_BACK - Z_FRONT) / 8) {
    p.push(rod([-halfWidthAt(0), 0, z], [-halfWidthAt(H), H, z]));
    p.push(rod([halfWidthAt(0), 0, z], [halfWidthAt(H), H, z]));
  }
  for (let f = -1; f <= 1.001; f += 0.25) {
    for (const z of [Z_BACK, Z_FRONT]) p.push(rod([f * halfWidthAt(0), 0, z], [f * halfWidthAt(H), H, z]));
  }

  // floor grid
  for (let f = -1; f <= 1.001; f += 0.25) p.push(rod([f * halfWidthAt(0), 0, Z_BACK], [f * halfWidthAt(0), 0, Z_FRONT]));
  for (let z = Z_BACK; z >= Z_FRONT - 0.001; z -= (Z_BACK - Z_FRONT) / 10) p.push(rod([-halfWidthAt(0), 0, z], [halfWidthAt(0), 0, z]));

  // handle bar + uprights down to the back rim corners
  const hx = halfWidthAt(H);
  p.push(rod([-hx, HANDLE_Y, HANDLE_Z], [hx, HANDLE_Y, HANDLE_Z], 0.014));
  p.push(rod([-hx, H, Z_BACK], [-hx, HANDLE_Y, HANDLE_Z], 0.014));
  p.push(rod([hx, H, Z_BACK], [hx, HANDLE_Y, HANDLE_Z], 0.014));

  // lower tray: floor rods and side rails
  const tw = BOT_W / 2 - 0.02;
  for (let f = -1; f <= 1.001; f += 0.4) p.push(rod([f * tw, TRAY_Y, Z_BACK - 0.05], [f * tw, TRAY_Y, Z_FRONT + 0.05]));
  for (let z = Z_BACK - 0.05; z >= Z_FRONT + 0.05; z -= 0.1) p.push(rod([-tw, TRAY_Y, z], [tw, TRAY_Y, z]));

  // legs: basket floor corners down to the tray
  for (const s of [-1, 1]) {
    p.push(rod([s * halfWidthAt(0), 0, Z_BACK], [s * tw, TRAY_Y, Z_BACK - 0.05], 0.012));
    p.push(rod([s * halfWidthAt(0), 0, Z_FRONT], [s * tw, TRAY_Y, Z_FRONT + 0.05], 0.012));
  }
  return merge(p);
}

/** Black parts: the handle grip and the four rim corner caps. */
function buildBlack() {
  const p = [];
  const grip = new THREE.CylinderGeometry(0.019, 0.019, 0.34, 12);
  grip.rotateZ(Math.PI / 2);
  grip.translate(0, HANDLE_Y, HANDLE_Z);
  p.push(grip);
  for (const sx of [-1, 1]) {
    for (const z of [Z_BACK, Z_FRONT]) {
      const cap = new THREE.BoxGeometry(0.06, 0.035, 0.06);
      cap.translate(sx * halfWidthAt(H), H, z);
      p.push(cap);
    }
  }
  return merge(p);
}

/** Four small wheels under the lower tray. */
function buildWheels() {
  const p = [];
  for (const sx of [-1, 1]) {
    for (const z of [Z_BACK - 0.05, Z_FRONT + 0.05]) {
      const w = new THREE.CylinderGeometry(0.05, 0.05, 0.03, 14);
      w.rotateZ(Math.PI / 2);
      w.translate(sx * (BOT_W / 2 - 0.02), TRAY_Y - 0.06, z);
      p.push(w);
    }
  }
  return merge(p);
}

/** A product box lying in the trolley, with its own picture on the front. */
function TrolleyItem({ product, position, rotation }) {
  const texture = useProductTexture(product);
  return (
    <mesh position={position} rotation={rotation} renderOrder={ORDER.items} raycast={noRaycast}>
      <boxGeometry args={[0.15, 0.2, 0.09]} />
      <meshStandardMaterial map={texture} roughness={0.6} depthTest={false} depthWrite={false} transparent />
    </mesh>
  );
}

// where the (up to six) items rest on the basket floor
const SPOTS = [
  { position: [-0.1, 0.11, -0.45], rotation: [0, 0.3, 0] },
  { position: [0.1, 0.11, -0.5], rotation: [0, -0.25, 0] },
  { position: [-0.08, 0.11, -0.72], rotation: [0, -0.2, 0] },
  { position: [0.11, 0.11, -0.78], rotation: [0, 0.3, 0] },
  { position: [0.0, 0.3, -0.6], rotation: [0.15, 0.15, 0] },
  { position: [-0.05, 0.11, -0.95], rotation: [0, 0.1, 0] },
];

export default function Trolley({ groupRef, productsById }) {
  const { data: cart } = useCart();
  const steel = useMemo(buildSteel, []);
  const black = useMemo(buildBlack, []);
  const wheels = useMemo(buildWheels, []);
  useEffect(() => () => { steel.dispose(); black.dispose(); wheels.dispose(); }, [steel, black, wheels]);

  const items = useMemo(() => {
    const seen = new Set();
    const list = [];
    for (const line of cart?.items || []) {
      const id = String(line.product?._id || line.product);
      const product = productsById.get(id);
      if (product && !seen.has(id)) {
        seen.add(id);
        list.push(product);
      }
    }
    return list.slice(0, SPOTS.length);
  }, [cart, productsById]);

  const layer = { depthTest: false, depthWrite: false, transparent: true };

  return (
    <group ref={groupRef}>
      {/* the trolley is scaled down and held low so it never hides the shelves */}
      <group position={[0, -0.6, -0.12]} rotation={[0.12, 0, 0]} scale={0.7}>
        {items.map((product, i) => <TrolleyItem key={product._id} product={product} {...SPOTS[i]} />)}
        <mesh geometry={steel} renderOrder={ORDER.steel} raycast={noRaycast}>
          <meshStandardMaterial color="#aab1b6" metalness={0.55} roughness={0.4} {...layer} />
        </mesh>
        <mesh geometry={black} renderOrder={ORDER.black} raycast={noRaycast}>
          <meshStandardMaterial color="#1c1f22" roughness={0.6} {...layer} />
        </mesh>
        <mesh geometry={wheels} renderOrder={ORDER.black} raycast={noRaycast}>
          <meshStandardMaterial color="#2a2d30" roughness={0.7} {...layer} />
        </mesh>
      </group>
    </group>
  );
}
