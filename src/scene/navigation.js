import { useScene } from "./sceneState.js";

/** Walk to the shelf slot of a product and make it pulse. Returns false if it is not in the store. */
export function walkToProduct(layout, product) {
  const info = layout.productIndex[product._id];
  if (!info) return false;
  const scene = useScene.getState();
  scene.walkTo({ x: info.standX, z: info.standZ, lookAt: { x: info.x, y: info.y, z: info.z } });
  scene.setHighlight(product._id);
  setTimeout(() => {
    if (useScene.getState().highlightId === product._id) useScene.getState().setHighlight(null);
  }, 7000);
  return true;
}

/** Jump to the mouth of an aisle, looking down it. */
export function teleportToAisle(layout, aisleId) {
  const aisle = layout.aisles.find((a) => a.id === aisleId);
  if (!aisle) return;
  useScene.getState().walkTo({
    x: aisle.x,
    z: aisle.zStart + 1.4,
    instant: true,
    lookAt: { x: aisle.x, y: 1.3, z: aisle.zEnd },
  });
}
