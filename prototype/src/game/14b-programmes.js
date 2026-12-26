// ---------------------------------------------------------------- watch me play: what is on
// Each chapter sets up its own reef, then plays. `seconds` are measured lengths (watch.json at the root says the same).
const ALL6 = ['sunny', 'shelf', 'garden', 'arch', 'deep', 'lantern'], LAMP_IDS = LAMPS.map(l => l.id);
function* during(g, cues) { let t = 0, i = 0, dt = 0; for (;;) { const r = g.next(dt); if (r.done) return r.value; while (i < cues.length && t >= cues[i][0]) cues[i++][1](); dt = yield; t += dt; } }
const cr = id => creatures[id], pt = (x, y, z) => new V3(midX() + x, y + groundH(midX() + x, z), z);
const patchAt = id => PATCHES.find(p => p.id === id);
// the old whale goes round once every three minutes: this puts it where a chapter wants it, while the screen is dark
function whaleAt(a, G0 = 0) { const now = (G.t + G0) * 0.035 - 1.9; G.t += ((((a - now) % TAU) + TAU) % TAU) / 0.035; frame.h = -1; }
const whale = () => { const a = G.t * 0.035 - 1.9; return new V3(Math.cos(a) * 25, 13, Math.sin(a) * 25); };
const settleIn = () => { giants.tick(12, G.t); for (const p of [glow, puffs, hearts, bubbles]) p.update(9, G.t); timers.length = 0; };
const YARD = [['lantern', 1.5, 6.6], ['lantern', -1.9, 6.4], ['step', -0.2, 9.4, 0.3], ['step', 0.1, 10.4], ['step', -0.3, 11.4, 0.5], ['bench', 3.6, 6.2, -0.5], ['arch', 0.75, 8.2], ['flowers', -1.1, 6.4], ['flowers', 2.5, 7.4], ['string', 4.4, 3.4, -0.9], ['fountain', -3.4, 11], ['castle', 4.6, 9.2]];
const BELLE = { wreath: true, trim: true, boxes: true, lights: true, star: true };

