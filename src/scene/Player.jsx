import { useEffect, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { aislesNear } from "./layout.js";
import { input, player, useScene } from "./sceneState.js";
import { useUi } from "../store/ui.js";
import Trolley from "./Trolley.jsx";

const WALK_SPEED = 3.2;
const SPRINT = 1.7;
const INTRO_SECONDS = 3.4;
const lerpAngle = (a, b, t) => {
  let d = ((b - a + Math.PI) % (Math.PI * 2)) - Math.PI;
  if (d < -Math.PI) d += Math.PI * 2;
  return a + d * t;
};
const angleDiff = (a, b) => Math.abs(((b - a + Math.PI) % (Math.PI * 2)) - Math.PI);
const typing = () => ["INPUT", "TEXTAREA", "SELECT"].includes(document.activeElement?.tagName);

/** Pushes a circle out of the box obstacles (shelves, counter, island). */
function collide(pos, obstacles, radius) {
  for (const o of obstacles) {
    const cx = Math.min(Math.max(pos.x, o.minX), o.maxX);
    const cz = Math.min(Math.max(pos.z, o.minZ), o.maxZ);
    const dx = pos.x - cx;
    const dz = pos.z - cz;
    const d2 = dx * dx + dz * dz;
    if (d2 >= radius * radius) continue;
    if (d2 > 1e-8) {
      const d = Math.sqrt(d2);
      pos.x = cx + (dx / d) * radius;
      pos.z = cz + (dz / d) * radius;
    } else {
      // centre is inside the box: leave through the nearest side
      const left = pos.x - o.minX, right = o.maxX - pos.x, up = pos.z - o.minZ, down = o.maxZ - pos.z;
      const m = Math.min(left, right, up, down);
      if (m === left) pos.x = o.minX - radius;
      else if (m === right) pos.x = o.maxX + radius;
      else if (m === up) pos.z = o.minZ - radius;
      else pos.z = o.maxZ + radius;
    }
  }
}

/** Stand at the checkout counter this long (seconds) before the cart opens by itself, so walking past does nothing. */
const COUNTER_DWELL = 0.35;

export default function Player({ layout, reducedMotion, resetKey, productsById }) {
  const { camera, gl } = useThree();
  const cartRef = useRef();
  const keys = useRef({});
  const state = useRef({
    pos: new THREE.Vector3(0, layout.config.eyeHeight, 8),
    vel: new THREE.Vector3(),
    yaw: 0,
    pitch: -0.02,
    intro: reducedMotion ? 1 : 0,
    autoLook: null,
    bob: 0,
    streamClock: 1, // first frame streams at once
    lastAisles: "",
    counterTime: 0, // seconds spent at the checkout counter
    counterArmed: true, // the cart opens once per visit; leaving the counter re-arms it
  });

  // back to the entrance only for a different store (a price/stock refresh must not move the customer)
  useEffect(() => {
    const s = state.current;
    s.pos.set(0, layout.config.eyeHeight, 8);
    s.vel.set(0, 0, 0);
    s.yaw = 0;
    s.intro = reducedMotion ? 1 : 0;
    if (reducedMotion) useScene.getState().finishIntro();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [resetKey, reducedMotion]);

  useEffect(() => {
    camera.rotation.order = "YXZ";
    camera.fov = 70;
    camera.near = 0.1;
    camera.far = 90;
    camera.updateProjectionMatrix();
  }, [camera]);

  // keyboard
  useEffect(() => {
    const down = (e) => {
      if (typing() || e.metaKey || e.ctrlKey) return;
      const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
      if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", " "].includes(k)) e.preventDefault();
      keys.current[k] = true;
    };
    const up = (e) => { const k = e.key.length === 1 ? e.key.toLowerCase() : e.key; keys.current[k] = false; };
    const blur = () => { keys.current = {}; };
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    window.addEventListener("blur", blur);
    return () => {
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
      window.removeEventListener("blur", blur);
    };
  }, []);

  // drag to look (mouse and touch)
  useEffect(() => {
    const el = gl.domElement;
    let last = null;
    const down = (e) => { last = { x: e.clientX, y: e.clientY, id: e.pointerId }; };
    const move = (e) => {
      if (!last || e.pointerId !== last.id) return;
      const dx = e.clientX - last.x;
      const dy = e.clientY - last.y;
      last = { ...last, x: e.clientX, y: e.clientY };
      const s = state.current;
      if (dx || dy) s.autoLook = null;
      s.yaw += dx * 0.0042;
      s.pitch = Math.max(-1.25, Math.min(1.25, s.pitch + dy * 0.0036));
    };
    const end = () => { last = null; };
    el.addEventListener("pointerdown", down);
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", end);
    window.addEventListener("pointercancel", end);
    return () => {
      el.removeEventListener("pointerdown", down);
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", end);
      window.removeEventListener("pointercancel", end);
    };
  }, [gl]);

  useFrame((_, rawDelta) => {
    const delta = Math.min(rawDelta, 0.05);
    const s = state.current;
    const scene = useScene.getState();
    const cfg = layout.config;
    const k = keys.current;

    // ---- intro glide: from the pavement through the doors into the store
    if (!scene.introDone) {
      s.intro = Math.min(1, s.intro + delta / INTRO_SECONDS);
      const t = s.intro * s.intro * (3 - 2 * s.intro);
      s.pos.set(0, cfg.eyeHeight, 8 + (layout.spawn.z - 8) * t);
      s.pitch = -0.02 + 0.0 * t;
      if (s.intro >= 1) scene.finishIntro();
    } else {
      // ---- turning (arrow keys) and walking
      if (k.ArrowLeft) s.yaw += 1.9 * delta;
      if (k.ArrowRight) s.yaw -= 1.9 * delta;
      const fx = -Math.sin(s.yaw), fz = -Math.cos(s.yaw);
      const rx = Math.cos(s.yaw), rz = -Math.sin(s.yaw);
      let f = (k.w || k.ArrowUp ? 1 : 0) - (k.s || k.ArrowDown ? 1 : 0) + input.moveY;
      let r = (k.d ? 1 : 0) - (k.a ? 1 : 0) + input.moveX;
      let dirX = fx * f + rx * r;
      let dirZ = fz * f + rz * r;
      let len = Math.hypot(dirX, dirZ);
      const manual = len > 0.05;
      let speed = WALK_SPEED * (k.Shift ? SPRINT : 1);

      if (manual) {
        if (scene.walkTarget) scene.clearWalk();
        s.autoLook = null;
        if (len > 1) { dirX /= len; dirZ /= len; }
      } else if (scene.walkTarget?.instant) {
        s.pos.x = scene.walkTarget.x;
        s.pos.z = scene.walkTarget.z;
        s.vel.set(0, 0, 0);
        s.streamClock = 1; // mount the shelves around the new spot at once
        s.autoLook = scene.walkTarget.lookAt;
        scene.clearWalk();
        dirX = dirZ = 0;
      } else if (scene.walkTarget) {
        const tx = scene.walkTarget.x - s.pos.x;
        const tz = scene.walkTarget.z - s.pos.z;
        const dist = Math.hypot(tx, tz);
        if (scene.walkTarget.lookAt) s.autoLook = scene.walkTarget.lookAt;
        if (dist < 0.12) {
          scene.clearWalk();
          dirX = dirZ = 0;
        } else {
          dirX = tx / dist;
          dirZ = tz / dist;
          speed = Math.min(WALK_SPEED * 1.15, dist * 3 + 0.6); // ease in to the spot
          if (!scene.walkTarget.lookAt && !s.autoLook) s.autoLook = { heading: Math.atan2(-tx, -tz) };
        }
      } else {
        dirX = dirZ = 0;
      }

      // smooth damping
      const damp = 1 - Math.exp(-9 * delta);
      s.vel.x += (dirX * speed - s.vel.x) * damp;
      s.vel.z += (dirZ * speed - s.vel.z) * damp;
      s.pos.x += s.vel.x * delta;
      s.pos.z += s.vel.z * delta;

      collide(s.pos, layout.obstacles, cfg.playerRadius);
      const b = layout.bounds;
      s.pos.x = Math.min(b.maxX - 0.4, Math.max(b.minX + 0.4, s.pos.x));
      s.pos.z = Math.min(b.maxZ, Math.max(b.minZ + 0.4, s.pos.z));

      // auto look (walking to a product from search, or turning towards the way we walk)
      if (s.autoLook) {
        let goalYaw;
        let goalPitch = -0.03;
        if (s.autoLook.heading !== undefined) goalYaw = s.autoLook.heading;
        else {
          goalYaw = Math.atan2(-(s.autoLook.x - s.pos.x), -(s.autoLook.z - s.pos.z));
          if (s.autoLook.y !== undefined) goalPitch = Math.atan2(s.autoLook.y - cfg.eyeHeight, Math.hypot(s.autoLook.x - s.pos.x, s.autoLook.z - s.pos.z));
        }
        const t = 1 - Math.exp(-5 * delta);
        s.yaw = lerpAngle(s.yaw, goalYaw, t);
        s.pitch += (goalPitch - s.pitch) * t;
        if (!scene.walkTarget && angleDiff(s.yaw, goalYaw) < 0.02) s.autoLook = null;
      }
      const moving = Math.hypot(s.vel.x, s.vel.z);
      s.bob += moving * delta * 2.6;
      s.pos.y = cfg.eyeHeight + (reducedMotion ? 0 : Math.sin(s.bob * 3.2) * 0.012 * Math.min(1, moving / 2));
    }

    camera.position.copy(s.pos);
    camera.rotation.set(s.pitch, s.yaw, 0);
    player.x = s.pos.x;
    player.z = s.pos.z;
    player.yaw = s.yaw;

    if (cartRef.current) {
      cartRef.current.position.copy(camera.position);
      cartRef.current.quaternion.copy(camera.quaternion);
    }

    // ---- reached the checkout counter: open the cart (once per visit)
    if (scene.introDone) {
      const [cx, , cz] = layout.counter.position;
      const atCounter = Math.abs(s.pos.x - cx) < layout.counter.width / 2 + 0.6 && Math.abs(s.pos.z - cz) < layout.counter.depth / 2 + 1.3;
      if (!atCounter) {
        s.counterTime = 0;
        s.counterArmed = true;
      } else if (s.counterArmed) {
        s.counterTime += delta;
        if (s.counterTime >= COUNTER_DWELL) {
          s.counterArmed = false;
          if (!useUi.getState().cartOpen) useUi.getState().openCart();
        }
      }
    }

    // ---- stream aisles by distance
    s.streamClock += delta;
    if (s.streamClock > 0.4) {
      s.streamClock = 0;
      const ids = aislesNear(layout, s.pos.x, s.pos.z);
      const key = ids.join("|");
      if (key !== s.lastAisles) {
        s.lastAisles = key;
        scene.setActiveAisles(ids);
      }
    }
  });

  return <Trolley groupRef={cartRef} productsById={productsById} />;
}
