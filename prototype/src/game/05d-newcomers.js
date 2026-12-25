// ---------------------------------------------------------------- the newcomers: six more neighbours (all face +z)
// Each one is baked into a handful of meshes that share one material, so a crowd of them stays cheap to draw.
// A model may carry `st`, a small set of numbers its behaviour in 12b-newcomers.js eases and its anim reads.
let SKIN = null;
const skin = () => SKIN || (SKIN = std('#ffffff', { vc: true, phys: true, r: 0.45, cc: 0.45 }));
const put = (g, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => { if (rx) g.rotateX(rx); if (ry) g.rotateY(ry); if (rz) g.rotateZ(rz); g.translate(x, y, z); return g; };
const blob = (r, x, y, z, sx = 1, sy = 1, sz = 1, rx = 0, ry = 0, rz = 0, ws = 16, hs = 12) => put(new THREE.SphereGeometry(r, ws, hs).scale(sx, sy, sz), x, y, z, rx, ry, rz);
// parts: [geometry, colour or colour function]
function bake(parts) {
  return mergeGeometries(parts.map(([g, col]) => { strip(g); if (typeof col === 'function') return vcolor(g, col); const k = C(col); return vcolor(g, c => c.copy(k)); }), false);
}
const smileGeo = (r, x, y, z, rx = 0) => put(new THREE.TorusGeometry(r, r * 0.26, 6, 14, PI), x, y, z, rx, 0, PI);
const eyeParts = (r, x, y, z) => [-1, 1].flatMap(s => [[blob(r, s * x, y, z), '#15151b'], [blob(r * 0.32, s * x + r * 0.32, y + r * 0.42, z + r * 0.76, 1, 1, 1, 0, 0, 0, 8, 6), '#ffffff']]);
// a pair of eyes in one mesh; scale it in y to blink
function eyes(parent, r, x, y, z) { const m = mk(bake(eyeParts(r, x, 0, z)), skin(), 0, y, 0, parent, false); return m; }
const blink = (t, seed) => { const k = (t * 0.27 + seed) % 1; return k > 0.97 ? 0.1 : 1; };

// the journal's little portrait studio needs its own room to reflect, or brass and silver come out nearly black
function studioLight(r) {
  const s = new THREE.Scene(), g = new THREE.SphereGeometry(10, 24, 12), a = C('#fff6e4'), b = C('#6fb9cc'), d = C('#b08f6a'); vcolor(g, (c, x, y) => c.copy(b).lerp(a, smooth(0, 6, y)).lerp(d, smooth(0, -7, y)));
  s.add(new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide }))); return new THREE.PMREMGenerator(r).fromScene(s, 0.02).texture;
}

