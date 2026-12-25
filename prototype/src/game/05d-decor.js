// ---------------------------------------------------------------- shells, sea glass and everything the diver can make from them
// Every model is a few merged pieces, one for each finish, so a whole garden of decorations stays cheap to draw.
const FINISH = ['solid', 'shine', 'brass', 'glass', 'glow'];
const DM = {};
function makeDecorMaterials() {
  TEX.haze = canvasTex(64, (g, s) => { const gr = g.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2); [[0, 0.95], [0.25, 0.5], [0.5, 0.18], [0.75, 0.04], [0.95, 0]].forEach(([k, a]) => gr.addColorStop(k, `rgba(255,255,255,${a})`)); g.fillStyle = gr; g.fillRect(0, 0, s, s); });
  DM.solid = std('#ffffff', { vc: true, r: 0.82 }); DM.solid.side = THREE.DoubleSide;
  DM.shine = std('#ffffff', { vc: true, phys: true, r: 0.32, cc: 0.7 }); DM.shine.side = THREE.DoubleSide;
  DM.brass = std('#e2ae4e', { phys: true, m: 0.45, r: 0.32, cc: 0.7, em: '#4a2c08', ck: 0.4 });
  // sea glass holds a little light by day and shines with its own colour at night
  const lit = (m, key, day, night) => causticify(m, { k: 0.5, key, fReplace: [['#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      totalEmissiveRadiance += vColor.rgb * (${day} + uNight * ${night} * (0.85 + 0.15 * sin(uTime * 1.3 + vCWorld.x * 2.0 + vCWorld.z)));`]] });
  DM.glass = lit(new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.3, clearcoat: 0.6, transparent: true, opacity: 0.86 }), 'seaglass', '0.16', '0.75');
  DM.glow = lit(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.4 }), 'decoglow', '0.35', '1.5');
  FINISH.forEach(f => { DM[f].userData.near = true; learnMaterial(DM[f]); }); // near: melts away when right against the camera
}
const GLASSES = ['#4fc3e8', '#5fd6a0', '#ff8fb0', '#ffc65c', '#a58bf0'], WOOD = '#b99772', WOOD2 = '#8d6d50', CREAM = '#fff1dc';
class Bits {
  constructor() { for (const f of FINISH) this[f] = []; }
  add(finish, g, col, o = {}, fn) {
    strip(g); const s = o.s ?? 1; if (s !== 1) g.scale(s, s, s);
    const base = C(col || '#ffffff'); vcolor(g, (c, x, y, z, nx, ny, nz) => { c.copy(base); if (fn) fn(c, x / s, y / s, z / s, nx, ny, nz); });
    if (o.rx) g.rotateX(o.rx); if (o.rz) g.rotateZ(o.rz); if (o.ry) g.rotateY(o.ry);
    g.translate(o.x || 0, o.y || 0, o.z || 0); this[finish].push(g); return this;
  }
  done() { const out = {}; for (const f of FINISH) if (this[f].length) out[f] = mergeGeometries(this[f], false); return out; }
}
// a scallop standing on its hinge at the origin, opening upwards and facing +z
function scallop(ribs = 9, dome = 0.3) {
  const na = ribs * 4, nu = 6, pos = [], idx = [];
  for (let j = 0; j <= nu; j++) for (let i = 0; i <= na; i++) {
    const a = lerp(-1.28, 1.28, i / na), u = 0.06 + 0.94 * j / nu, rib = Math.cos((i / na) * ribs * TAU), e = (1 - 0.13 * a * a) * (1 + 0.035 * rib * u);
    pos.push(Math.sin(a) * e * u, Math.cos(a) * e * u, dome * Math.sin(u * 2.5) + 0.03 * rib * u);
  }
  for (let j = 0; j < nu; j++) for (let i = 0; i < na; i++) { const a = j * (na + 1) + i, b = a + na + 1; idx.push(a, a + 1, b, a + 1, b + 1, b); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
const banded = (a, b) => { const A = C(a), B = C(b); return (c, x, y) => { const u = Math.hypot(x, y); c.copy(A).lerp(B, 0.5 + 0.5 * Math.sin(u * 15)).lerp(WHITE, smooth(0.8, 1, u) * 0.3); }; };
const SHELLS = [['#ffb3a0', '#ff8f86'], ['#ffe0b0', '#f5b86e'], ['#f3c4e6', '#c994dc'], ['#fff0dc', '#f5b79e']];
const shellFn = i => banded(...SHELLS[i % SHELLS.length]);
const pebbleGlass = (sx = 1.15, sy = 0.55, sz = 0.85, seed = 1) => { const g = new THREE.IcosahedronGeometry(1, 3), p = g.attributes.position, v = new V3(); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); v.multiplyScalar(0.86 + vnoise(v.x * 1.4 + seed * 7, v.z * 1.4 + v.y) * 0.3); p.setXYZ(i, v.x * sx, v.y * sy, v.z * sz); } return weld(g); };
const post = (h, r = 0.06, lean = 0.05) => tubeVar([new V3(0, -0.35, 0), new V3(lean, h * 0.5, 0), new V3(0, h, 0)], k => r * (1.15 - k * 0.35), 8);
const sag = (ax, bx, y, dip, k) => new V3(lerp(ax, bx, k), y - dip * 4 * k * (1 - k), 0);
const cordOf = (ax, bx, y, dip, r = 0.014) => tubeVar(Array.from({ length: 15 }, (_, i) => sag(ax, bx, y, dip, i / 14)), () => r, 5);
const lathe = (p, n = 28) => new THREE.LatheGeometry((p[0][1] > p[p.length - 1][1] ? p.slice().reverse() : p).map(([x, y]) => new THREE.Vector2(x, y)), n);
const ball = (r, w = 14, h = 10) => new THREE.SphereGeometry(r, w, h);
function starGeo(r, depth) { const s = new THREE.Shape(); for (let i = 0; i <= 10; i++) { const a = i / 10 * TAU, q = i % 2 ? r * 0.5 : r; s[i ? 'lineTo' : 'moveTo'](Math.sin(a) * q, Math.cos(a) * q); } const g = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: true, bevelSize: r * 0.14, bevelThickness: depth * 0.6, bevelSegments: 3 }); g.translate(0, 0, -depth / 2); return g; }

