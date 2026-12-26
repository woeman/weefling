// ---------------------------------------------------------------- watch me play, the long version: the director
// ?watch=1 on the page's address starts it with no clicks (&style=, &chapter=, &tv=1: see watch-kit.js and watch.json).
// The diver really walks, meets and tends; this file only decides where to go next and where the camera stands.
// Acts are generators that run on the game's own clock, so pausing the game pauses everything. The programmes are in 14b-programmes.js.
const WK = globalThis.WatchKit || { on: false };
const show = { on: false, style: '', main: null, side: [], fade: 1, fadeTo: 1, fadeRate: 2, say: 0, look: null, pose: null, poseK: 0, slow: 1, paused: false, log: [], held: false, dream: 0 };
const PORTRAIT = () => W / H < 0.8;

// ---- the solid things, as a coarse grid, so the camera can tell what it can see past
const VOX = { s: 0.5, n: 164, m: 50, y0: -3, maps: {} };
function solidMap() {
  const at = place.at; if (VOX.maps[at]) return VOX.maps[at];
  const { s, n, m, y0 } = VOX, map = new Uint8Array(n * n * m), mx = midX(), a = new V3(), b = new V3(), c = new V3(), p = new V3();
  const mark = q => { const i = Math.round((q.x - mx) / s) + n / 2, j = Math.round((q.y - y0) / s), k = Math.round(q.z / s) + n / 2; if (i >= 0 && k >= 0 && j >= 0 && i < n && k < n && j < m) map[(j * n + k) * n + i] = 1; };
  const add = o => {
    if (!o.isMesh || o.isInstancedMesh || !o.visible) return; const M = Array.isArray(o.material) ? o.material[0] : o.material; if (M.transparent || M.userData.sand || !o.geometry.attributes.position) return;
    const g = o.geometry, P = g.attributes.position, I = g.index, cnt = I ? I.count : P.count; o.updateWorldMatrix(true, false);
    for (let i = 0; i + 2 < cnt; i += 3) {
      const [u, v, w] = I ? [I.getX(i), I.getX(i + 1), I.getX(i + 2)] : [i, i + 1, i + 2];
      a.fromBufferAttribute(P, u).applyMatrix4(o.matrixWorld); b.fromBufferAttribute(P, v).applyMatrix4(o.matrixWorld); c.fromBufferAttribute(P, w).applyMatrix4(o.matrixWorld);
      const k = Math.min(24, Math.ceil(Math.max(a.distanceTo(b), b.distanceTo(c), c.distanceTo(a)) / 0.4)); if (k <= 1) { mark(a); continue; }
      for (let x = 0; x <= k; x++) for (let y = 0; y <= k - x; y++) mark(p.set(0, 0, 0).addScaledVector(a, x / k).addScaledVector(b, y / k).addScaledVector(c, (k - x - y) / k));
    }
  };
  if (at === 'reef') { scene.traverse(o => { if (o.isMesh && o.material && o.material.userData && o.material.userData.rock) add(o); }); home.g.traverse(add); gates.reef.g.traverse(add); }
  else { town.root.traverse(o => { if (o !== town.whale.root && !(town.boats || []).some(q => q.m === o)) add(o); }); gates.town.g.traverse(add); }
  // softer things (coral, small trees, decorations) are marked 2: the camera would rather not have them in the way, but may
  const skip = new Set([terrain, grass, school.mesh, diver.root, dome, ...ORDER.map(id => creatures[id].model.root)]), mat4 = new THREE.Matrix4();
  const soft = (P, M, k) => { for (let i = 0; i < P.count; i += k) { p.fromBufferAttribute(P, i).applyMatrix4(M); if (p.y < groundH(p.x, p.z) + 0.35) continue; const x = Math.round((p.x - mx) / s) + n / 2, j = Math.round((p.y - y0) / s), z = Math.round(p.z / s) + n / 2, q = (j * n + z) * n + x; if (x >= 0 && z >= 0 && j >= 0 && x < n && z < n && j < m && !map[q]) map[q] = 2; } };
  const visit = o => {
    if (skip.has(o) || !o.visible) return; const M = o.material && (Array.isArray(o.material) ? o.material[0] : o.material);
    if (o.isMesh && !M.isShaderMaterial && !M.transparent && !M.userData.sand && !M.userData.rock) {
      o.updateWorldMatrix(true, false); const P = o.geometry.attributes.position, k = Math.max(1, Math.floor(P.count / 160));
      if (o.isInstancedMesh) { if (P.count > 40) for (let i = 0; i < o.count; i++) { o.getMatrixAt(i, mat4); mat4.premultiply(o.matrixWorld); soft(P, mat4, k); } } else soft(P, o.matrixWorld, P.count > 4000 ? 3 : 1);
    }
    for (const c of o.children) visit(c);
  };
  if (at === 'reef') for (const o of scene.children) visit(o);
  return VOX.maps[at] = map;
}
function solidAt(x, y, z) { const { s, n, m, y0 } = VOX, i = Math.round((x - midX()) / s) + n / 2, j = Math.round((y - y0) / s), k = Math.round(z / s) + n / 2; return i < 0 || k < 0 || j < 0 || i >= n || k >= n || j >= m ? 0 : solidMap()[(j * n + k) * n + i]; }
const _l = new V3();
function clearTo(a, b, skip = 0.7) { // how much of the way from a to b is open water, 0 to 1
  const L = a.distanceTo(b); if (L < skip) return 1;
  let inside = true; for (let d = skip; d < L + 0.3; d += 0.3) { _l.lerpVectors(a, b, d / L); const hit = solidAt(_l.x, _l.y, _l.z) === 1; if (inside && hit && d < 2.6 && d < L * 0.6) continue; inside = false; if (hit || _l.y < groundH(_l.x, _l.z) + 0.15) return Math.max(0, (d - 0.45) / L); }
  return 1;
}

