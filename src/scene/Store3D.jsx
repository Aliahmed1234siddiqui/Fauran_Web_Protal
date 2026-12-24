import { Component, useEffect, useMemo, useState } from "react";
import { Canvas } from "@react-three/fiber";
import { PerformanceMonitor } from "@react-three/drei";
import { disposeAllTextures } from "./textures.js";
import { disposeGeometries } from "./geometry.js";
import Bay, { disposeBayAssets } from "./Bay.jsx";
import World from "./World.jsx";
import Player from "./Player.jsx";
import Hud from "./hud/Hud.jsx";
import { useScene } from "./sceneState.js";

class CanvasBoundary extends Component {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch(error) {
    console.error("3D store failed:", error);
    this.props.onFail?.(error);
  }
  render() {
    return this.state.failed ? null : this.props.children;
  }
}

/** The walk-in 3D store. Lazy loaded: the three.js code only downloads when a customer opens it. */
export default function Store3D({ layout, catalog, storeName, storeId, onFail }) {
  const [dpr, setDpr] = useState(1.5);
  const [ready, setReady] = useState(false);
  const active = useScene((s) => s.activeAisles);
  const reducedMotion = useMemo(() => window.matchMedia?.("(prefers-reduced-motion: reduce)").matches, []);

  const productsById = useMemo(() => {
    const map = new Map();
    (catalog?.categories || []).forEach((c) => c.products.forEach((p) => map.set(p._id, p)));
    return map;
  }, [catalog]);
  const activeSet = useMemo(() => new Set(active), [active]);

  // the store is "ready" once the first aisles are mounted (or after a short timeout)
  useEffect(() => {
    if (active.length > 0) setReady(true);
  }, [active]);
  useEffect(() => {
    const id = setTimeout(() => setReady(true), 3500);
    return () => clearTimeout(id);
  }, []);

  useEffect(
    () => () => {
      useScene.getState().reset();
      disposeAllTextures();
      disposeGeometries();
      disposeBayAssets();
    },
    []
  );

  return (
    <div className="relative h-full w-full overflow-hidden bg-[#dbe7e6]">
      <CanvasBoundary onFail={onFail}>
        <Canvas
          flat
          dpr={[1, dpr]}
          camera={{ position: [0, 1.6, 8], fov: 70 }}
          gl={{ antialias: true, powerPreference: "high-performance" }}
          onCreated={({ gl }) => gl.domElement.addEventListener("webglcontextlost", (e) => { e.preventDefault(); onFail?.(new Error("WebGL context lost")); })}
          aria-label="3D store. Use the list view for a keyboard-friendly alternative."
        >
          <PerformanceMonitor onDecline={() => setDpr(1)} onIncline={() => setDpr(1.5)} flipflops={3} />
          <World layout={layout} storeName={storeName} />
          {layout.bays.map((bay) => (
            <Bay key={bay.id} bay={bay} productsById={productsById} active={activeSet.has(bay.aisleId)} />
          ))}
          {layout.island && <Bay bay={layout.island} productsById={productsById} active />}
          <Player layout={layout} reducedMotion={reducedMotion} resetKey={storeId} productsById={productsById} />
        </Canvas>
      </CanvasBoundary>
      <Hud layout={layout} ready={ready} storeName={storeName} />
    </div>
  );
}
