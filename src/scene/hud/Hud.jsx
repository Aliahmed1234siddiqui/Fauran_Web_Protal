import { useEffect, useState } from "react";
import { ChevronDown, SkipForward } from "lucide-react";
import { useScene } from "../sceneState.js";
import { teleportToAisle } from "../navigation.js";
import { discountPercent, effectivePrice, formatPKR } from "../../utils/format.js";
import Logo from "../../components/layout/Logo.jsx";
import Minimap from "./Minimap.jsx";
import Joystick from "./Joystick.jsx";

const isTouch = () => window.matchMedia?.("(pointer: coarse)").matches;

export function LoadingScreen({ done, storeName }) {
  const [gone, setGone] = useState(false);
  useEffect(() => {
    if (!done) return undefined;
    const id = setTimeout(() => setGone(true), 500);
    return () => clearTimeout(id);
  }, [done]);
  if (gone) return null;
  return (
    <div role="status" aria-label="Loading the store" className={`absolute inset-0 z-20 grid place-items-center bg-hero transition-opacity duration-500 ${done ? "opacity-0" : "opacity-100"}`}>
      <div className="w-64 text-center">
        <Logo light />
        <p className="mt-6 text-sm text-white/80">Opening {storeName || "Fauran Mart"}...</p>
        <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-white/20">
          <div className={`h-full rounded-full bg-brand-amber transition-all ease-out ${done ? "w-full duration-300" : "w-[88%] duration-[1800ms]"}`} />
        </div>
      </div>
    </div>
  );
}

function Tooltip() {
  const hovered = useScene((s) => s.hovered);
  if (!hovered) return null;
  const { product, x, y } = hovered;
  const off = discountPercent(product);
  return (
    <div className="pointer-events-none fixed z-30 max-w-56 -translate-x-1/2 -translate-y-full rounded-xl bg-[#08403a]/95 px-3 py-2 text-white shadow-card" style={{ left: x, top: y - 16 }}>
      <p className="text-sm font-semibold leading-tight">{product.name}</p>
      <p className="text-xs opacity-80">{product.unit}</p>
      <p className="mt-0.5 text-sm font-bold text-brand-amber">
        {product.stock <= 0 ? "Out of stock" : formatPKR(effectivePrice(product))}
        {off > 0 && product.stock > 0 && <span className="ml-1.5 text-xs font-normal text-white/60 line-through">{formatPKR(product.price)}</span>}
      </p>
    </div>
  );
}

function HelpHint() {
  const [show, setShow] = useState(true);
  useEffect(() => {
    const id = setTimeout(() => setShow(false), 9000);
    return () => clearTimeout(id);
  }, []);
  const touch = isTouch();
  return (
    <div className={`pointer-events-none absolute bottom-3 ${touch ? "left-40" : "left-3"} max-w-xs rounded-xl bg-[#08403a]/85 px-3 py-2 text-xs text-white transition-opacity duration-1000 ${show ? "opacity-100" : "opacity-0"}`}>
      {touch ? "Joystick to walk, drag to look, tap a product." : "Drag to look. W A S D or arrow keys to walk (Shift to run). Click the floor to walk there, click a product to open it."}
    </div>
  );
}

function AisleMenu({ layout }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="absolute left-3 top-3">
      <button onClick={() => setOpen(!open)} aria-expanded={open} className="flex items-center gap-1.5 rounded-xl bg-card/95 px-3 py-2 text-sm font-semibold text-brand-dark shadow-card">
        Aisles <ChevronDown className={`h-4 w-4 transition ${open ? "rotate-180" : ""}`} />
      </button>
      {open && (
        <ul className="mt-1 max-h-72 w-60 overflow-y-auto rounded-xl bg-card p-1 shadow-card" role="menu">
          {layout.aisles.map((a) => (
            <li key={a.id}>
              <button
                role="menuitem"
                onClick={() => { teleportToAisle(layout, a.id); setOpen(false); }}
                className="flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-sm hover:bg-brand-surface"
              >
                <span className="truncate">{a.name}</span>
                <span className="ml-2 text-xs text-ink-2">{a.productCount}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export default function Hud({ layout, ready, storeName }) {
  const introDone = useScene((s) => s.introDone);
  const finishIntro = useScene((s) => s.finishIntro);
  return (
    <>
      <LoadingScreen done={ready} storeName={storeName} />
      <Tooltip />
      {ready && <AisleMenu layout={layout} />}
      {ready && !introDone && (
        <button onClick={finishIntro} className="absolute right-3 top-3 flex items-center gap-1.5 rounded-xl bg-card/95 px-3 py-2 text-sm font-semibold text-brand-dark shadow-card">
          Skip <SkipForward className="h-4 w-4" />
        </button>
      )}
      {ready && <Minimap layout={layout} />}
      {ready && isTouch() && <Joystick />}
      {ready && <HelpHint />}
    </>
  );
}