let _trees = null; const smallTrees = () => _trees || (_trees = colliders.filter(c => c.r === 0.35 && c.x < 200)); // the little lantern trees hang their lights at lens height
function clutter(a, b) { // coral and branches in the way, worst when they are close to the lens. 0 to 1
  const L = a.distanceTo(b); let c = 0; for (let d = 1.1; d < L + 0.2; d += 0.4) { _l.lerpVectors(a, b, d / L); if (solidAt(_l.x, _l.y, _l.z) === 2) c += L - d < 1.7 ? 0.8 : L - d < 3 ? 0.4 : 0.18; if (L - d < 3 && place.at === 'reef' && KELP_GROVES.some(k => Math.hypot(k.x - _l.x, k.z - _l.z) < k.r)) c += 0.2; if (L - d < 3 && place.at === 'reef' && smallTrees().some(k => Math.hypot(k.x - _l.x, k.z - _l.z) < 1.7)) c += 0.4; } for (const id of ORDER) { // and somebody swimming between the lens and whoever this is about
    const q = creatures[id]; if (!q.present || !q.model.root.visible) continue; const B = bodyOf(q), qx = q.pos.x - a.x, qy = q.pos.y + B.y - a.y, qz = q.pos.z - a.z; if (Math.hypot(qx, qy, qz) < B.r + 0.6) continue;
    const k = clamp((qx * (b.x - a.x) + qy * (b.y - a.y) + qz * (b.z - a.z)) / (L * L || 1), 0, 1), off = Math.hypot(qx - (b.x - a.x) * k, qy - (b.y - a.y) * k, qz - (b.z - a.z) * k); if (off < B.r * (0.7 + 0.5 * k) + 0.25 + k * 0.5) c += 0.9;
  }
  return Math.min(1.5, c);
}