// ---- what washes up on the sand
const FINDS = {
  scallop: { of: 'shell', looks: 4, make: (b, i) => b.add('shine', scallop(), '', { s: 0.24, rx: -1.25, y: 0.04, z: 0.12 }, shellFn(i)) },
  whelk: { of: 'shell', looks: 2, make(b, i) {
    const pts = []; for (let k = 0; k <= 48; k++) { const u = k / 48, a = u * TAU * 3, r = lerp(0.12, 0.008, u); pts.push(new V3(Math.cos(a) * r, 0.1 + u * 0.28, Math.sin(a) * r)); }
    const A = C(['#ffe0c4', '#e9dcff'][i]), B = C(['#e59a80', '#9f86d8'][i]); b.add('shine', tubeVar(pts, k => lerp(0.1, 0.01, k), 10), '', { rz: 1.15, x: 0.16, y: 0.05 }, (c, x, y) => c.copy(A).lerp(B, 0.5 + 0.5 * Math.sin(y * 50)));
  } },
  cowrie: { of: 'shell', looks: 2, make(b, i) { const g = ball(0.15, 24, 16); g.scale(0.78, 0.62, 1.15); const A = C(['#f7dfc0', '#ffd0d6'][i]), B = C(['#a9683f', '#d0607c'][i]); b.add('shine', g, '', { y: 0.08, ry: 0.6 }, (c, x, y, z) => c.copy(A).lerp(B, smooth(0.52, 0.66, vnoise(x * 34 + 9, z * 34 + y * 20)) * 0.75)); } },
  glass: { of: 'glass', looks: 5, make: (b, i) => { b.add('glass', pebbleGlass(1.15, 0.6, 0.85, i + 1), GLASSES[i], { s: 0.15, y: 0.09 }); b.add('glass', pebbleGlass(0.9, 0.55, 1, i + 9), GLASSES[i], { s: 0.075, x: 0.2, y: 0.05, z: 0.08 }); } },
  pearl: { of: 'pearl', looks: 1, make(b) { b.add('shine', scallop(), '', { s: 0.24, rx: -1.5, y: 0.03, z: 0.12 }, shellFn(2)).add('shine', scallop(), '', { s: 0.24, rx: -0.45, y: 0.04, z: -0.09 }, shellFn(2)).add('glow', ball(0.075, 20, 14), '#fff2fb', { y: 0.12, z: 0.03 }); } },
};

