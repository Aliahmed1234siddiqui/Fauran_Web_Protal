import { useEffect, useLayoutEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { labelTexture } from "./textures.js";
import { useScene } from "./sceneState.js";
import { useUi } from "../store/ui.js";
import { Cashier, WallPosters } from "./Decor.jsx";

const BRAND = "#0d8577";
const DARK = "#08403a";
const AMBER = "#fdae8b";

const noRaycast = () => null;

function useDisposable(factory, deps) {
  const value = useMemo(factory, deps); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => () => value?.dispose?.(), [value]);
  return value;
}

function floorTexture(w, d) {
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const ctx = c.getContext("2d");
  ctx.fillStyle = "#f1eee6";
  ctx.fillRect(0, 0, 128, 128);
  ctx.fillStyle = "rgba(0,0,0,.05)";
  ctx.fillRect(0, 0, 128, 2);
  ctx.fillRect(0, 0, 2, 128);
  ctx.fillStyle = "rgba(255,255,255,.35)";
  ctx.fillRect(2, 2, 124, 40);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(w / 1.2, d / 1.2);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

function Floor({ layout }) {
  const walkTo = useScene((s) => s.walkTo);
  const width = layout.halfWidth * 2;
  const depth = layout.depth;
  const map = useDisposable(() => floorTexture(width, depth), [width, depth]);
  return (
    <mesh
      rotation={[-Math.PI / 2, 0, 0]}
      position={[0, 0, -depth / 2]}
      onClick={(e) => {
        if (e.delta > 6) return;
        const { minX, maxX, minZ, maxZ } = layout.bounds;
        walkTo({ x: Math.min(maxX, Math.max(minX, e.point.x)), z: Math.min(maxZ, Math.max(minZ, e.point.z)) });
      }}
    >
      <planeGeometry args={[width, depth]} />
      <meshStandardMaterial map={map} roughness={0.32} metalness={0.08} />
    </mesh>
  );
}

function Shell({ layout }) {
  const { halfWidth: hw, depth, config: cfg } = layout;
  const H = cfg.ceilingHeight;
  const wall = "#efe6d2";
  const doorHalf = 2.2;
  const sideW = hw - doorHalf;
  return (
    <group>
      {/* back + side walls */}
      <mesh position={[0, H / 2, -depth]} raycast={noRaycast}><planeGeometry args={[hw * 2, H]} /><meshStandardMaterial color={wall} roughness={0.9} /></mesh>
      <mesh position={[-hw, H / 2, -depth / 2]} rotation={[0, Math.PI / 2, 0]} raycast={noRaycast}><planeGeometry args={[depth, H]} /><meshStandardMaterial color={wall} roughness={0.9} /></mesh>
      <mesh position={[hw, H / 2, -depth / 2]} rotation={[0, -Math.PI / 2, 0]} raycast={noRaycast}><planeGeometry args={[depth, H]} /><meshStandardMaterial color={wall} roughness={0.9} /></mesh>
      {/* brand band along the walls */}
      <mesh position={[0, 2.9, -depth + 0.01]} raycast={noRaycast}><planeGeometry args={[hw * 2, 0.7]} /><meshStandardMaterial color={BRAND} /></mesh>
      <mesh position={[-hw + 0.01, 2.9, -depth / 2]} rotation={[0, Math.PI / 2, 0]} raycast={noRaycast}><planeGeometry args={[depth, 0.7]} /><meshStandardMaterial color={BRAND} /></mesh>
      <mesh position={[hw - 0.01, 2.9, -depth / 2]} rotation={[0, -Math.PI / 2, 0]} raycast={noRaycast}><planeGeometry args={[depth, 0.7]} /><meshStandardMaterial color={BRAND} /></mesh>
      {/* front wall with the door opening */}
      <mesh position={[-(doorHalf + sideW / 2), H / 2, 0]} raycast={noRaycast}><boxGeometry args={[sideW, H, 0.3]} /><meshStandardMaterial color={wall} roughness={0.9} /></mesh>
      <mesh position={[doorHalf + sideW / 2, H / 2, 0]} raycast={noRaycast}><boxGeometry args={[sideW, H, 0.3]} /><meshStandardMaterial color={wall} roughness={0.9} /></mesh>
      <mesh position={[0, (H + 2.7) / 2, 0]} raycast={noRaycast}><boxGeometry args={[doorHalf * 2, H - 2.7, 0.3]} /><meshStandardMaterial color={DARK} /></mesh>
      {/* glass doors and frames */}
      {[-1, 1].map((s) => (
        <group key={s} position={[s * doorHalf, 1.35, 0]}>
          <mesh raycast={noRaycast}><boxGeometry args={[0.1, 2.7, 0.34]} /><meshStandardMaterial color={AMBER} metalness={0.3} roughness={0.4} /></mesh>
          <mesh position={[-s * 0.7, 0, 0]} raycast={noRaycast}><boxGeometry args={[1.3, 2.6, 0.03]} /><meshPhysicalMaterial color="#cfeee6" transparent opacity={0.18} roughness={0.05} depthWrite={false} /></mesh>
        </group>
      ))}
      {/* ceiling */}
      <mesh position={[0, H, -depth / 2]} rotation={[Math.PI / 2, 0, 0]} raycast={noRaycast}><planeGeometry args={[hw * 2, depth]} /><meshBasicMaterial color="#f3f5f2" /></mesh>
      {/* outside pavement */}
      <mesh position={[0, -0.02, 14]} rotation={[-Math.PI / 2, 0, 0]} raycast={noRaycast}><planeGeometry args={[80, 28]} /><meshStandardMaterial color="#cdd5d0" roughness={0.95} /></mesh>
    </group>
  );
}

function CeilingLights({ layout }) {
  const ref = useRef();
  const { halfWidth: hw, depth, config: cfg } = layout;
  const spots = useMemo(() => {
    const list = [];
    for (let x = -hw + 2.5; x < hw - 1; x += 4.4) for (let z = -2.5; z > -depth + 1; z -= 4.4) list.push([x, z]);
    return list;
  }, [hw, depth]);
  useLayoutEffect(() => {
    const m = new THREE.Matrix4();
    spots.forEach(([x, z], i) => ref.current.setMatrixAt(i, m.makeTranslation(x, cfg.ceilingHeight - 0.03, z)));
    ref.current.instanceMatrix.needsUpdate = true;
  }, [spots, cfg.ceilingHeight]);
  return (
    <instancedMesh ref={ref} args={[null, null, spots.length]} raycast={noRaycast} frustumCulled={false}>
      <boxGeometry args={[2.4, 0.05, 0.7]} />
      <meshBasicMaterial color="#ffffff" />
    </instancedMesh>
  );
}

/** Pipes along every aisle and pillars at every aisle mouth, like the end-cap columns in a real store. */
function AisleDetails({ layout }) {
  const pillars = useRef();
  const { aisles, config: cfg } = layout;
  const list = useMemo(() => aisles.flatMap((a) => [-1, 1].map((s) => [a.x + s * (cfg.walkway / 2 + cfg.bayDepth + 0.12), a.zStart + 0.22])), [aisles, cfg]);
  useLayoutEffect(() => {
    const m = new THREE.Matrix4();
    list.forEach(([x, z], i) => pillars.current.setMatrixAt(i, m.makeTranslation(x, 1.3, z)));
    pillars.current.instanceMatrix.needsUpdate = true;
  }, [list]);
  return (
    <group>
      <instancedMesh ref={pillars} args={[null, null, list.length]} raycast={noRaycast} frustumCulled={false}>
        <boxGeometry args={[0.3, 2.6, 0.3]} />
        <meshStandardMaterial color={BRAND} roughness={0.5} />
      </instancedMesh>
      {aisles.map((a) => (
        <group key={a.id}>
          <mesh position={[a.x, cfg.ceilingHeight - 0.35, (a.zStart + a.zEnd) / 2]} rotation={[Math.PI / 2, 0, 0]} raycast={noRaycast}>
            <cylinderGeometry args={[0.05, 0.05, a.length, 8]} />
            <meshStandardMaterial color={AMBER} />
          </mesh>
          {/* floor markings: amber strip at the mouth of the aisle */}
          <mesh position={[a.x, 0.005, a.zStart + 0.6]} rotation={[-Math.PI / 2, 0, 0]} raycast={noRaycast}>
            <planeGeometry args={[cfg.walkway, 0.12]} />
            <meshBasicMaterial color={AMBER} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

function HangingSign({ position, rotationY = 0, texture, size = [2.6, 0.65] }) {
  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      <mesh raycast={noRaycast}>
        <planeGeometry args={size} />
        <meshBasicMaterial map={texture} />
      </mesh>
      {[-1, 1].map((s) => (
        <mesh key={s} position={[s * size[0] * 0.4, size[1] / 2 + 0.3, 0]} raycast={noRaycast}>
          <cylinderGeometry args={[0.01, 0.01, 0.6, 4]} />
          <meshBasicMaterial color="#555" />
        </mesh>
      ))}
    </group>
  );
}

function AisleSigns({ layout }) {
  const { aisles, config: cfg } = layout;
  const textures = useMemo(
    () => aisles.map((a) => labelTexture(a.name, { sub: a.empty ? "Empty aisle, coming soon" : `${a.productCount} products`, w: 768, h: 192 })),
    [aisles]
  );
  useEffect(() => () => textures.forEach((t) => t.dispose()), [textures]);
  const y = cfg.ceilingHeight - 0.95;
  return aisles.map((a, i) => (
    <group key={a.id}>
      <HangingSign position={[a.x, y, a.zStart - 0.5]} texture={textures[i]} />
      <HangingSign position={[a.x, y, a.zEnd + 0.5]} rotationY={Math.PI} texture={textures[i]} />
    </group>
  ));
}

function Entrance({ storeName }) {
  const texture = useDisposable(() => labelTexture(storeName || "Fauran Mart", { sub: "Fresh groceries, delivered fast", w: 1024, h: 256 }), [storeName]);
  return (
    <mesh position={[0, 3.2, 0.17]} raycast={noRaycast}>
      <planeGeometry args={[5.6, 1.2]} />
      <meshBasicMaterial map={texture} />
    </mesh>
  );
}

function Counter({ layout }) {
  const openCart = useUi((s) => s.openCart);
  const { counter } = layout;
  const sign = useDisposable(() => labelTexture("CHECKOUT", { sub: "Click to open your cart", w: 768, h: 192, bg: "#fdae8b", fg: "#08403a", accent: "#08403a" }), []);
  const hot = useRef(false);
  return (
    <group
      position={counter.position}
      onPointerOver={(e) => { e.stopPropagation(); hot.current = true; document.body.style.cursor = "pointer"; }}
      onPointerOut={() => { hot.current = false; document.body.style.cursor = ""; }}
      onClick={(e) => { if (e.delta > 6) return; e.stopPropagation(); openCart(); }}
    >
      <mesh position={[0, 0.5, 0]}><boxGeometry args={[counter.width, 1, counter.depth]} /><meshStandardMaterial color={DARK} roughness={0.5} /></mesh>
      <mesh position={[0, 1.02, 0]}><boxGeometry args={[counter.width + 0.1, 0.05, counter.depth + 0.1]} /><meshStandardMaterial color={AMBER} roughness={0.4} /></mesh>
      <mesh position={[-1.0, 1.0, 0]}><boxGeometry args={[1.3, 0.04, 0.5]} /><meshStandardMaterial color="#222" /></mesh>
      <mesh position={[0.9, 1.3, 0.1]}><boxGeometry args={[0.5, 0.35, 0.05]} /><meshStandardMaterial color="#111" emissive="#0d8577" emissiveIntensity={0.6} /></mesh>
      <mesh position={[0.9, 1.12, 0.1]}><boxGeometry args={[0.08, 0.2, 0.08]} /><meshStandardMaterial color="#222" /></mesh>
      <mesh position={[0, 2.55, 0]}><planeGeometry args={[2.4, 0.6]} /><meshBasicMaterial map={sign} side={THREE.DoubleSide} /></mesh>
      <mesh position={[-1.1, 2.1, 0]}><cylinderGeometry args={[0.02, 0.02, 1.2, 6]} /><meshBasicMaterial color="#555" /></mesh>
      <mesh position={[1.1, 2.1, 0]}><cylinderGeometry args={[0.02, 0.02, 1.2, 6]} /><meshBasicMaterial color="#555" /></mesh>
    </group>
  );
}

function IslandSign({ layout }) {
  const island = layout.island;
  const tex = useDisposable(() => labelTexture("FRESH DEALS", { sub: "Low prices every day", bg: "#d62828", w: 768, h: 192, accent: "#fdae8b" }), []);
  if (!island) return null;
  const [x, , z] = island.position;
  return (
    <group position={[x, 0, z]}>
      <mesh position={[0, 2.3, 0]} raycast={noRaycast}><planeGeometry args={[2.2, 0.55]} /><meshBasicMaterial map={tex} side={THREE.DoubleSide} /></mesh>
      <mesh position={[0, 1.5, 0]} raycast={noRaycast}><cylinderGeometry args={[0.025, 0.025, 2.2, 6]} /><meshStandardMaterial color="#555" /></mesh>
    </group>
  );
}

export default function World({ layout, storeName }) {
  return (
    <>
      <color attach="background" args={["#dbe7e6"]} />
      <fog attach="fog" args={["#e9f0ec", 24, 70]} />
      <hemisphereLight args={["#ffffff", "#cfd8d2", 1.15]} />
      <directionalLight position={[6, 12, 4]} intensity={0.9} />
      <ambientLight intensity={0.35} />
      <Floor layout={layout} />
      <Shell layout={layout} />
      <CeilingLights layout={layout} />
      <AisleDetails layout={layout} />
      <AisleSigns layout={layout} />
      <Entrance storeName={storeName} />
      <Counter layout={layout} />
      <Cashier layout={layout} />
      <WallPosters layout={layout} />
      <IslandSign layout={layout} />
    </>
  );
}
