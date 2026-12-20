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
  const r = Math.hypot(x, z);
  let h = (fbm(x * 0.055 + 3.1, z * 0.055 - 7.3) - 0.5) * 2.6 + Math.sin(x * 0.13) * 0.25 + Math.cos(z * 0.11 + 1) * 0.3;
  h += Math.pow(smooth(WORLD_R - 3, WORLD_R + 16, r), 1.3) * (9 + 5 * fbm(x * 0.04, z * 0.04));
  for (const p of PATCHES) { const d2 = (x - p.x) ** 2 + (z - p.z) ** 2; h += 0.75 * Math.exp(-d2 / (2 * 1.9 * 1.9)); }
  const hd = Math.hypot(x - HOME.x, z - HOME.z);
  h = lerp(0.15, h, smooth(3.5, 8, hd));
  return h;
}

// ---------------------------------------------------------------- shared uniforms and shader bits
const U = { time: { value: 0 }, caus: { value: 1 }, causCol: { value: new THREE.Color('#fff1cc') }, night: { value: 0 } };
const CAUSTIC_GLSL = `
float causticF(vec2 uv, float t){
  vec2 p = uv * 6.28318 - 250.0;
  vec2 i = p; float c = 1.0; float inten = 0.005;
  for (int n = 0; n < 4; n++) {
    float tt = t * (1.0 - (3.5 / float(n + 1)));
    i = p + vec2(cos(tt - i.x) + sin(tt + i.y), sin(tt - i.y) + cos(tt + i.x));
    c += 1.0 / length(vec2(p.x / (sin(i.x + tt) / inten), p.y / (cos(i.y + tt) / inten)));
  }
  c /= 4.0;
  c = 1.17 - pow(c, 1.4);
  return clamp(pow(abs(c), 8.0), 0.0, 2.5);
}
`;
// Adds sunlight caustics (and optional extra shader code) to a built-in material.
function causticify(mat, o = {}) {
  mat.defines = Object.assign(mat.defines || {}, { CAUS_K: (o.k ?? 0.6).toFixed(3) });
  if (o.rgb) mat.defines.CAUS_RGB = '';
  const key = o.key || 'base';
  mat.customProgramCacheKey = () => 'wf-' + key + (o.rgb ? '-rgb' : '');
  mat.onBeforeCompile = sh => {
    sh.uniforms.uTime = U.time; sh.uniforms.uCaus = U.caus; sh.uniforms.uCausCol = U.causCol; sh.uniforms.uNight = U.night;
    if (o.uniforms) Object.assign(sh.uniforms, o.uniforms);
    let v = 'uniform float uTime;\nuniform float uNight;\nvarying vec3 vCWorld;\nvarying vec3 vCN;\n' + (o.vHead || '') + sh.vertexShader;
    if (o.vBegin) v = v.replace('#include <begin_vertex>', '#include <begin_vertex>\n' + o.vBegin);
    v = v.replace('#include <worldpos_vertex>', `#include <worldpos_vertex>
      vec4 cwp = vec4(transformed, 1.0);
      #ifdef USE_INSTANCING
        cwp = instanceMatrix * cwp;
      #endif
      cwp = modelMatrix * cwp;
      vCWorld = cwp.xyz;
      vCN = normalize(mat3(modelMatrix) * objectNormal);`);
    sh.vertexShader = v;
    let f = 'uniform float uTime;\nuniform float uCaus;\nuniform vec3 uCausCol;\nuniform float uNight;\nvarying vec3 vCWorld;\nvarying vec3 vCN;\n' + CAUSTIC_GLSL + (o.fHead || '') + sh.fragmentShader;
    for (const [a, b] of (o.fReplace || [])) f = f.replace(a, b);
    f = f.replace('#include <opaque_fragment>', `{
      vec2 cuv = vCWorld.xz * 0.085;
      float ct = uTime * 0.5;
      #ifdef CAUS_RGB
        vec3 cz = vec3(causticF(cuv + vec2(0.0035, 0.0), ct), causticF(cuv, ct), causticF(cuv - vec2(0.0035, 0.0), ct));
      #else
        vec3 cz = vec3(causticF(cuv, ct));
      #endif
      float upf = clamp(vCN.y * 0.75 + 0.3, 0.0, 1.0);
      outgoingLight += uCausCol * diffuseColor.rgb * cz * upf * uCaus * CAUS_K;
    }
    #include <opaque_fragment>`);
    sh.fragmentShader = f;
  };
  return mat;
}
function std(color, o = {}) {
  const P = o.phys ? THREE.MeshPhysicalMaterial : THREE.MeshStandardMaterial;
  const m = new P({ color, roughness: o.r ?? 0.55, metalness: o.m ?? 0, vertexColors: !!o.vc, emissive: o.em ?? 0x000000, emissiveIntensity: o.ei ?? 1, transparent: !!o.tr, opacity: o.op ?? 1, side: o.ds ? THREE.DoubleSide : THREE.FrontSide, depthWrite: o.dw ?? true, flatShading: !!o.flat });
  if (o.phys) { m.clearcoat = o.cc ?? 0.35; m.clearcoatRoughness = 0.35; if (o.sheen) { m.sheen = o.sheen; m.sheenColor = C('#ffffff'); } }
  if (o.caus !== false) causticify(m, { k: o.ck ?? 0.5, key: 'base' });
  return m;
}

// ---------------------------------------------------------------- geometry helpers
function strip(g) {
  for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal') g.deleteAttribute(k);
  if (!g.index) { const n = g.attributes.position.count, idx = new Array(n); for (let i = 0; i < n; i++) idx[i] = i; g.setIndex(idx); }
  return g;
}
function merge(list) { return mergeGeometries(list.map(strip), false); }
const _c = new THREE.Color();
function vcolor(g, fn) {
  const p = g.attributes.position, n = g.attributes.normal, a = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) { _c.setRGB(1, 1, 1); fn(_c, p.getX(i), p.getY(i), p.getZ(i), n.getX(i), n.getY(i), n.getZ(i)); a[i * 3] = _c.r; a[i * 3 + 1] = _c.g; a[i * 3 + 2] = _c.b; }
  g.setAttribute('color', new THREE.BufferAttribute(a, 3));
  return g;
}
function tubeVar(pts, rFn, radial = 10) {
  const n = pts.length, pos = [], idx = [];
  const T = new V3(), N = new V3(), B = new V3(), prevN = new V3();
  for (let i = 0; i < n; i++) {
    const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n - 1, i + 1)];
    T.subVectors(b, a).normalize();
    if (i === 0) N.crossVectors(T, Math.abs(T.y) < 0.9 ? new V3(0, 1, 0) : new V3(1, 0, 0)).normalize();
    else N.copy(prevN).addScaledVector(T, -prevN.dot(T)).normalize();
    prevN.copy(N); B.crossVectors(T, N).normalize();
    const r = rFn(i / (n - 1));
    for (let j = 0; j < radial; j++) {
      const an = j / radial * TAU, cx = Math.cos(an) * r, cy = Math.sin(an) * r;
      pos.push(pts[i].x + N.x * cx + B.x * cy, pts[i].y + N.y * cx + B.y * cy, pts[i].z + N.z * cx + B.z * cy);
    }
  }
  for (let i = 0; i < n - 1; i++) for (let j = 0; j < radial; j++) {
    const a = i * radial + j, b = i * radial + (j + 1) % radial, c = a + radial, d = b + radial;
    idx.push(a, b, c, b, d, c);
  }
  const s = n * radial; pos.push(pts[0].x, pts[0].y, pts[0].z);
  for (let j = 0; j < radial; j++) idx.push(s, (j + 1) % radial, j);
  const e = s + 1, l = (n - 1) * radial; pos.push(pts[n - 1].x, pts[n - 1].y, pts[n - 1].z);
  for (let j = 0; j < radial; j++) idx.push(e, l + j, l + (j + 1) % radial);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
  return g;
}
const UP = new V3(0, 1, 0);
function seg(a, b, r0, r1, rs = 7) {
  const d = new V3().subVectors(b, a), L = d.length();
  const g = new THREE.CylinderGeometry(r1, r0, L, rs, 1, false); g.translate(0, L / 2, 0);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(UP, d.normalize())); g.translate(a.x, a.y, a.z);
  return strip(g);
}
function sph(r, x, y, z, sx = 1, sy = 1, sz = 1, ws = 14, hs = 10) { const g = new THREE.SphereGeometry(r, ws, hs); g.scale(sx, sy, sz); g.translate(x, y, z); return strip(g); }
function mk(geo, m, x = 0, y = 0, z = 0, parent = null, shadow = true) { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = shadow; o.receiveShadow = false; if (parent) parent.add(o); return o; }

// ---------------------------------------------------------------- canvas textures
function canvasTex(size, draw) {
  const cv = document.createElement('canvas'); cv.width = cv.height = size; const g = cv.getContext('2d'); draw(g, size);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t;
}
const TEX = {};
function makeTextures() {
  TEX.glow = canvasTex(64, (g, s) => { const gr = g.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.25, 'rgba(255,255,255,.65)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, s, s); });
  TEX.bubble = canvasTex(64, (g, s) => { g.clearRect(0, 0, s, s); g.strokeStyle = 'rgba(255,255,255,.9)'; g.lineWidth = 3; g.beginPath(); g.arc(32, 32, 26, 0, TAU); g.stroke(); const gr = g.createRadialGradient(32, 32, 10, 32, 32, 26); gr.addColorStop(0, 'rgba(200,245,255,0)'); gr.addColorStop(1, 'rgba(200,245,255,.35)'); g.fillStyle = gr; g.fill(); g.fillStyle = 'rgba(255,255,255,.95)'; g.beginPath(); g.ellipse(22, 21, 7, 4.5, -0.7, 0, TAU); g.fill(); });
  TEX.heart = canvasTex(64, (g, s) => { g.clearRect(0, 0, s, s); g.fillStyle = '#ff7fa8'; g.beginPath(); g.moveTo(32, 54); g.bezierCurveTo(4, 36, 6, 10, 22, 10); g.bezierCurveTo(28, 10, 31, 14, 32, 19); g.bezierCurveTo(33, 14, 36, 10, 42, 10); g.bezierCurveTo(58, 10, 60, 36, 32, 54); g.fill(); g.fillStyle = 'rgba(255,255,255,.75)'; g.beginPath(); g.ellipse(21, 20, 5, 3.5, -0.6, 0, TAU); g.fill(); });
  TEX.soft = canvasTex(64, (g, s) => { const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,255,255,.9)'); gr.addColorStop(0.6, 'rgba(255,255,255,.35)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, s, s); });
}

// ---------------------------------------------------------------- renderer and scene
const canvas = $('c');
let renderer, composer, bloom, renderPass;
let W = innerWidth, H = innerHeight;
let pixelRatio = Math.min(devicePixelRatio || 1, PHONE ? 1.5 : 1.75);
if (!TEST) {
  try { renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' }); }
  catch (e) { $('dive').textContent = "This device can't show 3D yet"; $('tag').textContent = 'Weefling needs WebGL. Try another browser, or turn hardware acceleration on.'; throw e; }
  renderer.setPixelRatio(pixelRatio); renderer.setSize(W, H, false);
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.0;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
} else {
  renderer = { render() {}, setSize() {}, setPixelRatio() {}, toneMappingExposure: 1, shadowMap: {}, domElement: canvas, compile() {} };
}
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(PHONE ? 52 : 46, W / H, 0.1, 500);
scene.fog = new THREE.FogExp2('#2b9fb4', 0.021);
makeTextures();

// environment map so the brass and glass have something to reflect
if (!TEST) {
  const es = new THREE.Scene();
  const eg = new THREE.SphereGeometry(10, 32, 16);
  vcolor(eg, (c, x, y) => { const t = y / 10; c.set('#1d6f86').lerp(C('#9be8f2'), smooth(-0.1, 0.9, t)).lerp(C('#063049'), smooth(0, -0.9, t)); if (t > 0.85) c.lerp(C('#fff6dc'), (t - 0.85) * 5); });
  es.add(new THREE.Mesh(eg, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide })));
  const pm = new THREE.PMREMGenerator(renderer);
  scene.environment = pm.fromScene(es, 0.02).texture;
  scene.environmentIntensity = 0.85;
}

const hemi = new THREE.HemisphereLight('#9be3f0', '#d9c7a0', 1.1); scene.add(hemi);
const sun = new THREE.DirectionalLight('#fff4d6', 2.6);
sun.castShadow = true;
sun.shadow.mapSize.set(PHONE ? 1024 : 2048, PHONE ? 1024 : 2048);
Object.assign(sun.shadow.camera, { left: -16, right: 16, top: 16, bottom: -16, near: 1, far: 80 });
sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.03; sun.shadow.radius = 4;
scene.add(sun, sun.target);
const SUN_DIR = new V3(0.35, 1, 0.25).normalize();