// ---- Noodle, a garden eel, and four cousins who never say much
const EEL_H = 1.0;
function eelGeo(cousin) {
  const pts = [new V3(0, -0.9, 0), new V3(0, -0.3, 0), new V3(0, 0.1, 0), new V3(0, 0.4, -0.02), new V3(0, 0.68, -0.03), new V3(0, 0.86, 0), new V3(0, 0.96, 0.07), new V3(0, 0.985, 0.17), new V3(0, 0.96, 0.27)];
  const body = tubeVar(new THREE.CatmullRomCurve3(pts).getPoints(cousin ? 26 : 44), t => t > 0.86 ? lerp(0.082, 0.05, (t - 0.86) / 0.14) : lerp(0.045, 0.076, smooth(0, 0.6, t)), cousin ? 8 : 14);
  const a = C(cousin ? '#ffe9b8' : '#fff1d2'), b = C(cousin ? '#f2a65a' : '#ff8f3f');
  const parts = [[body, (c, x, y, z, nx, ny, nz) => { const band = smooth(-0.15, 0.25, Math.sin(y * 27)); c.copy(a).lerp(b, z > 0.1 ? 0.12 : band); if (nz > 0.4 && z < 0.1) c.lerp(a, 0.35); }], ...eyeParts(cousin ? 0.034 : 0.042, 0.062, 1.0, 0.17)];
  if (!cousin) {
    parts.push([smileGeo(0.024, 0, 0.945, 0.315, 0.3), '#6b2633']);
    for (const s of [-1, 1]) parts.push([blob(0.02, s * 0.062, 0.95, 0.235, 0.6, 0.7, 1), '#ff9d9d'], [blob(0.05, s * 0.08, 0.72, -0.01, 0.3, 1, 0.7, 0, 0, s * 0.5), '#ffc27a']);
  }
  return bake(parts);
}
function eelMat(key) {
  const m = new THREE.MeshPhysicalMaterial({ color: '#ffffff', vertexColors: true, roughness: 0.4, clearcoat: 0.5 });
  return causticify(m, { k: 0.5, key, vBegin: `
    #ifdef USE_INSTANCING
      float eph = instanceMatrix[3][0] * 2.3 + instanceMatrix[3][2] * 1.7;
    #else
      float eph = 0.0;
    #endif
    float eh = max(position.y, 0.0);
    transformed.x += (sin(uTime * 1.25 + eph - eh * 1.9) * 0.15 + sin(uTime * 2.1 + eph) * 0.03) * eh * eh;
    transformed.z += cos(uTime * 0.9 + eph - eh * 1.5) * 0.06 * eh * eh;` });
}
function buildEel() {
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body);
  mk(eelGeo(false), eelMat('eel'), 0, 0, 0, body);
  root.scale.setScalar(1.15);
  const st = { up: 1, swim: 0 };
  return { root, st, headY: 1.35, bust: [0.86, 0.5], anim(t, s) {
    body.position.y = -(1 - st.up) * EEL_H * 0.96 + st.swim * 0.6 + s.happy * Math.abs(Math.sin(t * 7)) * 0.12 * st.up;
    body.rotation.x = st.swim * 1.35; body.rotation.y = s.happy * Math.sin(t * 9) * 0.35; body.rotation.z = st.swim * Math.sin(t * 6) * 0.25;
  } };
}
function buildCousins(x, z) { // one instanced mesh for the cousins, one for everybody's sandy doorsteps
  const spots = [[0.95, 0.5], [-0.85, 0.75], [0.55, -0.95], [-1.05, -0.5]].map(([a, b]) => [x + a, z + b]), g = new THREE.Group();
  const mesh = new THREE.InstancedMesh(eelGeo(true), eelMat('eel'), 4); mesh.castShadow = true; mesh.frustumCulled = false; g.add(mesh);
  const rims = [[x, z], ...spots].map(([a, b], i) => put(new THREE.TorusGeometry(i ? 0.11 : 0.16, 0.05, 7, 18).scale(1, 1, 0.8), a, groundH(a, b) + 0.02, b, PI / 2));
  const rim = mk(merge(rims), std('#ead3a2', { r: 0.95 }), 0, 0, 0, g, false); rim.receiveShadow = true;
  g.visible = false; scene.add(g); return { g, mesh, spots, up: [0, 0, 0, 0] };
}

// ---- Tumble, a sea star who only travels by cartwheel
function buildStar() {
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body);
  const g = new THREE.SphereGeometry(1, 70, 26); g.rotateX(PI / 2); const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), a = Math.atan2(y, x), q = Math.min(1, Math.hypot(x, y)), k = Math.pow(0.5 + 0.5 * Math.cos(5 * (a - PI / 2)), 1.25), R = lerp(0.27, 0.54, k) * Math.pow(q, 0.92); p.setXYZ(i, Math.cos(a) * R, Math.sin(a) * R, z * lerp(0.19, 0.13, q * k)); }
  g.computeVertexNormals();
  const lo = C('#ff7a6b'), hi = C('#ffc65a'), dot = C('#fff0cf');
  const parts = [[g, (c, x, y, z) => { const r = Math.hypot(x, y), a = Math.atan2(y, x); c.copy(lo).lerp(hi, smooth(0.16, 0.5, r)); if (z < 0 || r > 0.24) { const u = r * 17, v = Math.sin(5 * (a - PI / 2)) * r * 7; if (Math.hypot(u - Math.round(u), v - Math.round(v)) < 0.3) c.lerp(dot, 0.85); } }],
    [smileGeo(0.045, 0, -0.035, 0.178), '#7a2436']];
  for (const s of [-1, 1]) parts.push([blob(0.036, s * 0.145, -0.02, 0.158, 1.25, 0.8, 0.4), '#ff5a78']);
  mk(bake(parts), skin(), 0, 0, 0, body); const e = eyes(body, 0.043, 0.082, 0.045, 0.163);
  root.scale.setScalar(1.2);
  const st = { ang: 0, dizzy: 0, roll: 0 };
  return { root, st, headY: 1.15, anim(t, s) {
    const bounce = Math.abs(Math.sin(st.ang * 2.5)) * 0.07 * st.roll;
    body.position.y = 0.43 + bounce + s.happy * Math.abs(Math.sin(t * 8)) * 0.16;
    body.rotation.z = st.ang + Math.sin(t * 4.2) * 0.24 * st.dizzy + s.happy * Math.sin(t * 8) * 0.15; body.rotation.x = -0.1 * (1 - st.roll) + Math.cos(t * 4.2) * 0.12 * st.dizzy;
    e.scale.y = st.dizzy > 0.4 ? 0.35 : blink(t, 0.4);
  } };
}

