// Weefling: a cosy underwater life game prototype.
// Everything here is original: models are built in code from simple shapes.
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const TEST = !!globalThis.__WEEFLING_TEST;
const V3 = THREE.Vector3;
const C = h => new THREE.Color(h);
const PI = Math.PI, TAU = PI * 2;
const $ = id => document.getElementById(id);
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const damp = (a, b, k, dt) => lerp(a, b, 1 - Math.exp(-k * dt));
const angDiff = (a, b) => { let d = (b - a) % TAU; if (d > PI) d -= TAU; if (d < -PI) d += TAU; return d; };
const dampAng = (a, b, k, dt) => a + angDiff(a, b) * (1 - Math.exp(-k * dt));
const easeOutBack = x => 1 + 2.70158 * Math.pow(x - 1, 3) + 1.70158 * Math.pow(x - 1, 2);
const easeOutCubic = x => 1 - Math.pow(1 - x, 3);
function rng(seed) { let s = (seed >>> 0) || 1; return () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; }
function hash2(x, y) { const h = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return h - Math.floor(h); }
function vnoise(x, y) {
  const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
  const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
  return lerp(lerp(hash2(xi, yi), hash2(xi + 1, yi), u), lerp(hash2(xi, yi + 1), hash2(xi + 1, yi + 1), u), v);
}
function fbm(x, y) { let s = 0, a = 0.5, f = 1; for (let i = 0; i < 4; i++) { s += a * vnoise(x * f, y * f); f *= 2.03; a *= 0.5; } return s; }

const PHONE = (typeof matchMedia !== 'undefined' && matchMedia('(pointer:coarse)').matches) || Math.min(innerWidth, innerHeight) < 600;
const REDUCED = typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;
if (PHONE) document.body.classList.add('touch');

// ---------------------------------------------------------------- world layout
const WORLD_R = 33;
const HOME = { x: 5, z: 11 };
const PATCHES = [
  { id: 'sunny', name: 'Sunny shallows', x: 11, z: 2, who: 'puff', pal: ['#ff8a7a', '#ffb36b', '#ff6f91', '#ffd36e', '#f7a1c4', '#ff9e5e'] },
  { id: 'shelf', name: 'Turtle shelf', x: 15, z: -10, who: 'moss', pal: ['#3fd1b5', '#a8e06a', '#ffd166', '#5ec8e5', '#7ee3a3', '#f2f07a'] },
  { id: 'garden', name: 'Pebble garden', x: -17, z: 3, who: 'frill', pal: ['#ff9f43', '#c6f05a', '#ff5fa2', '#ffe066', '#b18cff', '#ff7b54'] },
  { id: 'arch', name: 'Under the arch', x: 3, z: -17, who: 'inky', pal: ['#b77cff', '#ff6fb5', '#ff9de0', '#8a8cff', '#e0a3ff', '#ff86a8'] },
  { id: 'deep', name: 'Blue deep', x: -12, z: -12, who: 'sola', pal: ['#4f7dff', '#6ad6ff', '#9b8cff', '#3fb6ff', '#c3b5ff', '#58e0d0'] },
  { id: 'lantern', name: 'Lantern hollow', x: -7, z: 16, who: 'lumen', pal: ['#5ef0e0', '#ffd88a', '#8ad8ff', '#c9fff4', '#ffb3e1', '#9af7a8'] },
];
PATCHES.forEach(p => { p.r = 3.4; });
const KELP_GROVES = [{ x: -25, z: -5, r: 6, n: 26 }, { x: 21, z: -21, r: 5, n: 18 }, { x: 15, z: 15, r: 3.2, n: 12 }, { x: -2, z: 24, r: 3, n: 8 }];
const ARCH = { x: 3, z: -21.5 };
const colliders = [];

function groundH(x, z) {
  if (place.local || x > 200) return townH(place.local ? x : x - TOWN_X, z);
  const r = Math.hypot(x, z);
  let h = (fbm(x * 0.055 + 3.1, z * 0.055 - 7.3) - 0.5) * 2.6 + Math.sin(x * 0.13) * 0.25 + Math.cos(z * 0.11 + 1) * 0.3;
  h += Math.pow(smooth(WORLD_R - 3, WORLD_R + 16, r), 1.3) * (9 + 5 * fbm(x * 0.04, z * 0.04));
  for (const p of PATCHES) { const d2 = (x - p.x) ** 2 + (z - p.z) ** 2; h += 0.75 * Math.exp(-d2 / (2 * 1.9 * 1.9)); }
  const hd = Math.hypot(x - HOME.x, z - HOME.z);
  h = lerp(0.15, h, smooth(3.5, 8, hd));
  return h;
}