// ---------------------------------------------------------------- water dome (sky)
const domeU = { uTop: { value: C('#7fd6e6') }, uMid: { value: C('#2b9fb4') }, uDeep: { value: C('#0e4a66') }, uSun: { value: C('#fff4d6') }, uSunDir: { value: SUN_DIR.clone() }, uTime: U.time, uNight: U.night };
const dome = new THREE.Mesh(new THREE.SphereGeometry(400, 48, 24), new THREE.ShaderMaterial({
  uniforms: domeU, side: THREE.BackSide, depthWrite: false, fog: false,
  vertexShader: `varying vec3 vDir; void main(){ vDir = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
  fragmentShader: `uniform vec3 uTop; uniform vec3 uMid; uniform vec3 uDeep; uniform vec3 uSun; uniform vec3 uSunDir; uniform float uTime; uniform float uNight; varying vec3 vDir;
  void main(){
    vec3 d = normalize(vDir); float y = d.y;
    vec3 col = mix(uMid, uDeep, smoothstep(0.02, -0.55, y));
    col = mix(col, uTop, smoothstep(0.02, 0.85, y));
    float w = smoothstep(0.5, 0.92, y);
    vec2 p = d.xz / (y + 0.25) * 5.0;
    float rip = sin(p.x * 1.7 + uTime * 0.6) * sin(p.y * 1.3 - uTime * 0.5) + 0.5 * sin((p.x + p.y) * 2.3 + uTime * 0.9);
    col += w * (0.10 + 0.09 * rip) * uSun;
    float s = max(dot(d, normalize(uSunDir)), 0.0);
    col += uSun * pow(s, 10.0) * 0.32 * (1.0 - uNight * 0.5);
    gl_FragColor = vec4(col, 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`
}));
dome.renderOrder = -10; dome.frustumCulled = false; scene.add(dome);

// ---------------------------------------------------------------- terrain
function buildTerrain() {
  const size = 130, seg = PHONE ? 150 : 210;
  const g = new THREE.PlaneGeometry(size, size, seg, seg); g.rotateX(-PI / 2);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) p.setY(i, groundH(p.getX(i), p.getZ(i)));
  g.computeVertexNormals();
  const sandA = C('#f4e4c1'), sandB = C('#dcc293'), rock = C('#7f938f'), moss = C('#9aa96e'), mound = C('#c9b89a'), tmp = new THREE.Color();
  vcolor(g, (c, x, y, z, nx, ny) => {
    const n = fbm(x * 0.2 + 9, z * 0.2);
    tmp.copy(sandB).lerp(sandA, smooth(0.3, 0.72, n));
    const r = Math.hypot(x, z);
    tmp.lerp(rock, smooth(WORLD_R + 1, WORLD_R + 9, r) * 0.85);
    tmp.lerp(moss, smooth(WORLD_R + 3, WORLD_R + 12, r) * smooth(0.45, 0.7, fbm(x * 0.1, z * 0.1)) * 0.6);
    for (const pt of PATCHES) { const d = Math.hypot(x - pt.x, z - pt.z); tmp.lerp(mound, (1 - smooth(1.5, 3.6, d)) * 0.55); }
    tmp.multiplyScalar(0.86 + 0.14 * ny);
    c.copy(tmp);
  });
  const m = std(0xffffff, { vc: true, r: 0.92, ck: 0.95 });
  causticify(m, {
    k: 0.95, rgb: true, key: 'sand',
    fReplace: [['#include <color_fragment>', `#include <color_fragment>
      float rip = sin(vCWorld.x * 2.4 + sin(vCWorld.z * 0.6) * 2.2 + vCWorld.z * 0.7);
      diffuseColor.rgb *= 0.95 + 0.05 * rip;`]]
  });
  const mesh = new THREE.Mesh(g, m); mesh.receiveShadow = true; scene.add(mesh);
  return mesh;
}

// ---------------------------------------------------------------- rocks and the arch
function rockGeo(seed, rx, ry, rz) {
  const g = new THREE.IcosahedronGeometry(1, 3), p = g.attributes.position, v = new V3();
  const off = seed * 13.7;
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const n = fbm(v.x * 1.3 + off, v.z * 1.3 + v.y * 0.9 - off); v.multiplyScalar(0.78 + n * 0.5); v.y = v.y < -0.2 ? -0.2 + (v.y + 0.2) * 0.3 : v.y; p.setXYZ(i, v.x * rx, v.y * ry, v.z * rz); }
  g.computeVertexNormals();
  return strip(g);
}
function buildRocks() {
  const R = rng(7), parts = [];
  const place = (x, z, s, sy, solid) => {
    const g = rockGeo(R() * 100, s * (0.8 + R() * 0.5), s * sy, s * (0.8 + R() * 0.5));
    g.rotateY(R() * TAU); g.translate(x, groundH(x, z) - 0.1, z); parts.push(g);
    if (solid) colliders.push({ x, z, r: s * 0.95 });
  };
  for (let i = 0; i < 46; i++) { const a = i / 46 * TAU + R() * 0.12, r = WORLD_R + 3 + R() * 12; place(Math.cos(a) * r, Math.sin(a) * r, 2.5 + R() * 4.5, 0.7 + R() * 0.9, false); }
  const mids = [[-4, -4, 1.4, 0.7], [7, -6, 1.1, 0.8], [-9, 8, 1.2, 0.6], [20, 6, 1.6, 0.9], [-22, 14, 1.8, 1.0], [-3, -27, 2.0, 1.1], [26, -8, 1.7, 0.9], [-20, -20, 2.2, 1.0], [10, 22, 1.3, 0.8], [-27, 4, 1.5, 0.8]];
  for (const [x, z, s, sy] of mids) place(x, z, s, sy, true);
  for (let i = 0; i < 40; i++) { const a = R() * TAU, r = 4 + R() * 26, x = Math.cos(a) * r, z = Math.sin(a) * r; if (Math.hypot(x - HOME.x, z - HOME.z) < 5) continue; if (PATCHES.some(p => Math.hypot(x - p.x, z - p.z) < 4.2)) continue; place(x, z, 0.25 + R() * 0.4, 0.6, false); }
  // the arch over the octopus patch's back
  const arc = new THREE.TorusGeometry(3.4, 0.95, 14, 40, PI); const ap = arc.attributes.position, v = new V3();
  for (let i = 0; i < ap.count; i++) { v.fromBufferAttribute(ap, i); const n = fbm(v.x * 0.9 + 4, v.y * 0.9 + v.z); v.multiplyScalar(0.9 + n * 0.22); ap.setXYZ(i, v.x, v.y, v.z * 1.3); }
  arc.computeVertexNormals(); strip(arc); arc.translate(ARCH.x, groundH(ARCH.x, ARCH.z) - 0.4, ARCH.z); parts.push(arc);
  colliders.push({ x: ARCH.x - 3.4, z: ARCH.z, r: 1.3 }, { x: ARCH.x + 3.4, z: ARCH.z, r: 1.3 });
  const g = merge(parts);
  const stone = C('#879b98'), dark = C('#5d726f'), algae = C('#d27aa0'), green = C('#8fae6a');
  vcolor(g, (c, x, y, z, nx, ny) => {
    c.copy(dark).lerp(stone, smooth(-0.3, 0.8, ny));
    const n = fbm(x * 0.6, z * 0.6 + y);
    if (ny > 0.35) c.lerp(n > 0.55 ? algae : green, smooth(0.35, 0.9, ny) * smooth(0.42, 0.7, n) * 0.75);
  });
  const mesh = new THREE.Mesh(g, std(0xffffff, { vc: true, r: 0.85, ck: 0.7 }));
  mesh.castShadow = true; mesh.receiveShadow = true; scene.add(mesh);
}

// ---------------------------------------------------------------- swaying plants (kelp and seagrass)
function swayMaterial(colorOpts) {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.65, side: THREE.DoubleSide, emissive: C(colorOpts.em || '#0c2a10'), emissiveIntensity: 1 });
  causticify(m, {
    k: 0.35, key: 'sway-' + colorOpts.amp,
    vBegin: `
      #ifdef USE_INSTANCING
        vec3 ip = vec3(instanceMatrix[3][0], instanceMatrix[3][1], instanceMatrix[3][2]);
      #else
        vec3 ip = vec3(0.0);
      #endif
      float hgt = max(position.y, 0.0);
      float ph = ip.x * 0.37 + ip.z * 0.29;
      float sw = sin(uTime * 0.9 + ph + hgt * 0.35) * 0.18 + sin(uTime * 1.7 + ph * 1.3 + hgt * 0.7) * 0.06;
      transformed.x += sw * hgt * hgt * ${colorOpts.amp};
      transformed.z += cos(uTime * 0.7 + ph + hgt * 0.3) * 0.12 * hgt * hgt * ${colorOpts.amp};`
  });
  return m;
}
function kelpGeo() {
  const parts = [], H = 7, R = rng(3);
  const stem = []; for (let i = 0; i <= 14; i++) { const t = i / 14; stem.push(new V3(Math.sin(t * 5) * 0.12, t * H, Math.cos(t * 4) * 0.1)); }
  parts.push(tubeVar(stem, t => 0.05 * (1 - t * 0.6), 6));
  for (let i = 0; i < 16; i++) {
    const y0 = 0.5 + i * 0.4, ang = i * 2.4, len = 0.7 + R() * 0.5, w = 0.14 + R() * 0.06;
    const pos = [], idx = [], S = 5;
    for (let k = 0; k <= S; k++) { const s = k / S, x = s * len, y = y0 + s * len * 0.55 - s * s * 0.15, hw = w * Math.pow(Math.sin(PI * Math.min(1, s * 0.92 + 0.08)), 0.7); pos.push(x, y, -hw, x, y + 0.02, hw); }
    for (let k = 0; k < S; k++) { const a = k * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
    const bg = new THREE.BufferGeometry(); bg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); bg.setIndex(idx); bg.rotateY(ang); bg.translate(stem[Math.round(y0 / H * 14)].x, 0, stem[Math.round(y0 / H * 14)].z); bg.computeVertexNormals();
    parts.push(bg);
    const bl = new THREE.SphereGeometry(0.06, 8, 6); bl.translate(Math.cos(-ang) * 0.05, y0, Math.sin(-ang) * 0.05); parts.push(strip(bl));
  }
  const g = merge(parts);
  const a = C('#5f7428'), b = C('#c3a646'), cc = C('#7fae3e'), tip = C('#d8d27a');
  vcolor(g, (c, x, y) => { const t = y / H; c.copy(a).lerp(b, smooth(0, 0.5, t)).lerp(cc, smooth(0.5, 1, t)); if (Math.hypot(x, 0) > 0.6) c.lerp(tip, 0.4); });
  return g;
}
function grassGeo() {
  const parts = [], R = rng(11);
  for (let i = 0; i < 5; i++) {
    const h = 0.45 + R() * 0.5, a = R() * TAU, bend = 0.15 + R() * 0.2, pos = [], idx = [], S = 4;
    for (let k = 0; k <= S; k++) { const s = k / S, w = 0.035 * (1 - s * 0.9); pos.push(-w, s * h, s * s * bend, w, s * h, s * s * bend); }
    for (let k = 0; k < S; k++) { const q = k * 2; idx.push(q, q + 1, q + 2, q + 1, q + 3, q + 2); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.rotateY(a); g.translate((R() - 0.5) * 0.15, 0, (R() - 0.5) * 0.15); g.computeVertexNormals(); parts.push(g);
  }
  const g = merge(parts);
  vcolor(g, (c, x, y) => c.set('#3f8f6a').lerp(C('#b7d97a'), smooth(0, 0.9, y)));
  return g;
}
function buildPlants() {
  const R = rng(21), d = new THREE.Object3D();
  const kg = kelpGeo(), list = [];
  for (const gr of KELP_GROVES) for (let i = 0; i < (PHONE ? Math.ceil(gr.n * 0.7) : gr.n); i++) {
    const a = R() * TAU, r = Math.sqrt(R()) * gr.r, x = gr.x + Math.cos(a) * r, z = gr.z + Math.sin(a) * r;
    list.push([x, z, 0.65 + R() * 0.6]);
  }
  const kelp = new THREE.InstancedMesh(kg, swayMaterial({ amp: '0.012', em: '#14260a' }), list.length);
  list.forEach(([x, z, s], i) => { d.position.set(x, groundH(x, z) - 0.1, z); d.rotation.set(0, R() * TAU, 0); d.scale.set(s, s * (0.85 + R() * 0.3), s); d.updateMatrix(); kelp.setMatrixAt(i, d.matrix); });
  kelp.castShadow = true; scene.add(kelp);
  const gg = grassGeo(), N = PHONE ? 700 : 1300, pts = [];
  let tries = 0;
  while (pts.length < N && tries++ < N * 8) {
    const a = R() * TAU, r = Math.sqrt(R()) * (WORLD_R + 2), x = Math.cos(a) * r, z = Math.sin(a) * r;
    if (Math.hypot(x - HOME.x, z - HOME.z) < 4.5) continue;
    if (PATCHES.some(p => Math.hypot(x - p.x, z - p.z) < 3.2)) continue;
    const meadow = fbm(x * 0.09 + 30, z * 0.09);
    if (R() > smooth(0.42, 0.62, meadow) + 0.04) continue;
    pts.push([x, z]);
  }
  const grass = new THREE.InstancedMesh(gg, swayMaterial({ amp: '0.35', em: '#0a2416' }), pts.length);
  pts.forEach(([x, z], i) => { const s = 0.7 + R() * 0.8; d.position.set(x, groundH(x, z) - 0.03, z); d.rotation.set(0, R() * TAU, 0); d.scale.set(s, s, s); d.updateMatrix(); grass.setMatrixAt(i, d.matrix); });
  grass.receiveShadow = true; scene.add(grass);
}

// ---------------------------------------------------------------- coral patches (pale until tended)
function finishPiece(g, o, sway, colorFn) {
  strip(g);
  const n = g.attributes.position.count, org = new Float32Array(n * 3), sw = new Float32Array(n);
  for (let i = 0; i < n; i++) { org[i * 3] = o.x; org[i * 3 + 1] = o.y; org[i * 3 + 2] = o.z; sw[i] = sway; }
  vcolor(g, (c, x, y, z, nx, ny, nz) => colorFn(c, x - o.x, y - o.y, z - o.z, nx, ny, nz));
  g.setAttribute('aOrigin', new THREE.BufferAttribute(org, 3)); g.setAttribute('aSway', new THREE.BufferAttribute(sw, 1));
  return g;
}
const WHITE = C('#ffffff');
function pieceBrain(o, s, col) {
  const g = new THREE.SphereGeometry(0.5 * s, 30, 20), p = g.attributes.position, v = new V3(), n = new V3();
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); n.copy(v).normalize(); const ridge = Math.sin(n.x * 15 + Math.sin(n.z * 9) * 2.0) * Math.cos(n.z * 13 + n.y * 6); v.addScaledVector(n, ridge * 0.03 * s); v.y *= 0.72; if (v.y < -0.06 * s) v.y = -0.06 * s; p.setXYZ(i, v.x, v.y, v.z); }
  g.computeVertexNormals(); g.translate(o.x, o.y, o.z);
  const dark = col.clone().multiplyScalar(0.6);
  return finishPiece(g, o, 0, (c, x, y, z) => { const r = Math.sin(x / s * 30 + Math.sin(z / s * 18) * 2) * 0.5 + 0.5; c.copy(dark).lerp(col, 0.35 + r * 0.65); });
}
function pieceBranch(o, s, col, R) {
  const parts = [];
  const grow = (a, dir, len, r, depth) => {
    const b = a.clone().addScaledVector(dir, len); parts.push(seg(a, b, r, r * 0.74));
    if (depth <= 0) { parts.push(sph(r * 0.9, b.x, b.y, b.z, 1, 1, 1, 8, 6)); return; }
    const k = R() < 0.55 ? 2 : 1;
    for (let i = 0; i < k; i++) { const nd = dir.clone().add(new V3((R() - 0.5) * 1.3, 0.3 + R() * 0.45, (R() - 0.5) * 1.3)).normalize(); grow(b, nd, len * (0.72 + R() * 0.2), r * 0.74, depth - 1); }
  };
  grow(o.clone(), new V3(0, 1, 0), 0.32 * s, 0.075 * s, 3);
  const g = merge(parts), tip = col.clone().lerp(WHITE, 0.45);
  return finishPiece(g, o, 0.25, (c, x, y) => c.copy(col).multiplyScalar(0.75).lerp(tip, clamp(y / (1.1 * s), 0, 1)));
}
function pieceFan(o, s, col, R) {
  const parts = [];
  const grow = (a, dir, len, r, depth) => {
    const b = a.clone().addScaledVector(dir, len); parts.push(seg(a, b, r, r * 0.85, 5));
    if (depth <= 0) return;
    for (let i = -1; i <= 1; i += 2) { const an = Math.atan2(dir.x, dir.y) + i * (0.3 + R() * 0.25); grow(b, new V3(Math.sin(an), Math.cos(an), 0), len * 0.8, r * 0.85, depth - 1); }
  };
  grow(new V3(0, 0, 0), new V3(0, 1, 0), 0.22 * s, 0.022 * s, 5);
  const g = merge(parts); g.rotateY(R() * TAU); g.translate(o.x, o.y, o.z);
  const edge = col.clone().lerp(WHITE, 0.3);
  return finishPiece(g, o, 0.7, (c, x, y) => c.copy(col).multiplyScalar(0.8).lerp(edge, clamp(y / (1.2 * s), 0, 1)));
}
function pieceTable(o, s, col) {
  const parts = [seg(new V3(o.x, o.y, o.z), new V3(o.x, o.y + 0.35 * s, o.z), 0.09 * s, 0.07 * s, 8)];
  const t = new THREE.CylinderGeometry(0.62 * s, 0.5 * s, 0.07 * s, 22, 1), p = t.attributes.position;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), a = Math.atan2(z, x), r = Math.hypot(x, z); p.setY(i, p.getY(i) + Math.sin(a * 6) * 0.03 * s * (r / (0.6 * s)) + r * r * 0.12); }
  t.computeVertexNormals(); t.translate(o.x, o.y + 0.38 * s, o.z); parts.push(strip(t));
  const g = merge(parts), rim = col.clone().lerp(WHITE, 0.4);
  return finishPiece(g, o, 0, (c, x, y, z) => c.copy(col).lerp(rim, clamp(Math.hypot(x, z) / (0.6 * s), 0, 1) * 0.8));
}
function pieceSponge(o, s, col, R) {
  const parts = [], n = 3 + Math.floor(R() * 3);
  for (let i = 0; i < n; i++) { const h = (0.35 + R() * 0.55) * s, r = (0.08 + R() * 0.05) * s, a = R() * TAU, d = i ? 0.12 * s + R() * 0.08 * s : 0; const t = new THREE.CylinderGeometry(r * 1.15, r, h, 12, 3); t.translate(o.x + Math.cos(a) * d, o.y + h / 2, o.z + Math.sin(a) * d); parts.push(strip(t)); }
  const g = merge(parts), inside = col.clone().multiplyScalar(0.3);
  return finishPiece(g, o, 0.1, (c, x, y, z, nx, ny) => { c.copy(col).lerp(WHITE, clamp(y / s, 0, 1) * 0.25); if (ny > 0.9 && y > 0.12 * s) c.copy(inside); });
}
function pieceAnemone(o, s, col, R) {
  const parts = [sph(0.15 * s, o.x, o.y + 0.04 * s, o.z, 1, 0.75, 1, 14, 10)];
  for (let i = 0; i < 28; i++) {
    const a = i * 2.39996, ring = Math.sqrt((i + 0.5) / 28), tilt = 0.15 + ring * 0.9;
    const base = new V3(o.x + Math.cos(a) * ring * 0.11 * s, o.y + 0.1 * s, o.z + Math.sin(a) * ring * 0.11 * s);
    const dir = new V3(Math.cos(a) * Math.sin(tilt), Math.cos(tilt), Math.sin(a) * Math.sin(tilt));
    const tip = base.clone().addScaledVector(dir, (0.22 + R() * 0.1) * s);
    parts.push(seg(base, tip, 0.02 * s, 0.012 * s, 5), sph(0.016 * s, tip.x, tip.y, tip.z, 1, 1, 1, 6, 4));
  }
  const g = merge(parts), tipc = col.clone().lerp(WHITE, 0.55), basec = col.clone().multiplyScalar(0.55);
  return finishPiece(g, o, 1, (c, x, y) => c.copy(basec).lerp(col, smooth(0.02 * s, 0.14 * s, y)).lerp(tipc, smooth(0.2 * s, 0.34 * s, y)));
}
function pieceBubbles(o, s, col, R) {
  const parts = [];
  for (let i = 0; i < 8; i++) { const a = R() * TAU, d = R() * 0.16 * s, r = (0.05 + R() * 0.06) * s; parts.push(sph(r, o.x + Math.cos(a) * d, o.y + r * 0.7 + R() * 0.08 * s, o.z + Math.sin(a) * d, 1, 1, 1, 12, 8)); }
  const g = merge(parts), hi = col.clone().lerp(WHITE, 0.5);
  return finishPiece(g, o, 0, (c, x, y, z, nx, ny) => c.copy(col).lerp(hi, clamp(ny, 0, 1) * 0.6));
}
function pieceStar(o, s, col, R) {
  const parts = [sph(0.06 * s, o.x, o.y + 0.02, o.z, 1, 0.5, 1, 10, 6)];
  const rot = R() * TAU;
  for (let i = 0; i < 5; i++) { const a = rot + i / 5 * TAU; const cg = new THREE.ConeGeometry(0.045 * s, 0.2 * s, 7); cg.rotateZ(-PI / 2); cg.translate(0.1 * s, 0, 0); cg.scale(1, 0.45, 1); cg.rotateY(-a); cg.translate(o.x, o.y + 0.02, o.z); parts.push(strip(cg)); }
  const g = merge(parts), dot = col.clone().lerp(WHITE, 0.5);
  return finishPiece(g, o, 0, (c, x, y, z) => { c.copy(col); if (Math.sin(x * 90) * Math.sin(z * 90) > 0.6) c.copy(dot); });
}
function buildPatch(p) {
  const R = rng(p.id.length * 977 + Math.round(p.x * 31 + p.z * 17));
  const pal = p.pal.map(h => C(h)), parts = [];
  const pick = () => pal[Math.floor(R() * pal.length)];
  const spot = (minR, maxR) => { const a = R() * TAU, r = minR + R() * (maxR - minR), x = p.x + Math.cos(a) * r, z = p.z + Math.sin(a) * r; return new V3(x, groundH(x, z) - 0.04, z); };
  parts.push(pieceBrain(spot(0, 0.4), 1.15, pick()));
  for (let i = 0; i < 2; i++) parts.push(pieceBrain(spot(1.4, 2.6), 0.5 + R() * 0.3, pick()));
  for (let i = 0; i < 4; i++) parts.push(pieceBranch(spot(0.6, 2.4), 0.8 + R() * 0.6, pick(), R));
  for (let i = 0; i < 2; i++) parts.push(pieceFan(spot(1.2, 2.8), 1 + R() * 0.5, pick(), R));
  parts.push(pieceTable(spot(1, 2.2), 0.9 + R() * 0.4, pick()));
  for (let i = 0; i < 2; i++) parts.push(pieceSponge(spot(1.2, 2.9), 0.9 + R() * 0.5, pick(), R));
  for (let i = 0; i < 4; i++) parts.push(pieceAnemone(spot(0.8, 3.0), 0.9 + R() * 0.6, pick(), R));
  for (let i = 0; i < 4; i++) parts.push(pieceBubbles(spot(0.5, 3.0), 0.8 + R() * 0.5, pick(), R));
  for (let i = 0; i < 3; i++) parts.push(pieceStar(spot(2.6, 3.5), 1 + R() * 0.4, pick(), R));
  const g = mergeGeometries(parts, false);
  p.u = { uSpread: { value: 0 }, uCenter: { value: new THREE.Vector2(p.x, p.z) } };
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6 });
  causticify(m, {
    k: 0.7, key: 'coral', uniforms: p.u,
    vHead: 'attribute vec3 aOrigin;\nattribute float aSway;\nuniform float uSpread;\nuniform vec2 uCenter;\nvarying float vGrow;\n',
    vBegin: `
      float cd = distance(aOrigin.xz, uCenter);
      float g = clamp((uSpread - cd) / 1.5, 0.0, 1.0);
      vGrow = g;
      float gm = g - 1.0;
      float eb = 1.0 + 2.70158 * gm * gm * gm + 1.70158 * gm * gm;
      transformed = aOrigin + (transformed - aOrigin) * mix(0.62, 1.0, eb);
      float hh = max(transformed.y - aOrigin.y, 0.0);
      transformed.x += aSway * sin(uTime * 1.3 + aOrigin.x * 2.1 + hh * 2.0) * hh * 0.12;
      transformed.z += aSway * cos(uTime * 1.1 + aOrigin.z * 1.7 + hh * 1.7) * hh * 0.10;`,
    fHead: 'varying float vGrow;\n',
    fReplace: [
      ['#include <color_fragment>', `
        vec3 vivid = vColor.rgb;
        float lum = dot(vivid, vec3(0.299, 0.587, 0.114));
        vec3 pale = mix(vec3(lum), vec3(0.86, 0.87, 0.84), 0.78);
        diffuseColor.rgb *= mix(pale, vivid, vGrow);`],
      ['#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        float pulse = 0.6 + 0.4 * sin(uTime * 1.4 + vCWorld.x * 1.3 + vCWorld.z * 0.9);
        totalEmissiveRadiance += vivid * (vGrow * 1.25 + 0.04) * uNight * pulse;`]
    ]
  });
  const mesh = new THREE.Mesh(g, m); mesh.castShadow = true; mesh.receiveShadow = true; mesh.frustumCulled = false; scene.add(mesh);
  p.mesh = mesh;
  colliders.push({ x: p.x, z: p.z, r: 1.2 });
  // the glowing seed that floats above a pale patch
  const orb = new THREE.Group(); orb.position.set(p.x, groundH(p.x, p.z) + 2.2, p.z);
  const core = new THREE.Mesh(new THREE.SphereGeometry(0.13, 16, 12), new THREE.MeshBasicMaterial({ color: C('#fff3c8').multiplyScalar(3) }));
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: TEX.glow, color: C(p.pal[0]).lerp(C('#fff1c0'), 0.5), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0.9 }));
  halo.scale.setScalar(1.6); orb.add(core, halo); scene.add(orb);
  p.orb = orb; p.orbHome = orb.position.clone(); p.halo = halo;
}

// ---------------------------------------------------------------- particles
class Pool {
  constructor(n, tex, blending, fade = 0.02) {
    this.n = n; this.i = 0;
    const g = new THREE.BufferGeometry();
    this.p = new Float32Array(n * 3); this.c = new Float32Array(n * 3); this.a = new Float32Array(n); this.s = new Float32Array(n);
    this.v = new Float32Array(n * 3); this.life = new Float32Array(n); this.max = new Float32Array(n); this.kind = new Uint8Array(n); this.s0 = new Float32Array(n);
    for (let i = 0; i < n; i++) this.p[i * 3 + 1] = -999;
    g.setAttribute('position', new THREE.BufferAttribute(this.p, 3)); g.setAttribute('aCol', new THREE.BufferAttribute(this.c, 3));
    g.setAttribute('aAlpha', new THREE.BufferAttribute(this.a, 1)); g.setAttribute('aSize', new THREE.BufferAttribute(this.s, 1));
    this.g = g;
    this.mat = new THREE.ShaderMaterial({
      uniforms: { uTex: { value: tex }, uScale: { value: 400 }, uFade: { value: fade } }, transparent: true, depthWrite: false, blending,
      vertexShader: `attribute vec3 aCol; attribute float aAlpha; attribute float aSize; uniform float uScale; uniform float uFade; varying vec3 vC; varying float vA;
        void main(){ vec4 mv = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * mv; float d = -mv.z; gl_PointSize = aSize * uScale / max(d, 0.1); vC = aCol; vA = aAlpha * exp(-d * uFade); }`,
      fragmentShader: `uniform sampler2D uTex; varying vec3 vC; varying float vA; void main(){ vec4 t = texture2D(uTex, gl_PointCoord); gl_FragColor = vec4(vC * t.rgb, t.a * vA); if (gl_FragColor.a < 0.003) discard; }`
    });
    this.pts = new THREE.Points(g, this.mat); this.pts.frustumCulled = false; scene.add(this.pts);
  }
  emit(x, y, z, vx, vy, vz, col, size, life, kind = 0) {
    const i = this.i; this.i = (this.i + 1) % this.n;
    this.p[i * 3] = x; this.p[i * 3 + 1] = y; this.p[i * 3 + 2] = z; this.v[i * 3] = vx; this.v[i * 3 + 1] = vy; this.v[i * 3 + 2] = vz;
    this.c[i * 3] = col.r; this.c[i * 3 + 1] = col.g; this.c[i * 3 + 2] = col.b; this.s0[i] = size; this.life[i] = life; this.max[i] = life; this.kind[i] = kind;
  }
  update(dt, t) {
    for (let i = 0; i < this.n; i++) {
      if (this.life[i] <= 0) { if (this.a[i] !== 0) { this.a[i] = 0; this.p[i * 3 + 1] = -999; } continue; }
      this.life[i] -= dt; const k = this.life[i] / this.max[i], age = 1 - k, kd = this.kind[i];
      let ax = 0, ay = 0, az = 0, drag = 0.6;
      if (kd === 1) { ay = 1.2; ax = Math.sin(t * 3 + i) * 0.4; drag = 0.2; } // bubble
      else if (kd === 2) { ay = 0.25; drag = 1.4; } // heart
      else if (kd === 3) { ay = -0.6; drag = 1.6; } // sand puff
      else if (kd === 4) { ay = -0.25; drag = 0.8; } // falling seed
      this.v[i * 3] += (ax - this.v[i * 3] * drag) * dt; this.v[i * 3 + 1] += (ay - this.v[i * 3 + 1] * drag) * dt; this.v[i * 3 + 2] += (az - this.v[i * 3 + 2] * drag) * dt;
      this.p[i * 3] += this.v[i * 3] * dt; this.p[i * 3 + 1] += this.v[i * 3 + 1] * dt; this.p[i * 3 + 2] += this.v[i * 3 + 2] * dt;
      if (kd === 2) { this.s[i] = this.s0[i] * easeOutBack(Math.min(1, age * 4)); this.a[i] = Math.min(1, k * 3); }
      else if (kd === 3) { this.s[i] = this.s0[i] * (1 + age * 2.5); this.a[i] = 0.55 * k; }
      else if (kd === 1) { this.s[i] = this.s0[i] * (1 + age * 0.5); this.a[i] = Math.min(1, age * 6) * Math.min(1, k * 4) * 0.9; }
      else { this.s[i] = this.s0[i]; this.a[i] = Math.min(1, age * 5) * k; }
    }
    for (const k of ['position', 'aCol', 'aAlpha', 'aSize']) this.g.attributes[k].needsUpdate = true;
  }
}
let glow, puffs, hearts, bubbles;