// ---- the camera: each shot says where to stand and what to look at; changing shots either glides across or cuts
const cine = { shot: null, from: null, k: 1, dur: 1, pos: new V3(), at: new V3(), fov: 44, tx: 0, ty: 0, clear: 1, head: 0, sway: 1 };
const SUN_YAW = Math.atan2(-SUN_DIR.x, -SUN_DIR.z); // standing here, the camera looks towards the light
const mkShot = (o, tick) => ({ pos: new V3(), at: new V3(), fov: o.fov ?? 44, tx: o.tx ?? 0, ty: o.ty ?? 0, age: 0, fresh: true, tick, o });
function shot(s, glide = 0) { // glide: seconds to ease across from the last shot, 0 to cut
  if (show.fast) glide *= 0.6;
  if (glide && cine.shot) { cine.from = cine.shot; cine.k = 0; cine.dur = glide; } else { cine.from = null; cine.k = 1; cine.clear = 1; }
  cine.shot = s; return s;
}
const bodies = {}; // how tall and how big everyone is, measured once
function bodyOf(c) {
  const id = c.id; if (!id || !c.model) return { y: 0, r: 0, f: 0 }; if (bodies[id]) return bodies[id];
  const root = c.model.root, box = new THREE.Box3(), b = new THREE.Box3(), was = root.visible, rot = root.rotation.clone(); root.visible = true; root.rotation.set(0, 0, 0); root.updateMatrixWorld(true);
  root.traverse(o => { if (o.isMesh && o.visible && !(o.material.transparent && c.id !== 'lumen')) { if (!o.geometry.boundingBox) o.geometry.computeBoundingBox(); box.union(b.copy(o.geometry.boundingBox).applyMatrix4(o.matrixWorld)); } }); root.visible = was; root.rotation.copy(rot);
  const z = box.getSize(new V3()); return bodies[id] = { y: (box.min.y + box.max.y) / 2 - root.position.y, r: clamp(Math.hypot(Math.min(z.x, z.z), z.y) / 2, 0.3, 1.6), f: clamp((z.z - Math.max(z.y, 0.6)) * 0.28, 0, 0.9) }; // f: how far forward the face is on somebody long
}
const headOf = (c, k) => c === D || !c ? new V3(D.pos.x, D.pos.y + 1.12, D.pos.z) : new V3(c.pos.x, c.pos.y + bodyOf(c).y + bodyOf(c).r * (k ?? 0.1), c.pos.z);
const wide = () => PORTRAIT() ? 1.45 : W / H < 1.4 ? 1.12 : 1;
function stand(out, at, yaw, el, dist) { const cp = Math.cos(el); out.set(at.x + Math.sin(yaw) * cp * dist, at.y + Math.sin(el) * dist, at.z + Math.cos(yaw) * cp * dist); const f = groundH(out.x, out.z) + 0.35; if (out.y < f) out.y = f; return out; }
const TRY = [0, 0.25, -0.25, 0.5, -0.5, 0.8, -0.8, 1.1, -1.1, 1.5, -1.5, 1.9, -1.9, 2.4, -2.4, PI];
const _p = new V3(), _q = new V3();
function openYaw(yaw, el, dist, points, was) { // the nearest angle to the one asked for that can see everything it should
  let best = yaw, bs = -1e9;
  for (const t of TRY) {
    const y = yaw + t; let s = -Math.abs(t) * 0.55; if (was !== undefined) s -= Math.abs(angDiff(was, y)) * 0.35;
    for (const p of points) { stand(_p, p, y, el, dist); const mx = midX(); s += (clearTo(p, _p) * 2.4 - clutter(p, _p) * 1.1) / points.length; if (Math.hypot(_p.x - mx, _p.z) > 39) s -= 1.5; }
    if (s > bs) { bs = s; best = y; }
  }
  return best;
}
// stands there, or as near round to it as leaves the view open: leans aside early rather than ending up in a rock
function standClear(s, pivot, yaw, el, dist, dt) {
  s.pv = pivot; s.wd ??= 0; s.we ??= 0; s.dt2 = (s.dt2 ?? 0) - dt;
  if (s.fresh || s.dt2 <= 0) {
    s.dt2 = 0.3; stand(_p, pivot, yaw + s.wd, el + s.we, dist); const shut = clearTo(pivot, _p) < 0.97 || solidAt(_p.x, _p.y, _p.z) === 1, mess = shut ? 9 : clutter(pivot, _p);
    if (mess > 0.6) { // coral or branches across the picture: a little round, or a little higher
      let best = mess - 0.3, y = s.wd, e = s.we;
      for (const up of [0, 0.13, 0.24]) { const w = openYaw(yaw + s.wd * 0.5, el + up, dist, [pivot]); stand(_p, pivot, w, el + up, dist); const c = (clearTo(pivot, _p) < 0.97 ? 8 : 0) + clutter(pivot, _p) + up * 0.8; if (c < best - 0.05) { best = c; y = angDiff(yaw, w); e = up; } }
      s.wd = y; s.we = e;
    }
  }
  s.dg = s.fresh ? s.wd : damp(s.dg, s.wd, 1.3, dt); s.de = s.fresh ? s.we : damp(s.de, s.we, 1, dt); stand(s.pos, pivot, yaw + s.dg, el + s.de, dist);
}
// walks with someone. az: angle round from directly behind; el: height angle; sun: 0 to 1, how much to prefer looking into the light
const follow = (o = {}) => mkShot(o, function (dt) {
  const who = o.who || D, at = headOf(who); at.y += o.up ?? 0;
  const dist = (o.dist ?? 5) * wide(), el = (o.el ?? 0.14) + (o.rise ?? 0) * this.age, hv = who === D ? D.vel : who.vel;
  if (this.fresh) { this.head = o.world ?? (who === D ? D.yaw : who.yaw); this.t2 = 0; this.eye = at.clone(); this.d = dist; this.yaw = undefined; }
  if (o.world === undefined) { const sp = Math.hypot(hv.x, hv.z); if (sp > 0.4) this.head = dampAng(this.head, Math.atan2(hv.x, hv.z), 0.55, dt); }
  let want = this.head + (o.world === undefined ? PI : 0) + (o.az ?? 0.5) + (o.drift ?? 0.03) * this.age; if (o.sun) want += angDiff(want, SUN_YAW) * o.sun;
  this.t2 -= dt;
  if (this.t2 <= 0) { this.t2 = 0.35; this.want = openYaw(want, el, dist, [at, _q.copy(at).addScaledVector(hv, 1.1).setY(at.y).clone()], this.yaw); } else this.want = this.want ?? want;
  if (this.yaw === undefined) this.yaw = this.want;
  const step = clamp(angDiff(this.yaw, this.want) * (o.turn ?? 0.75), -0.7, 0.7) * dt; this.w = damp(this.w ?? 0, step / Math.max(dt, 1e-4), 2.2, dt); this.yaw += this.w * dt;
  const e = 1 - Math.exp(-(o.stick ?? (PORTRAIT() ? 5 : 2.6)) * dt); this.eye.lerp(at, this.fresh ? 1 : e);
  this.at.copy(this.eye); standClear(this, this.eye, this.yaw, el, dist + (o.pull ?? 0) * this.age, dt);
});
// two of them together, side on
const pair = (a, b, o = {}) => mkShot({ fov: 38, ...o }, function (dt) {
  const p = headOf(a), q = headOf(b), mid = p.clone().lerp(q, o.mix ?? 0.5), sep = p.distanceTo(q), el = o.el ?? 0.05, dist = (Math.max(o.dist ?? 3.4, sep * 1.25 + 1.4 + (bodyOf(b).r + bodyOf(a).r) * 0.8)) * (PORTRAIT() ? 1.5 : 1);
  if (this.fresh) { const n = Math.atan2(q.x - p.x, q.z - p.z) + PI / 2; let bs = -1e9; const mx = midX();
    for (const base of [n + (o.az ?? 0.25), n + PI - (o.az ?? 0.25)]) for (const t of TRY) { // side on, both in view, neither in front of the other, the light behind them if there is a choice
      const y = base + t; stand(_p, mid, y, el, dist); const ga = Math.abs(angDiff(Math.atan2(p.x - _p.x, p.z - _p.z), Math.atan2(q.x - _p.x, q.z - _p.z)));
      const v = (clearTo(p, _p) + clearTo(q, _p) + clearTo(mid, _p)) * 1.2 - (clutter(p, _p) + clutter(q, _p)) * 0.6 - Math.abs(t) * 0.4 - (ga < 0.22 && sep > 0.8 ? 1.4 : 0) - (Math.hypot(_p.x - mx, _p.z) > 38 ? 1 : 0) + Math.cos(angDiff(y, SUN_YAW)) * (o.sun ?? 0.3);
      if (v > bs) { bs = v; this.yaw = y; } }
    this.eye = mid.clone(); this.d = dist; }
  this.eye.lerp(mid, 1 - Math.exp(-1.8 * dt)); this.d = damp(this.d, dist, 1, dt); this.yaw += (o.drift ?? 0.035) * dt;
  this.at.copy(this.eye); this.at.y += o.up ?? 0; standClear(this, this.at, this.yaw, el, this.d - Math.min(0.9, this.age * (o.push ?? 0.06)), dt);
});
// close on a face
const face = (c, o = {}) => mkShot({ fov: 30, solo: true, ...o }, function (dt) {
  const at = headOf(c), cy = c === D ? D.yaw : c.yaw; if (c !== D) { at.x += Math.sin(cy) * bodyOf(c).f; at.z += Math.cos(cy) * bodyOf(c).f; } const dist = (c === D ? 2.6 : Math.max(1.3, bodyOf(c).r * (o.near ?? 4.4))) * (PORTRAIT() ? 1.6 : 1), el = o.el ?? 0.03;
  if (this.fresh) { const dy = Math.atan2(D.pos.x - at.x, D.pos.z - at.z), dd = Math.hypot(D.pos.x - at.x, D.pos.z - at.z); let y = cy + (o.az ?? 0.45);
    if (c !== D && dd < dist + 1.6) { const g = angDiff(dy, y), need = 0.75 + 0.5 * clamp(1.5 - dd, 0, 1); if (Math.abs(g) < need) y = dy + need * (g < 0 ? -1 : 1); } // never from behind the diver's back
    this.yaw = openYaw(y, el, dist, [at]); if (Math.abs(angDiff(dy, this.yaw)) < 0.5 && c !== D) this.yaw = y; this.eye = at.clone(); this.rel = angDiff(cy, this.yaw); }
  const want = cy + this.rel; this.yaw = dampAng(this.yaw, want, 0.5, dt); this.rel += (o.drift ?? -0.04) * dt; this.eye.lerp(at, 1 - Math.exp(-(o.stick ?? 3) * dt));
  this.at.copy(this.eye); this.at.y += o.up ?? 0; standClear(this, this.at, this.yaw, el, dist - Math.min(dist * 0.22, this.age * (o.push ?? 0.05)), dt);
});
// from just behind the diver, looking at someone or something. big: a tall thing beyond, so stay low and look up
const past = (target, o = {}) => mkShot({ soft: 0.16, ...o }, function (dt) {
  const T = typeof target === 'function' ? target() : headOf(target), d = headOf(D), dx = T.x - d.x, dz = T.z - d.z;
  if (this.fresh) { this.yaw = openYaw(Math.atan2(-dx, -dz) + (o.az ?? 0.3), o.el ?? 0.02, (o.dist ?? 3.4) * wide(), [d]); this.eye = d.clone(); this.T = T.clone(); this.off = angDiff(Math.atan2(-dx, -dz), this.yaw); }
  this.T.lerp(T, 1 - Math.exp(-2 * dt)); this.off += (o.drift ?? 0.012) * dt; this.yaw = dampAng(this.yaw, Math.atan2(this.eye.x - this.T.x, this.eye.z - this.T.z) + this.off, 0.8, dt); this.eye.lerp(d, 1 - Math.exp(-2.4 * dt));
  standClear(this, this.eye, this.yaw, o.el ?? 0.02, ((o.dist ?? 3.4) + (o.pull ?? 0) * this.age) * wide(), dt);
  _p.subVectors(this.eye, this.pos).normalize(); _q.subVectors(this.T, this.pos).normalize(); { const far = _p.angleTo(_q), most = this.fov * PI / 180 * (o.edge ?? 0.31); _p.lerp(_q, far > 0.01 ? Math.min(o.mix ?? 0.5, most / far) : 0).normalize(); } // the diver stays in the picture
  this.at.copy(this.pos).addScaledVector(_p, 6);
});
// stands still (or creeps) while the diver goes by
const tripod = (x, z, h, o = {}) => mkShot(o, function (dt) {
  const at = o.at ? (typeof o.at === 'function' ? o.at() : o.at) : headOf(o.who || D); if (this.fresh) {
    this.eye = at.clone(); const mx = midX(), y = groundH(mx + x, z) + h; _q.set(mx + x, y, z); const from = o.to ? o.to.clone().setY(groundH(o.to.x, o.to.z) + 1.1) : headOf(o.who || D); // to: where the diver is heading
    if (!o.at && clearTo(from, _q) < 0.97 || solidAt(_q.x, y, _q.z)) { const L = Math.hypot(_q.x - from.x, z - from.z), w = openYaw(Math.atan2(_q.x - from.x, z - from.z), Math.atan2(y - from.y, L), L, [from]); x = from.x - mx + Math.sin(w) * L; z = from.z + Math.cos(w) * L; }
  }
  this.eye.lerp(at, 1 - Math.exp(-(o.stick ?? 1.8) * dt));
  const mx = midX(); this.pos.set(mx + x + (o.vx ?? 0) * this.age, 0, z + (o.vz ?? 0) * this.age); this.pos.y = groundH(this.pos.x, this.pos.z) + h + (o.vy ?? 0) * this.age; this.at.copy(this.eye); this.at.y += o.up ?? 0;
});
// a spot by the path ahead, so the diver comes towards the camera and on past it
function ahead(o = {}) {
  const a = Math.atan2(D.vel.x, D.vel.z), h = D.speed > 0.5 ? a : D.yaw, d = o.d ?? 8, eye = headOf(D); let best = null, bs = -1e9;
  for (const s of [2.2, -2.2, 3.4, -3.4, 1.4, -1.4]) for (const l of [d, d * 0.75, d * 1.2]) { const x = D.pos.x + Math.sin(h) * l + Math.cos(h) * s, z = D.pos.z + Math.cos(h) * l - Math.sin(h) * s; _p.set(x, groundH(x, z) + (o.h ?? 0.7), z); if (Math.hypot(x - midX(), z) > 36) continue; const v = clearTo(eye, _p, 0.7) * 3 - clutter(eye, _p) * 1.2 - (colliders.some(c => Math.hypot(c.x - x, c.z - z) < c.r + 0.5) ? 2 : 0) - Math.abs(l - d) * 0.05; if (v > bs) { bs = v; best = [x - midX(), z]; } }
  return tripod(best[0], best[1], o.h ?? 0.7, { fov: 40, ...o });
}
// glides along a line of points while looking along another
const fly = (pts, looks, secs, o = {}) => { const P = new THREE.CatmullRomCurve3(pts.map(p => new V3(...p))), L = new THREE.CatmullRomCurve3(looks.map(p => new V3(...p))); return mkShot({ free: true, ...o }, function () { const k = smooth(0, 1, clamp(this.age / secs, 0, 1)) * 0.7 + clamp(this.age / secs, 0, 1) * 0.3; P.getPoint(k, this.pos); L.getPoint(k, this.at); this.pos.x += midX(); this.at.x += midX(); if (o.with) { this.at.lerp(headOf(o.with), o.withK ?? 0.5); } this.pos.y = Math.max(this.pos.y, groundH(this.pos.x, this.pos.z) + 0.4); }); };
// circles a spot
const orbit = (at, o = {}) => mkShot(o, function (dt) { const a = typeof at === 'function' ? at() : at; if (this.fresh) this.yaw = o.yaw ?? openYaw(o.az ?? 0, o.el ?? 0.15, (o.dist ?? 7) * wide(), [a]); this.at.copy(a); standClear(this, a, this.yaw + this.age * (o.drift ?? 0.05), (o.el ?? 0.15) + (o.rise ?? 0) * this.age, ((o.dist ?? 7) + (o.pull ?? 0) * this.age) * wide(), dt); });

