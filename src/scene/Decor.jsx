import { useEffect, useMemo, useRef, useState } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { useUi } from "../store/ui.js";
import { player } from "./sceneState.js";

const DARK = "#08403a";

const noRaycast = () => null;

// ------------------------------------------------------------------ poster images
//
// Every picture dropped into  src/assets/posters/  (jpg, png or webp, any size) is hung in the store automatically.
// - Pictures are shrunk to MAX_TEX px on load, so a 4 MB original costs the same as a small one.
// - One texture per picture, shared by every place it hangs.
// - A picture is only loaded while the player is within LOAD_RADIUS metres of a spot that shows it
//   and is released again when they walk away, so 20 or 200 pictures never sit in memory together.

const files = import.meta.glob("../assets/posters/*.{jpg,jpeg,png,webp}", { eager: true, query: "?url", import: "default" });
const POSTERS = Object.keys(files).sort().map((k) => files[k]);

const MAX_TEX = 1024;
const LOAD_RADIUS = 26;
const UNLOAD_RADIUS = 34;

const cache = new Map(); // url -> { refs, texture, listeners, dead }

function acquire(url, onReady) {
  let e = cache.get(url);
  if (!e) {
    e = { refs: 0, texture: null, listeners: new Set(), dead: false };
    cache.set(url, e);
    const img = new Image();
    img.decoding = "async";
    img.onload = () => {
      if (e.dead) return;
      const k = Math.min(1, MAX_TEX / Math.max(img.width, img.height));
      const canvas = document.createElement("canvas");
      canvas.width = Math.max(1, Math.round(img.width * k));
      canvas.height = Math.max(1, Math.round(img.height * k));
      canvas.getContext("2d").drawImage(img, 0, 0, canvas.width, canvas.height);
      const t = new THREE.CanvasTexture(canvas);
      t.colorSpace = THREE.SRGBColorSpace;
      t.anisotropy = 8;
      t.userData.aspect = canvas.width / canvas.height;
      e.texture = t;
      e.listeners.forEach((fn) => fn(t));
    };
    img.onerror = () => console.error("poster failed to load:", url);
    img.src = url;
  }
  e.refs += 1;
  e.listeners.add(onReady);
  if (e.texture) onReady(e.texture);
  return () => {
    e.listeners.delete(onReady);
    e.refs -= 1;
    if (e.refs <= 0) {
      e.dead = true;
      e.texture?.dispose();
      cache.delete(url);
    }
  };
}

// ------------------------------------------------------------------ wall posters

/** Framed poster. Faces local +z; rotationY turns it to face into the store. `size` is the biggest side. */
function Poster({ src, position, rotationY = 0, size = 1.7 }) {
  const [texture, setTexture] = useState(null);
  const [near, setNear] = useState(false);
  const clock = useRef(Math.random()); // spread the distance checks over time

  useFrame((_, dt) => {
    clock.current += dt;
    if (clock.current < 0.5) return;
    clock.current = 0;
    const d = Math.hypot(player.x - position[0], player.z - position[2]);
    if (!near && d < LOAD_RADIUS) setNear(true);
    else if (near && d > UNLOAD_RADIUS) setNear(false);
  });

  useEffect(() => {
    if (!near) return undefined;
    const release = acquire(src, setTexture);
    return () => {
      release();
      setTexture(null);
    };
  }, [near, src]);

  // fit the picture inside a size x size box, keeping its proportions
  const aspect = texture?.userData.aspect || 1;
  const w = aspect >= 1 ? size : size * aspect;
  const h = aspect >= 1 ? size / aspect : size;

  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      <mesh position={[0, 0, 0.02]} raycast={noRaycast}>
        <boxGeometry args={[w + 0.14, h + 0.14, 0.04]} />
        <meshStandardMaterial color={DARK} roughness={0.6} />
      </mesh>
      <mesh position={[0, 0, 0.06]} raycast={noRaycast} renderOrder={2}>
        <planeGeometry args={[w, h]} />
        {/* key: the material must be rebuilt when the picture arrives, or it stays blank */}
        <meshBasicMaterial key={texture ? "tex" : "blank"} map={texture} color={texture ? "#ffffff" : "#e4ece8"} toneMapped={false} polygonOffset polygonOffsetFactor={-2} polygonOffsetUnits={-2} />
      </mesh>
    </group>
  );
}