// ---- Bobbin, a seal pup who thinks nobody can see them
function buildSeal() {
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body);
  const pts = [new V3(0, 0.02, -0.98), new V3(0, 0.02, -0.75), new V3(0, 0.03, -0.4), new V3(0, 0.05, 0), new V3(0, 0.13, 0.32), new V3(0, 0.24, 0.52)];
  const tube = tubeVar(new THREE.CatmullRomCurve3(pts).getPoints(30), t => t < 0.12 ? lerp(0.05, 0.1, t / 0.12) : lerp(0.1, 0.33, Math.sin(clamp((t - 0.12) / 0.72, 0, 1) * PI / 2)) - smooth(0.7, 1, t) * 0.17, 20);
  const back = C('#8fa9bd'), belly = C('#f3f6f5'), spot = C('#5f7b92');
  const coat = (c, x, y, z, nx, ny) => { c.copy(belly).lerp(back, smooth(-0.35, 0.35, ny)); if (ny > 0.05 && fbm(x * 8 + 3, z * 8 + y * 5) > 0.63) c.lerp(spot, 0.75); };
  const parts = [[tube, coat], [blob(0.27, 0, 0.34, 0.6, 1, 0.94, 0.98, 0, 0, 0, 26, 18), (c, x, y, z, nx, ny, nz) => { coat(c, x, y, z, nx, ny); c.lerp(belly, smooth(0.35, 0.8, nz) * 0.8); }],
    [blob(0.047, 0, 0.335, 0.885, 1.25, 0.8, 0.7), '#2b3038']];
  for (const s of [-1, 1]) {
    parts.push([blob(0.085, s * 0.062, 0.27, 0.815, 1, 0.8, 0.8), '#ffffff'], [blob(0.04, s * 0.185, 0.29, 0.78, 1, 0.65, 0.6), '#ffb1b5'], [blob(0.02, s * 0.1, 0.5, 0.775, 1.2, 0.7, 0.6), '#6d889d']);
    for (let i = -1; i <= 1; i++) parts.push([put(new THREE.CylinderGeometry(0.004, 0.0025, 0.2, 4), s * 0.2, 0.265 + i * 0.03, 0.86, 0, s * -0.35, s * (PI / 2 + i * 0.16)), '#ffffff']);
  }
  mk(bake(parts), skin(), 0, 0, 0, body); const e = eyes(body, 0.063, 0.113, 0.4, 0.805);
  const flip = () => bake([[blob(0.16, 0, -0.13, 0, 0.62, 1.15, 0.2), '#7d98ad']]), fl = [];
  for (const s of [-1, 1]) { const f = new THREE.Group(); f.position.set(s * 0.25, 0.06, 0.32); body.add(f); mk(flip(), skin(), 0, 0, 0, f); fl.push({ f, s }); }
  const tail = new THREE.Group(); tail.position.set(0, 0.02, -0.92); body.add(tail);
  mk(bake([-1, 1].map(s => [blob(0.15, s * 0.1, 0, -0.12, 0.55, 0.16, 1.15, 0, s * -0.45), '#7d98ad'])), skin(), 0, 0, 0, tail);
  root.scale.setScalar(1.1);
  const st = { hide: 0, roll: 0 };
  return { root, st, headY: 1.0, anim(t, s) {
    const w = t * (3 + s.moving * 5), h = st.hide;
    body.position.y = Math.sin(t * 1.5) * 0.05 * (1 - h); body.rotation.y = Math.sin(w) * 0.1 * s.moving; body.rotation.x = -0.12 * (1 - s.moving) - h * 0.2; body.rotation.z = st.roll + h * Math.sin(t * 2.2) * 0.07 + s.happy * Math.sin(t * 9) * 0.2;
    tail.rotation.x = Math.sin(w) * (0.15 + 0.35 * s.moving); tail.rotation.z = s.happy * Math.sin(t * 14) * 0.5;
    // frozen on the spot, flippers over eyes: if they can't see you, you can't see them
    for (const { f, s: q } of fl) { f.position.set(lerp(q * 0.25, q * 0.15, h), lerp(0.06, 0.27, h), lerp(0.32, 0.89, h)); f.rotation.set(lerp(0.75 + Math.sin(w * 0.5) * 0.25, 3.2 + Math.sin(t * 1.7) * 0.06, h), 0, lerp(q * (0.8 + s.happy * Math.sin(t * 12) * 0.5), q * -0.25, h)); }
    e.scale.y = blink(t, 0.1);
  } };
}

