import * as THREE from "three";

/**
 * Procedural "real" building scene for the hero: a glass high-rise on a podium with a crown and mast, four neighbouring
 * buildings, lawns, trees and a ring road. Everything is generated in code (no model files), facades are drawn on canvas
 * (glass curtain wall with spandrels and mullions, stone with punched windows, lit windows for the night / hover glow).
 * Units: 1 = ~10 m. Floor height 0.2, window bay 0.2, facade tile = 4 bays x 4 floors = 0.8.
 */
export type Part = {
  obj: THREE.Object3D; delay: number; dur: number;
  grow: "y" | "all" | "none";           // how it rises during the intro
  hover: boolean;                         // reacts to the pointer (top-level buildings)
  glow: THREE.MeshStandardMaterial[];     // windows that light up
  g: number;                              // current glow amount (0..1)
};

const TILE = 0.8, FLOOR = 0.2, BAY = 0.2;

function rng(seed: number) { return () => { seed |= 0; seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const shade = (hex: string, k: number) => { const c = new THREE.Color(hex); c.offsetHSL(0, 0, k); return `#${c.getHexString()}`; };

type FacadeKind = "glass" | "stone" | "louvre";

function facade(kind: FacadeKind, tint: string, seed: number) {
  const W = 512, bays = 4, floors = 4, mw = W / bays, mh = W / floors;
  const mk = () => { const c = document.createElement("canvas"); c.width = c.height = W; return c; };
  const day = mk(), lit = mk();
  const d = day.getContext("2d")!, l = lit.getContext("2d")!;
  l.fillStyle = "#000"; l.fillRect(0, 0, W, W);
  const r = rng(seed);
  if (kind === "louvre") {
    d.fillStyle = shade(tint, -0.25); d.fillRect(0, 0, W, W);
    for (let y = 0; y < W; y += W / 16) { d.fillStyle = shade(tint, 0.05); d.fillRect(0, y, W, W / 16 * 0.55); d.fillStyle = "rgba(0,0,0,.45)"; d.fillRect(0, y + W / 16 * 0.55, W, W / 16 * 0.45); }
  } else {
    for (let j = 0; j < floors; j++) for (let i = 0; i < bays; i++) {
      const x = i * mw, y = j * mh, v = (r() - 0.5) * 0.09;
      if (kind === "glass") {
        const sp = mh * 0.26;                                   // spandrel (opaque band under each window)
        d.fillStyle = shade(tint, -0.34 + v * 0.3); d.fillRect(x, y + mh - sp, mw, sp);
        const g = d.createLinearGradient(0, y, 0, y + mh - sp);
        g.addColorStop(0, shade(tint, 0.2 + v)); g.addColorStop(1, shade(tint, -0.02 + v));
        d.fillStyle = g; d.fillRect(x, y, mw, mh - sp);
        d.fillStyle = shade(tint, 0.28); d.fillRect(x, y, 2, mh); d.fillRect(x + mw - 2, y, 2, mh);          // mullions
        d.fillStyle = shade(tint, -0.4); d.fillRect(x, y + mh - sp - 2, mw, 3);                                // transom
        if (r() < 0.38) { l.fillStyle = r() < 0.5 ? "#ffd9a0" : "#fff1d6"; l.globalAlpha = 0.55 + r() * 0.45; l.fillRect(x + 3, y + 3, mw - 6, mh - sp - 6); l.globalAlpha = 1; }
      } else {
        d.fillStyle = shade(tint, v); d.fillRect(x, y, mw, mh);                                                // stone wall
        d.fillStyle = shade(tint, -0.08); d.fillRect(x, y + mh - 3, mw, 3);
        const ix = x + mw * 0.2, iy = y + mh * 0.2, iw = mw * 0.6, ih = mh * 0.55;                              // punched window
        const g = d.createLinearGradient(0, iy, 0, iy + ih); g.addColorStop(0, "#6d8294"); g.addColorStop(1, "#2b3742");
        d.fillStyle = g; d.fillRect(ix, iy, iw, ih);
        d.fillStyle = shade(tint, -0.2); d.fillRect(ix - 2, iy - 2, iw + 4, 3); d.fillRect(ix - 3, iy + ih, iw + 6, 4); // lintel + sill
        if (r() < 0.35) { l.fillStyle = "#ffd9a0"; l.globalAlpha = 0.6 + r() * 0.4; l.fillRect(ix, iy, iw, ih); l.globalAlpha = 1; }
      }
    }
  }
  const map = new THREE.CanvasTexture(day), emissive = new THREE.CanvasTexture(lit);
  for (const t of [map, emissive]) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; t.colorSpace = THREE.SRGBColorSpace; }
  return { map, emissive };
}

const roofMat = () => new THREE.MeshStandardMaterial({ color: "#8d8f93", roughness: 0.9, metalness: 0.05 });

/** A box whose four sides carry a facade (tiled to the real size) and whose top is a roof. */
function block(w: number, h: number, d: number, kind: FacadeKind, tint: string, seed: number, glass = true) {
  const f = facade(kind, tint, seed);
  const side = (faceW: number) => {
    const map = f.map.clone(), em = f.emissive.clone();
    map.needsUpdate = em.needsUpdate = true;
    map.repeat.set(faceW / TILE, h / TILE); em.repeat.copy(map.repeat);
    const m = new THREE.MeshStandardMaterial({
      map, emissiveMap: em, emissive: new THREE.Color("#ffd9a0"), emissiveIntensity: 0,
      roughness: kind === "glass" && glass ? 0.22 : 0.8, metalness: kind === "glass" && glass ? 0.65 : 0.05, envMapIntensity: kind === "glass" ? 1.4 : 0.6,
    });
    return m;
  };
  const mx = side(d), mz = side(w);                                   // +-x faces are d wide, +-z faces are w wide
  const roof = roofMat();
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), [mx, mx, roof, roof, mz, mz]);
  mesh.position.y = h / 2; mesh.castShadow = mesh.receiveShadow = true;
  return { mesh, glow: [mx, mz] };
}

