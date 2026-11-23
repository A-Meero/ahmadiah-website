"use client";
import { Suspense, useEffect, useMemo, useRef } from "react";
import { Canvas, useFrame, useThree, type ThreeEvent } from "@react-three/fiber";
import { ContactShadows, Environment, Lightformer, useGLTF } from "@react-three/drei";
import * as THREE from "three";
import { buildCampus, groundTexture, type Part } from "./buildCampus";

export type ProgressRef = { current: number };
/** What the visitor has done with the mouse / finger: extra rotation on top of the scroll-driven spin. */
export type DragState = { yaw: number; pitch: number; vyaw: number; active: boolean; reset: boolean; touched: boolean };
type DragRef = { current: DragState };
const wrapPi = (a: number) => ((((a + Math.PI) % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2)) - Math.PI;

const ROTATION = Math.PI * 1.1; // total turn across the hero scroll

/** CAMERA ANGLE. A camera that sits high and looks down makes a tall building seem to lean toward the screen.
 *  To make it look straight, keep CAMERA_HEIGHT close to LOOK_AT_Y (level camera = perfectly vertical walls).
 *  Higher CAMERA_HEIGHT = more "from above" view (more roof, more lean).  LOOK_AT_Y = the height the camera aims at. */
const CAMERA_HEIGHT = 3.0;
const LOOK_AT_Y = 3.0;
const CAMERA_RISE = 0;   // how much the camera climbs while scrolling (0 = stays level)
const easeOutCubic = (t: number) => 1 - Math.pow(1 - t, 3);

/** Shared stage: intro "construction", scroll rotation, drag rotation, hover glow, plinth. */
function Stage({ root, parts, progress, dark, drag, ground, plinth = true }: { root: THREE.Group; parts: Part[]; progress: ProgressRef; dark: boolean; drag: DragRef; ground?: THREE.Texture | null; plinth?: boolean }) {
  const spin = useRef<THREE.Group>(null!);
  const shift = useRef<THREE.Group>(null!);
  const cur = useRef(0);
  const t0 = useRef(-1);
  const night = useRef(dark ? 1.1 : 0);
  const centre = useRef(0); // 0 = model sits to the side of the headline, 1 = centred (while the notes are shown)
  const idle = useRef(0); // slow idle drift, accumulated so grabbing the scene never makes it jump
  const hovered = useRef<Part | null>(null);
  const { size } = useThree();

  useFrame((state, dt) => {
    if (t0.current < 0) t0.current = state.clock.elapsedTime;
    const el = state.clock.elapsedTime - t0.current;
    night.current = THREE.MathUtils.damp(night.current, dark ? 1.1 : 0, 3, dt);
    for (const p of parts) {
      if (p.grow !== "none") {
        const k = THREE.MathUtils.clamp((el - p.delay) / Math.max(p.dur, 0.0001), 0, 1);
        const e = Math.max(0.0001, easeOutCubic(k));
        if (p.grow === "y") p.obj.scale.set(1, e, 1); else p.obj.scale.setScalar(e);
        p.obj.visible = k > 0;
      }
      if (p.glow.length) {
        p.g = THREE.MathUtils.damp(p.g, hovered.current === p ? 1 : 0, 7, dt); // hovered building lights up
        const v = night.current + p.g * 0.95;
        for (const m of p.glow) m.emissiveIntensity = v;
      }
    }
    const target = progress.current * ROTATION;
    cur.current = THREE.MathUtils.damp(cur.current, target, 7, dt);
    // drag to rotate: follows the pointer, keeps spinning with inertia after release, double-click resets the view
    const d = drag.current;
    if (!d.active) idle.current += dt * 0.05;
    if (!d.active) {
      if (d.reset) {
        d.yaw = THREE.MathUtils.damp(d.yaw, 0, 5, dt); d.pitch = THREE.MathUtils.damp(d.pitch, 0, 5, dt); d.vyaw = 0;
        if (Math.abs(d.yaw) < 0.002 && Math.abs(d.pitch) < 0.002) { d.yaw = 0; d.pitch = 0; d.reset = false; }
      } else { d.yaw += d.vyaw * dt; d.vyaw *= Math.exp(-3.2 * dt); }
    }
    spin.current.rotation.y = -0.55 + cur.current + idle.current + d.yaw; // gentle idle drift on top of scroll
    const aspect = size.width / size.height;
    const side = THREE.MathUtils.clamp((aspect - 1.25) * 6.4, 0, 6.4);   // offset to the right of the headline
    // once the visitor scrolls past the headline, the model glides to the centre and grows a little
    const k = THREE.MathUtils.clamp((progress.current - 0.1) / 0.18, 0, 1);
    centre.current = THREE.MathUtils.damp(centre.current, k * k * (3 - 2 * k), 4, dt);
    const c = centre.current;
    const rtl = typeof document !== "undefined" && document.documentElement.dir === "rtl"; // Arabic: model sits on the left, text on the right
    shift.current.position.x = THREE.MathUtils.damp(shift.current.position.x, (rtl ? -side : side) * (1 - c), 6, dt);
    spin.current.scale.setScalar(0.92 * (1 + (aspect < 1.1 ? 0.06 : 0.22) * c));
  });

  return (
    <group ref={shift}>
      <group ref={spin} scale={0.92}>
        <primitive object={root}
          onPointerMove={(e: ThreeEvent<PointerEvent>) => {
            if (drag.current.active) { hovered.current = null; return; }
            let c: THREE.Object3D | null = e.object;
            while (c && c.parent !== root) c = c.parent;
            hovered.current = parts.find((p) => p.hover && p.obj === c) ?? null;
          }}
          onPointerOut={() => { hovered.current = null; }} />
        {ground && (
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.002, 0]} receiveShadow>
            <planeGeometry args={[7.4, 7.4]} />
            <meshStandardMaterial map={ground} roughness={0.95} color={dark ? "#8c8c8c" : "#ffffff"} />
          </mesh>
        )}
        {plinth && (
          <>
        <mesh position={[0, -0.17, 0]} receiveShadow castShadow>
          <boxGeometry args={[7.45, 0.3, 7.45]} />
          <meshStandardMaterial color={dark ? "#1b1c1f" : "#2a2b2e"} roughness={0.6} />
        </mesh>
        {/* brand accent line around the plinth */}
        <mesh position={[0, -0.34, 0]}>
          <boxGeometry args={[7.5, 0.02, 7.5]} />
          <meshStandardMaterial color="#cc0000" emissive="#cc0000" emissiveIntensity={0.35} />
        </mesh>
          </>
        )}
      </group>
    </group>
  );
}