// ---- Nell, a nautilus who has never once seen where they're going
function buildNautilus() {
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body);
  const N = 74, cy = 0.44, cz = -0.16, end = -PI / 2 + 0.35, turns = TAU * 2, pts = [];
  for (let i = 0; i <= N; i++) { const k = i / N, a = end - turns * (1 - k), r = 0.066 * Math.pow(4.2, k); pts.push(new V3(0, cy + Math.sin(a) * r, cz + Math.cos(a) * r)); }
  const shell = tubeVar(pts, k => 0.064 * Math.pow(4.2, k), 22), cream = C('#fff4e0'), rust = C('#e0703c');
  vcolor(shell, () => {}); const p = shell.attributes.position;
  const col = (c, x, y, z) => { const a = Math.atan2(y - cy, z - cz), r = Math.hypot(y - cy, z - cz), st = smooth(-0.1, 0.35, Math.sin(a * 9 + r * 5 + Math.abs(x) * 3)), up = smooth(-0.35, 0.25, y - cy) * smooth(0.36, 0.05, z); c.copy(cream).lerp(rust, st * clamp(up + smooth(0.3, 0.12, r) * 0.4, 0, 1)); };
  for (let i = 0; i < p.count; i++) p.setX(i, p.getX(i) * 0.92);
  const hood = C('#f3a06a'), hood2 = C('#c9603a');
  const parts = [[shell, col], [blob(0.27, 0, 0.23, 0.1, 0.95, 0.92, 0.85, 0, 0, 0, 24, 16), (c, x, y, z) => { c.copy(hood).lerp(hood2, smooth(0.2, 0.42, y)); if (fbm(x * 16 + 2, y * 16 + z * 9) > 0.62) c.lerp(cream, 0.5); }], [smileGeo(0.034, 0, 0.18, 0.322, 0.1), '#7a2436']];
  for (const s of [-1, 1]) parts.push([blob(0.034, s * 0.168, 0.175, 0.27, 1.2, 0.75, 0.5), '#ff8e8e']);
  mk(bake(parts), skin(), 0, 0, 0, body); const e = eyes(body, 0.072, 0.122, 0.285, 0.26);
  const tg = []; for (let i = 0; i < 13; i++) { const a = PI + (i / 12) * PI, l = 0.2 + (i % 3) * 0.05, x = Math.cos(a) * 0.15, y = Math.sin(a) * 0.09; tg.push([tubeVar(new THREE.CatmullRomCurve3([new V3(x, y, 0), new V3(x * 1.35, y * 1.4 - 0.03, l * 0.5), new V3(x * 1.6, y * 1.1 - 0.05, l), new V3(x * 1.7, y * 0.5, l * 1.25)]).getPoints(9), k => 0.026 * (1 - k * 0.55), 6), '#ffd0a6']); }
  const tent = new THREE.Group(); tent.position.set(0, 0.13, 0.22); body.add(tent); mk(bake(tg), skin(), 0, 0, 0, tent);
  root.scale.setScalar(1.25);
  const st = { bump: 0 };
  return { root, st, headY: 1.3, anim(t, s) {
    const jet = Math.sin(t * 2.6);
    body.position.y = Math.sin(t * 1.3) * 0.06; body.rotation.x = -0.08 * s.moving + jet * 0.05 * s.moving - st.bump * 0.45; body.rotation.z = Math.sin(t * 0.9) * 0.06 + s.happy * Math.sin(t * 8) * 0.2;
    tent.scale.set(1 + jet * 0.08, 1 + jet * 0.08, 1 - jet * 0.16); tent.rotation.x = Math.sin(t * 1.7) * 0.12 + s.happy * Math.sin(t * 13) * 0.3; e.scale.setScalar(1 + st.bump * 0.25); e.scale.y *= blink(t, 0.7);
  } };
}

