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
