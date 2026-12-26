// ---------------------------------------------------------------- watch me play: what is on
// Each chapter sets up its own reef, then plays. How long each one runs is measured by test/watch.mjs --write and kept in watch.json at the root.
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
  shot(fly([[-13, 11, 12], [-9, 6.4, 7], [-5, 2.2, 1.5]], [[4, 15, -30], [0, 9, -22], [-1, 2.4, -9]], 11, { fov: 50, soft: 0.1 })); yield; also(hours(8.8, 125));
  yield* sec(3.4); diver.root.visible = true; D.mode = 'intro'; D.introT = 0; for (let i = 0; i < 14; i++) bubbles.emit(D.pos.x + Math.random() - 0.5, D.pos.y + 9 + Math.random(), D.pos.z + Math.random() - 0.5, 0, 0.8, 0, WHITE, 0.2, 4, 1);
  yield* until(() => D.mode === 'walk'); yield* sec(1.2);
  shot(past(() => new V3(4, 10, -34), { dist: 4.4, az: 0.35, el: -0.02, mix: 0.45, fov: 48, tx: -0.1 }), 3.4); yield* lookAt({ pos: new V3(-14, 0, -20) }, 1.6); yield* sec(1.2); yield* lookAt({ pos: new V3(10, 0, -26) }, 1.8); yield* sec(3.4);
  shot(face(D, { az: 0.4, soft: 0.7 }), 3); yield* sec(5);
  shot(follow({ dist: 4.6, az: 0.7, el: 0.06, tx: -0.14, sun: 0.2, fov: 42 })); yield* during(path([[-2.2, -3.4], [-4.2, -1.8], [-4.6, 0.2]], { k: 0.6 }), [[4.5, () => shot(ahead({ d: 5, h: 0.4, tx: 0.1 }))]]);
  shot(pair(D, cr('noodle'), { dist: 4.2, fov: 36 })); yield* lookAt(cr('noodle'), 1.2); hop(); yield* sec(1.6); hop(); yield* sec(1.4); hello(cr('noodle')); yield* sec(2.2);
  shot(face(cr('noodle'), { az: -0.5 })); yield* sec(4.5); shot(orbit(() => pt(-4.5, 0.6, 3), { dist: 4.6, el: 0.03, drift: 0.07, fov: 38, az: 0.6, soft: 0.5 })); yield* sec(1.5); hop(); yield* sec(4);
  shot(tripod(-1, 9.6, 0.45, { fov: 38, tx: 0.1 })); yield* path([[-3.6, 5.4], [-1.2, 6.8], [0.6, 7.6]], { k: 0.75 });
  shot(follow({ dist: 5.2, az: 0.9, el: 0.04, up: 0.2, tx: 0.14, fov: 42 })); yield* path([[0, 10.8], [1.4, 14]], { k: 0.8 });
  shot(pair(D, cr('shelby'), { dist: 3.4, fov: 34 })); yield* greet(cr('shelby')); yield* sec(1.8); shot(face(cr('shelby'), { az: 0.5, el: 0.1 })); yield* sec(4.6);
  shot(follow({ dist: 6, az: -0.6, el: 0.08, up: 0.4, tx: -0.12, fov: 44, sun: 0.3 })); yield* during(path([[6.5, 16.4], [10.4, 13.4], [11.5, 8.4]], { k: 0.95, hop: 0.12 }), [[6, () => shot(ahead({ d: 6.5, h: 0.5 }))], [12, () => shot(follow({ dist: 4.4, az: 0.7, el: 0.0, up: 0.35, tx: 0.13, fov: 46 }))]]);
  shot(tripod(15.4, 6.2, 0.6, { fov: 40, vx: -0.05, tx: -0.1 })); yield* path([[11.6, 6.4], [11.2, 4.8]], { k: 0.45 });
  shot(pair(D, cr('puff'), { dist: 3.6, fov: 34 })); yield* greet(cr('puff'), { k: 0.4, wait: 0.8 }); yield* sec(1.4); shot(face(cr('puff'), { az: 0.35, el: 0.0 })); yield* sec(5);
  shot(past(() => new V3(20, 7, -30), { dist: 5, el: -0.02, mix: 0.4, fov: 46, tx: 0.13, pull: 0.1 })); yield* lookAt({ pos: new V3(17, 0, -16) }, 1.5); yield* sec(7.5);
}
function* onePatch() {
  demoReef({ patches: ['sunny', 'shelf'], hour: 9.2, fresh: true, friends: ['shelby', 'wisp', 'puff', 'moss', 'noodle', 'tumble'], unmet: ['frill'] }); settleIn(); putDiver(-7.5, 2, -1.6); for (const id of ['noodle', 'tumble']) S.came[id] = S.friends[id] = creatures[id].present = true;
  shot(fly([[-9, 5.5, 9], [-10.5, 3.4, 8], [-12, 1.8, 7.2]], [[-20, 3, -6], [-19, 2, -2], [-16, 1, 2]], 9, { fov: 48, soft: 0.1 })); yield; also(hours(10.6, 70)); yield* sec(4); yield* path([[-10.5, 2.4]], { k: 0.7 });
  yield* bring('garden', 1); shot(follow({ dist: 5.6, az: 0.6, el: 0.02, up: 0.4, tx: -0.13, fov: 46 })); yield* during(path([[-13.6, 6.2], [-15.6, 8.4], [-18, 8.6]], { k: 0.7 }), [[5.5, () => shot(ahead({ d: 5.5, h: 0.4, up: 0.3 }))]]);
  shot(past(() => pt(-17, 0.8, 3), { dist: 4.2, el: 0.02, mix: 0.45, fov: 46, tx: 0.12, pull: 0.12 })); yield* lookAt({ pos: new V3(-17, 0, 3) }, 1.2); pose('cheer', Math.atan2(1, -5)); yield* sec(3); pose(null); yield* sec(5);
}
function* quietSide() { // round the back of the reef, picking up what the tide left
  demoReef({ patches: ['sunny', 'shelf', 'garden', 'arch'], hour: 13.4, look: { suit: 'lilac', helmet: 'glass' } }); settleIn(); putDiver(11.6, 20.4, -1.2);
  shot(follow({ dist: 5.4, az: 0.6, el: 0.0, up: 0.5, tx: -0.13, fov: 48 })); yield; also(hours(15, 80)); yield* during(path([[8.6, 22.6], [4.6, 24.4]], { k: 0.65 }), []);
  shot(past(() => new V3(16, 9, 44), { dist: 4.4, el: -0.04, mix: 0.5, fov: 54, soft: 0.06, tx: 0.1 })); yield* lookAt({ pos: new V3(14, 0, 44) }, 1.6); yield* sec(6);
  shot(follow({ dist: 4.2, az: -0.7, el: 0.0, up: 0.45, tx: 0.13, fov: 48 })); yield* during(path([[0.4, 25.4], [-2.4, 23.6], [-5.4, 23.2]], { k: 0.55 }), [[6, () => shot(ahead({ d: 5.5, h: 0.4, up: 0.35 }))]]);
  for (let n = 0; n < 3; n++) { const o = tideObjs.filter(q => !q.skip && Math.hypot(q.g.position.x, q.g.position.z) < 27 && !colliders.some(k => Math.hypot(k.x - q.g.position.x, k.z - q.g.position.z) < k.r + 1.4) && Math.hypot(q.g.position.x + 12, q.g.position.z - 18) < 22).sort((a, b) => near3(a.g.position.x, a.g.position.z) - near3(b.g.position.x, b.g.position.z))[0]; if (!o) break; o.skip = true; const p = o.g.position.clone(); shot(n % 2 ? tripod(p.x + 2.6, p.z + 2.2, 0.35, { fov: 36, soft: 0.8 }) : follow({ dist: 4.6, az: 0.8, el: 0.05, tx: -0.12, fov: 42 })); yield* walk(p, { r: 0.7, k: 0.8, most: 9 }); D.wave = 0.9; yield* sec(2.2); }
  shot(follow({ dist: 5, az: 0.55, el: -0.02, up: 0.6, tx: -0.13, fov: 50, sun: 0.4 })); yield* path([[-16, 19.4], [-19.4, 16.6]], { k: 0.8 });
  shot(past(() => new V3(-4, 9, -22), { dist: 4.6, el: -0.04, mix: 0.5, fov: 54, soft: 0.06, tx: -0.1 })); yield* lookAt({ pos: new V3(-4, 0, -20) }, 1.6); yield* sec(7);
}
function* turtleShelf() {
  demoReef({ patches: ['sunny', 'shelf', 'garden'], hour: 8.8, look: { suit: 'kelp' } }); settleIn(); putDiver(9.5, -0.5, 2.6); putCreature('moss', 17, -9);
  shot(follow({ dist: 7, az: 0.35, el: 0.12, up: 0.5, fov: 46, tx: -0.14, sun: 0.45 })); yield; also(hours(10.8, 110)); yield* path([[11.5, -3.6], [12.4, -6]], { k: 0.75 });
  shot(tripod(18.6, -5.4, 0.45, { fov: 44, tx: 0.12, up: 0.7 })); yield* path([[13.4, -7.6], [14.4, -9]], { k: 0.6 });
  shot(past(cr('moss'), { dist: 3.4, az: 0.5, el: -0.04, mix: 0.5, fov: 44 })); yield* lookAt(cr('moss'), 2.2); yield* sec(4);
  shot(pair(D, cr('moss'), { dist: 4.4, fov: 40 })); yield* greet(cr('moss')); yield* sec(2); shot(face(cr('moss'), { az: 0.55, near: 4.2, stick: 5 })); yield* sec(6);
  // a stroll with a turtle overhead
  shot(follow({ dist: 5.4, az: 0.6, el: -0.02, up: 0.6, tx: -0.12, fov: 48, sun: 0.4 }));
  yield* during(path([[17.2, -11.8], [19.4, -14.6], [19.2, -18]], { k: 0.7 }), [[6.5, () => shot(ahead({ d: 6, h: 0.35, up: 0.5, fov: 44 }))]]);
  // the kelp grove, where the light comes down in leaves
  shot(follow({ dist: 4.2, az: -0.8, el: 0.0, up: 0.45, tx: 0.13, fov: 48, sun: 0.3 })); yield* during(path([[20.4, -20.8], [22.6, -22.2], [23.4, -19.4]], { k: 0.5 }), [[5.5, () => shot(orbit(() => headOf(D).setY(D.pos.y + 1.6), { dist: 3.8, el: -0.08, drift: 0.09, fov: 52 }), 3)]]);
  yield* lookAt({ pos: new V3(16, 0, -30) }, 1.5); yield* sec(4); shot(face(D, { az: -0.4, soft: 0.8 })); yield* sec(4.5);
  shot(past(() => new V3(16, 9, -14), { dist: 3.8, el: -0.02, mix: 0.5, fov: 48 })); yield* lookAt({ pos: new V3(17, 0, -14) }, 1.5); yield* sec(5.5); // the golden shoal
  shot(follow({ dist: 6.4, az: 0.7, el: 0.03, up: 0.5, tx: -0.13, fov: 46 })); yield* during(path([[21, -15], [17.6, -14.2], [13, -14.4], [8.6, -14.8]], { k: 0.9, hop: 0.12 }), [[5.5, () => shot(ahead({ d: 7, h: 0.5, up: 0.3 }))], [11, () => shot(follow({ dist: 4.6, az: -0.7, el: 0.02, up: 0.3, tx: 0.13, fov: 44, sun: 0.3 }))]]);
  shot(past(() => new V3(5, 9, -34), { dist: 5, el: -0.02, mix: 0.45, fov: 50, tx: 0.12, pull: 0.12, soft: 0.1 })); yield* lookAt({ pos: new V3(5, 0, -30) }, 1.4); yield* sec(7);
}
function* underArch() {
  demoReef({ patches: ['sunny', 'shelf', 'garden', 'arch'], hour: 11.4, unmet: ['inky'], look: { helmet: 'coral' } }); settleIn(); putDiver(2.2, -8.5, PI); putCreature('inky', 4.2, -17.4); cr('inky').camo = 1;
  shot(fly([[-2.5, 0.9, -4.5], [-1.5, 1.0, -8], [-0.6, 1.2, -11]], [[3, 4, -21], [3, 4, -21], [3, 2.6, -20]], 9, { fov: 50, with: D, withK: 0.25 })); yield; also(hours(13.2, 105)); yield* path([[2.6, -11.5], [2.4, -13.6]], { k: 0.6 });
  shot(pair(D, cr('inky'), { dist: 3.8, fov: 36 })); yield* lookAt(cr('inky'), 1.4); yield* walk(cr('inky'), { r: 2.8, k: 0.4 }); yield* sec(2.6); // someone sand-coloured is pretending not to be here
  shot(face(cr('inky'), { az: -0.5, soft: 0.7 })); yield* sec(3.4); shot(pair(D, cr('inky'), { dist: 3.6, fov: 34 })); yield* greet(cr('inky'), { k: 0.35, r: 2.1 }); yield* sec(1.8); shot(face(cr('inky'), { az: 0.5 })); yield* sec(5.5);
  shot(tripod(3.4, -13.4, 0.4, { fov: 44, up: 0.3 })); yield* path([[3.0, -18.4], [3.0, -21.6]], { k: 0.5 }); // through the little arch
  shot(tripod(3.6, -28, 0.35, { fov: 42, tx: 0.08, vx: -0.06 })); yield* path([[3, -23.6]], { k: 0.4 }); yield* lookAt({ pos: new V3(-6, 0, -32) }, 1.6); yield* sec(2.4);
  shot(past(() => new V3(2, 13, -40), { dist: 4.6, el: -0.06, mix: 0.5, fov: 54, tx: -0.1, soft: 0.08 })); yield* sec(6.5);
  shot(follow({ dist: 4.8, az: 0.5, el: 0.02, up: 0.35, tx: -0.14, fov: 46 })); yield* during(path([[0.5, -25], [-3.6, -23.8], [-7.6, -20.6]], { k: 0.75, hop: 0.1 }), [[6, () => shot(ahead({ d: 6, h: 0.4, up: 0.4 }))]]);
  shot(past(() => new V3(-11, 9, -21), { dist: 4.4, el: -0.03, az: 0.2, mix: 0.55, fov: 52, soft: 0.1 })); yield* lookAt({ pos: new V3(-11, 0, -24) }, 1.4); yield* sec(7.5); // the big silver shoal
  shot(orbit(() => headOf(D).setY(D.pos.y + 1.5), { dist: 4.6, el: -0.04, drift: 0.1, fov: 50 }), 4); yield* sec(7);
}
function* blueDeep() {
  demoReef({ patches: ['sunny', 'shelf', 'garden', 'arch', 'deep'], hour: 12.6, look: { helmet: 'lagoon', suit: 'lagoon' } }); whaleAt(-3.0); settleIn(); putDiver(-5.5, -15, -1.9);
  shot(follow({ dist: 6.4, az: 0.5, el: 0.04, up: 0.6, tx: -0.13, fov: 46, sun: 0.2 })); yield; also(hours(14.6, 120)); yield* path([[-8, -13.6], [-10.4, -11.6]], { k: 0.6 });
  shot(past(() => new V3(cr('sola').pos.x, cr('sola').pos.y, cr('sola').pos.z), { dist: 3.8, el: -0.1, mix: 0.5, fov: 54 })); D.still = 2; yield* sec(5); // stand quite still, and a shadow comes down
  shot(pair(D, cr('sola'), { dist: 4.8, fov: 46, up: 0.3 })); yield* lookAt(cr('sola'), 4.5); hello(cr('sola')); yield* lookAt(cr('sola'), 3.4); shot(face(cr('sola'), { az: 0.5, el: -0.14, fov: 38, drift: 0.05, stick: 6 })); yield* lookAt(cr('sola'), 5);
  putCreature('sola', -17, -20, 7); also((function* () { for (let t = 0; t < 13; t += yield) cr('sola').low = 0; })()); // she glides off, and something much bigger comes by
  shot(past(whale, { dist: 4, el: -0.05, mix: 0.6, az: 0.25, fov: 54, soft: 0.05 })); yield* lookAt({ get pos() { return whale(); } }, 10);
  shot(follow({ dist: 5, az: -0.6, el: 0.0, up: 0.5, tx: 0.13, fov: 48 })); yield* during(path([[-13.6, -8], [-17, -8.6], [-20, -10.4]], { k: 0.65 }), [[6.5, () => shot(ahead({ d: 6, h: 0.4, up: 0.4 }))]]);
  shot(pair(D, cr('marigold'), { dist: 4.6, fov: 40 })); yield* greet(cr('marigold')); yield* sec(2.6); shot(face(cr('marigold'), { az: 0.6, near: 3.6 })); yield* sec(6);
  shot(pair(D, cr('marigold'), { dist: 5, fov: 40, az: -0.3 })); pose('sit'); yield* sec(6.5); pose(null); yield* sec(0.8); // a sit down beside a very large friend
  shot(follow({ dist: 5.4, az: 0.7, el: 0.0, up: 0.6, tx: -0.13, fov: 50, sun: 0.3 })); yield* during(path([[-20.4, -8.4], [-16.6, -6]], { k: 0.6 }), []); shot(orbit(() => headOf(D).setY(D.pos.y + 1.7), { dist: 4, el: -0.1, drift: 0.09, fov: 54 }), 3); yield* sec(8);
}
function* pebbleGarden() {
  demoReef({ patches: ALL6.slice(0, 5), hour: 14.6, look: { suit: 'rose', top: 'flower' } }); settleIn(); putDiver(-22.8, -4.5, 0.6); putCreature('tumble', -19, 9); putCreature('frill', -16, 3.8);
  shot(follow({ dist: 4.6, az: 0.75, el: -0.02, up: 0.5, tx: -0.13, fov: 48 })); yield; also(hours(16.6, 105)); yield* during(path([[-23.6, -1.6], [-22, 1.6]], { k: 0.55 }), [[4.5, () => shot(ahead({ d: 5, h: 0.4, up: 0.3 }))]]);
  shot(tripod(-16.6, 8.4, 0.55, { fov: 42, vx: 0.12 })); yield* path([[-20.2, 3.4], [-18.4, 5]], { k: 0.5 });
  shot(pair(D, cr('frill'), { dist: 3.2, fov: 32 })); yield* greet(cr('frill'), { k: 0.4 }); yield* sec(1.6); shot(face(cr('frill'), { az: 0.6, el: 0.08, drift: 0.05, near: 4.8 })); yield* sec(6); shot(face(cr('frill'), { az: -0.9, el: 0.03, drift: -0.04, near: 3.8, soft: 0.9 })); yield* sec(4.5);
  shot(follow({ dist: 4.8, az: 0.8, el: 0.02, tx: -0.14, fov: 40 })); yield* path([[-17.2, 6.6], [-17.4, 7.8]], { k: 0.6 });
  shot(pair(D, cr('tumble'), { dist: 4.6, fov: 36 })); yield* greet(cr('tumble')); yield* sec(4.5); shot(face(cr('tumble'), { az: 0.3, stick: 5 })); yield* sec(5);
  shot(pair(D, cr('tumble'), { dist: 6, fov: 36, el: 0.02 })); yield* walk(new V3(-14.4, 0, 11.6), { r: 0.8, k: 0.8 }); pose('cheer'); yield* sec(2.6); pose(null); yield* sec(2.4); // cartwheels deserve applause
  shot(follow({ dist: 5.6, az: 0.6, el: 0.04, up: 0.3, tx: -0.14, fov: 42, sun: 0.3 })); yield* during(path([[-11, 10], [-7.6, 8.4], [-3.4, 6.6]], { k: 0.9, hop: 0.2 }), [[6, () => shot(tripod(-1.5, 3.6, 0.45, { fov: 40, tx: 0.1 }))]]);
  shot(past(() => new V3(-12, 9, -34), { dist: 4.6, el: -0.02, mix: 0.45, fov: 50, tx: 0.12, pull: 0.1, soft: 0.1 })); yield* lookAt({ pos: new V3(-10, 0, -26) }, 1.5); yield* sec(7);
}
function* goldenHour() {
  demoReef({ patches: ALL6, hour: 16.9, look: { helmet: 'brass', suit: 'cream', top: 'bow' }, decor: YARD }); whaleAt(-1.6); settleIn(); putDiver(12.4, 16.6, 1); putCreature('wisp', 15.4, 14.6, 1.6); putCreature('nell', 21, 10.6); putCreature('bobbin', 23, 2);
  shot(follow({ dist: 4.6, az: 0.6, el: -0.02, up: 0.45, tx: -0.13, fov: 46, sun: 0.4 })); yield; also(hours(18.7, 110)); yield* walk(new V3(14.2, 0, 15.8), { r: 0.6, k: 0.5 }); shot(pair(D, cr('wisp'), { dist: 3.4, fov: 34 })); yield* greet(cr('wisp'), { r: 1.7, most: 5 }); yield* sec(1.6); shot(face(cr('wisp'), { az: 0.6 })); yield* sec(5);
  shot(follow({ dist: 5.4, az: 0.5, el: 0.02, up: 0.35, tx: -0.13, fov: 44, sun: 0.4 })); yield* path([[17.6, 12], [19.4, 10.4]], { k: 0.6 });
  shot(pair(D, cr('nell'), { dist: 3.8, fov: 36 })); yield* lookAt(cr('nell'), 1); yield* greet(cr('nell')); yield* sec(4.5); shot(face(cr('nell'), { az: 0.5, stick: 5 })); yield* sec(5);
  shot(follow({ dist: 7, az: -0.4, el: 0.05, up: 0.4, tx: 0.13, fov: 42, sun: 0.4 })); yield* during(path([[22.4, 7], [23.6, 3.4], [22.8, -0.6]], { k: 0.8 }), [[6.5, () => shot(ahead({ d: 6.5, h: 0.45 }))]]);
  shot(follow({ dist: 4.8, az: 0.25, el: 0.06, fov: 40, tx: -0.1 })); yield* path([[20, -2.4], [21.6, -5]], { k: 0.5 }); yield* sec(1.8); // somebody is creeping up behind
  shot(pair(D, cr('bobbin'), { dist: 4.2, fov: 38 })); yield* lookAt(cr('bobbin'), 0.7); yield* sec(2.6); hello(cr('bobbin')); yield* sec(2.8); shot(face(cr('bobbin'), { az: 0.5, stick: 5 })); yield* sec(5);
  shot(past(() => new V3(18, 7, -34), { dist: 5, el: -0.03, mix: 0.45, fov: 52, tx: 0.12, pull: 0.1, soft: 0.06 })); yield* lookAt({ pos: new V3(16, 0, -26) }, 1.6); yield* sec(6);
  shot(orbit(() => headOf(D).setY(D.pos.y + 1.4), { dist: 5, el: -0.02, drift: 0.09, fov: 48 }), 4.5); yield* sec(8);
}
const TOWNIE = { suit: 'cream', helmet: 'brass', top: 'bow' };
function* oldGate() {
  demoReef({ patches: ALL6, hour: 18.2, look: TOWNIE }); settleIn(); putDiver(21.5, 4.4, 1.5);
  shot(past(() => new V3(29.6, 3, 5.2), { dist: 5.2, el: 0.0, mix: 0.45, fov: 46, az: 0.35 })); yield; also(hours(18.7, 26)); yield* path([[24.6, 4.8], [26.4, 4.9]], { k: 0.55 }); yield* sec(1);
  shot(orbit(() => pt(28.4, 2.2, 5.1), { dist: 7.4, el: 0.0, drift: 0.05, fov: 46, az: -1.1, soft: 0.3 })); yield* path([[28.2, 5]], { k: 0.4 }); yield* sec(3);
  yield* fadeOut(1.6); demoReef({ patches: ALL6, town: true, met: false, lamps: [], hour: 17.9, look: TOWNIE }); putDiver(0.2, 24.6, PI); D.mode = 'intro'; D.introT = 0;
  shot(fly([[-7, 13, 31], [-4, 7.5, 30], [-2.6, 2.6, 28.6]], [[2, 7, 0], [1, 5, 6], [0.4, 2.4, 14]], 9, { fov: 50, free: true, soft: 0.05 })); solidMap(); yield* sec(0.3); fadeIn(1.4); also(hours(19, 130));
  yield* sec(7.6); shot(follow({ dist: 4.8, az: 0.45, el: 0.02, tx: -0.12, fov: 46, up: 0.5 }), 3); yield* path([[0.4, 21.6]], { k: 0.6 });
  shot(pair(D, wick, { dist: 3.4, fov: 36 })); yield* walk(() => wick.pos, { r: 1.7, k: 0.5 }); yield* lookAt(wick, 0.7); chatWick(); yield* sec(3); shot(face(wick, { az: 0.5, near: 4.6 })); yield* sec(5);
  yield* lightUp('street', 0); yield* lightUp('square', 1);
  shot(follow({ dist: 5.4, az: -0.5, el: 0.03, tx: 0.12, fov: 46, up: 0.6 })); yield* path([[1.4, 6.4], [3.6, 2.4]], { k: 0.6 }); shot(orbit(() => pt(0, 2.2, 0), { dist: 9, el: 0.03, drift: 0.06, fov: 48, az: 1.1, soft: 0.15 })); yield* lookAt({ pos: new V3(TOWN_X, 0, 0) }, 2); yield* sec(7);
  yield* cutTo(() => { putDiver(-11, 0.8, -1.5); shot(follow({ dist: 5, az: 0.5, el: 0.03, up: 0.5, tx: -0.12, fov: 46 })); }); yield* lightUp('market', 0);
}
// walks to a dark lamp and lights it, then watches the colour run up the street
function* lightUp(id, i) {
  const l = LAMPS.find(q => q.id === id), L = () => new V3(TOWN_X + l.x, l.head.y, l.z);
  shot(i % 2 ? follow({ dist: 5, az: 0.55, el: 0.02, up: 0.5, tx: -0.12, fov: 46 }) : ahead({ d: 7, h: 0.5, up: 0.5, fov: 46 })); yield* walk(new V3(TOWN_X + l.x, 0, l.z), { r: 1.6, k: 0.7, most: 24 });
  shot(pair(D, { pos: new V3(TOWN_X + l.x, l.head.y - 0.4, l.z) }, { dist: 5, fov: 42, mix: 0.55 })); yield* lookAt({ pos: L() }, 0.6); if (!townS().lamps[id]) lightLamp(l); yield* until(() => townS().lamps[id], 4); yield* sec(2);
  shot(orbit(() => L().setY(groundH(TOWN_X + l.x, l.z) + 2.6), { dist: 6.4, el: 0.05, rise: 0.008, pull: 0.5, drift: 0.05, fov: 50, soft: 0.1 }), 3.5); yield* sec(6);
}
function* tidewickWakes() {
  demoReef({ patches: ALL6, town: true, lamps: ['street', 'square', 'market'], hour: 18.8, look: TOWNIE }); settleIn(); putDiver(6, 1, 1.4);
  shot(follow({ dist: 5.6, az: 0.5, el: 0.05, up: 0.6, tx: -0.12, fov: 48 })); yield; also(hours(21.4, 100)); yield* path([[10.5, 1.6]], { k: 0.6 }); yield* lightUp('jetty', 1);
  shot(past(() => town.boats[0].m.getWorldPosition(new V3()), { dist: 3.6, el: -0.06, mix: 0.55, fov: 52 })); yield* lookAt({ get pos() { return town.boats[0].m.getWorldPosition(new V3()); } }, 1.6); yield* sec(5.5);
  yield* cutTo(() => { putDiver(-6, -6.2, -2.4); shot(follow({ dist: 5, az: -0.5, el: 0.03, up: 0.4, tx: 0.12, fov: 46 })); }); yield* lightUp('row', 1);
  yield* cutTo(() => { putDiver(0.4, -8.5, PI); shot(follow({ dist: 5, az: 0.4, el: 0.0, up: 0.8, tx: -0.12, fov: 48 })); }); yield* path([[0.6, -12]], { k: 0.55 }); yield* lightUp('hill', 1);
  // every lamp is lit: the bell rings itself, then the diver goes to give it one more
  shot(fly([[9, 11, 24], [6, 12, 15], [3, 11, 7]], [[0, 3, 0], [0, 4, -8], [0, 5, -20]], 11, { fov: 50, free: true, soft: 0.05 })); yield* during(path([[0.4, -17], [0.2, -18]], { k: 0.4 }), []); yield* sec(6);
  shot(orbit(() => town.bell.getWorldPosition(new V3()), { dist: 6.6, el: -0.08, drift: 0.07, fov: 48, az: 0.4, solo: true, free: true })); yield* sec(1); ringBell(1); D.wave = 1.6; yield* sec(7);
  shot(past(() => new V3(TOWN_X, 2.4, 12), { dist: 3.6, el: 0.1, mix: 0.4, fov: 52, tx: 0.12, soft: 0.1 })); yield* lookAt({ pos: new V3(TOWN_X, 0, 10) }, 1.6); yield* sec(9);
}
function* lanternHollow() {
  demoReef({ patches: ALL6, hour: 20.4, look: { suit: 'navy', helmet: 'brass', top: 'star' }, decor: YARD, bell: BELLE }); settleIn(); putDiver(0.5, 19.8, -1.6); putCreature('ember', 1.5, 18.5); putCreature('lumen', -7, 15);
  shot(follow({ dist: 4.4, az: -0.6, el: 0.02, tx: 0.12, fov: 42 })); yield; also(hours(22.2, 100)); yield* sec(1.6); yield* lookAt(cr('ember'), 1.4); hello(cr('ember')); yield* sec(2); shot(face(cr('ember'), { az: 0.5, stick: 6 })); yield* sec(5);
  shot(follow({ dist: 5, az: -0.55, el: 0.0, up: 0.5, tx: 0.12, fov: 48 })); yield* during(path([[-2, 20.6], [-5.4, 19.6]], { k: 0.5 }), [[4.5, () => shot(ahead({ d: 5, h: 0.35, up: 0.4 }))]]);
  shot(tripod(-10.8, 20.2, 0.5, { fov: 44, up: 0.5 })); yield* walk(new V3(-7, 0, 18), { r: 0.9, k: 0.45 });
  shot(past(cr('lumen'), { dist: 3, el: -0.05, mix: 0.5, fov: 44 })); yield* lookAt(cr('lumen'), 3); hello(cr('lumen')); yield* sec(2.5); shot(face(cr('lumen'), { az: 0.5, el: -0.08, fov: 36, drift: 0.06, near: 3.6 })); yield* sec(7);
  shot(orbit(() => headOf(D).setY(D.pos.y + 1.9), { dist: 4, el: -0.14, drift: 0.1, fov: 54 })); yield* sec(9); // the little jellies go round overhead
  shot(orbit(() => pt(-7.5, 1.4, 14.6), { dist: 7.4, el: 0.02, drift: 0.06, fov: 46 })); yield* path([[-9.6, 15.4], [-9.4, 12.4]], { k: 0.4 }); yield* sec(1.5);
  shot(follow({ dist: 4.6, az: -0.5, el: -0.02, up: 0.7, tx: 0.12, fov: 52 })); yield* during(path([[-10.5, 9.6], [-9.4, 5.8], [-6, 3.4]], { k: 0.55 }), [[8, () => shot(ahead({ d: 5.5, h: 0.35, up: 0.5, fov: 46 }))]]);
  shot(past(() => new V3(1, 15, -6), { dist: 3.8, el: -0.1, mix: 0.5, fov: 56, tx: 0.1 })); yield* sec(7.5);
}
const jellyAt = i => () => new V3(JELLIES[i].x + Math.sin(G.t * 0.05 + JELLIES[i].x + JELLIES[i].z) * 4, JELLIES[i].y - 2.5, JELLIES[i].z + Math.cos(G.t * 0.04 + JELLIES[i].x + JELLIES[i].z) * 4);
function* greatJellies() {
  demoReef({ patches: ALL6, hour: 22.2, slow: 0.65, look: { suit: 'navy', helmet: 'brass', top: 'star' } }); settleIn(); putDiver(-6, -4, PI + 0.3); putCreature('ember', -5, -3); const J = jellyAt;
  shot(past(J(0), { dist: 4.6, el: -0.06, mix: 0.6, fov: 56, az: 0.25 })); yield; also(hours(23.6, 110)); yield* path([[-6.6, -8], [-7.4, -11]], { k: 0.55 });
  shot(follow({ dist: 4.4, az: -0.7, el: 0.02, tx: 0.13, fov: 42 })); yield* during(path([[-5.6, -14.6], [-3, -18]], { k: 0.6 }), [[6, () => shot(ahead({ d: 5, h: 0.35, up: 0.4 }))]]);
  shot(past(J(1), { dist: 4, el: -0.08, mix: 0.6, fov: 58, az: -0.25 })); yield* walk(new V3(-0.8, 0, -18.6), { r: 0.8, k: 0.5 }); yield* lookAt({ pos: J(1)() }, 2); yield* sec(4.5);
  shot(orbit(() => headOf(D).setY(D.pos.y + 1.8), { dist: 4.6, el: -0.12, drift: 0.08, fov: 58 }), 4); yield* sec(9);
  yield* cutTo(() => { putDiver(17, -2, 0.9); putCreature('ember', 18, -2); shot(follow({ dist: 4.4, az: -0.5, el: -0.02, up: 0.6, tx: 0.13, fov: 52 })); }); yield* during(path([[19, 1.5], [18.6, 6]], { k: 0.6 }), [[5, () => shot(pair(D, cr('ember'), { dist: 3.2, fov: 34 }))]]);
  shot(past(J(4), { dist: 4.2, el: -0.08, mix: 0.6, fov: 58, az: -0.3 })); yield* walk(new V3(17.4, 0, 9.4), { r: 0.8, k: 0.5 }); yield* sec(6);
  yield* cutTo(() => { putDiver(-17, -6.4, -2.2); putCreature('ember', -16, -6); shot(past(J(3), { dist: 4, el: -0.1, mix: 0.6, fov: 58, az: 0.3 })); }); yield* path([[-19.4, -7.6]], { k: 0.5 }); yield* sec(5);
  shot(fly([[-15, 2, -3], [-14, 6, 0], [-11, 12, 4]], [[-20, 3, -8], [-24, 10, -10], [-20, 14, -20]], 13, { fov: 54, soft: 0.05, free: true })); yield* sec(12);
}
function* homeLights() {
  demoReef({ patches: ALL6, hour: 18.3, look: { suit: 'canvas', helmet: 'brass' }, decor: YARD.filter(d => !['arch', 'fountain', 'bench', 'lantern', 'flowers'].includes(d[0])), bell: { trim: true, wreath: true } }); settleIn();
  const at = (x, z) => atHome(x, z), P = (x, z) => { const [u, v] = at(x, z); return new V3(u, 0, v); }, yH = home.g.rotation.y, gy = groundH(...at(0, 8)); putDiver(...at(2.6, 13), yH + PI); const make = (k, x, z, a = 0) => { const [u, v] = at(x, z), d = [k, u, v, yH + a]; kit().deco.push(d); D.yaw = Math.atan2(u - D.pos.x, v - D.pos.z); settle(d); VOX.maps.reef = null; };
  shot(follow({ dist: 6.4, az: 0.4, el: 0.04, up: 0.4, tx: -0.12, fov: 44 })); yield; also(hours(21.8, 90));
  yield* walk(P(1.2, 10), { r: 0.6, k: 0.6 }); shot(orbit(() => P(0.4, 7.8).setY(gy + 1.1), { dist: 6.4, el: 0.04, drift: 0.05, fov: 46, az: yH + 0.5, soft: 0.2 }), 3); make('arch', 0.75, 8.2); yield* sec(2.6);
  for (const [k, x, z, a, wx, wz] of [['lantern', 1.5, 6.6, 0, 2.6, 8], ['bench', 3.6, 6.2, -0.5, 4, 8.2], ['flowers', 2.5, 7.4, 0, 3.4, 9], ['lantern', -1.9, 6.4, 0, -1.8, 8], ['flowers', -1.1, 6.4, 0, -1, 7.8], ['fountain', -3.4, 11, 0, -1.6, 10]]) {
    if (k === 'lantern' && x < 0) shot(orbit(() => P(-1.2, 8.6).setY(gy + 1), { dist: 5.4, el: 0.03, drift: -0.05, fov: 44, az: yH - 0.7, soft: 0.3 })); yield* walk(P(wx, wz), { r: 0.6, k: 0.75, most: 7 }); make(k, x, z, a); yield* sec(1.9); }
  kit().bell.lights = true; dressBell(); bellSparkle(); shot(orbit(() => P(0, 4).setY(gy + 2.2), { dist: 8.6, el: 0.0, drift: 0.05, fov: 48, az: yH - 0.4, soft: 0.1 }), 3.5); yield* sec(3.4); kit().bell.star = true; dressBell(); bellSparkle(); D.wave = 1.6; yield* sec(4);
  const own = []; for (const [i, id] of ['shelby', 'puff', 'tumble', 'bobbin', 'ember'].entries()) { const c = cr(id), p = P(-2.6 + i * 1.4, 10.4 + (i % 2) * 1.3); own.push([c, c.h]); c.h = { ...c.h, x: p.x, z: p.z, r: 0.8 }; }
  yield* cutTo(() => { for (const [c] of own) putCreature(c.id, c.h.x, c.h.z); putDiver(...at(0.6, 9.4), yH); pose('sit', yH); shot(orbit(() => P(0.4, 9).setY(gy + 0.9), { dist: 6.2, el: 0.04, drift: 0.03, fov: 42, az: yH + 0.2, soft: 0.4 })); });
  yield* sec(4); for (const id of ['puff', 'tumble', 'shelby']) { cr(id).happy = 1.6; burstHearts(cr(id), 5); yield* sec(1.4); } shot(face(D, { az: 0.3, soft: 0.9 })); yield* sec(5);
  shot(orbit(() => P(0, 7).setY(gy + 2.2), { dist: 7, el: 0.03, rise: 0.008, pull: 0.6, drift: 0.03, fov: 50, az: yH + 0.35, soft: 0.1 })); yield* sec(11); for (const [c, h] of own) c.h = h;
}

