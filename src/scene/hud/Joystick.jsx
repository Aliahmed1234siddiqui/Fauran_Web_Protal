import { useEffect, useRef } from "react";
import { input } from "../sceneState.js";

const R = 50;

/** Virtual joystick for phones: drives the same movement input as WASD. */
export default function Joystick() {
  const pad = useRef(null);
  const knob = useRef(null);
  const active = useRef(null);

  useEffect(() => () => { input.moveX = 0; input.moveY = 0; }, []);

  const set = (e) => {
    const r = pad.current.getBoundingClientRect();
    let dx = e.clientX - (r.left + r.width / 2);
    let dy = e.clientY - (r.top + r.height / 2);
    const len = Math.hypot(dx, dy);
    if (len > R) { dx = (dx / len) * R; dy = (dy / len) * R; }
    knob.current.style.transform = `translate(${dx}px, ${dy}px)`;
    input.moveX = dx / R;
    input.moveY = -dy / R;
  };
  const stop = () => {
    active.current = null;
    knob.current.style.transform = "translate(0,0)";
    input.moveX = 0;
    input.moveY = 0;
  };

  return (
    <div
      ref={pad}
      role="application"
      aria-label="Walking joystick"
      className="absolute bottom-6 left-6 grid h-28 w-28 touch-none place-items-center rounded-full bg-white/40 ring-2 ring-white/70 backdrop-blur"
      onPointerDown={(e) => { active.current = e.pointerId; e.currentTarget.setPointerCapture(e.pointerId); set(e); }}
      onPointerMove={(e) => active.current === e.pointerId && set(e)}
      onPointerUp={stop}
      onPointerCancel={stop}
    >
      <div ref={knob} className="h-12 w-12 rounded-full bg-brand shadow-card" />
    </div>
  );
}
