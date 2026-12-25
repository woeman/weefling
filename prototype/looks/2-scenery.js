// ---------------------------------------------------------------- scenery every look shares: denser gardens and smooth rock
const lkBusy = (x, z, r) => Math.hypot(x - HOME.x, z - HOME.z) < 6.5 || Math.hypot(x, z) > WORLD_R - 1 || PATCHES.some(p => Math.hypot(x - p.x, z - p.z) < 3.9 + r)
  || Object.values(BONDS).some(b => b.favours.some(f => f.at && Math.hypot(x - f.at[0], z - f.at[1]) < 1.6 + r)) || colliders.some(c => Math.hypot(x - c.x, z - c.z) < c.r + r + 0.6);
function buildCommon() {
  const g = new THREE.Group(), R = rng(404), gd = new Garden(505), rocks = [];
  // the game's own rocks, made smooth
  const old = scene.children[scene.children.indexOf(terrain) + 1]; LK.oldRocks = old;
  const sm = weld(old.geometry.clone()), sp = sm.attributes.position, sn = sm.attributes.normal;
  for (let i = 0; i < sp.count; i++) { const x = sp.getX(i), y = sp.getY(i), z = sp.getZ(i), far = smooth(31, 37, Math.hypot(x, z)), k = (lkNoise(x * 0.42, y * 0.5, z * 0.42) - 0.45) * lerp(0.35, 4.2, far); const gy = groundH(x, z); sp.setXYZ(i, x + sn.getX(i) * k, lerp(y, gy + (y - gy) * 0.5, far) + sn.getY(i) * k * 0.7, z + sn.getZ(i) * k); }
  sm.computeVertexNormals(); rockColours(sm, LKPAL); rocks.push(sm); gd.onto(sm, Math.round(620 * LKQ), 0.5, 2.3);
  // coral gardens round each patch, each on its own little rise of rock
  const clump = (x, z, s) => { const b = boulder(x, groundH(x, z) - s * 0.15, z, s, 0.62, R() * 90, 3); rocks.push(b); LK.colliders.push({ x, z, r: s * 0.8 }); gd.onto(b, Math.round(9 + s * 7), 0.45, 1.05); for (let i = 0; i < 9 * LKQ; i++) { const a = R() * TAU, d = s * (1 + R() * 0.9), u = x + Math.cos(a) * d, v = z + Math.sin(a) * d; if (!lkBusy(u, v, -0.8)) gd.add(u, groundH(u, v) - 0.05, v, 0.35 + R() * 0.75); } };
  for (const p of PATCHES) for (let i = 0; i < 6; i++) { const a = i / 6 * TAU + R() * 0.8, d = 5.6 + R() * 2.6, x = p.x + Math.cos(a) * d, z = p.z + Math.sin(a) * d, s = 0.75 + R() * 0.75; if (!lkBusy(x, z, s)) clump(x, z, s); }
  for (let i = 0, n = 0; i < 200 && n < 12; i++) { const a = R() * TAU, d = Math.sqrt(R()) * 30, x = Math.cos(a) * d, z = Math.sin(a) * d, s = 0.6 + R() * 1.1; if (lkBusy(x, z, s) || LK.colliders.some(c => Math.hypot(c.x - x, c.z - z) < 4.5)) continue; clump(x, z, s); n++; }
  // big old corals climbing the slopes all round the edge
  for (let i = 0; i < 210 * LKQ; i++) { const a = R() * TAU, d = 34 + R() * 17, x = Math.cos(a) * d, z = Math.sin(a) * d; gd.add(x, groundH(x, z) - 0.15, z, 1.6 + R() * R() * 4); }
  const all = rocks.map(r => { const c = r.clone(); if (!c.attributes.color) rockColours(c, LKPAL); return c; });
  const m = new THREE.Mesh(mergeGeometries(all, false), ROCK); m.castShadow = m.receiveShadow = true; g.add(m);
  gd.build(g, 'near');
  return g;
}
// long swaying ribbons of kelp that reach nearly to the surface
function buildTallKelp(parent, spots, tint) {
  const R = rng(61), H = 20, parts = [], stem = [];
  for (let i = 0; i <= 18; i++) { const t = i / 18; stem.push(new V3(Math.sin(t * 7) * 0.25, t * H, Math.cos(t * 6) * 0.22)); }
  parts.push(tubeVar(stem, t => 0.085 * (1 - t * 0.6), 5));
  for (let i = 0; i < 46; i++) {
    const y0 = 1 + i * 0.41, a = i * 2.4 + R(), len = 1.5 + R() * 1.1, w = 0.2 + R() * 0.1, S = 5, pos = [], idx = [], st = stem[Math.min(18, Math.round(y0 / H * 18))];
    for (let k = 0; k <= S; k++) { const s = k / S, hw = w * Math.pow(Math.sin(PI * Math.min(1, s * 0.9 + 0.09)), 0.7), x = s * len, y = y0 + s * len * 0.65 - s * s * 0.5 + Math.sin(s * 9 + i) * 0.05; pos.push(x, y, -hw, x, y, hw); }
    for (let k = 0; k < S; k++) { const q = k * 2; idx.push(q, q + 1, q + 2, q + 1, q + 3, q + 2); }
    const b = new THREE.BufferGeometry(); b.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); b.setIndex(idx); b.rotateY(a); b.translate(st.x, 0, st.z); b.computeVertexNormals(); parts.push(b);
  }
  const g = merge(parts), lo = C(tint[0]), hi = C(tint[1]); vcolor(g, (c, x, y) => c.copy(lo).lerp(hi, smooth(0.1, 1, y / H)));
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.5, side: THREE.DoubleSide, emissive: C(tint[2]) }); mat.userData.near = true;
  causticify(mat, { k: 0.7, key: 'lkkelp', vBegin: `{ vec3 ip = vec3(instanceMatrix[3][0], 0.0, instanceMatrix[3][2]); float hh = position.y * 0.05, ph = ip.x * 0.2 + ip.z * 0.16;
    transformed.x += (sin(uTime * 0.5 + ph - hh * 2.4) * 2.2 + sin(uTime * 1.1 + ph * 2.0 + position.y * 0.5) * 0.18) * hh * hh * 1.3; transformed.z += cos(uTime * 0.42 + ph - hh * 2.0) * 1.5 * hh * hh; }` });
  const m = new THREE.InstancedMesh(g, mat, spots.length), d = new THREE.Object3D();
  spots.forEach(([x, z, s], i) => { d.position.set(x, groundH(x, z) - 0.2, z); d.rotation.y = R() * TAU; const sy = Math.min(s, (SURFACE - 2 - d.position.y) / H); d.scale.set(1.1, sy, 1.1); d.updateMatrix(); m.setMatrixAt(i, d.matrix); });
  m.frustumCulled = false; parent.add(m);
}
function rockGroup(geos, gd, n, pal, s0 = 0.9, s1 = 3.6) {
  geos.forEach(g => { rockColours(g, pal); gd.onto(g, Math.round(n * LKQ), s0, s1); });
  const m = new THREE.Mesh(mergeGeometries(geos, false), ROCK); m.castShadow = false; return m;
}
const ringSpots = (R, n, r0, r1, a0 = 0, a1 = TAU) => { const l = []; for (let i = 0; i < n; i++) { const a = lerp(a0, a1, R()), r = lerp(r0, r1, R()); l.push([Math.cos(a) * r, Math.sin(a) * r, 0.75 + R() * 0.4]); } return l; };