// marine snow and night plankton that drift around the camera
function buildSnow() {
  const n = PHONE ? 500 : 900, p = new Float32Array(n * 3), s = new Float32Array(n), R = rng(5);
  for (let i = 0; i < n; i++) { p[i * 3] = R() * 40 - 20; p[i * 3 + 1] = R() * 20 - 6; p[i * 3 + 2] = R() * 40 - 20; s[i] = 0.3 + R(); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('aRnd', new THREE.BufferAttribute(s, 1));
  const m = new THREE.ShaderMaterial({
    uniforms: { uTex: { value: TEX.glow }, uTime: U.time, uNight: U.night, uCam: { value: new V3() }, uScale: { value: 400 } },
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: `attribute float aRnd; uniform float uTime; uniform float uNight; uniform vec3 uCam; uniform float uScale; varying float vA; varying float vR;
      void main(){
        vec3 p = position + vec3(sin(uTime * 0.2 + aRnd * 9.0) * 0.6, -uTime * 0.05 * aRnd, cos(uTime * 0.17 + aRnd * 7.0) * 0.6);
        vec3 box = vec3(40.0, 20.0, 40.0);
        p = mod(p - uCam + box * 0.5, box) - box * 0.5 + uCam;
        vec4 mv = modelViewMatrix * vec4(p, 1.0); gl_Position = projectionMatrix * mv;
        float d = -mv.z; gl_PointSize = (0.05 + 0.04 * aRnd) * uScale / max(d, 0.1);
        float tw = 0.5 + 0.5 * sin(uTime * (1.0 + aRnd * 2.0) + aRnd * 30.0);
        vA = (0.22 + uNight * 0.6 * tw) * smoothstep(18.0, 6.0, d) * smoothstep(0.3, 1.5, d); vR = aRnd;
      }`,
    fragmentShader: `uniform sampler2D uTex; uniform float uNight; varying float vA; varying float vR;
      void main(){ vec4 t = texture2D(uTex, gl_PointCoord); vec3 day = vec3(0.85, 0.95, 1.0); vec3 nite = mix(vec3(0.3, 1.0, 0.9), vec3(0.45, 0.7, 1.0), vR); gl_FragColor = vec4(mix(day, nite, uNight) * t.rgb, t.a * vA); }`
  });
  const pts = new THREE.Points(g, m); pts.frustumCulled = false; scene.add(pts);
  return m;
}

// light ropes from the surface
function buildRays() {
  const R = rng(9), pos = [], uv = [], seed = [], idx = [];
  const n = PHONE ? 12 : 18;
  for (let i = 0; i < n; i++) {
    const a = R() * TAU, r = Math.sqrt(R()) * 28, x = Math.cos(a) * r, z = Math.sin(a) * r, w = 1.2 + R() * 2.2, h = 26, sd = R();
    const tilt = new V3(SUN_DIR.x, 0, SUN_DIR.z).multiplyScalar(h * 0.55);
    for (let k = 0; k < 2; k++) {
      const ang = k * PI / 2 + R(), dx = Math.cos(ang) * w, dz = Math.sin(ang) * w, b = pos.length / 3, y0 = groundH(x, z) - 1;
      pos.push(x - dx, y0, z - dz, x + dx, y0, z - dz * -1, x + dx + tilt.x, y0 + h, z + dz + tilt.z, x - dx + tilt.x, y0 + h, z - dz + tilt.z);
      uv.push(0, 0, 1, 0, 1, 1, 0, 1); seed.push(sd, sd, sd, sd); idx.push(b, b + 1, b + 2, b, b + 2, b + 3);
    }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('aSeed', new THREE.Float32BufferAttribute(seed, 1)); g.setIndex(idx);
  const m = new THREE.ShaderMaterial({
    uniforms: { uTime: U.time, uI: { value: 0.5 }, uCol: { value: C('#dff8ff') } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    vertexShader: `attribute float aSeed; varying vec2 vUv; varying float vS; varying float vD; void main(){ vUv = uv; vS = aSeed; vec4 mv = modelViewMatrix * vec4(position, 1.0); vD = -mv.z; gl_Position = projectionMatrix * mv; }`,
    fragmentShader: `uniform float uTime; uniform float uI; uniform vec3 uCol; varying vec2 vUv; varying float vS; varying float vD;
      void main(){
        float edge = smoothstep(0.0, 0.5, vUv.x) * smoothstep(1.0, 0.5, vUv.x);
        float fall = smoothstep(0.0, 0.75, vUv.y) * (1.0 - smoothstep(0.92, 1.0, vUv.y));
        float sh = 0.55 + 0.45 * sin(uTime * 0.6 + vS * 6.0) * sin(uTime * 0.37 + vUv.y * 3.0 + vS * 4.0);
        float near = smoothstep(1.0, 6.0, vD) * exp(-vD * 0.018);
        gl_FragColor = vec4(uCol * edge * edge * fall * sh * uI * near * 0.22, 1.0);
      }`
  });
  const mesh = new THREE.Mesh(g, m); mesh.frustumCulled = false; mesh.renderOrder = 5; scene.add(mesh);
  return m;
}

// ---------------------------------------------------------------- shared character materials
const M = {};
function makeMaterials() {
  M.brass = std('#d6a246', { phys: true, m: 0.92, r: 0.26, cc: 0.6, ck: 0.35 });
  M.brassDark = std('#a8752d', { phys: true, m: 0.9, r: 0.38, ck: 0.3 });
  M.copper = std('#c8784a', { phys: true, m: 0.85, r: 0.35, ck: 0.3 });
  M.suit = std('#d6a964', { phys: true, r: 0.85, cc: 0.05, sheen: 0.6, ck: 0.5 });
  M.leather = std('#7a4e33', { phys: true, r: 0.6, cc: 0.2 });
  M.boot = std('#4d5862', { phys: true, m: 0.3, r: 0.5, cc: 0.4 });
  M.skin = std('#f6c9a6', { phys: true, r: 0.55, cc: 0.15, sheen: 0.3 });
  M.blush = std('#ff8f9a', { r: 0.7, caus: false });
  M.hair = std('#6b3f2a', { phys: true, r: 0.6, cc: 0.3 });
  M.glassDark = std('#123a48', { phys: true, m: 0.2, r: 0.08, cc: 1 });
  M.glass = new THREE.MeshPhysicalMaterial({ color: '#d8f4ff', roughness: 0.04, metalness: 0, transparent: true, opacity: 0.18, clearcoat: 1, depthWrite: false });
  M.eye = new THREE.MeshPhysicalMaterial({ color: '#141418', roughness: 0.12, clearcoat: 1 });
  M.glint = new THREE.MeshBasicMaterial({ color: '#ffffff' });
  M.mouth = new THREE.MeshStandardMaterial({ color: '#6b2633', roughness: 0.7 });
}
function eye(r, parent, x, y, z) { const g = new THREE.Group(); g.position.set(x, y, z); mk(new THREE.SphereGeometry(r, 16, 12), M.eye, 0, 0, 0, g, false); mk(new THREE.SphereGeometry(r * 0.3, 8, 6), M.glint, r * 0.32, r * 0.4, r * 0.75, g, false); parent.add(g); return g; }

// ---------------------------------------------------------------- the diver
function buildDiver() {
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body);
  const hips = new THREE.Group(); hips.position.y = 0.52; body.add(hips);
  const torso = mk(new THREE.CapsuleGeometry(0.32, 0.22, 8, 18), M.suit, 0, 0.3, 0, hips); torso.scale.set(1.05, 1, 0.92);
  const belt = mk(new THREE.TorusGeometry(0.325, 0.045, 8, 28), M.leather, 0, 0.12, 0, hips); belt.rotation.x = PI / 2;
  mk(new THREE.CylinderGeometry(0.07, 0.07, 0.04, 14), M.brass, 0, 0.12, 0.33, hips).rotation.x = PI / 2;
  // corselet (shoulder plate) with rivets
  const cors = mk(new THREE.SphereGeometry(0.47, 30, 16, 0, TAU, 0, PI * 0.5), M.brass, 0, 0.56, 0, hips); cors.scale.set(1, 0.5, 0.94);
  const rivets = []; for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; rivets.push(sph(0.022, Math.cos(a) * 0.44, 0.6, Math.sin(a) * 0.41, 1, 1, 1, 6, 4)); }
  mk(merge(rivets), M.brassDark, 0, 0, 0, hips, false);
  for (const [x, z] of [[0.3, 0.28], [-0.3, 0.28], [0.3, -0.28], [-0.3, -0.28]]) { const wn = mk(new THREE.BoxGeometry(0.1, 0.035, 0.035), M.brassDark, x, 0.66, z, hips, false); wn.rotation.y = Math.atan2(x, z) + PI / 2; }
  // helmet
  const head = new THREE.Group(); head.position.y = 0.98; hips.add(head);
  mk(new THREE.SphereGeometry(0.5, 44, 30), M.brass, 0, 0, 0, head);
  mk(new THREE.TorusGeometry(0.36, 0.05, 10, 36), M.brassDark, 0, -0.33, 0, head, false).rotation.x = PI / 2;
  // face behind the front porthole
  const face = new THREE.Group(); face.position.set(0, 0.0, 0.43); head.add(face);
  mk(new THREE.SphereGeometry(0.255, 26, 18), M.skin, 0, 0, 0, face, false).scale.set(1, 1, 0.42);
  eye(0.042, face, -0.085, 0.02, 0.1); eye(0.042, face, 0.085, 0.02, 0.1);
  for (const sx of [-1, 1]) mk(new THREE.SphereGeometry(0.04, 12, 8), M.blush, sx * 0.14, -0.06, 0.085, face, false).scale.set(1.3, 0.7, 0.4);
  const smile = mk(new THREE.TorusGeometry(0.035, 0.009, 6, 14, PI), M.mouth, 0, -0.07, 0.105, face, false); smile.rotation.z = PI;
  const curls = []; for (let i = 0; i < 5; i++) curls.push(sph(0.06, -0.12 + i * 0.06, 0.2 - Math.abs(i - 2) * 0.015, 0.03, 1, 0.8, 0.8, 10, 8));
  mk(merge(curls), M.hair, 0, 0, 0, face, false);
  const collar = mk(new THREE.CylinderGeometry(0.29, 0.31, 0.1, 40, 1, true), M.brass, 0, 0, 0.45, head, false); collar.rotation.x = PI / 2;
  const rim = mk(new THREE.TorusGeometry(0.27, 0.05, 12, 40), M.brass, 0, 0, 0.49, head); rim.scale.z = 0.8;
  for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; mk(new THREE.SphereGeometry(0.02, 6, 4), M.brassDark, Math.cos(a) * 0.27, Math.sin(a) * 0.27, 0.535, head, false); }
  const glassG = new THREE.SphereGeometry(0.6, 28, 12, 0, TAU, 0, 0.47); glassG.rotateX(PI / 2);
  const glass = new THREE.Mesh(glassG, M.glass); glass.renderOrder = 3; head.add(glass);
  // side ports with little grilles
  for (const sx of [-1, 1]) {
    const sp = new THREE.Group(); sp.position.set(sx * 0.47, 0.02, 0); sp.rotation.y = sx * PI / 2; head.add(sp);
    mk(new THREE.CircleGeometry(0.15, 22), M.glassDark, 0, 0, 0.045, sp, false);
    mk(new THREE.TorusGeometry(0.155, 0.035, 8, 26), M.brass, 0, 0, 0.05, sp, false);
    for (const gx of [-0.06, 0, 0.06]) mk(new THREE.CylinderGeometry(0.012, 0.012, 0.3, 6), M.brassDark, gx, 0, 0.08, sp, false);
  }
  // top port and back valve
  const tp = new THREE.Group(); tp.position.set(0, 0.44, 0.17); tp.rotation.x = -1.2; head.add(tp);
  mk(new THREE.CircleGeometry(0.09, 16), M.glassDark, 0, 0, 0.035, tp, false); mk(new THREE.TorusGeometry(0.095, 0.025, 6, 18), M.brass, 0, 0, 0.04, tp, false);
  const valve = mk(new THREE.CylinderGeometry(0.06, 0.07, 0.14, 12), M.brassDark, 0, 0.12, -0.5, head, false); valve.rotation.x = PI / 2;
  mk(new THREE.TorusGeometry(0.06, 0.015, 6, 14), M.copper, 0, 0.12, -0.6, head, false);
  // air hose to a little copper tank
  const tank = mk(new THREE.CapsuleGeometry(0.12, 0.3, 6, 14), M.copper, 0, 0.36, -0.36, hips);
  mk(new THREE.TorusGeometry(0.12, 0.018, 6, 18), M.brassDark, 0, 0.47, -0.36, hips, false).rotation.x = PI / 2;
  const hose = tubeVar([new V3(0, 1.08, -0.58), new V3(0, 1.0, -0.72), new V3(0.05, 0.82, -0.7), new V3(0.02, 0.68, -0.5)], () => 0.035, 8);
  mk(hose, M.leather, 0, 0, 0, hips, false);
  // arms and legs
  const arms = [], legs = [];
  for (const sx of [-1, 1]) {
    const sh = new THREE.Group(); sh.position.set(sx * 0.4, 0.46, 0); hips.add(sh);
    const ua = mk(new THREE.CapsuleGeometry(0.12, 0.22, 6, 12), M.suit, 0, -0.2, 0, sh); ua.rotation.z = sx * 0.12;
    mk(new THREE.TorusGeometry(0.1, 0.03, 8, 18), M.brass, sx * 0.04, -0.37, 0, sh, false).rotation.x = PI / 2;
    const glove = mk(new THREE.SphereGeometry(0.115, 16, 12), M.leather, sx * 0.04, -0.47, 0.02, sh); glove.scale.set(0.9, 1, 1);
    mk(new THREE.SphereGeometry(0.05, 10, 8), M.leather, sx * -0.04, -0.44, 0.09, sh, false);
    arms.push(sh);
    const hp = new THREE.Group(); hp.position.set(sx * 0.16, 0.02, 0); hips.add(hp);
    mk(new THREE.CapsuleGeometry(0.135, 0.18, 6, 12), M.suit, 0, -0.2, 0, hp);
    const boot = mk(new THREE.SphereGeometry(0.17, 18, 12), M.boot, 0, -0.42, 0.05, hp); boot.scale.set(0.95, 0.62, 1.32);
    mk(new THREE.SphereGeometry(0.1, 14, 10, 0, TAU, 0, PI / 2), M.brass, 0, -0.46, 0.2, hp, false).rotation.x = PI / 2.4;
    legs.push(hp);
  }
  // helmet lamp for night
  const lamp = new THREE.SpotLight('#ffd9a0', 0, 14, 0.62, 0.75, 1.4); lamp.position.set(0, 0.15, 0.4); head.add(lamp);
  const lt = new THREE.Object3D(); lt.position.set(0, -1.6, 4); head.add(lt); lamp.target = lt;
  const lampGlow = new THREE.Sprite(new THREE.SpriteMaterial({ map: TEX.glow, color: '#ffe2b0', blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, opacity: 0 }));
  lampGlow.scale.setScalar(0.9); lampGlow.position.set(0, 0, 0.62); head.add(lampGlow);
  root.scale.setScalar(0.78);
  return { root, body, hips, head, arms, legs, lamp, lampGlow, valveLocal: new V3(0, 1.62, -0.48) };
}