function section(w: number, h: number, d: number, y: number, kind: FacadeKind, tint: string, seed: number, x = 0, z = 0) {
  const g = new THREE.Group(); g.position.set(x, y, z);
  const b = block(w, h, d, kind, tint, seed); g.add(b.mesh);
  return { g, glow: b.glow };
}

function tree(x: number, z: number, s: number, seed: number) {
  const g = new THREE.Group(); g.position.set(x, 0, z);
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.025 * s, 0.035 * s, 0.22 * s, 6), new THREE.MeshStandardMaterial({ color: "#6b4f3a", roughness: 1 }));
  trunk.position.y = 0.11 * s; trunk.castShadow = true;
  const r = rng(seed);
  const leaf = new THREE.MeshStandardMaterial({ color: new THREE.Color().setHSL(0.27 + r() * 0.04, 0.38, 0.33 + r() * 0.06), roughness: 0.95, flatShading: true });
  const crown = new THREE.Mesh(new THREE.IcosahedronGeometry(0.17 * s, 0), leaf);
  crown.position.y = 0.36 * s; crown.castShadow = true;
  const crown2 = new THREE.Mesh(new THREE.IcosahedronGeometry(0.12 * s, 0), leaf);
  crown2.position.set(0.07 * s, 0.5 * s, 0.02 * s); crown2.castShadow = true;
  g.add(trunk, crown, crown2);
  return g;
}

