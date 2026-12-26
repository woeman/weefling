// ---------------------------------------------------------------- watch me play: the shorter programmes
// Bringing it back: a pale reef to a bright one, quick and cheerful.
function* bring(id, i) {
  const p = patchAt(id), c = cr(p.who), out = Math.atan2(D.pos.x - p.x, D.pos.z - p.z);
  shot([() => follow({ dist: 5, az: 0.5, el: 0.06, up: 0.2, tx: -0.13, fov: 44 }), () => ahead({ d: 7, h: 0.5, up: 0.3, fov: 42 }), () => follow({ dist: 6.4, az: -0.6, el: 0.16, tx: 0.13, fov: 44, sun: 0.3 })][i % 3]());
  yield* walk(new V3(p.x, 0, p.z), { r: p.r - 0.5, k: 0.95, hop: 0.14, most: 20 });
  shot(pair(D, { pos: pt(p.x, 1.3, p.z) }, { dist: 5.4, fov: 38, mix: 0.45, soft: 0.35, drift: 0.06 })); yield* sec(0.7); const a = nearestAction(); if (a && a.type === 'tend' && a.p === p) doAction(a); else startTend(p);
  yield* sec(1.75); shot(orbit(() => pt(p.x, 0.9, p.z), { az: out + 0.7, dist: 6.2, pull: 0.75, el: 0.1, rise: 0.03, drift: 0.08, fov: 46, soft: 0.1 }), 1.2);
  yield* until(() => c.arrive, 10); if (!c.arrive) return;
  shot(past(c, { dist: 4.2, el: -0.02, mix: 0.6, fov: 50, az: i % 2 ? 0.35 : -0.35, soft: 0.15 })); yield* lookAt(c, 2.6);
  yield* until(() => !c.arrive || c.arrive.t > 0.6, 5); shot(pair(D, c, { dist: 4, fov: 38 }), 1.8); yield* until(() => !c.arrive, 5);
  yield* greet(c, { k: 0.6, most: 6 }); yield* sec(1.2); shot(face(c, { az: i % 2 ? 0.5 : -0.5, push: 0.12, el: c.h.ground ? 0.24 : 0.03 })); yield* sec(2.8);
}
const PALE = { slow: 1, fresh: true, friends: ['shelby', 'wisp'] };
function* paleWater() {
  demoReef({ ...PALE, hour: 7.6, patches: [] }); settleIn(); putDiver(4.5, 2.5, 1.6);
  shot(fly([[2, 5, 9], [4, 3.6, 7.5], [6, 2, 6]], [[8, 3, -20], [9, 2, -10], [11, 1, 1]], 6, { fov: 50 })); yield; also(hours(10, 60)); yield* sec(4.6);
  yield* bring('sunny', 0); yield* bring('shelf', 1);
}
function* colourRuns() {
  demoReef({ ...PALE, hour: 11.5, patches: ['sunny', 'shelf'], look: { helmet: 'coral' }, friends: ['shelby', 'wisp', 'puff', 'moss'] }); settleIn(); putDiver(7.5, -12.8, -1.9);
  shot(follow({ dist: 7, az: 0.4, el: 0.14, tx: -0.13, fov: 46 })); yield; also(hours(14.5, 60)); yield* bring('arch', 0);
  yield* cutTo(() => { putDiver(-9.5, 1.5, -1.5); shot(follow({ dist: 5, az: -0.5, el: 0.05, tx: 0.13, fov: 44 })); }, 0.3); yield* bring('garden', 1);
}
function* allOfIt() {
  demoReef({ ...PALE, hour: 16.8, patches: ALL6.slice(0, 4), look: { helmet: 'lagoon', suit: 'lagoon' }, friends: ['shelby', 'wisp', 'puff', 'moss', 'inky', 'frill'] }); settleIn(); putDiver(-6.6, -8.4, -2);
  shot(follow({ dist: 6, az: 0.5, el: 0.1, tx: -0.13, fov: 46 })); yield; also(hours(20.8, 52)); yield* bring('deep', 1);
  yield* cutTo(() => { putDiver(-1.8, 19.5, -1.9); shot(follow({ dist: 5, az: 0.5, el: 0.04, tx: -0.13, fov: 44 })); }, 0.3); yield* bring('lantern', 0);
  yield* fadeOut(0.4); putDiver(-1, -4, PI); shot(fly([[-2.5, 1.2, -1], [-4, 2.2, 3], [-6, 5, 8]], [[-1, 1.4, -7], [0, 5, -20], [2, 8, -30]], 13, { fov: 52, soft: 0.1 })); fadeIn(0.6); yield* lookAt({ pos: new V3(4, 0, -20) }, 1); D.wave = 1.6; yield* sec(12);
}