// ---------------------------------------------------------------- creatures (all face +z)
function buildCrab() {
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body);
  const sh = []; for (let i = 0; i < 10; i++) { const t = i / 9, a = t * TAU * 1.25, rr = 0.2 * (1 - t * 0.7), rad = 0.12 * (1 - t * 0.5); sh.push(sph(rr, Math.cos(a) * rad, 0.24 + t * 0.3, -0.1 + Math.sin(a) * rad, 1, 1, 1, 16, 12)); }
  const sg = merge(sh), s1 = C('#f6d7b0'), s2 = C('#d9886a'), s3 = C('#fff1df');
  vcolor(sg, (c, x, y) => { const b = Math.sin(y * 40) * 0.5 + 0.5; c.copy(s1).lerp(s2, b * 0.75).lerp(s3, smooth(0.45, 0.6, y) * 0.5); });
  mk(sg, std('#ffffff', { vc: true, phys: true, r: 0.35, cc: 0.7 }), 0, 0, 0, body);
  const red = std('#ea5a3f', { phys: true, r: 0.45, cc: 0.4 });
  mk(new THREE.SphereGeometry(0.13, 16, 12), red, 0, 0.15, 0.12, body).scale.set(1.2, 0.8, 1);
  const stalks = []; for (const sx of [-1, 1]) { const st = new THREE.Group(); st.position.set(sx * 0.05, 0.19, 0.2); body.add(st); mk(new THREE.CylinderGeometry(0.013, 0.017, 0.15, 6), red, 0, 0.075, 0, st, false); eye(0.04, st, 0, 0.16, 0.01); stalks.push(st); }
  const claws = []; for (const sx of [-1, 1]) { const cg = new THREE.Group(); cg.position.set(sx * 0.12, 0.12, 0.22); body.add(cg); const big = sx > 0 ? 1.4 : 1; mk(new THREE.SphereGeometry(0.06 * big, 14, 10), red, 0, 0, 0.04, cg).scale.set(1, 0.8, 1.4); mk(new THREE.SphereGeometry(0.035 * big, 10, 8), red, 0, 0.03, 0.1 * big, cg, false).scale.set(0.8, 0.6, 1.5); claws.push(cg); }
  const legs = []; for (const sx of [-1, 1]) for (let k = 0; k < 3; k++) { const lg = new THREE.Group(); lg.position.set(sx * 0.12, 0.1, 0.13 - k * 0.07); body.add(lg); const l = mk(new THREE.CapsuleGeometry(0.018, 0.13, 4, 6), red, sx * 0.07, -0.05, 0, lg, false); l.rotation.z = sx * 1.0; legs.push({ g: lg, ph: k * 2 + (sx > 0 ? 1 : 0) }); }
  root.scale.setScalar(1.35);
  return { root, headY: 0.85, anim(t, s) { const w = s.moving; legs.forEach(l => l.g.rotation.x = Math.sin(t * 16 + l.ph) * 0.4 * w); stalks.forEach((st, i) => { st.rotation.z = Math.sin(t * 2 + i) * 0.15; st.rotation.x = Math.sin(t * 1.3 + i * 2) * 0.12 - s.happy * 0.3; }); claws.forEach((c, i) => c.rotation.x = -s.happy * 1.1 * (0.6 + 0.4 * Math.sin(t * 12 + i * 2))); body.position.y = Math.abs(Math.sin(t * 16)) * 0.012 * w + s.happy * Math.abs(Math.sin(t * 9)) * 0.05; } };
}
function buildSeahorse() {
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body);
  const curve = new THREE.CatmullRomCurve3([new V3(0, 0.8, -0.02), new V3(0, 0.7, 0.04), new V3(0, 0.55, 0.11), new V3(0, 0.38, 0.1), new V3(0, 0.24, 0.02), new V3(0, 0.13, -0.06), new V3(0, 0.08, -0.14), new V3(0, 0.13, -0.2), new V3(0, 0.18, -0.15), new V3(0, 0.15, -0.1)]);
  const pts = curve.getPoints(48);
  const rf = t => t < 0.08 ? 0.07 + t * 0.3 : t < 0.35 ? lerp(0.08, 0.1, Math.sin((t - 0.08) / 0.27 * PI)) + 0.02 : lerp(0.08, 0.012, Math.pow((t - 0.35) / 0.65, 0.8));
  const g = tubeVar(pts, rf, 14), y1 = C('#ffcf5a'), y2 = C('#ff9f3d'), y3 = C('#fff0b0');
  vcolor(g, (c, x, y, z, nx, ny, nz) => { const band = Math.sin(y * 62) * 0.5 + 0.5; c.copy(y1).lerp(y2, band * 0.55); if (nz > 0.5) c.lerp(y3, 0.35); });
  const bm = std('#ffffff', { vc: true, phys: true, r: 0.45, cc: 0.4 }); mk(g, bm, 0, 0, 0, body);
  mk(new THREE.SphereGeometry(0.085, 16, 12), bm, 0, 0.78, 0.02, body).scale.set(0.9, 1, 1.1);
  const snout = tubeVar([new V3(0, 0.77, 0.07), new V3(0, 0.74, 0.15), new V3(0, 0.72, 0.21)], t => 0.032 - t * 0.008, 10);
  mk(snout, std('#ffb84a', { phys: true, r: 0.5 }), 0, 0, 0, body);
  mk(new THREE.ConeGeometry(0.035, 0.08, 8), std('#ff9f3d', { phys: true }), 0, 0.88, -0.02, body, false);
  eye(0.03, body, -0.06, 0.8, 0.06); eye(0.03, body, 0.06, 0.8, 0.06);
  const finM = std('#fff3c2', { tr: true, op: 0.75, ds: true, r: 0.4 });
  const fin = new THREE.Group(); fin.position.set(0, 0.42, -0.0); body.add(fin);
  const fg = new THREE.CircleGeometry(0.1, 14, 0, PI); fg.rotateY(PI / 2); mk(fg, finM, 0, 0, -0.02, fin, false).rotation.x = 0.9;
  root.scale.setScalar(1.25);
  return { root, headY: 1.3, anim(t, s) { fin.scale.z = 1 + Math.sin(t * 22) * 0.25; body.rotation.x = Math.sin(t * 1.2) * 0.06 - s.happy * 0.2 * Math.sin(t * 8); body.position.y = Math.sin(t * 1.6) * 0.04; } };
}
function buildPuffer() {
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body);
  const bg = new THREE.SphereGeometry(0.3, 30, 22), top = C('#f2c75c'), belly = C('#fff6e0'), spot = C('#a26f2e');
  vcolor(bg, (c, x, y, z, nx, ny) => { c.copy(belly).lerp(top, smooth(-0.25, 0.25, ny)); if (ny > 0 && Math.sin(x * 70) * Math.sin(z * 70 + y * 30) > 0.72) c.copy(spot); });
  mk(bg, std('#ffffff', { vc: true, phys: true, r: 0.4, cc: 0.5 }), 0, 0, 0, body).scale.set(1, 0.92, 1.05);
  eye(0.07, body, -0.15, 0.08, 0.21); eye(0.07, body, 0.15, 0.08, 0.21);
  const mouth = mk(new THREE.TorusGeometry(0.035, 0.014, 8, 16), M.mouth, 0, -0.04, 0.305, body, false);
  const finM = std('#ffe08a', { tr: true, op: 0.85, ds: true });
  const tail = mk(new THREE.SphereGeometry(0.12, 12, 8), finM, 0, 0.02, -0.33, body, false); tail.scale.set(0.15, 0.9, 0.6);
  const fins = []; for (const sx of [-1, 1]) { const f = mk(new THREE.SphereGeometry(0.07, 10, 8), finM, sx * 0.29, -0.02, 0.02, body, false); f.scale.set(0.15, 0.7, 1); fins.push(f); }
  const sp = []; for (let i = 0; i < 44; i++) { const y = 1 - (i + 0.5) / 44 * 2, r = Math.sqrt(1 - y * y), a = i * 2.39996, n = new V3(Math.cos(a) * r, y, Math.sin(a) * r); if (n.z > 0.75 && Math.abs(n.y) < 0.4) continue; const cg = new THREE.ConeGeometry(0.018, 0.07, 5); cg.translate(0, 0.3, 0); cg.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(UP, n)); sp.push(strip(cg)); }
  const spikes = mk(merge(sp), std('#e8b14b', { phys: true }), 0, 0, 0, body, false);
  root.scale.setScalar(1.2);
  return { root, headY: 0.85, anim(t, s) { const pf = s.puffed; body.scale.setScalar(1 + pf * 0.55 + Math.sin(t * 3) * 0.015); spikes.scale.setScalar(0.35 + pf * 0.75); fins.forEach((f, i) => f.rotation.y = Math.sin(t * 12 + i * PI) * 0.6); tail.rotation.y = Math.sin(t * 7) * 0.4; mouth.scale.setScalar(1 + pf * 0.5 + s.happy * 0.4); body.rotation.z = s.happy * Math.sin(t * 10) * 0.2; } };
}
function buildTurtle() {
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body);
  const sg = new THREE.SphereGeometry(0.55, 40, 24, 0, TAU, 0, PI * 0.55); sg.scale(1, 0.48, 1.25);
  const cells = []; const R = rng(4); for (let i = 0; i < 13; i++) cells.push(new V3((R() - 0.5) * 1.1, 0, (R() - 0.5) * 1.4));
  const sA = C('#5e8a52'), sB = C('#8fb46a'), sE = C('#3d5a37'), moss = C('#a7cf6a');
  vcolor(sg, (c, x, y, z) => { let d1 = 9, d2 = 9; for (const ce of cells) { const d = Math.hypot(x - ce.x, z - ce.z); if (d < d1) { d2 = d1; d1 = d; } else if (d < d2) d2 = d; } const e = smooth(0, 0.06, d2 - d1); c.copy(sE).lerp(sA.clone().lerp(sB, smooth(0.25, 0, d1)), e); if (y > 0.2 && fbm(x * 6, z * 6) > 0.62) c.lerp(moss, 0.6); });
  mk(sg, std('#ffffff', { vc: true, phys: true, r: 0.45, cc: 0.55 }), 0, 0, 0, body);
  mk(new THREE.SphereGeometry(0.52, 28, 12), std('#f0dc9a', { phys: true, r: 0.6 }), 0, -0.02, 0, body).scale.set(0.95, 0.2, 1.18);
  const skin = std('#7fae8c', { phys: true, r: 0.5, cc: 0.3 });
  const head = new THREE.Group(); head.position.set(0, 0.05, 0.72); body.add(head);
  mk(new THREE.CapsuleGeometry(0.11, 0.16, 6, 12), skin, 0, -0.02, -0.08, head).rotation.x = PI / 2;
  mk(new THREE.SphereGeometry(0.17, 18, 14), skin, 0, 0.04, 0.08, head).scale.set(1, 0.85, 1.1);
  eye(0.045, head, -0.1, 0.09, 0.15); eye(0.045, head, 0.1, 0.09, 0.15);
  const sm = mk(new THREE.TorusGeometry(0.05, 0.01, 6, 14, PI), M.mouth, 0, -0.02, 0.255, head, false); sm.rotation.z = PI;
  const fl = []; for (const [sx, z, big] of [[-1, 0.38, 1], [1, 0.38, 1], [-1, -0.42, 0], [1, -0.42, 0]]) { const p = new THREE.Group(); p.position.set(sx * 0.42, -0.02, z); body.add(p); const f = mk(new THREE.SphereGeometry(0.2, 16, 10), skin, sx * (big ? 0.32 : 0.14), 0, big ? -0.08 : -0.04, p); f.scale.set(big ? 1.7 : 0.8, 0.14, big ? 0.55 : 0.5); f.rotation.y = sx * (big ? -0.5 : 0.4); fl.push({ p, sx, big }); }
  root.scale.setScalar(1.1);
  return { root, headY: 0.9, anim(t, s) { const sp = 1.6 + s.moving * 0.8; fl.forEach(f => { const ph = Math.sin(t * sp + (f.big ? 0 : 1.4)); f.p.rotation.z = f.sx * ph * (f.big ? 0.45 : 0.25); f.p.rotation.y = f.sx * Math.cos(t * sp) * 0.2; }); head.rotation.x = Math.sin(t * 0.8) * 0.08 - s.happy * 0.25 * Math.sin(t * 6); body.rotation.z = Math.sin(t * sp) * 0.04 + s.happy * Math.sin(t * 3) * 0.35; } };
}
function buildOctopus() {
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body);
  const om = std('#ffffff', { vc: true, phys: true, r: 0.45, cc: 0.45 }); om.color.set('#e8708f');
  const mg = new THREE.SphereGeometry(0.3, 30, 22);
  vcolor(mg, (c, x, y, z) => { if (fbm(x * 22 + 5, y * 22 + z * 11) > 0.62) c.setRGB(1.3, 1.25, 1.3); });
  const mant = mk(mg, om, 0, 0.62, -0.06, body); mant.scale.set(1, 1.2, 1.05); mant.rotation.x = -0.35;
  mk(new THREE.SphereGeometry(0.24, 22, 16), om, 0, 0.36, 0.05, body).scale.set(1.1, 0.8, 1);
  eye(0.065, body, -0.12, 0.42, 0.2); eye(0.065, body, 0.12, 0.42, 0.2);
  const sm = mk(new THREE.TorusGeometry(0.035, 0.01, 6, 14, PI), M.mouth, 0, 0.31, 0.25, body, false); sm.rotation.z = PI;
  const arms = [];
  for (let i = 0; i < 8; i++) {
    const a = i / 8 * TAU + 0.2, base = new THREE.Group(); base.position.set(Math.sin(a) * 0.14, 0.25, Math.cos(a) * 0.14); base.rotation.y = a; body.add(base);
    let parent = base; const segs = [];
    for (let k = 0; k < 5; k++) { const j = new THREE.Group(); if (k) j.position.z = 0.12; parent.add(j); const r = 0.065 * (1 - k * 0.17); const cap = mk(new THREE.CapsuleGeometry(r, 0.08, 4, 8), om, 0, 0, 0.06, j, k < 2); cap.rotation.x = PI / 2; segs.push(j); parent = j; }
    arms.push({ base, segs, ph: i * 0.9 });
  }
  root.scale.setScalar(1.15);
  return { root, mat: om, headY: 1.1, anim(t, s) { arms.forEach((ar, i) => { ar.base.rotation.x = 0.55 + Math.sin(t * 1.3 + ar.ph) * 0.12; ar.segs.forEach((j, k) => { j.rotation.x = -0.18 - Math.sin(t * 2 + ar.ph + k * 0.7) * 0.16 * (1 + s.moving) - k * 0.06; }); }); if (s.happy > 0) { const w = arms[1]; w.base.rotation.x = -0.6 * s.happy; w.segs.forEach((j, k) => j.rotation.x = -0.3 + Math.sin(t * 12 + k) * 0.4 * s.happy); } mant.rotation.x = -0.35 + Math.sin(t * 1.5) * 0.05; mant.scale.y = 1.2 + Math.sin(t * 1.5) * 0.04; } };
}
function buildManta() {
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body);
  const shape = (u, w) => { const front = 0.7 * Math.pow(1 - Math.abs(u), 0.75) + 0.08, back = -0.5 * Math.pow(1 - Math.abs(u), 1.3) - 0.06; return lerp(back, front, w); };
  const surf = (top) => {
    const NU = 34, NW = 14, pos = [], idx = [];
    for (let i = 0; i <= NU; i++) for (let k = 0; k <= NW; k++) { const u = i / NU * 2 - 1, w = k / NW, x = u * 1.35, z = shape(u, w); const th = 0.17 * Math.pow(1 - u * u, 1.4) * Math.sin(PI * w); pos.push(x, top ? th : -th * 0.55, z); }
    for (let i = 0; i < NU; i++) for (let k = 0; k < NW; k++) { const a = i * (NW + 1) + k, b = a + NW + 1; if (top) idx.push(a, a + 1, b, b, a + 1, b + 1); else idx.push(a, b, a + 1, b, b + 1, a + 1); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
  };
  const mU = { uFlap: { value: 0 } };
  const flap = `float ax = abs(transformed.x); transformed.y += sin(uFlap - ax * 1.3) * 0.32 * pow(ax, 1.5);`;
  const mkM = (col, key) => { const m = new THREE.MeshPhysicalMaterial({ color: col, roughness: 0.45, clearcoat: 0.4, vertexColors: true }); causticify(m, { k: 0.45, key, uniforms: mU, vHead: 'uniform float uFlap;\n', vBegin: flap }); return m; };
  const tg = surf(true), d1 = C('#3c5a78'), d2 = C('#6e8fae');
  vcolor(tg, (c, x, y, z) => { c.copy(d1).lerp(d2, smooth(0.2, 0.9, Math.abs(x)) * 0.5); if (Math.abs(x) < 0.5 && z > 0.05) c.lerp(C('#e8f2ff'), smooth(0.25, 0.5, Math.abs(x) + (0.5 - z) * 0.3) * 0.5); });
  const bgm = surf(false); vcolor(bgm, c => c.set('#f2f6fb'));
  mk(tg, mkM('#ffffff', 'manta'), 0, 0, 0, body); mk(bgm, mkM('#ffffff', 'manta'), 0, 0, 0, body);
  for (const sx of [-1, 1]) { mk(new THREE.CapsuleGeometry(0.04, 0.16, 4, 8), std('#3c5a78', { phys: true }), sx * 0.2, 0, 0.82, body, false).rotation.x = PI / 2.4; eye(0.04, body, sx * 0.27, 0.04, 0.6); }
  mk(new THREE.ConeGeometry(0.03, 0.9, 6), std('#3c5a78', { phys: true }), 0, 0, -0.95, body, false).rotation.x = -PI / 2;
  const dots = []; for (let i = 0; i < 14; i++) { const u = (i % 7) / 6 * 1.6 - 0.8, z = i < 7 ? 0.12 : -0.08; dots.push(sph(0.025, u, 0.17 * Math.pow(1 - u * u, 1.4) * 0.95, z)); }
  const dotM = new THREE.MeshBasicMaterial({ color: C('#7fe9ff'), transparent: true, opacity: 0 });
  const dm = mk(merge(dots), dotM, 0, 0, 0, body, false);
  root.scale.setScalar(1.25);
  return { root, headY: 0.9, anim(t, s) { mU.uFlap.value = t * (1.4 + s.moving * 0.5); dm.position.y = Math.sin(mU.uFlap.value) * 0.0; dotM.opacity = s.night; dotM.color.setRGB(0.5 + s.night * 1.5, 1.4 + s.night, 1.8 + s.night); body.rotation.z = s.happy * Math.sin(t * 4) * 0.5; } };
}
function buildNudi() {
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body);
  const bg = new THREE.CapsuleGeometry(0.07, 0.24, 8, 16); bg.rotateX(PI / 2); bg.scale(1, 0.6, 1);
  const p1 = C('#8e5cff'), o1 = C('#ff9d2e'), w1 = C('#ffffff');
  vcolor(bg, (c, x, y, z, nx) => { c.copy(p1).lerp(o1, smooth(0.6, 0.95, Math.abs(nx))); if (y > 0.02 && Math.sin(x * 120) * Math.sin(z * 90) > 0.7) c.copy(w1); });
  const bm = std('#ffffff', { vc: true, phys: true, r: 0.35, cc: 0.6 }); mk(bg, bm, 0, 0.045, 0, body);
  const fr = []; for (let i = 0; i < 9; i++) for (const sx of [-1, 1]) fr.push(sph(0.03, sx * 0.07, 0.035 + Math.sin(i) * 0.005, -0.13 + i * 0.032, 1.2, 0.35, 1, 8, 6));
  mk(merge(fr), std('#ffb347', { phys: true, r: 0.4 }), 0, 0, 0, body, false);
  const orange = std('#ff8a1f', { phys: true, r: 0.4, em: '#ff8a1f', ei: 0 });
  for (const sx of [-1, 1]) { mk(new THREE.ConeGeometry(0.014, 0.08, 6), orange, sx * 0.03, 0.12, 0.13, body, false).rotation.x = 0.3; }
  const gill = new THREE.Group(); gill.position.set(0, 0.1, -0.1); body.add(gill);
  for (let i = 0; i < 7; i++) { const a = i / 7 * TAU, g = mk(new THREE.ConeGeometry(0.018, 0.08, 5), orange, Math.cos(a) * 0.03, 0.03, Math.sin(a) * 0.03, gill, false); g.rotation.set(Math.sin(a) * 0.6, 0, -Math.cos(a) * 0.6); }
  eye(0.016, body, -0.03, 0.08, 0.15); eye(0.016, body, 0.03, 0.08, 0.15);
  root.scale.setScalar(2.1);
  return { root, glowMat: orange, headY: 0.55, anim(t, s) { body.scale.z = 1 + Math.sin(t * 3) * 0.04 * (0.3 + s.moving); gill.rotation.y = t * 0.4; gill.scale.setScalar(1 + Math.sin(t * 2.5) * 0.08 + s.happy * 0.3); orange.emissiveIntensity = s.night * 1.4; body.rotation.z = s.happy * Math.sin(t * 9) * 0.25; } };
}
function buildJelly(scale = 1) {
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body);
  const bellM = new THREE.MeshPhysicalMaterial({ color: '#d7ecff', roughness: 0.15, transparent: true, opacity: 0.5, emissive: C('#7fd3ff'), emissiveIntensity: 0, side: THREE.DoubleSide, depthWrite: false, clearcoat: 1 });
  const bell = new THREE.Mesh(new THREE.SphereGeometry(0.42, 32, 16, 0, TAU, 0, PI * 0.5), bellM); bell.scale.y = 0.62; body.add(bell);
  const inner = new THREE.Mesh(new THREE.SphereGeometry(0.3, 24, 12, 0, TAU, 0, PI * 0.5), bellM); inner.scale.y = 0.5; body.add(inner);
  const ringM = new THREE.MeshBasicMaterial({ color: C('#ff9fd0'), transparent: true, opacity: 0.85 });
  for (let i = 0; i < 4; i++) { const a = i / 4 * TAU; const r = mk(new THREE.TorusGeometry(0.06, 0.018, 8, 18), ringM, Math.cos(a) * 0.1, 0.12, Math.sin(a) * 0.1, body, false); r.rotation.x = PI / 2; }
  const armM = new THREE.MeshPhysicalMaterial({ color: '#f3c9ff', transparent: true, opacity: 0.6, emissive: C('#c38cff'), emissiveIntensity: 0, roughness: 0.3, depthWrite: false });
  const armsG = []; for (let i = 0; i < 4; i++) { const a = i / 4 * TAU + 0.4, pts = []; for (let k = 0; k <= 12; k++) { const t = k / 12; pts.push(new V3(Math.cos(a) * 0.06 + Math.sin(t * 9 + i) * 0.04, -t * 0.75, Math.sin(a) * 0.06 + Math.cos(t * 8 + i) * 0.04)); } armsG.push(tubeVar(pts, t => 0.035 * (1 - t * 0.8), 6)); }
  const arms = new THREE.Mesh(merge(armsG), armM); body.add(arms);
  const NT = 28, NS = 6, lp = new Float32Array(NT * NS * 2 * 3);
  const lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.BufferAttribute(lp, 3));
  const lm = new THREE.LineBasicMaterial({ color: C('#bfe8ff'), transparent: true, opacity: 0.5, blending: THREE.AdditiveBlending, depthWrite: false });
  const lines = new THREE.LineSegments(lg, lm); lines.frustumCulled = false; body.add(lines);
  const glowS = new THREE.Sprite(new THREE.SpriteMaterial({ map: TEX.glow, color: '#7fd3ff', blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, opacity: 0 })); glowS.scale.setScalar(1.6); glowS.position.y = 0.05; body.add(glowS);
  root.scale.setScalar(scale);
  return { root, headY: 0.8, bellM, anim(t, s) {
    const pl = Math.sin(t * 2.2); bell.scale.set(1 - pl * 0.07, 0.62 + pl * 0.08, 1 - pl * 0.07); inner.scale.set(1 - pl * 0.07, 0.5 + pl * 0.06, 1 - pl * 0.07);
    let q = 0; for (let i = 0; i < NT; i++) { const a = i / NT * TAU, rx = Math.cos(a) * 0.4 * (1 - pl * 0.07), rz = Math.sin(a) * 0.4 * (1 - pl * 0.07); let px = rx, py = 0, pz = rz; for (let k = 1; k <= NS; k++) { const y = -k * 0.13, nx = rx * (1 - k * 0.04) + Math.sin(t * 1.5 + i + k * 0.6) * 0.05 * k * 0.4, nz = rz * (1 - k * 0.04) + Math.cos(t * 1.3 + i * 0.7 + k * 0.5) * 0.05 * k * 0.4; lp[q++] = px; lp[q++] = py; lp[q++] = pz; lp[q++] = nx; lp[q++] = y; lp[q++] = nz; px = nx; py = y; pz = nz; } }
    lg.attributes.position.needsUpdate = true;
    bellM.emissiveIntensity = 0.15 + s.night * 1.4 * (0.75 + 0.25 * pl); armM.emissiveIntensity = s.night * 1.2; glowS.material.opacity = s.night * 0.55 * s.vis; lm.opacity = (0.25 + s.night * 0.5) * s.vis;
    bellM.opacity = 0.5 * s.vis; armM.opacity = 0.6 * s.vis; ringM.opacity = 0.85 * s.vis; body.position.y = -pl * 0.05;
  } };
}
function buildWhale() {
  const root = new THREE.Group(), m = std('#2f4f6e', { r: 0.6, caus: false }), belly = std('#9fb7c9', { r: 0.6, caus: false });
  mk(new THREE.SphereGeometry(1, 28, 18), m, 0, 0, 0, root, false).scale.set(2.2, 1.9, 7);
  mk(new THREE.SphereGeometry(1, 24, 14), belly, 0, -0.8, 0.8, root, false).scale.set(1.8, 1.1, 5.4);
  for (const sx of [-1, 1]) { const f = mk(new THREE.SphereGeometry(1, 16, 10), m, sx * 2.6, -0.8, 2.2, root, false); f.scale.set(2.6, 0.2, 0.8); f.rotation.y = sx * 0.4; f.rotation.z = sx * -0.3; }
  const tail = new THREE.Group(); tail.position.z = -6; root.add(tail);
  mk(new THREE.CylinderGeometry(0.4, 1.4, 4, 16), m, 0, 0, -1.6, tail, false).rotation.x = -PI / 2;
  const fl = mk(new THREE.SphereGeometry(1, 16, 10), m, 0, 0, -3.8, tail, false); fl.scale.set(3.4, 0.18, 1.1);
  return { root, anim(t) { tail.rotation.x = Math.sin(t * 0.5) * 0.25; root.rotation.x = Math.sin(t * 0.5 + 1.2) * 0.04; } };
}

