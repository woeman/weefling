// ---------------------------------------------------------------- rock with weight, and coral gardens that wake with their patch
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
const DETAIL = PHONE ? 0.45 : 1; // how much scenery a phone gets
const noise3 = (x, y, z) => (fbm(x + y * 0.31 + 11, z - y * 0.47) + fbm(y * 0.83 + 5, x * 0.6 + z * 0.8)) * 0.5;
const ROCK = std(0xffffff, { vc: true, r: 0.9, ck: 0.8 }); ROCK.userData.rock = true;
function rockColours(g, pal) {
  const [dk, md, lt, mossA, mossB] = pal.map(C);
  return vcolor(g, (c, x, y, z, nx, ny) => {
    c.copy(dk).lerp(md, smooth(-0.7, 0.3, ny)).lerp(lt, smooth(0.2, 1, ny) * 0.7);
    const n = noise3(x * 0.35, y * 0.35, z * 0.35);
    if (ny > 0.25) c.lerp(n > 0.5 ? mossA : mossB, smooth(0.25, 0.75, ny) * smooth(0.38, 0.55, Math.abs(n - 0.5) * 2 + 0.3) * 0.8);
  });
}
const ROCKPAL = ['#33505c', '#7d918d', '#cdbf9d', '#c56f86', '#6f9a5c'];
function weld(g) { for (const k of Object.keys(g.attributes)) if (k !== 'position') g.deleteAttribute(k); const w = mergeVertices(g, 0.002); w.computeVertexNormals(); return w; }
function boulder(x, y, z, r, sy, seed, det = 3) {
  const g = new THREE.IcosahedronGeometry(1, det), p = g.attributes.position, v = new V3();
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); v.multiplyScalar(0.7 + noise3(v.x * 1.3 + seed, v.y * 1.3, v.z * 1.3) * 0.65); p.setXYZ(i, v.x * r + x, v.y * r * sy + y, v.z * r + z); }
  return weld(g);
}
// ---------------------------------------------------------------- corals by the hundred
const O3 = new V3();
const curl = (R, a, len, lean, rise, n = 5, from = O3) => { const pts = []; let x = from.x, y = from.y, z = from.z, l = lean; for (let i = 0; i <= n; i++) { pts.push(new V3(x, y, z)); const s = len / n; x += Math.cos(a) * l * s; z += Math.sin(a) * l * s; y += rise * s; l *= 0.82; a += (R() - 0.5) * 0.7; } return pts; };
// lo: fewer facets, for phones and for corals that are always far away
const CORAL = {
  stag(lo) { const R = rng(41), g = []; for (let i = 0; i < 8; i++) { const a = i / 8 * TAU + R(), pts = curl(R, a, 0.7 + R() * 0.45, 0.55 + R() * 0.5, 1); g.push(tubeVar(pts, t => 0.075 * (1 - t * 0.55), lo ? 4 : 6)); for (let k = 2; k < 5; k++) if (R() < 0.8) g.push(tubeVar(curl(R, a + (R() - 0.5) * 3, 0.24 + R() * 0.14, 0.7, 1, 2, pts[k]), t => 0.045 * (1 - t * 0.5), lo ? 3 : 5)); } return [merge(g), 1.0, 0.12]; },
  plate(lo) { const g = [], R = rng(8); g.push(tubeVar([new V3(0, -0.1, 0), new V3(0.03, 0.4, 0), new V3(0, 0.95, 0.03)], t => 0.13 - t * 0.05, 7)); for (let k = 0; k < 3; k++) { const s = 0.78 - k * 0.17, h = new THREE.RingGeometry(0.02, s, lo ? 16 : 24, lo ? 2 : 3); h.rotateX(-PI / 2); const p = h.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), r = Math.hypot(x, z) / s, a = Math.atan2(z, x); p.setXYZ(i, x * (1 + Math.sin(a * 5 + k) * 0.08 * r), r * r * 0.12 + Math.sin(a * 7 + k * 2) * 0.035 * r, z * (1 + Math.sin(a * 3 + k) * 0.08 * r)); } h.computeVertexNormals(); h.translate((R() - 0.5) * 0.25, 0.42 + k * 0.27, (R() - 0.5) * 0.25); g.push(h); } return [merge(g), 1.0, 0]; },
  brain(lo) { const g = new THREE.SphereGeometry(0.5, lo ? 16 : 26, lo ? 9 : 14), p = g.attributes.position, v = new V3(); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const r = 1 + 0.05 * Math.sin(v.x * 26 + Math.sin(v.z * 15) * 2); p.setXYZ(i, v.x * r, v.y * r * 0.72 + 0.1, v.z * r); } g.computeVertexNormals(); return [strip(g), 0.5, 0]; },
  tubes(lo) { const g = [], R = rng(5); for (let i = 0; i < 6; i++) { const a = i * 2.4, d = i ? 0.17 + R() * 0.06 : 0, h = 0.5 + R() * 0.65; const pts = [new V3(Math.cos(a) * d * 0.5, -0.05, Math.sin(a) * d * 0.5), new V3(Math.cos(a) * d, h * 0.5, Math.sin(a) * d), new V3(Math.cos(a) * d * 1.35, h, Math.sin(a) * d * 1.35)]; g.push(tubeVar(pts, t => 0.075 + t * 0.045, lo ? 6 : 9)); const rim = new THREE.TorusGeometry(0.105, 0.028, lo ? 3 : 5, lo ? 7 : 10); rim.rotateX(PI / 2); rim.translate(pts[2].x, h, pts[2].z); g.push(rim); } return [merge(g), 1.1, 0.03]; },
  anem(lo) { const g = [sph(0.2, 0, 0.05, 0, 1, 0.8, 1, 10, 6)], R = rng(3), N = lo ? 18 : 26; for (let i = 0; i < N; i++) { const a = i * 2.39996, q = Math.sqrt((i + 0.5) / N); g.push(tubeVar(curl(R, a, 0.5 + R() * 0.15, 0.25 + q * 0.95, 0.95 - q * 0.45, 3, new V3(Math.cos(a) * q * 0.15, 0.12, Math.sin(a) * q * 0.15)), t => 0.028 * (1 + t * 0.35), lo ? 3 : 4)); } return [merge(g), 0.62, 0.5]; },
  rose(lo) { const g = [], R = rng(6); for (let i = 0; i < 9; i++) { const a = i * 2.4, w = 0.3 + i * 0.018, h = 0.62 - i * 0.03, out = 0.05 + i * 0.045, b = new THREE.PlaneGeometry(w * 2, h, lo ? 5 : 7, lo ? 3 : 4), p = b.attributes.position; for (let k = 0; k < p.count; k++) { const u = p.getX(k) / w, v = p.getY(k) / h + 0.5; p.setXYZ(k, u * w * (0.4 + v * 0.7), v * h * (1 - u * u * 0.3), out + v * v * (0.16 + i * 0.03) - u * u * 0.16 + Math.sin(u * 8 + i) * 0.04 * v); } b.rotateY(a); b.computeVertexNormals(); g.push(b); } return [merge(g), 0.6, 0.04]; },
  fan(lo) { const R = rng(12), parts = []; const grow = (a, an, len, r, d) => { const b = new V3(a.x + Math.sin(an) * len, a.y + Math.cos(an) * len, Math.sin(a.x * 5) * 0.03); parts.push(seg(a, b, r, r * 0.8, lo ? 3 : 4)); if (d <= 0) return; for (const s of [-1, 1]) grow(b, an + s * (0.24 + R() * 0.24), len * 0.83, r * 0.78, d - 1); }; grow(new V3(0, -0.05, 0), 0, 0.27, 0.035, lo ? 4 : 5); return [merge(parts), 1.25, 0.1]; },
  bulbs(lo) { const g = [], R = rng(9); for (let i = 0; i < 9; i++) { const a = i * 2.4, d = Math.sqrt(i / 9) * 0.32, r = 0.1 + R() * 0.09; g.push(sph(r, Math.cos(a) * d, r * 0.8 + (1 - d * 2) * 0.12, Math.sin(a) * d, 1, 1.1, 1, lo ? 7 : 9, lo ? 5 : 7)); } return [merge(g), 0.45, 0]; }
};
const CKINDS = Object.keys(CORAL);
const coralMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.62, side: THREE.DoubleSide });
coralMat.userData.near = true;
causticify(coralMat, {
  k: 0.6, key: 'garden', uniforms: { uRest: SEA.uRest, uPC: SEA.uPC, uGlow: SEA.uGlow },
  vHead: 'attribute float aPi; attribute float aSw; uniform float uRest[6]; uniform vec2 uPC[6]; varying float vGrow; varying float vTip;\n',
  vBegin: `{ vec3 ip = vec3(instanceMatrix[3][0], instanceMatrix[3][1], instanceMatrix[3][2]); int pi = int(aPi + 0.5);
      float g = clamp((uRest[pi] - distance(ip.xz, uPC[pi])) / 3.0, 0.0, 1.0); vGrow = g; vTip = color.r;
      float gm = g - 1.0; transformed *= mix(0.6, 1.0, 1.0 + 2.70158 * gm * gm * gm + 1.70158 * gm * gm);
      float hh = max(position.y, 0.0); transformed.x += sin(uTime * 1.2 + ip.x * 1.7 + hh * 2.0) * hh * aSw; transformed.z += cos(uTime + ip.z * 1.9 + hh * 1.6) * hh * aSw; }`,
  fHead: 'varying float vGrow; varying float vTip; uniform float uGlow;\n',
  fReplace: [['#include <color_fragment>', `vec3 vivid = vColor.rgb; float lum = dot(vivid, vec3(0.3, 0.59, 0.11));
      diffuseColor.rgb *= mix(mix(vec3(lum), vec3(0.80, 0.83, 0.82), 0.7), vivid, vGrow);`],
    ['#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      totalEmissiveRadiance += vivid * vGrow * (0.05 + uNight * uGlow * (0.12 + 0.62 * vTip * vTip) * (0.7 + 0.3 * sin(uTime * 1.2 + vCWorld.x * 0.6 + vCWorld.z * 0.4)));`]]
});
function nearestPatch(x, z) { let b = 0, bd = 1e9; PATCHES.forEach((p, i) => { const d = Math.hypot(x - p.x, z - p.z); if (d < bd) { bd = d; b = i; } }); return b; }
class Garden {
  constructor(seed) { this.R = rng(seed); this.l = Object.fromEntries(CKINDS.map(k => [k, []])); }
  add(x, y, z, s, kind, n) {
    const R = this.R, pi = nearestPatch(x, z), pal = PATCHES[pi].pal, c = C(pal[Math.floor(R() * pal.length)]);
    if (R() < 0.3) c.set(['#ff5f7e', '#ff9d4d', '#ffcf4a', '#c06bff', '#35d3c4', '#ff7fc0'][Math.floor(R() * 6)]);
    const h = {}; c.getHSL(h); c.setHSL(h.h + (R() - 0.5) * 0.03, Math.min(1, h.s * 0.94), h.l * (0.78 + R() * 0.2));
    this.l[kind || CKINDS[Math.floor(R() * CKINDS.length)]].push({ x, y, z, s, yaw: R() * TAU, c, pi, n });
  }
  // sprinkle over the upward faces of a rock
  onto(g, n, s0, s1) {
    const p = g.attributes.position, nn = g.attributes.normal, R = this.R;
    for (let i = 0, t = 0; i < n && t < n * 30; t++) { const k = Math.floor(R() * p.count), ny = nn.getY(k); if (ny < 0.35 || p.getY(k) < groundH(p.getX(k), p.getZ(k)) - 0.1) continue; i++; this.add(p.getX(k) - nn.getX(k) * 0.05, p.getY(k) - 0.06, p.getZ(k) - nn.getZ(k) * 0.05, s0 + R() * R() * ((Math.hypot(p.getX(k), p.getZ(k)) < 33 ? Math.min(s1, 1.35) : s1) - s0), null, [nn.getX(k), ny, nn.getZ(k)]); }
  }
  // Split into wedges, so whatever is behind the camera is never drawn. Only the bigger corals the diver can walk up to are fully detailed and cast shadows.
  build(parent) {
    for (const [near, n] of [[true, 4], [false, 6]]) for (let w = 0; w < n; w++) this.wedge(parent, near, Object.fromEntries(CKINDS.map(k => [k, this.l[k].filter(o => (Math.hypot(o.x, o.z) < 31 && o.s > 0.7) === near && Math.min(n - 1, Math.floor((Math.atan2(o.z, o.x) / TAU + 0.5) * n)) === w)])));
  }
  wedge(parent, shadow, list) {
    const d = new THREE.Object3D(), q = new THREE.Quaternion(), v = new V3();
    for (const k of CKINDS) {
      const L = list[k]; if (!L.length) continue; const [g, top, sw] = CORAL[k](PHONE || !shadow);
      vcolor(g, (c, x, y) => c.setScalar(0.42 + 0.68 * smooth(0, top, y + Math.hypot(x, 0) * 0.2)));
      g.setAttribute('aPi', new THREE.InstancedBufferAttribute(new Float32Array(L.map(o => o.pi)), 1));
      g.setAttribute('aSw', new THREE.InstancedBufferAttribute(new Float32Array(L.map(() => sw)), 1));
      const m = new THREE.InstancedMesh(g, coralMat, L.length);
      L.forEach((o, i) => { d.position.set(o.x, o.y, o.z); d.rotation.set(0, o.yaw, 0); d.updateMatrix(); if (o.n) { v.set(o.n[0], o.n[1] + 0.8, o.n[2]).normalize(); q.setFromUnitVectors(UP, v); d.quaternion.premultiply(q); } d.scale.setScalar(o.s); d.updateMatrix(); m.setMatrixAt(i, d.matrix); m.setColorAt(i, o.c); });
      m.castShadow = shadow && !PHONE; m.receiveShadow = shadow; parent.add(m);
    }
  }
}


// ---------------------------------------------------------------- where the gardens grow
// spots that must stay clear: home, the way in, the patches, favour spots and anything solid
const START = { x: -1, z: -6 };
const busy = (x, z, r) => Math.hypot(x - HOME.x, z - HOME.z) < 6.5 || Math.hypot(x - START.x, z - START.z) < 1.6 + r || Math.hypot(x, z) > WORLD_R - 1 || PATCHES.some(p => Math.hypot(x - p.x, z - p.z) < 3.9 + r)
  || Object.values(BONDS).some(b => b.favours.some(f => f.at && Math.hypot(x - f.at[0], z - f.at[1]) < 1.6 + r)) || colliders.some(c => Math.hypot(x - c.x, z - c.z) < c.r + r + 0.6);
function buildGardens(rockGeo, gd) {
  const g = new THREE.Group(), R = rng(404), rocks = [], extra = [];
  // the game's own rocks, made smooth
  const sm = weld(rockGeo), sp = sm.attributes.position, sn = sm.attributes.normal;
  for (let i = 0; i < sp.count; i++) { const x = sp.getX(i), y = sp.getY(i), z = sp.getZ(i), far = smooth(31, 37, Math.hypot(x, z)), k = (noise3(x * 0.42, y * 0.5, z * 0.42) - 0.45) * lerp(0.35, 4.2, far); const gy = groundH(x, z); sp.setXYZ(i, x + sn.getX(i) * k, lerp(y, gy + (y - gy) * 0.5, far) + sn.getY(i) * k * 0.7, z + sn.getZ(i) * k); }
  sm.computeVertexNormals(); rockColours(sm, ROCKPAL); rocks.push(sm); gd.onto(sm, Math.round(620 * DETAIL), 0.5, 2.3);
  // coral gardens round each patch, each on its own little rise of rock
  const clump = (x, z, s) => { const b = boulder(x, groundH(x, z) - s * 0.15, z, s, 0.62, R() * 90, 3); rocks.push(b); extra.push({ x, z, r: s * 0.8 }); gd.onto(b, Math.round(9 + s * 7), 0.45, 1.05); for (let i = 0; i < 9 * DETAIL; i++) { const a = R() * TAU, d = s * (1 + R() * 0.9), u = x + Math.cos(a) * d, v = z + Math.sin(a) * d; if (!busy(u, v, -0.8)) gd.add(u, groundH(u, v) - 0.05, v, 0.35 + R() * 0.75); } };
  for (const p of PATCHES) for (let i = 0; i < 6; i++) { const a = i / 6 * TAU + R() * 0.8, d = 5.6 + R() * 2.6, x = p.x + Math.cos(a) * d, z = p.z + Math.sin(a) * d, s = 0.75 + R() * 0.75; if (!busy(x, z, s)) clump(x, z, s); }
  for (let i = 0, n = 0; i < 200 && n < 12; i++) { const a = R() * TAU, d = Math.sqrt(R()) * 30, x = Math.cos(a) * d, z = Math.sin(a) * d, s = 0.6 + R() * 1.1; if (busy(x, z, s) || extra.some(c => Math.hypot(c.x - x, c.z - z) < 4.5)) continue; clump(x, z, s); n++; }
  // big old corals climbing the slopes all round the edge
  for (let i = 0; i < 210 * DETAIL; i++) { const a = R() * TAU, d = 34 + R() * 17, x = Math.cos(a) * d, z = Math.sin(a) * d; gd.add(x, groundH(x, z) - 0.15, z, 1.6 + R() * R() * 4); }
  const all = rocks.map(r => { const c = r.clone(); if (!c.attributes.color) rockColours(c, ROCKPAL); return c; });
  const m = new THREE.Mesh(mergeGeometries(all, false), ROCK); m.castShadow = !PHONE; m.receiveShadow = true; g.add(m);
  colliders.push(...extra); scene.add(g);
}
