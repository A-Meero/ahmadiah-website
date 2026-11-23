"use client";
import { Component, Suspense, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { ContactShadows, Environment, Lightformer, OrbitControls, useGLTF } from "@react-three/drei";
import { AnimatePresence, motion } from "framer-motion";
import * as THREE from "three";

export type ViewerLabels = { drag: string; reset: string; spin: string; loading: string; error: string };

class Boundary extends Component<{ fallback: ReactNode; onError?: () => void; children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  componentDidCatch() { this.props.onError?.(); }
  render() { return this.state.failed ? this.props.fallback : this.props.children; }
}

function webglOK() {
  try { const c = document.createElement("canvas"); return !!(c.getContext("webgl2") || c.getContext("webgl")); } catch { return false; }
}

const SIZE = 3.4; // the model is scaled so its longest side is this many units

/** Centres the model on the floor, scales it to fit, and lets it grow in. */
function Model({ src, onShape }: { src: string; onShape: (h: number) => void }) {
  const { scene } = useGLTF(src) as unknown as { scene: THREE.Group };
  const group = useRef<THREE.Group>(null!);
  const k = useRef(0);
  const fit = useMemo(() => {
    const obj = scene.clone(true);
    obj.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; } });
    const box = new THREE.Box3().setFromObject(obj);
    const size = box.getSize(new THREE.Vector3()), c = box.getCenter(new THREE.Vector3());
    const s = SIZE / Math.max(size.x, size.y, size.z, 0.0001);
    obj.position.set(-c.x, -box.min.y, -c.z);
    return { obj, s, h: size.y * s };
  }, [scene]);
  useEffect(() => { onShape(fit.h); }, [fit.h, onShape]);
  useFrame((_, dt) => {
    k.current = THREE.MathUtils.damp(k.current, 1, 3.2, dt);
    const e = 1 - Math.pow(1 - k.current, 3);
    group.current.scale.setScalar(fit.s * (0.55 + 0.45 * e));
    group.current.rotation.y = (1 - e) * 1.4;
    group.current.position.y = (1 - e) * -0.4;
  });
  return <group ref={group}><primitive object={fit.obj} /></group>;
}

function Scene({ src, dark, auto, setAuto, onTouch, onLoaded, ctl }: { src: string; dark: boolean; auto: boolean; setAuto: (v: boolean) => void; onTouch: () => void; onLoaded: () => void; ctl: React.MutableRefObject<any> }) {
  const [h, setH] = useState(2);
  const resume = useRef<number>(0);
  useEffect(() => () => clearTimeout(resume.current), []);
  useEffect(() => { ctl.current?.saveState?.(); }, [h, ctl]);
  // let vertical swipes scroll the page on touch screens; horizontal drags rotate
  useEffect(() => { const el = ctl.current?.domElement as HTMLElement | undefined; if (el) el.style.touchAction = "pan-y"; }, [ctl]);
  return (
    <>
      <hemisphereLight args={["#ffffff", "#b8a99a", dark ? 0.45 : 1.0]} />
      <directionalLight position={[5, 8, 6]} intensity={dark ? 1.2 : 2.3} castShadow shadow-mapSize={[1024, 1024]} shadow-bias={-0.0004}
        shadow-camera-left={-5} shadow-camera-right={5} shadow-camera-top={5} shadow-camera-bottom={-5} />
      <Suspense fallback={null}><Model src={src} onShape={(v) => { setH(v); onLoaded(); }} /></Suspense>
      <ContactShadows position={[0, 0.002, 0]} opacity={dark ? 0.7 : 0.45} scale={14} blur={2.6} far={5} key={String(dark)} />
      <Environment resolution={128} frames={1} key={`env-${dark}`}>
        <Lightformer form="rect" intensity={dark ? 0.8 : 1.6} position={[0, 6, 6]} scale={[14, 5, 1]} />
        <Lightformer form="rect" intensity={dark ? 0.4 : 0.8} position={[-8, 3, -3]} scale={[3, 10, 1]} />
      </Environment>
      <OrbitControls ref={ctl} target={[0, h * 0.5, 0]} enablePan={false} enableZoom={false} enableDamping dampingFactor={0.08}
        autoRotate={auto} autoRotateSpeed={1.1} minPolarAngle={0.25} maxPolarAngle={Math.PI / 2 - 0.04}
        onStart={() => { clearTimeout(resume.current); setAuto(false); onTouch(); }}
        onEnd={() => { resume.current = window.setTimeout(() => setAuto(true), 3500); }} />
    </>
  );
}

