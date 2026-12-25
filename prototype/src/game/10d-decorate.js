// ---------------------------------------------------------------- decorating: chooseDeco something, slide it about, put it down
// DECO.hold is what is in hand: { k, x, z, yaw, from } where from is the entry being moved, if it already stood somewhere.
const DECO = { on: false, tab: 'reef', hold: null, focus: new V3(), undo: [], snap: true, ghost: null, was: null, drag: false, ease: 0, yaw: null, last: null, rise: 0, panel: 0, look: 0 };
const DECO_MAX = 90;
const canPay = cost => KIND_IDX.every((k, i) => kit()[k] >= cost[i]);
const pay = (cost, sign) => KIND_IDX.forEach((k, i) => { kit()[k] -= cost[i] * sign; });
function missing(cost) { const w = KIND_IDX.map((k, i) => { const n = cost[i] - kit()[k]; return n > 0 ? n + ' more ' + KIND_NAME[k][n > 1 ? 1 : 0] : ''; }).filter(Boolean); return 'You need ' + w.join(' and ') + '.'; }

// ---- everything standing on the reef: one instanced mesh for each finish of each kind
const stood = {}, dm4 = new THREE.Object3D(), pops = new Map(), bellParts = {};
const lampM = new THREE.MeshBasicMaterial({ map: TEX.haze, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, opacity: 0 });
const lampPools = new THREE.Mesh(new THREE.BufferGeometry(), lampM); lampPools.frustumCulled = false; lampPools.visible = false; lampPools.renderOrder = 1; scene.add(lampPools);
const grass0 = grass.instanceMatrix.array.slice();
function standOne(k, list) {
  let e = stood[k];
  if (!list.length) { if (e) e.meshes.forEach(m => { m.count = 0; }); return; }
  if (!e || e.cap < list.length) {
    if (e) e.meshes.forEach(m => { scene.remove(m); m.dispose(); });
    const cap = Math.max(4, list.length * 2), p = partsOf(DECOR, k);
    e = stood[k] = { cap, meshes: Object.keys(p).map(f => { const m = new THREE.InstancedMesh(p[f], DM[f], cap); m.frustumCulled = false; m.castShadow = f !== 'glass' && f !== 'glow'; m.receiveShadow = f === 'solid'; scene.add(m); return m; }) };
  }
  list.forEach((d, i) => {
    const pop = pops.get(d), s = pop === undefined ? 1 : Math.max(0.01, easeOutBack(Math.min(1, pop)));
    dm4.position.set(d[1], groundH(d[1], d[2]), d[2]); dm4.rotation.set(0, d[3], 0); dm4.scale.set(2 - Math.max(0.6, s), s, 2 - Math.max(0.6, s)); if (s < 0.6) dm4.scale.setScalar(s); if (s === 1) dm4.scale.setScalar(1); dm4.updateMatrix();
    e.meshes.forEach(m => m.setMatrixAt(i, dm4.matrix));
  });
  e.meshes.forEach(m => { m.count = list.length; m.instanceMatrix.needsUpdate = true; });
}
const standing = () => kit().deco.filter(d => DECOR[d[0]] && !(DECO.hold && DECO.hold.from === d));
const world = (d, x, z) => { const c = Math.cos(d[3]), s = Math.sin(d[3]); return [d[1] + x * c + z * s, d[2] - x * s + z * c]; };
function standAll() {
  const list = standing(), by = {}; for (const d of list) (by[d[0]] ||= []).push(d);
  for (const k of new Set([...Object.keys(by), ...Object.keys(stood)])) standOne(k, by[k] || []);
  for (let i = colliders.length - 1; i >= 0; i--) if (colliders[i].deco) colliders.splice(i, 1);
  for (const d of list) for (const [x, z, r] of DECOR[d[0]].feet) { const [u, v] = world(d, x, z); colliders.push({ x: u, z: v, r, deco: true }); }
  // the seagrass makes way
  const a = grass.instanceMatrix.array; a.set(grass0);
  for (let i = 0; i < a.length; i += 16) for (const d of list) { const r = Math.min(1, DECOR[d[0]].r) + 0.12; if ((a[i + 12] - d[1]) ** 2 + (a[i + 14] - d[2]) ** 2 < r * r) { a[i] = a[i + 5] = a[i + 10] = 0; a[i + 1] = a[i + 2] = a[i + 4] = a[i + 6] = a[i + 8] = a[i + 9] = 0; break; } }
  grass.instanceMatrix.needsUpdate = true;
  // pools of light on the sand, for the evenings
  const pos = [], uv = [], col = [], idx = [], N = 8, tint = new THREE.Color();
  for (const d of list) for (const [x, , z, c, s] of DECOR[d[0]].lights || []) {
    const [u, v] = world(d, x, z), b = pos.length / 3; tint.set(c);
    for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) { const px = u + (i / N - 0.5) * s * 2.6, pz = v + (j / N - 0.5) * s * 2.6; pos.push(px, groundH(px, pz) + 0.05, pz); uv.push(i / N, j / N); col.push(tint.r, tint.g, tint.b); }
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const q = b + j * (N + 1) + i; idx.push(q, q + N + 1, q + 1, q + 1, q + N + 1, q + N + 2); }
  }
  lampPools.visible = !!pos.length; lampPools.geometry.dispose(); const g = lampPools.geometry = new THREE.BufferGeometry();
  if (pos.length) { g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); }
}
function dressBell() {
  const B = kit().bell; if (dressBell.paint !== B.paint) { dressBell.paint = B.paint; paintBell(PAINTS[B.paint] ? B.paint : 'copper'); }
  for (const k in BELL) { if (B[k] && !bellParts[k]) { bellParts[k] = decorModel(BELL, k); home.g.add(bellParts[k]); } if (bellParts[k]) bellParts[k].visible = !!B[k]; }
}
dressBell.paint = 'copper';
function applyKit() { if (DECO.on) stopDecorating(); pops.clear(); demoI = 0; showTide(); standAll(); dressBell(); } // whenever the reef being shown changes

