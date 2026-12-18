// Procedural canvas textures for weathered wasteland surfaces.
// Each material has a distinct visual signature readable at gameplay distance:
//   concrete — water stain runs, efflorescence, hairline cracks
//   metal — large rust patches with dark edges, oxidation
//   wood — plank seams, grain, knots
//   asphalt — tar patches, oil stains, heavy cracks
//   rock — mineral veins, lichen (yellow-brown hue distinct from concrete)
//   plastic — sun-bleaching, scuff streaks
// Fine grit and scratches removed — they only add mipmapped noise at distance.
import * as THREE from "three";
import { useMemo } from "react";

const cache = new Map();
const ANISO = 4;

function mk(size) {
  const c = document.createElement("canvas");
  c.width = c.height = size;
  return { c, x: c.getContext("2d") };
}

function toTex(c, rep) {
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  if (rep) t.repeat.set(rep, rep);
  t.anisotropy = ANISO;
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

// ── Shared draw helpers ─────────────────────────────────────────────

function stains(ctx, s, n, color, maxR) {
  for (let i = 0; i < n; i++) {
    const x = Math.random() * s, y = Math.random() * s, r = 15 + Math.random() * (maxR || 50);
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, color);
    g.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, s, s);
  }
}

function cracks(ctx, s, n, color, w) {
  ctx.strokeStyle = color;
  ctx.lineWidth = w || 1;
  for (let i = 0; i < n; i++) {
    let x = Math.random() * s, y = Math.random() * s;
    ctx.beginPath();
    ctx.moveTo(x, y);
    for (let j = 0; j < 5; j++) {
      x += (Math.random() - 0.5) * 45;
      y += (Math.random() - 0.5) * 45;
      ctx.lineTo(x, y);
    }
    ctx.stroke();
  }
}

// Vertical water-stain runs from the top edge — concentrated weathering
// where water collects and runs down a vertical surface.
function waterRuns(ctx, s, n, color) {
  for (let i = 0; i < n; i++) {
    const x = Math.random() * s, w = 4 + Math.random() * 8;
    const g = ctx.createLinearGradient(x, 0, x, s);
    g.addColorStop(0, color);
    g.addColorStop(0.4, color.replace(/[\d.]+\)/, "0.08)"));
    g.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = g;
    ctx.fillRect(x, 0, w, s);
  }
}

// ── Texture generators (white base + material-specific variation) ───