// ---- what can be made. cost is [shells, sea glass, pearls]; r is the room it needs; feet are the solid parts [x, z, r]
const cushion = (b, x, z, col, r = 0.2, h = 0.2, y = 0) => { const g = ball(1, 20, 12); g.scale(r, h * 0.62, r); const d = C(col).multiplyScalar(0.7); b.add('shine', g, col, { x, y: y + h * 0.55, z }, (c, u, v, w) => { if (Math.sin(Math.atan2(w, u) * 8) > 0.75) c.lerp(d, 0.6); }); };
const DECOR = {
  step: { name: 'Shell stepping stone', cost: [1, 0, 0], r: 0.42, many: true, feet: [], make: b => b.add('shine', scallop(9, 0.13), '', { s: 0.62, rx: -PI / 2, y: 0.02, z: 0.3 }, banded('#ffd9c8', '#ff9f90')) },
  edging: { name: 'Shell edging', cost: [2, 0, 0], r: 0.6, many: true, feet: [], make(b) { for (let i = 0; i < 5; i++) b.add('shine', scallop(7), '', { s: 0.21 + (i % 2) * 0.05, x: (i - 2) * 0.27, y: -0.03, rx: -0.12 }, shellFn(i % 2)); } },
  cairn: { name: 'Pebble stack', cost: [1, 0, 0], r: 0.4, feet: [[0, 0, 0.2]], make(b) { let y = 0; ['#8fa3a8', '#c9b7a6', '#7f8fa8', '#e6d3c0'].forEach((c, i) => { const g = ball(0.3 - i * 0.062, 20, 14); g.scale(1, 0.48, 0.9); b.add('solid', g, c, { y: y + 0.13 - i * 0.02, x: (i % 2 ? 1 : -1) * 0.025, ry: i }); y += 0.25 - i * 0.045; }); b.add('shine', scallop(7), '', { s: 0.13, y: y - 0.01 }, shellFn(0)); } },
  flowers: { name: 'Sea glass flowers', cost: [0, 2, 0], r: 0.45, feet: [], lights: [[0, 0.5, 0, '#9fd8ff', 1.1]], make(b) {
    [[0, 0, 0.72, 0], [0.24, 0.1, 0.5, 2], [-0.2, 0.14, 0.56, 4], [0.06, -0.2, 0.42, 3]].forEach(([x, z, h, k], n) => {
      b.add('solid', tubeVar([new V3(0, -0.1, 0), new V3(0.04, h * 0.5, 0), new V3(0, h, 0.02)], () => 0.016, 6), '#4f9a6a', { x, z });
      for (let i = 0; i < 6; i++) { const a = i / 6 * TAU, g = ball(1, 10, 8); g.scale(0.055, 0.1, 0.03); g.translate(0, 0.095, 0); g.rotateX(0.35); g.rotateZ(a); b.add('glass', g, GLASSES[k], { x, y: h, z: z + 0.03, rx: -0.45, ry: n }); }
      b.add('glow', ball(0.042, 10, 8), '#ffe39a', { x, y: h + 0.01, z: z + 0.04 });
    });
  } },
  castle: { name: 'Sandcastle', cost: [2, 0, 0], r: 0.75, feet: [[0, 0, 0.5]], make(b) {
    const sand = (c, x, y, z) => c.multiplyScalar(0.92 + vnoise(x * 30, y * 30 + z * 30) * 0.12), col = '#f0d39a';
    b.add('solid', lathe([[0, 0.3], [0.62, 0.26], [0.72, 0.1], [0.78, -0.1]], 36), col, {}, sand);
    for (const [x, z, h, r] of [[-0.36, 0.1, 0.62, 0.17], [0.36, 0.1, 0.62, 0.17], [0, -0.2, 0.95, 0.22]]) {
      b.add('solid', new THREE.CylinderGeometry(r * 0.88, r * 1.08, h, 20, 3), col, { x, z, y: h / 2 }, sand);
      for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; b.add('solid', new THREE.BoxGeometry(0.075, 0.09, 0.075), col, { x: x + Math.sin(a) * r * 0.76, y: h + 0.03, z: z + Math.cos(a) * r * 0.76, ry: a }); }
    }
    b.add('solid', new THREE.BoxGeometry(0.6, 0.3, 0.16), col, { y: 0.36, z: 0.14 }, sand).add('solid', new THREE.CircleGeometry(0.11, 18, 0, PI), '#8a6238', { y: 0.27, z: 0.225 }).add('shine', scallop(7), '', { s: 0.12, y: 0.42, z: 0.21 }, shellFn(0));
    b.add('solid', tubeVar([new V3(0, 0, 0), new V3(0, 0.42, 0)], () => 0.012, 5), WOOD2, { y: 0.9, z: -0.2 }).add('solid', new THREE.CircleGeometry(0.15, 3), '#ff7f8a', { x: 0.09, y: 1.24, z: -0.2 });
    for (let i = 0; i < 5; i++) b.add('shine', ball(0.035, 10, 8), SHELLS[i % 4][0], { x: Math.sin(i * 0.7 - 1.4) * 0.66, y: 0.2, z: Math.cos(i * 0.7 - 1.4) * 0.62 });
  } },
  lantern: { name: 'Sea glass lantern', cost: [1, 2, 0], r: 0.42, feet: [[0, 0, 0.2]], lights: [[0, 0.62, 0, '#ffc070', 2.2]], make(b) {
    b.add('brass', lathe([[0, 0.12], [0.2, 0.12], [0.26, 0.04], [0.28, -0.08]], 24)).add('brass', lathe([[0, 1.14], [0.05, 1.12], [0.09, 1.02], [0.27, 0.92], [0.25, 0.88], [0, 0.88]], 24)).add('brass', new THREE.TorusGeometry(0.09, 0.02, 8, 20), '', { y: 1.21 });
    for (let i = 0; i < 6; i++) { const a = i / 6 * TAU, g = pebbleGlass(1, 1, 0.3, i); g.scale(0.115, 0.36, 0.115); b.add('glass', g, GLASSES[[3, 2, 3, 0, 3, 4][i]], { x: Math.sin(a) * 0.19, z: Math.cos(a) * 0.19, y: 0.5, ry: a }); b.add('brass', new THREE.CylinderGeometry(0.014, 0.014, 0.8, 6), '', { x: Math.sin(a + 0.52) * 0.22, z: Math.cos(a + 0.52) * 0.22, y: 0.5 }); }
    b.add('glow', (() => { const g = ball(0.11); g.scale(1, 1.7, 1); return g; })(), '#ffb860', { y: 0.46 });
  } },
  bench: { name: 'Driftwood bench', cost: [3, 0, 0], r: 0.95, feet: [[-0.5, 0, 0.3], [0, 0, 0.35], [0.5, 0, 0.3]], seat: { y: 0.55, z: 0.02 }, make(b) {
    const plank = (y, z, rx, r, w) => { const g = new THREE.CapsuleGeometry(r, w, 5, 12); g.rotateZ(PI / 2); g.scale(1, 0.34, 1); b.add('solid', g, WOOD, { y, z, rx }, (c, x, yy, zz) => c.multiplyScalar(0.88 + 0.16 * vnoise(x * 3, zz * 40))); };
    plank(0.5, -0.1, 0, 0.13, 1.35); plank(0.5, 0.14, 0, 0.13, 1.4); plank(0.84, -0.31, 1.35, 0.13, 1.3); plank(1.08, -0.37, 1.35, 0.12, 1.15);
    for (const s of [-1, 1]) b.add('solid', tubeVar([new V3(s * 0.62, -0.2, 0.2), new V3(s * 0.58, 0.44, 0.12)], () => 0.065, 8), WOOD2).add('solid', tubeVar([new V3(s * 0.62, -0.2, -0.16), new V3(s * 0.57, 0.5, -0.22), new V3(s * 0.52, 1.22, -0.42)], k => 0.07 - k * 0.02, 8), WOOD2).add('shine', scallop(7), '', { s: 0.13, x: s * 0.52, y: 1.14, z: -0.33 }, shellFn(0));
    cushion(b, -0.46, 0.02, '#ff9ea8', 0.2, 0.16, 0.53);
  } },
  bunting: { name: 'Shell bunting', cost: [3, 1, 0], r: 1.35, feet: [[-1.25, 0, 0.12], [1.25, 0, 0.12]], make(b) {
    for (const s of [-1, 1]) b.add('solid', post(1.95, 0.06, s * 0.04), WOOD, { x: s * 1.25 }).add('glass', ball(0.09), GLASSES[s < 0 ? 0 : 2], { x: s * 1.25, y: 2.0 });
    b.add('solid', cordOf(-1.25, 1.25, 1.85, 0.3), CREAM);
    for (let i = 0; i < 9; i++) { const p = sag(-1.25, 1.25, 1.85, 0.3, (i + 0.5) / 9); if (i % 2) b.add('glass', pebbleGlass(0.8, 1.1, 0.4, i), GLASSES[i % 5], { s: 0.1, x: p.x, y: p.y - 0.12 }); else b.add('shine', scallop(7, 0.22), '', { s: 0.23, rz: PI, x: p.x, y: p.y + 0.01 }, shellFn(i / 2)); }
  } },
  string: { name: 'String of lights', cost: [1, 4, 0], r: 1.35, feet: [[-1.25, 0, 0.12], [1.25, 0, 0.12]], lights: [[-0.65, 1.62, 0, '#ffb070', 1.5], [0.65, 1.62, 0, '#ffb070', 1.5]], make(b) {
    for (const s of [-1, 1]) b.add('solid', post(2.1, 0.06, s * 0.05), WOOD2, { x: s * 1.25 }).add('shine', scallop(7), '', { s: 0.17, x: s * 1.25, y: 2.04, z: 0.02 }, shellFn(1));
    b.add('solid', cordOf(-1.25, 1.25, 2.0, 0.34), WOOD2);
    for (let i = 0; i < 10; i++) { const p = sag(-1.25, 1.25, 2.0, 0.34, (i + 0.5) / 10), g = ball(0.075, 12, 10); g.scale(1, 1.25, 1); b.add('glow', g, GLASSES[(i * 2) % 5], { x: p.x, y: p.y - 0.11 }); }
  } },
  chimes: { name: 'Current chimes', cost: [2, 3, 0], r: 0.6, feet: [[-0.35, 0, 0.14]], chime: true, make(b) {
    b.add('solid', tubeVar([new V3(-0.38, -0.35, 0), new V3(-0.42, 0.7, 0), new V3(-0.32, 1.5, 0), new V3(0, 1.86, 0), new V3(0.36, 1.78, 0)], k => 0.075 - k * 0.035, 9), WOOD);
    b.add('brass', new THREE.TorusGeometry(0.24, 0.018, 8, 28), '', { rx: PI / 2, x: 0.14, y: 1.52 }).add('solid', tubeVar([new V3(0.14, 1.84, 0), new V3(0.14, 1.52, 0)], () => 0.01, 4), CREAM);
    for (let i = 0; i < 6; i++) { const a = i / 6 * TAU, x = 0.14 + Math.sin(a) * 0.24, z = Math.cos(a) * 0.24, l = 0.34 + (i % 3) * 0.13; b.add('solid', tubeVar([new V3(x, 1.52, z), new V3(x, 1.52 - l, z)], () => 0.007, 4), CREAM); b.add('glass', pebbleGlass(0.75, 1.5, 0.35, i), GLASSES[i % 5], { s: 0.09, x, y: 1.44 - l, z, ry: a }); b.add('shine', ball(0.028, 8, 6), '#fff1dc', { x, y: 1.42, z }); }
  } },
  parasol: { name: 'Parasol and cushion', cost: [4, 0, 0], r: 0.95, feet: [[-0.35, -0.2, 0.14]], seat: { y: 0.24, x: 0.3, z: 0.15 }, make(b) {
    b.add('solid', post(2.0, 0.045, 0), CREAM, { x: -0.35, z: -0.2 });
    const n = 48, m = 8, pos = [], idx = []; for (let j = 0; j <= m; j++) for (let i = 0; i <= n; i++) { const a = i / n * TAU, u = j / m, r = u * 1.15; pos.push(Math.cos(a) * r, -0.5 * u * u - 0.05 * Math.abs(Math.sin(a * 4)) * u * u * u + 0.03, Math.sin(a) * r); } for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { const a = j * (n + 1) + i, q = a + n + 1; idx.push(a, a + 1, q, a + 1, q + 1, q); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); const flat = g.toNonIndexed(); flat.computeVertexNormals();
    const pp = flat.attributes.position; b.add('solid', flat, '', { x: -0.35, y: 2.08, z: -0.2, rz: -0.1 }); const cols = b.solid[b.solid.length - 1].attributes.color;
    for (let i = 0; i < pp.count; i += 3) { const j = Math.floor(i / 6) % n, c = C(Math.floor(j / 6) % 2 ? '#fff6e6' : '#ff8f86'); for (let k = 0; k < 3; k++) cols.setXYZ(i + k, c.r, c.g, c.b); }
    b.add('shine', ball(0.07), '#ffd166', { x: -0.35, y: 2.13, z: -0.2 }); cushion(b, 0.3, 0.15, '#ffd166', 0.4, 0.22); cushion(b, -0.42, 0.42, '#7fd6c8', 0.22, 0.17);
  } },
  table: { name: 'Tea table', cost: [3, 2, 0], r: 1.0, feet: [[0, 0, 0.35], [-0.72, 0, 0.2], [0.72, 0, 0.2]], make(b) {
    b.add('solid', lathe([[0.3, -0.1], [0.2, 0.05], [0.11, 0.2], [0.11, 0.42], [0.3, 0.5]], 22), '#e98f86').add('shine', lathe([[0, 0.55], [0.5, 0.55], [0.55, 0.52], [0.5, 0.48], [0.2, 0.47]], 36), CREAM);
    for (let i = 0; i < 9; i++) { const a = i * 2.4, r = 0.08 + Math.sqrt(i / 9) * 0.36; b.add('glass', pebbleGlass(1, 0.25, 0.9, i), GLASSES[i % 5], { s: 0.075, x: Math.cos(a) * r, y: 0.555, z: Math.sin(a) * r, ry: a }); }
    for (const s of [-1, 1]) { cushion(b, s * 0.74, 0, s < 0 ? '#8f86d8' : '#5fc6b8', 0.24, 0.34); b.add('shine', lathe([[0, 0], [0.05, 0], [0.085, 0.1], [0.075, 0.1], [0.045, 0.02], [0, 0.02]], 18), s < 0 ? '#5b9fd6' : '#ff9ec4', { x: s * 0.26, y: 0.57, z: 0.08 }); }
    b.add('shine', ball(0.115, 18, 12), '#fff6e6', { y: 0.67, z: -0.16 }).add('brass', ball(0.028, 8, 6), '', { y: 0.8, z: -0.16 }).add('shine', tubeVar([new V3(0.08, 0.64, -0.16), new V3(0.17, 0.68, -0.16), new V3(0.2, 0.77, -0.16)], k => 0.03 - k * 0.012, 7), '#fff6e6').add('shine', new THREE.TorusGeometry(0.06, 0.016, 7, 16), '#fff6e6', { x: -0.13, y: 0.68, z: -0.16 });
  } },
  clam: { name: 'Pearl clam', cost: [3, 0, 1], r: 0.85, feet: [[0, 0, 0.55]], lights: [[0, 0.5, 0.1, '#ffd9f2', 1.9]], make(b) {
    const inside = (a, z) => (c, x, y) => { banded(a, z)(c, x, y); c.lerp(C('#fff0f4'), 0.35 * (1 - Math.hypot(x, y))); };
    b.add('shine', scallop(6, 0.34), '', { s: 0.95, rx: PI / 2 + 0.05, y: 0.32, z: -0.42 }, inside('#c9a8e8', '#8f7ad0')).add('shine', scallop(6, 0.34), '', { s: 0.95, rx: -0.42, y: 0.12, z: -0.4 }, inside('#d9b8f0', '#a08ae0'));
    b.add('shine', (() => { const g = ball(1, 24, 14); g.scale(0.62, 0.13, 0.46); return g; })(), '#ffb8cc', { y: 0.27, z: 0.05 }).add('glow', ball(0.17, 26, 18), '#fff2fb', { y: 0.47, z: 0.08 });
  } },
  anchor: { name: 'Anchor garden', cost: [3, 0, 1], r: 0.8, feet: [[0, 0, 0.4]], make(b) {
    const o = { rz: 0.28, y: 0.02, z: -0.05 };
    b.add('brass', tubeVar([new V3(0, 0, 0), new V3(0, 1.45, 0)], () => 0.075, 10), '', o).add('brass', new THREE.TorusGeometry(0.16, 0.045, 10, 24), '', { x: -0.45, y: 1.58, z: -0.05 }).add('brass', tubeVar([new V3(-0.36, 1.2, 0), new V3(0.36, 1.2, 0)], () => 0.055, 8), '', o);
    b.add('brass', tubeVar(Array.from({ length: 13 }, (_, i) => { const a = lerp(-1.25, 1.25, i / 12); return new V3(Math.sin(a) * 0.62, 0.66 - Math.cos(a) * 0.62, 0); }), k => 0.03 + 0.05 * Math.sin(k * PI), 9), '', o);
    const R = rng(12); for (let i = 0; i < 14; i++) { const a = i / 14 * TAU, r = 0.38 + R() * 0.24, h = 0.16 + R() * 0.2, k = i % 4, x = Math.cos(a) * r, z = Math.sin(a) * r * 0.75; if (k === 3) { b.add('shine', scallop(7), '', { s: 0.15, x, y: 0, z, ry: a, rx: -0.3 }, shellFn(i)); continue; } b.add('solid', tubeVar([new V3(0, -0.1, 0), new V3(0.02, h, 0)], () => 0.016, 5), '#4f9a6a', { x, z }); for (let p = 0; p < 5; p++) { const q = p / 5 * TAU; b.add('shine', ball(0.05, 9, 7), ['#ff8fb0', '#ffd166', '#b18cff'][k], { x: x + Math.cos(q) * 0.058, y: h, z: z + Math.sin(q) * 0.058 }); } b.add('shine', ball(0.036, 8, 6), '#fff6d8', { x, y: h + 0.03, z }); }
  } },
  arch: { name: 'Shell arch', cost: [6, 2, 0], r: 1.35, feet: [[-1.1, 0, 0.24], [1.1, 0, 0.24]], lights: [[0, 2.3, 0.1, '#ffc9a0', 1.6]], make(b) {
    const pt = k => { const a = PI * k; return new V3(-Math.cos(a) * 1.1, k <= 0 || k >= 1 ? -0.3 : 0.75 + Math.sin(a) * 1.55 - 0.75 * (1 - Math.min(1, Math.sin(a) * 2.4)), 0); };
    b.add('solid', tubeVar(Array.from({ length: 33 }, (_, i) => pt(i / 32)), k => 0.15 - 0.05 * Math.sin(k * PI), 10), WOOD, {}, (c, x, y) => c.multiplyScalar(0.86 + vnoise(x * 5, y * 6) * 0.25));
    for (let i = 0; i < 25; i++) { const k = 0.05 + i / 24 * 0.9, p = pt(k), a = (0.5 - k) * PI; for (const s of [1, -1]) { if (i % 4 === 3) b.add('glass', pebbleGlass(1, 1, 0.5, i), GLASSES[(i >> 2) % 5], { s: 0.095, x: p.x, y: p.y, z: s * 0.14 }); else b.add('shine', scallop(6), '', { s: 0.2 + (i % 3) * 0.035, rx: s > 0 ? 0.35 : -0.35, rz: a + (i % 2 ? 0.7 : -0.7) * 0.6 + PI * (i % 2), x: p.x, y: p.y, z: s * 0.1, ry: s > 0 ? 0 : 0 }, shellFn(i % 4)); } }
    b.add('glow', starGeo(0.17, 0.05), '#ffe39a', { y: 2.42, z: 0.18 });
  } },
  fountain: { name: 'Bubble fountain', cost: [5, 2, 1], r: 1.05, feet: [[0, 0, 0.75]], lights: [[0, 1.0, 0, '#8fe8ff', 2.4]], bubbles: 1.62, make(b) {
    const bowl = (r, y, h, col) => { const n = 60, p = lathe([[0.08, y - h], [r * 0.55, y - h * 0.75], [r, y], [r * 0.94, y + 0.03], [r * 0.5, y - h * 0.4], [0, y - h * 0.5]], n), q = p.attributes.position; for (let i = 0; i < q.count; i++) { const x = q.getX(i), z = q.getZ(i), d = Math.hypot(x, z) / r, w = 1 + 0.05 * Math.cos(Math.atan2(z, x) * 12) * d; q.setXYZ(i, x * w, q.getY(i) + 0.03 * Math.cos(Math.atan2(z, x) * 12) * d, z * w); } p.computeVertexNormals(); const A = C(col), B = C('#fff3e4'); b.add('shine', p, '', {}, (c, x, yy, z) => c.copy(A).lerp(B, 0.5 + 0.5 * Math.cos(Math.atan2(z, x) * 12))); };
    b.add('solid', lathe([[0.62, -0.15], [0.5, 0.04], [0.2, 0.12], [0.14, 0.4], [0.12, 1.2], [0, 1.25]], 26), '#dcc9b4'); bowl(0.92, 0.46, 0.3, '#ffa99a'); bowl(0.58, 0.95, 0.22, '#ffc3a0'); bowl(0.3, 1.32, 0.15, '#ffd9b0');
    for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; b.add('glass', pebbleGlass(1, 0.7, 0.9, i), GLASSES[i % 5], { s: 0.09, x: Math.cos(a) * 0.6, y: 0.44, z: Math.sin(a) * 0.6 }); }
    const water = (r, y) => b.add('glass', new THREE.CircleGeometry(r, 30), '#8fe8ff', { rx: -PI / 2, y }); water(0.74, 0.43); water(0.45, 0.92); b.add('glow', ball(0.12, 20, 14), '#fff2fb', { y: 1.42 });
  } },
};
const KIND_IDX = ['shell', 'glass', 'pearl'];