/** Top-down ground: ring road with lane markings, paved plaza, lawns, paths. 7.4 x 7.4 units. */
export function groundTexture() {
  const S = 1536, u = S / 7.4;
  const c = document.createElement("canvas"); c.width = c.height = S;
  const g = c.getContext("2d")!;
  const R = (x: number, z: number, w: number, h: number, col: string) => { g.fillStyle = col; g.fillRect((x + 3.7) * u, (z + 3.7) * u, w * u, h * u); };
  R(-3.7, -3.7, 7.4, 7.4, "#34363a");                                       // asphalt
  R(-3.0, -3.0, 6.0, 6.0, "#d9d4c9");                                       // plaza paving
  // paving seams
  g.strokeStyle = "rgba(0,0,0,.08)"; g.lineWidth = 2;
  for (let k = -3; k <= 3; k += 0.4) { g.beginPath(); g.moveTo((k + 3.7) * u, 0.7 * u); g.lineTo((k + 3.7) * u, 6.7 * u); g.moveTo(0.7 * u, (k + 3.7) * u); g.lineTo(6.7 * u, (k + 3.7) * u); g.stroke(); }
  R(-3.0, -3.0, 6.0, 0.06, "#bdb8ac"); R(-3.0, 2.94, 6.0, 0.06, "#bdb8ac"); R(-3.0, -3.0, 0.06, 6.0, "#bdb8ac"); R(2.94, -3.0, 0.06, 6.0, "#bdb8ac"); // kerb
  const lawn = "#7a9a60", lawn2 = "#6f8f58";
  R(-2.9, -2.9, 5.8, 0.3, lawn); R(-2.9, 2.6, 5.8, 0.3, lawn2); R(-2.9, -2.6, 0.3, 5.2, lawn2); R(2.6, -2.6, 0.3, 5.2, lawn);
  g.fillStyle = "#cfc9bb"; g.beginPath(); g.arc(3.7 * u, 3.4 * u, 1.35 * u, 0, Math.PI * 2); g.fill();            // forecourt circle
  g.strokeStyle = "#b8b2a4"; g.lineWidth = 6; g.beginPath(); g.arc(3.7 * u, 3.4 * u, 1.35 * u, 0, Math.PI * 2); g.stroke();
  // lane dashes in the ring road
  g.fillStyle = "#e9e6dd";
  for (let k = -3.4; k < 3.4; k += 0.5) { R(k, -3.36, 0.28, 0.035, "#e9e6dd"); R(k, 3.325, 0.28, 0.035, "#e9e6dd"); R(-3.36, k, 0.035, 0.28, "#e9e6dd"); R(3.325, k, 0.035, 0.28, "#e9e6dd"); }
  // crossing + parking bays by the retail block
  for (let k = 0; k < 6; k++) R(-0.55 + k * 0.2, -3.0, 0.1, 0.3, "#efece4");
  for (let k = 0; k < 7; k++) R(1.2 + k * 0.22, 2.25, 0.025, 0.35, "#a7a398");
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  return t;
}