// ---------------------------------------------------------------- 1. Sunlit cathedral
function buildCathedral() {
  const g = new THREE.Group(), R = rng(111), gd = new Garden(1), geos = [];
  geos.push(greatArch(-25, -33, 17, -38, 21, 3.6, 2), greatArch(24, -31, 41, 3, 17, 3.0, 7), greatArch(-37, -20, -33, 23, 18, 3.2, 12));
  for (const [x, z, h, r] of [[-44, -40, 25, 6], [2, -58, 24, 8], [29, -47, 23, 5.5], [48, -22, 24, 6.5], [46, 22, 20, 6], [18, 47, 21, 6], [-16, 48, 23, 7], [-45, 34, 21, 5.5], [-52, -6, 24, 7], [-15, -50, 18, 4.5]]) geos.push(stack(x, z, h, r, R() * 80));
  g.add(rockGroup(geos, gd, 46, ['#2f5263', '#7d9a99', '#e0cfa2', '#d2738f', '#7fae62']));
  const sp = ringSpots(R, Math.round(70 * LKQ), 35, 47); for (const k of KELP_GROVES) for (let i = 0; i < 9 * LKQ; i++) sp.push([k.x + (R() - 0.5) * k.r * 1.8, k.z + (R() - 0.5) * k.r * 1.8, 0.7 + R() * 0.35]);
  buildTallKelp(g, sp, ['#4d6b22', '#d9b63f', '#1c2205']);
  buildShoals(g, [{ x: -11, y: 11, z: -20, r: 6, h: 4.5, n: 420, sp: 0.42, s: 1.25, c: '#ffffff' }, { x: 17, y: 8.5, z: -14, r: 5, h: 2.5, n: 240, sp: -0.5, s: 1, c: '#ffd98a' }, { x: 2, y: 14, z: 14, r: 9, h: 3, n: 260, sp: 0.3, s: 1.2, c: '#c8f0ff' }]);
  const w = buildGreatWhale(), calf = buildGreatWhale(); calf.root.scale.setScalar(0.42); g.add(w.root, calf.root);
  gd.build(g, false);
  g.userData.tick = t => { const a = t * 0.035 - 1.9, p = (o, k, r, y) => { o.root.position.set(Math.cos(k) * r, y + Math.sin(t * 0.13 + r) * 0.8, Math.sin(k) * r); o.root.rotation.y = -k; o.tick(t + r); }; p(w, a, 25, 13); p(calf, a - 0.24, 21, 10.5); };
  return g;
}