// ---- choosing
function startDecorating() {
  if (DECO.on || G.mode !== 'play' || watch.on || D.mode === 'intro' || D.mode === 'tend') return;
  if (Math.abs(D.pos.x) > 200) { toast('Your reef is the place for decorating. It will wait for you.'); return; } // away from the reef
  if (D.mode === 'sit') D.mode = 'walk';
  DECO.on = true; DECO.hold = null; DECO.undo = []; DECO.was = { pitch: G.camPitch, dist: G.camDist }; DECO.ease = 1.2; DECO.focus.copy(D.pos); DECO.last = null;
  input.k = {}; input.stick.set(0, 0); input.walkTo = null; input.pending = null; kit().met = true;
  closeAll(); document.body.classList.add('decorating'); $('deco').classList.add('on'); showTab('reef');
}
function stopDecorating() {
  if (!DECO.on) return; letGo(); DECO.on = false; if (DECO.was) { G.camPitch = DECO.was.pitch; G.camDist = DECO.was.dist; } input.walkTo = null; input.k = {};
  document.body.classList.remove('decorating'); $('deco').classList.remove('on'); save();
}
function showTab(tab) {
  if (DECO.hold) letGo(); DECO.tab = tab; DECO.ease = 1.2;
  if (tab === 'bell') { DECO.focus.copy(new V3(0, 0, 3).applyEuler(home.g.rotation).add(home.g.position)); DECO.yaw = home.g.rotation.y + 0.3; } else { DECO.focus.copy(D.pos); DECO.yaw = null; }
  $('tabreef').classList.toggle('sel', tab === 'reef'); $('tabbell').classList.toggle('sel', tab === 'bell'); renderShelf(); hint();
}
const thumb = k => PORTRAITS['make-' + k] ? `<img src="${PORTRAITS['make-' + k]}" alt="">` : '<i class="ph"></i>';
const costHtml = c => { const h = countsHtml(c.map(n => n || null)); return `<span class="cost">${h || 'Free'}</span>`; };
function renderShelf() {
  const B = kit().bell, card = (k, d, on, pic) => `<button class="mk${on ? ' sel' : ''}${on || canPay(d.cost) ? '' : ' dim'}" data-k="${k}" aria-pressed="${!!on}">${pic}<span>${d.name}</span>${on ? '<span class="cost">On the bell</span>' : costHtml(d.cost)}</button>`;
  $('decolist').innerHTML = DECO.tab === 'reef' ? Object.keys(DECOR).map(k => card(k, DECOR[k], false, thumb(k))).join('')
    : Object.keys(BELL).map(k => card(k, BELL[k], B[k], thumb(k))).join('') + Object.keys(PAINTS).map(k => card(k, PAINTS[k], B.paint === k, `<i class="sw" style="background:radial-gradient(circle at 35% 30%,${PAINTS[k].tones[1]},${PAINTS[k].tones[0]} 55%,${PAINTS[k].tones[2]})"></i>`)).join('');
  pouchText(); showHold();
}
function showHold() {
  const h = DECO.hold; $('deco').classList.toggle('holding', !!h); $('dundo').disabled = !DECO.undo.length;
  if (h) { $('dput').disabled = !h.ok; $('dback').textContent = h.from ? 'Put away' : 'Not now'; $('dsnap').classList.toggle('sel', DECO.snap); }
}
function hint(msg) {
  $('decohint').textContent = msg || (DECO.hold ? DECOR[DECO.hold.k].name + (DECO.hold.ok ? '' : ' · needs a little more room') : DECO.tab === 'bell' ? 'Tap to dress your diving bell.' : kit().deco.length ? 'Choose something new, or tap one to move it.' : 'Choose something to make.');
}
const snapshot = () => { const K = kit(); DECO.undo.push(JSON.stringify([K.shell, K.glass, K.pearl, K.deco, K.bell])); if (DECO.undo.length > 40) DECO.undo.shift(); };
function undoDeco() {
  if (DECO.hold) { letGo(); renderShelf(); hint(); return; }
  if (!DECO.undo.length) return; const K = kit(); [K.shell, K.glass, K.pearl, K.deco, K.bell] = JSON.parse(DECO.undo.pop());
  save(); standAll(); dressBell(); renderShelf(); hint('Undone.'); if (AU.on) note(mtof(67), AU.ctx.currentTime, 0.6, 0.06, 'triangle');
}
function chooseDeco(k) {
  if (DECO.tab === 'bell') { dress(k); return; }
  if (kit().deco.length >= DECO_MAX) { hint('The reef is full. Put something away first.'); return; }
  if (!canPay(DECOR[k].cost)) { hint(missing(DECOR[k].cost)); return; }
  // start where there is room, just in front of the diver
  const r = DECOR[k].r, yaw = Math.round(G.camYaw / (PI / 4)) * PI / 4, near = v => DECO.snap ? Math.round(v * 2) / 2 : v; let x = D.pos.x, z = D.pos.z;
  look: for (let d = r + 0.9; d < 9; d += 0.6) for (const a of [0, 0.5, -0.5, 1, -1, 1.6, -1.6, 2.4, -2.4, PI]) { const u = near(D.pos.x - Math.sin(G.camYaw + a) * d), v = near(D.pos.z - Math.cos(G.camYaw + a) * d); if (fits(k, u, v, yaw)) { x = u; z = v; break look; } }
  hold(k, x, z, yaw, null);
}
function dress(k) {
  const B = kit().bell, paint = !!PAINTS[k], d = paint ? PAINTS[k] : BELL[k];
  if (paint && B.paint === k) return;
  const back = paint ? PAINTS[B.paint].cost : B[k] ? d.cost : [0, 0, 0], due = paint || !B[k] ? d.cost : [0, 0, 0], net = due.map((n, i) => n - back[i]);
  if (!canPay(net)) { hint(missing(net)); return; }
  snapshot(); pay(net, 1); if (paint) B.paint = k; else B[k] = !B[k]; save(); dressBell(); renderShelf(); hint();
  if (paint || B[k]) { sfx('bond'); bellSparkle(); } else sfx('hop');
}
function bellSparkle() { const y0 = home.g.position.y; for (let i = 0; i < 46; i++) { const a = Math.random() * TAU, y = 0.3 + Math.random() * 3.8, r = bellR(y) + 0.2; glow.emit(HOME.x + Math.sin(a) * r, y0 + y, HOME.z + Math.cos(a) * r, Math.sin(a) * 0.6, 0.5, Math.cos(a) * 0.6, C(i % 2 ? '#ffe6a0' : '#bff4ff').multiplyScalar(1.7), 0.15, 1.6); } }

