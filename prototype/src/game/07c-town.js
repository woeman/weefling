// ---------------------------------------------------------------- Tidewick: a small village that went to sleep under the sea
// Built the first time it is visited, around its own middle, then moved out to TOWN_X. Nearly everything is a few merged meshes
// sharing one material, which is pale until the nearest lamp is lit. The lamps drive it through SEA.uRest and SEA.uPC,
// the same six slots the reef's patches use, because only one of the two places is ever drawn.
const townMats = {};
function townMat(kind = 'wall') {
  if (townMats[kind]) return townMats[kind];
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: kind === 'ground' ? 0.92 : 0.7, side: kind === 'wall' ? THREE.DoubleSide : THREE.FrontSide });
  causticify(m, {
    k: 0.75, key: 'town', uniforms: { uRest: SEA.uRest, uPC: SEA.uPC },
    vHead: 'attribute float aGlow; uniform float uRest[6]; uniform vec2 uPC[6]; varying float vGrow; varying float vGl; varying float vWarm;\n',
    vBegin: `{ vec4 lp = vec4(transformed, 1.0);
      #ifdef USE_INSTANCING
        lp = instanceMatrix * lp;
      #endif
      lp = modelMatrix * lp; lp.x -= ${TOWN_X.toFixed(1)}; vGrow = 0.0; vWarm = 0.0; vGl = aGlow;
      for (int i = 0; i < 6; i++) { float d = distance(lp.xz, uPC[i]); vGrow = max(vGrow, clamp((uRest[i] - d) / 4.0, 0.0, 1.0)); vWarm += step(0.5, uRest[i]) * exp(-(d * d + max(lp.y - 3.0, 0.0) * 6.0) / 26.0); } }`,
    fHead: 'varying float vGrow; varying float vGl; varying float vWarm;\n',
    fReplace: [['#include <color_fragment>', `vec3 vivid = vColor.rgb; float lum = dot(vivid, vec3(0.3, 0.59, 0.11));
        vec3 pale = mix(mix(vec3(lum), vec3(0.50, 0.60, 0.64), 0.6), vec3(0.10, 0.20, 0.27), clamp(vGl, 0.0, 1.0));
        diffuseColor.rgb *= mix(pale, vivid, vGrow);`],
      ['#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        totalEmissiveRadiance += vivid * vGl * vGrow * (0.35 + uNight * 0.6);
        totalEmissiveRadiance += diffuseColor.rgb * vec3(1.0, 0.62, 0.3) * min(vWarm, 1.2) * uNight * 0.42;`]]
  });
  if (kind === 'ground') m.userData.sand = true;
  if (kind === 'wall') m.userData.near = true; // a wall or string right against the camera dissolves away
  return townMats[kind] = m;
}
// A pile of coloured pieces that ends up as one mesh. glow above 0 marks a lamp or window.
class Pieces {
  constructor() { this.l = []; }
  add(g, col, glow = 0) {
    strip(g); const c0 = typeof col === 'function' ? null : C(col);
    vcolor(g, c0 ? c => c.copy(c0) : col); g.setAttribute('aGlow', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count).fill(glow), 1));
    this.l.push(g); return g;
  }
  box(w, h, d, x, y, z, col, rz = 0, ry = 0) { const g = new THREE.BoxGeometry(w, h, d); if (rz) g.rotateZ(rz); if (ry) g.rotateY(ry); g.translate(x, y, z); return this.add(g, col); }
  ball(r, x, y, z, col, glow = 0, sy = 1) { return this.add(sph(r, x, y, z, 1, sy, 1, 10, 8), col, glow); }
  geo() { return mergeGeometries(this.l, false); }
}
const moveGeo = (g, fn) => { const p = g.attributes.position, v = new V3(); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); fn(v); p.setXYZ(i, v.x, v.y, v.z); } return g; };

// ---- cottages
const GLOW = '#ffc76a', TIMBER = '#8a5a3c';
function porthole(P, x, y, z, ry, r, trim, R, sill = true) {
  const put = g => { g.rotateY(ry); g.translate(x, y, z); return g; };
  const c = new THREE.CircleGeometry(r, 18); c.translate(0, 0, 0.05); P.add(put(c), GLOW, 1);
  P.add(put(new THREE.TorusGeometry(r * 1.06, r * 0.17, 7, 20)), trim);
  const a = new THREE.BoxGeometry(r * 2, 0.045, 0.05); a.translate(0, 0, 0.07); P.add(put(a), trim); const b = new THREE.BoxGeometry(0.045, r * 2, 0.05); b.translate(0, 0, 0.07); P.add(put(b), trim);
  if (!sill) return;
  const s = new THREE.BoxGeometry(r * 2.5, 0.16, 0.3); s.translate(0, -r * 1.35, 0.15); P.add(put(s), TIMBER);
  const pick = ['#ff6f91', '#ffb347', '#c98bff', '#ff8fc4', '#ffe066'], col = pick[Math.floor(R() * pick.length)];
  for (let i = 0; i < 5; i++) P.add(put(sph(0.1 + R() * 0.05, (i - 2) * r * 0.48, -r * 1.35 + 0.15, 0.17 + (R() - 0.5) * 0.08, 1, 1, 1, 8, 6)), i % 2 ? col : '#6fbf73');
}
function door(P, x, y, z, col, trim) {
  const w = 0.98, h = 1.25, slab = new THREE.PlaneGeometry(w, h); slab.translate(x, y + h / 2, z + 0.06); P.add(slab, col);
  const top = new THREE.CircleGeometry(w / 2, 16, 0, PI); top.translate(x, y + h, z + 0.06); P.add(top, col);
  const arch = new THREE.TorusGeometry(w / 2 + 0.05, 0.09, 7, 16, PI); arch.translate(x, y + h, z + 0.05); P.add(arch, trim);
  for (const s of [-1, 1]) P.box(0.18, h, 0.18, x + s * (w / 2 + 0.05), y + h / 2, z + 0.05, trim);
  const win = new THREE.CircleGeometry(0.17, 14); win.translate(x, y + h, z + 0.08); P.add(win, GLOW, 1); P.ball(0.055, x + 0.3, y + 0.72, z + 0.1, '#ffd98a');
  P.box(1.5, 0.16, 0.7, x, y + 0.02, z + 0.35, '#c9bfae'); // step
}
// rows of scalloped tiles down one side of a roof. at(k, u): point k of the way down, u along
function tiles(P, rows, len, at, col, R) {
  const base = C(col), n = Math.max(4, Math.round(len / 0.55)), S = 4;
  for (let r = 0; r < rows; r++) {
    const pos = [], idx = [], cols = [];
    for (let i = 0; i <= n * S; i++) {
      const u = i / (n * S), w = ((i + (r % 2) * S / 2) % S) / S, sc = Math.sqrt(Math.max(0, 1 - Math.pow(w * 2 - 1, 2))), a = at(Math.max(0, r - 0.12) / rows, u, 0.02), b = at((r + 1.02 + sc * 0.32) / rows, u, 0.14);
      pos.push(a.x, a.y, a.z, b.x, b.y, b.z);
    }
    for (let i = 0; i < n * S; i++) idx.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
    const nn = g.attributes.normal; for (let i = 0; i < nn.count; i++) if (nn.getY(i) < 0) nn.setXYZ(i, -nn.getX(i), -nn.getY(i), -nn.getZ(i));
    P.add(g, base); const ca = g.attributes.color; for (let i = 0; i < ca.count; i++) { const k = 0.78 + 0.3 * hash2(Math.floor((i >> 1) / S + (r % 2) * 0.5), r * 7 + n) + (i % 2 ? 0.1 : -0.12); ca.setXYZ(i, base.r * k, base.g * k, base.b * k); }
  }
}
function cottage(o, out) {
  const P = new Pieces(), R = rng(o.seed * 7919 + 3), { w, d, h } = o, rh = o.rh || w * 0.62, trim = o.trim || '#f6ead0', wall = C(o.wall), foot = C('#8f9f95'), stain = C('#e79aa8');
  const body = new THREE.BoxGeometry(w, h, d, 6, 6, 6);
  moveGeo(body, v => { const u = v.x / (w / 2), q = v.z / (d / 2), k = 1 - 0.05 * u * u * q * q, b = 1 + 0.07 * smooth(h * 0.1, -h / 2, v.y); v.x *= k * b; v.z *= k * b; }); body.translate(0, h / 2, 0); body.computeVertexNormals();
  P.add(body, (c, x, y, z) => { c.copy(wall).multiplyScalar(0.92 + 0.14 * noise3(x * 2, y * 2, z * 2)); c.lerp(foot, smooth(0.9, 0, y + noise3(x * 1.5, 0, z * 1.5) * 0.6) * 0.7); if (noise3(x * 0.9 + 4, y * 0.9, z * 0.9) > 0.6) c.lerp(stain, 0.35); });
  const e = w / 2 + 0.38, gable = new THREE.Shape(); gable.moveTo(-w / 2, 0); gable.lineTo(w / 2, 0); gable.quadraticCurveTo(w * 0.15, rh * 0.26, 0, rh * 0.94); gable.quadraticCurveTo(-w * 0.15, rh * 0.26, -w / 2, 0);
  const gg = new THREE.ExtrudeGeometry(gable, { depth: d * 0.98, bevelEnabled: false, curveSegments: 6 }); gg.translate(0, h, -d * 0.49); P.add(gg, c => c.copy(wall).multiplyScalar(1.02));
  const L = d + 0.8, side = s => (k, u, lift) => { const x = e * k, y = h + rh * (1 - k) - Math.sin(PI * Math.min(1, k)) * rh * 0.16 - (k > 0.9 ? (k - 0.9) * 0.4 : 0); return new V3(s * (x + lift * 0.55), y + 0.06 + lift * 0.8, (u - 0.5) * L); };
  for (const s of [-1, 1]) tiles(P, 6, L, side(s), o.roof, R);
  for (const s of [-1, 1]) for (const f of [-1, 1]) { const pts = []; for (let i = 0; i <= 6; i++) { const p = side(s)(i / 6, 0.5 + f * 0.5, 0.03); pts.push(p); } P.add(tubeVar(pts, () => 0.085, 6), trim); } // barge boards
  const ridge = []; for (let i = 0; i <= 8; i++) ridge.push(sph(0.13, 0, h + rh + 0.1, (i / 8 - 0.5) * L, 1, 0.9, 1.5, 8, 6)); P.add(merge(ridge), o.roof); P.ball(0.17, 0, h + rh + 0.24, L / 2, '#ffd98a');
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) P.box(0.2, h, 0.2, sx * w * 0.49, h / 2, sz * d * 0.49, o.beam || TIMBER);
  const two = h > 3; if (two) { P.box(w + 0.16, 0.18, d + 0.16, 0, h * 0.5, 0, o.beam || TIMBER); }
  P.box(w + 0.16, 0.16, d + 0.16, 0, h - 0.04, 0, o.beam || TIMBER);
  const f = d / 2, dx = o.door === undefined ? (R() < 0.5 ? -1 : 1) * w * 0.22 : o.door; door(P, dx, 0.05, f * 1.07 + 0.02, o.paint, trim);
  porthole(P, dx > 0 ? -w * 0.24 : w * 0.24, 1.25, f, 0, 0.34, trim, R);
  if (two) for (const s of [-1, 1]) porthole(P, s * w * 0.24, h * 0.5 + 1.0, f, 0, 0.31, trim, R, s === 1);
  porthole(P, 0, h + rh * 0.34, f * 0.98, 0, 0.23, trim, R, false);
  for (const s of [-1, 1]) { porthole(P, s * w / 2, 1.3, (R() - 0.5) * d * 0.4, s * PI / 2, 0.33, trim, R); if (two) porthole(P, s * w / 2, h * 0.5 + 1.0, (R() - 0.5) * d * 0.4, s * PI / 2, 0.29, trim, R, false); }
  porthole(P, 0, h * 0.5 + 0.5, -f, PI, 0.32, trim, R, false);
  P.add(tubeVar([new V3(dx + 0.85, 1.75, f), new V3(dx + 0.87, 1.98, f + 0.22), new V3(dx + 0.87, 1.88, f + 0.42)], () => 0.03, 5), '#40584f'); P.ball(0.14, dx + 0.87, 1.68, f + 0.42, '#ffd27a', 1.5, 1.2); // door lantern
  const cx = w * 0.27 * (R() < 0.5 ? -1 : 1), cz = -d * 0.22, cy = h + rh * 0.5; P.add(tubeVar([new V3(cx, cy, cz), new V3(cx, cy + 0.9, cz), new V3(cx * 1.12, cy + 1.35, cz)], () => 0.17, 10), '#c07a55'); P.add(tubeVar([new V3(cx * 1.12, cy + 1.3, cz), new V3(cx * 1.14, cy + 1.5, cz)], () => 0.25, 10), '#8f5a42');
  finishHouse(o, P, R, out, new V3(cx * 1.14, cy + 1.7, cz), k => side(k < 0 ? -1 : 1)(0.15 + R() * 0.6, R(), 0.1));
}
function finishHouse(o, P, R, out, chimney, roofSpot) {
  let y = groundH(o.x, o.z); for (const [u, v] of [[-0.5, 0.5], [0.5, 0.5], [0, 0.75], [-0.5, -0.5], [0.5, -0.5]]) y = Math.max(y, groundH(o.x + (u * Math.cos(o.ry) * o.w + v * Math.sin(o.ry) * o.d), o.z + (-u * Math.sin(o.ry) * o.w + v * Math.cos(o.ry) * o.d))); y -= 0.05;
  if (o.d !== o.w || o.beam) P.box(o.w + 0.3, 2.4, o.d + 0.3, 0, -1.17, 0, '#a9a79c');
  const lean = (R() - 0.5) * 0.09, tw = (R() - 0.5) * 0.05, m = new THREE.Matrix4().makeRotationY(o.ry).setPosition(o.x, y, o.z);
  const bend = v => { const k = v.y; v.x += Math.sin(k * 0.55 + o.seed) * 0.07 + lean * k; v.z += tw * k; return v; };
  for (const g of P.l) { moveGeo(g, bend); g.applyMatrix4(m); out.P.l.push(g); }
  for (const v of [].concat(chimney || [])) out.chimneys.push(bend(v.clone()).applyMatrix4(m));
  if (!o.far) { out.solid.push({ x: o.x, z: o.z, ry: o.ry, w: o.w / 2 + 0.55, d: o.d / 2 + 0.55, y: y + o.h + 1.6 }); hBox(o, out.walls); }
  if (roofSpot) for (let i = 0; i < Math.round(9 * DETAIL) + 2; i++) { const p = bend(roofSpot(R() - 0.5)).applyMatrix4(m); out.gd.add(p.x, p.y - 0.08, p.z, 0.28 + R() * R() * 0.65); }
}
// round pebbles of collision along a house's walls, so the diver slides past corners instead of bumping into a circle
function hBox(o, list) {
  const r = Math.min(o.w, o.d) * 0.42, nx = Math.max(1, Math.ceil(o.w / r / 1.5)), nz = Math.max(1, Math.ceil(o.d / r / 1.5)), c = Math.cos(o.ry), s = Math.sin(o.ry);
  for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) { const u = nx > 1 ? (i / (nx - 1) - 0.5) * (o.w - r * 1.7) : 0, v = nz > 1 ? (j / (nz - 1) - 0.5) * (o.d - r * 1.7) : 0; list.push({ x: o.x + u * c + v * s, z: o.z - u * s + v * c, r }); }
}
// a cottage in a great lost teapot, which still steams a little
function teapotHouse(o, out) {
  const P = new Pieces(), R = rng(o.seed * 31 + 5), r = o.w / 2, k = r / 2.2, a = C(o.wall), b = C(o.roof), gold = C('#e8b85a'), prof = [[0, 0.1], [1.25, 0.1], [1.4, 0.22], [1.9, 0.75], [2.18, 1.5], [2.12, 2.3], [1.7, 3.0], [1.2, 3.35], [1.12, 3.45], [1.2, 3.55], [0.95, 3.85], [0.5, 4.08], [0.18, 4.16], [0.14, 4.3], [0.3, 4.44], [0.32, 4.6], [0.16, 4.76], [0, 4.78]];
  const g = new THREE.LatheGeometry(prof.map(([x, y]) => new THREE.Vector2(x * k, y * k)), 44);
  P.add(g, (c, x, y, z) => { const h = y / k, an = Math.atan2(x, z); c.copy(a); if (h > 2.25 && h < 2.95) { c.copy(b); if (Math.pow(Math.sin(an * 6), 2) + Math.pow((h - 2.6) * 3.4, 2) < 0.42) c.copy(a); } if (Math.abs(h - 2.22) < 0.09 || Math.abs(h - 3.0) < 0.09 || Math.abs(h - 3.45) < 0.12 || h > 4.25) c.copy(gold); if (h > 3.55 && h < 4.2) c.copy(b); });
  const sp = [[2.0, 1.2], [2.9, 1.5], [3.25, 2.3], [3.5, 3.0], [3.95, 3.35]].map(([x, y]) => new V3(x * k, y * k, 0)); P.add(tubeVar(sp, t => (0.62 - t * 0.36) * k, 14), (c, x) => c.copy(x > 3.75 * k ? gold : a));
  const ha = []; for (let i = 0; i <= 12; i++) { const t = i / 12 * PI; ha.push(new V3(-(1.85 + Math.sin(t) * 1.45) * k, (2.95 - i / 12 * 2.0) * k + Math.sin(t) * 0.3 * k, 0)); } P.add(tubeVar(ha, () => 0.24 * k, 12), o.roof);
  const f = r * 0.9; const hood = new THREE.CylinderGeometry(0.72, 0.72, 0.9, 18); hood.rotateX(PI / 2); hood.scale(1, 1.0, 1); hood.translate(0, 1.27, f - 0.4); P.add(hood, o.wall); P.box(1.42, 1.3, 0.9, 0, 0.62, f - 0.4, o.wall); door(P, 0, 0.05, f + 0.05, o.paint, '#e8b85a');
  for (const an of [-0.92, 0.92]) porthole(P, Math.sin(an) * r * 0.985, 1.62 * k, Math.cos(an) * r * 0.985, an, 0.34, '#e8b85a', R); porthole(P, 0, 1.6 * k, -r * 0.985, PI, 0.34, '#e8b85a', R, false);
  finishHouse({ ...o, d: o.w }, P, R, out, new V3(4.05 * k, 3.55 * k, 0), null);
}
// and one in a giant's old brass diving helmet
function helmetHouse(o, out) {
  const P = new Pieces(), R = rng(o.seed * 13 + 9), r = o.w / 2, cy = 1.2 + r * 0.86, br = C('#e2aa4c'), pat = C('#6fc0a8'), dk = '#b27a3a';
  const g = new THREE.SphereGeometry(r, 40, 28); g.translate(0, cy, 0); P.add(g, (c, x, y, z) => { c.copy(br).multiplyScalar(0.92 + 0.12 * noise3(x * 1.4, y * 1.4, z * 1.4)); if (noise3(x * 0.8 + 7, y * 0.8, z * 0.8) > 0.56) c.lerp(pat, 0.7); });
  const co = new THREE.LatheGeometry([[r * 1.12, 0], [r * 1.14, 0.5], [r * 1.0, 1.05], [r * 0.8, 1.5]].map(([x, y]) => new THREE.Vector2(x, y)), 40); P.add(co, '#cf9440'); P.add(new THREE.TorusGeometry(r * 0.86, 0.15, 10, 40).rotateX(PI / 2).translate(0, 1.42, 0), dk);
  for (let i = 0; i < 16; i++) { const a = (i + 0.5) / 16 * TAU; P.ball(0.1, Math.sin(a) * r * 1.13, 0.62, Math.cos(a) * r * 1.13, '#ffdc8e'); }
  const big = (an, up, q) => { const n = new V3(Math.sin(an) * Math.cos(up), Math.sin(up), Math.cos(an) * Math.cos(up)), T = h => { h.rotateX(-up); h.rotateY(an); h.translate(n.x * r * 0.97, cy + n.y * r * 0.97, n.z * r * 0.97); return h; }; P.add(T(new THREE.CylinderGeometry(q * 1.12, q * 1.2, 0.4, 28, 1, true).rotateX(PI / 2)), dk); P.add(T(new THREE.CircleGeometry(q, 28).translate(0, 0, 0.12)), GLOW, 1); P.add(T(new THREE.TorusGeometry(q * 1.1, q * 0.16, 10, 30).translate(0, 0, 0.2)), '#ffd27a'); for (const s of [-0.34, 0.34]) P.add(T(new THREE.BoxGeometry(0.07, q * 1.9, 0.07).translate(s * q * 1.3, 0, 0.2)), dk); };
  big(0, 0.12, r * 0.42); big(1.45, 0.08, r * 0.3); big(-1.45, 0.08, r * 0.3); big(0, 1.05, r * 0.22);
  const f = r * 1.14; P.box(1.5, 1.35, 0.7, 0, 0.6, f - 0.32, '#cf9440'); const hood = new THREE.CylinderGeometry(0.75, 0.75, 0.7, 18); hood.rotateX(PI / 2); hood.translate(0, 1.27, f - 0.32); P.add(hood, '#cf9440'); door(P, 0, 0.05, f + 0.03, o.paint, '#ffdc8e');
  const v = new V3(0.7, cy + r * 1.1, -0.7); P.add(tubeVar([new V3(0.55, cy + r * 0.8, -0.55), new V3(0.68, cy + r * 1.02, -0.68), v], () => 0.2, 10), dk);
  finishHouse({ ...o, d: o.w }, P, R, out, v.clone().setY(v.y + 0.3), null);
}
// an old rowing boat turned upside down, with a door in its bow
function boatShape(L, W, D) {
  const n = 18, m = 10, pos = [], idx = [];
  for (let i = 0; i <= n; i++) for (let j = 0; j <= m; j++) { const u = i / n * 2 - 1, a = j / m * PI, f = Math.pow(Math.max(0, 1 - Math.pow(Math.abs(u), 2.4)), 0.6), sheer = u * u * D * 0.35; pos.push(Math.cos(a) * W * f, -Math.pow(Math.sin(a), 0.75) * D * (0.35 + 0.65 * f) + sheer, u * L); }
  for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const a = i * (m + 1) + j, b = a + m + 1; idx.push(a, a + 1, b, b, a + 1, b + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
const plankCol = (a, b) => { const A = C(a), B = C(b); return (c, x, y) => { c.copy(A).multiplyScalar(0.85 + 0.15 * Math.sign(Math.sin(y * 17))); if (y > -0.12) c.copy(B); }; };
function boatHouse(o, out) {
  const P = new Pieces(), R = rng(o.seed * 17 + 1), g = boatShape(o.d * 0.62, o.w * 0.62, o.h * 0.8); g.rotateZ(PI); g.translate(0, 2.0, 0);
  P.add(g, (c, x, y) => c.set(o.roof).multiplyScalar(0.8 + 0.2 * Math.sign(Math.sin(y * 11))));
  const wall = new THREE.BoxGeometry(o.w, 2.3, o.d, 3, 3, 3); wall.translate(0, 1.15, 0); P.add(wall, o.wall); for (let i = 0; i < 5; i++) for (const s of [-1, 1]) P.box(0.14, 2.3, 0.14, s * o.w / 2, 1.15, (i / 4 - 0.5) * o.d, TIMBER);
  door(P, 0, 0.05, o.d / 2 + 0.04, o.paint, '#f6ead0'); for (const s of [-1, 1]) { porthole(P, s * o.w * 0.34, 1.2, o.d / 2, 0, 0.26, '#f6ead0', R, false); for (const z of [-0.25, 0.25]) porthole(P, s * o.w / 2, 1.15, z * o.d, s * PI / 2, 0.3, '#f6ead0', R); }
  finishHouse(o, P, R, out, null, k => new V3(k * o.w * 0.5, 2.0 + o.h * 0.74 - Math.abs(k) * 0.9, (R() - 0.5) * o.d * 0.8));
}

const COTTAGES = [
  { x: -6.9, z: 20.6, ry: PI / 2, w: 3.7, d: 3.6, h: 2.5, wall: '#f7d9a8', roof: '#e0674a', paint: '#2f8f8a' },
  { x: 7.4, z: 21.2, ry: -PI / 2, w: 3.8, d: 3.6, h: 3.9, wall: '#bfe3dc', roof: '#3f7fa8', paint: '#e8745a' },
  { x: -6.9, z: 14.6, ry: PI / 2 + 0.06, w: 4, d: 3.7, h: 4.1, wall: '#f3b9a4', roof: '#4a9a92', paint: '#f0b64a' },
  { x: 8.0, z: 14.4, ry: -PI / 2 - 0.05, w: 4, d: 3.8, h: 2.7, wall: '#fbeec9', roof: '#d9606f', paint: '#3a6fa0' },
  { x: 11.6, z: 9.6, ry: -2.45, w: 3.8, d: 3.6, h: 4.2, wall: '#cfd4f2', roof: '#7a63b8', paint: '#f0b64a' },
  { x: -10.8, z: 8.6, ry: 2.3, w: 3.8, d: 3.6, h: 2.6, wall: '#d6ecc0', roof: '#e58a3c', paint: '#7a63b8' },
  { x: 9.4, z: -7.2, ry: -0.95, w: 3.9, d: 3.7, h: 4.2, wall: '#ffd2b8', roof: '#2f8f96', paint: '#d9606f' },
  { x: -6.0, z: -11.8, ry: 0.35, w: 3.5, d: 3.4, h: 2.6, wall: '#fff0d2', roof: '#c9576a', paint: '#3a8fa0' },
  { x: -14.4, z: -6.2, ry: 0.55, w: 3.8, d: 3.6, h: 4.0, wall: '#b9dcee', roof: '#e0674a', paint: '#4a9a72' },
  { x: -16.6, z: -13.0, ry: 1.35, w: 3.7, d: 3.6, h: 2.7, wall: '#f6c6d4', roof: '#4f6fb0', paint: '#f0b64a' },
  { x: 8.2, z: -14.8, ry: -1.2, w: 3.5, d: 3.4, h: 2.7, wall: '#e9dcf4', roof: '#3f8f7a', paint: '#e8745a' },
  { x: -22.2, z: -1.6, ry: PI / 2, w: 4, d: 3.7, h: 4.1, wall: '#ffe2a6', roof: '#7a63b8', paint: '#2f8f8a' },
];
// a second row climbing the slopes behind, seen but never reached
const FAR_COTTAGES = [[-37, 13], [-38, -9], [-32, -24], [-19, -36], [18, -36], [31, -25], [38, -8], [37, 13], [29, 28], [-28, 28], [-15, 38], [15, 38]];

function buildTown() {
  const root = new THREE.Group(), R = rng(2024); root.position.x = TOWN_X;
  place.local = true;
  // the garden asks nearestPatch for its colours; here each coral belongs to its nearest lamp instead
  class LampGarden extends Garden { add(x, y, z, s, kind, n) { const was = CKINDS.map(k => this.l[k].length); super.add(x, y, z, s, kind, n); CKINDS.forEach((k, i) => { if (this.l[k].length > was[i]) this.l[k][was[i]].pi = nearestLamp(x, z); }); } }
  const gd = new LampGarden(808), out = { P: new Pieces(), gd, chimneys: [], solid: [], walls: [] }, P = out.P;
  // ---- the ground
  { const seg = PHONE ? 110 : 160, g = new THREE.PlaneGeometry(130, 130, seg, seg); g.rotateX(-PI / 2); moveGeo(g, v => { v.y = groundH(v.x, v.z); }); g.computeVertexNormals();
    const a = C('#f4e4c1'), b = C('#dcc293'), rock = C('#7f938f'), moss = C('#9aa96e'), path = C('#b39f86');
    vcolor(g, (c, x, y, z) => { const r = Math.hypot(x, z); c.copy(b).lerp(a, smooth(0.3, 0.72, fbm(x * 0.2 + 2, z * 0.2))).lerp(path, paved(x, z) * 0.75).lerp(rock, smooth(WORLD_R + 1, WORLD_R + 9, r) * 0.75).lerp(moss, smooth(WORLD_R - 6, WORLD_R + 6, r) * smooth(0.42, 0.62, fbm(x * 0.1 + 6, z * 0.1)) * 0.7); });
    const m = new THREE.Mesh(g, townMat('ground')); m.receiveShadow = true; root.add(m); }
  // ---- cobbles
  { const g = new THREE.SphereGeometry(0.5, PHONE ? 10 : 12, 3, 0, TAU, 0, PI / 2); moveGeo(g, v => { const k = Math.pow(Math.abs(v.x) * 2, 3) * Math.pow(Math.abs(v.z) * 2, 3); v.x *= 1 + k; v.z *= 1 + k; v.y *= 0.3; }); g.computeVertexNormals(); strip(g); vcolor(g, () => {}); g.setAttribute('aGlow', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count), 1));
    const l = [], st = PHONE ? 0.8 : 0.68; for (let i = -40; i <= 40; i++) for (let j = -40; j <= 40; j++) { const x = (i + (j % 2) * 0.5) * st + (R() - 0.5) * 0.14, z = j * st * 0.88 + (R() - 0.5) * 0.14; if (paved(x, z) > 0.55) l.push([x, z]); }
    const m = new THREE.InstancedMesh(g, townMat('stone'), l.length), d = new THREE.Object3D(), cs = ['#d8c8ae', '#c9b89f', '#e6d9c2', '#bfae9c', '#d9bfb0'].map(C), ring = C('#7fb8b4'), rose = C('#e39a86'), c = new THREE.Color(), q = new THREE.Quaternion(), n = new V3();
    l.forEach(([x, z], i) => { const r = Math.hypot(x, z), s = st * (0.98 + R() * 0.2); d.position.set(x, groundH(x, z) - 0.035, z); d.rotation.set(0, R() * TAU, 0); d.scale.set(s, 1, s * (0.9 + R() * 0.2)); d.quaternion.premultiply(q.setFromUnitVectors(UP, n.set(groundH(x - 0.3, z) - groundH(x + 0.3, z), 0.6, groundH(x, z - 0.3) - groundH(x, z + 0.3)).normalize())); d.updateMatrix(); m.setMatrixAt(i, d.matrix);
      c.copy(cs[Math.floor(R() * 5)]); if (Math.abs(r - 6.4) < 0.36) c.copy(ring); else if (r < 6 && Math.abs(Math.sin(Math.atan2(x, z) * 4)) < 0.17 + 0.3 * (1 - r / 6)) c.copy(rose); m.setColorAt(i, c.multiplyScalar(0.86 + R() * 0.2)); });
    m.receiveShadow = true; root.add(m); }
  // ---- houses
  COTTAGES.forEach((o, i) => cottage({ ...o, seed: i + 1 }, out));
  teapotHouse({ x: -18.8, z: 9.6, ry: 2.7, w: 4.3, h: 3.4, wall: '#fff4e2', roof: '#7fb8d8', paint: '#e8745a', seed: 40 }, out);
  helmetHouse({ x: 17.6, z: -5.6, ry: -0.6, w: 3.9, h: 3.6, paint: '#2f8f8a', seed: 41 }, out);
  boatHouse({ x: 20.8, z: 9.6, ry: -2.5, w: 3.4, d: 5, h: 3, wall: '#f2dfb8', roof: '#3f8fb0', paint: '#e8745a', seed: 42 }, out);
  const wallCols = ['#f3b9a4', '#bfe3dc', '#f7d9a8', '#cfd4f2', '#f6c6d4', '#d6ecc0'], roofCols = ['#e0674a', '#3f7fa8', '#7a63b8', '#4a9a92', '#d9606f'];
  FAR_COTTAGES.forEach(([x, z], i) => cottage({ x, z, ry: Math.atan2(-x, -z), w: 4.2, d: 4, h: i % 2 ? 4.4 : 3, wall: wallCols[i % 6], roof: roofCols[i % 5], paint: roofCols[(i + 2) % 5], seed: 60 + i, far: true }, out));
  // ---- the bell tower on its hill
  const tw = { x: 0, z: -22.5, r: 1.9 }, ty = groundH(tw.x, tw.z) - 0.3, tb = new THREE.CylinderGeometry(tw.r * 0.86, tw.r * 1.15, 9.5, 28, 14); tb.translate(tw.x, ty + 4.75, tw.z);
  const st1 = C('#f3e6cf'), st2 = C('#dba893'); P.add(tb, (c, x, y, z) => { const row = Math.floor((y - ty) / 0.68), a = Math.atan2(x - tw.x, z - tw.z) / TAU * 14 + (row % 2) * 0.5; c.copy(st1).lerp(st2, row % 4 === 3 ? 0.85 : 0).multiplyScalar(0.84 + 0.22 * hash2(Math.floor(a), row)); });
  for (const [y, r, h] of [[0.3, 2.5, 0.6], [9.4, 2.05, 0.4], [12.4, 2.05, 0.36]]) { const g = new THREE.CylinderGeometry(r * 0.96, r, h, 28); g.translate(tw.x, ty + y, tw.z); P.add(g, '#c98f6c'); }
  for (let i = 0; i < 6; i++) { const a = i / 6 * TAU + PI / 6, g = new THREE.CylinderGeometry(0.16, 0.2, 2.8, 10); g.translate(tw.x + Math.sin(a) * 1.6, ty + 10.9, tw.z + Math.cos(a) * 1.6); P.add(g, '#f6ead0'); }
  for (let r = 0; r < 1; r++) tiles(P, 9, 14, (k, u, lift) => { const a = u * TAU, q = 2.5 * k + lift * 0.6 + 0.02, y = 4.6 * (1 - k) - Math.sin(PI * Math.min(1, k)) * 0.55; return new V3(tw.x + Math.sin(a) * q, ty + 12.5 + y + lift * 0.5, tw.z + Math.cos(a) * q); }, '#2f9c98', R);
  P.ball(0.24, tw.x, ty + 17.3, tw.z, '#ffd98a'); P.add(tubeVar([new V3(tw.x, ty + 17.2, tw.z), new V3(tw.x, ty + 18.5, tw.z)], () => 0.04, 5), '#e2b04e');
  { const f = [sph(0.3, 0, 0, 0, 1.7, 0.9, 0.4, 14, 10), sph(0.2, -0.68, 0.12, 0, 0.9, 1.1, 0.3, 8, 6)]; const g = merge(f); g.rotateY(0.6); g.translate(tw.x, ty + 18.6, tw.z); P.add(g, '#ffcf6a'); } // a golden whale to show the current
  door(P, tw.x, ty + 0.3, tw.z + 2.12, '#2f8f8a', '#c98f6c'); porthole(P, tw.x, ty + 4.1, tw.z + 1.88, 0, 0.36, '#c98f6c', R);
  const face = new THREE.CircleGeometry(0.98, 32); face.translate(tw.x, ty + 7.4, tw.z + 1.86); P.add(face, '#fff1cf', 0.55); P.add(new THREE.TorusGeometry(1.0, 0.13, 8, 32).translate(tw.x, ty + 7.4, tw.z + 1.84), '#e2b04e');
  for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; P.ball(i % 3 ? 0.045 : 0.075, tw.x + Math.sin(a) * 0.8, ty + 7.4 + Math.cos(a) * 0.8, tw.z + 1.88, '#8a4f31'); }
  const hand = (l, w) => { const g = new THREE.BoxGeometry(w, l, 0.05); g.translate(0, l * 0.42, 0); const o = mk(g, M.brassDark, tw.x, ty + 7.4, tw.z + 1.93, root, false); return o; }, hands = [hand(0.5, 0.1), hand(0.76, 0.06)];
  const bell = new THREE.Group(); bell.position.set(tw.x, ty + 12.1, tw.z); root.add(bell);
  mk(new THREE.LatheGeometry([[0, 0], [0.2, -0.02], [0.42, -0.2], [0.52, -0.6], [0.62, -1.0], [0.86, -1.28], [0.82, -1.34], [0.5, -1.1]].map(([x, y]) => new THREE.Vector2(x, y)), 28), Object.assign(M.brass.clone(), { side: THREE.DoubleSide }), 0, 0, 0, bell, false); mk(new THREE.SphereGeometry(0.17, 12, 8), M.brassDark, 0, -1.35, 0, bell, false);
  out.walls.push({ x: tw.x, z: tw.z, r: 2.5 }); out.solid.push({ x: tw.x, z: tw.z, ry: 0, w: 2.6, d: 2.6, y: ty + 13 });
  // ---- lamps
  for (const l of LAMPS) {
    const y = groundH(l.x, l.z), iron = '#3f6a68', s = l.x > 0 ? -1 : 1, q = []; for (let i = 0; i <= 10; i++) { const a = i / 10 * PI * 1.05; q.push(new V3(l.x + s * (0.42 - Math.cos(a) * 0.42), y + 3.1 + Math.sin(a) * 0.5, l.z)); }
    P.add(tubeVar([new V3(l.x, y - 0.2, l.z), new V3(l.x, y + 1.6, l.z), ...q], t => 0.075 - t * 0.03, 8), iron); P.add(new THREE.CylinderGeometry(0.16, 0.3, 0.5, 12).translate(l.x, y + 0.2, l.z), iron); P.add(new THREE.TorusGeometry(0.1, 0.05, 6, 14).rotateX(PI / 2).translate(l.x, y + 1.7, l.z), '#e2b04e');
    const hx = l.x + s * 0.84, hy = y + 2.72; P.ball(0.26, hx, hy, l.z, '#ffcf73', 2.4, 1.2); P.add(new THREE.ConeGeometry(0.34, 0.26, 12).translate(hx, hy + 0.4, l.z), '#e2b04e'); P.add(new THREE.TorusGeometry(0.2, 0.05, 6, 14).rotateX(PI / 2).translate(hx, hy - 0.27, l.z), '#e2b04e');
    l.head = new V3(hx + TOWN_X, hy, l.z); out.walls.push({ x: l.x, z: l.z, r: 0.2 });
  }
  // ---- the bubble fountain
  { const lathe = pts => new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(x, y)), 36), y = groundH(0, 0); P.add(lathe([[0, 0.3], [1.55, 0.3], [1.62, 0.62], [1.95, 0.66], [2.0, 0.5], [1.86, 0.0]]).translate(0, y, 0), (c, x, yy) => c.set(yy < y + 0.4 && Math.hypot(x, 0) < 1.5 ? '#6fc7c9' : '#f0dcc4'));
    P.add(lathe([[0.32, 0.2], [0.2, 0.8], [0.24, 1.3], [0.85, 1.62], [0.95, 1.74], [0.8, 1.72], [0, 1.5]]).translate(0, y, 0), '#f3c9b4'); for (let i = 0; i < 10; i++) { const a = i / 10 * TAU; P.ball(0.13, Math.cos(a) * 1.8, y + 0.7, Math.sin(a) * 1.8, i % 2 ? '#ff9f8a' : '#8fd6cf'); }
    out.walls.push({ x: 0, z: 0, r: 1.8 }); }
  // ---- strings of little lanterns across the street and square
  const bulbs = ['#ffd27a', '#ff9f8a', '#9ff0e0', '#ffc3e6', '#cdbcff'];
  const garland = (a, b, sag) => { const n = 12, pts = []; for (let i = 0; i <= n; i++) { const t = i / n; pts.push(new V3(lerp(a[0], b[0], t), lerp(a[1], b[1], t) - Math.sin(t * PI) * sag, lerp(a[2], b[2], t))); } P.add(tubeVar(pts, () => 0.022, 4), '#4a5f66'); for (let i = 1; i < n; i++) P.ball(0.11, pts[i].x, pts[i].y - 0.13, pts[i].z, bulbs[(i + Math.round(a[2])) % 5 < 0 ? 0 : (i + Math.abs(Math.round(a[2]))) % 5], 1.7, 1.15); };
  const gy = groundH(0, 12);
  garland([-5.1, gy + 3.4, 20.8], [5.6, gy + 4.3, 21], 1.0); garland([-5.1, gy + 4.4, 15.4], [6.2, gy + 3.4, 15.2], 1.1); garland([-5.1, gy + 4.5, 13.6], [10.2, gy + 4.6, 8.4], 1.3);
  garland([-9.4, gy + 3.3, 7.4], [0, gy + 5.2, 0.4], 0.9); garland([10.2, gy + 4.6, 8.4], [0, gy + 5.2, 0.4], 1.1); garland([8.2, gy + 4.6, -5.9], [0, gy + 5.2, 0.4], 1.1); garland([-11.4, gy + 4.4, -4.6], [0, gy + 5.2, 0.4], 1.1);
  P.add(tubeVar([new V3(0, groundH(0, 0) + 1.5, 0), new V3(0, gy + 5.3, 0)], () => 0.05, 6), '#3f6a68'); P.ball(0.2, 0, gy + 5.4, 0, '#ffd98a', 1.5);
  // ---- market stalls, benches, crates and barrels
  const stall = (x, z, ry, c1, c2) => { const Q = new Pieces(); for (const sx of [-1, 1]) for (const sz of [-1, 1]) Q.box(0.1, 2.2, 0.1, sx * 1.1, 1.1, sz * 0.7, TIMBER); Q.box(2.4, 0.12, 1.3, 0, 0.92, 0, '#b98a5e'); Q.box(2.3, 0.7, 0.08, 0, 0.5, 0.62, '#d9b184');
    for (let i = 0; i < 8; i++) { const pts = [], w = 2.8 / 8, x0 = (i - 4) * w; for (let k = 0; k <= 5; k++) { const t = k / 5; pts.push(x0, 2.75 - t * t * 0.55, -1 + t * 2.05, x0 + w, 2.75 - t * t * 0.55, -1 + t * 2.05); } for (let k = 0; k <= 4; k++) { const a = k / 4 * PI; pts.push(x0 + w * k / 4, 2.2, 1.05, x0 + w * k / 4, 2.2 - 0.05 - Math.sin(a) * 0.2, 1.07); }
      const idx = []; for (let k = 0; k < 5; k++) { const q = k * 2; idx.push(q, q + 2, q + 1, q + 1, q + 2, q + 3); } for (let k = 0; k < 4; k++) { const q = 12 + k * 2; idx.push(q, q + 1, q + 2, q + 1, q + 3, q + 2); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3)); g.setIndex(idx); g.computeVertexNormals(); Q.add(g, i % 2 ? c1 : c2); }
    for (let i = 0; i < 9; i++) Q.ball(0.1 + R() * 0.07, (i / 8 - 0.5) * 2, 1.06, 0.15 + (R() - 0.5) * 0.6, ['#ff9f8a', '#ffe0b0', '#c9a8ff', '#8fd6cf', '#ffd34d'][i % 5], 0, 0.8); Q.ball(0.13, 0.95, 1.9, 0.72, '#ffd27a', 1.6);
    const m = new THREE.Matrix4().makeRotationY(ry).setPosition(x, groundH(x, z), z); Q.l.forEach(g => { g.applyMatrix4(m); P.l.push(g); }); out.walls.push({ x, z, r: 1.15 }); };
  stall(-13.8, 4.4, PI - 0.15, '#ff8f7a', '#fff3dc'); stall(-20.0, 4.4, 2.4, '#5fc2b8', '#fff3dc');
  const bench = (x, z, ry) => { const Q = new Pieces(); Q.box(1.7, 0.09, 0.5, 0, 0.46, 0, '#c98a5a'); Q.box(1.7, 0.36, 0.08, 0, 0.82, -0.24, '#c98a5a'); for (const s of [-1, 1]) Q.box(0.1, 0.46, 0.46, s * 0.68, 0.22, 0, '#3f6a68'); const m = new THREE.Matrix4().makeRotationY(ry).setPosition(x, groundH(x, z), z); Q.l.forEach(g => { g.applyMatrix4(m); P.l.push(g); }); out.walls.push({ x, z, r: 0.6 }); };
  bench(5.6, 5.0, -2.3); bench(-6.6, 0.0 - 4.2, 0.9); bench(3.6, -17.9, -0.5); bench(22.6, 0.4, 0.2);
  for (const [x, z, k] of [[14.2, 6.4, 0], [15, 7.1, 1], [18.6, -0.6, 0], [-11.8, 5.6, 1], [5.4, 17.6, 1], [-4.9, 11.8, 0], [-14.4, -10.0, 1]]) { const y = groundH(x, z); if (k) { const g = new THREE.CylinderGeometry(0.34, 0.34, 0.9, 14, 4); moveGeo(g, v => { const b = 1.22 - Math.pow(v.y / 0.45, 2) * 0.22; v.x *= b; v.z *= b; }); g.computeVertexNormals(); g.translate(x, y + 0.45, z); P.add(g, (c, X, Y) => c.set(Math.abs(Math.abs(Y - y - 0.45) - 0.22) < 0.03 ? '#4a5f66' : '#b27a4c')); } else { P.box(0.8, 0.7, 0.8, x, y + 0.35, z, '#c79a68', 0, 0.3); P.box(0.88, 0.1, 0.88, x, y + 0.66, z, '#9a6f45', 0, 0.3); } out.walls.push({ x, z, r: 0.45 }); }
  // ---- the jetty: a boardwalk, with posts and rope
  for (let i = 0; i < 24; i++) { const x = 17.6 + i * 0.5, y = groundH(x, 2.4) + 0.05; P.box(0.44, 0.1, 3.1 + R() * 0.2, x, y, 2.4, R() < 0.5 ? '#c79a6c' : '#b48659', 0, (R() - 0.5) * 0.04); }
  for (const s of [-1, 1]) for (let i = 0; i < 5; i++) { const x = 18.4 + i * 2.6, z = 2.4 + s * 1.75, y = groundH(x, z); P.add(new THREE.CylinderGeometry(0.13, 0.16, 1.5, 9).translate(x, y + 0.6, z), '#8a5a3c'); P.ball(0.17, x, y + 1.4, z, '#ffd98a', i % 2 ? 0 : 1.3); if (i) { const y0 = groundH(x - 2.6, z) + 1.1; P.add(tubeVar([0, 0.25, 0.5, 0.75, 1].map(t => new V3(x - 2.6 + t * 2.6, lerp(y0, y + 1.1, t) - Math.sin(t * PI) * 0.32, z)), () => 0.04, 5), '#e6d3a8'); } }
  // ---- rowing boats, moored like kites on long ropes
  const boats = [[-2.5, 10.4, 8.5, 0.5, '#e8745a'], [13, 9.2, -1.5, 1.9, '#4a9ac0'], [-14.5, 10.8, 13, -0.7, '#f0b64a'], [24, 6.4, 5.2, 1.4, '#5fae8a']].map(([x, y, z, ry, col], i) => {
    const Q = new Pieces(), g = boatShape(2.1, 0.92, 0.85); Q.add(g, plankCol(col, '#fff3dc')); for (const s of [-1, 1]) { const rim = []; for (let k = 0; k <= 14; k++) { const u = k / 7 - 1; rim.push(new V3(s * 0.94 * Math.pow(Math.max(0, 1 - Math.pow(Math.abs(u), 2.4)), 0.6), u * u * 0.3 + 0.02, u * 2.1)); } Q.add(tubeVar(rim, () => 0.06, 6), '#a8703f'); }
    for (const q of [-0.7, 0.6]) Q.box(1.6, 0.07, 0.34, 0, -0.16, q, '#c79a6c'); Q.ball(0.17, 0, -0.98, 1.2, '#ffd27a', 2, 1.2); Q.add(tubeVar([new V3(0, -0.3, 1.6), new V3(0, -0.8, 1.25)], () => 0.03, 5), '#e2b04e');
    const m = new THREE.Mesh(Q.geo(), townMat()); m.castShadow = !PHONE; m.position.set(x, y, z); m.rotation.y = ry; root.add(m);
    const gx = x + 1.6, gz = z + 1.2; const top = new V3(Math.sin(ry) * 2, 0.3, Math.cos(ry) * 2).add(m.position), pts = []; for (let k = 0; k <= 8; k++) { const t = k / 8; pts.push(new V3(lerp(gx, top.x, t) + Math.sin(t * PI) * 0.5, lerp(groundH(gx, gz), top.y, t), lerp(gz, top.z, t))); } P.add(tubeVar(pts, () => 0.03, 5), '#e6d3a8');
    return { m, y, ry, ph: i * 1.9 };
  });
  // ---- rock, coral, kelp and the big scenery behind
  const geos = [greatArch(-22, -39, 21, -42, 25, 3.4, 5)]; for (const [x, z, h, r] of [[-46, -30, 24, 6.5], [44, -36, 25, 6.5], [50, 8, 22, 6], [-52, 8, 23, 6], [30, 46, 20, 6], [-34, 44, 22, 6.5], [0, -60, 24, 8]]) geos.push(stack(x, z, h, r, R() * 80));
  root.add(rockGroup(geos, gd, 40, ['#2f5263', '#7d9a99', '#e0cfa2', '#d2738f', '#7fae62']));
  const clear = (x, z, r) => paved(x, z) < 0.02 && !out.walls.some(c => Math.hypot(x - c.x, z - c.z) < c.r + r) && Math.hypot(x, z) < WORLD_R + 1 && !(x > 16.5 && Math.abs(z - 2.4) < 2.6 + r), bs = [];
  for (let i = 0, n = 0; i < 500 && n < 26; i++) { const a = R() * TAU, r = 9 + Math.sqrt(R()) * 23, x = Math.cos(a) * r, z = Math.sin(a) * r, s = 0.5 + R() * 0.8; if (!clear(x, z, s + 0.5) || out.walls.some(c => c.rock && Math.hypot(x - c.x, z - c.z) < 3.4)) continue; const b = boulder(x, groundH(x, z) - s * 0.15, z, s, 0.62, R() * 90, 2); rockColours(b, ROCKPAL); bs.push(b); gd.onto(b, Math.round((8 + s * 6) * (PHONE ? 0.7 : 1)), 0.4, 0.95); out.walls.push({ x, z, r: s * 0.8, rock: 1 }); n++; }
  { const m = new THREE.Mesh(mergeGeometries(bs, false), ROCK); m.castShadow = !PHONE; m.receiveShadow = true; root.add(m); }
  for (let i = 0; i < 260 * DETAIL; i++) { const a = R() * TAU, r = 6 + Math.sqrt(R()) * 26, x = Math.cos(a) * r, z = Math.sin(a) * r; if (clear(x, z, 0.25)) gd.add(x, groundH(x, z) - 0.05, z, 0.3 + R() * 0.7); }
  for (let i = 0; i < 130 * DETAIL; i++) { const a = R() * TAU, d = 34 + R() * 15, x = Math.cos(a) * d, z = Math.sin(a) * d; gd.add(x, groundH(x, z) - 0.15, z, 1.3 + R() * R() * 3); }
  gd.build(root);
  buildTallKelp(root, ringSpots(R, Math.round(44 * DETAIL), 35, 47).concat([[-15.6, -17.4, 0.6], [-9.2, -17.4, 0.5], [-19.8, -9.4, 0.55], [-13, -20, 0.7], [13.5, -18, 0.6], [24, -8, 0.6], [-25, 6, 0.6], [14.6, 14.6, 0.6], [-13.5, 17, 0.6]]), ['#4d6b22', '#d9b63f', '#1c2205']);
  const shoals = buildShoals(root, [{ x: 0, y: 13.5, z: -16, r: 6.5, h: 3, n: 300, sp: 0.4, s: 1.1, c: '#ffffff' }, { x: 2, y: 6.6, z: 8, r: 8, h: 1.2, n: 170, sp: -0.45, s: 0.9, c: '#ffd98a' }]);
  // ---- the village itself, in four quarters so whatever is behind the camera is skipped
  for (let q = 0; q < 4; q++) {
    const l = P.l.filter(g => { g.boundingBox || g.computeBoundingBox(); const b = g.boundingBox, x = b.min.x + b.max.x, z = b.min.z + b.max.z; return (x > 0 ? 1 : 0) + (z > 0 ? 2 : 0) === q; });
    if (l.length) { const m = new THREE.Mesh(mergeGeometries(l, false), townMat()); m.castShadow = m.receiveShadow = true; root.add(m); }
  }
  buildGiantJellies(root, [{ x: -13, y: 15, z: -26, s: 4.4, c: '#3f8cff' }, { x: 14, y: 16, z: -30, s: 4.8, c: '#ff4fb8' }, { x: 25, y: 14, z: 10, s: 3.4, c: '#22d9d0' }, { x: -26, y: 15, z: 8, s: 4, c: '#8a5cff' }].map(j => ({ ...j, x: j.x + TOWN_X })));
  const rays = scene.children.find(o => o.material === raysM); if (rays) { const m = new THREE.Mesh(rays.geometry, raysM); m.frustumCulled = false; m.renderOrder = 5; root.add(m); }
  // ---- lamp halos, the seeds that wait above unlit lamps, and one real light that sits with whichever lamp is closest
  LAMPS.forEach(l => {
    const sp = (col, s) => { const h = new THREE.Sprite(new THREE.SpriteMaterial({ map: TEX.glow, color: col, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, opacity: 0 })); h.scale.setScalar(s); h.position.set(l.head.x - TOWN_X, l.head.y, l.head.z); root.add(h); return h; };
    l.halo = sp('#ffb75e', 3.4); l.seed = sp('#ffe9b8', 1.5); l.core = new THREE.Mesh(new THREE.SphereGeometry(0.12, 14, 10), new THREE.MeshBasicMaterial({ color: C('#fff3c8').multiplyScalar(3) })); root.add(l.core);
  });
  const light = new THREE.PointLight('#ffb968', 0, 13, 1.5); root.add(light); // one point light, like the one at home, so nothing has to recompile
  const whale = buildWhale(); root.add(whale.root);
  const crabs = [[-3.2, 3.4], [4.6, -2.6], [-15.4, -0.8], [13.6, 1.0], [1.6, 13.2]].map(([x, z], i) => { const c = buildCupCrab(i); root.add(c.root); return Object.assign(c, { hx: x, hz: z, x, z, tx: x, tz: z, wait: i, hide: 0, yaw: i }); });
  const wick = buildWick(); wick.root.traverse(o => { if (o.isMesh && !o.material.transparent) o.castShadow = true; }); scene.add(wick.root);
  place.local = false;
  colliders.push(...out.walls.map(c => ({ x: c.x + TOWN_X, z: c.z, r: c.r })));
  learnSea(root); learnSea(wick.root);
  return { root, bell, hands, boats, shoals, light, whale, crabs, wick, chimneys: out.chimneys.map(v => v.setX(v.x + TOWN_X)), solid: out.solid, swing: 0 };
}
const nearestLamp = (x, z) => { let b = 0, bd = 1e9; LAMPS.forEach((l, i) => { const d = Math.hypot(x - l.x, z - l.z); if (d < bd) { bd = d; b = i; } }); return b; };

// ---------------------------------------------------------------- who lives there
// small crabs who found the teacups first
function buildCupCrab(i) {
  const root = new THREE.Group(), body = new THREE.Group(), cup = new THREE.Group(); root.add(body, cup);
  const col = ['#7fc8d8', '#f6a6b8', '#ffd27a', '#a9d8a0', '#c4b0f0'][i % 5], red = std('#ef6a4c', { phys: true, r: 0.45, cc: 0.4 });
  const g = new THREE.LatheGeometry([[0, 0.34], [0.12, 0.34], [0.13, 0.31], [0.2, 0.27], [0.25, 0.14], [0.265, 0], [0.24, 0], [0.22, 0.12]].map(([x, y]) => new THREE.Vector2(x, y)), 26), a = C('#fffaf0'), b = C(col);
  vcolor(g, (c, x, y) => c.copy(a).lerp(b, (y > 0.05 && y < 0.09) || (y > 0.14 && Math.sin(Math.atan2(x, 0.01) * 3 + y * 60) > 0.5) ? 1 : 0)); mk(g, std('#ffffff', { vc: true, phys: true, r: 0.25, cc: 0.9, ds: true }), 0, 0.12, 0, cup);
  mk(new THREE.TorusGeometry(0.085, 0.022, 8, 16), std(col, { phys: true, r: 0.25, cc: 0.9 }), 0.28, 0.27, 0, cup, false);
  mk(new THREE.SphereGeometry(0.17, 14, 10), red, 0, 0.12, 0.05, body, false).scale.set(1.1, 0.6, 1);
  for (const s of [-1, 1]) { eye(0.042, body, s * 0.075, 0.2, 0.23); mk(new THREE.SphereGeometry(0.06, 10, 8), red, s * 0.17, 0.09, 0.22, body, false).scale.set(0.9, 0.8, 1.3); for (let k = 0; k < 2; k++) mk(new THREE.SphereGeometry(0.035, 8, 6), red, s * 0.24, 0.05, 0.03 - k * 0.13, body, false).scale.set(1.5, 1, 0.8); }
  root.scale.setScalar(1.15); return { root, body, cup };
}
// Wick, the lamplighter: a round little anglerfish who has lost their light
function buildWick() {
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body);
  const bg = new THREE.SphereGeometry(0.4, 34, 24), top = C('#5b6fc4'), mid = C('#8f8ae0'), belly = C('#ffe3c8'); moveGeo(bg, v => { if (v.z < 0) { v.x *= 1 + v.z * 0.6; v.y *= 1 + v.z * 0.5; } }); bg.computeVertexNormals();
  vcolor(bg, (c, x, y, z, nx, ny) => { c.copy(belly).lerp(mid, smooth(-0.45, 0, ny)).lerp(top, smooth(0.1, 0.8, ny)); if (ny > 0.1 && Math.sin(x * 38 + 1) * Math.sin(z * 38) > 0.78) c.lerp(C('#c7d2ff'), 0.7); });
  mk(bg, std('#ffffff', { vc: true, phys: true, r: 0.42, cc: 0.5 }), 0, 0, 0, body).scale.set(1.08, 0.98, 1);
  for (const s of [-1, 1]) { eye(0.085, body, s * 0.17, 0.08, 0.34); mk(new THREE.SphereGeometry(0.055, 12, 8), M.blush, s * 0.26, -0.06, 0.31, body, false).scale.set(1.2, 0.7, 0.5); }
  const smile = mk(new THREE.TorusGeometry(0.075, 0.014, 6, 18, PI), M.mouth, 0, -0.06, 0.395, body, false); smile.rotation.z = PI;
  const finM = std('#ffb47a', { ds: true, r: 0.5 }), fins = []; for (const s of [-1, 1]) { const f = new THREE.Group(); f.position.set(s * 0.4, -0.08, 0.02); body.add(f); mk(new THREE.SphereGeometry(0.13, 12, 8), finM, s * 0.09, 0, -0.04, f, false).scale.set(1, 0.22, 0.75); fins.push(f); }
  const tail = new THREE.Group(); tail.position.set(0, 0, -0.36); body.add(tail); for (const s of [-1, 1]) { const f = mk(new THREE.SphereGeometry(0.15, 12, 8), finM, 0, s * 0.1, -0.14, tail, false); f.scale.set(0.2, 0.8, 1.1); f.rotation.x = s * 0.5; }
  mk(new THREE.SphereGeometry(0.13, 12, 8), finM, 0, 0.36, -0.1, body, false).scale.set(0.2, 0.7, 1.2);
  const stalk = new THREE.Group(); stalk.position.set(0, 0.36, 0.14); body.add(stalk); mk(tubeVar([new V3(0, 0, 0), new V3(0, 0.26, 0.04), new V3(0, 0.42, 0.2), new V3(0, 0.4, 0.4)], t => 0.026 - t * 0.01, 7), std('#6a63b8', { r: 0.5 }), 0, 0, 0, stalk, false);
  const bulbM = new THREE.MeshStandardMaterial({ color: '#dfe6ee', emissive: '#ffc468', emissiveIntensity: 0, roughness: 0.25 }), bulb = mk(new THREE.SphereGeometry(0.095, 18, 14), bulbM, 0, 0.31, 0.42, stalk, false); bulb.scale.y = 1.15; mk(new THREE.ConeGeometry(0.1, 0.07, 12), M.brass, 0, 0.42, 0.42, stalk, false);
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: TEX.glow, color: '#ffc468', blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, opacity: 0 })); halo.position.copy(bulb.position); stalk.add(halo);
  root.scale.setScalar(1.35);
  return { root, headY: 0.95, anim(t, s) { body.position.y = Math.sin(t * 1.7) * 0.05; fins.forEach((f, i) => f.rotation.z = (i ? 1 : -1) * (0.2 + Math.sin(t * 6) * 0.45)); tail.rotation.y = Math.sin(t * 5) * 0.45; stalk.rotation.z = Math.sin(t * 1.9) * 0.12; stalk.rotation.x = s.happy * Math.sin(t * 11) * 0.2; body.rotation.z = s.happy * Math.sin(t * 9) * 0.14; bulbM.emissiveIntensity = s.lit * (2.2 + Math.sin(t * 3) * 0.3); halo.material.opacity = s.lit * 0.85; halo.scale.setScalar(0.6 + s.lit * 0.75); } };
}