// ---- Marigold, a dugong with a great respect for naps
function buildDugong() {
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body);
  const pts = [new V3(0, 0.02, -1.35), new V3(0, 0.03, -1.0), new V3(0, 0.05, -0.5), new V3(0, 0.05, 0.05), new V3(0, 0.05, 0.5), new V3(0, 0.03, 0.85)];
  const tube = tubeVar(new THREE.CatmullRomCurve3(pts).getPoints(34), t => 0.1 + 0.33 * Math.pow(Math.sin(clamp(t * 0.86 + 0.06, 0, 1) * PI), 0.8), 22);
  const back = C('#a695b4'), belly = C('#efdfe2'), pale = C('#d8c6d6');
  const hide = (c, x, y, z, nx, ny) => { c.copy(belly).lerp(back, smooth(-0.55, 0.15, ny)); if (ny > 0.3 && fbm(x * 5 + 7, z * 5) > 0.6) c.lerp(pale, 0.55); };
  const parts = [[tube, hide], [blob(0.29, 0, 0.06, 0.93, 0.95, 0.92, 1.02, 0, 0, 0, 24, 18), hide], [blob(0.2, 0, -0.08, 1.17, 1.12, 0.82, 0.78, 0, 0, 0, 22, 14), (c, x, y, z, nx, ny) => c.copy(pale).lerp(belly, smooth(0.3, -0.4, ny))], [smileGeo(0.06, 0, -0.1, 1.325, 0.15), '#7d4a5c']];
  for (const s of [-1, 1]) parts.push([blob(0.022, s * 0.06, 0.04, 1.29, 1, 0.8, 0.6), '#6d5a78'], [blob(0.055, s * 0.2, -0.01, 1.12, 0.7, 0.7, 1), '#ffa3b1']);
  // the flower they were named after
  for (let i = 0; i < 7; i++) { const a = i / 7 * TAU; parts.push([put(blob(0.06, 0, 0, 0, 1, 0.45, 1, 0, 0, 0, 10, 6), Math.cos(a) * 0.088, 0, Math.sin(a) * 0.088).rotateZ(-0.55).translate(0.155, 0.335, 0.9), '#ff9d2e']); }
  parts.push([blob(0.06, 0.16, 0.348, 0.9, 1, 0.7, 1, 0, 0, -0.55), '#ffe07a']);
  mk(bake(parts), skin(), 0, 0, 0, body); const e = eyes(body, 0.045, 0.2, 0.13, 1.105);
  const fl = []; for (const s of [-1, 1]) { const f = new THREE.Group(); f.position.set(s * 0.33, -0.12, 0.5); body.add(f); mk(bake([[blob(0.19, s * 0.1, -0.12, 0, 0.55, 1.15, 0.28, 0, 0, s * 0.55), '#9886a8']]), skin(), 0, 0, 0, f); fl.push({ f, s }); }
  const fluke = new THREE.Group(); fluke.position.set(0, 0.02, -1.28); body.add(fluke);
  mk(bake([-1, 1].map(s => [blob(0.27, s * 0.2, 0, -0.17, 1.05, 0.13, 0.62, 0, s * 0.55), '#9886a8'])), skin(), 0, 0, 0, fluke);
  root.scale.setScalar(1.15);
  const st = { nap: 1 }, nose = new V3(0, 0.05, 1.5);
  return { root, st, nose, headY: 1.15, anim(t, s) {
    const n = st.nap, b = Math.sin(t * 1.25), w = Math.sin(t * 2.1);
    body.position.y = lerp(0.72 + w * 0.05, 0.34, n) + s.happy * 0.12; body.scale.set(1 + b * 0.025 * n, 1 + b * 0.035 * n, 1);
    body.rotation.x = lerp(0.16 - w * 0.05, -0.06, n) - s.happy * 0.25; body.rotation.z = s.happy * Math.sin(t * 5) * 0.16 + n * 0.1;
    fluke.rotation.x = lerp(Math.sin(t * 2.1 - 1) * 0.4, -0.1, n); for (const { f, s: q } of fl) { f.rotation.x = lerp(0.5 + w * 0.3, 1.1, n); f.rotation.z = q * (0.25 + s.happy * Math.sin(t * 7) * 0.5); }
    e.scale.y = lerp(blink(t, 0.3), 0.14, smooth(0.5, 0.9, n) * (1 - Math.min(1, s.happy * 2)));
  } };
}

