import { lazy, Suspense, useEffect, useMemo } from "react";
import { useScene } from "../../scene/sceneState.js";
import { buildStoreLayout } from "../../scene/layout.js";
import ProductModal from "../../components/product/ProductModal.jsx";
import { sampleCategories } from "../../dev/seed.js";

const Store3D = lazy(() => import("../../scene/Store3D.jsx"));

/** DEV ONLY (/dev/store): the 3D store with a sample catalog, to work on the scene without the backend. */
export default function DevPreview() {
  const catalog = useMemo(() => ({ categories: sampleCategories() }), []);
  const layout = useMemo(() => buildStoreLayout(catalog.categories), [catalog]);

  // ?go=x,z,lookX,lookY,lookZ jumps inside (used to take screenshots)
  useEffect(() => {
    const go = new URLSearchParams(window.location.search).get("go");
    if (!go) return;
    const [x, z, lx, ly, lz] = go.split(",").map(Number);
    useScene.getState().finishIntro();
    useScene.getState().walkTo({ x, z, instant: true, lookAt: { x: lx, y: ly, z: lz } });
  }, []);
  return (
    <div style={{ height: "100dvh" }}>
      <Suspense fallback={<p className="p-6">Loading...</p>}>
        <Store3D layout={layout} catalog={catalog} storeName="Fauran Test Mart" storeId="dev" onFail={(e) => console.error("3D failed", e)} />
      </Suspense>
      <ProductModal />
    </div>
  );
}