// ---------------------------------------------------------------- 2. Living lanterns
function lanternTree(R, x, z, h, wood, bulbs, cols) {
  const y = groundH(x, z) - 0.3, lean = R() * TAU, trunk = [];
  for (let i = 0; i <= 8; i++) { const t = i / 8; trunk.push(new V3(x + Math.cos(lean) * t * t * h * 0.16 + Math.sin(t * 5) * h * 0.03, y + t * h * 0.8, z + Math.sin(lean) * t * t * h * 0.16)); }
  wood.push(tubeVar(trunk, t => h * 0.055 * (1.25 - t * 0.75) + (t < 0.06 ? h * 0.03 : 0), 9));
  const n = 9;
  for (let i = 0; i < n; i++) {
    const a = i * 2.4 + R(), base = trunk[5 + i % 4], L = h * (0.24 + R() * 0.2), pts = [];
    for (let k = 0; k <= 7; k++) { const t = k / 7; pts.push(new V3(base.x + Math.cos(a) * L * t, base.y + Math.sin(t * PI * 0.92) * L * 0.55 - t * t * L * 0.5, base.z + Math.sin(a) * L * t)); }
    wood.push(tubeVar(pts, t => h * 0.021 * (1 - t * 0.7), 5));
    const e = pts[7], r = h * (0.032 + R() * 0.024), b = sph(r, e.x, e.y - r * 0.9, e.z, 1, 1.25, 1, 12, 9), c = C(cols[Math.floor(R() * cols.length)]);
    vcolor(b, (o, X, Y) => o.copy(c).lerp(WHITE, 0.35 * smooth(-r, r, Y - e.y + r)).multiplyScalar(1.5)); bulbs.push(b);
    const b2 = pts[4], s = sph(r * 0.5, b2.x, b2.y - r * 0.7, b2.z, 1, 1.2, 1, 8, 6); vcolor(s, o => o.copy(c).multiplyScalar(1.4)); bulbs.push(s);
  }
}
function buildGiantJellies(parent, list) {
  const parts = [], prof = []; for (let i = 0; i <= 12; i++) { const a = i / 12 * PI * 0.56; prof.push(new THREE.Vector2(Math.sin(a) + 0.001, Math.cos(a) * 0.72)); }
  const tag = (g, k) => { strip(g); g.setAttribute('aK', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count).fill(k), 1)); return g; };
  parts.push(tag(new THREE.LatheGeometry(prof, 48), 0));
  const core = new THREE.LatheGeometry(prof, 24); core.scale(0.55, 0.62, 0.55); parts.push(tag(core, 1));
  for (let i = 0; i < 5; i++) { const a = i / 5 * TAU, pts = []; for (let k = 0; k <= 16; k++) { const t = k / 16; pts.push(new V3(Math.cos(a) * 0.2 + Math.sin(t * 10 + i) * 0.1, 0.2 - t * 2.6, Math.sin(a) * 0.2 + Math.cos(t * 9 + i) * 0.1)); } parts.push(tag(tubeVar(pts, t => 0.11 * (1 - t * 0.85) * (1 + 0.35 * Math.sin(t * 40)), 6), 1)); }
  for (let i = 0; i < 22; i++) { const a = i / 22 * TAU, pts = []; for (let k = 0; k <= 14; k++) pts.push(new V3(Math.cos(a) * 0.96, -0.12 - k / 14 * (2.6 + (i % 4) * 0.5), Math.sin(a) * 0.96)); parts.push(tag(tubeVar(pts, t => 0.014 * (1 - t * 0.6), 3), 2)); }
  const g = mergeGeometries(parts, false);
  g.setAttribute('aP', new THREE.InstancedBufferAttribute(new Float32Array(list.flatMap(j => [j.x, j.y, j.z, j.s])), 4));
  g.setAttribute('aC', new THREE.InstancedBufferAttribute(new Float32Array(list.flatMap(j => { const c = C(j.c); return [c.r, c.g, c.b]; })), 3));
  const m = new THREE.ShaderMaterial({ uniforms: { uTime: U.time, uFogD: LU.uFogD, uN: U.night }, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
    vertexShader: `attribute float aK; attribute vec4 aP; attribute vec3 aC; uniform float uTime; varying vec3 vC; varying float vK; varying vec3 vN; varying vec3 vV; varying vec3 vP;
      void main(){ vec3 p = position; float ph = aP.x + aP.z, t = uTime * 0.8 + ph, pu = sin(t - max(-p.y, 0.0) * 1.2);
        p.xz *= 1.0 - 0.10 * pu * smoothstep(0.9, -0.1, p.y); p.y += 0.06 * pu * step(-0.2, p.y);
        float l = max(-p.y, 0.0); p.x += sin(uTime * 0.6 + l * 1.7 + position.z * 3.0 + ph) * l * 0.13; p.z += cos(uTime * 0.5 + l * 1.5 + position.x * 3.0) * l * 0.13;
        vec3 w = p * aP.w + aP.xyz + vec3(sin(uTime * 0.05 + ph) * 4.0, sin(uTime * 0.13 + ph) * 1.3, cos(uTime * 0.04 + ph) * 4.0);
        vec4 mv = viewMatrix * vec4(w, 1.0); vV = mv.xyz; vN = mat3(viewMatrix) * normal; vP = position; vK = aK; vC = aC; gl_Position = projectionMatrix * mv; }`,
    fragmentShader: `uniform float uTime; uniform float uFogD; uniform float uN; varying vec3 vC; varying float vK; varying vec3 vN; varying vec3 vV; varying vec3 vP;
      void main(){ float d = length(vV), f = pow(1.0 - abs(dot(normalize(vN), vV / d)), 1.8), a = atan(vP.z, vP.x), I; vec3 c = vC;
        if (vK < 0.5) { float rib = pow(0.5 + 0.5 * cos(a * 16.0), 8.0), rim = smoothstep(0.25, -0.12, vP.y); I = 0.07 + f * 0.75 + rib * 0.16 + rim * 0.35; c = mix(vC, vec3(0.75, 0.95, 1.0), rim * 0.5); }
        else if (vK < 1.5) { I = 0.12 + f * 0.4; c = mix(vC, vec3(1.0, 0.45, 0.8), 0.6); I *= smoothstep(-2.6, -0.5, vP.y) * 0.9 + 0.1; }
        else { I = 0.55 * smoothstep(-3.6, -0.2, vP.y) * (0.5 + 0.5 * sin(vP.y * 7.0 + uTime * 2.2)); }
        gl_FragColor = vec4(c * I * mix(0.45, 1.15, uN) * exp(-pow(d * uFogD * 0.8, 1.5)) * smoothstep(1.5, 6.0, d), 1.0); }` });
  const mesh = new THREE.InstancedMesh(g, m, list.length); mesh.frustumCulled = false; mesh.renderOrder = 6; parent.add(mesh);
}
function buildLanterns() {
  const g = new THREE.Group(), R = rng(222), gd = new Garden(2), geos = [], wood = [], bulbs = [], cols = ['#25e6d2', '#ff5fc8', '#8a6bff', '#ffc65c', '#4fb0ff'];
  geos.push(greatArch(-28, -30, 9, -42, 17, 3.4, 5));
  for (const [x, z, h, r] of [[-42, -36, 19, 5.5], [31, -40, 21, 6], [47, -10, 18, 6], [40, 28, 17, 5], [4, 50, 19, 6.5], [-36, 37, 18, 5.5], [-50, 0, 20, 6]]) geos.push(stack(x, z, h, r, R() * 80));
  g.add(rockGroup(geos, gd, 56, ['#2a3568', '#5a66a4', '#a3a4dc', '#c063c0', '#38b0a8']));
  for (let i = 0; i < 17; i++) { const a = i / 17 * TAU + R() * 0.25, r = 35 + R() * 8; lanternTree(R, Math.cos(a) * r, Math.sin(a) * r, 8 + R() * 7, wood, bulbs, cols); }
  for (let i = 0, n = 0; i < 300 && n < 11; i++) { const a = R() * TAU, r = Math.sqrt(R()) * 29, x = Math.cos(a) * r, z = Math.sin(a) * r; if (lkBusy(x, z, 0.3) || LK.colliders.some(c => Math.hypot(c.x - x, c.z - z) < c.r + 1.6)) continue; lanternTree(R, x, z, 2.6 + R() * 2.4, wood, bulbs, cols); n++; }
  const wg = merge(wood); vcolor(wg, (c, x, y, z, nx, ny) => c.set('#3d2f6b').lerp(C('#8f6fd0'), smooth(-0.4, 0.9, ny)));
  g.add(new THREE.Mesh(wg, std('#ffffff', { vc: true, r: 0.6, em: '#1b1140', ck: 0.6 })), new THREE.Mesh(mergeGeometries(bulbs, false), new THREE.MeshBasicMaterial({ vertexColors: true })));
  buildGiantJellies(g, [{ x: -10, y: 13, z: -29, s: 4.6, c: '#3f8cff' }, { x: 11, y: 14.5, z: -33, s: 5.2, c: '#9a55ff' }, { x: 25, y: 12.5, z: -8, s: 3.2, c: '#22d9d0' }, { x: -27, y: 15, z: -8, s: 4.4, c: '#ff4fb8' }, { x: 17, y: 14, z: 21, s: 4, c: '#4aa0ff' }, { x: -16, y: 13, z: 25, s: 4.4, c: '#8a5cff' }, { x: 1, y: 20, z: 1, s: 3.6, c: '#2fc9e8' }]);
  buildShoals(g, [{ x: -4, y: 8.5, z: -18, r: 8, h: 2.5, n: 260, sp: 0.35, s: 1, c: '#7fe8ff' }, { x: 14, y: 8, z: 10, r: 6, h: 2, n: 160, sp: -0.4, s: 0.9, c: '#c8a0ff' }]);
  gd.build(g, false); return g;
}