// ================================================================ the long roam, first light to last
function* firstLight() {
  demoReef({ patches: ['sunny', 'shelf'], hour: 6.5 }); settleIn(); diver.root.visible = false; D.mode = 'away';
  shot(fly([[-13, 12, 12], [-9, 7, 7], [-5, 2.8, 1.5]], [[4, 15, -30], [0, 9, -22], [-1, 2, -7]], 11, { fov: 50 })); yield;
  also(hours(8.6, 100));
  yield* sec(3.4); diver.root.visible = true; D.mode = 'intro'; D.introT = 0; for (let i = 0; i < 14; i++) bubbles.emit(D.pos.x + Math.random() - 0.5, D.pos.y + 9 + Math.random(), D.pos.z + Math.random() - 0.5, 0, 0.8, 0, WHITE, 0.2, 4, 1);
  yield* until(() => D.mode === 'walk'); yield* sec(1.2);
  shot(past(() => new V3(4, 10, -34), { dist: 4.2, az: 0.35, el: 0.0, mix: 0.45, fov: 48, tx: -0.12 }), 3.4); yield* lookAt({ pos: new V3(-14, 0, -20) }, 1.6); yield* sec(0.9); yield* lookAt({ pos: new V3(10, 0, -26) }, 1.8); yield* sec(2.2);
  shot(follow({ dist: 4.6, az: 0.7, el: 0.08, tx: -0.14, sun: 0.2, fov: 42 }), 3);
  yield* during(path([[-3.5, -2.5], [-4.6, 0.2]], { k: 0.6 }), [[4, () => shot(ahead({ d: 5.5, h: 0.5, tx: 0.1 }))]]);
  shot(pair(D, cr('noodle'), { dist: 4.2, fov: 34, up: -0.1 })); yield* lookAt(cr('noodle'), 1.2); hop(); yield* sec(1.6); hop(); yield* sec(1.4); hello(cr('noodle')); yield* sec(2.2);
  shot(face(cr('noodle'), { dist: 2.5, az: -0.5, hk: 0.8, fov: 32 })); yield* sec(4);
  shot(tripod(-1, 9.6, 0.5, { fov: 38, tx: 0.1 })); yield* path([[-3.6, 5.4], [-1.2, 6.8], [1.6, 7.2]], { k: 0.75 });
  shot(follow({ dist: 5.2, az: 0.9, el: 0.1, tx: 0.14, fov: 42 }), 3); yield* path([[0.8, 10.5], [2, 14]], { k: 0.8 });
  shot(pair(D, cr('shelby'), { dist: 3.4, fov: 34 })); yield* greet(cr('shelby')); yield* sec(1.8);
  shot(face(cr('shelby'), { dist: 1.7, az: 0.5, hk: 0.6, el: 0.12, fov: 30 })); yield* sec(4.2);
  shot(follow({ dist: 6.5, az: -0.6, el: 0.22, tx: -0.1, fov: 44, sun: 0.3 })); yield* during(path([[6.5, 16], [10.5, 13], [11.5, 8.4]], { k: 0.95, hop: 0.12 }), [[7, () => shot(ahead({ d: 7, h: 0.6 }))]]);
  shot(tripod(15.4, 6.2, 0.8, { fov: 40, vx: -0.05, tx: -0.1 })); yield* path([[11.6, 6.4], [11.2, 4.6]], { k: 0.45 });
  shot(pair(D, cr('puff'), { dist: 3.4, fov: 34 })); yield* greet(cr('puff'), { k: 0.4, wait: 0.8 }); yield* sec(1.4);
  shot(face(cr('puff'), { dist: 1.9, az: 0.35, hk: 0.5, el: 0.0, fov: 30 })); yield* sec(5);
  shot(past(() => new V3(20, 7, -30), { dist: 5, el: 0.0, mix: 0.4, fov: 46, tx: 0.14, pull: 0.12 })); yield* lookAt({ pos: new V3(17, 0, -16) }, 1.5); yield* sec(6);
}
function* turtleShelf() {
  demoReef({ patches: ['sunny', 'shelf', 'garden'], hour: 8.8, look: { suit: 'kelp' } }); settleIn(); putDiver(9.5, -0.5, 2.6); putCreature('moss', 17, -9);
  shot(follow({ dist: 8.5, az: 0.35, el: 0.3, rise: -0.022, fov: 46, tx: -0.14, sun: 0.35 })); yield; also(hours(10.6, 90));
  yield* during(path([[11.5, -3.6], [12.4, -6]], { k: 0.75 }), []);
  shot(tripod(18.6, -5.4, 0.45, { fov: 44, tx: 0.12, up: 0.7 })); yield* path([[13.4, -7.6], [14.4, -9]], { k: 0.6 });
  shot(past(cr('moss'), { dist: 3.4, az: 0.5, el: -0.04, mix: 0.5, fov: 42 })); yield* lookAt(cr('moss'), 2.2); yield* sec(3.5);
  shot(pair(D, cr('moss'), { dist: 4.2, fov: 36 })); yield* greet(cr('moss')); yield* sec(1.5);
  shot(face(cr('moss'), { dist: 2.6, az: 0.55, hk: 0.6, fov: 30 })); yield* sec(5.5);
  // a stroll with a turtle overhead
  shot(follow({ dist: 5.6, az: 0.6, el: -0.02, up: 0.5, tx: -0.12, fov: 48, sun: 0.4 }));
  yield* during(path([[17.2, -11.8], [19.4, -14.6], [19.2, -18]], { k: 0.7 }), [[7, () => shot(ahead({ d: 6.5, h: 0.4, up: 0.5, fov: 44 }))]]);
  // the kelp grove
  shot(follow({ dist: 4.4, az: -0.8, el: 0.02, up: 0.35, tx: 0.13, fov: 46, sun: 0.3 }), 0); yield* during(path([[20.4, -20.8], [22.6, -22.2], [23.4, -19.4]], { k: 0.55 }), [[6, () => shot(orbit(() => headOf(D), { dist: 3.6, el: -0.05, drift: 0.09, fov: 50, ty: -0.12 }), 3)]]);
  shot(past(() => new V3(16, 9, -14), { dist: 3.6, el: -0.02, mix: 0.5, fov: 46 })); yield* lookAt({ pos: new V3(17, 0, -14) }, 1.5); yield* sec(5.5);
  shot(fly([[25, 3, -12], [24, 5.5, -9], [20, 8.5, -4]], [[22, 2, -20], [17, 3, -15], [12, 2, -16]], 13, { fov: 48, with: D, withK: 0.35 })); yield* path([[21, -15], [17.6, -14.2], [13, -14.4], [9, -15.5]], { k: 0.95 });
}
function* underArch() {
  demoReef({ patches: ['sunny', 'shelf', 'garden', 'arch'], hour: 11.4, unmet: ['inky'], look: { helmet: 'coral' } }); settleIn(); putDiver(2.2, -7.5, PI); putCreature('inky', 4.2, -17.6); cr('inky').camo = 1;
  shot(fly([[-2.5, 1.0, -4.5], [-1.5, 1.2, -8], [0.2, 1.6, -11.5]], [[3, 4, -21], [3, 4.6, -21], [3, 4, -21]], 9, { fov: 50, with: D, withK: 0.25 })); yield; also(hours(13, 90));
  yield* path([[2.6, -10.5], [2.4, -13]], { k: 0.6 });
  shot(pair(D, cr('inky'), { dist: 3.8, fov: 34 })); yield* lookAt(cr('inky'), 1); yield* walk(cr('inky'), { r: 2.6, k: 0.4 }); yield* sec(2.6); yield* greet(cr('inky'), { k: 0.35 }); yield* sec(1.8);
  shot(face(cr('inky'), { dist: 1.9, az: 0.4, hk: 0.62, fov: 30 })); yield* sec(5.5);
  shot(tripod(3.2, -26.2, 0.6, { fov: 48, up: 1.3 })); yield* path([[3.0, -19.4], [2.9, -21.6]], { k: 0.45 }); yield* sec(0.5);
  shot(orbit(() => pt(3, 1.9, -21.5), { az: 0.3, dist: 8, el: 0.02, drift: 0.07, fov: 50 }), 4); yield* lookAt({ pos: new V3(3, 0, -30) }, 1.4); yield* sec(6);
  shot(follow({ dist: 5, az: 0.5, el: 0.05, tx: -0.14, fov: 44 })); yield* during(path([[0.5, -24.2], [-3.6, -23.4], [-7.6, -20.6]], { k: 0.8, hop: 0.1 }), [[6.5, () => shot(ahead({ d: 7, h: 0.5, up: 0.4 }))]]);
  shot(past(() => new V3(-11, 9, -21), { dist: 4.2, el: -0.02, az: 0.2, mix: 0.55, fov: 48 })); yield* lookAt({ pos: new V3(-11, 0, -24) }, 1.4); yield* sec(7);
}
function* blueDeep() {
  demoReef({ patches: ['sunny', 'shelf', 'garden', 'arch', 'deep'], hour: 12.6, look: { helmet: 'lagoon', suit: 'lagoon' } }); whaleAt(-2.75); settleIn(); putDiver(-5.5, -15, -1.9);
  shot(follow({ dist: 7.4, az: 0.5, el: 0.16, tx: -0.13, fov: 46, sun: 0.2 })); yield; also(hours(14.4, 95));
  yield* during(path([[-8, -13.6], [-10.6, -11.2]], { k: 0.6 }), []);
  shot(orbit(() => headOf(D).setY(D.pos.y + 1.9), { dist: 6.4, el: -0.05, drift: 0.06, fov: 50 }), 0); D.still = 2; yield* sec(3); D.still = 3;
  shot(pair(D, cr('sola'), { dist: 4.6, fov: 44, up: 0.4 }), 3.5); yield* lookAt(cr('sola'), 4.5); hello(cr('sola')); yield* lookAt(cr('sola'), 3);
  shot(face(cr('sola'), { dist: 3.9, az: 0.5, hk: 0.5, el: -0.12, fov: 38, drift: 0.05 })); yield* lookAt(cr('sola'), 5.5);
  shot(past(whale, { dist: 4, el: -0.05, mix: 0.62, az: 0.25, fov: 50 })); yield* lookAt({ get pos() { return whale(); } }, 9);
  shot(tripod(-15, -19, 0.5, { fov: 46, at: () => whale().lerp(headOf(D), 0.35) })); yield* path([[-13.6, -8], [-17, -8.6]], { k: 0.6 });
  shot(follow({ dist: 5.2, az: -0.55, el: 0.06, tx: 0.12, fov: 42 })); yield* during(path([[-20, -10.4], [-21.4, -11.4]], { k: 0.7 }), []);
  shot(pair(D, cr('marigold'), { dist: 4.6, fov: 38 })); yield* greet(cr('marigold')); yield* sec(2.4);
  shot(face(cr('marigold'), { dist: 3.2, az: 0.5, hk: 0.55, fov: 32 })); yield* sec(6);
  shot(fly([[-17, 1.4, -7], [-15, 4, -3], [-12, 8, 3]], [[-22, 1, -12], [-21, 3, -14], [-18, 4, -20]], 11, { fov: 50 })); yield* sec(11);
}
function* pebbleGarden() {
  demoReef({ patches: ALL6.slice(0, 5), hour: 14.6, look: { suit: 'rose', top: 'flower' } }); settleIn(); putDiver(-22.5, -4.5, 0.6); putCreature('tumble', -19, 9); putCreature('frill', -16, 3.6);
  shot(follow({ dist: 4.6, az: 0.75, el: 0.0, up: 0.45, tx: -0.13, fov: 48 })); yield; also(hours(16.4, 90));
  yield* during(path([[-23.6, -1.6], [-22, 1.6]], { k: 0.55 }), [[5, () => shot(ahead({ d: 5.5, h: 0.45, up: 0.3 }))]]);
  shot(fly([[-21.5, 0.7, 6.5], [-19, 0.9, 7.6], [-15.5, 1.4, 8.2]], [[-17, 1, 2], [-17, 1, 2], [-17.4, 1, 3]], 10, { fov: 42, with: D, withK: 0.4 })); yield* path([[-20, 2.6], [-18.2, 4.4]], { k: 0.5 });
  shot(pair(D, cr('frill'), { dist: 3, fov: 30, up: -0.25 })); yield* greet(cr('frill'), { k: 0.4 }); yield* sec(1.4);
  shot(face(cr('frill'), { dist: 1.5, az: 0.6, hk: 0.5, el: 0.1, fov: 28, drift: 0.05 })); yield* sec(5.5);
  shot(tripod(-14.5, 10.6, 0.5, { fov: 42, tx: 0.08 })); yield* path([[-17.6, 6.4], [-17.2, 7.6]], { k: 0.6 });
  shot(pair(D, cr('tumble'), { dist: 4.4, fov: 36 })); yield* greet(cr('tumble')); yield* sec(5);
  shot(face(cr('tumble'), { dist: 2.2, az: 0.3, hk: 0.6, fov: 32, stick: 2 })); yield* sec(5);
  shot(follow({ dist: 5.6, az: 0.6, el: 0.1, tx: -0.14, fov: 42, sun: 0.3 })); yield* during(path([[-13, 9.6], [-8, 8.4], [-3.4, 6.6]], { k: 0.95, hop: 0.2 }), [[7, () => shot(tripod(-1.5, 3.6, 0.45, { fov: 40, tx: 0.1 }))]]);
}
function* goldenHour() {
  demoReef({ patches: ALL6, hour: 16.8, look: { helmet: 'brass', suit: 'cream', top: 'bow' }, decor: YARD }); settleIn(); putDiver(15.5, 11, 1.4); putCreature('nell', 21, 10.6); putCreature('bobbin', 23, 2);
  shot(follow({ dist: 5.8, az: 0.6, el: 0.04, up: 0.4, tx: -0.13, fov: 44, sun: 0.4 })); yield; also(hours(18.5, 90));
  yield* path([[17.6, 10.6], [19.4, 10.2]], { k: 0.55 });
  shot(pair(D, cr('nell'), { dist: 3.8, fov: 34 })); yield* lookAt(cr('nell'), 1); yield* greet(cr('nell')); yield* sec(4.5);
  shot(face(cr('nell'), { dist: 2.2, az: 0.4, hk: 0.55, fov: 30 })); yield* sec(5);
  shot(follow({ dist: 7.6, az: -0.4, el: 0.14, tx: 0.13, fov: 42, sun: 0.4 })); yield* during(path([[22.4, 7], [23.6, 3.4], [22.8, -0.6]], { k: 0.8 }), [[7, () => shot(ahead({ d: 7, h: 0.5 }))]]);
  shot(follow({ dist: 4.6, az: 0.25, el: 0.1, fov: 40, tx: -0.1 })); yield* path([[20, -2.4], [21.6, -5]], { k: 0.5 }); yield* sec(1.6); // somebody is creeping up behind
  shot(pair(D, cr('bobbin'), { dist: 4, fov: 36 })); yield* lookAt(cr('bobbin'), 0.7); yield* sec(2.6); hello(cr('bobbin')); yield* sec(2.6);
  shot(face(cr('bobbin'), { dist: 2.4, az: 0.45, hk: 0.6, fov: 32 })); yield* sec(5);
  shot(past(() => new V3(20, 6, -30), { dist: 5, el: -0.02, mix: 0.45, fov: 50, tx: 0.13, pull: 0.1 })); yield* lookAt({ pos: new V3(16, 0, -26) }, 1.6); yield* sec(8);
}
function* oldGate() {
  demoReef({ patches: ALL6, hour: 18.2, look: { suit: 'cream', helmet: 'brass', top: 'bow' } }); settleIn(); putDiver(21.5, 4.4, 1.5);
  shot(past(() => new V3(29.6, 3.6, 5.2), { dist: 5.6, el: 0.03, mix: 0.45, fov: 44, az: 0.35 })); yield; also(hours(18.7, 26));
  yield* path([[24.6, 4.8], [27.2, 4.9]], { k: 0.6 }); shot(tripod(24.8, 8, 0.7, { fov: 46, up: 1, at: () => pt(28.7, 2, 5) })); yield* sec(2.6);
  yield* fadeOut(1.6); demoReef({ patches: ALL6, town: true, met: false, lamps: [], hour: 17.9, look: { suit: 'cream', helmet: 'brass', top: 'bow' } }); putDiver(0.2, 24.6, PI); D.mode = 'intro'; D.introT = 0; clearCards(false);
  shot(fly([[-7, 13, 31], [-4, 7.5, 30], [-2.6, 2.4, 28.6]], [[2, 7, 0], [1, 5, 6], [0.4, 2.4, 14]], 9, { fov: 50, free: true })); solidMap(); yield* sec(0.3); fadeIn(1.4); also(hours(19, 110));
  yield* sec(7); shot(follow({ dist: 5, az: 0.5, el: 0.05, tx: -0.12, fov: 44, up: 0.3 }), 3); yield* path([[0.4, 21.4]], { k: 0.6 });
  shot(pair(D, wick, { dist: 3.4, fov: 36 })); yield* walk(() => wick.pos, { r: 1.7, k: 0.5 }); yield* lookAt(wick, 0.7); chatWick(); yield* sec(3);
  shot(face(wick, { dist: 2, az: 0.4, fov: 32, hk: 0.5 })); yield* sec(4.5);
  for (const [i, id] of ['street', 'square'].entries()) yield* lightUp(id, i);
  shot(follow({ dist: 6.2, az: -0.5, el: 0.12, tx: 0.12, fov: 46, up: 0.4 })); yield* path([[2.4, 6], [3.6, 0.4]], { k: 0.6 });
  shot(orbit(() => pt(0, 2.6, 0), { dist: 11, el: 0.12, drift: 0.05, fov: 46, az: -0.4 })); yield* lookAt({ pos: new V3(TOWN_X, 0, 0) }, 2); yield* sec(7);
}
// walks to a dark lamp and lights it, then watches the colour run up the street
function* lightUp(id, i) {
  const l = LAMPS.find(q => q.id === id), L = () => new V3(TOWN_X + l.x, l.head.y, l.z);
  shot(i % 2 ? follow({ dist: 5.4, az: 0.55, el: 0.06, up: 0.35, tx: -0.12, fov: 44 }) : ahead({ d: 8, h: 0.55, up: 0.4, fov: 44 })); yield* walk(new V3(TOWN_X + l.x, 0, l.z), { r: 1.6, k: 0.7, most: 24 });
  shot(pair(D, { pos: new V3(TOWN_X + l.x, l.head.y - 0.4, l.z), model: { headY: 0 } }, { dist: 4.6, fov: 42, mix: 0.55 })); yield* lookAt({ pos: L() }, 0.6); if (!townS().lamps[id]) lightLamp(l); yield* until(() => townS().lamps[id], 4); yield* sec(1.8);
  shot(orbit(() => L().setY(groundH(TOWN_X + l.x, l.z) + 2.4), { dist: 7, el: 0.12, rise: 0.012, pull: 0.45, drift: 0.05, fov: 48 }), 3.5); yield* sec(5.2);
}
function* tidewickWakes() {
  demoReef({ patches: ALL6, town: true, lamps: ['street', 'square', 'market'], hour: 18.8, look: { suit: 'cream', helmet: 'brass', top: 'bow' } }); settleIn(); putDiver(6, 0.6, 1.4);
  shot(follow({ dist: 7.5, az: 0.5, el: 0.22, rise: -0.015, tx: -0.12, fov: 46 })); yield; also(hours(21.2, 80));
  yield* path([[10.5, 1.4]], { k: 0.6 }); yield* lightUp('jetty', 0); yield* cutTo(() => { putDiver(-6, -6, -2.4); shot(follow({ dist: 5.4, az: -0.5, el: 0.05, up: 0.3, tx: 0.12, fov: 44 })); }); yield* lightUp('row', 1);
  yield* cutTo(() => { putDiver(0.4, -8.5, PI); shot(tripod(-3.4, -14.8, 0.7, { fov: 44, up: 0.4 })); }); yield* path([[0.6, -12]], { k: 0.55 }); yield* lightUp('hill', 1);
  // every lamp is lit: the bell rings itself, then the diver goes to give it one more
  shot(fly([[7, 9, 24], [5, 12, 14], [2, 14, 4]], [[0, 3, 0], [0, 4, -10], [0, 5, -20]], 11, { fov: 50, free: true })); yield* during(path([[0.4, -17.6], [0.2, -18.4]], { k: 0.5 }), []); yield* sec(4);
  shot(orbit(() => town.bell.getWorldPosition(new V3()), { dist: 5, el: -0.12, drift: 0.07, fov: 46, az: 0.2 })); yield* sec(1); ringBell(1); D.wave = 1.6; yield* sec(6);
  shot(past(() => new V3(TOWN_X, 2.4, 12), { dist: 3.4, el: 0.1, mix: 0.4, fov: 50, tx: 0.13 })); yield* lookAt({ pos: new V3(TOWN_X, 0, 10) }, 1.6); yield* sec(9);
}
function* lanternHollow() {
  demoReef({ patches: ALL6, hour: 20.4, look: { suit: 'navy', helmet: 'brass', top: 'star' }, decor: YARD, bell: BELLE }); settleIn(); putDiver(0.5, 19.6, -1.6); putCreature('ember', 1.5, 18.5); putCreature('lumen', -7, 15);
  shot(follow({ dist: 4.2, az: 0.6, el: 0.04, tx: -0.12, fov: 42 })); yield; also(hours(22, 80));
  yield* lookAt(cr('ember'), 1); hello(cr('ember')); yield* sec(1.6); shot(face(cr('ember'), { dist: 1.8, az: 0.4, hk: 0.55, fov: 32 })); yield* sec(4.5);
  shot(follow({ dist: 5.4, az: -0.55, el: 0.02, up: 0.4, tx: 0.12, fov: 46 })); yield* during(path([[-2, 20.4], [-5.4, 19.4]], { k: 0.5 }), [[5, () => shot(ahead({ d: 5.5, h: 0.4, up: 0.4 }))]]);
  shot(tripod(-10.6, 20.4, 0.5, { fov: 44, up: 0.5 })); yield* walk(new V3(-7, 0, 18), { r: 0.9, k: 0.45 });
  shot(past(cr('lumen'), { dist: 3, el: -0.05, mix: 0.5, fov: 42 }), 3); yield* lookAt(cr('lumen'), 3); hello(cr('lumen')); yield* sec(2);
  shot(face(cr('lumen'), { dist: 3, az: 0.4, hk: 0.4, el: -0.08, fov: 36, drift: 0.06 })); yield* sec(7);
  shot(orbit(() => pt(-7, 1.8, 16), { dist: 8.5, el: 0.05, drift: 0.06, fov: 46 })); yield* path([[-9.4, 15.4], [-9, 12.8]], { k: 0.4 }); yield* sec(4);
  shot(follow({ dist: 4.8, az: 0.5, el: 0.0, up: 0.6, tx: -0.12, fov: 50 })); yield* path([[-10.5, 9.6], [-9.4, 5.8]], { k: 0.55 });
}
function* greatJellies() {
  demoReef({ patches: ALL6, hour: 22.2, slow: 0.65, look: { suit: 'navy', helmet: 'pearl', top: 'star' } }); settleIn(); putDiver(-6, -3, PI + 0.3); putCreature('ember', -5, -2);
  const J = i => () => new V3(JELLIES[i].x + Math.sin(G.t * 0.05 + JELLIES[i].x + JELLIES[i].z) * 4, JELLIES[i].y - 3, JELLIES[i].z + Math.cos(G.t * 0.04 + JELLIES[i].x + JELLIES[i].z) * 4);
  shot(past(J(0), { dist: 4.6, el: -0.05, mix: 0.6, fov: 54, az: 0.25 })); yield; also(hours(23.4, 80)); yield* path([[-6.6, -7], [-7.4, -11]], { k: 0.5 });
  shot(follow({ dist: 4.4, az: 0.7, el: 0.04, tx: -0.13, fov: 42 })); yield* path([[-5.6, -14.6], [-3, -18]], { k: 0.6 });
  shot(tripod(-1.4, -14.6, 0.35, { fov: 56, at: () => J(1)().lerp(headOf(D), 0.45) })); yield* walk(new V3(1.6, 0, -19.6), { r: 0.8, k: 0.5 }); yield* lookAt({ pos: J(1)() }, 2); yield* sec(3);
  shot(orbit(() => headOf(D).setY(D.pos.y + 1.7), { dist: 5, el: -0.1, drift: 0.08, fov: 56, ty: -0.2 }), 3); yield* sec(8);
  yield* cutTo(() => { putDiver(17, -2, 0.9); putCreature('ember', 18, -2); shot(follow({ dist: 4.6, az: 0.5, el: 0.0, up: 0.5, tx: -0.13, fov: 50 })); }); yield* path([[19, 1.5], [18.6, 6]], { k: 0.55 });
  shot(past(J(4), { dist: 4.4, el: -0.06, mix: 0.58, fov: 54, az: -0.3 })); yield* walk(new V3(17.4, 0, 9.4), { r: 0.8, k: 0.5 }); yield* sec(5);
  shot(fly([[14, 1, 12.5], [12, 5, 14], [9, 13, 18]], [[17, 3, 9], [10, 5, 0], [0, 5, -12]], 13, { fov: 52 })); yield* sec(12);
}
function* homeLights() {
  demoReef({ patches: ALL6, hour: 18.3, look: { suit: 'canvas', helmet: 'brass' }, decor: YARD.filter(d => !['arch', 'fountain', 'bench', 'lantern', 'flowers'].includes(d[0])), bell: { trim: true, wreath: true } }); settleIn();
  const at = (x, z) => atHome(x, z), P = (x, z) => { const [u, v] = at(x, z); return new V3(u, 0, v); }, s0 = at(2.6, 12.5); putDiver(...s0, PI); const place1 = (k, x, z, a = 0) => { const [u, v] = at(x, z), d = [k, u, v, home.g.rotation.y + a]; kit().deco.push(d); D.yaw = Math.atan2(u - D.pos.x, v - D.pos.z); settle(d); };
  shot(follow({ dist: 7.6, az: 0.4, el: 0.12, tx: -0.12, fov: 44 })); yield; also(hours(21.6, 75));
  yield* walk(P(1.2, 10), { r: 0.6, k: 0.6 }); shot(orbit(() => P(0.4, 7.6).setY(groundH(5, 11) + 1.2), { dist: 6.6, el: 0.12, drift: 0.05, fov: 44, az: home.g.rotation.y + 0.5 }), 3); place1('arch', 0.75, 8.2); yield* sec(2.4);
  for (const [k, x, z, a, wx, wz] of [['lantern', 1.5, 6.6, 0, 2.6, 8], ['bench', 3.6, 6.2, -0.5, 4, 8.2], ['flowers', 2.5, 7.4, 0, 3.4, 9], ['lantern', -1.9, 6.4, 0, -1.8, 8], ['fountain', -3.4, 11, 0, -1.6, 10]]) { yield* walk(P(wx, wz), { r: 0.6, k: 0.75, most: 7 }); place1(k, x, z, a); yield* sec(1.9); }
  kit().bell.lights = true; dressBell(); bellSparkle(); shot(orbit(() => P(0, 3).setY(groundH(5, 11) + 2.2), { dist: 9, el: 0.06, drift: -0.05, fov: 46, az: home.g.rotation.y - 0.4 }), 3.5); yield* sec(3); kit().bell.star = true; dressBell(); bellSparkle(); yield* sec(3.6);
  for (const [i, id] of ['shelby', 'puff', 'tumble', 'bobbin', 'ember'].entries()) { const c = cr(id), p = P(-2.6 + i * 1.4, 10.4 + (i % 2) * 1.3); c.was0 = c.h; c.h = { ...c.h, x: p.x, z: p.z, r: 0.8 }; putCreature(id, p.x, p.z); }
  yield* cutTo(() => { putDiver(...at(0.6, 9.4), home.g.rotation.y); pose('sit', home.g.rotation.y); shot(orbit(() => P(0.4, 9).setY(groundH(5, 11) + 1), { dist: 6.4, el: 0.08, drift: 0.03, fov: 40, az: home.g.rotation.y + 0.2 })); });
  yield* sec(4); for (const id of ['puff', 'tumble', 'shelby']) { cr(id).happy = 1.6; burstHearts(cr(id), 5); yield* sec(1.4); }
  shot(orbit(() => P(0, 7).setY(groundH(5, 11) + 2), { dist: 7, el: 0.1, rise: 0.012, pull: 0.7, drift: 0.03, fov: 46, az: home.g.rotation.y + 0.35 }), 5); yield* sec(11);
}

