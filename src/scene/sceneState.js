import { create } from "zustand";

/** Values that change every frame live here (no React re-render): read by the minimap and the HUD. */
export const player = { x: 0, z: 0, yaw: 0 };
/** Virtual joystick / touch input, -1..1 */
export const input = { moveX: 0, moveY: 0 };

export const useScene = create((set) => ({
  hovered: null, // { product, x, y } for the tooltip
  highlightId: null, // product pulsing after a search
  walkTarget: null, // { x, z, lookAt?: {x,z}, id } set by search / category menu / floor click
  activeAisles: [],
  introDone: false,
  setHovered: (hovered) => set({ hovered }),
  setHighlight: (highlightId) => set({ highlightId }),
  walkTo: (target) => set({ walkTarget: { ...target, id: Math.random() } }),
  clearWalk: () => set({ walkTarget: null }),
  setActiveAisles: (activeAisles) => set({ activeAisles }),
  finishIntro: () => set({ introDone: true }),
  reset: () => set({ hovered: null, highlightId: null, walkTarget: null, activeAisles: [], introDone: false }),
}));
