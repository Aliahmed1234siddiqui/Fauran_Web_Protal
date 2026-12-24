import { memo, useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { frameGeometry, packGeometry, priceRailGeometry } from "./geometry.js";
import { priceTagTexture, useProductTexture } from "./textures.js";
import { slotSpec } from "./layout.js";
import { useScene } from "./sceneState.js";
import { useUi } from "../store/ui.js";

const frameMaterial = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55, metalness: 0.15 });
const glassMaterial = new THREE.MeshPhysicalMaterial({ color: "#bfe6f2", transparent: true, opacity: 0.13, roughness: 0.05, depthWrite: false });
const glowMaterial = new THREE.MeshBasicMaterial({ color: "#d8f3ff" });
const glassGeometry = new THREE.PlaneGeometry(1, 1);
const glowGeometry = new THREE.BoxGeometry(1, 0.03, 0.04);
// eslint-disable-next-line react-refresh/only-export-components
export function disposeBayAssets() {
  frameMaterial.dispose();
  glassMaterial.dispose();
  glowMaterial.dispose();
  glassGeometry.dispose();
  glowGeometry.dispose();
}

const noRaycast = () => null;

/** One product on the shelf: packs with the product image, hover outline, click opens the product card. */
function Pack({ product, slot, bay, slotWidth }) {
  const texture = useProductTexture(product);
  const mesh = useRef();
  const openProduct = useUi((s) => s.openProduct);
  const setHovered = useScene((s) => s.setHovered);
  const out = product.stock <= 0;
  const spec = slotSpec(bay.kind, slot.level, bay.levels);
  const geometry = useMemo(() => packGeometry(slot.packType, slot.copies, slotWidth), [slot.packType, slot.copies, slotWidth]);
  const material = useMemo(() => new THREE.MeshStandardMaterial({ roughness: 0.55, metalness: 0.02 }), []);
  const hovered = useRef(false);

  useEffect(() => () => material.dispose(), [material]);
  useEffect(() => {
    material.map = texture;
    material.emissiveMap = texture; // lets the hover glow keep the pack's own colours
    material.color.set(out ? "#6f7773" : "#ffffff");
    material.needsUpdate = true;
  }, [texture, out, material]);

  // hover glow + a pulse while this product is the one the customer searched for
  useFrame(({ clock }) => {
    const pulse = useScene.getState().highlightId === product._id ? 0.3 + 0.25 * Math.sin(clock.elapsedTime * 6) : 0;
    material.emissive.setScalar(hovered.current ? 0.38 : pulse);
  });

  const lx = -bay.width / 2 + (slot.col + 0.5) * slotWidth;
  return (
    <mesh
      ref={mesh}
      geometry={geometry}
      material={material}
      position={[lx, spec.y, spec.z]}
      rotation={[spec.tilt, 0, 0]}
      onPointerOver={(e) => {
        e.stopPropagation();
        hovered.current = true;
        document.body.style.cursor = "pointer";
        setHovered({ product, x: e.clientX, y: e.clientY });
      }}
      onPointerMove={(e) => {
        e.stopPropagation();
        setHovered({ product, x: e.clientX, y: e.clientY });
      }}
      onPointerOut={() => {
        hovered.current = false;
        document.body.style.cursor = "";
        setHovered(null);
      }}
      onClick={(e) => {
        if (e.delta > 6) return; // it was a drag to look around, not a click
        e.stopPropagation();
        openProduct(product);
      }}
    />
  );
}

/** Frame + price rails are cheap and always shown; packs only while the aisle is near (streaming). */
function Bay({ bay, productsById, active }) {
  const slotWidth = bay.width / bay.slotsPerLevel;
  const frame = useMemo(() => frameGeometry(bay), [bay]);
  const rail = useMemo(() => priceRailGeometry(bay), [bay]);

  // Rebuilt only when a price / stock the tags show actually changed
  const tagKey = bay.slots.map((s) => {
    const p = productsById.get(s.productId);
    return p ? `${p.price}|${p.discountPrice}|${p.stock <= 0 ? 0 : p.stock <= 5 ? 1 : 2}|${p.name}` : "";
  }).join("~");
  const tagTexture = useMemo(() => (active ? priceTagTexture(bay, productsById) : null), [active, tagKey]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => () => tagTexture?.dispose(), [tagTexture]);
  const tagMaterial = useMemo(() => new THREE.MeshBasicMaterial({ map: tagTexture }), [tagTexture]);
  useEffect(() => () => tagMaterial.dispose(), [tagMaterial]);

  return (
    <group position={bay.position} rotation={[0, bay.rotationY, 0]}>
      <mesh geometry={frame} material={frameMaterial} raycast={noRaycast} />
      {active && tagTexture && <mesh geometry={rail} material={tagMaterial} raycast={noRaycast} />}
      {bay.kind === "chiller" && (
        <>
          <mesh geometry={glassGeometry} material={glassMaterial} scale={[bay.width - 0.1, bay.height - 0.45, 1]} position={[0, (bay.height - 0.25) / 2 + 0.1, bay.depth / 2 + 0.02]} raycast={noRaycast} renderOrder={3} />
          <mesh geometry={glowGeometry} material={glowMaterial} scale={[bay.width - 0.1, 1, 1]} position={[0, bay.height - 0.24, bay.depth / 2 - 0.05]} raycast={noRaycast} />
        </>
      )}
      {active &&
        bay.slots.map((slot) => {
          const product = productsById.get(slot.productId);
          return product ? <Pack key={slot.productId} product={product} slot={slot} bay={bay} slotWidth={slotWidth} /> : null;
        })}
    </group>
  );
}

export default memo(Bay);
