// ---------------------------------------------------------------- the big scenery: arches, sea stacks, tall kelp, shoals, whales, lantern trees and great jellies
// a tall sea stack: narrow waist, broad shoulders, worn into ledges
function stack(x, z, h, r, seed) {
  const N = 34, S = 44, pos = [], idx = [], y0 = groundH(x, z) - 1.5;
  for (let k = 0; k <= S; k++) for (let i = 0; i < N; i++) {
    const t = k / S, a = i / N * TAU, cx = Math.cos(a), cz = Math.sin(a), y = t * h;
    let q = lerp(1.35, 0.72, smooth(0, 0.35, t)); q = lerp(q, 1.12, smooth(0.35, 0.8, t)); q *= Math.sqrt(Math.max(0, 1 - Math.pow(Math.max(0, (t - 0.82) / 0.18), 2.4)));
    const n = noise3(cx * 1.2 + seed, y * 0.16, cz * 1.2 - seed), led = (y * 0.3 + n * 5) % 1;
    const R = r * q * (0.62 + n * 0.78 + 0.1 * smooth(0, 0.75, led) * (1 - smooth(0.8, 1, led)));
    pos.push(x + cx * R + Math.sin(y * 0.12 + seed) * r * 0.22, y0 + y, z + cz * R);
  }
  for (let k = 0; k < S; k++) for (let i = 0; i < N; i++) { const a = k * N + i, b = k * N + (i + 1) % N, c = a + N, d = b + N; idx.push(a, c, b, b, c, d); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
function greatArch(x0, z0, x1, z1, h, r, seed) {
  const pts = [], y0 = groundH(x0, z0) - 2, y1 = groundH(x1, z1) - 2;
  for (let i = 0; i <= 40; i++) { const t = i / 40, a = t * PI; pts.push(new V3(lerp(x0, x1, 0.5 - Math.cos(a) * 0.5), lerp(y0, y1, t) + Math.pow(Math.sin(a), 0.75) * h, lerp(z0, z1, 0.5 - Math.cos(a) * 0.5) + Math.sin(t * 7 + seed) * 0.8)); }
  const g = tubeVar(pts, t => r * (1.35 - Math.sin(t * PI) * 0.6), 22), p = g.attributes.position, n = g.attributes.normal;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = (noise3(x * 0.32 + seed, y * 0.32, z * 0.32) - 0.42) * r * 1.7; p.setXYZ(i, x + n.getX(i) * k, y + n.getY(i) * k * 0.8, z + n.getZ(i) * k); }
  g.computeVertexNormals(); return g;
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
  causticify(mat, { k: 0.7, key: 'tallkelp', vBegin: `{ vec3 ip = vec3(instanceMatrix[3][0], 0.0, instanceMatrix[3][2]); float hh = position.y * 0.05; float ph = ip.x * 0.2 + ip.z * 0.16;
    transformed.x += (sin(uTime * 0.5 + ph - hh * 2.4) * 2.2 + sin(uTime * 1.1 + ph * 2.0 + position.y * 0.5) * 0.18) * hh * hh * 1.3; transformed.z += cos(uTime * 0.42 + ph - hh * 2.0) * 1.5 * hh * hh; }` });
  const m = new THREE.InstancedMesh(g, mat, spots.length), d = new THREE.Object3D();
  spots.forEach(([x, z, s], i) => { d.position.set(x, groundH(x, z) - 0.2, z); d.rotation.y = R() * TAU; const sy = Math.min(s, (SURFACE - 2 - d.position.y) / H); d.scale.set(1.1, sy, 1.1); d.updateMatrix(); m.setMatrixAt(i, d.matrix); });
  m.frustumCulled = false; parent.add(m);
}
function rockGroup(geos, gd, n, pal, s0 = 0.9, s1 = 3.6) {
  geos.forEach(g => { rockColours(g, pal); gd.onto(g, Math.round(n * DETAIL), s0, s1); });
  const m = new THREE.Mesh(mergeGeometries(geos, false), ROCK); m.castShadow = false; return m;
}
const ringSpots = (R, n, r0, r1, a0 = 0, a1 = TAU) => { const l = []; for (let i = 0; i < n; i++) { const a = lerp(a0, a1, R()), r = lerp(r0, r1, R()); l.push([Math.cos(a) * r, Math.sin(a) * r, 0.75 + R() * 0.4]); } return l; };

// ---------------------------------------------------------------- big shoals, moved entirely by the graphics chip
function buildShoals(parent, balls) {
  const g = merge([sph(0.13, 0, 0, 0, 0.42, 0.8, 1.7, 7, 5), (() => { const t = new THREE.BufferGeometry(); t.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, -0.17, 0, 0.13, -0.36, 0, -0.13, -0.36], 3)); t.setIndex([0, 1, 2, 0, 2, 1]); t.computeVertexNormals(); return t; })()]);
  vcolor(g, (c, x, y, z) => { c.set('#dfeef2').lerp(C('#3f8fb0'), smooth(-0.02, 0.07, y)); if (z < -0.18) c.set('#ffc145'); });
  const n = Math.round(balls.reduce((a, b) => a + b.n, 0) * DETAIL), R = rng(77), A = new Float32Array(n * 4), B = new Float32Array(n * 4), T = [];
  for (let i = 0; i < n; i++) { let k = R() * balls.reduce((a, b) => a + b.n, 0), b = balls[0]; for (const o of balls) { if (k < o.n) { b = o; break; } k -= o.n; } A.set([R() * TAU, b.r * (0.35 + 0.65 * Math.sqrt(R())), (R() * 2 - 1) * b.h, b.sp * (0.85 + R() * 0.3)], i * 4); B.set([b.x, b.y, b.z, b.s * (0.75 + R() * 0.5)], i * 4); T.push(C(b.c).lerp(WHITE, R() * 0.4)); }
  g.setAttribute('aA', new THREE.InstancedBufferAttribute(A, 4)); g.setAttribute('aB', new THREE.InstancedBufferAttribute(B, 4));
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.3, metalness: 0.35 });
  causticify(m, { k: 0.5, key: 'shoal', vHead: `attribute vec4 aA; attribute vec4 aB;
    vec3 shoal(float t){ float a = aA.x + t * aA.w; float r = aA.y * (1.0 + 0.22 * sin(a * 2.0 + t * 0.3)); return vec3(cos(a) * r, aA.z * cos(a * 1.5 + aA.x) + sin(t * 0.4) * 1.2, sin(a) * r) + aB.xyz + vec3(sin(t * 0.07) * 6.0, 0.0, cos(t * 0.05) * 5.0); }\n`,
    fReplace: [['#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += vColor.rgb * 0.28;']],
    vBegin: `{ vec3 c0 = shoal(uTime); vec3 f = normalize(shoal(uTime + 0.15) - c0); vec3 s = normalize(cross(vec3(0.0, 1.0, 0.0), f)); vec3 u = cross(f, s); vec3 q = position * aB.w; q.x += sin(uTime * 11.0 + aA.x * 9.0 + position.z * 9.0) * 0.05 * aB.w; transformed = c0 + s * q.x + u * q.y + f * q.z;
      #ifndef FLAT_SHADED
        vNormal = normalize(normalMatrix * (s * normal.x + u * normal.y + f * normal.z));
      #endif
    }` });
  const mesh = new THREE.InstancedMesh(g, m, n), I = new THREE.Matrix4(); for (let i = 0; i < n; i++) { mesh.setMatrixAt(i, I); mesh.setColorAt(i, T[i]); }
  mesh.frustumCulled = false; parent.add(mesh); return mesh;
}