// ---- holding
function fits(k, x, z, yaw = 0) { // the parts that touch the sand need clear sand; an arch may reach over things
  const r = DECOR[k].r, flat = k === 'step' || k === 'edging', feet = DECOR[k].feet;
  if (!(feet.length ? feet : [[0, 0, r * 0.6]]).every(([fx, fz, q]) => roomAt(...world([k, x, z, yaw], fx, fz), q + 0.12, true))) return false;
  return !standing().some(d => { const o = DECOR[d[0]]; return Math.hypot(d[1] - x, d[2] - z) < (r + o.r) * (flat || d[0] === 'step' || d[0] === 'edging' ? 0.62 : 0.8); });
}
const ringM = new THREE.MeshBasicMaterial({ color: '#8ff5e0', transparent: true, opacity: 0.8, depthWrite: false, fog: false, side: THREE.DoubleSide });
const holdRing = new THREE.Mesh(new THREE.BufferGeometry(), ringM); holdRing.frustumCulled = false; holdRing.visible = false; holdRing.renderOrder = 2; scene.add(holdRing);
function hold(k, x, z, yaw, from) {
  if (DECO.ghost) scene.remove(DECO.ghost); DECO.hold = { k, x, z, yaw, from, ok: false, sx: x, sz: z, vy: yaw };
  DECO.ghost = decorModel(DECOR, k); scene.add(DECO.ghost); if (from) standAll(); slide(x, z, true); renderShelf(); hint(); if (AU.on) note(mtof(76), AU.ctx.currentTime, 0.5, 0.06, 'triangle');
}
function slide(x, z, force) {
  const h = DECO.hold, d = Math.hypot(x, z), m = WORLD_R - 1.5; if (d > m) { x *= m / d; z *= m / d; } h.x = x; h.z = z;
  const sx = DECO.snap ? Math.round(x * 2) / 2 : x, sz = DECO.snap ? Math.round(z * 2) / 2 : z, was = h.ok;
  if (!force && sx === h.sx && sz === h.sz) return;
  h.sx = sx; h.sz = sz; h.ok = fits(h.k, sx, sz, h.yaw); if (was !== h.ok || force) { showHold(); hint(); }
  const pos = [], idx = [], r = DECOR[h.k].r, N = 44; for (let i = 0; i <= N; i++) { const a = i / N * TAU; for (const q of [r, r + 0.07]) { const u = sx + Math.cos(a) * q, v = sz + Math.sin(a) * q; pos.push(u, groundH(u, v) + 0.06, v); } } for (let i = 0; i < N * 2; i += 2) idx.push(i, i + 1, i + 2, i + 1, i + 3, i + 2);
  holdRing.geometry.dispose(); holdRing.geometry = new THREE.BufferGeometry(); holdRing.geometry.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); holdRing.geometry.setIndex(idx); ringM.color.set(h.ok ? '#8ff5e0' : '#ffb27a'); holdRing.visible = true;
}
function turn() { const h = DECO.hold; if (!h) return; h.yaw = (Math.round(h.yaw / (PI / 8)) + 1) * PI / 8; slide(h.x, h.z, true); if (AU.on) note(mtof(74), AU.ctx.currentTime, 0.25, 0.05, 'triangle'); }
function letGo() { // back to where it was, or back in the pouch
  const h = DECO.hold; if (!h) return; DECO.hold = null; scene.remove(DECO.ghost); DECO.ghost = null; holdRing.visible = false; if (h.from) standAll(); showHold();
}
function putAway() {
  const h = DECO.hold; if (!h) return;
  if (h.from) { snapshot(); const K = kit(); K.deco.splice(K.deco.indexOf(h.from), 1); pay(DECOR[h.k].cost, -1); save(); sfx('bubble'); for (let i = 0; i < 10; i++) bubbles.emit(h.sx + (Math.random() - 0.5), groundH(h.sx, h.sz) + Math.random(), h.sz + (Math.random() - 0.5), 0, 0.8, 0, WHITE, 0.12 + Math.random() * 0.1, 2.5, 1); }
  h.from = null; letGo(); standAll(); renderShelf(); hint();
}
function putDown() {
  const h = DECO.hold; if (!h) return; if (!h.ok) { hint(); return; }
  const def = DECOR[h.k], K = kit(), d = [h.k, +h.sx.toFixed(2), +h.sz.toFixed(2), +(h.yaw % TAU).toFixed(3)], from = h.from; snapshot();
  if (from) K.deco[K.deco.indexOf(from)] = d; else { K.deco.push(d); pay(def.cost, 1); }
  h.from = null; letGo(); settle(d);
  if (def.many && !from && canPay(def.cost) && K.deco.length < DECO_MAX) { // carry on along the path
    const l = DECO.last && DECO.last[0] === h.k && Math.hypot(d[1] - DECO.last[1], d[2] - DECO.last[2]) < 3 ? [d[1] - DECO.last[1], d[2] - DECO.last[2]] : [Math.cos(h.yaw) * (def.r * 2 + 0.2), -Math.sin(h.yaw) * (def.r * 2 + 0.2)];
    DECO.last = d; hold(h.k, d[1] + l[0], d[2] + l[1], h.yaw, null); return;
  }
  DECO.last = d; renderShelf(); hint();
}
function settle(d) { // the moment something lands
  const [k, x, z] = d, r = DECOR[k].r, y = groundH(x, z); pops.set(d, 0); standAll(); save(); D.wave = 1.1;
  for (let i = 0; i < 16; i++) { const a = i / 16 * TAU; puffs.emit(x + Math.cos(a) * r * 0.8, y + 0.06, z + Math.sin(a) * r * 0.8, Math.cos(a) * 1.1, 0.3, Math.sin(a) * 1.1, C('#efe1c1'), 0.42, 1.2, 3); }
  for (let i = 0; i < 26; i++) { const a = Math.random() * TAU, q = Math.random() * r; glow.emit(x + Math.cos(a) * q, y + 0.2 + Math.random() * 1.2, z + Math.sin(a) * q, Math.cos(a) * 0.5, 0.7 + Math.random() * 0.6, Math.sin(a) * 0.5, C(['#ffe6a0', '#ffc0cf', '#bff4ff'][i % 3]).multiplyScalar(1.7), 0.14, 1.5); }
  if (AU.on) { const now = AU.ctx.currentTime; note(120, now, 0.25, 0.09); [72, 79, 84].forEach((m, i) => note(mtof(m), now + 0.06 + i * 0.07, 1.5, 0.065, 'triangle')); }
  for (const o of tideObjs.slice()) if (Math.hypot(o.it[2] - x, o.it[3] - z) < r + 1) gather(o);
  // a neighbour who saw it comes over for a look
  let best = null, bd = 9; for (const id of ORDER) { const c = creatures[id], q = Math.hypot(c.pos.x - x, c.pos.z - z); if (S.friends[id] && c.present && !c.arrive && c.vis > 0.6 && q < bd) { bd = q; best = c; } }
  if (best) setTimeoutGame(0.7, () => { best.happy = 1.6; burstHearts(best, 6); const a = Math.atan2(best.pos.x - x, best.pos.z - z), q = r + 0.9; best.target.set(x + Math.sin(a) * q, groundH(x, z) + (best.h.y ? 1.3 : 0), z + Math.cos(a) * q); best.timer = 9; });
}

