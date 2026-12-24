import { useEffect, useRef, useState } from "react";
import { Map as MapIcon, Minimize2 } from "lucide-react";
import { player, useScene } from "../sceneState.js";

const W = 170;

/** Top-down map: aisles, counter and where you are. Click it to walk there. Collapsible. */
export default function Minimap({ layout }) {
  const canvas = useRef(null);
  const [open, setOpen] = useState(() => window.innerWidth > 700);
  const walkTo = useScene((s) => s.walkTo);
  const width = layout.halfWidth * 2;
  const height = Math.min(260, Math.max(90, (layout.depth / width) * W));
  const sx = W / width;
  const sy = height / layout.depth;
  const toMap = (x, z) => [(x + layout.halfWidth) * sx, height + z * sy];

  useEffect(() => {
    if (!open) return undefined;
    const ctx = canvas.current.getContext("2d");
    const draw = () => {
      ctx.clearRect(0, 0, W, height);
      ctx.fillStyle = "#f6f8f6";
      ctx.fillRect(0, 0, W, height);
      ctx.fillStyle = "#0d8577";
      for (const a of layout.aisles) {
        const [x, y] = toMap(a.x - a.width / 2, a.zStart);
        ctx.globalAlpha = a.empty ? 0.35 : 0.85;
        ctx.fillRect(x, y, a.width * sx, a.length * sy);
      }
      ctx.globalAlpha = 1;
      ctx.fillStyle = "#f6f8f6"; // walkway between the shelf rows
      for (const a of layout.aisles) {
        const [x, y] = toMap(a.x - 1.2, a.zStart);
        ctx.fillRect(x, y, 2.4 * sx, a.length * sy);
      }
      ctx.fillStyle = "#fdae8b";
      const [cx, cy] = toMap(layout.counter.position[0] - layout.counter.width / 2, layout.counter.position[2] - 0.5);
      ctx.fillRect(cx, cy, layout.counter.width * sx, 1 * sy);
      // you
      const [px, py] = toMap(player.x, player.z);
      const fx = -Math.sin(player.yaw);
      const fz = -Math.cos(player.yaw);
      const ang = Math.atan2(fz, fx);
      ctx.save();
      ctx.translate(px, py);
      ctx.rotate(ang);
      ctx.fillStyle = "#d62828";
      ctx.beginPath();
      ctx.moveTo(7, 0);
      ctx.lineTo(-4, 4);
      ctx.lineTo(-4, -4);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    };
    draw();
    const id = setInterval(draw, 100);
    return () => clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, layout, height]);

  if (!open) {
    return (
      <button onClick={() => setOpen(true)} className="absolute bottom-3 right-3 rounded-xl bg-card/95 p-2.5 shadow-card" aria-label="Show map">
        <MapIcon className="h-5 w-5 text-brand-dark" />
      </button>
    );
  }
  return (
    <div className="absolute bottom-3 right-3 overflow-hidden rounded-xl bg-card/95 shadow-card">
      <div className="flex items-center justify-between px-2 py-1">
        <span className="text-xs font-semibold text-brand-dark">Store map</span>
        <button onClick={() => setOpen(false)} aria-label="Hide map" className="rounded p-0.5 hover:bg-surface3">
          <Minimize2 className="h-3.5 w-3.5" />
        </button>
      </div>
      <canvas
        ref={canvas}
        width={W}
        height={height}
        className="block cursor-pointer"
        aria-label="Store map. Click to walk to a spot."
        onClick={(e) => {
          const r = e.currentTarget.getBoundingClientRect();
          const x = ((e.clientX - r.left) / r.width) * layout.halfWidth * 2 - layout.halfWidth;
          const z = ((e.clientY - r.top) / r.height - 1) * layout.depth;
          walkTo({ x: Math.min(layout.bounds.maxX, Math.max(layout.bounds.minX, x)), z: Math.min(layout.bounds.maxZ, Math.max(layout.bounds.minZ, z)) });
        }}
      />
    </div>
  );
}