// After dark: slow, close and glowing.
const NIGHT = { patches: ALL6, slow: 0.52, sway: 1.5, look: { suit: 'navy', helmet: 'brass', top: 'star' } };
function* lampsOn() {
  demoReef({ ...NIGHT, hour: 19.1, decor: YARD, bell: BELLE }); settleIn(); const [hx, hz] = atHome(0.6, 9.6); putDiver(hx, hz, home.g.rotation.y); putCreature('ember', hx + 1, hz + 0.6);
  shot(fly([[5, 2.6, 18], [3.6, 1.7, 15.4], [1.9, 1.1, 12.9]].map(([x, y, z]) => { const [u, v] = atHome(x, z); return [u, y, v]; }), [[HOME.x, 3, HOME.z], [HOME.x, 2, HOME.z], [hx, 1.2, hz]], 9, { fov: 40, soft: 0.12 })); yield; also(hours(21.6, 60)); yield* sec(7);
  shot(face(D, { az: 0.35, soft: 0.8 }), 3); yield* sec(4.5); hello(cr('ember')); yield* lookAt(cr('ember'), 1.6); shot(pair(D, cr('ember'), { dist: 3.4, fov: 34, soft: 0.7 }), 2.5); yield* sec(4);
  shot(follow({ dist: 3.8, az: -0.85, el: -0.02, tx: 0.15, fov: 42, soft: 0.7 })); yield* during(path([[hx - 3, hz + 3.4], [-3, 19.6], [-6.2, 19]], { k: 0.8 }), [[7, () => shot(ahead({ d: 5, h: 0.35, up: 0.3, fov: 42, soft: 0.6 }))], [15, () => shot(follow({ dist: 4.4, az: -0.5, el: 0, up: 0.5, tx: 0.13, fov: 46 }))]]);
  shot(past(cr('lumen'), { dist: 2.8, el: -0.06, mix: 0.55, fov: 44 }), 3); yield* walk(new V3(-7, 0, 17.4), { r: 0.6, k: 0.6 }); yield* lookAt(cr('lumen'), 2); hello(cr('lumen'));
  shot(orbit(() => headOf(D).setY(D.pos.y + 1.9), { dist: 3.8, el: -0.16, drift: 0.1, fov: 54 }), 4); yield* sec(11);
  shot(face(cr('lumen'), { az: 0.6, el: -0.1, drift: 0.07, soft: 0.8 })); yield* sec(7);
}
function* slowWater() {
  demoReef({ ...NIGHT, hour: 22 }); whaleAt(-2.3); settleIn(); putDiver(1, -14, PI);
  const J = jellyAt;
  shot(fly([[-4, 13, -12], [-2, 12, -17], [2, 9, -19], [2, 3, -13]], [[-9, 13, -29], [3, 12, -33], [6, 8, -30], [2, 1.5, -19]], 20, { fov: 50, soft: 0.15 })); yield; also(hours(23.6, 70)); yield* sec(9); yield* path([[1.6, -18]], { k: 0.7 }); yield* sec(2);
  shot(past(J(1), { dist: 3.4, el: -0.1, mix: 0.5, fov: 56, tx: -0.1 })); yield* sec(8);
  shot(past(whale, { dist: 3.6, el: -0.06, mix: 0.55, fov: 54, az: -0.3 })); yield* lookAt({ get pos() { return whale(); } }, 9);
  yield* cutTo(() => { putDiver(-9.5, -9.6, -2.2); cr('sola').low = 0.6; shot(orbit(() => headOf(D).setY(D.pos.y + 1.6), { dist: 4.6, el: -0.1, drift: 0.07, fov: 56, az: 0.4 })); }, 0.8); D.still = 3; yield* sec(9); shot(pair(D, cr('sola'), { dist: 4.4, fov: 44, up: 0.3, soft: 0.4 }), 4); yield* lookAt(cr('sola'), 7);
  yield* cutTo(() => { putDiver(-20.6, 3, 2.4); shot(follow({ dist: 4, az: 0.6, el: -0.02, up: 0.5, tx: -0.13, fov: 48 })); }, 0.8); yield* path([[-17.4, -0.6], [-14, -2.6]], { k: 0.8 }); shot(past(J(3), { dist: 3.6, el: -0.1, mix: 0.55, fov: 56 }), 3.5); yield* sec(9);
}
function* lampVillage() {
  demoReef({ ...NIGHT, town: true, lamps: LAMP_IDS, hour: 21.8 }); settleIn(); putDiver(0.6, 21.8, PI); wick.t = 0;
  shot(follow({ dist: 4, az: 0.6, el: 0.0, up: 0.35, tx: -0.14, fov: 42, soft: 0.6 })); yield; also(hours(23.2, 70)); yield* during(path([[1, 16.4], [0.2, 9.4]], { k: 0.85 }), [[7, () => shot(ahead({ d: 6, h: 0.4, up: 0.5, fov: 42 }))]]);
  shot(orbit(() => pt(0, 2, 0), { dist: 9, el: 0.03, drift: 0.06, fov: 42, az: 0.8, soft: 0.3 })); yield* path([[-1.4, 5.4]], { k: 0.8 }); yield* sec(6);
  const k = town.crabs[1] || town.crabs[0], kp = () => new V3(TOWN_X + k.x, townH(k.x, k.z) + 0.25, k.z); shot(orbit(kp, { dist: 1.9, el: 0.12, drift: 0.05, fov: 30, soft: 0.9 })); yield* sec(6.5);
  yield* cutTo(() => { putDiver(11.6, 1.6, 1.2); shot(follow({ dist: 4.4, az: -0.6, el: 0.0, up: 0.6, tx: 0.14, fov: 46 })); }, 0.8); yield* path([[15, 3.2]], { k: 0.8 }); shot(past(() => { const b = town.boats[0].m; return b.getWorldPosition(new V3()); }, { dist: 3.4, el: -0.08, mix: 0.6, fov: 50 }), 3); yield* sec(8);
  yield* cutTo(() => { putDiver(0.6, -14, PI); shot(follow({ dist: 4.2, az: 0.5, el: 0.05, up: 0.4, fov: 46, tx: -0.12 })); }, 0.8); yield* path([[0.2, -18.2]], { k: 0.8 }); ringBell(0.9); D.wave = 1.6; shot(orbit(() => town.bell.getWorldPosition(new V3()), { dist: 6.4, el: -0.1, drift: 0.08, fov: 48, solo: true, free: true })); yield* sec(6);
  shot(fly([[-3.4, 5, -15.4], [-3, 7.4, -15.8], [-1.6, 11.5, -16]], [[0, 2, -10], [0, 2, 2], [0, 1, 8]], 14, { fov: 50, soft: 0.1, free: true })); yield* lookAt({ pos: new V3(TOWN_X, 0, 8) }, 2); yield* sec(12);
}
function* tillMorning() {
  demoReef({ ...NIGHT, hour: 23.4, decor: YARD, bell: BELLE }); whaleAt(-2.5); settleIn(); putDiver(-1, -4.5, PI); putCreature('ember', 0, -4);
  shot(orbit(() => headOf(D), { dist: 3, el: 0.02, drift: 0.05, fov: 40, az: 0.9, soft: 0.8 })); pose('sit', PI); yield; yield* sec(8);
  shot(past(() => new V3(3, 10, -30), { dist: 4.4, el: -0.03, mix: 0.45, fov: 52, tx: -0.12, pull: 0.09, soft: 0.1 }), 5); yield* sec(4);
  also((function* () { let h = 23.4, t = 0; while (t < 24) { const dt = yield; t += dt; h += dt * (8.6 / 24) * smooth(0, 3, t) * 1.06; watch.hour = h % 24; } watch.hour = 8.2; })()); yield* sec(25);
  pose('cheer', PI); shot(follow({ world: 0, az: 0.5, dist: 6, el: 0.04, up: 0.3, fov: 48, tx: -0.14, pull: 0.12, soft: 0.1 }), 4); yield* sec(2.6); pose(null); yield* sec(1); yield* path([[1, -8.6], [2.6, -13.6]], { k: 1.1 }); yield* sec(4);
}