// ---------------------------------------------------------------- home: an old diving bell turned cottage
function buildHome() {
  const g = new THREE.Group(); g.position.set(HOME.x, groundH(HOME.x, HOME.z), HOME.z);
  g.rotation.y = Math.atan2(-HOME.x, -HOME.z);
  const prof = [[0.01, 4.3], [0.5, 4.26], [1.15, 4.05], [1.75, 3.55], [2.15, 2.8], [2.38, 1.9], [2.58, 1.0], [2.85, 0.35], [3.05, 0.06], [3.1, 0]].map(([x, y]) => new THREE.Vector2(x, y));
  const lg = new THREE.LatheGeometry(prof, 56); strip(lg);
  const cop = C('#c47a4d'), pat = C('#5fb3a1'), dk = C('#8a4f31');
  vcolor(lg, (c, x, y, z) => { const n = fbm(x * 0.9 + 3, z * 0.9 + y * 0.8); c.copy(cop).lerp(pat, smooth(0.5, 0.75, n) * 0.85).lerp(dk, smooth(0.7, 0, y) * 0.4); });
  const bellM = std('#ffffff', { vc: true, phys: true, m: 0.6, r: 0.42, cc: 0.3, ck: 0.5 });
  const bell = mk(lg, bellM, 0, 0, 0, g); bell.receiveShadow = true;
  mk(new THREE.TorusGeometry(3.02, 0.14, 10, 56), M.brassDark, 0, 0.12, 0, g).rotation.x = PI / 2;
  mk(new THREE.TorusGeometry(2.46, 0.08, 8, 56), M.brassDark, 0, 1.6, 0, g, false).rotation.x = PI / 2;
  const winM = new THREE.MeshStandardMaterial({ color: '#ffe7b0', emissive: '#ffbf6a', emissiveIntensity: 0.3, roughness: 0.3 });
  for (let i = 0; i < 6; i++) { const a = i / 6 * TAU + PI / 6; if (Math.abs(angDiff(a, 0)) < 0.5) continue; const wg = new THREE.Group(); const r = 2.34; wg.position.set(Math.sin(a) * r, 2.15, Math.cos(a) * r); wg.rotation.y = a; wg.rotation.x = -0.16; g.add(wg); mk(new THREE.CircleGeometry(0.34, 24), winM, 0, 0, 0.06, wg, false); mk(new THREE.TorusGeometry(0.36, 0.07, 8, 26), M.brass, 0, 0, 0.07, wg, false); }
  const door = new THREE.Group(); door.position.set(0, 0, 2.82); door.rotation.x = -0.18; g.add(door);
  mk(new THREE.CircleGeometry(0.75, 28, 0, PI), std('#6a4632', { r: 0.8 }), 0, 0.02, 0.05, door, false);
  mk(new THREE.PlaneGeometry(1.5, 1.0), std('#6a4632', { r: 0.8 }), 0, -0.48, 0.05, door, false);
  mk(new THREE.TorusGeometry(0.78, 0.08, 8, 30, PI), M.brass, 0, 0.02, 0.08, door, false);
  mk(new THREE.SphereGeometry(0.07, 10, 8), M.brass, 0.45, -0.25, 0.12, door, false);
  mk(new THREE.CircleGeometry(0.18, 18), winM, 0, 0.25, 0.08, door, false);
  const pipe = tubeVar([new V3(-0.7, 3.9, -0.4), new V3(-0.75, 4.6, -0.5), new V3(-0.6, 5.1, -0.55)], () => 0.13, 12);
  mk(pipe, M.copper, 0, 0, 0, g); mk(new THREE.CylinderGeometry(0.24, 0.18, 0.22, 14), M.copper, -0.6, 5.2, -0.55, g, false);
  const post = new THREE.Group(); post.position.set(1.7, 0, 3.6); g.add(post);
  mk(new THREE.CylinderGeometry(0.06, 0.08, 1.7, 8), M.brassDark, 0, 0.85, 0, post);
  const lantern = mk(new THREE.SphereGeometry(0.2, 16, 12), winM, 0, 1.85, 0, post, false); lantern.scale.y = 1.25;
  mk(new THREE.ConeGeometry(0.24, 0.2, 10), M.brassDark, 0, 2.15, 0, post, false);
  const lampLight = new THREE.PointLight('#ffc37a', 0, 10, 1.6); lampLight.position.set(1.7, 2.0, 3.9); g.add(lampLight);
  const mail = new THREE.Group(); mail.position.set(-1.9, 0, 3.5); g.add(mail);
  mk(new THREE.CylinderGeometry(0.05, 0.05, 1.0, 8), M.leather, 0, 0.5, 0, mail);
  const shellM = std('#f7c8b9', { phys: true, r: 0.4 }); const top = mk(new THREE.SphereGeometry(0.3, 18, 8, 0, TAU, 0, PI / 2), shellM, 0, 1.0, 0, mail); top.scale.set(1, 0.55, 0.8); top.rotation.x = -0.35;
  mk(new THREE.SphereGeometry(0.3, 18, 8, 0, TAU, 0, PI / 2), shellM, 0, 1.0, 0, mail, false).scale.set(1, -0.35, 0.8);
  const R = rng(2), st = []; for (let i = 0; i < 9; i++) { const t = i / 8, x = Math.sin(t * 1.2) * 0.6, z = 3.4 + t * 5; st.push(sph(0.28 + R() * 0.1, x + (R() - 0.5) * 0.4, -0.02, z, 1, 0.12, 0.8, 12, 6)); }
  mk(merge(st), std('#e9e2d2', { r: 0.7 }), 0, 0, 0, g, false).receiveShadow = true;
  scene.add(g);
  colliders.push({ x: HOME.x, z: HOME.z, r: 3.25 });
  const doorWorld = new V3(0, 0, 4.4).applyEuler(g.rotation).add(g.position);
  return { g, winM, lampLight, doorWorld, chimney: new V3(-0.6, 5.3, -0.55).applyEuler(g.rotation).add(g.position) };
}
function buildBottle() {
  const g = new THREE.Group();
  const prof = [[0, 0], [0.12, 0], [0.13, 0.04], [0.13, 0.3], [0.08, 0.38], [0.05, 0.44], [0.05, 0.52], [0, 0.52]].map(([x, y]) => new THREE.Vector2(x, y));
  const glassM = new THREE.MeshPhysicalMaterial({ color: '#9fe8d0', roughness: 0.05, transparent: true, opacity: 0.45, clearcoat: 1, emissive: '#3fd0b0', emissiveIntensity: 0.15, depthWrite: false });
  mk(new THREE.LatheGeometry(prof, 18), glassM, 0, 0, 0, g);
  mk(new THREE.CylinderGeometry(0.05, 0.045, 0.08, 10), std('#b5875a', { r: 0.9 }), 0, 0.55, 0, g, false);
  mk(new THREE.CylinderGeometry(0.06, 0.06, 0.22, 12), std('#fff6dc', { r: 0.9 }), 0, 0.17, 0, g, false);
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: TEX.glow, color: '#bfffe8', blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, opacity: 0.6 })); halo.scale.setScalar(1.4); halo.position.y = 0.25; g.add(halo);
  g.rotation.z = PI / 2.3; g.visible = false; scene.add(g);
  return { g, halo };
}

// ---------------------------------------------------------------- fish school
function buildFish() {
  const body = new THREE.SphereGeometry(0.09, 12, 8); body.scale(0.45, 0.75, 1.5);
  const tail = new THREE.SphereGeometry(0.07, 8, 6); tail.scale(0.15, 0.9, 0.6); tail.translate(0, 0, -0.15);
  const g = merge([body, tail]), top = C('#7fb8d8'), bel = C('#f2fbff'), str = C('#ffd34d');
  vcolor(g, (c, x, y, z) => { c.copy(bel).lerp(top, smooth(-0.02, 0.04, y)); if (Math.abs(y) < 0.014 && z > -0.1) c.copy(str); if (z < -0.12) c.copy(str); });
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.35, metalness: 0.25 });
  causticify(m, { k: 0.4, key: 'fish', vBegin: `
    #ifdef USE_INSTANCING
      float fph = instanceMatrix[3][0] * 1.7 + instanceMatrix[3][2] * 1.3;
    #else
      float fph = 0.0;
    #endif
    float back = clamp(-position.z / 0.15, 0.0, 1.0);
    transformed.x += sin(uTime * 14.0 + fph) * 0.05 * back;` });
  const N = 110, mesh = new THREE.InstancedMesh(g, m, N);
  mesh.castShadow = true; mesh.frustumCulled = false; scene.add(mesh);
  const R = rng(17), fish = [];
  for (let i = 0; i < N; i++) { fish.push({ p: new V3((R() - 0.5) * 20, 2 + R() * 3, (R() - 0.5) * 20), v: new V3(), off: R() * TAU, rad: 1.2 + R() * 2.4, hy: (R() - 0.5) * 1.6, sp: 0.8 + R() * 0.5 }); mesh.setColorAt(i, C('#ffffff')); }
  return { mesh, fish, active: 18 };
}

// ---------------------------------------------------------------- creature roster and lines
const LINES = {
  shelby: { name: 'Shelby', kind: 'Hermit crab', likes: 'A good doorstep', note: 'Lives by the front door. Has opinions about shells.', hint: 'Lives right by your front door.',
    first: "Oh! A visitor in a tin hat. I'm Shelby. Mind the doorstep, it's my shell.",
    day: ["I moved into a bigger shell last spring. Still getting used to the echo.", "The reef used to hum, you know. Like a kettle just before it sings.", "If you find a spiral shell with no one home, don't tell me. I'll only want it.", "Your helmet's very shiny. I can see three of me in it.", "Bit of a current today. I'm walking sideways on purpose, for once.", "Every patch you fix, the sand gets a bit warmer. I can feel it in my toes."],
    night: ["Can't sleep. The glowing bits are too pretty to miss.", "Shh. The jellies are out. They're shy about their lights."] },
  wisp: { name: 'Wisp', kind: 'Seahorse', likes: 'Holding on', note: 'Measures the kelp with their tail. Always loses count.', hint: 'Holds on tight in the kelp near home.',
    first: "Hello, hello. I'm Wisp. I hold on to the kelp so the sea doesn't carry me off somewhere I haven't met yet.",
    day: ["I can look two ways at once. It makes deciding very hard.", "The kelp grew a whole hand taller this week. I measured with my tail.", "I like your slow walk. Everything down here is in a hurry to be calm.", "When the sun comes through the water it draws on the sand. I try to read it.", "Hold still and you can hear the kelp creak. It's telling old stories."],
    night: ["The kelp sleeps standing up, like me.", "At night I count the glowing specks. I always lose count at forty."] },
  puff: { name: 'Puff', kind: 'Pufferfish', likes: 'Gentle hellos', note: 'Puffs up when startled. Comes over if you wait.', hint: 'Shy. Stand still and let them come to you.',
    first: "Oh! Sorry! I puff when I'm nervous. I'm Puff. That's not a coincidence.",
    day: ["I practised saying hello to a rock. It went well. The rock was nice about it.", "You walk very gently for someone in boots that big.", "My spikes are just for show. Mostly. Please don't test it.", "I'm ninety per cent water and ten per cent worry.", "If I go round, it's not you. It's a big feeling."],
    night: ["I don't puff at night. Too sleepy to be startled.", "The coral glows like it's keeping a secret. I love a secret."] },
  moss: { name: 'Mossback', kind: 'Green turtle', likes: 'The long way round', note: 'Has swum past this reef a hundred and twelve times.', hint: 'Glides over the turtle shelf, taking things slowly.',
    first: "Well now. A new face. They call me Mossback. I've swum past this reef a hundred and twelve times, and it's never looked this hopeful.",
    day: ["When I was a hatchling, the sand here was so bright I swam with my eyes shut.", "Take it slow. The current gets you there eventually, and you get to see the view.", "That's moss on my shell, not dirt. It's a garden. I'm a gardener, technically.", "Why don't turtles ever get lost? We always know where home is. It's on our back.", "Your little house in the bell is a fine spot. Good light. Good neighbours."],
    night: ["The moon looks wobbly from down here. I prefer it that way.", "Night swims are the best swims. Everything glows, including my opinion of you."] },
  inky: { name: 'Inky', kind: 'Octopus', likes: 'Rearranging things', note: 'Eight arms, three hearts, one very tidy rock.', hint: 'Very good at hiding. Look closely under the arch.',
    first: "Eight arms, three hearts, one name: Inky. I was hiding. You were very good at finding.",
    day: ["I rearranged the pebbles on my rock. Seventeen times. It's nearly right.", "I can taste with my arms. Your boots taste like old pennies. Lovely.", "I tried being a rock today. Very relaxing. A fish sat on me.", "Have you ever wanted to change colour to match your mood? I do it constantly.", "I've been building a little collection. Shells, a button, something shiny. Don't ask where the button's from."],
    night: ["Night is when I do my best thinking. All three hearts agree.", "Look, I'm glowing! No, wait, that's the coral behind me."] },
  sola: { name: 'Sola', kind: 'Manta ray', likes: 'Light ropes from the surface', note: 'Dances between the beams of sunlight.', hint: 'Flies high over the blue deep. Wait beneath.',
    first: "Hello, little diver. I'm Sola. I fly, but the sky down here is softer.",
    day: ["From up there your reef looks like a garden someone loves.", "I like to swoop over the sunny patch. It's warm on my back.", "Do you see the light ropes coming down from the surface? I dance between them.", "You're small, but you make the whole reef brighter. That's not nothing.", "One day I'll take you for a glide. Hold your helmet on."],
    night: ["My spots glow at night. Mum said it's so the stars have someone to talk to.", "The sea is darker now, but it's never empty."] },
  frill: { name: 'Frill', kind: 'Nudibranch (sea slug)', likes: 'A committed look', note: 'Tiny, fabulous and very easy to miss.', hint: 'Tiny and very fabulous. Look down in the pebble garden.',
    first: "Hiiii! I'm Frill! Do you like my frills? I grew them myself!",
    day: ["Today's outfit: orange. Tomorrow's outfit: also orange. It's a look.", "I'm small but I'm fabulous. Those aren't opposites.", "I've crawled all the way to that pebble and back. Big day.", "Your helmet is very retro. I respect a committed aesthetic.", "Everyone notices the turtle. Hardly anyone notices me. You did!"],
    night: ["My frills glow at night. A little. If you squint. Squint!", "Nighty night! I'm going to sleep on this exact spot. It's very comfy."] },
  lumen: { name: 'Lumen', kind: 'Moon jelly', likes: 'Blue-black water', note: 'Only comes out after dark. Follows warm lamps politely.', hint: 'Only comes out after dark, in the lantern hollow.',
    first: "...oh. You can see me? I'm Lumen. I only come out when the sea turns blue-black.",
    day: ["I don't have a brain. I have a feeling, and I follow it.", "Pulse, drift, pulse, drift. It's a very good way to get nowhere in particular.", "Your lamp is warm. I like warm things from a polite distance.", "The others glow too, now. I'm not lonely in the dark anymore.", "When the sun comes back I go deep and dream about it."],
    night: [] },
};
const ORDER = ['shelby', 'wisp', 'puff', 'moss', 'frill', 'inky', 'sola', 'lumen'];
const NOTES = [
  "Dear whoever's down there, the gulls stole my sandwich again. I hope your day is calmer.",
  "The sea was glassy this morning. I thought of you down there, walking about in that grand helmet.",
  "Found a starfish on the steps. Put it back. It looked relieved.",
  "Baked lemon biscuits. Can't send them down, sadly. They'd go soggy. Imagine them.",
  "There was a rainbow over the water today. Half of it was yours.",
  "I can see a soft glow from the reef at night now. Did you do that? Clever thing.",
  "Storm coming tomorrow, so I'm tying everything down. You'll barely feel it down there. Lucky.",
  "My cat sat on the lighthouse lamp switch. Twice. Sorry about the flickering.",
  "Today I counted fourteen boats and one very confident pelican.",
  "Planted geraniums in an old boot. Thought you'd approve.",
  "If you ever come up, the kettle's on. It's always on.",
  "The tide left a perfect shell on my doorstep. I'm sending it back down to you. Keep it safe.",
  "Heard whale song through the hull of the dinghy last night. Did you hear it too?",
  "Mended the old foghorn. It sounds like a cow with a cold. I love it.",
];

// ---------------------------------------------------------------- save state
const SAVE_KEY = 'weefling-v1';
const fresh = () => ({ v: 1, restored: {}, friends: {}, chat: {}, bottle: '', intro: false, muted: false, whale: 0 });
function loadSave() { try { const s = JSON.parse(localStorage.getItem(SAVE_KEY) || 'null'); if (s && s.v === 1) return Object.assign(fresh(), s); } catch (e) {} return fresh(); }
let mainState = loadSave();
let S = mainState;
function save() { if (S !== mainState) return; try { localStorage.setItem(SAVE_KEY, JSON.stringify(mainState)); } catch (e) {} }
const todayKey = () => { const d = new Date(); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); };

// ---------------------------------------------------------------- build the world
const terrain = buildTerrain();
buildRocks();
buildPlants();
PATCHES.forEach(buildPatch);
makeMaterials();
const diver = buildDiver(); scene.add(diver.root);
const home = buildHome();
const bottle = buildBottle();
const school = buildFish();
const whale = buildWhale(); scene.add(whale.root);
glow = new Pool(PHONE ? 300 : 500, TEX.glow, THREE.AdditiveBlending, 0.015);
puffs = new Pool(120, TEX.soft, THREE.NormalBlending, 0.02);
hearts = new Pool(60, TEX.heart, THREE.NormalBlending, 0.0);
bubbles = new Pool(160, TEX.bubble, THREE.NormalBlending, 0.01);
const snowM = buildSnow();
const raysM = buildRays();
const extraJellies = [];
for (let i = 0; i < 5; i++) { const j = buildJelly(0.45 + i * 0.07); scene.add(j.root); extraJellies.push({ m: j, ph: i * 1.7, r: 2.5 + i * 0.6 }); }

const BUILD = { shelby: buildCrab, wisp: buildSeahorse, puff: buildPuffer, moss: buildTurtle, inky: buildOctopus, sola: buildManta, frill: buildNudi, lumen: () => buildJelly(1.1) };
const HOMES = {
  shelby: { x: HOME.x - 1.5, z: HOME.z + 4.5, r: 2.2, start: true, ground: true, helloR: 2.4 },
  wisp: { x: 15, z: 15, r: 1.8, start: true, y: 1.6, helloR: 2.6 },
  puff: { patch: 'sunny', r: 3, y: 1.3, helloR: 2.4, shy: true },
  moss: { patch: 'shelf', r: 5, y: 2.6, helloR: 3.0 },
  frill: { patch: 'garden', r: 2.4, ground: true, helloR: 2.0 },
  inky: { patch: 'arch', r: 2.0, ground: true, helloR: 2.4 },
  sola: { patch: 'deep', r: 6, y: 6, helloR: 3.4, shy: true },
  lumen: { patch: 'lantern', r: 2.2, y: 2.6, helloR: 2.8, night: true },
};
const creatures = {};
for (const id of ORDER) {
  const h = HOMES[id]; const p = h.patch ? PATCHES.find(q => q.id === h.patch) : null;
  if (p) { h.x = p.x; h.z = p.z; }
  const model = BUILD[id](); model.root.traverse(o => { if (o.isMesh && !o.material.transparent) o.castShadow = true; });
  scene.add(model.root);
  const c = { id, h, model, pos: new V3(h.x, 0, h.z), vel: new V3(), yaw: Math.random() * TAU, target: new V3(h.x, 0, h.z), timer: 0, happy: 0, puffed: 0, vis: 0, present: false, arrive: null, still: 0, camo: 0, low: 0 };
  c.pos.y = groundH(c.pos.x, c.pos.z) + (h.y || 0);
  creatures[id] = c;
}

// ---------------------------------------------------------------- portraits for the journal
const PORTRAITS = {};
function makePortraits() {
  if (TEST) return;
  try {
    const cv = document.createElement('canvas'); cv.width = cv.height = 256;
    const r2 = new THREE.WebGLRenderer({ canvas: cv, antialias: true, preserveDrawingBuffer: true, alpha: true });
    r2.toneMapping = THREE.ACESFilmicToneMapping; r2.outputColorSpace = THREE.SRGBColorSpace;
    const ps = new THREE.Scene(); ps.environment = scene.environment;
    ps.add(new THREE.HemisphereLight('#bff2ff', '#e8d5b0', 1.6)); const dl = new THREE.DirectionalLight('#fff2d8', 2.6); dl.position.set(2, 4, 3); ps.add(dl);
    const pc = new THREE.PerspectiveCamera(30, 1, 0.05, 50);
    const FR = { shelby: [0.55, 1.0], wisp: [0.7, 1.6], puff: [0.5, 1.15], moss: [0.35, 2.4], inky: [0.6, 1.9], sola: [0.2, 3.4], frill: [0.35, 0.9], lumen: [0.15, 2.0] };
    for (const id of ORDER) {
      const m = BUILD[id](); m.anim && m.anim(1.2, { moving: 0, happy: 0, puffed: 0, night: 0.2, vis: 1 });
      ps.add(m.root);
      const [cy, d] = FR[id]; pc.position.set(d * 0.55, cy + d * 0.25, d); pc.lookAt(0, cy * 0.8, 0);
      r2.setClearColor(0x000000, 0); r2.render(ps, pc);
      PORTRAITS[id] = cv.toDataURL('image/png');
      ps.remove(m.root);
    }
    r2.dispose(); r2.forceContextLoss && r2.forceContextLoss();
  } catch (e) { console.warn('portraits', e); }
}