// ---- each frame
const liftView = () => camera.setViewOffset(W, H, 0, DECO.rise, W, H); // keep the view centred in the space above the panel
function decoTick(dt, t) {
  lampM.opacity = nightNow * 0.75;
  if (pops.size) { for (const [d, k] of pops) { if (k >= 1) pops.delete(d); else pops.set(d, k + dt * 2.2); } const by = {}; for (const d of standing()) (by[d[0]] ||= []).push(d); for (const k in by) standOne(k, by[k]); }
  for (const d of kit().deco) {
    const def = DECOR[d[0]]; if (!def) continue; const near = Math.hypot(D.pos.x - d[1], D.pos.z - d[2]);
    if (def.bubbles && near < 22 && Math.random() < dt * 9) { const a = Math.random() * TAU, q = Math.random() * 0.16; bubbles.emit(d[1] + Math.cos(a) * q, groundH(d[1], d[2]) + def.bubbles, d[2] + Math.sin(a) * q, Math.cos(a) * 0.35, 0.9, Math.sin(a) * 0.35, WHITE, 0.07 + Math.random() * 0.1, 2.2, 1); }
    if (def.chime && near < 5 && AU.on && Math.random() < dt * (D.speed > 0.5 ? 2.2 : 0.5)) note(mtof([84, 86, 88, 91, 93, 96][Math.floor(Math.random() * 6)]), AU.ctx.currentTime, 2.2, 0.022 * (1 - near / 5) + 0.006);
  }
  sitTick();
  if (!DECO.on) { if (DECO.rise > 0.5) { DECO.rise = damp(DECO.rise, 0, 6, dt); liftView(); } else if (DECO.rise) { DECO.rise = 0; camera.clearViewOffset(); } return; }
  if ((DECO.look -= dt) < 0) { DECO.look = 0.25; DECO.panel = $('deco').offsetHeight || 0; }
  DECO.rise = damp(DECO.rise, Math.min(DECO.panel, H * 0.5) * 0.5, 6, dt); liftView();
  if (DECO.ease > 0) { DECO.ease -= dt; G.camPitch = damp(G.camPitch, DECO.tab === 'bell' ? 0.3 : 0.72, 5, dt); G.camDist = damp(G.camDist, DECO.tab === 'bell' ? (camera.aspect < 0.8 ? 13 : 11) : 9.5, 5, dt); if (DECO.yaw !== null) G.camYaw = dampAng(G.camYaw, DECO.yaw, 5, dt); }
  const h = DECO.hold; if (!h) return;
  const k = input.k, ix = (k.KeyD || k.ArrowRight ? 1 : 0) - (k.KeyA || k.ArrowLeft ? 1 : 0), iz = (k.KeyW || k.ArrowUp ? 1 : 0) - (k.KeyS || k.ArrowDown ? 1 : 0);
  if (ix || iz) { const s = 3.6 * dt / Math.hypot(ix, iz), fx = -Math.sin(G.camYaw), fz = -Math.cos(G.camYaw); slide(h.x + (fx * iz - fz * ix) * s, h.z + (fz * iz + fx * ix) * s); }
  const g = DECO.ghost, y = groundH(h.sx, h.sz) + 0.16 + Math.sin(t * 3.2) * 0.05; h.vy = dampAng(h.vy, h.yaw, 14, dt);
  g.position.set(damp(g.position.x || h.sx, h.sx, 18, dt), y, damp(g.position.z || h.sz, h.sz, 18, dt)); g.rotation.y = h.vy; ringM.opacity = 0.6 + 0.25 * Math.sin(t * 4);
  DECO.focus.set(damp(DECO.focus.x, h.sx, 3.5, dt), 0, damp(DECO.focus.z, h.sz, 3.5, dt)); DECO.focus.y = groundH(DECO.focus.x, DECO.focus.z);
  const far = Math.hypot(D.pos.x - h.sx, D.pos.z - h.sz); // the diver tags along
  if (far > DECOR[h.k].r + 3) input.walkTo = new V3(h.sx + (D.pos.x - h.sx) / far * (DECOR[h.k].r + 1.6), 0, h.sz + (D.pos.z - h.sz) / far * (DECOR[h.k].r + 1.6));
}