const _pp = new V3(), _pa = new V3();
function showCamera(dt, t) {
  outfitTick(dt); poseTick(dt, t);
  for (const id of ORDER) marks.s[id].visible = false; // no speech marks: this is for looking at
  const s = cine.shot; if (!s) { camera.position.set(-3.5, 3, 5.5); camera.lookAt(-1.5, 5.6, -16); followCamera(); return; }
  const run = q => { q.tick(dt, t); q.age += dt; q.fresh = false; };
  let fov = s.fov, tx = s.tx, ty = s.ty; run(s); _pp.copy(s.pos); _pa.copy(s.at);
  if (cine.k < 1) {
    cine.k = Math.min(1, cine.k + dt / cine.dur); const f = cine.from, k = smooth(0, 1, cine.k); run(f);
    _pa.lerpVectors(f.at, s.at, k); // swing round the thing being looked at rather than cutting through it
    const a = f.pos.clone().sub(f.at), b = s.pos.clone().sub(s.at), la = a.length(), lb = b.length(), ya = Math.atan2(a.x, a.z), yb = Math.atan2(b.x, b.z);
    if (f.at.distanceTo(s.at) < 5) { const y = ya + angDiff(ya, yb) * k, el = lerp(Math.asin(clamp(a.y / la, -1, 1)), Math.asin(clamp(b.y / lb, -1, 1)), k), L = lerp(la, lb, k); _pp.set(Math.sin(y) * Math.cos(el) * L, Math.sin(el) * L, Math.cos(y) * Math.cos(el) * L).add(_pa); }
    else _pp.lerpVectors(f.pos, s.pos, k);
    fov = lerp(f.fov, fov, k); tx = lerp(f.tx, tx, k); ty = lerp(f.ty, ty, k); if (cine.k >= 1) cine.from = null;
  }
  if (!s.o.free) { // something in between: come in closer, gently
    const pv = s.pv || _pa, c = clearTo(pv, _pp, 0.9); cine.clear = c < cine.clear ? damp(cine.clear, c, s.age < 0.1 ? 1e3 : 5, dt) : damp(cine.clear, c, 0.9, dt); if (cine.clear < 0.99) { const k = Math.max(0.22, 1.25 / Math.max(1.25, _pp.distanceTo(pv)), cine.clear), dx = (pv.x - _pp.x) * (1 - k), dy = (pv.y - _pp.y) * (1 - k), dz = (pv.z - _pp.z) * (1 - k); _pp.x += dx; _pp.y += dy; _pp.z += dz; if (s.pv && s.pv !== _pa) { _pa.x += dx; _pa.y += dy; _pa.z += dz; } }
  }
  const mx = midX(), r = Math.hypot(_pp.x - mx, _pp.z), lim = 40; if (r > lim) { _pp.x = mx + (_pp.x - mx) * lim / r; _pp.z *= lim / r; }
  _pp.y = Math.max(_pp.y, groundH(_pp.x, _pp.z) + 0.3);
  { const x = _pp.x - D.pos.x, z = _pp.z - D.pos.z, y = _pp.y - D.pos.y - 1.1, L = Math.hypot(x, y, z), h = Math.hypot(x, z) || 1; if (L < 2.1 && !s.o.free) { const k = Math.sqrt(Math.max(0, 2.1 * 2.1 - y * y)) - h; if (k > 0) { _pp.x += x / h * k; _pp.z += z / h * k; } } } // step back when the diver walks right up to the lens
  const sw = 0.022 * cine.sway * Math.min(1, _pp.distanceTo(_pa) / 4); _pp.x += Math.sin(t * 0.53) * sw + Math.sin(t * 0.31 + 2) * sw; _pp.y += Math.sin(t * 0.41 + 1) * sw; _pp.z += Math.cos(t * 0.47) * sw;
  cine.pos.copy(_pp); cine.at.copy(_pa); camera.position.copy(_pp); camera.up.set(0, 1, 0); camera.lookAt(_pa);
  fov = PORTRAIT() ? fov * 1.22 : fov; if (Math.abs(camera.fov - fov) > 0.01) { camera.fov = fov; camera.updateProjectionMatrix(); const sc = H * pixelRatio / (2 * Math.tan(fov * PI / 360)); for (const p of [glow, puffs, hearts, bubbles]) p.mat.uniforms.uScale.value = sc; snowM.uniforms.uScale.value = sc; }
  const half = Math.tan(fov * PI / 360); if (PORTRAIT()) { tx *= 0.2; ty -= 0.08; } // tall screens: keep people in the middle and show more sea above if (tx) camera.rotateY(Math.atan(tx * 2 * half * camera.aspect)); if (ty) camera.rotateX(-Math.atan(ty * 2 * half));
  if (G.shake > 0) { G.shake -= dt; camera.position.y += Math.sin(t * 40) * G.shake * 0.03; }
  G.camTarget.copy(_pa); G.camYaw = Math.atan2(_pp.x - _pa.x, _pp.z - _pa.z); followCamera();
  fill.position.copy(camera.position).lerp(headOf(D), 0.62); fill.position.y += 1; fill.intensity = 3; if (grade) { grade.uniforms.uCon.value = lerp(1.22, 1.12, nightNow); grade.uniforms.uSat.value = 1.2; renderer.toneMappingExposure = lerp(0.86, 1.06, nightNow); } // a little richer than in play diver.lamp.intensity = nightNow * 4.2; if (bloom) bloom.strength = 0.3 + nightNow * 0.1;
  if (place.at === 'town') { // pale paving close to a bright lamp: hold the glare down so the colours stay
    fill.intensity = lerp(4, 1.2, nightNow); town.light.intensity = Math.min(town.light.intensity, 3.4); for (const l of LAMPS) l.halo.material.opacity *= 0.6; if (bloom) { bloom.strength = 0.27; bloom.threshold = lerp(0.95, 0.88, nightNow); } renderer.toneMappingExposure = lerp(0.97, 0.98, nightNow);
  } // the carried light stays with the diver
  if (place.at === 'reef') { const x = D.pos.x, z = D.pos.z, v = diver.root.visible, on = !s.o.free && _pp.distanceTo(_pa) < 14; const from = s.o.solo ? _pa : D.pos, L = Math.hypot(from.x - _pp.x, from.z - _pp.z), k = Math.min(1, 4.3 / Math.max(0.1, L)); if (on) { D.pos.x = _pp.x + (from.x - _pp.x) * k; D.pos.z = _pp.z + (from.z - _pp.z) * k; } diver.root.visible = true; partGrass(s.age < 0.1 ? 0 : dt, on); D.pos.x = x; D.pos.z = z; diver.root.visible = v; } // seagrass right in front of the lens lies down
  lensTick(dt, s);
}