// ---------------------------------------------------------------- time of day
const KEYS = [
  { h: 0, top: '#1d4b78', mid: '#0a2a4a', deep: '#030c1d', sun: '#9fc3ff', si: 0.5, hs: '#2b5785', hg: '#1a2b3a', hi: 0.5, ca: 0.16, n: 1, ray: 0.18, fog: 0.025, ex: 1.15 },
  { h: 5, top: '#1d4b78', mid: '#0a2a4a', deep: '#030c1d', sun: '#9fc3ff', si: 0.5, hs: '#2b5785', hg: '#1a2b3a', hi: 0.5, ca: 0.16, n: 1, ray: 0.18, fog: 0.025, ex: 1.15 },
  { h: 6.6, top: '#d8b8cf', mid: '#3e7f9e', deep: '#10324f', sun: '#ffc9a0', si: 1.7, hs: '#a9c4dd', hg: '#c9a98a', hi: 0.85, ca: 0.6, n: 0.25, ray: 0.5, fog: 0.022, ex: 1.05 },
  { h: 9, top: '#86dbe8', mid: '#2ba2b6', deep: '#0e4a66', sun: '#fff4d6', si: 2.7, hs: '#9be3f0', hg: '#ddc9a0', hi: 1.15, ca: 1.0, n: 0, ray: 0.6, fog: 0.02, ex: 1.0 },
  { h: 16, top: '#86dbe8', mid: '#2ba2b6', deep: '#0e4a66', sun: '#fff4d6', si: 2.7, hs: '#9be3f0', hg: '#ddc9a0', hi: 1.15, ca: 1.0, n: 0, ray: 0.6, fog: 0.02, ex: 1.0 },
  { h: 18.4, top: '#ffb38a', mid: '#3f6f99', deep: '#13284a', sun: '#ffa66b', si: 1.6, hs: '#c79bc0', hg: '#b48a78', hi: 0.75, ca: 0.55, n: 0.4, ray: 0.55, fog: 0.022, ex: 1.05 },
  { h: 19.9, top: '#1d4b78', mid: '#0a2a4a', deep: '#030c1d', sun: '#9fc3ff', si: 0.5, hs: '#2b5785', hg: '#1a2b3a', hi: 0.5, ca: 0.16, n: 1, ray: 0.18, fog: 0.025, ex: 1.15 },
  { h: 24, top: '#1d4b78', mid: '#0a2a4a', deep: '#030c1d', sun: '#9fc3ff', si: 0.5, hs: '#2b5785', hg: '#1a2b3a', hi: 0.5, ca: 0.16, n: 1, ray: 0.18, fog: 0.025, ex: 1.15 },
].map(k => Object.assign(k, { top: C(k.top), mid: C(k.mid), deep: C(k.deep), sun: C(k.sun), hs: C(k.hs), hg: C(k.hg) }));
const PEEKS = [null, 18.6, 22, 7.2, 12];
let peekI = 0, peekHour = null;
const realHour = () => { const d = new Date(); return d.getHours() + d.getMinutes() / 60; };
let hourNow = 12, nightNow = 0;
const TK = { top: new THREE.Color(), mid: new THREE.Color(), deep: new THREE.Color(), sun: new THREE.Color(), hs: new THREE.Color(), hg: new THREE.Color() };
function applyTime(h) {
  let a = KEYS[0], b = KEYS[1];
  for (let i = 0; i < KEYS.length - 1; i++) if (h >= KEYS[i].h && h <= KEYS[i + 1].h) { a = KEYS[i]; b = KEYS[i + 1]; break; }
  const t = smooth(0, 1, (h - a.h) / Math.max(0.001, b.h - a.h));
  for (const k of Object.keys(TK)) TK[k].copy(a[k]).lerp(b[k], t);
  const n = lerp(a.n, b.n, t); nightNow = n; U.night.value = n;
  domeU.uTop.value.copy(TK.top); domeU.uMid.value.copy(TK.mid); domeU.uDeep.value.copy(TK.deep); domeU.uSun.value.copy(TK.sun);
  scene.fog.color.copy(TK.mid); scene.fog.density = lerp(a.fog, b.fog, t);
  sun.color.copy(TK.sun); sun.intensity = lerp(a.si, b.si, t);
  hemi.color.copy(TK.hs); hemi.groundColor.copy(TK.hg); hemi.intensity = lerp(a.hi, b.hi, t);
  U.caus.value = lerp(a.ca, b.ca, t); U.causCol.value.copy(TK.sun).lerp(WHITE, 0.4);
  raysM.uniforms.uI.value = lerp(a.ray, b.ray, t); raysM.uniforms.uCol.value.copy(TK.sun).lerp(WHITE, 0.5);
  renderer.toneMappingExposure = lerp(a.ex, b.ex, t);
  if (scene.environmentIntensity !== undefined) scene.environmentIntensity = 0.85 - n * 0.55;
  home.winM.emissiveIntensity = 0.3 + n * 2.2; home.lampLight.intensity = n * 9;
  diver.lamp.intensity = n * 18; diver.lampGlow.material.opacity = n * 0.8;
  if (bloom) { bloom.strength = 0.28 + n * 0.62; bloom.threshold = lerp(0.92, 0.55, n); }
}

// ---------------------------------------------------------------- audio
const AU = { ctx: null, master: null, on: false, pad: null, lastChord: -1, nextSpark: 0 };
function audioStart() {
  if (AU.ctx || TEST) { if (AU.ctx && AU.ctx.state === 'suspended') AU.ctx.resume(); return; }
  try {
    const ctx = new (window.AudioContext || window.webkitAudioContext)(); AU.ctx = ctx;
    const master = ctx.createGain(); master.gain.value = S.muted ? 0 : 0.5; master.connect(ctx.destination); AU.master = master;
    const verb = ctx.createConvolver(); const len = ctx.sampleRate * 3, ir = ctx.createBuffer(2, len, ctx.sampleRate);
    for (let ch = 0; ch < 2; ch++) { const d = ir.getChannelData(ch); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2.6); }
    verb.buffer = ir; const wet = ctx.createGain(); wet.gain.value = 0.5; verb.connect(wet); wet.connect(master); AU.verb = verb;
    const nb = ctx.createBuffer(1, ctx.sampleRate * 4, ctx.sampleRate), nd = nb.getChannelData(0); let last = 0;
    for (let i = 0; i < nd.length; i++) { last = (last + 0.02 * (Math.random() * 2 - 1)) / 1.02; nd[i] = last * 3.5; }
    const ns = ctx.createBufferSource(); ns.buffer = nb; ns.loop = true; const nf = ctx.createBiquadFilter(); nf.type = 'lowpass'; nf.frequency.value = 420;
    const ng = ctx.createGain(); ng.gain.value = 0.22; const lfo = ctx.createOscillator(); lfo.frequency.value = 0.08; const lg = ctx.createGain(); lg.gain.value = 0.08; lfo.connect(lg); lg.connect(ng.gain); lfo.start();
    ns.connect(nf); nf.connect(ng); ng.connect(master); ns.start();
    const pf = ctx.createBiquadFilter(); pf.type = 'lowpass'; pf.frequency.value = 1100; pf.Q.value = 0.4; const pg = ctx.createGain(); pg.gain.value = 0.5; pf.connect(pg); pg.connect(master); pg.connect(verb); AU.pad = pf;
    AU.on = true;
  } catch (e) { AU.ctx = null; }
}
const CHORDS = [[48, 55, 64, 71], [45, 52, 60, 67], [41, 48, 57, 64], [43, 50, 59, 66]];
const mtof = m => 440 * Math.pow(2, (m - 69) / 12);
function note(freq, when, dur, gain, type = 'sine', dest = null) {
  const ctx = AU.ctx; if (!ctx) return;
  const o = ctx.createOscillator(), g = ctx.createGain(); o.type = type; o.frequency.value = freq;
  g.gain.setValueAtTime(0, when); g.gain.linearRampToValueAtTime(gain, when + Math.min(0.02, dur * 0.2)); g.gain.exponentialRampToValueAtTime(0.0001, when + dur);
  o.connect(g); g.connect(dest || AU.master); if (AU.verb) g.connect(AU.verb); o.start(when); o.stop(when + dur + 0.05);
}
function padTick(t) {
  if (!AU.on) return;
  const ci = Math.floor(t / 9) % CHORDS.length;
  if (ci !== AU.lastChord) {
    AU.lastChord = ci; const ctx = AU.ctx, now = ctx.currentTime;
    const low = nightNow > 0.5 ? -12 : 0;
    for (const m of CHORDS[ci]) for (const det of [-4, 4]) {
      const o = ctx.createOscillator(), g = ctx.createGain(); o.type = det < 0 ? 'sine' : 'triangle'; o.frequency.value = mtof(m + low * (m < 50 ? 0 : 0)); o.detune.value = det;
      g.gain.setValueAtTime(0, now); g.gain.linearRampToValueAtTime(0.045, now + 3); g.gain.setValueAtTime(0.045, now + 7); g.gain.linearRampToValueAtTime(0, now + 11);
      o.connect(g); g.connect(AU.pad); o.start(now); o.stop(now + 11.2);
    }
    AU.pad.frequency.setTargetAtTime(nightNow > 0.5 ? 650 : 1200, now, 2);
  }
  if (t > AU.nextSpark) {
    const life = Object.keys(S.restored).length;
    AU.nextSpark = t + (8 - life) * 0.8 + Math.random() * 3;
    const scale = [72, 74, 76, 79, 81, 84, 86, 88];
    note(mtof(scale[Math.floor(Math.random() * scale.length)]), AU.ctx.currentTime, 2.2, 0.04 + life * 0.005);
  }
}
function sfx(kind, x = 0) {
  if (!AU.on) return; const now = AU.ctx.currentTime;
  if (kind === 'chime') [72, 76, 79, 83, 84, 88].forEach((m, i) => note(mtof(m), now + i * 0.12, 2.4, 0.09));
  if (kind === 'hello') { note(mtof(76 + x), now, 0.6, 0.1, 'triangle'); note(mtof(81 + x), now + 0.12, 0.8, 0.09, 'triangle'); }
  if (kind === 'friend') [79, 83, 86, 91].forEach((m, i) => note(mtof(m + x * 0), now + i * 0.09, 1.6, 0.08));
  if (kind === 'bubble') note(300 + Math.random() * 300, now, 0.12, 0.03, 'sine');
  if (kind === 'hop') note(180, now, 0.3, 0.05, 'sine');
  if (kind === 'puff') { note(220, now, 0.25, 0.07, 'square'); note(160, now + 0.05, 0.3, 0.05, 'sine'); }
  if (kind === 'home') [67, 71, 74, 79].forEach((m, i) => note(mtof(m), now + i * 0.25, 2.6, 0.07));
  if (kind === 'whale') { const o = AU.ctx.createOscillator(), g = AU.ctx.createGain(), f = AU.ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 500; o.type = 'sine'; o.frequency.setValueAtTime(110, now); o.frequency.linearRampToValueAtTime(190, now + 2.5); o.frequency.linearRampToValueAtTime(140, now + 4.5); g.gain.setValueAtTime(0, now); g.gain.linearRampToValueAtTime(0.06, now + 1); g.gain.linearRampToValueAtTime(0, now + 5); o.connect(f); f.connect(g); g.connect(AU.master); g.connect(AU.verb); o.start(now); o.stop(now + 5.2); }
}

// ---------------------------------------------------------------- UI helpers
let toastT = 0;
function toast(msg, dur = 3.2) { const el = $('toast'); el.textContent = msg; el.classList.add('on'); toastT = dur; }
const say = { el: $('say'), who: null, t: 0 };
function speak(c, text) { $('sayn').textContent = LINES[c.id].name; $('sayt').textContent = text; say.who = c; say.t = Math.max(4, text.length * 0.07); say.el.classList.add('on'); }
const ICON = {
  tend: '<path d="M12 20v-7"/><path d="M12 13c0-4 3-6 7-6 0 4-3 6-7 6zM12 15c0-3-2.5-5-6-5 0 3 2.5 5 6 5z"/>',
  hello: '<path d="M7 11V6.5a1.5 1.5 0 0 1 3 0V11M10 10V4.5a1.5 1.5 0 0 1 3 0V10M13 10V5.5a1.5 1.5 0 0 1 3 0v6M16 9.5a1.5 1.5 0 0 1 3 0V14a7 7 0 0 1-7 7h-.5A6.5 6.5 0 0 1 6 17l-2-3.5a1.5 1.5 0 0 1 2.6-1.5L7 13"/>',
  chat: '<path d="M4 6h16v10H9l-5 4z"/>',
  read: '<path d="M4 6h16v12H4z"/><path d="M4 7l8 6 8-6"/>',
};
const SUN_SVG = '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>';
const MOON_SVG = '<path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z"/>';
function fmtHour(h) { const hh = Math.floor(h) % 24, mm = Math.floor((h % 1) * 60); const ap = hh < 12 ? 'am' : 'pm'; return ((hh % 12) || 12) + ':' + String(mm).padStart(2, '0') + ' ' + ap; }
function friendCount() { return ORDER.filter(id => S.friends[id]).length; }

function renderJournal() {
  $('jsub').textContent = friendCount() + ' of ' + ORDER.length + ' friends · ' + Object.keys(S.restored).length + ' of ' + PATCHES.length + ' patches blooming';
  $('cards').innerHTML = ORDER.map(id => {
    const L = LINES[id], f = S.friends[id], src = PORTRAITS[id];
    const img = src ? `<img src="${src}" alt="${f ? L.name + ', ' + L.kind : 'Someone not yet met'}">` : '<div class="ph"></div>';
    return `<button class="card${f ? '' : ' unk'}" data-id="${id}">${img}<span class="n">${f ? L.name : '???'}</span><span class="k">${f ? L.kind : L.hint}</span></button>`;
  }).join('');
  $('sights').textContent = 'Glimmerfish in the school: ' + school.active + (S.whale ? ' · The old whale: heard ' + S.whale + (S.whale === 1 ? ' time' : ' times') : '');
}
function showDetail(id) {
  const L = LINES[id], d = $('detail');
  if (!S.friends[id]) { d.classList.remove('on'); return; }
  $('dimg').src = PORTRAITS[id] || ''; $('dimg').alt = L.name; $('dname').textContent = L.name; $('dkind').textContent = L.kind; $('dlikes').textContent = 'Likes: ' + L.likes; $('dnote').textContent = L.note; d.classList.add('on');
}

// ---------------------------------------------------------------- game state
const G = { mode: 'title', t: 0, camYaw: 0.6, camPitch: 0.62, camDist: 9.5, camTarget: new V3(), shake: 0 };
const D = { pos: new V3(HOME.x, 0, HOME.z), vel: new V3(), yaw: 0, vy: 0, ground: true, mode: 'walk', modeT: 0, walkPh: 0, speed: 0, still: 0, breath: 2, wave: 0, tendPatch: null, introT: 0, kick: 0, lastFoot: 0 };
const input = { k: {}, stick: new THREE.Vector2(), ai: new THREE.Vector2(), walkTo: null, pending: null };
let current = null; // the thing the action button acts on

function placeDiverAtHome() {
  D.pos.copy(home.doorWorld); D.pos.y = groundH(D.pos.x, D.pos.z); D.vel.set(0, 0, 0); D.vy = 0;
  D.yaw = Math.atan2(-HOME.x, -HOME.z); G.camYaw = D.yaw + PI; D.mode = 'walk';
}
function applyState() {
  for (const p of PATCHES) { const on = !!S.restored[p.id]; p.u.uSpread.value = on ? p.r + 3 : 0; p.orb.visible = !on; p.spreadAnim = null; }
  for (const id of ORDER) { const c = creatures[id]; c.present = !!(c.h.start || S.restored[c.h.patch]); c.arrive = null; c.pos.set(c.h.x + (Math.random() - 0.5), 0, c.h.z + (Math.random() - 0.5)); c.pos.y = groundH(c.pos.x, c.pos.z) + (c.h.y || 0.05); c.target.copy(c.pos); c.vis = c.present ? 1 : 0; }
  school.active = 18 + Object.keys(S.restored).length * 15;
  bottle.g.visible = S.bottle !== todayKey();
  if (bottle.g.visible) { const a = (new Date().getDate() * 2.3) % TAU; bottle.g.position.set(HOME.x + Math.cos(a) * 6 - 3, 0, HOME.z - 5 + Math.sin(a) * 2); bottle.g.position.y = groundH(bottle.g.position.x, bottle.g.position.z) + 0.12; }
  $('jcount').textContent = friendCount();
}

// ---------------------------------------------------------------- actions
function nearestAction() {
  if (D.mode !== 'walk' || G.mode !== 'play') return null;
  let best = null, bd = 1e9;
  for (const p of PATCHES) { if (S.restored[p.id] || p.spreadAnim) continue; const d = Math.hypot(D.pos.x - p.x, D.pos.z - p.z); if (d < p.r + 0.6 && d < bd) { bd = d; best = { type: 'tend', p, label: 'Tend', icon: 'tend' }; } }
  for (const id of ORDER) {
    const c = creatures[id]; if (!c.present || c.arrive || c.vis < 0.5) continue;
    const d = c.pos.distanceTo(D.pos.clone().setY(D.pos.y + 1.0));
    if (d < c.h.helloR && d - 0.5 < bd) { bd = d - 0.5; best = { type: 'hello', c, label: S.friends[id] ? 'Chat' : 'Say hello', icon: S.friends[id] ? 'chat' : 'hello' }; }
  }
  if (bottle.g.visible) { const d = Math.hypot(D.pos.x - bottle.g.position.x, D.pos.z - bottle.g.position.z); if (d < 1.9 && d < bd) best = { type: 'read', label: 'Read', icon: 'read' }; }
  return best;
}
function doAction(a) {
  if (!a) return;
  input.walkTo = null; input.pending = null;
  if (a.type === 'tend') startTend(a.p);
  else if (a.type === 'hello') hello(a.c);
  else if (a.type === 'read') readBottle();
}
function startTend(p) {
  D.mode = 'tend'; D.modeT = 0; D.tendPatch = p; D.yaw = Math.atan2(p.x - D.pos.x, p.z - D.pos.z);
  p.spreadAnim = { t: 0, from: p.orb.position.clone() };
}
function tendTick(dt) {
  const p = D.tendPatch, a = p.spreadAnim; a.t += dt; D.modeT += dt;
  const hands = D.pos.clone().add(new V3(Math.sin(D.yaw) * 0.6, 1.15, Math.cos(D.yaw) * 0.6));
  const centre = new V3(p.x, groundH(p.x, p.z) + 0.6, p.z);
  if (a.t < 1.0) p.orb.position.lerpVectors(a.from, hands, easeOutCubic(a.t));
  else if (a.t < 1.8) { p.orb.position.copy(hands).lerp(centre, easeOutCubic((a.t - 1.0) / 0.8)); if (Math.random() < 0.6) glow.emit(p.orb.position.x, p.orb.position.y, p.orb.position.z, (Math.random() - 0.5) * 0.4, (Math.random() - 0.5) * 0.4, (Math.random() - 0.5) * 0.4, C(p.pal[0]).lerp(WHITE, 0.4).multiplyScalar(1.6), 0.18, 0.8); }
  else if (!a.burst) {
    a.burst = true; p.orb.visible = false; sfx('chime'); G.shake = 0.25;
    for (let i = 0; i < 70; i++) { const an = Math.random() * TAU, el = Math.random() * 1.2, sp = 1.5 + Math.random() * 3; glow.emit(centre.x, centre.y, centre.z, Math.cos(an) * Math.cos(el) * sp, Math.sin(el) * sp, Math.sin(an) * Math.cos(el) * sp, C(p.pal[i % p.pal.length]).multiplyScalar(2), 0.16 + Math.random() * 0.14, 1.4 + Math.random(), 4); }
  }
  if (a.t > 1.8) {
    const k = clamp((a.t - 1.8) / 4.2, 0, 1); const sp = easeOutCubic(k) * (p.r + 3); p.u.uSpread.value = sp;
    if (k < 1 && Math.random() < 0.8) { const an = Math.random() * TAU, x = p.x + Math.cos(an) * sp * 0.9, z = p.z + Math.sin(an) * sp * 0.9; glow.emit(x, groundH(x, z) + 0.3, z, 0, 0.5, 0, C(p.pal[Math.floor(Math.random() * 6)]).multiplyScalar(1.4), 0.12, 1.1); }
  }
  if (D.modeT > 3.0 && D.mode === 'tend') D.mode = 'walk';
  if (a.t > 6.0) {
    p.spreadAnim = null; S.restored[p.id] = true; save();
    school.active = 18 + Object.keys(S.restored).length * 15;
    toast(p.name + ' is blooming again.');
    const c = creatures[p.who]; c.present = true;
    const dir = new V3(p.x, 0, p.z).normalize(); if (dir.lengthSq() < 0.1) dir.set(1, 0, 0);
    const from = new V3(p.x, 0, p.z).addScaledVector(dir, 26); from.y = groundH(p.x, p.z) + 7;
    const to = new V3(p.x + 1.2, groundH(p.x + 1.2, p.z + 1.2) + (c.h.y || 0.05), p.z + 1.2);
    c.arrive = { t: 0, from, to, mid: from.clone().lerp(to, 0.5).add(new V3(dir.z * 6, 3, -dir.x * 6)) }; c.vis = 1; c.pos.copy(from);
  }
}
function hello(c) {
  const L = LINES[c.id], f = S.friends[c.id];
  D.wave = 1.6; D.yaw = Math.atan2(c.pos.x - D.pos.x, c.pos.z - D.pos.z); c.happy = 1.6; c.puffed = 0;
  let line;
  if (!f) { S.friends[c.id] = true; line = L.first; sfx('friend'); $('jb').classList.remove('ping'); void $('jb').offsetWidth; $('jb').classList.add('ping'); setTimeoutGame(1.8, () => toast('New friend: ' + L.name)); renderJournal(); }
  else {
    const pool = nightNow > 0.55 && L.night.length ? L.night.concat(L.day.slice(0, 2)) : L.day;
    const i = (S.chat[c.id] || 0) % pool.length; S.chat[c.id] = (S.chat[c.id] || 0) + 1; line = pool[i]; sfx('hello', ORDER.indexOf(c.id));
  }
  for (let i = 0; i < 6; i++) hearts.emit(c.pos.x + (Math.random() - 0.5) * 0.5, c.pos.y + c.model.headY * 0.7, c.pos.z + (Math.random() - 0.5) * 0.5, (Math.random() - 0.5) * 0.8, 0.8 + Math.random() * 0.6, (Math.random() - 0.5) * 0.8, WHITE, 0.32, 1.8, 2);
  speak(c, line); save(); $('jcount').textContent = friendCount();
}
function readBottle() {
  const notes = NOTES, d = new Date(); const i = (d.getFullYear() * 372 + d.getMonth() * 31 + d.getDate()) % notes.length;
  $('lettertxt').innerHTML = '<p>' + notes[i] + '</p><p style="text-align:right">Ida, at the lighthouse</p>';
  open('letter'); S.bottle = todayKey(); save(); bottle.g.visible = false; sfx('chime');
  if (watch.on) setTimeoutGame(3.8, () => close('letter'));
}
function open(id) { $(id).classList.add('on'); if (id === 'journal') { renderJournal(); $('detail').classList.remove('on'); } }
function close(id) { $(id).classList.remove('on'); }
const anyOpen = () => $('journal').classList.contains('on') || $('letter').classList.contains('on');