// ---- having a sit down
ICON.sit = '<path d="M7 4v9h9a2 2 0 0 1 2 2v5M7 13v7M7 9h7"/>';
function seatAction(bd) {
  let best = null; for (const d of kit().deco) { const def = DECOR[d[0]]; if (!def || !def.seat) continue; const [x, z] = world(d, def.seat.x || 0, def.seat.z || 0), q = Math.hypot(D.pos.x - x, D.pos.z - z) - 0.2; if (q < 1.5 && q < bd) { bd = q; best = { type: 'sit', d, id: 'seat', label: 'Sit', icon: 'sit' }; } } return best;
}
function sitDown(d) { D.mode = 'sit'; D.seat = d; D.sitT = 0; input.walkTo = null; input.pending = null; D.vel.set(0, 0, 0); if (AU.on) [67, 72].forEach((m, i) => note(mtof(m), AU.ctx.currentTime + i * 0.12, 1.4, 0.05, 'triangle')); }
function sitTick() {
  if (D.mode !== 'sit') return; const k = input.k, d = D.seat, seat = DECOR[d[0]].seat; D.sitT += 1 / 60;
  if (k.KeyW || k.KeyA || k.KeyS || k.KeyD || k.ArrowUp || k.ArrowDown || k.ArrowLeft || k.ArrowRight || k.Space || input.stick.lengthSq() || input.walkTo || !kit().deco.includes(d)) { D.mode = 'walk'; diver.legs.forEach(l => { l.rotation.x = 0; }); return; }
  const e = smooth(0, 0.4, D.sitT), [x, z] = world(d, seat.x || 0, seat.z || 0); D.yaw = dampAng(D.yaw, d[3], 8, 1 / 60);
  diver.root.position.set(lerp(D.pos.x, x, e), lerp(D.pos.y, groundH(d[1], d[2]) + seat.y - 0.36, e), lerp(D.pos.z, z, e)); diver.legs.forEach((l, i) => { l.rotation.x = -1.35 * e + Math.sin(G.t * 1.6 + i * 2) * 0.07 * e; }); diver.arms.forEach((a, i) => { a.rotation.x = -0.35 * e; a.rotation.z = (i ? 1 : -1) * 0.12; });
}