// ---- posing for a picture, borrowed from photo mode
function poseTick(dt, t) {
  if (!show.pose && show.poseK <= 0) return;
  show.poseK = show.pose ? 1 : show.poseK - dt; const was = studio.kind, yaw = D.yaw; studio.pose = show.pose || 'stand'; studio.pitch = 0; studio.kind = 'photo'; studio.spin = 0;
  poseDiver(dt, t); studio.kind = was; diver.root.visible = true; diver.lampGlow.material.opacity = nightNow * 0.45;
  D.yaw = show.poseTo === undefined ? D.yaw : dampAng(yaw, show.poseTo, 5, dt); diver.root.rotation.y = D.yaw; if (show.poseK <= 0) studio.joint = null;
}
const pose = (id, to) => { show.pose = id; show.poseTo = to; if (!id) show.poseK = 0.7; };

// ---- acting: things for an act to `yield*`
function* sec(s) { let t = 0; while (t < s) t += yield; }
function* until(fn, most = 8) { let t = 0; while (t < most && !fn()) t += yield; return t < most; }
const near3 = (x, z) => Math.hypot(D.pos.x - x, D.pos.z - z);
let meander = 0; const stickDir = new V3();
// walks somewhere along open sand. r: how close is close enough; k: 1 a good stride, 0.5 a dawdle; keep: walk through without stopping
function* walk(to, o = {}) {
  const goal = () => typeof to === 'function' ? to() : to.pos ? to.pos : to, r = o.r ?? 0.7; let best = 1e9, stall = 0, age = 0, path = null, pt = 0, hops = 0;
  if (!o.keep && !walk.warm) stickDir.set(Math.sin(D.yaw) * 0.3, 0, Math.cos(D.yaw) * 0.3); walk.warm = true;
  for (;;) {
    const g = goal(), d = near3(g.x, g.z); if (d < r || age > (o.most ?? 40) || o.until && o.until()) break;
    tmpW.set(g.x - D.pos.x, 0, g.z - D.pos.z).normalize(); let open = true;
    if (place.at === 'town') { const p = route(g.x - TOWN_X, g.z); tmpW.set(p.x - D.pos.x, 0, p.z - D.pos.z).normalize(); }
    else if (!clearWay(g, Math.max(0, d - r))) { open = false; pt -= yieldDt; if (pt <= 0 || !path) { pt = 0.3; path = wayRound(g, Math.max(0.8, r)); } if (path) tmpW.set(path[0] - D.pos.x, 0, path[1] - D.pos.z).normalize(); } else path = null;
    meander += yieldDt * 0.55; if (open && d > 4) { const m = Math.sin(meander) * 0.28; tmpW.set(tmpW.x + tmpW.z * m, 0, tmpW.z - tmpW.x * m).normalize(); } // nobody walks a ruled line
    stickDir.lerp(tmpW, 1 - Math.exp(-(open ? 2.4 : 6) * yieldDt)); const k = (o.k ?? 0.8) * show.slow * (o.keep ? 1 : clamp(d / 2.2, 0.35, 1)), n = Math.hypot(stickDir.x, stickDir.z) || 1;
    fwd.set(-Math.sin(G.camYaw), 0, -Math.cos(G.camYaw)); right.set(-fwd.z, 0, fwd.x); input.ai.set((stickDir.x * right.x + stickDir.z * right.z) / n * k, (stickDir.x * fwd.x + stickDir.z * fwd.z) / n * k);
    if (d < best - 0.25) { best = d; stall = 0; } else stall += yieldDt; if (stall > 2.6) { hop(); stall = 0; best = d + 0.5; if (++hops > 3) break; }
    if (o.hop && D.ground && Math.random() < yieldDt * o.hop) hop();
    age += yield;
  }
  if (!o.keep) { input.ai.set(0, 0); walk.warm = false; }
  return near3(goal().x, goal().z) < r + 1;
}
function* path(list, o = {}) { for (let i = 0; i < list.length; i++) { const p = Array.isArray(list[i]) ? new V3(midX() + list[i][0], 0, list[i][1]) : list[i], end = i === list.length - 1; yield* walk(p, { r: end ? 0.8 : 1.7, ...o, keep: !end || o.keep }); } }
let yieldDt = 1 / 60;
function* turnTo(x, z, s = 0.8) { let t = 0; const g = typeof x === 'function' ? x : null; while (t < s) { const p = g ? g() : { x, z }; D.yaw = dampAng(D.yaw, Math.atan2(p.x - D.pos.x, p.z - D.pos.z), 4, yieldDt); t += yield; } }
const lookAt = (c, s) => turnTo(() => c.pos || c, 0, s);
// walks up to someone and says hello, the way a player would: near enough, turn, press the button
function* greet(c, o = {}) {
  yield* walk(c, { r: o.r ?? clamp(c.h.helloR * 0.62, 1.3, 2.1), k: o.k ?? 0.62, most: o.most ?? 16 });
  yield* lookAt(c, 0.6); if (o.wait) yield* sec(o.wait);
  const a = nearestAction(); if (a && a.type === 'hello' && a.c === c) doAction(a); else if (c.pos.distanceTo(headOf(D)) < c.h.helloR + 1.5) hello(c);
}
function* fadeOut(s = 0.6) { show.fadeTo = 1; show.fadeRate = 1 / s; yield* until(() => show.fade > 0.995, 3); }
function fadeIn(s = 0.7) { show.fadeTo = 0; show.fadeRate = 1 / s; }
function* cutTo(fn, s = 0.45) { yield* fadeOut(s); input.ai.set(0, 0); walk.warm = false; fn(); yield* sec(0.12); fadeIn(s * 1.2); }
function putDiver(x, z, yaw) { D.pos.set(midX() + x, 0, z); D.pos.y = groundH(D.pos.x, z); D.vel.set(0, 0, 0); D.vy = 0; D.yaw = yaw ?? D.yaw; D.mode = 'walk'; D.ground = true; D.still = 0; stickDir.set(0, 0, 0); pose(null); show.poseK = 0; input.ai.set(0, 0); for (const id of ORDER) { const c = creatures[id]; if (c.present) { c.puffed = 0; c.camo = 0; } } }
function putCreature(id, x, z, y) { const c = creatures[id]; c.pos.set(midX() + x, 0, z); c.pos.y = groundH(c.pos.x, z) + (y ?? c.h.y ?? 0.05); c.target.copy(c.pos); c.vel.set(0, 0, 0); return c; }
const caption = (text, s = 3.4) => { $('wkSay').textContent = text; show.say = s; };
const also = g => { show.side.push(g); };
const hours = function* (to, s) { const a = watch.hour; let t = 0; while (t < s) { t += yield; watch.hour = lerp(a, to, Math.min(1, t / s)); } };