const PROGRAMMES = {
  roam: { title: 'First light to last', chapters: [
    { title: 'First light', words: 'First light', play: firstLight }, { title: 'One patch at a time', play: onePatch }, { title: 'Turtle shelf', play: turtleShelf }, { title: 'Under the arch', play: underArch }, { title: 'The blue deep', play: blueDeep },
    { title: 'The quiet side', play: quietSide }, { title: 'The pebble garden', play: pebbleGarden }, { title: 'Golden hour', play: goldenHour }, { title: 'Through the old gate', words: 'Through the old gate', play: oldGate }, { title: 'Tidewick wakes', play: tidewickWakes },
    { title: 'Making it home', play: homeLights }, { title: 'Lantern hollow', play: lanternHollow }, { title: 'Under the great jellies', words: 'Under the great jellies', play: greatJellies } ] },
  dark: { title: 'After dark', chapters: [{ title: 'Lamps on', play: lampsOn }, { title: 'Slow water', play: slowWater }, { title: 'The lamplit village', play: lampVillage }, { title: 'Until morning', play: tillMorning }] },
  bloom: { title: 'Bringing it back', chapters: [{ title: 'Pale water', words: 'A pale little reef', play: paleWater }, { title: 'Colour runs', play: colourRuns }, { title: 'All of it', play: allOfIt }] },
  postcards: { title: 'Postcards', chapters: [{ title: 'Morning post', play: morningPost }, { title: 'Afternoon post', play: afternoonPost }, { title: 'Night post', play: nightPost }] },
};
const WATCH_LIST = null; // build.mjs puts watch.json here, which holds each chapter's measured length
if (WATCH_LIST) for (const w of WATCH_LIST.styles) if (PROGRAMMES[w.id]) w.chapters.forEach((c, i) => { if (PROGRAMMES[w.id].chapters[i]) PROGRAMMES[w.id].chapters[i].seconds = c.seconds; });