// ---------------------------------------------------------------- creature behaviour
const tmpV = new V3(), tmpW = new V3();
function steer(c, target, speed, dt, k = 1.6) {
  tmpV.subVectors(target, c.pos); const d = tmpV.length();
  if (d > 0.001) tmpV.multiplyScalar(Math.min(speed, d * 1.2) / d); else tmpV.set(0, 0, 0);
  c.vel.lerp(tmpV, 1 - Math.exp(-k * dt)); c.pos.addScaledVector(c.vel, dt);
  const hs = Math.hypot(c.vel.x, c.vel.z); if (hs > 0.05) c.yaw = dampAng(c.yaw, Math.atan2(c.vel.x, c.vel.z), 4, dt);
  return d;
}
function wanderTarget(c, rad, y) { const a = Math.random() * TAU, r = Math.sqrt(Math.random()) * rad, x = c.h.x + Math.cos(a) * r, z = c.h.z + Math.sin(a) * r; c.target.set(x, y === undefined ? groundH(x, z) : groundH(x, z) + y, z); }
function faceDiver(c, dt) { c.yaw = dampAng(c.yaw, Math.atan2(D.pos.x - c.pos.x, D.pos.z - c.pos.z), 3, dt); }
function creatureTick(c, dt, t) {
  const h = c.h, id = c.id;
  const targetVis = c.present ? (h.night ? smooth(0.45, 0.7, nightNow) : 1) : 0;
  c.vis = damp(c.vis, targetVis, 1.5, dt);
  c.model.root.visible = c.vis > 0.02;
  if (!c.model.root.visible) return;
  c.happy = Math.max(0, c.happy - dt * 0.6);
  const dd = Math.hypot(D.pos.x - c.pos.x, D.pos.z - c.pos.z);
  let moving = 0;
  if (c.arrive) {
    const a = c.arrive; a.t += dt / 7; const k = easeOutCubic(Math.min(1, a.t)), u = 1 - k;
    const nx = u * u * a.from.x + 2 * u * k * a.mid.x + k * k * a.to.x, ny = u * u * a.from.y + 2 * u * k * a.mid.y + k * k * a.to.y, nz = u * u * a.from.z + 2 * u * k * a.mid.z + k * k * a.to.z;
    tmpW.set(nx - c.pos.x, 0, nz - c.pos.z); if (tmpW.lengthSq() > 1e-6) c.yaw = dampAng(c.yaw, Math.atan2(tmpW.x, tmpW.z), 5, dt);
    c.pos.set(nx, ny, nz); moving = 1;
    if (Math.random() < 0.3) glow.emit(c.pos.x, c.pos.y + 0.3, c.pos.z, 0, 0.2, 0, C('#fff2c4').multiplyScalar(1.3), 0.1, 1.0);
    if (a.t >= 1) { c.arrive = null; c.target.copy(c.pos); sfx('home'); toast(LINES[id].name + ' came home.'); }
  } else {
    c.timer -= dt;
    if (id === 'shelby' || id === 'frill') {
      if (c.timer <= 0) { wanderTarget(c, h.r); c.timer = id === 'frill' ? 7 + Math.random() * 6 : 2.5 + Math.random() * 3.5; }
      const sp = id === 'frill' ? 0.12 : (c.timer > 1 ? 0.55 : 0);
      const d = steer(c, c.target, sp, dt, 3); c.pos.y = groundH(c.pos.x, c.pos.z) + 0.02; moving = d > 0.1 && sp > 0 ? 1 : 0;
      if (id === 'shelby' && moving) c.yaw = dampAng(c.yaw, Math.atan2(c.vel.x, c.vel.z) - PI / 2, 4, dt);
      if (dd < 3 && S.friends[id] && !moving) faceDiver(c, dt);
    } else if (id === 'inky') {
      if (c.timer <= 0) { wanderTarget(c, h.r); c.timer = 6 + Math.random() * 6; }
      const d = steer(c, c.target, 0.25, dt, 2); c.pos.y = groundH(c.pos.x, c.pos.z) + 0.02; moving = d > 0.2 ? 1 : 0;
      const shy = !S.friends[id] && dd < 6 ? 1 : 0; c.camo = damp(c.camo, shy, 1.2, dt);
      const pink = C('#e8708f'), sand = C('#d9c79f'), blush = C('#ff5fa0');
      c.model.mat.color.copy(pink).lerp(sand, c.camo * 0.85).lerp(blush, Math.min(1, c.happy));
      if (dd < 4) faceDiver(c, dt);
    } else if (id === 'wisp') {
      if (c.timer <= 0) { wanderTarget(c, h.r, 1.0 + Math.random() * 1.2); c.timer = 4 + Math.random() * 4; }
      steer(c, c.target, 0.3, dt, 1); if (dd < 3.5) faceDiver(c, dt);
    } else if (id === 'puff') {
      const fast = D.speed > 1.9 && dd < 3.6 && !S.friends[id];
      if (fast && c.puffed < 0.5) { c.puffed = 1; c.timer = 2.6; sfx('puff'); tmpW.set(c.pos.x - D.pos.x, 0, c.pos.z - D.pos.z).normalize().multiplyScalar(2.5); c.target.copy(c.pos).add(tmpW); c.target.y = groundH(c.target.x, c.target.z) + 1.5; }
      if (c.puffed > 0 && c.timer < 0) c.puffed = Math.max(0, c.puffed - dt * 0.8);
      const curious = D.still > 1.2 && dd < 8 && c.puffed < 0.2;
      if (curious) { tmpW.set(c.pos.x - D.pos.x, 0, c.pos.z - D.pos.z); if (tmpW.lengthSq() < 0.01) tmpW.set(0, 0, 1); tmpW.normalize().multiplyScalar(1.6); c.target.set(D.pos.x + tmpW.x, D.pos.y + 1.2, D.pos.z + tmpW.z); c.timer = 1.5; faceDiver(c, dt); }
      else if (c.timer <= 0 && c.puffed < 0.2) { wanderTarget(c, h.r, 1.0 + Math.random() * 0.8); c.timer = 3 + Math.random() * 3; }
      steer(c, c.target, curious ? 0.9 : 0.6, dt, 1.5); if (curious) faceDiver(c, dt);
    } else if (id === 'moss') {
      const near = dd < 6.5;
      c.low = damp(c.low, near ? 1 : 0, 0.8, dt);
      const a = t * 0.12 + 1.3, rr = lerp(h.r, 2.4, c.low);
      let tx = h.x + Math.cos(a) * rr, tz = h.z + Math.sin(a) * rr;
      if (near) { tmpW.set(c.pos.x - D.pos.x, 0, c.pos.z - D.pos.z); if (tmpW.lengthSq() < 0.01) tmpW.set(1, 0, 0); tmpW.normalize().multiplyScalar(2.2); tx = lerp(tx, D.pos.x + tmpW.x, c.low); tz = lerp(tz, D.pos.z + tmpW.z, c.low); }
      c.target.set(tx, groundH(tx, tz) + lerp(h.y, 1.3, c.low), tz);
      steer(c, c.target, 0.9, dt, 0.8); moving = 1 - c.low * 0.7; if (c.low > 0.6) faceDiver(c, dt);
    } else if (id === 'sola') {
      const wait = Math.hypot(D.pos.x - h.x, D.pos.z - h.z) < 8 && D.still > 0.8;
      c.low = damp(c.low, wait || (c.low > 0.5 && dd < 6) ? 1 : 0, 0.7, dt);
      const a = t * 0.22; let tx = h.x + Math.sin(a) * h.r, tz = h.z + Math.sin(a * 2) * h.r * 0.5;
      if (c.low > 0.01) { tmpW.set(Math.sin(t * 0.4), 0, Math.cos(t * 0.4)).multiplyScalar(2.4); tx = lerp(tx, D.pos.x + tmpW.x, c.low); tz = lerp(tz, D.pos.z + tmpW.z, c.low); }
      c.target.set(tx, groundH(tx, tz) + lerp(h.y, 2.0, c.low), tz);
      steer(c, c.target, 2.2, dt, 0.9); moving = 1;
    } else if (id === 'lumen') {
      if (S.friends[id] && dd < 7 && nightNow > 0.5) { tmpW.set(-Math.sin(D.yaw), 0, -Math.cos(D.yaw)).multiplyScalar(1.6); c.target.set(D.pos.x + tmpW.x + 0.8, D.pos.y + 2.2, D.pos.z + tmpW.z); }
      else if (c.timer <= 0) { wanderTarget(c, h.r, 2 + Math.random() * 1.5); c.timer = 5 + Math.random() * 4; }
      steer(c, c.target, 0.35, dt, 0.8);
    }
  }
  // the grounded ones stay out of the diver's boots
  if (h.ground && !c.arrive && dd < 0.8) { tmpW.set(c.pos.x - D.pos.x, 0, c.pos.z - D.pos.z).normalize().multiplyScalar(0.8 - dd); c.pos.add(tmpW); }
  const r = c.model.root; r.position.copy(c.pos); r.rotation.y = c.yaw;
  if (id === 'sola' || id === 'moss') r.rotation.z = clamp(-angDiff(c.yaw, Math.atan2(c.vel.x, c.vel.z)) * 0.8, -0.5, 0.5) * (id === 'sola' ? 1 : 0.4);
  if (id === 'lumen') r.rotation.set(Math.sin(t * 0.6) * 0.1, c.yaw, Math.cos(t * 0.5) * 0.1);
  c.model.anim(t, { moving, happy: Math.min(1, c.happy), puffed: c.puffed, night: nightNow, vis: c.vis });
}

// ---------------------------------------------------------------- the diver controller
const fwd = new V3(), right = new V3(), mv = new V3();
function resolveCollisions(p) {
  for (const c of colliders) { const dx = p.x - c.x, dz = p.z - c.z, d = Math.hypot(dx, dz), r = c.r + 0.35; if (d < r && d > 1e-4) { p.x = c.x + dx / d * r; p.z = c.z + dz / d * r; } }
  const rr = Math.hypot(p.x, p.z); if (rr > WORLD_R) { p.x *= WORLD_R / rr; p.z *= WORLD_R / rr; }
}
function diverTick(dt, t) {
  let ix = 0, iz = 0;
  const playing = G.mode === 'play' && !anyOpen();
  if (playing && !watch.on) {
    if (input.k.KeyW || input.k.ArrowUp) iz += 1; if (input.k.KeyS || input.k.ArrowDown) iz -= 1;
    if (input.k.KeyA || input.k.ArrowLeft) ix -= 1; if (input.k.KeyD || input.k.ArrowRight) ix += 1;
    ix += input.stick.x; iz += input.stick.y;
    if (ix || iz) { input.walkTo = null; input.pending = null; }
  }
  if (watch.on) { ix = input.ai.x; iz = input.ai.y; }
  fwd.set(-Math.sin(G.camYaw), 0, -Math.cos(G.camYaw)); right.set(-fwd.z, 0, fwd.x);
  mv.set(0, 0, 0).addScaledVector(fwd, iz).addScaledVector(right, ix);
  if (input.walkTo && D.mode === 'walk') {
    tmpW.set(input.walkTo.x - D.pos.x, 0, input.walkTo.z - D.pos.z); const d = tmpW.length();
    if (input.pending) { const pa = input.pending; const near = nearestAction(); if (near && near.type === pa.type && (near.c === pa.c && near.p === pa.p)) { doAction(near); } else if (pa.c) { input.walkTo.copy(pa.c.pos); } }
    if (d < 0.35) input.walkTo = null; else mv.copy(tmpW).multiplyScalar(1 / d * Math.min(1, d));
  }
  if (mv.length() > 1) mv.normalize();
  if (D.mode !== 'walk' || G.mode !== 'play' && !watch.on) mv.set(0, 0, 0);
  const SPEED = 3.3;
  D.vel.x = damp(D.vel.x, mv.x * SPEED, 6, dt); D.vel.z = damp(D.vel.z, mv.z * SPEED, 6, dt);
  D.speed = Math.hypot(D.vel.x, D.vel.z);
  D.pos.x += D.vel.x * dt; D.pos.z += D.vel.z * dt; resolveCollisions(D.pos);
  if (D.speed > 0.3) D.yaw = dampAng(D.yaw, Math.atan2(D.vel.x, D.vel.z), 8, dt);
  D.still = D.speed < 0.25 && D.ground ? D.still + dt : 0;
  const gh = groundH(D.pos.x, D.pos.z);
  if (D.mode === 'intro') { D.introT += dt; const k = clamp(D.introT / 3.6, 0, 1); D.pos.y = gh + 9 * (1 - easeOutCubic(k)); D.vy = 0; if (k >= 1) { D.mode = 'walk'; landPuff(); } }
  else {
    D.vy -= 6.5 * dt; D.pos.y += D.vy * dt;
    if (D.pos.y <= gh) { if (!D.ground && D.vy < -1.5) landPuff(); D.pos.y = gh; D.vy = 0; D.ground = true; } else D.ground = D.pos.y - gh < 0.02;
  }
  // animation
  const walk = clamp(D.speed / SPEED, 0, 1);
  D.walkPh += dt * (3 + D.speed * 2.4);
  const sw = Math.sin(D.walkPh) * walk;
  const air = D.ground ? 0 : 1;
  diver.legs[0].rotation.x = sw * 0.7 - air * 0.5; diver.legs[1].rotation.x = -sw * 0.7 - air * 0.2;
  diver.arms[0].rotation.x = -sw * 0.55 - air * 0.6; diver.arms[1].rotation.x = sw * 0.55 - air * 0.6;
  diver.arms[0].rotation.z = -0.08 - air * 0.4; diver.arms[1].rotation.z = 0.08 + air * 0.4;
  diver.hips.position.y = 0.52 + Math.abs(Math.sin(D.walkPh)) * 0.06 * walk + Math.sin(t * 2) * 0.01;
  diver.body.rotation.x = walk * 0.12;
  diver.head.rotation.z = Math.sin(D.walkPh * 0.5) * 0.04 * walk; diver.head.rotation.x = Math.sin(t * 1.3) * 0.03;
  if (D.mode === 'tend') { const k = Math.min(1, D.modeT * 3); diver.arms.forEach((a, i) => { a.rotation.x = lerp(a.rotation.x, -1.35 + Math.sin(t * 6 + i) * 0.08, k); a.rotation.z = (i ? 1 : -1) * -0.25 * k; }); diver.hips.position.y = 0.52 - 0.1 * k; diver.head.rotation.x = 0.2 * k; }
  if (D.wave > 0) { D.wave -= dt; const k = Math.min(1, D.wave * 3); diver.arms[1].rotation.x = lerp(diver.arms[1].rotation.x, -2.6, k); diver.arms[1].rotation.z = lerp(diver.arms[1].rotation.z, 0.3 + Math.sin(t * 14) * 0.35, k); }
  diver.root.position.copy(D.pos); diver.root.rotation.y = D.yaw;
  // breathing bubbles from the valve
  D.breath -= dt;
  if (D.breath <= 0) { D.breath = 2.2 + Math.random() * 1.2; const vp = diver.valveLocal.clone().multiplyScalar(0.78).applyAxisAngle(UP, D.yaw).add(D.pos); for (let i = 0; i < 4 + Math.random() * 4; i++) setTimeoutGame(i * 0.09, () => bubbles.emit(vp.x + (Math.random() - 0.5) * 0.1, vp.y, vp.z + (Math.random() - 0.5) * 0.1, (Math.random() - 0.5) * 0.3, 0.6, (Math.random() - 0.5) * 0.3, WHITE, 0.08 + Math.random() * 0.1, 3.5, 1)); if (Math.random() < 0.5) sfx('bubble'); }
  // night plankton sparkles around the boots
  if (nightNow > 0.4 && D.speed > 0.5 && D.ground && Math.random() < dt * 30 * nightNow) { const a = Math.random() * TAU; glow.emit(D.pos.x + Math.cos(a) * 0.4, D.pos.y + 0.05, D.pos.z + Math.sin(a) * 0.4, Math.cos(a) * 0.4, 0.3 + Math.random() * 0.4, Math.sin(a) * 0.4, C(Math.random() < 0.5 ? '#5ff7e0' : '#7fb8ff').multiplyScalar(2.2), 0.1, 1.3); }
  if (D.speed > 0.8 && D.ground && Math.sin(D.walkPh) * Math.sin(D.lastFoot) < 0) puffs.emit(D.pos.x, D.pos.y + 0.05, D.pos.z, (Math.random() - 0.5) * 0.3, 0.2, (Math.random() - 0.5) * 0.3, C('#efe1c1'), 0.35, 0.9, 3);
  D.lastFoot = D.walkPh;
}
function landPuff() { for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; puffs.emit(D.pos.x + Math.cos(a) * 0.3, D.pos.y + 0.05, D.pos.z + Math.sin(a) * 0.3, Math.cos(a) * 1.2, 0.3, Math.sin(a) * 1.2, C('#efe1c1'), 0.45, 1.3, 3); } }
function hop() { if (D.mode !== 'walk' || !D.ground) return; D.vy = 4.3; D.ground = false; D.pos.y += 0.02; sfx('hop'); }
const timers = [];
function setTimeoutGame(delay, fn) { timers.push({ t: G.t + delay, fn }); }

// ---------------------------------------------------------------- watch me play (the game plays itself)
const watch = { on: false, goal: null, wait: 0, hour: 9.5, stuck: 0, lastD: 0, lastChat: 0, wanderI: 0 };
const SCENIC = [[0, -4], [14, 12], [-14, -3], [8, -14], [-4, 10], [20, -3], [-20, -10]];
function startWatch() {
  mainState = S === mainState ? mainState : mainState; S = fresh(); S.bottle = ''; watch.on = true; watch.goal = null; watch.wait = 2.5; watch.hour = 9.5;
  applyState(); placeDiverAtHome(); D.mode = 'intro'; D.introT = 0;
  document.body.classList.add('watching'); closeAll();
}
function stopWatch() {
  if (!watch.on) return; watch.on = false; S = mainState; applyState(); placeDiverAtHome(); input.ai.set(0, 0);
  document.body.classList.remove('watching'); closeAll(); toast('Your own reef. Have a wander.'); renderJournal();
}
function closeAll() { close('journal'); close('letter'); }
function nextGoal() {
  const shown = id => creatures[id].present && !creatures[id].arrive && creatures[id].vis > 0.6;
  for (const id of ORDER) if (!S.friends[id] && shown(id)) { const c = creatures[id]; return { kind: 'hello', c, pos: () => c.h.shy && D.still < 0.5 && c.pos.distanceTo(D.pos) > 5 ? new V3(c.h.x, 0, c.h.z) : c.pos, r: c.h.shy ? 4.2 : c.h.helloR * 0.55, slow: c.h.shy, patience: c.h.shy ? 9 : 0 }; }
  if (ORDER.some(id => creatures[id].arrive)) return { kind: 'wander', pos: () => D.pos, r: 3, after: 1.5 };
  if (bottle.g.visible) return { kind: 'read', pos: () => bottle.g.position, r: 1.2 };
  const order = ['sunny', 'shelf', 'garden', 'arch', 'deep', 'lantern'];
  for (const id of order) { const p = PATCHES.find(q => q.id === id); if (!S.restored[id] && !p.spreadAnim) return { kind: 'tend', p, pos: () => new V3(p.x, 0, p.z), r: p.r - 0.4 }; }
  const friends = ORDER.filter(id => S.friends[id] && shown(id));
  if (friends.length && G.t - watch.lastChat > 14 && Math.random() < 0.6) { const c = creatures[friends[Math.floor(Math.random() * friends.length)]]; watch.lastChat = G.t; return { kind: 'hello', c, pos: () => c.pos, r: c.h.helloR * 0.55 }; }
  const s = SCENIC[watch.wanderI++ % SCENIC.length]; return { kind: 'wander', pos: () => new V3(s[0], 0, s[1]), r: 1.2, after: 3 };
}
function aiTick(dt) {
  input.ai.set(0, 0);
  const restored = Object.keys(S.restored).length;
  const wantHour = restored >= 6 ? 21.5 : 9.5 + restored * 1.6;
  watch.hour = damp(watch.hour, wantHour, 0.35, dt);
  if (D.mode !== 'walk' || anyOpen()) return;
  if (watch.wait > 0) { watch.wait -= dt; return; }
  if (!watch.goal) { watch.goal = nextGoal(); watch.stuck = 0; watch.lastD = 1e9; watch.held = 0; }
  const g = watch.goal, gp = g.pos(); tmpW.set(gp.x - D.pos.x, 0, gp.z - D.pos.z); const d = tmpW.length();
  if (g.kind === 'hello' && (!g.c.present || g.c.vis < 0.4)) { watch.goal = null; return; }
  if (d > g.r) {
    tmpW.normalize(); const k = g.slow && d < 7 ? 0.45 : 1;
    // turn world direction into stick input relative to the camera
    fwd.set(-Math.sin(G.camYaw), 0, -Math.cos(G.camYaw)); right.set(-fwd.z, 0, fwd.x);
    input.ai.set(tmpW.dot(right) * k, tmpW.dot(fwd) * k);
    watch.stuck += dt; if (watch.stuck > 2.5) { if (d > watch.lastD - 0.5) hop(); watch.stuck = 0; watch.lastD = d; }
    return;
  }
  const near = nearestAction();
  if (g.kind === 'hello') {
    if (near && near.type === 'hello' && near.c === g.c) { doAction(near); watch.goal = null; watch.wait = 3.5; return; }
    watch.held += dt; if (watch.held > (g.patience || 2)) { g.r = 1.2; g.pos = () => g.c.pos; g.slow = false; }
    return;
  }
  if (g.kind === 'tend' && near && near.type === 'tend') { doAction(near); watch.goal = null; watch.wait = 7.5; return; }
  if (g.kind === 'read' && near && near.type === 'read') { doAction(near); watch.goal = null; watch.wait = 5; return; }
  watch.goal = null; watch.wait = g.after || 0.5;
}