// ---- a reef for each chapter to happen on. It is the demo state, never the player's own
const standGrass = () => { if (tufts.base) { grass.instanceMatrix.array.set(tufts.base); grass.instanceMatrix.needsUpdate = true; tufts.base = null; } };
function demoReef(o = {}) {
  standGrass();
  S = fresh(); S.bottle = o.bottle ? '' : todayKey(); S.wish = { day: todayKey(), ids: [], done: ORDER.slice() };
  for (const id of o.patches || []) S.restored[id] = true;
  const pals = o.friends || ORDER; for (const id of pals) { S.friends[id] = true; S.bond[id] = { p: 1, day: todayKey(), lv: 1, n: 0, h: 0 }; }
  for (const id of NEWCOMERS) if (!o.fresh && (o.patches || []).length >= HOMES[id].need) { S.came[id] = true; if (!o.friends || !(o.unmet || []).includes(id)) S.friends[id] = true; }
  for (const id of o.unmet || []) delete S.friends[id];
  if (o.town) S.town = { lamps: Object.fromEntries((o.lamps || []).map(id => [id, true])), met: o.met ?? true, seen: true, told: true };
  else S.town = { lamps: {}, met: false, seen: !!o.seen, told: true };
  Object.assign(look, LOOK0, o.look); wear(); demoI = 99; watch.hour = o.hour ?? 10; pose(null); show.poseK = 0; show.slow = o.slow ?? 0.68; cine.sway = o.sway ?? 1;
  applyState(); tideObjs.forEach(q => { q.skip = false; }); if (o.decor) { for (const [k, x, z, a] of o.decor) { const [u, v] = atHome(x, z); kit().deco.push([k, u, v, home.g.rotation.y + (a || 0)]); } } if (o.bell) Object.assign(kit().bell, o.bell); standAll(); dressBell(); if ((o.decor || []).length !== VOX.decor) { VOX.decor = (o.decor || []).length; VOX.maps.reef = null; }
  for (const id of ORDER) { const c = creatures[id]; c.timer = Math.random() * 2; c.happy = 0; c.puffed = 0; c.vel.set(0, 0, 0); }
  if (o.town) swapPlace('town'); placeDiverAtHome(); input.ai.set(0, 0); walk.warm = false;
}