// Postcards: composed pictures with the diver in them. Each one is taken for real and turns into a card.
const cards = { live: [], kept: [], pile: false };
function clearCards(all) { for (const c of cards.live) c.el.remove?.(); cards.live.length = 0; cards.pile = false; if (all) cards.kept.length = 0; }
function snapCard(name) { // what is on the screen right now, printed
  const w = Math.min(1500, W), h = Math.round(w * H / W), cv = document.createElement('canvas'); cv.width = w; cv.height = h; if (composer) { composer.render(0); cv.getContext('2d').drawImage(canvas, 0, 0, w, h); }
  const c = { el: cv, t: 0, w, h, m: 0, tilt: (Math.random() < 0.5 ? -1 : 1) * (0.035 + Math.random() * 0.03) }, put = el => { el.style.cssText = 'position:fixed;left:50%;top:50%;transform-origin:50% 50%;z-index:40;pointer-events:none;box-shadow:0 1.2vw 4vw rgba(3,16,28,.55);border-radius:3px;will-change:transform'; el.className = 'wcard'; if (c.el.parentNode) c.el.remove?.(); c.el = el; if (document.body.append) document.body.append(el); cardsTick(0); };
  c.name = name || placeName(); put(cv); cards.live.push(c);
  if (composer) makeCard(cv, 'postcard', c.name, nightNow > 0.5).then(out => { if (!cards.live.includes(c)) return; c.m = Math.round(Math.max(w, h) * 0.035); put(out); const s = 760 / out.width, sm = document.createElement('canvas'); sm.width = 760; sm.height = Math.round(out.height * s); sm.getContext('2d').drawImage(out, 0, 0, sm.width, sm.height); c.small = sm; }).catch(e => console.warn('card', e));
  cards.kept.push(c); return c;
}
function cardsTick(dt) {
  for (let i = cards.live.length - 1; i >= 0; i--) {
    const c = cards.live[i]; c.t += dt; if (c.pile) continue;
    const full = W / c.w, small = (PORTRAIT() ? 0.8 : 0.56) * Math.min(W / (c.w + 2 * c.m), H / (c.h + 2 * c.m)), k = smooth(0.25, 1.5, c.t), go = smooth(4.4, 5.5, c.t) ** 1.4, s = lerp(full, small, k), a = c.tilt * k + go * 0.25 * Math.sign(c.tilt);
    c.el.style.transform = `translate(-50%,-50%) translate(${(go * W * 0.5 * Math.sign(c.tilt)).toFixed(1)}px,${(go * H * 1.05).toFixed(1)}px) rotate(${a.toFixed(4)}rad) scale(${s.toFixed(4)})`;
    c.el.style.filter = c.t < 0.45 ? `brightness(${(1 + 2.2 * (1 - c.t / 0.45) ** 2).toFixed(2)})` : 'none'; // the flash
    c.el.style.opacity = 1; if (c.t > 5.6) { c.el.remove?.(); cards.live.splice(i, 1); }
  }
}
const cardOver = () => sec(5);
function* layOut() { // at the end, everything that was posted, laid out over the water
  const L = cards.kept.filter(c => c.small), n = L.length; if (!n) { yield* sec(6); return; }
  const cols = PORTRAIT() ? (n > 6 ? 3 : 2) : n <= 4 ? 2 : n <= 9 ? 3 : 5, rows = Math.ceil(n / cols), cw = W * 0.92 / cols, ch = H * (rows > 1 ? 0.92 : 0.7) / rows;
  L.forEach((c, i) => { const el = c.small, r = Math.floor(i / cols), inRow = Math.min(cols, n - r * cols), x = (i % cols - (inRow - 1) / 2) * cw, y = (r - (rows - 1) / 2) * ch, s = Math.min(cw * 0.95 / el.width, ch * 0.95 / el.height) * (rows > 1 ? 1.08 : 1), a = (hash2(i, 7) - 0.5) * 0.16;
    el.style.cssText = 'position:fixed;left:50%;top:50%;z-index:41;pointer-events:none;box-shadow:0 .6vw 2vw rgba(3,16,28,.5);border-radius:2px;opacity:0'; el.className = 'wcard'; document.body.append && document.body.append(el); const q = { el, pile: true, t: 0 }; cards.live.push(q);
    also((function* () { yield* sec(0.2 + i * 0.28); let t = 0; while (t < 0.9) { t += yield; const k = easeOutCubic(clamp(t / 0.9, 0, 1)); el.style.opacity = Math.min(1, k * 1.6); el.style.transform = `translate(-50%,-50%) translate(${x.toFixed(1)}px,${(y + (1 - k) * H * 0.4).toFixed(1)}px) rotate(${(a + (1 - k) * 0.3).toFixed(4)}rad) scale(${(s * lerp(1.25, 1, k)).toFixed(4)})`; } })()); });
  yield* sec(n * 0.28 + 6);
}
// one card: put the scene together out of sight behind the last card, let the diver find a spot, and take the picture
function* postcard(o) {
  Object.assign(look, LOOK0, o.look); wear(); if (o.hour) watch.hour = o.hour; frame.h = -1;
  o.set && o.set(); putDiver(o.from[0], o.from[1], o.face); const aim = shot(o.shot()); aim.ty = o.ty ?? 0.07; settleIn(); // a little high, to leave room for the writing
  yield* walk(new V3(midX() + o.at[0], 0, o.at[1]), { r: 0.35, k: 0.75, most: 5 }); if (o.oops) yield* o.oops();
  pose(o.pose, o.yaw); yield* sec(1.8); o.smile && o.smile(); yield* sec(o.hold ?? 3.6); aim.o.soft = o.soft ?? aim.o.soft; snapCard(o.name);
}
const POSTCARDS = {
  home: { name: 'Home sweet home', hour: 7.4, look: { helmet: 'brass', suit: 'canvas', top: 'flower' }, get from() { return atHome(2.6, 10.6); }, get at() { return atHome(1.6, 9.2); }, pose: 'wave', shot: () => past(() => new V3(HOME.x, 2.6, HOME.z), { dist: 4.4, el: 0.03, mix: 0.45, fov: 42, tx: 0, az: -0.35 }) },
  puff: { hour: 9.4, look: { helmet: 'coral', suit: 'cream' }, from: [8.2, 4.6], at: [9.2, 3.4], pose: 'cheer', set: () => putCreature('puff', 10.6, 3.6, 1.3), oops: function* () { const c = cr('puff'); c.puffed = 1; c.timer = 1.6; yield* sec(1); }, smile: () => { cr('puff').happy = 1.6; }, shot: () => pair(D, cr('puff'), { dist: 3.2, fov: 36 }) },
  moss: { hour: 11, look: { helmet: 'sun', suit: 'kelp', top: 'spin' }, from: [12.6, -7.4], at: [13.6, -8.6], pose: 'float', set: () => { putCreature('moss', 15.6, -8.4, 1.3).low = 1; }, smile: () => { cr('moss').happy = 1.6; }, shot: () => pair(D, cr('moss'), { dist: 4, fov: 38, up: 0.15 }) },
  kelp: { hour: 12, look: { helmet: 'glass', suit: 'kelp', top: 'star' }, from: [10.6, 12], at: [11.4, 12.8], pose: 'float', set: () => putCreature('wisp', 12.5, 13.5, 1.6), smile: () => { cr('wisp').happy = 1.6; }, shot: () => pair(D, cr('wisp'), { dist: 3.2, fov: 38, up: 0.2 }) },
  arch: { hour: 13, look: { helmet: 'lilac', suit: 'lilac', top: 'bow' }, from: [1.6, -14.2], at: [2, -15.2], pose: 'sit', set: () => putCreature('inky', 3.9, -16.6), smile: () => { cr('inky').happy = 1.6; }, shot: () => past(() => new V3(3, 5, -21.5), { dist: 4.6, el: 0.02, mix: 0.4, fov: 46, tx: 0.1, az: 0.2 }) },
  whale: { name: 'Whale road', hour: 14, look: { helmet: 'lagoon', suit: 'lagoon' }, from: [-4.4, -8.6], at: [-5, -9.8], pose: 'cheer', set: () => whaleAt(-2.2), shot: () => past(whale, { dist: 4, el: -0.06, mix: 0.5, fov: 54, tx: 0.14 }) },
  garden: { hour: 15.4, look: { helmet: 'shell', suit: 'rose', top: 'flower' }, from: [-18.4, 6], at: [-17.4, 6.8], pose: 'wave', set: () => { putCreature('tumble', -16, 7.6); putCreature('frill', -16.4, 5.4); }, smile: () => { cr('tumble').happy = 1.6; }, shot: () => pair(D, cr('tumble'), { dist: 3.6, fov: 38 }) },
  nap: { name: 'Blue deep', hour: 16.4, look: { helmet: 'pearl', suit: 'cream' }, from: [-19.4, -10.4], at: [-20.4, -11], pose: 'sit', set: () => { putCreature('marigold', -22.4, -12); cr('marigold').nap = true; cr('marigold').timer = 20; }, shot: () => pair(D, cr('marigold'), { dist: 4.6, fov: 38 }) },
  gold: { name: 'The eastern sand', hour: 18.1, look: { helmet: 'brass', suit: 'navy', top: 'crown' }, from: [21, 5.6], at: [21.6, 4.2], pose: 'cheer', set: () => { putCreature('bobbin', 23.4, 3.6); putCreature('nell', 20.4, 2.6); }, smile: () => { cr('bobbin').happy = 1.6; cr('nell').happy = 1.6; }, shot: () => pair(D, cr('bobbin'), { dist: 4.2, fov: 40, sun: 1 }) },
  square: { hour: 20.4, town: true, look: { helmet: 'brass', suit: 'cream', top: 'bow' }, from: [1.6, 9.6], at: [1.2, 8.2], pose: 'wave', shot: () => past(() => new V3(TOWN_X, 4.4, -12), { dist: 4.4, el: 0.03, mix: 0.45, fov: 46, tx: 0.1 }) },
  hill: { name: 'Bell Hill', hour: 21.6, town: true, look: { helmet: 'sun', suit: 'navy', top: 'none' }, from: [1.2, -15.6], at: [1, -16.6], pose: 'sit', set: () => { town.swing = 0.8; }, shot: () => past(() => new V3(TOWN_X, 1.2, 6), { dist: 4, el: 0.12, mix: 0.35, fov: 48, tx: 0.08 }) },
  lumen: { hour: 21.4, look: { helmet: 'pearl', suit: 'navy', top: 'star' }, from: [-5.6, 19.4], at: [-6.2, 18.4], pose: 'float', set: () => putCreature('lumen', -7.4, 17.2, 2.3), smile: () => { cr('lumen').happy = 1.6; }, shot: () => pair(D, cr('lumen'), { dist: 3.8, fov: 42, up: 0.2 }) },
  jelly: { name: 'The great jellies', hour: 23, look: { helmet: 'lilac', suit: 'navy' }, from: [0, -14.4], at: [0.6, -15.8], pose: 'cheer', shot: () => past(() => new V3(JELLIES[1].x, 9, JELLIES[1].z), { dist: 4, el: -0.08, mix: 0.5, fov: 54, tx: 0.12 }) },
};
function* roundOf(ids, hold) {
  const go = town1 => demoReef({ patches: ALL6, slow: 0.8, decor: YARD, bell: BELLE, town: town1, lamps: LAMP_IDS, hour: POSTCARDS[ids[0]].hour }); go(!!POSTCARDS[ids[0]].town); cards.kept.length = hold ? cards.kept.length : 0; let first = true, inTown = !!POSTCARDS[ids[0]].town;
  for (const id of ids) {
    const o = POSTCARDS[id]; if (!!o.town !== inTown) { go(!!o.town); inTown = !!o.town; } const g = postcard(o);
    if (first) { g.next(0); yield; } first = false; yield* g; yield* sec(0.1);
  }
  if (inTown) go(false); pose(null); putDiver(START.x, START.z, PI); shot(past(() => new V3(4, 10, -34), { dist: 6, az: 0.3, el: -0.01, mix: 0.45, fov: 50, tx: -0.1, soft: 0.5 })); yield* cardOver();
}
function* morningPost() { cards.kept.length = 0; yield* roundOf(['home', 'puff', 'moss', 'kelp']); if (show.solo) yield* layOut(); }
function* afternoonPost() { yield* roundOf(['arch', 'whale', 'garden', 'nap'], !show.solo); if (show.solo) yield* layOut(); }
function* nightPost() { yield* roundOf(['gold', 'square', 'hill', 'lumen', 'jelly'], !show.solo); yield* layOut(); }
