// ---------------------------------------------------------------- treasures washed up each day, and the pouch they go in
// S.kit: shell, glass, pearl  what is in the pouch
//        day, tide            the last day the tide came in, and what is lying on the sand as [kind, look, x, z]
//        deco                 what stands on the reef as [kind, x, z, turn]
//        bell                 how the diving bell is dressed, paint and extras
// Whatever isn't picked up stays on the sand. Taking a decoration down gives back everything it was made from.
const TIDE = 13, TIDE_MAX = 26; // a day's worth, and the most the sand will hold after time away
makeDecorMaterials();
const kit = () => S.kit ||= { shell: 4, glass: 2, pearl: 0, day: '', tide: [], deco: [], bell: { paint: 'copper' }, met: false };
const dayNumber = key => { const [y, m, d] = key.split('-').map(Number); return Math.round(Date.UTC(y, m - 1, d) / 864e5); };

// room for something of radius r: clear of rocks, corals, coral patches and the bell
function roomAt(x, z, r, skip) {
  if (Math.hypot(x, z) + r > WORLD_R - 1) return false;
  for (const c of colliders) if (!(skip && c.deco) && Math.hypot(x - c.x, z - c.z) < c.r + r) return false;
  for (const p of PATCHES) if (Math.hypot(x - p.x, z - p.z) < 3.2 + r * 0.6) return false;
  return !bigCorals.some(o => Math.hypot(x - o.x, z - o.z) < o.s * 0.35 + r * 0.75);
}
const bigCorals = Object.values(gardens.l).flat().filter(o => o.s > 0.45 && Math.hypot(o.x, o.z) < WORLD_R);

function tideComesIn() {
  const K = kit(), today = todayKey(); if (K.day === today) return;
  const days = K.day ? Math.max(1, dayNumber(today) - dayNumber(K.day)) : 1, R = rng(dayNumber(today) * 7919 + 13);
  for (let i = 0; i < 40; i++) R();
  const want = Math.min(TIDE_MAX, K.tide.length + TIDE * days);
  for (let n = 0, tries = 0; K.tide.length < want && tries < 4000; tries++) {
    const near = n % 3 === 0, a = R() * TAU, d = Math.sqrt(R()) * (near ? 13 : 30), x = near ? START.x + Math.cos(a) * d : Math.cos(a) * d, z = near ? START.z + 4 + Math.sin(a) * d : Math.sin(a) * d;
    if (!roomAt(x, z, 0.5) || K.tide.some(o => Math.hypot(o[2] - x, o[3] - z) < 3)) continue;
    const m = n++ % TIDE, kind = m === 12 ? 'pearl' : m % 5 < 2 ? 'glass' : ['scallop', 'whelk', 'cowrie'][Math.floor(R() * 3)];
    K.tide.push([kind, Math.floor(R() * FINDS[kind].looks), +x.toFixed(2), +z.toFixed(2)]);
  }
  K.day = today; save(); showTide();
}