// ---- running it
function showTick(dt) {
  yieldDt = dt; show.t = (show.t || 0) + dt; input.ai.set(0, 0); if (!WK.tv && padPressed()) { stopWatch(); return; }
  for (let i = show.side.length - 1; i >= 0; i--) if (show.side[i].next(dt).done) show.side.splice(i, 1);
  if (show.main) { try { if (show.main.next(dt).done) show.main = null; } catch (e) { console.error(e); show.main = null; show.failed = e; WK.failed && WK.failed(e.message); } }
  cardsTick(dt);
  const f = $('wkFade'), sy = $('wkSay'); if (!f) return;
  if (show.fade !== show.fadeTo) { show.fade = show.fade < show.fadeTo ? Math.min(show.fadeTo, show.fade + dt * show.fadeRate) : Math.max(show.fadeTo, show.fade - dt * show.fadeRate); f.style.opacity = smooth(0, 1, show.fade); }
  show.say -= dt; const o = clamp(show.say / 0.9, 0, 1) * (sy.textContent ? 0.95 : 0); show.sayO = damp(show.sayO || 0, o, 3, dt); sy.style.opacity = show.sayO.toFixed(3);
}
function padPressed() { try { for (const p of navigator.getGamepads?.() || []) if (p && (p.buttons.some(b => b.pressed) || p.axes.some(a => Math.abs(a) > 0.5))) return true; } catch (e) {} return false; }
function* runShow(P, only) {
  const list = P.chapters.map((c, i) => [c, i]).filter(([, i]) => only === null || i === only);
  for (const [n, [ch, i]] of list.entries()) {
    show.side.length = 0; cine.sway = 1; show.chapter = i; show.solo = list.length === 1; const it = ch.play();
    if (n) yield* fadeOut(0.9);
    clearCards(false); caption('', 0); it.next(0); // the act sets its scene up to its first yield, in the dark
    solidMap(); const t0 = show.t; yield* sec(n ? 0.2 : 0.35);
    if (!n) { const [c0] = [list.reduce((a, [c]) => a + (c.seconds || 0), 0)]; WK.live = true; WK.ready && WK.ready(show.style, Math.round(c0)); const f = $('wkFade'); if (f) f.classList.add('on'); }
    WK.part && WK.part(ch.title); if (ch.words) caption(ch.words, 4.5); fadeIn(1.1);
    yield* it; show.log.push([ch.title, +(show.t - t0).toFixed(1)]); if (globalThis.__showlog) console.log('CHAPTER ' + ch.title + ' ' + (show.t - t0).toFixed(1));
  }
  WK.ended && WK.ended(); show.held = true; for (;;) yield; // hold the last picture, still breathing
}
function startShow(id, only = null) {
  const P = PROGRAMMES[id]; show.on = true; watch.on = true; show.style = id; if (!show.keep) show.keep = { ...look }; show.fade = show.fadeTo = 1; show.side.length = 0; show.log.length = 0; show.held = false; cine.shot = null; buildLens();
  G.mode = 'play'; $('title').classList.add('gone'); document.body.classList.add('watching', 'show'); closeAll();
  const f = $('wkFade'), s = $('wkSay'); if (f) { f.style.transition = 'none'; f.style.opacity = 1; } if (s) s.style.transition = 'none';
  show.main = runShow(P, only !== null && P.chapters[only] ? only : null);
}
function endShow() { // the viewer has taken over
  show.on = false; show.main = null; if (lens) lens.enabled = false; fill.intensity = 9; frame.h = -1; show.side.length = 0; Object.assign(look, show.keep); show.keep = null; wear(); standGrass(); clearCards(true); cine.shot = null; show.pose = null; show.poseK = 0; studio.joint = null; watch.wait = 0; WK.on = false; WK.leave && WK.leave();
  document.body.classList.remove('show'); $('hud').classList.add('on'); camera.fov = PHONE ? 58 : 52; resize(); setTimeout(() => { makePortraits(); renderJournal(); }, 60);
}
function openingShow() { // called once the reef is built, if the address asks for it
  if (!WK.on) return false;
  const ids = Object.keys(PROGRAMMES); let id = PROGRAMMES[WK.style] ? WK.style : null;
  if (!id) id = ids[Math.floor(Date.now() / 1000 + Math.random() * ids.length) % ids.length];
  WK.onpause = p => { show.paused = p; }; startShow(id, WK.chapter); return true;
}
if (WK.on) { // while it is on, a key, tap or wheel either leaves or, inside the channel, does nothing
  const block = e => { if (!show.on) return; e.stopImmediatePropagation(); e.preventDefault && e.cancelable && e.preventDefault(); if (!WK.tv && e.type !== 'pointermove') stopWatch(); };
  for (const k of ['keydown', 'pointerdown', 'wheel']) addEventListener(k, block, { capture: true, passive: false });
}