// ---- keys, taps and buttons
addEventListener('keydown', e => {
  if (G.mode !== 'play' || watch.on) return;
  if (!DECO.on) { if (e.code === 'KeyB' && !anyOpen()) { startDecorating(); e.stopImmediatePropagation(); } return; }
  e.stopImmediatePropagation(); const c = e.code; input.k[c] = true;
  const btn = e.target && e.target.closest && e.target.closest('button');
  if (c === 'Escape' || c === 'KeyB') { if (DECO.hold) { letGo(); renderShelf(); hint(); } else stopDecorating(); }
  else if (c === 'KeyE' || c === 'Enter' || c === 'Space') { if (btn && c !== 'KeyE') return; if (DECO.hold) putDown(); }
  else if (c === 'KeyR') turn(); else if (c === 'KeyZ') undoDeco(); else if (c === 'KeyX') putAway(); else if (c === 'KeyM') toggleSound();
  if (c.startsWith('Arrow') || c === 'Space') e.preventDefault();
}, true);
const fingers = new Map(); let pinch = 0;
const sandAt = (x, y) => { // where a tap meets the sand
  decoRay.setFromCamera(new THREE.Vector2(x / W * 2 - 1, -(y / H) * 2 + 1), camera); const o = decoRay.ray.origin, d = decoRay.ray.direction;
  for (let s = 0.5; s < 60; s += 0.2) if (o.y + d.y * s <= groundH(o.x + d.x * s, o.z + d.z * s)) return [o.x + d.x * s, o.z + d.z * s]; return null;
};
const decoRay = new THREE.Raycaster();
const onDeco = fn => e => { if (!DECO.on) return; e.stopImmediatePropagation(); fn(e); };
const pickDeco = p => { let best = null, bd = 0.35; if (p) for (const d of standing()) { const q = Math.hypot(d[1] - p[0], d[2] - p[1]) - DECOR[d[0]].r; if (q < bd) { bd = q; best = d; } } return best; };
canvas.addEventListener('pointerdown', onDeco(e => {
  canvas.setPointerCapture && canvas.setPointerCapture(e.pointerId); const p = sandAt(e.clientX, e.clientY), h = DECO.hold; fingers.set(e.pointerId, { x: e.clientX, y: e.clientY, moved: 0, t: performance.now() });
  DECO.drag = !!(h && fingers.size === 1 && p && Math.hypot(p[0] - h.sx, p[1] - h.sz) < DECOR[h.k].r + 0.9); if (DECO.drag) DECO.grab = [h.x - p[0], h.z - p[1]];
  if (fingers.size === 2) { const [a, b] = [...fingers.values()]; pinch = Math.hypot(a.x - b.x, a.y - b.y); }
}), true);
canvas.addEventListener('pointermove', onDeco(e => {
  const f = fingers.get(e.pointerId); if (!f) return; const dx = e.clientX - f.x, dy = e.clientY - f.y; f.x = e.clientX; f.y = e.clientY; f.moved += Math.abs(dx) + Math.abs(dy);
  if (fingers.size === 2) { const [a, b] = [...fingers.values()], n = Math.hypot(a.x - b.x, a.y - b.y); G.camDist *= pinch / Math.max(1, n); pinch = n; return; }
  if (DECO.drag && DECO.hold) { const p = sandAt(e.clientX, e.clientY); if (p) slide(p[0] + DECO.grab[0], p[1] + DECO.grab[1]); }
  else if (f.moved > 6) { DECO.ease = 0; G.camYaw -= dx * 0.006; G.camPitch += dy * 0.004; }
}), true);
const lift = onDeco(e => {
  const f = fingers.get(e.pointerId); fingers.delete(e.pointerId); if (!f || e.type === 'pointercancel' || f.moved > 10 || performance.now() - f.t > 450 || DECO.tab === 'bell') { DECO.drag = false; return; }
  const p = sandAt(e.clientX, e.clientY), d = pickDeco(p), h = DECO.hold;
  if (h) { if (!DECO.drag && p) slide(p[0], p[1]); } else if (d) hold(d[0], d[1], d[2], d[3], d); else if (p) { input.walkTo = new V3(p[0], 0, p[1]); DECO.focus.set(p[0], groundH(p[0], p[1]), p[1]); }
  DECO.drag = false;
});
canvas.addEventListener('pointerup', lift, true); canvas.addEventListener('pointercancel', lift, true);
$('pouch').addEventListener('click', () => { if (watch.on) stopWatch(); else startDecorating(); });
$('tabreef').addEventListener('click', () => showTab('reef')); $('tabbell').addEventListener('click', () => showTab('bell'));
$('decodone').addEventListener('click', stopDecorating); $('dput').addEventListener('click', putDown); $('dturn').addEventListener('click', turn); $('dback').addEventListener('click', () => { if (DECO.hold && DECO.hold.from) putAway(); else { letGo(); renderShelf(); hint(); } });
$('dundo').addEventListener('click', undoDeco); $('dsnap').addEventListener('click', () => { DECO.snap = !DECO.snap; if (DECO.hold) slide(DECO.hold.x, DECO.hold.z, true); showHold(); });
$('decolist').addEventListener('click', e => { const b = e.target.closest('.mk'); if (b) chooseDeco(b.dataset.k); });