/** Procedural high-rise campus (see buildCampus.ts). */
function Campus(props: { progress: ProgressRef; dark: boolean; drag: DragRef }) {
  const built = useMemo(() => ({ ...buildCampus(), ground: groundTexture() }), []);
  return <Stage {...props} root={built.root} parts={built.parts} ground={built.ground} />;
}

/**
 * Your own model: drop a .glb at public/models/hero-building.glb and it replaces the procedural campus.
 * Any size, any proportions: it is measured, centred on the ground and scaled to the free space in the hero,
 * and re-fitted whenever the window is resized or the phone is rotated.
 */
const FILL_HEIGHT = 0.62;  // how much of the visible height the model may use (0-1). Lower = smaller model.
const FILL_WIDTH = 0.44;   // how much of the visible width it may use (the text sits on the other side)
const SHOW_BASE = false;   // true = show the dark base plate under your model
const MAX_UNITS = 6.2;     // never taller than this, whatever the screen

function Imported({ url, ...props }: { url: string; progress: ProgressRef; dark: boolean; drag: DragRef }) {
  const { scene } = useGLTF(url) as unknown as { scene: THREE.Group };
  const { size, camera } = useThree();
  const built = useMemo(() => {
    const obj = scene.clone(true);
    obj.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; } });
    const box = new THREE.Box3().setFromObject(obj);
    const sz = box.getSize(new THREE.Vector3()), c = box.getCenter(new THREE.Vector3());
    obj.position.set(-c.x, -box.min.y, -c.z);          // centred, standing on the ground
    const fitG = new THREE.Group(); fitG.add(obj);      // this group gets the fitted scale
    const wrap = new THREE.Group(); wrap.add(fitG);     // this one is animated by the intro
    const root = new THREE.Group(); root.add(wrap);
    const parts: Part[] = [{ obj: wrap, delay: 0.2, dur: 1.6, grow: "all", hover: false, glow: [], g: 0 }];
    return { root, parts, fitG, dims: sz };
  }, [scene]);

  useEffect(() => {
    const aspect = size.width / Math.max(size.height, 1);
    const dist = 17.5 * THREE.MathUtils.clamp(1.3 / aspect, 1, 2.4);   // same numbers the camera rig uses
    const fov = ((camera as THREE.PerspectiveCamera).fov || 32) * Math.PI / 180;
    const visH = 2 * dist * Math.tan(fov / 2), visW = visH * aspect;
    const maxH = Math.min(MAX_UNITS, visH * FILL_HEIGHT);
    const maxW = Math.min(5.4, visW * (aspect < 1.1 ? 0.6 : FILL_WIDTH));
    const { x, y, z } = built.dims;
    const s = Math.min(maxH / Math.max(y, 1e-4), maxW / Math.max(x, z, 1e-4));
    built.fitG.scale.setScalar(s);
  }, [built, size.width, size.height, camera]);

  return <Stage {...props} root={built.root} parts={built.parts} plinth={SHOW_BASE} />;
}