/** Posters on the back wall and along both side walls. The pictures are dealt out in turn, so a long store shows them all. */
export function WallPosters({ layout }) {
  const { halfWidth: hw, depth } = layout;
  const items = useMemo(() => {
    if (!POSTERS.length) return [];
    const list = [];
    let n = 0;
    const next = () => POSTERS[n++ % POSTERS.length];

    // back wall
    const count = Math.max(1, Math.floor((hw * 2) / 5));
    for (let i = 0; i < count; i++) {
      list.push({ key: `b${i}`, src: next(), size: 1.8, position: [(i - (count - 1) / 2) * 5, 1.55, -depth + 0.04], rotationY: 0 });
    }
    // side walls: one every 5 m, starting in the entrance zone
    for (let z = -3.5, i = 0; z > -depth + 2; z -= 5, i++) {
      list.push({ key: `l${i}`, src: next(), size: 1.6, position: [-hw + 0.04, 1.5, z], rotationY: Math.PI / 2 });
      list.push({ key: `r${i}`, src: next(), size: 1.6, position: [hw - 0.04, 1.5, z], rotationY: -Math.PI / 2 });
    }
    return list;
  }, [hw, depth]);

  return (
    <>
      {items.map(({ key, ...p }) => <Poster key={key} {...p} />)}
      <HangingPosters layout={layout} />
    </>
  );
}

/**
 * Two double-sided posters hung from the ceiling just inside the door, straight ahead of the spawn point,
 * so they are the first thing a customer sees (the wall posters are to the sides or far back).
 */
function HangingPosters({ layout }) {
  const H = layout.config.ceilingHeight;
  const size = 1.1;
  const y = 2.45;
  const z = -layout.config.frontZone + 0.9;
  if (!POSTERS.length) return null;
  return [-1, 1].map((s, i) => {
    const src = POSTERS[i % POSTERS.length];
    const pos = [s * 2.7, y, z];
    return (
      <group key={s}>
        <Poster src={src} position={pos} rotationY={0} size={size} />
        <Poster src={src} position={pos} rotationY={Math.PI} size={size} />
        {[-1, 1].map((c) => (
          <mesh key={c} position={[s * 2.7 + c * (size / 2), (H + y) / 2 + size / 4, z]} raycast={noRaycast}>
            <cylinderGeometry args={[0.008, 0.008, H - y - size / 2, 4]} />
            <meshBasicMaterial color="#555" />
          </mesh>
        ))}
      </group>
    );
  });
}

// ------------------------------------------------------------------ cashier


const SKIN = "#c4926f";
const HAIR = "#17120f";
const POLO = "#15594a"; // Fauran Mart uniform green
const POLO_DARK = "#0f4337";
const PANTS = "#1b1d20";
const YELLOW = "#f2b71f";

const Part = ({ color, rough = 0.8, children, ...props }) => (
  <mesh {...props}>
    {children}
    <meshStandardMaterial color={color} roughness={rough} />
  </mesh>
);

/** The Fauran bag-and-bolt logo, flat, for the cap and the shirt. */
function Logo({ scale = 1, ...props }) {
  return (
    <group scale={scale} {...props}>
      <mesh><boxGeometry args={[0.06, 0.06, 0.006]} /><meshStandardMaterial color="#f4f7f5" roughness={0.6} /></mesh>
      <mesh position={[0, 0, 0.005]}><boxGeometry args={[0.014, 0.04, 0.006]} /><meshStandardMaterial color={YELLOW} roughness={0.5} /></mesh>
      <mesh position={[0, 0.034, 0]}><torusGeometry args={[0.018, 0.004, 6, 12, Math.PI]} /><meshStandardMaterial color={POLO_DARK} /></mesh>
    </group>
  );
}

/**
 * The man at the checkout in the Fauran Mart uniform: green cap and polo shirt with the logo, dark trousers,
 * dark hair, short beard, hands in front of him. He stands behind the counter facing the shop floor;
 * click him to open the cart.
 */