// ---- dressing the diving bell. Built in the bell's own space: the door faces +z
const bellR = y => { const p = [[2.85, 0.35], [2.58, 1.0], [2.38, 1.9], [2.15, 2.8], [1.75, 3.55], [1.15, 4.05]]; for (let i = 1; i < p.length; i++) if (y <= p[i][1]) return lerp(p[i - 1][0], p[i][0], (y - p[i - 1][1]) / (p[i][1] - p[i - 1][1])); return 1.1; };
const BELL = {
  wreath: { name: 'Door wreath', cost: [3, 0, 0], make(b) { for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; b.add('shine', scallop(6), '', { s: 0.13, rz: -a, x: Math.sin(a) * 0.23, y: 0.26 + Math.cos(a) * 0.23, z: 2.97 }, shellFn(i % 4)); } b.add('glass', starGeo(0.07, 0.03), GLASSES[3], { y: 0.54, z: 3.02 }); } },
  trim: { name: 'Shell trim', cost: [6, 0, 0], icon(b) { for (let i = 0; i < 4; i++) b.add('shine', scallop(7), '', { s: 0.3, x: (i - 1.5) * 0.5, ry: (i - 1.5) * 0.25, z: -Math.abs(i - 1.5) * 0.1 }, shellFn(i % 2 ? 3 : 0)); }, make(b) { for (let i = 0; i < 30; i++) { const a = i / 30 * TAU; if (Math.abs(angDiff(a, 0)) < 0.34) continue; b.add('shine', scallop(7), '', { s: 0.3, rx: -0.3, ry: a, x: Math.sin(a) * 2.98, y: 0.26, z: Math.cos(a) * 2.98 }, shellFn(i % 2 ? 3 : 0)); } } },
  boxes: { name: 'Window boxes', cost: [2, 2, 0], icon(b) { this.make(b, 1); }, make(b, only) {
    for (let i = 0; i < 6; i++) { if (only !== undefined && i !== only) continue; const a = i / 6 * TAU + PI / 6; const put = (f, g, c, x, y, z, fn) => { g.translate(x, 0, 0); b.add(f, g, c, { ry: a, x: Math.sin(a) * z, y, z: Math.cos(a) * z }, fn); };
      put('solid', new THREE.BoxGeometry(0.86, 0.2, 0.24, 6), WOOD, 0, 1.52, 2.62); for (let k = 0; k < 7; k++) { const x = (k - 3) * 0.12, h = 0.1 + (k * 7 % 3) * 0.05; put(k % 3 === 1 ? 'glass' : 'shine', ball(0.085, 12, 9), k % 3 === 1 ? GLASSES[(k + i) % 5] : ['#ff8fb0', '#ffd166', '#b18cff', '#7fdca0'][(k + i) % 4], x, 1.6 + h, 2.62 + (k % 2) * 0.05); }
      const s = scallop(7); s.scale(0.15, 0.15, 0.15); put('shine', s, '', 0, 1.44, 2.76, shellFn(0)); }
  } },
  lights: { name: 'Fairy lights', cost: [0, 6, 0], icon(b) { this.make(b, 1); }, make(b, only) {
    const N = 8; for (let s = 0; s < N; s++) { if (only !== undefined && s !== 0 && s !== 7) continue; const pts = []; for (let i = 0; i <= 12; i++) { const k = i / 12, a = (s + k) / N * TAU + PI / N, y = 3.35 - 0.62 * 4 * k * (1 - k), r = bellR(y) + 0.07; pts.push(new V3(Math.sin(a) * r, y, Math.cos(a) * r)); if (i % 3 === 1 || i === 0) { const g = ball(0.075, 10, 8); g.scale(1, 1.25, 1); b.add('glow', g, GLASSES[(s + i) % 5], { x: Math.sin(a) * (r + 0.03), y: y - 0.08, z: Math.cos(a) * (r + 0.03) }); } } b.add('solid', tubeVar(pts, () => 0.014, 5), WOOD2); }
  } },
  star: { name: 'Rooftop star', cost: [0, 3, 1], make: b => b.add('brass', tubeVar([new V3(0, 4.2, 0), new V3(0, 4.95, 0)], () => 0.035, 8)).add('brass', ball(0.1), '', { y: 4.36 }).add('glow', starGeo(0.4, 0.12), '#ffe08a', { y: 5.3 }) },
};
const PAINTS = { // three tones each: the paint, the worn patches and the shaded foot
  copper: { name: 'Old copper', cost: [0, 0, 0], tones: ['#c47a4d', '#5fb3a1', '#8a4f31'], em: '#54301f' },
  coral: { name: 'Coral pink', cost: [2, 1, 0], tones: ['#ff9a9a', '#ffd0bc', '#d0607c'], em: '#7a3036' },
  lagoon: { name: 'Lagoon blue', cost: [2, 1, 0], tones: ['#4fb8d8', '#a5ecdc', '#2a6fa8'], em: '#0f4a63' },
  butter: { name: 'Butter yellow', cost: [2, 1, 0], tones: ['#ffd275', '#fff0b8', '#d89448'], em: '#6e4c14' },
  lilac: { name: 'Lilac', cost: [2, 1, 0], tones: ['#b79cf0', '#eec8ff', '#7a5fc0'], em: '#43307a' },
};
function paintBell(k) {
  const [a, b, d] = PAINTS[k].tones.map(C), bell = home.bell;
  vcolor(bell.geometry, (c, x, y, z) => { const n = fbm(x * 0.9 + 3, z * 0.9 + y * 0.8); c.copy(a).lerp(b, smooth(0.5, 0.75, n) * 0.85).lerp(d, smooth(0.7, 0, y) * 0.4); });
  bell.material.emissive.set(PAINTS[k].em); bell.material.metalness = k === 'copper' ? 0.6 : 0.08;
}
const decorGeo = {}; // built the first time each is needed
const partsOf = (table, k) => decorGeo[k] ||= (() => { const b = new Bits(); table[k].make(b); return b.done(); })();
function decorModel(table, k) { const g = new THREE.Group(), p = partsOf(table, k); for (const f in p) mk(p[f], DM[f], 0, 0, 0, g, f !== 'glass' && f !== 'glow'); return g; }
function iconModel(table, k) { const d = table[k]; if (!d.icon) return decorModel(table, k); const b = new Bits(), g = new THREE.Group(); d.icon(b); const p = b.done(); for (const f in p) mk(p[f], DM[f], 0, 0, 0, g, false); return g; }