// ---- watch me play makes the place its own
const atHome = (x, z) => { const v = new V3(x, 0, z).applyEuler(home.g.rotation); return [HOME.x + v.x, HOME.z + v.z]; };
const DEMO = [ // needs this many patches blooming, what, where in front of the bell, turned how far
  [1, 'lantern', 1.5, 6.6, 0], [1, 'step', -0.2, 9.4, 0.3], [2, 'bench', 3.6, 6.2, -0.5], [2, 'bell', 'trim'], [3, 'arch', 0.75, 8.2, 0], [4, 'bell', 'lights'], [4, 'flowers', -1.1, 6.4, 0], [5, 'string', 4.4, 3.4, -0.9], [5, 'fountain', -3.4, 11, 0], [6, 'bell', 'star'],
];
let demoI = 0;
function demoGoal() {
  const near = tideObjs.filter(o => !o.skip).map(o => [Math.hypot(o.g.position.x - D.pos.x, o.g.position.z - D.pos.z), o]).sort((a, b) => a[0] - b[0])[0], s = DEMO[demoI];
  if (near && near[0] < 5.5) { const p = near[1].g.position; return { kind: 'wander', gem: near[1], pos: () => p, r: 0.8, after: 0.3 }; }
  if (!s || s[0] > Object.keys(S.restored).length) return null;
  const [x, z] = s[1] === 'bell' ? atHome(0, 6.5) : atHome(s[2], s[3]); return { kind: 'deco', s, pos: () => new V3(x, 0, z), r: s[1] === 'bell' ? 1.6 : DECOR[s[1]].r + 1.5 };
}
function demoMake(s) {
  demoI++; if (s[1] === 'bell') { kit().bell[s[2]] = true; dressBell(); bellSparkle(); sfx('bond'); return; }
  const [x, z] = atHome(s[2], s[3]), d = [s[1], x, z, home.g.rotation.y + s[4]]; kit().deco.push(d); D.yaw = Math.atan2(x - D.pos.x, z - D.pos.z); settle(d);
}