export function Cashier({ layout }) {
  const openCart = useUi((s) => s.openCart);
  const [x, , z] = layout.cashier.position;

  return (
    <group
      position={[x, 0, z]}
      rotation={[0, Math.PI, 0]}
      onPointerOver={(e) => { e.stopPropagation(); document.body.style.cursor = "pointer"; }}
      onPointerOut={() => { document.body.style.cursor = ""; }}
      onClick={(e) => { if (e.delta > 6) return; e.stopPropagation(); openCart(); }}
    >
      {/* shoes and trousers */}
      {[-1, 1].map((s) => (
        <group key={s}>
          <Part color="#15110f" position={[s * 0.1, 0.04, 0.05]}><boxGeometry args={[0.12, 0.08, 0.28]} /></Part>
          <Part color={PANTS} position={[s * 0.1, 0.5, 0]}><cylinderGeometry args={[0.095, 0.082, 0.9, 12]} /></Part>
        </group>
      ))}
      <Part color="#0e0e10" position={[0, 0.93, 0]}><cylinderGeometry args={[0.2, 0.2, 0.06, 16]} /></Part>

      {/* polo shirt: body, shoulders, collar, placket, chest logo */}
      <Part color={POLO} position={[0, 1.2, 0]}><boxGeometry args={[0.45, 0.62, 0.25]} /></Part>
      <Part color={POLO} position={[0, 1.47, 0]}><boxGeometry args={[0.51, 0.09, 0.26]} /></Part>
      {[-1, 1].map((s) => (
        <Part key={s} color={POLO_DARK} position={[s * 0.05, 1.53, 0.1]} rotation={[0.2, 0, -s * 0.5]}><boxGeometry args={[0.08, 0.05, 0.02]} /></Part>
      ))}
      <Part color={POLO_DARK} position={[0, 1.38, 0.128]}><boxGeometry args={[0.035, 0.2, 0.006]} /></Part>
      <Logo position={[0.12, 1.3, 0.13]} scale={0.9} />
      <Part color={YELLOW} position={[0.12, 1.22, 0.128]}><boxGeometry args={[0.07, 0.012, 0.004]} /></Part>

      {/* short sleeves with the yellow band, bare forearms brought forward and in */}
      {[-1, 1].map((s) => (
        <group key={s} position={[s * 0.275, 1.44, 0]} rotation={[0, 0, s * 0.06]}>
          <Part color={POLO} position={[0, -0.09, 0]}><cylinderGeometry args={[0.066, 0.064, 0.2, 10]} /></Part>
          <Part color={YELLOW} position={[0, -0.15, 0]}><cylinderGeometry args={[0.067, 0.067, 0.025, 10]} /></Part>
          <Part color={SKIN} position={[0, -0.22, 0]}><cylinderGeometry args={[0.048, 0.045, 0.14, 10]} /></Part>
          <group position={[0, -0.3, 0]} rotation={[-1.1, -s * 0.42, 0, "YXZ"]}>
            <Part color={SKIN} position={[0, -0.13, 0]}><cylinderGeometry args={[0.045, 0.04, 0.27, 10]} /></Part>
            <Part color={SKIN} position={[0, -0.29, 0]}><sphereGeometry args={[0.04, 10, 10]} /></Part>
          </group>
        </group>
      ))}

      {/* neck */}
      <Part color={SKIN} position={[0, 1.57, 0]}><cylinderGeometry args={[0.048, 0.055, 0.1, 10]} /></Part>

      {/* head */}
      <group position={[0, 1.7, 0]}>
        <Part color={SKIN} rough={0.7} scale={[0.95, 1.15, 1]}><sphereGeometry args={[0.105, 20, 16]} /></Part>
        {/* hair showing at the sides and back under the cap */}
        <Part color={HAIR} rough={0.95} position={[0, 0.02, -0.012]} rotation={[-0.28, 0, 0]} scale={[1, 1.12, 1.04]}>
          <sphereGeometry args={[0.112, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.5]} />
        </Part>
        {/* green Fauran cap: crown, brim, logo */}
        <Part color={POLO} rough={0.85} position={[0, 0.065, -0.004]} rotation={[-0.1, 0, 0]}>
          <sphereGeometry args={[0.121, 22, 14, 0, Math.PI * 2, 0, Math.PI * 0.5]} />
        </Part>
        <Part color={POLO_DARK} rough={0.85} position={[0, 0.07, 0.15]} rotation={[0.18, 0, 0]}><boxGeometry args={[0.19, 0.01, 0.1]} /></Part>
        <Logo position={[0, 0.147, 0.086]} rotation={[-0.785, 0, 0]} scale={0.7} />
        {/* beard along the jaw and chin, moustache, mouth */}
        <Part color="#1b1511" rough={0.95} position={[0, -0.012, 0.012]} scale={[1.0, 1.15, 1.05]}>
          <sphereGeometry args={[0.109, 20, 14, 0, Math.PI * 2, Math.PI * 0.52, Math.PI * 0.48]} />
        </Part>
        <Part color="#1b1511" rough={0.95} position={[0, -0.03, 0.112]}><boxGeometry args={[0.07, 0.014, 0.014]} /></Part>
        <Part color="#8d4a3d" position={[0, -0.05, 0.109]} scale={[1, 0.4, 0.5]}><sphereGeometry args={[0.02, 8, 8]} /></Part>
        {/* face: eyes, brows, nose, ears */}
        {[-1, 1].map((s) => (
          <group key={s}>
            <Part color="#120e0b" position={[s * 0.04, 0.02, 0.098]}><sphereGeometry args={[0.011, 8, 8]} /></Part>
            <Part color={HAIR} position={[s * 0.04, 0.045, 0.1]} rotation={[0, 0, s * 0.08]}><boxGeometry args={[0.046, 0.009, 0.01]} /></Part>
            <Part color={SKIN} position={[s * 0.108, 0, 0]}><sphereGeometry args={[0.02, 8, 8]} /></Part>
          </group>
        ))}
        <Part color="#b8845f" position={[0, -0.008, 0.108]}><sphereGeometry args={[0.017, 8, 8]} /></Part>
      </group>
    </group>
  );
}