export function buildCampus() {
  const root = new THREE.Group();
  const parts: Part[] = [];
  const add = (obj: THREE.Object3D, p: Partial<Part> & { delay: number; dur: number; grow: Part["grow"] }) => { parts.push({ hover: false, glow: [], g: 0, obj, ...p }); };

  // ---- main tower (hover target): podium + 3 stepped shafts + crown + mast ----
  const tower = new THREE.Group(); tower.position.set(0, 0, -0.3); root.add(tower);
  const glowAll: THREE.MeshStandardMaterial[] = [];
  const podium = section(2.4, 0.8, 1.8, 0, "glass", "#6a8da3", 11, 0, 0.4);
  const s1 = section(1.6, 2.8, 1.6, 0.8, "glass", "#5a7f99", 21);
  const s2 = section(1.2, 1.6, 1.2, 3.6, "glass", "#5a7f99", 31);
  const s3 = section(0.8, 0.6, 0.8, 5.2, "louvre", "#8e9298", 41);
  for (const s of [podium, s1, s2, s3]) glowAll.push(...s.glow);
  tower.add(podium.g, s1.g, s2.g, s3.g);
  // corner piers on the main shaft
  const pier = new THREE.MeshStandardMaterial({ color: "#2e3238", roughness: 0.45, metalness: 0.7 });
  for (const [px, pz] of [[-0.8, -0.8], [0.8, -0.8], [-0.8, 0.8], [0.8, 0.8]]) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(0.07, 2.8, 0.07), pier); m.position.set(px, 0.8 + 1.4, pz); m.castShadow = true; s1.g.parent!.add(m);
  }
  // brand-red band at the setback + canopy over the entrance
  const red = new THREE.MeshStandardMaterial({ color: "#cc0000", roughness: 0.4, emissive: "#cc0000", emissiveIntensity: 0.35 });
  const band = new THREE.Mesh(new THREE.BoxGeometry(1.66, 0.06, 1.66), red); band.position.y = 3.6; tower.add(band);
  const canopy = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.05, 0.55), new THREE.MeshStandardMaterial({ color: "#e9e7e2", roughness: 0.5 })); canopy.position.set(0, 0.46, 1.5); canopy.castShadow = true; tower.add(canopy);
  for (const px of [-0.6, 0.6]) { const col = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.46, 8), pier); col.position.set(px, 0.23, 1.68); tower.add(col); }
  const mastGeo = new THREE.CylinderGeometry(0.012, 0.03, 1.0, 8); mastGeo.translate(0, 0.5, 0); // base at the origin so it grows upward
  const mast = new THREE.Mesh(mastGeo, new THREE.MeshStandardMaterial({ color: "#c7c9cc", metalness: 0.8, roughness: 0.3 }));
  mast.position.y = 5.8; mast.castShadow = true;
  const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.04, 12, 12), new THREE.MeshStandardMaterial({ color: "#ff3b30", emissive: "#ff2a20", emissiveIntensity: 2.2 }));
  lamp.position.y = 6.84; tower.add(mast, lamp);

  add(tower, { delay: 0, dur: 0, grow: "none", hover: true, glow: glowAll });
  add(podium.g, { delay: 0.15, dur: 0.9, grow: "y" });
  add(s1.g, { delay: 0.9, dur: 1.5, grow: "y" });
  add(s2.g, { delay: 2.3, dur: 0.9, grow: "y" });
  add(s3.g, { delay: 3.1, dur: 0.5, grow: "y" });
  add(mast, { delay: 3.55, dur: 0.5, grow: "y" });
  add(lamp, { delay: 4.0, dur: 0.3, grow: "all" });
  add(band, { delay: 2.2, dur: 0.4, grow: "all" });

  // ---- neighbours ----
  const nb = (x: number, z: number, w: number, h: number, d: number, kind: FacadeKind, tint: string, seed: number, delay: number) => {
    const g = new THREE.Group(); g.position.set(x, 0, z);
    const b = block(w, h, d, kind, tint, seed); g.add(b.mesh);
    root.add(g);
    add(g, { delay, dur: 0.5 + h * 0.3, grow: "y", hover: true, glow: b.glow });
    return g;
  };
  nb(-2.25, -1.5, 1.2, 2.0, 1.2, "stone", "#d8c8ac", 51, 1.2);
  const bTower = nb(2.3, -1.5, 0.8, 3.0, 0.8, "glass", "#4f8a86", 61, 1.5);
  const bTop = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.18, 0.5), pier); bTop.position.y = 3.0 + 0.09; bTower.add(bTop);
  nb(2.2, 1.9, 1.6, 0.8, 1.2, "stone", "#e2d6bf", 71, 1.8);
  nb(-2.1, 1.9, 0.8, 1.4, 0.8, "glass", "#7b8fa2", 81, 2.0);

  // ---- trees ----
  const spots: [number, number, number][] = [[-2.8, -0.35, 1], [-2.8, 0.5, 1.1], [2.8, 0.1, 1], [2.8, -0.75, 1.15], [0.95, 2.78, 1], [-0.9, 2.78, 1.1], [1.15, -2.8, 1], [-1.1, -2.8, 1.1], [2.8, 0.9, 0.9], [-2.8, 1.3, 0.9], [0.1, 2.78, 0.9], [0.0, -2.8, 1]];
  spots.forEach(([x, z, s], i) => { const t = tree(x, z, s * 1.35, 100 + i); root.add(t); add(t, { delay: 2.2 + i * 0.12, dur: 0.6, grow: "all" }); });

  return { root, parts };
}