// ---- Ember, a bobtail squid who carries their own light and still isn't keen on the dark
function buildBobtail() {
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body);
  const top = C('#6a4fc4'), mid = C('#b06fd8'), low = C('#ffb9a8'), fleck = C('#ffd98a');
  const coat = (c, x, y, z, nx, ny) => { c.copy(low).lerp(mid, smooth(-0.6, 0.05, ny)).lerp(top, smooth(0.1, 0.8, ny)); if (ny > -0.1 && fbm(x * 21 + 4, z * 21 + y * 17) > 0.62) c.lerp(fleck, 0.75); };
  const parts = [[blob(0.29, 0, 0.12, -0.12, 0.96, 0.95, 1.05, -0.35, 0, 0, 30, 22), coat], [blob(0.235, 0, 0.02, 0.1, 1.12, 0.9, 0.95, 0, 0, 0, 26, 18), coat], [smileGeo(0.04, 0, -0.05, 0.322, 0.3), '#5b1f38']];
  for (const s of [-1, 1]) parts.push([blob(0.042, s * 0.185, -0.045, 0.255, 1.1, 0.7, 0.5), '#ff7f98']);
  mk(bake(parts), skin(), 0, 0, 0, body); const e = eyes(body, 0.078, 0.125, 0.07, 0.262);
  // a fringe of short arms, two of them reaching forward to hold the light
  const arm = (a, b, c, r = 0.034) => tubeVar(new THREE.CatmullRomCurve3([new V3(...a), new V3(...b), new V3(...c)]).getPoints(8), k => r * (1 - k * 0.45), 8), fr = [];
  for (let i = 0; i < 6; i++) { const a = lerp(-1.15, 1.15, i / 5), x = Math.sin(a), z = Math.cos(a); fr.push([arm([x * 0.14, 0, z * 0.1], [x * 0.21, -0.12, z * 0.17], [x * 0.27, -0.15, z * 0.27]), i % 2 ? '#c98be6' : '#b577dc']); }
  const fringe = new THREE.Group(); fringe.position.set(0, -0.12, 0.07); body.add(fringe); mk(bake(fr), skin(), 0, 0, 0, fringe);
  const hold = new THREE.Group(); hold.position.set(0, -0.13, 0.2); body.add(hold); mk(bake([-1, 1].map(s => [arm([s * 0.1, 0, 0], [s * 0.15, -0.03, 0.15], [s * 0.05, 0.0, 0.25], 0.036), '#d79bee'])), skin(), 0, 0, 0, hold);
  const bulbM = new THREE.MeshStandardMaterial({ color: '#ffe0a0', emissive: '#ffa63a', emissiveIntensity: 1, roughness: 0.3 }), bulb = mk(new THREE.SphereGeometry(0.072, 16, 12), bulbM, 0, 0.045, 0.25, hold, false);
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: TEX.glow, color: '#ffb858', blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, opacity: 0.3 })); halo.position.copy(bulb.position); hold.add(halo);
  const fins = []; for (const s of [-1, 1]) { const f = new THREE.Group(); f.position.set(s * 0.24, 0.2, -0.17); body.add(f); mk(bake([[blob(0.12, s * 0.08, 0.02, 0, 1, 0.85, 0.2, 0, s * 0.3), '#cf9bf0']]), skin(), 0, 0, 0, f, false); fins.push({ f, s }); }
  root.scale.setScalar(1.15);
  const st = { shiver: 0, sleepy: 0 };
  return { root, st, headY: 0.8, anim(t, s) {
    body.position.set(Math.sin(t * 38) * 0.012 * st.shiver, 0.08 + Math.sin(t * 1.8) * 0.05, 0); body.rotation.z = Math.sin(t * 1.4) * 0.05 + s.happy * Math.sin(t * 9) * 0.25; body.rotation.x = st.sleepy * 0.12;
    for (const { f, s: q } of fins) f.rotation.z = q * (0.15 + Math.sin(t * 9) * 0.45); fringe.scale.set(1 + Math.sin(t * 2.3) * 0.06, 1, 1 + Math.sin(t * 2.3) * 0.06); hold.rotation.x = Math.sin(t * 1.6) * 0.08 - s.happy * 0.5;
    const pulse = 0.88 + 0.12 * Math.sin(t * 2.4); bulbM.emissiveIntensity = (0.6 + s.night * 1.1 + s.happy * 0.6) * pulse; halo.scale.setScalar(0.65 + s.night * 0.55 + s.happy * 0.3); halo.material.opacity = (0.25 + s.night * 0.3) * pulse;
    e.scale.y = lerp(1, 0.45, st.sleepy) * blink(t, 0.55);
  } };
}