// ---------------------------------------------------------------- 3. Painted storybook: a drowned town, long since made friends with the sea
function buildStorybook() {
  const g = new THREE.Group(), R = rng(333), gd = new Garden(3), st = [], lit = [];
  const put = (geo, x, y, z, ry = 0, rz = 0) => { if (rz) geo.rotateZ(rz); if (ry) geo.rotateY(ry); geo.translate(x, y, z); st.push(strip(geo)); return geo; };
  const column = (x, z, h, r, tilt = 0, cap = true) => {
    const y = groundH(x, z) - 0.6, fl = new THREE.CylinderGeometry(r * 0.86, r, h, 28, 8), p = fl.attributes.position;
    for (let i = 0; i < p.count; i++) { const a = Math.atan2(p.getZ(i), p.getX(i)), k = 1 - 0.07 * Math.abs(Math.cos(a * 7)); p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k); }
    fl.computeVertexNormals(); fl.translate(0, h / 2, 0); put(fl, x, y, z, R() * TAU, tilt);
    put(new THREE.CylinderGeometry(r * 1.35, r * 1.45, 0.5, 20), x, y + 0.45, z);
    if (cap && !tilt) { put(new THREE.CylinderGeometry(r * 1.45, r * 0.95, 0.5, 20), x, y + h + 0.2, z); put(new THREE.BoxGeometry(r * 3, 0.35, r * 3), x, y + h + 0.6, z, R()); }
    return y + h;
  };
  // the round temple, its dome half open to the light
  const cx = -6, cz = -40, gy = groundH(cx, cz), top = gy + 11;
  for (let i = 0; i < 4; i++) put(new THREE.CylinderGeometry(11.5 - i * 0.7, 11.8 - i * 0.7, 0.6, 48), cx, gy - 0.6 + i * 0.55, cz);
  for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; const x = cx + Math.cos(a) * 8, z = cz + Math.sin(a) * 8, c = new THREE.CylinderGeometry(0.62, 0.72, 9.4, 20); put(c, x, gy + 5.8, z); put(new THREE.CylinderGeometry(1.0, 0.65, 0.6, 16), x, gy + 10.4, z); }
  put(new THREE.TorusGeometry(8, 0.75, 8, 60).rotateX(PI / 2), cx, top, cz); put(new THREE.TorusGeometry(8.25, 0.45, 8, 60).rotateX(PI / 2), cx, top + 0.8, cz);
  const dome = new THREE.SphereGeometry(8, 48, 16, 0.6, PI * 1.62, 0.16, PI / 2 - 0.16); dome.scale(1, 0.8, 1); const inn = dome.clone().scale(0.95, 0.95, 0.95); inn.index.array.reverse(); inn.computeVertexNormals();
  put(dome, cx, top + 1, cz); put(inn, cx, top + 1, cz);
  // an arcade marching off into the haze on each side
  const arcade = (ang, n, r, step) => { for (let i = 0; i < n; i++) { const a = ang + i * step, x = Math.cos(a) * r, z = Math.sin(a) * r, y = groundH(x, z) - 0.8, w = r * step, H = 9.5 + (i % 3) * 0.2, broken = i === n - 2;
    const s = new THREE.Shape(); s.moveTo(-w / 2, 0); s.lineTo(-w / 2, H); if (broken) { s.lineTo(-w * 0.12, H - 0.4); s.lineTo(-w * 0.2, H - 2.6); s.lineTo(-w * 0.34, H - 3.8); s.lineTo(-w * 0.34, 0); } else { s.lineTo(w / 2, H); s.lineTo(w / 2, 0); s.lineTo(w * 0.34, 0); s.lineTo(w * 0.34, H - 4); s.absarc(0, H - 4, w * 0.34, 0, PI, false); s.lineTo(-w * 0.34, 0); }
    const e = new THREE.ExtrudeGeometry(s, { depth: 1.5, bevelEnabled: true, bevelSize: 0.12, bevelThickness: 0.12, bevelSegments: 2, curveSegments: 14 }); e.translate(0, 0, -0.75); put(e, x, y, z, -a + PI / 2); } };
  arcade(-1.18, 7, 41, 0.17); arcade(-3.15, 6, 41, 0.17); arcade(0.9, 5, 42, 0.17);
  for (const [x, z, h, r] of [[-20, -14, 3.2, 0.55], [20, -16, 5.4, 0.6], [22, 9, 2.4, 0.55], [-12, 24, 4.6, 0.6], [-28, 9, 5.8, 0.65], [9, -27, 4, 0.55]]) { column(x, z, h, r, 0, h > 4.5); LK.colliders.push({ x, z, r: r * 1.5, look: 3 }); }
  // the old lighthouse, still faithfully turning
  const lx = 25, lz = -39, ly = groundH(lx, lz) - 1, tw = new THREE.LatheGeometry([[5.2, 0], [4.6, 1.5], [3.4, 3], [2.9, 9], [2.45, 15], [2.4, 16.4], [3.3, 17], [3.3, 17.5], [1.7, 17.6], [0, 17.6]].map(([x, y]) => new THREE.Vector2(x, y)), 36);
  strip(tw); tw.translate(lx, ly, lz); vcolor(tw, (c, x, y) => { const k = Math.floor((y - ly - 3) / 2.9); c.set(y - ly < 3 || k % 2 ? '#fff0d2' : '#e8705a'); });
  const twm = new THREE.Mesh(tw, ROCK); g.add(twm);
  mk(new THREE.CylinderGeometry(1.5, 1.5, 2.4, 20), new THREE.MeshBasicMaterial({ color: C('#ffd27a').multiplyScalar(1.6) }), lx, ly + 18.8, lz, g, false);
  mk(new THREE.SphereGeometry(2, 28, 14, 0, TAU, 0, PI / 2), M.brass, lx, ly + 20, lz, g, false); mk(new THREE.SphereGeometry(0.35, 12, 10), M.brass, lx, ly + 22.2, lz, g, false);
  for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; mk(new THREE.CylinderGeometry(0.09, 0.09, 2.5, 6), M.brassDark, lx + Math.cos(a) * 1.6, ly + 18.8, lz + Math.sin(a) * 1.6, g, false); }
  const beamG = new THREE.CylinderGeometry(6.5, 0.7, 46, 24, 1, true); beamG.translate(0, 23, 0); beamG.rotateX(PI / 2);
  const beam = new THREE.Group(); beam.position.set(lx, ly + 18.8, lz); beam.rotation.x = 0.13; const bm = new THREE.ShaderMaterial({ uniforms: { uN: U.night }, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, vertexShader: 'varying float vZ; varying vec3 vN; varying vec3 vV; void main(){ vZ = position.z / 46.0; vec4 m = modelViewMatrix * vec4(position, 1.0); vN = normalMatrix * normal; vV = m.xyz; gl_Position = projectionMatrix * m; }', fragmentShader: 'uniform float uN; varying float vZ; varying vec3 vN; varying vec3 vV; void main(){ float f = pow(abs(dot(normalize(vN), normalize(vV))), 2.0); gl_FragColor = vec4(vec3(1.0, 0.8, 0.45) * f * pow(1.0 - vZ, 1.6) * (0.1 + 0.4 * uN), 1.0); }' });
  for (const s of [0, PI]) { const b = new THREE.Mesh(beamG, bm); b.rotation.y = s; b.renderOrder = 6; b.frustumCulled = false; beam.add(b); } g.add(beam);
  const sg = mergeGeometries(st, false), cream = C('#f2dcb2'), warm = C('#d9a878'), sh = C('#7d6f8c'), mossA = C('#7fa65a'), mossB = C('#d9738a');
  vcolor(sg, (c, x, y, z, nx, ny) => { const n = lkNoise(x * 0.4, y * 0.4, z * 0.4); c.copy(cream).lerp(warm, smooth(0.42, 0.66, n) * 0.8).lerp(sh, smooth(0.2, -0.9, ny) * 0.5); if (ny > 0.3) c.lerp(n > 0.5 ? mossA : mossB, smooth(0.3, 0.8, ny) * 0.75); });
  gd.onto(sg, Math.round(300 * LKQ), 0.7, 2.4);
  const ruins = new THREE.Mesh(sg, ROCK); ruins.castShadow = ruins.receiveShadow = true; g.add(ruins);
  const geos = []; for (const [x, z, h, r] of [[-36, -46, 23, 7], [47, -30, 20, 7], [44, 24, 16, 6], [8, 51, 18, 7], [-48, 14, 19, 7], [6, -62, 24, 9]]) geos.push(stack(x, z, h, r, R() * 80));
  g.add(rockGroup(geos, gd, 40, ['#4f5486', '#b98d95', '#ffd9a0', '#e0708a', '#8fae5a']));
  buildTallKelp(g, ringSpots(R, Math.round(44 * LKQ), 36, 47), ['#3f6b4a', '#e8b860', '#1c1a08']);
  buildShoals(g, [{ x: -6, y: 9, z: -24, r: 9, h: 3, n: 300, sp: 0.35, s: 1.25, c: '#ffb36b' }, { x: 14, y: 8.5, z: 6, r: 6, h: 2, n: 170, sp: -0.4, s: 1.1, c: '#ff8f9f' }]);
  const w = buildGreatWhale(); g.add(w.root); gd.build(g, false);
  g.userData.tick = t => { beam.rotation.y = t * 0.22; const a = t * 0.03 - 1.2; w.root.position.set(Math.cos(a) * 31, 17 + Math.sin(t * 0.13), Math.sin(a) * 31); w.root.rotation.y = -a; w.tick(t); };
  return g;
}