const GENS = {
  concrete(x, s) {
    x.fillStyle = "#fff"; x.fillRect(0, 0, s, s);
    waterRuns(x, s, 4, "rgba(45,40,35,0.22)");
    stains(x, s, 6, "rgba(55,50,45,0.22)", 50);
    stains(x, s, 4, "rgba(200,195,188,0.12)", 40);
    cracks(x, s, 8, "rgba(35,32,28,0.3)", 1);
    stains(x, s, 3, "rgba(230,225,215,0.15)", 30);
  },
  metal(x, s) {
    x.fillStyle = "#fff"; x.fillRect(0, 0, s, s);
    for (let i = 0; i < 6; i++) {
      const xx = Math.random() * s, yy = Math.random() * s, r = 20 + Math.random() * 45;
      const g = x.createRadialGradient(xx, yy, 0, xx, yy, r);
      g.addColorStop(0, "rgba(140,75,40,0.45)");
      g.addColorStop(0.6, "rgba(120,60,30,0.3)");
      g.addColorStop(1, "rgba(0,0,0,0)");
      x.fillStyle = g; x.fillRect(0, 0, s, s);
    }
    stains(x, s, 3, "rgba(60,80,70,0.12)", 30);
  },
  wood(x, s) {
    x.fillStyle = "#fff"; x.fillRect(0, 0, s, s);
    x.strokeStyle = "rgba(35,25,15,0.35)";
    x.lineWidth = 2;
    for (let i = 1; i < 4; i++) {
      const y = (i / 4) * s + (Math.random() - 0.5) * 4;
      x.beginPath(); x.moveTo(0, y); x.lineTo(s, y); x.stroke();
    }
    x.strokeStyle = "rgba(45,32,18,0.18)";
    for (let i = 0; i < 12; i++) {
      const y = (i / 12) * s + (Math.random() - 0.5) * 8;
      x.lineWidth = 0.8 + Math.random();
      x.beginPath(); x.moveTo(0, y);
      for (let xx = 0; xx < s; xx += 12) x.lineTo(xx, y + Math.sin(xx * 0.05 + i) * 2 + (Math.random() - 0.5) * 1.5);
      x.stroke();
    }
    for (let i = 0; i < 2; i++) {
      const xx = Math.random() * s, yy = Math.random() * s, r = 3 + Math.random() * 3;
      x.fillStyle = "rgba(30,20,10,0.45)";
      x.beginPath(); x.arc(xx, yy, r, 0, Math.PI * 2); x.fill();
    }
    stains(x, s, 3, "rgba(40,30,20,0.2)", 30);
  },
  asphalt(x, s) {
    x.fillStyle = "#fff"; x.fillRect(0, 0, s, s);
    stains(x, s, 3, "rgba(10,8,8,0.4)", 30);
    stains(x, s, 4, "rgba(15,13,13,0.3)", 35);
    stains(x, s, 6, "rgba(95,93,90,0.12)", 25);
    cracks(x, s, 10, "rgba(10,8,8,0.45)", 1);
    for (let i = 0; i < 2; i++) {
      const xx = Math.random() * s, yy = Math.random() * s, r = 8 + Math.random() * 12;
      const g = x.createRadialGradient(xx, yy, 0, xx, yy, r);
      g.addColorStop(0, "rgba(10,8,5,0.4)");
      g.addColorStop(1, "rgba(0,0,0,0)");
      x.fillStyle = g; x.fillRect(0, 0, s, s);
    }
  },
  ground(x, s) {
    x.fillStyle = "#fff"; x.fillRect(0, 0, s, s);
    stains(x, s, 6, "rgba(65,55,40,0.22)", 55);
    stains(x, s, 4, "rgba(210,200,180,0.12)", 45);
    for (let i = 0; i < 250; i++) {
      const xx = Math.random() * s, yy = Math.random() * s, r = 0.8 + Math.random() * 2.5;
      x.fillStyle = Math.random() > 0.5 ? `rgba(255,250,240,${0.06 + Math.random() * 0.08})` : `rgba(35,30,25,${0.08 + Math.random() * 0.08})`;
      x.beginPath(); x.arc(xx, yy, r, 0, Math.PI * 2); x.fill();
    }
    x.strokeStyle = "rgba(45,38,28,0.14)"; x.lineWidth = 0.8;
    for (let i = 0; i < 12; i++) {
      let xx = Math.random() * s, yy = Math.random() * s;
      x.beginPath(); x.moveTo(xx, yy);
      for (let j = 0; j < 5; j++) { xx += (Math.random() - 0.5) * 35; yy += (Math.random() - 0.5) * 35; x.lineTo(xx, yy); }
      x.stroke();
    }
  },
  rock(x, s) {
    x.fillStyle = "#fff"; x.fillRect(0, 0, s, s);
    x.strokeStyle = "rgba(180,170,160,0.25)";
    x.lineWidth = 1;
    for (let i = 0; i < 3; i++) {
      let xx = Math.random() * s, yy = Math.random() * s;
      x.beginPath(); x.moveTo(xx, yy);
      for (let j = 0; j < 4; j++) { xx += (Math.random() - 0.5) * 45; yy += (Math.random() - 0.5) * 45; x.lineTo(xx, yy); }
      x.stroke();
    }
    stains(x, s, 3, "rgba(80,85,65,0.18)", 30);
    stains(x, s, 6, "rgba(55,50,45,0.2)", 45);
    cracks(x, s, 5, "rgba(30,28,25,0.25)", 0.8);
  },
  plastic(x, s) {
    x.fillStyle = "#fff"; x.fillRect(0, 0, s, s);
    stains(x, s, 3, "rgba(240,235,225,0.18)", 40);
    for (let i = 0; i < 4; i++) {
      const xx = Math.random() * s, w = 3 + Math.random() * 5;
      const g = x.createLinearGradient(xx, 0, xx, s);
      g.addColorStop(0, "rgba(0,0,0,0)");
      g.addColorStop(0.3, `rgba(55,48,38,${0.12 + Math.random() * 0.12})`);
      g.addColorStop(1, "rgba(0,0,0,0)");
      x.fillStyle = g; x.fillRect(xx, 0, w, s);
    }
    stains(x, s, 4, "rgba(35,30,25,0.18)", 25);
  },
};

const PRESETS = {
  concrete: { roughness: 0.85, metalness: 0.05 },
  metal: { roughness: 0.6, metalness: 0.15 },
  wood: { roughness: 0.9, metalness: 0 },
  asphalt: { roughness: 0.95, metalness: 0 },
  ground: { roughness: 0.95, metalness: 0 },
  rock: { roughness: 0.9, metalness: 0 },
  plastic: { roughness: 0.5, metalness: 0.05 },
};

function getTex(name, rep) {
  const key = name + ":" + (rep || 1);
  if (cache.has(key)) return cache.get(key);
  const gen = GENS[name];
  if (!gen) return null;
  const { c, x } = mk(256);
  gen(x, 256);
  const t = toTex(c, rep);
  cache.set(key, t);
  return t;
}

export function useMat(name, { color, roughness, metalness, repeat, flatShading } = {}) {
  return useMemo(() => {
    const map = getTex(name, repeat);
    const p = PRESETS[name] || {};
    return {
      map,
      color: color || "#ffffff",
      roughness: roughness ?? p.roughness ?? 0.8,
      metalness: metalness ?? p.metalness ?? 0,
      ...(flatShading ? { flatShading: true } : {}),
    };
  }, [name, color, roughness, metalness, repeat, flatShading]);
}