/**
 * Drag-to-rotate viewer for a single .glb model (OrbitControls): inertia, auto-rotate that pauses while you interact,
 * reset button, fades in once loaded. Page scrolling is never hijacked (no wheel zoom; vertical touch swipes still scroll).
 */
export default function ModelViewer({ src, labels, className = "aspect-[16/10]" }: { src: string; labels: ViewerLabels; className?: string }) {
  const [ok, setOk] = useState<boolean | null>(null);
  const [dark, setDark] = useState(false);
  const [auto, setAuto] = useState(true);
  const [touched, setTouched] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [failed, setFailed] = useState(false);
  const ctl = useRef<any>(null);

  useEffect(() => {
    setOk(webglOK());
    const read = () => setDark(document.documentElement.getAttribute("data-theme") === "dark");
    read();
    const mo = new MutationObserver(read);
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
    return () => mo.disconnect();
  }, []);

  if (ok === false) return null;
  const btn = "grid h-10 w-10 place-items-center border hairline bg-bg/80 text-ink backdrop-blur transition hover:border-brand hover:bg-brand hover:text-white";
  return (
    <div className={`viewer relative overflow-hidden border hairline bg-gradient-to-b from-surface to-bg ${className}`}>
      <div className="absolute inset-0 opacity-[.06]" style={{ backgroundImage: "linear-gradient(rgb(var(--ink)) 1px,transparent 1px),linear-gradient(90deg,rgb(var(--ink)) 1px,transparent 1px)", backgroundSize: "40px 40px" }} aria-hidden />
      {ok && (
        <Boundary fallback={null} onError={() => setFailed(true)}>
          <Canvas shadows dpr={[1, 1.75]} camera={{ fov: 32, position: [6.5, 4.2, 8.5] }} gl={{ antialias: true, alpha: true }} style={{ position: "absolute", inset: 0 }} aria-label="3D model">
            <Scene src={src} dark={dark} auto={auto} setAuto={setAuto} onTouch={() => setTouched(true)} onLoaded={() => setTimeout(() => setLoaded(true), 250)} ctl={ctl} />
          </Canvas>
        </Boundary>
      )}

      <AnimatePresence>
        {!loaded && (
          <motion.div key="load" initial={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.5 }} className="absolute inset-0 grid place-items-center bg-surface">
            {failed
              ? <p className="px-6 text-center text-sm text-muted">{labels.error}</p>
              : <div className="flex flex-col items-center gap-3 text-xs uppercase tracking-[.2em] text-muted"><span className="spinner" />{labels.loading}</div>}
          </motion.div>
        )}
      </AnimatePresence>

      <div className={`viewer-hint pointer-events-none absolute start-4 top-4 flex items-center gap-3 border hairline bg-bg/70 px-3.5 py-2 text-xs font-semibold uppercase tracking-[.18em] text-muted backdrop-blur ${touched || !loaded ? "gone" : ""}`}>
        <svg className="hint-hand" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="rgb(var(--brand))" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M8 13V6.5a1.5 1.5 0 0 1 3 0V12M11 11V5a1.5 1.5 0 0 1 3 0v6M14 11V7a1.5 1.5 0 0 1 3 0v7c0 3.5-2 6-5.5 6S7 18 6 15.5l-1.4-3.4a1.4 1.4 0 0 1 2.4-1.3L8 13" /></svg>
        {labels.drag}
      </div>

      <div className="absolute bottom-4 end-4 flex gap-2">
        <button type="button" className={btn} aria-pressed={auto} aria-label={labels.spin} title={labels.spin} onClick={() => setAuto((a) => !a)}>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden className={auto ? "animate-[spin_4s_linear_infinite]" : ""}><path d="M21 12a9 9 0 1 1-3-6.7" /><path d="M21 4v5h-5" /></svg>
        </button>
        <button type="button" className={btn} aria-label={labels.reset} title={labels.reset} onClick={() => { ctl.current?.reset?.(); setAuto(true); }}>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M3 12l9-8 9 8" /><path d="M5 10v10h14V10" /></svg>
        </button>
      </div>
    </div>
  );
}