// ---------------------------------------------------------------- the whales
function buildWhale() {
  const root = new THREE.Group(), pts = []; for (let i = 0; i <= 30; i++) { const t = i / 30; pts.push(new V3(0, Math.pow(t, 2.2) * 0.9, 7.5 - t * 16)); }
  const prof = t => 2.15 * Math.pow(Math.sin(PI * Math.min(1, Math.pow(t, 0.62) * 0.93 + 0.035)), 0.85) + 0.12;
  const g = tubeVar(pts, prof, 30), top = C('#2d5876'), side = C('#4f86a3'), bel = C('#e6eee8');
  vcolor(g, (c, x, y, z, nx, ny) => { c.copy(side).lerp(top, smooth(-0.1, 0.7, ny)); const b = smooth(-0.05, -0.4, ny) * smooth(-7, -1, z); c.lerp(bel, b); if (b > 0.3 && z > 0) c.multiplyScalar(0.8 + 0.2 * smooth(-0.3, 0.3, Math.sin(Math.atan2(nx, -ny) * 26))); if (ny > 0 && fbm(x * 2, z * 2) > 0.66) c.lerp(bel, 0.35); });
  const m = std('#ffffff', { vc: true, r: 0.55, ck: 0.9, em: '#1b4256' }); mk(g, m, 0, 0, 0, root, false).scale.set(1, 0.88, 1);
  const fm = std('#3c6c8a', { r: 0.55, ck: 0.7 }), fins = [];
  for (const s of [-1, 1]) { const h = new THREE.Group(); h.position.set(s * 1.7, -0.6, 3); root.add(h); const f = tubeVar([new V3(0, 0, 0), new V3(s * 1.6, -0.2, -0.6), new V3(s * 3.2, -0.5, -1.7), new V3(s * 4.3, -0.6, -3)], t => 0.62 * (1 - t * 0.75), 10); f.scale(1, 0.4, 1); f.computeVertexNormals(); mk(f, fm, 0, 0, 0, h, false); fins.push([h, s]); mk(new THREE.SphereGeometry(0.13, 14, 10), M.eye, s * 1.76, -0.15, 4.6, root, false); }
  const tail = new THREE.Group(); tail.position.set(0, 0.85, -8.2); root.add(tail);
  for (const s of [-1, 1]) { const f = tubeVar([new V3(0, 0, 0.3), new V3(s * 1.3, 0, -0.5), new V3(s * 2.7, 0.05, -1.6)], t => 0.6 * (1 - t * 0.8), 10); f.scale(1, 0.25, 1); f.computeVertexNormals(); mk(f, fm, 0, 0, 0, tail, false); }
  return { root, tick(t) { tail.rotation.x = Math.sin(t * 0.7) * 0.32; fins.forEach(([h, s]) => { h.rotation.z = s * (Math.sin(t * 0.7 + 1) * 0.22 - 0.1); }); root.rotation.x = Math.sin(t * 0.7 + 1.2) * 0.05; } };
}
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
const JELLIES = [{ x: -10, y: 13, z: -29, s: 4.6, c: '#3f8cff' }, { x: 11, y: 14.5, z: -33, s: 5.2, c: '#9a55ff' }, { x: 25, y: 12.5, z: -8, s: 3.2, c: '#22d9d0' }, { x: -27, y: 15, z: -8, s: 4.4, c: '#ff4fb8' }, { x: 17, y: 14, z: 21, s: 4, c: '#4aa0ff' }, { x: -16, y: 13, z: 25, s: 4.4, c: '#8a5cff' }, { x: 1, y: 20, z: 1, s: 3.6, c: '#2fc9e8' }];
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
  const m = new THREE.ShaderMaterial({ uniforms: { uTime: U.time, uFogD: SEA.uFogD, uN: U.night }, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
    vertexShader: `attribute float aK; attribute vec4 aP; attribute vec3 aC; uniform float uTime; varying vec3 vC; varying float vK; varying vec3 vN; varying vec3 vV; varying vec3 vP;
      void main(){ vec3 p = position; float ph = aP.x + aP.z; float t = uTime * 0.8 + ph; float pu = sin(t - max(-p.y, 0.0) * 1.2);
        p.xz *= 1.0 - 0.10 * pu * smoothstep(0.9, -0.1, p.y); p.y += 0.06 * pu * step(-0.2, p.y);
        float l = max(-p.y, 0.0); p.x += sin(uTime * 0.6 + l * 1.7 + position.z * 3.0 + ph) * l * 0.13; p.z += cos(uTime * 0.5 + l * 1.5 + position.x * 3.0) * l * 0.13;
        vec3 w = p * aP.w + aP.xyz + vec3(sin(uTime * 0.05 + ph) * 4.0, sin(uTime * 0.13 + ph) * 1.3, cos(uTime * 0.04 + ph) * 4.0);
        vec4 mv = viewMatrix * vec4(w, 1.0); vV = mv.xyz; vN = mat3(viewMatrix) * normal; vP = position; vK = aK; vC = aC; gl_Position = projectionMatrix * mv; }`,
    fragmentShader: `uniform float uTime; uniform float uFogD; uniform float uN; varying vec3 vC; varying float vK; varying vec3 vN; varying vec3 vV; varying vec3 vP;
      void main(){ float d = length(vV); float f = pow(1.0 - abs(dot(normalize(vN), vV / d)), 1.8); float a = atan(vP.z, vP.x); float I; vec3 c = vC;
        if (vK < 0.5) { float rib = pow(0.5 + 0.5 * cos(a * 16.0), 8.0), rim = smoothstep(0.25, -0.12, vP.y); I = 0.07 + f * 0.75 + rib * 0.16 + rim * 0.35; c = mix(vC, vec3(0.75, 0.95, 1.0), rim * 0.5); }
        else if (vK < 1.5) { I = 0.12 + f * 0.4; c = mix(vC, vec3(1.0, 0.45, 0.8), 0.6); I *= smoothstep(-2.6, -0.5, vP.y) * 0.9 + 0.1; }
        else { I = 0.55 * smoothstep(-3.6, -0.2, vP.y) * (0.5 + 0.5 * sin(vP.y * 7.0 + uTime * 2.2)); }
        gl_FragColor = vec4(c * I * 1.15 * uN * exp(-pow(d * uFogD * 0.8, 1.5)) * smoothstep(1.5, 6.0, d), 1.0); }` });
  const mesh = new THREE.InstancedMesh(g, m, list.length); mesh.frustumCulled = false; mesh.renderOrder = 6; parent.add(mesh); return mesh;
}