const PROGRAMMES = {
  roam: { title: 'First light to last', chapters: [
    { title: 'First light', words: 'First light', seconds: 0, play: firstLight }, { title: 'Turtle shelf', seconds: 0, play: turtleShelf }, { title: 'Under the arch', seconds: 0, play: underArch }, { title: 'The blue deep', seconds: 0, play: blueDeep },
    { title: 'The pebble garden', seconds: 0, play: pebbleGarden }, { title: 'Golden hour', seconds: 0, play: goldenHour }, { title: 'Through the old gate', words: 'Through the old gate', seconds: 0, play: oldGate }, { title: 'Tidewick wakes', seconds: 0, play: tidewickWakes },
    { title: 'Making it home', seconds: 0, play: homeLights }, { title: 'Lantern hollow', seconds: 0, play: lanternHollow }, { title: 'Under the great jellies', words: 'Under the great jellies', seconds: 0, play: greatJellies } ] },
  dark: { title: 'After dark', chapters: [{ title: 'Lamps on', seconds: 0, play: lampsOn }, { title: 'Slow water', seconds: 0, play: slowWater }, { title: 'The lamplit village', seconds: 0, play: lampVillage }, { title: 'Until morning', seconds: 0, play: tillMorning }] },
  bloom: { title: 'Bringing it back', chapters: [{ title: 'Pale water', words: 'A pale little reef', seconds: 0, play: paleWater }, { title: 'Colour runs', seconds: 0, play: colourRuns }, { title: 'All of it', seconds: 0, play: allOfIt }] },
  postcards: { title: 'Postcards', chapters: [{ title: 'Morning post', seconds: 0, play: morningPost }, { title: 'Afternoon post', seconds: 0, play: afternoonPost }, { title: 'Night post', seconds: 0, play: nightPost }] },
};