function Rig({ progress, dark, drag }: { progress: ProgressRef; dark: boolean; drag: DragRef }) {
  const { camera, size } = useThree();
  const key = useRef<THREE.DirectionalLight>(null!);
  const amb = useRef<THREE.HemisphereLight>(null!);
  const state = useRef({ cam: 0, p: 0, k: dark ? 1.0 : 2.4, a: dark ? 0.35 : 1.0 });

  useFrame((_, dt) => {
    const s = state.current;
    s.cam = THREE.MathUtils.damp(s.cam, progress.current, 5, dt);
    const aspect = size.width / size.height;
    const fit = THREE.MathUtils.clamp(1.3 / aspect, 1, 2.4); // pull back on tall/narrow screens
    const dist = (17.5 - s.cam * 3.0) * fit;
    s.p = THREE.MathUtils.damp(s.p, drag.current.pitch, 8, dt); // drag up / down tilts the view
    const height = (CAMERA_HEIGHT + s.cam * CAMERA_RISE + s.p * 7) * fit;
    camera.position.set(0, height, dist);
    camera.lookAt(0, LOOK_AT_Y * fit, 0);
    const tk = dark ? 1.0 : 2.4, ta = dark ? 0.35 : 1.0;
    s.k = THREE.MathUtils.damp(s.k, tk, 4, dt);
    s.a = THREE.MathUtils.damp(s.a, ta, 4, dt);
    key.current.intensity = s.k;
    amb.current.intensity = s.a;
  });

  return (
    <>
      <hemisphereLight ref={amb} args={["#ffffff", "#b8a99a", 1]} />
      <directionalLight ref={key} position={[6, 10, 7]} castShadow shadow-mapSize={[1024, 1024]} shadow-bias={-0.0004}
        shadow-camera-left={-7} shadow-camera-right={7} shadow-camera-top={7} shadow-camera-bottom={-7} />
    </>
  );
}