// Everything beyond the reef's edge. By day it is a sunlit cathedral of rock; after dark the lantern trees light and the great jellies drift in.
function buildGiants(gd) {
  const g = new THREE.Group(), R = rng(111), geos = [];
  geos.push(greatArch(-25, -33, 17, -38, 21, 3.6, 2), greatArch(24, -31, 41, 3, 17, 3.0, 7), greatArch(-37, -20, -33, 23, 18, 3.2, 12));
  for (const [x, z, h, r] of [[-44, -40, 25, 6], [2, -58, 24, 8], [29, -47, 23, 5.5], [48, -22, 24, 6.5], [46, 22, 20, 6], [18, 47, 21, 6], [-16, 48, 23, 7], [-45, 34, 21, 5.5], [-52, -6, 24, 7], [-15, -50, 18, 4.5]]) geos.push(stack(x, z, h, r, R() * 80));
  g.add(rockGroup(geos, gd, 46, ['#2f5263', '#7d9a99', '#e0cfa2', '#d2738f', '#7fae62']));
  const sp = ringSpots(R, Math.round(70 * DETAIL), 35, 47); for (const k of KELP_GROVES) for (let i = 0; i < 9 * DETAIL; i++) sp.push([k.x + (R() - 0.5) * k.r * 1.8, k.z + (R() - 0.5) * k.r * 1.8, 0.7 + R() * 0.35]);
  buildTallKelp(g, sp, ['#4d6b22', '#d9b63f', '#1c2205']);
  const shoals = buildShoals(g, [{ x: -11, y: 11, z: -20, r: 6, h: 4.5, n: 420, sp: 0.42, s: 1.25, c: '#ffffff' }, { x: 17, y: 8.5, z: -14, r: 5, h: 2.5, n: 240, sp: -0.5, s: 1, c: '#ffd98a' }, { x: 2, y: 14, z: 14, r: 9, h: 3, n: 260, sp: 0.3, s: 1.2, c: '#c8f0ff' }]);
  const wood = [], bulbs = [], cols = ['#25e6d2', '#ff5fc8', '#8a6bff', '#ffc65c', '#4fb0ff'], small = [];
  for (let i = 0; i < 17; i++) { const a = i / 17 * TAU + R() * 0.25, r = 35 + R() * 8; lanternTree(R, Math.cos(a) * r, Math.sin(a) * r, 8 + R() * 7, wood, bulbs, cols); }
  for (let i = 0; i < 400 && small.length < 11; i++) { const a = R() * TAU, r = Math.sqrt(R()) * 29, x = Math.cos(a) * r, z = Math.sin(a) * r; if (busy(x, z, 0.5) || Math.hypot(x - START.x, z - START.z - 4) < 9 || small.some(t => Math.hypot(t.x - x, t.z - z) < 4)) continue; lanternTree(R, x, z, 2.6 + R() * 2.4, wood, bulbs, cols); small.push({ x, z, r: 0.35 }); }
  colliders.push(...small);
  const wg = merge(wood); vcolor(wg, (c, x, y, z, nx, ny) => c.set('#40405e').lerp(C('#9a90c4'), smooth(-0.4, 0.9, ny)));
  const wm = std('#ffffff', { vc: true, r: 0.6, em: '#120c2a', ck: 0.6 }); wm.userData.near = true;
  const bulbM = new THREE.MeshBasicMaterial({ vertexColors: true });
  g.add(new THREE.Mesh(wg, wm), new THREE.Mesh(mergeGeometries(bulbs, false), bulbM));
  const jellies = buildGiantJellies(g, JELLIES);
  const whale = buildWhale(), calf = buildWhale(); calf.root.scale.setScalar(0.42); g.add(whale.root, calf.root); scene.add(g);
  let home = 0, sang = false; // home: how much of the reef has come back, eased
  return { tick(dt, t) {
    const n = Object.keys(S.restored).length; home = damp(home, n / 6, 0.5, dt);
    shoals.count = Math.round(shoals.instanceMatrix.count * (0.08 + 0.92 * home)); // fish return as the reef does
    jellies.visible = nightNow > 0.04; jellies.count = Math.min(JELLIES.length, 2 + n);
    bulbM.color.setScalar(lerp(0.55, 0.55 + 0.45 * home, nightNow));
    const a = t * 0.035 - 1.9, swim = (o, k, r, y) => { o.root.position.set(Math.cos(k) * r, y + Math.sin(t * 0.13 + r) * 0.8, Math.sin(k) * r); o.root.rotation.y = -k; o.tick(t + r); };
    const far = lerp(46, 0, smooth(0, 0.33, home)); swim(whale, a, 25 + far, 13); calf.root.visible = home > 0.45; if (calf.root.visible) swim(calf, a - 0.24, 21, 10.5);
    const wd = whale.root.position.distanceTo(camera.position);
    if (wd < 24 && !sang) { sang = true; sfx('whale'); if (G.mode === 'play') { S.whale = (S.whale || 0) + 1; save(); } } else if (wd > 38) sang = false;
  } };
}