// ---------------------------------------------------------------- their little treasures, for buildTreasure in 05b-keepsakes.js
const NEW_TREASURES = {
  spoon(g) { const m = std('#d9e3ea', { phys: true, m: 0.85, r: 0.2 }); m.envMapIntensity = 2; const o = new THREE.Group(); o.rotation.z = -0.35; g.add(o); mk(blob(0.09, 0, 0.36, 0, 0.85, 1.2, 0.3), m, 0, 0, 0, o); mk(tubeVar([new V3(0, 0.02, 0), new V3(0, 0.14, 0.01), new V3(0, 0.27, 0)], k => 0.026 - k * 0.01, 8), m, 0, 0, 0, o); },
  periscope(g) { mk(new THREE.CylinderGeometry(0.055, 0.06, 0.36, 16), M.brass, 0, 0.18, 0, g); mk(new THREE.TorusGeometry(0.06, 0.016, 8, 18), M.copper, 0, 0.12, 0, g).rotation.x = PI / 2; const h = mk(new THREE.CylinderGeometry(0.06, 0.06, 0.15, 16), M.brass, 0, 0.39, 0.04, g); h.rotation.x = PI / 2; mk(new THREE.CircleGeometry(0.046, 18), M.glassDark, 0, 0.39, 0.117, g, false); mk(new THREE.TorusGeometry(0.052, 0.013, 8, 18), M.copper, 0, 0.39, 0.115, g, false); for (const s of [-1, 1]) mk(new THREE.CapsuleGeometry(0.018, 0.08, 4, 8), M.leather, s * 0.1, 0.1, 0, g).rotation.z = PI / 2; },
  marble(g) { const b = new THREE.SphereGeometry(0.16, 28, 20), a = C('#38c6c0'), w = C('#ffffff'), y = C('#ffcf4a'); vcolor(strip(b), (c, x, q, z) => { const k = Math.sin(Math.atan2(z, x) * 2 + q * 20); c.copy(a).lerp(w, smooth(0.2, 0.5, k)).lerp(y, smooth(0.75, 0.95, k)); }); mk(b, std('#ffffff', { vc: true, phys: true, r: 0.08, cc: 1 }), 0, 0.16, 0, g); },
  rosette(g) { const pet = []; for (let i = 0; i < 14; i++) { const a = i / 14 * TAU; pet.push([blob(0.052, Math.cos(a) * 0.12, 0.27 + Math.sin(a) * 0.12, 0, 1, 1, 0.4, 0, 0, 0, 10, 6), i % 2 ? '#ff6f7d' : '#ff9aa2']); } for (const s of [-1, 1]) pet.push([put(new THREE.BoxGeometry(0.07, 0.2, 0.018), s * 0.055, 0.1, -0.01, 0, 0, s * 0.25), '#ff6f7d']); pet.push([blob(0.1, 0, 0.27, 0.02, 1, 1, 0.35), '#ffe6a3'], [blob(0.035, 0, 0.27, 0.055, 1, 1, 0.4), '#ffb02e']); mk(bake(pet), skin(), 0, 0, 0, g); },
  ball(g) { const b = new THREE.SphereGeometry(0.18, 30, 20), cs = ['#ff6b6b', '#fff6e2', '#4fb6e8', '#fff6e2', '#ffd05a', '#fff6e2'].map(C); vcolor(strip(b), (c, x, y, z) => c.copy(Math.abs(y) > 0.168 ? cs[1] : cs[Math.floor((Math.atan2(z, x) / TAU + 0.5) * 5.999)])); mk(b, skin(), 0, 0.18, 0, g).rotation.set(0.35, 0.3, 0.3); },
  mirror(g) { const o = new THREE.Group(); o.rotation.x = -0.15; g.add(o); const f = mk(new THREE.TorusGeometry(0.13, 0.028, 10, 28), M.brass, 0, 0.28, 0, o); f.scale.y = 1.15; const gm = std('#dff6ff', { phys: true, m: 0.9, r: 0.05, cc: 1 }); gm.envMapIntensity = 2.5; mk(new THREE.CircleGeometry(0.125, 28), gm, 0, 0.28, 0.004, o, false).scale.y = 1.15; mk(new THREE.CapsuleGeometry(0.026, 0.1, 4, 10), M.brass, 0, 0.07, 0, o); },
  compass(g) { const o = new THREE.Group(); o.position.y = 0.19; o.rotation.x = -0.3; g.add(o); mk(new THREE.CylinderGeometry(0.17, 0.17, 0.06, 32), M.brass, 0, 0, 0, o).rotation.x = PI / 2; mk(new THREE.CircleGeometry(0.145, 28), std('#fff6e2', { r: 0.6 }), 0, 0, 0.032, o, false); mk(bake([[put(new THREE.ConeGeometry(0.026, 0.115, 4).scale(1, 1, 0.3), 0, 0.055, 0), '#4f9fd6'], [put(new THREE.ConeGeometry(0.026, 0.115, 4).scale(1, 1, 0.3), 0, -0.055, 0, 0, 0, PI), '#ff6b5e'], [blob(0.016, 0, 0, 0.008), '#d6a246']]), skin(), 0, 0, 0.042, o, false).rotation.z = -0.5; mk(new THREE.TorusGeometry(0.035, 0.012, 8, 14), M.brassDark, 0, 0.2, 0, o); },
  pillow(g) { const b = new THREE.BoxGeometry(2, 2, 2, 12, 12, 6), p = b.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = (1 - x * x) * (1 - y * y); p.setXYZ(i, x * 0.2 * (1 - 0.1 * (1 - y * y)), y * 0.15 * (1 - 0.1 * (1 - x * x)), z * (0.015 + 0.075 * Math.pow(Math.max(0, k), 0.45))); } const w = weld(b), a = C('#8fcf8a'), s = C('#f7f3d8'); vcolor(w, (c, x) => c.copy(a).lerp(s, smooth(0.2, 0.5, Math.sin(x * 62)))); mk(w, std('#ffffff', { vc: true, phys: true, r: 0.8, cc: 0, sheen: 0.6 }), 0, 0.16, 0, g).rotation.x = -0.35; },
  glowstar(g) { const s = new THREE.Shape(); for (let i = 0; i < 10; i++) { const a = PI / 2 + i / 10 * TAU, r = i % 2 ? 0.095 : 0.18; s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); } const e = new THREE.ExtrudeGeometry(s, { depth: 0.03, bevelEnabled: true, bevelSize: 0.02, bevelThickness: 0.02, bevelSegments: 3 }); mk(e, new THREE.MeshStandardMaterial({ color: '#fff0a8', emissive: '#ffd95a', emissiveIntensity: 0.6, roughness: 0.5 }), 0, 0.2, -0.02, g).rotation.z = 0.15; },
  lamp(g) { mk(new THREE.CylinderGeometry(0.13, 0.15, 0.06, 20), M.brass, 0, 0.03, 0, g); mk(new THREE.CylinderGeometry(0.1, 0.1, 0.2, 18), new THREE.MeshPhysicalMaterial({ color: '#fff0cf', roughness: 0.1, transparent: true, opacity: 0.35, depthWrite: false }), 0, 0.16, 0, g, false); mk(new THREE.SphereGeometry(0.055, 14, 10), new THREE.MeshStandardMaterial({ color: '#ffe3a0', emissive: '#ffb648', emissiveIntensity: 1.4 }), 0, 0.15, 0, g, false); mk(new THREE.ConeGeometry(0.15, 0.1, 20), M.brass, 0, 0.31, 0, g); mk(new THREE.TorusGeometry(0.05, 0.012, 8, 18), M.brassDark, 0, 0.39, 0, g); for (let i = 0; i < 4; i++) { const a = i / 4 * TAU + PI / 4; mk(new THREE.CylinderGeometry(0.01, 0.01, 0.2, 6), M.brassDark, Math.cos(a) * 0.115, 0.16, Math.sin(a) * 0.115, g, false); } const h = new THREE.Sprite(new THREE.SpriteMaterial({ map: TEX.glow, color: '#ffc36a', blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, opacity: 0.4 })); h.scale.setScalar(0.6); h.position.y = 0.16; g.add(h); },
};