// ---- on the sand
const haloM = {}, FIND_GLOW = { shell: C('#ffd9b0').multiplyScalar(1.5), glass: C('#a8f0ff').multiplyScalar(1.6), pearl: C('#ffd0f0').multiplyScalar(1.9) };
const findGeo = {}, tideObjs = [], flying = [];
function findModel(kind, look) {
  const p = findGeo[kind + look] ||= (() => { const b = new Bits(); FINDS[kind].make(b, look); return b.done(); })();
  const g = new THREE.Group(); for (const f in p) mk(p[f], DM[f], 0, 0, 0, g, false); g.scale.setScalar(1.7);
  const of = FINDS[kind].of, h = g.halo = new THREE.Sprite(haloM[of] ||= new THREE.SpriteMaterial({ map: TEX.haze, color: FIND_GLOW[of], blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, fog: false })); h.scale.setScalar(of === 'pearl' ? 1.3 : 1); h.position.y = 0.2; g.add(h); return g;
}
function showTide() {
  for (const o of tideObjs) scene.remove(o.g); for (const f of flying) scene.remove(f.g); tideObjs.length = flying.length = 0;
  for (const it of kit().tide) { const g = findModel(it[0], it[1]), [, , x, z] = it; g.position.set(x, groundH(x, z) + 0.02, z); g.rotation.y = (x * 7 + z * 3) % TAU; scene.add(g); tideObjs.push({ g, it }); }
  pouchText();
}
const SCALE = [72, 74, 76, 79, 81, 84, 86, 88, 91, 93]; let run = 0, runT = 0;
function gather(o) {
  const K = kit(), of = FINDS[o.it[0]].of; tideObjs.splice(tideObjs.indexOf(o), 1); K.tide.splice(K.tide.indexOf(o.it), 1);
  K[of]++; save(); flying.push({ g: o.g, t: 0, from: o.g.position.clone(), of });
  run = runT > 0 ? Math.min(run + 1, SCALE.length - 1) : 0; runT = 6;
  if (AU.on) { const now = AU.ctx.currentTime; note(mtof(SCALE[run]), now, 1.3, 0.08, 'triangle'); note(mtof(SCALE[run] + 7), now + 0.09, 1.6, 0.05); if (of === 'pearl') sfx('friend'); }
  if (!K.met && !watch.on) { K.met = true; save(); setTimeoutGame(0.9, () => toast('Treasure! Tap your pouch to make something with it.', 4.5)); }
}
function treasureTick(dt, t) {
  if (G.mode !== 'play' || place.at !== 'reef') return;
  if (kit().day !== todayKey()) tideComesIn();
  runT -= dt; for (const k in haloM) haloM[k].opacity = 0.5 + 0.2 * Math.sin(t * 2.2);
  for (let i = tideObjs.length - 1; i >= 0; i--) {
    const o = tideObjs[i], p = o.g.position, of = FINDS[o.it[0]].of;
    if (Math.random() < dt * (of === 'pearl' ? 5 : 1.6)) glow.emit(p.x + (Math.random() - 0.5) * 0.5, p.y + 0.15, p.z + (Math.random() - 0.5) * 0.5, 0, 0.45, 0, FIND_GLOW[of], 0.1, 1.8);
    if ((D.mode === 'walk' || D.mode === 'sit') && Math.hypot(D.pos.x - p.x, D.pos.z - p.z) < 1.05) gather(o);
  }
  for (let i = flying.length - 1; i >= 0; i--) { // a little hop up, then into the pouch
    const f = flying[i]; f.t += dt * 1.7; const k = Math.min(1, f.t), e = k * k;
    f.g.position.set(lerp(f.from.x, D.pos.x, e), lerp(f.from.y, D.pos.y + 0.7, e) + Math.sin(k * PI) * 0.9, lerp(f.from.z, D.pos.z, e)); f.g.rotation.y += dt * 9; f.g.scale.setScalar(1.7 * (1 + Math.sin(k * PI) * 0.35) * (1 - smooth(0.8, 1, k)));
    if (Math.random() < 0.6) glow.emit(f.g.position.x, f.g.position.y, f.g.position.z, 0, 0.1, 0, FIND_GLOW[f.of], 0.12, 0.7);
    if (k >= 1) { scene.remove(f.g); flying.splice(i, 1); pouchText(); const el = $('pouch'); el.classList.remove('pop'); void el.offsetWidth; el.classList.add('pop'); }
  }
}

// ---- the pouch, under the clock
const KIND_SVG = {
  shell: '<svg viewBox="0 0 24 24" class="ks shell"><path d="M12 21C5 18 2 13 3 9c1-3 4-5 9-5s8 2 9 5c1 4-2 9-9 12zM12 21V4M12 21C9 16 7 11 7.5 5.5M12 21c3-5 5-10 4.5-15.5"/></svg>',
  glass: '<svg viewBox="0 0 24 24" class="ks glass"><path d="M8 4l8-1 5 7-3 9-9 2-6-8z"/><path d="M9 8l4-.5"/></svg>',
  pearl: '<svg viewBox="0 0 24 24" class="ks pearl"><circle cx="12" cy="12" r="8"/><path d="M8.5 10a4 4 0 0 1 3-2.5"/></svg>',
};
const KIND_NAME = { shell: ['shell', 'shells'], glass: ['piece of sea glass', 'pieces of sea glass'], pearl: ['pearl', 'pearls'] };
const countsHtml = v => KIND_IDX.map((k, i) => v[i] === null ? '' : `<span class="kc">${KIND_SVG[k]}${v[i]}</span>`).join('');
function pouchText() {
  const K = kit(), h = countsHtml([K.shell, K.glass, K.pearl || null]);
  $('pouchn').innerHTML = h; $('decon').innerHTML = countsHtml([K.shell, K.glass, K.pearl]);
}