/** Pointer / touch drag on the canvas. Vertical page scrolling still works on touch screens (touch-action: pan-y). */
function DragRotate({ drag, onInteract }: { drag: DragRef; onInteract?: () => void }) {
  const gl = useThree((s) => s.gl);
  useEffect(() => {
    const el = gl.domElement;
    el.style.touchAction = "pan-y"; el.style.cursor = "grab";
    let id = -1, lx = 0, ly = 0, lt = 0;
    const down = (e: PointerEvent) => {
      if (e.pointerType === "mouse" && e.button !== 0) return;
      id = e.pointerId; lx = e.clientX; ly = e.clientY; lt = performance.now();
      const d = drag.current; d.active = true; d.reset = false; d.vyaw = 0;
      el.style.cursor = "grabbing";
      try { el.setPointerCapture(id); } catch {}
    };
    const move = (e: PointerEvent) => {
      const d = drag.current;
      if (!d.active || e.pointerId !== id) return;
      const now = performance.now(), dt = Math.max(8, now - lt) / 1000;
      const dx = e.clientX - lx, dy = e.clientY - ly;
      lx = e.clientX; ly = e.clientY; lt = now;
      d.yaw += dx * 0.009;
      d.vyaw = THREE.MathUtils.clamp((dx * 0.009) / dt, -6, 6);
      d.pitch = THREE.MathUtils.clamp(d.pitch + dy * 0.004, -0.55, 0.45);
      if (!d.touched && Math.abs(dx) + Math.abs(dy) > 2) { d.touched = true; onInteract?.(); }
    };
    const up = (e: PointerEvent) => {
      if (e.pointerId !== id) return;
      drag.current.active = false; el.style.cursor = "grab";
      try { el.releasePointerCapture(id); } catch {}
    };
    const dbl = () => { const d = drag.current; d.yaw = wrapPi(d.yaw); d.reset = true; };
    el.addEventListener("pointerdown", down); el.addEventListener("pointermove", move);
    el.addEventListener("pointerup", up); el.addEventListener("pointercancel", up); el.addEventListener("dblclick", dbl);
    return () => {
      el.removeEventListener("pointerdown", down); el.removeEventListener("pointermove", move);
      el.removeEventListener("pointerup", up); el.removeEventListener("pointercancel", up); el.removeEventListener("dblclick", dbl);
    };
  }, [gl, drag, onInteract]);
  return null;
}

function Ready({ onReady }: { onReady?: () => void }) {
  useEffect(() => { onReady?.(); }, [onReady]);
  return null;
}

export default function BuildingScene({ progress, dark, onReady, onInteract, modelUrl }: { progress: ProgressRef; dark: boolean; onReady?: () => void; onInteract?: () => void; modelUrl?: string }) {
  const drag = useRef<DragState>({ yaw: 0, pitch: 0, vyaw: 0, active: false, reset: false, touched: false });
  return (
    <Canvas
      shadows
      dpr={[1, 1.75]}
      camera={{ fov: 32, position: [0, 7.6, 17.5] }}
      gl={{ antialias: true, alpha: true, powerPreference: "high-performance" }}
      style={{ position: "absolute", inset: 0 }}
      aria-hidden
    >
      <Rig progress={progress} dark={dark} drag={drag} />
      <DragRotate drag={drag} onInteract={onInteract} />
      <Suspense fallback={null}>
        {modelUrl ? <Imported url={modelUrl} progress={progress} dark={dark} drag={drag} /> : <Campus progress={progress} dark={dark} drag={drag} />}
        <Ready onReady={onReady} />
      </Suspense>
      <ContactShadows position={[0, -0.36, 0]} opacity={dark ? 0.7 : 0.4} scale={24} blur={2.8} far={6} key={String(dark)} />
      <Environment resolution={128} frames={1} key={`env-${dark}`}>
        <Lightformer form="rect" intensity={dark ? 0.8 : 1.6} position={[0, 6, 6]} scale={[14, 5, 1]} />
        <Lightformer form="rect" intensity={dark ? 0.4 : 0.8} position={[-8, 3, -3]} scale={[3, 10, 1]} />
      </Environment>
    </Canvas>
  );
}