// ---------------------------------------------------------------- camera
function cameraTick(dt, t) {
  if (G.mode === 'title') {
    const a = t * 0.05; G.camTarget.set(Math.sin(a) * 4, 1.5, Math.cos(a) * 4);
    camera.position.set(Math.sin(a + 0.6) * 22, 9 + Math.sin(t * 0.1) * 1.5, Math.cos(a + 0.6) * 22);
    camera.lookAt(G.camTarget); return;
  }
  const playing = !anyOpen();
  if (playing && !watch.on) {
    const k = input.k;
    if (k.KeyJ) G.camYaw += dt * 1.8; if (k.KeyL) G.camYaw -= dt * 1.8;
    if (k.KeyI) { G.camPitch -= dt * 0.7; G.camDist -= dt * 4; } if (k.KeyK) { G.camPitch += dt * 0.7; G.camDist += dt * 4; }
  }
  if (watch.on) { G.camYaw = dampAng(G.camYaw, D.yaw + PI + Math.sin(t * 0.07) * 0.9, 0.25, dt); G.camPitch = damp(G.camPitch, 0.55 + Math.sin(t * 0.05) * 0.12, 0.3, dt); G.camDist = damp(G.camDist, 10.5, 0.3, dt); }
  G.camPitch = clamp(G.camPitch, 0.22, 1.15); G.camDist = clamp(G.camDist, 5, 15);
  const tgt = tmpV.set(D.pos.x, D.pos.y + 1.25, D.pos.z);
  if (D.mode === 'intro') tgt.y = Math.max(tgt.y, groundH(D.pos.x, D.pos.z) + 1.25);
  G.camTarget.x = damp(G.camTarget.x, tgt.x, 6, dt); G.camTarget.z = damp(G.camTarget.z, tgt.z, 6, dt); G.camTarget.y = damp(G.camTarget.y, tgt.y, 4, dt);
  const cp = Math.cos(G.camPitch), sp = Math.sin(G.camPitch);
  camera.position.set(G.camTarget.x + Math.sin(G.camYaw) * cp * G.camDist, G.camTarget.y + sp * G.camDist, G.camTarget.z + Math.cos(G.camYaw) * cp * G.camDist);
  const floor = groundH(camera.position.x, camera.position.z) + 0.7; if (camera.position.y < floor) camera.position.y = floor;
  if (G.shake > 0) { G.shake -= dt; camera.position.y += Math.sin(t * 40) * G.shake * 0.08; }
  camera.lookAt(G.camTarget);
}

// ---------------------------------------------------------------- world tick
function worldTick(dt, t) {
  U.time.value = t;
  for (const p of PATCHES) {
    if (p.orb.visible && !p.spreadAnim) {
      p.orb.position.copy(p.orbHome); p.orb.position.y += Math.sin(t * 1.4 + p.x) * 0.18;
      p.halo.material.opacity = 0.7 + 0.3 * Math.sin(t * 2 + p.z);
      if (Math.random() < dt * 2) glow.emit(p.orb.position.x + (Math.random() - 0.5) * 0.3, p.orb.position.y - 0.1, p.orb.position.z + (Math.random() - 0.5) * 0.3, (Math.random() - 0.5) * 0.2, -0.3, (Math.random() - 0.5) * 0.2, C(p.pal[0]).lerp(WHITE, 0.5).multiplyScalar(1.3), 0.08, 2.4, 4);
    }
    if (p.spreadAnim && D.tendPatch === p) tendTick(dt);
  }
  for (const id of ORDER) creatureTick(creatures[id], dt, t);
  // the little cousin jellies at night, round the lantern hollow
  const lp = PATCHES.find(p => p.id === 'lantern'), jv = smooth(0.5, 0.8, nightNow) * (S.restored.lantern ? 1 : 0);
  extraJellies.forEach((j, i) => { const a = t * 0.08 + j.ph; j.m.root.visible = jv > 0.02; if (!j.m.root.visible) return; j.m.root.position.set(lp.x + Math.cos(a) * j.r, groundH(lp.x, lp.z) + 2.2 + Math.sin(t * 0.3 + i) * 0.8 + i * 0.3, lp.z + Math.sin(a) * j.r); j.m.anim(t + i, { night: nightNow, vis: jv }); });
  // fish
  const ctr = new V3(Math.sin(t * 0.045) * 11, 0, Math.cos(t * 0.033) * 11); ctr.y = groundH(ctr.x, ctr.z) + 2.6;
  const dm = new THREE.Object3D(), tint = C('#c8d2d6').lerp(WHITE, Object.keys(S.restored).length / 6);
  for (let i = 0; i < school.fish.length; i++) {
    const f = school.fish[i];
    if (i >= school.active) { dm.position.set(0, -50, 0); dm.scale.setScalar(0.001); dm.updateMatrix(); school.mesh.setMatrixAt(i, dm.matrix); continue; }
    const a = t * 0.5 * f.sp + f.off;
    tmpW.set(ctr.x + Math.cos(a) * f.rad * 1.6, ctr.y + f.hy + Math.sin(a * 1.7) * 0.4, ctr.z + Math.sin(a) * f.rad);
    tmpV.subVectors(tmpW, f.p).multiplyScalar(1.2);
    const dx = f.p.x - D.pos.x, dy = f.p.y - (D.pos.y + 1), dz = f.p.z - D.pos.z, dd = Math.hypot(dx, dy, dz);
    if (dd < 2.6) tmpV.add(new V3(dx, dy * 0.5, dz).multiplyScalar(6 / Math.max(0.3, dd) * (2.6 - dd)));
    f.v.lerp(tmpV.clampLength(0, 4.5), 1 - Math.exp(-2.5 * dt)); f.p.addScaledVector(f.v, dt);
    const gh = groundH(f.p.x, f.p.z) + 0.5; if (f.p.y < gh) f.p.y = gh;
    dm.position.copy(f.p); dm.scale.setScalar(1); dm.lookAt(f.p.x + f.v.x, f.p.y + f.v.y, f.p.z + f.v.z); dm.updateMatrix(); school.mesh.setMatrixAt(i, dm.matrix);
  }
  school.mesh.instanceMatrix.needsUpdate = true;
  if (!school.tinted || school.tinted !== Object.keys(S.restored).length + 1) { school.tinted = Object.keys(S.restored).length + 1; for (let i = 0; i < school.fish.length; i++) school.mesh.setColorAt(i, tint.clone().multiplyScalar(0.9 + (i % 5) * 0.05)); school.mesh.instanceColor.needsUpdate = true; }
  // the old whale, passing far away in the haze
  const wa = t * 0.022 + 2;
  whale.root.position.set(Math.cos(wa) * 78, 16 + Math.sin(t * 0.05) * 3, Math.sin(wa) * 78); whale.root.rotation.y = -wa; whale.anim(t);
  const wd = whale.root.position.distanceTo(camera.position);
  if (wd < 72 && !whale.sang) { whale.sang = true; sfx('whale'); if (G.mode === 'play') { S.whale = (S.whale || 0) + 1; save(); } }
  if (wd > 90) whale.sang = false;
  // bottle bob, home chimney bubbles
  if (bottle.g.visible) { bottle.g.rotation.y = Math.sin(t * 0.6) * 0.3; bottle.halo.material.opacity = 0.45 + 0.25 * Math.sin(t * 2.4); }
  if (Math.random() < dt * 1.5) bubbles.emit(home.chimney.x, home.chimney.y, home.chimney.z, (Math.random() - 0.5) * 0.2, 0.5, (Math.random() - 0.5) * 0.2, WHITE, 0.12 + Math.random() * 0.12, 5, 1);
  // shadows follow the diver
  sun.position.copy(D.pos).addScaledVector(SUN_DIR, 40); sun.target.position.copy(D.pos);
  dome.position.copy(camera.position);
  snowM.uniforms.uCam.value.copy(camera.position);
  glow.update(dt, t); puffs.update(dt, t); hearts.update(dt, t); bubbles.update(dt, t);
  for (let i = timers.length - 1; i >= 0; i--) if (G.t >= timers[i].t) { const f = timers[i].fn; timers.splice(i, 1); f(); }
}

// ---------------------------------------------------------------- HUD
function hudTick(dt) {
  if (toastT > 0) { toastT -= dt; if (toastT <= 0) $('toast').classList.remove('on'); }
  if (say.t > 0) {
    say.t -= dt; const c = say.who; tmpV.set(c.pos.x, c.pos.y + c.model.headY + 0.25, c.pos.z).project(camera);
    if (tmpV.z < 1) { say.el.style.left = clamp((tmpV.x * 0.5 + 0.5) * W, 150, W - 150) + 'px'; say.el.style.top = clamp((-tmpV.y * 0.5 + 0.5) * H - 8, 110, H - 40) + 'px'; }
    if (say.t <= 0) say.el.classList.remove('on');
  }
  if (G.mode !== 'play') return;
  const a = nearestAction(); current = a;
  const act = $('act');
  if (a && !watch.on && !anyOpen()) { if (act.dataset.k !== a.label) { act.dataset.k = a.label; $('acticon').innerHTML = ICON[a.icon]; $('actlbl').textContent = a.label; } act.classList.add('on'); }
  else act.classList.remove('on');
  const night = nightNow > 0.5, icon = night ? 'moon' : 'sun';
  if ($('clockicon').dataset.k !== icon) { $('clockicon').dataset.k = icon; $('clockicon').innerHTML = night ? MOON_SVG : SUN_SVG; }
  const lbl = watch.on ? fmtHour(watch.hour) : peekHour !== null ? 'Peek · ' + fmtHour(peekHour) : fmtHour(hourNow);
  if ($('clocktxt').textContent !== lbl) $('clocktxt').textContent = lbl;
}

// ---------------------------------------------------------------- input
addEventListener('keydown', e => {
  if (G.mode === 'title') { if (e.code === 'Enter' || e.code === 'Space') { e.preventDefault(); dive(false); } return; }
  if (watch.on) { stopWatch(); return; }
  if (e.code === 'Escape') { closeAll(); return; }
  if (anyOpen()) { if (e.code === 'KeyG' || e.code === 'Enter' || e.code === 'KeyE') closeAll(); return; }
  input.k[e.code] = true;
  if (e.code === 'Space') { e.preventDefault(); hop(); }
  if (e.code === 'KeyE' || e.code === 'Enter') doAction(current);
  if (e.code === 'KeyG') open('journal');
  if (e.code === 'KeyV') startWatch();
  if (e.code === 'KeyT') cyclePeek();
  if (e.code === 'KeyM') toggleSound();
  if (e.code.startsWith('Arrow')) e.preventDefault();
});
addEventListener('keyup', e => { input.k[e.code] = false; });
addEventListener('blur', () => { input.k = {}; });
const ptrs = new Map(); let stickId = null, stickO = new THREE.Vector2(), pinchD = 0;
canvas.addEventListener('pointerdown', e => {
  canvas.focus && canvas.focus({ preventScroll: true });
  if (watch.on) { stopWatch(); return; }
  if (G.mode !== 'play') return;
  ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY, t: performance.now(), moved: 0 });
  canvas.setPointerCapture && canvas.setPointerCapture(e.pointerId);
  if (e.pointerType === 'touch' && e.clientX < W * 0.45 && stickId === null && ptrs.size === 1) {
    stickId = e.pointerId; stickO.set(e.clientX, e.clientY); const s = $('stick'); s.style.display = 'block'; s.style.left = e.clientX + 'px'; s.style.top = e.clientY + 'px'; s.firstElementChild.style.transform = '';
  }
  if (ptrs.size === 2) { const [a, b] = [...ptrs.values()]; pinchD = Math.hypot(a.x - b.x, a.y - b.y); }
});
canvas.addEventListener('pointermove', e => {
  const p = ptrs.get(e.pointerId); if (!p) return;
  const dx = e.clientX - p.x, dy = e.clientY - p.y; p.x = e.clientX; p.y = e.clientY; p.moved += Math.abs(dx) + Math.abs(dy);
  if (e.pointerId === stickId) {
    const v = new THREE.Vector2(e.clientX - stickO.x, e.clientY - stickO.y); const len = v.length(), max = 50;
    if (len > max) v.multiplyScalar(max / len); $('stick').firstElementChild.style.transform = `translate(${v.x}px,${v.y}px)`;
    input.stick.set(v.x / max, -v.y / max); if (input.stick.length() < 0.15) input.stick.set(0, 0);
    return;
  }
  if (ptrs.size === 2 && stickId === null) { const [a, b] = [...ptrs.values()]; const nd = Math.hypot(a.x - b.x, a.y - b.y); G.camDist *= pinchD / Math.max(1, nd); pinchD = nd; return; }
  if (p.moved > 6) { G.camYaw -= dx * 0.006; G.camPitch += dy * 0.004; }
});
function endPtr(e) {
  const p = ptrs.get(e.pointerId); if (!p) return; ptrs.delete(e.pointerId);
  if (e.pointerId === stickId) { stickId = null; input.stick.set(0, 0); $('stick').style.display = 'none'; return; }
  if (p.moved < 10 && performance.now() - p.t < 400 && e.type === 'pointerup') tapAt(e.clientX, e.clientY);
}
canvas.addEventListener('pointerup', endPtr); canvas.addEventListener('pointercancel', endPtr);
canvas.addEventListener('wheel', e => { e.preventDefault(); G.camDist *= 1 + Math.sign(e.deltaY) * 0.08; }, { passive: false });
const ray = new THREE.Raycaster();
function tapAt(x, y) {
  if (G.mode !== 'play' || anyOpen()) return;
  let best = null, bd = 60;
  const test = (pos, item) => { tmpV.copy(pos).project(camera); if (tmpV.z > 1) return; const sx = (tmpV.x * 0.5 + 0.5) * W, sy = (-tmpV.y * 0.5 + 0.5) * H, d = Math.hypot(sx - x, sy - y); if (d < bd) { bd = d; best = item; } };
  for (const id of ORDER) { const c = creatures[id]; if (c.present && c.vis > 0.5 && !c.arrive) test(new V3(c.pos.x, c.pos.y + c.model.headY * 0.5, c.pos.z), { type: 'hello', c }); }
  for (const p of PATCHES) if (!S.restored[p.id] && !p.spreadAnim) test(p.orb.position, { type: 'tend', p });
  if (bottle.g.visible) test(bottle.g.position, { type: 'read' });
  if (best) {
    const near = nearestAction();
    if (near && near.type === best.type && near.c === best.c && near.p === best.p) { doAction(near); return; }
    input.pending = best; input.walkTo = best.c ? best.c.pos.clone() : best.p ? new V3(best.p.x, 0, best.p.z) : bottle.g.position.clone(); return;
  }
  ray.setFromCamera(new THREE.Vector2(x / W * 2 - 1, -(y / H) * 2 + 1), camera);
  const o = ray.ray.origin, d = ray.ray.direction;
  for (let s = 0.5; s < 70; s += 0.35) { const px = o.x + d.x * s, py = o.y + d.y * s, pz = o.z + d.z * s; if (py <= groundH(px, pz)) { input.walkTo = new V3(px, 0, pz); input.pending = null; for (let i = 0; i < 6; i++) glow.emit(px, py + 0.1, pz, Math.cos(i) * 0.6, 0.4, Math.sin(i) * 0.6, C('#fff1c8').multiplyScalar(1.4), 0.12, 0.7); return; } }
}

// buttons
$('act').addEventListener('click', () => doAction(current));
$('hop').addEventListener('click', hop);
$('jb').addEventListener('click', () => open('journal'));
$('wb').addEventListener('click', startWatch);
$('watchpill').addEventListener('click', stopWatch);
$('clock').addEventListener('click', cyclePeek);
$('snd').addEventListener('click', toggleSound);
document.querySelectorAll('[data-close]').forEach(b => b.addEventListener('click', closeAll));
document.querySelectorAll('.sheet').forEach(s => s.addEventListener('click', e => { if (e.target === s) closeAll(); }));
$('cards').addEventListener('click', e => { const b = e.target.closest('.card'); if (b) showDetail(b.dataset.id); });
let resetArm = 0;
$('reset').addEventListener('click', () => {
  if (performance.now() - resetArm > 4000) { resetArm = performance.now(); $('reset').textContent = 'Tap again to start fresh'; return; }
  mainState = fresh(); mainState.intro = true; S = mainState; save(); applyState(); renderJournal(); $('reset').textContent = 'Start a fresh reef'; closeAll(); toast('A fresh, pale reef. Off you go.');
});
function cyclePeek() { peekI = (peekI + 1) % PEEKS.length; peekHour = PEEKS[peekI]; toast(peekHour === null ? 'Back to real time' : nightOf(peekHour) ? 'Peeking at night' : peekHour > 17 ? 'Peeking at dusk' : peekHour < 8 ? 'Peeking at morning' : 'Peeking at midday', 1.8); }
const nightOf = h => h < 5.5 || h > 19.5;
function toggleSound() { S.muted = !S.muted; mainState.muted = S.muted; save(); if (AU.master) AU.master.gain.value = S.muted ? 0 : 0.5; $('sndwave').style.opacity = S.muted ? 0 : 1; }
$('dive').addEventListener('click', () => dive(false));
$('watchbtn').addEventListener('click', () => dive(true));

function dive(watching) {
  if (G.mode !== 'title' || !ready) return;
  audioStart();
  G.mode = 'play'; $('title').classList.add('gone'); $('hud').classList.add('on');
  if (watching) { startWatch(); return; }
  applyState(); placeDiverAtHome(); D.mode = 'intro'; D.introT = 0;
  if (!S.intro) { S.intro = true; save(); setTimeoutGame(3.8, () => toast('The reef has gone pale and quiet.', 3.4)); setTimeoutGame(7.6, () => toast('Tend the glowing seeds to bring it back.', 3.6)); }
  else setTimeoutGame(3.5, () => toast(Object.keys(S.restored).length === 6 ? 'Welcome home. The whole reef is glowing.' : 'Welcome back.', 2.6));
}

// ---------------------------------------------------------------- resize and quality
let quality = PHONE ? 1 : 2, slowT = 0;
function resize() {
  W = innerWidth; H = innerHeight; camera.aspect = W / H; camera.updateProjectionMatrix();
  renderer.setPixelRatio(pixelRatio); renderer.setSize(W, H, false);
  if (composer) { composer.setPixelRatio(pixelRatio); composer.setSize(W, H); }
  const sc = H * pixelRatio / (2 * Math.tan(camera.fov * PI / 360));
  for (const p of [glow, puffs, hearts, bubbles]) p.mat.uniforms.uScale.value = sc;
  snowM.uniforms.uScale.value = sc;
}
addEventListener('resize', resize);
if (!TEST) {
  const rt = new THREE.WebGLRenderTarget(W * pixelRatio, H * pixelRatio, { type: THREE.HalfFloatType, samples: PHONE ? 2 : 4 });
  composer = new EffectComposer(renderer, rt);
  renderPass = new RenderPass(scene, camera); composer.addPass(renderPass);
  bloom = new UnrealBloomPass(new THREE.Vector2(W, H), 0.4, 0.6, 0.85); composer.addPass(bloom);
  composer.addPass(new OutputPass());
}
resize();
function governor(dt) {
  if (TEST || REDUCED && false) return;
  if (dt > 1 / 28) slowT += dt; else slowT = Math.max(0, slowT - dt * 0.5);
  if (slowT > 3 && pixelRatio > 1) { pixelRatio = Math.max(1, pixelRatio - 0.25); slowT = 0; resize(); }
  else if (slowT > 3 && bloom && bloom.enabled) { bloom.enabled = false; slowT = 0; }
}

// ---------------------------------------------------------------- main loop
let last = performance.now(), ready = false;
applyTime(realHour());
applyState();
placeDiverAtHome();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000); last = now; G.t += dt; const t = G.t;
  hourNow = realHour();
  const h = watch.on ? watch.hour : peekHour !== null ? peekHour : hourNow;
  if (Math.abs(h - (frame.h ?? -1)) > 0.002) { frame.h = h; applyTime(h); }
  if (watch.on && G.mode === 'play') aiTick(dt);
  diverTick(dt, t);
  worldTick(dt, t);
  cameraTick(dt, t);
  hudTick(dt);
  padTick(t);
  governor(dt);
  if (composer) composer.render(dt); else renderer.render(scene, camera);
}
function loop(now) { frame(now); requestAnimationFrame(loop); }
function boot() {
  makePortraits(); renderJournal();
  ready = true; $('dive').disabled = false; $('watchbtn').disabled = false; $('dive').textContent = mainState.intro ? 'Dive back in' : 'Dive in';
  $('keys').textContent = PHONE ? 'Drag to walk, or tap the sand to go there.' : 'WASD to walk · I J K L to look · Space to hop · E to say hello';
  $('sndwave').style.opacity = mainState.muted ? 0 : 1;
  if (!TEST) requestAnimationFrame(loop);
}
const hot = globalThis.claude && globalThis.claude.hot;
if (hot && hot.snapshot) hot.snapshot(() => ({ save: mainState }));
if (hot && hot.ready) hot.ready(d => { if (d && d.save && d.save.v === 1) { mainState = Object.assign(fresh(), d.save); S = mainState; applyState(); } boot(); });
else boot();

// exposed for the automated play-test
globalThis.__weefling = { G, D, S: () => S, watch, creatures, PATCHES, frame, dive, startWatch, stopWatch, input, nearestAction, doAction, hop, tapAt, applyTime, camera, scene, cyclePeek };
