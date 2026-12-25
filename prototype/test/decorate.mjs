// Treasures and decorating: nothing is ever lost, everything can be undone, and the reef is remembered.
import assert from 'node:assert/strict';
const Real = Date; let offset = 0;
globalThis.Date = class extends Real { constructor(...a) { if (a.length) super(...a); else super(Real.UTC(2027, 0, 5, 12) + offset); } static now() { return Real.now(); } static UTC(...a) { return Real.UTC(...a); } };
await import('./load.mjs');
const W = globalThis.__weefling, { D, DECO, DECOR, BELL, PAINTS, G } = W;
let now = performance.now(); const step = sec => { for (let i = 0; i < sec * 30; i++) { now += 1000 / 30; W.frame(now); } };
const goTo = (x, z) => { D.pos.x = x; D.pos.z = z; D.vel.set(0, 0, 0); };
const press = code => { for (const f of globalThis.__lis.keydown) { let stop = false; f({ code, preventDefault() {}, stopImmediatePropagation() { stop = true; } }); if (stop) break; } for (const f of globalThis.__lis.keyup) f({ code }); };
const purse = () => { const K = W.kit(); return [K.shell, K.glass, K.pearl].join(); };
const saved = () => JSON.parse(globalThis.__store['weefling-v1']).kit;

W.dive(false); step(5);
// a day's treasures, all reachable
const K = W.kit(); assert.equal(K.tide.length, 13); const start = K.shell + K.glass + K.pearl;
for (const [, , x, z] of K.tide.slice()) { goTo(x, z); step(0.1); }
step(2); assert.equal(K.tide.length, 0, 'some treasure could not be reached'); assert.equal(K.shell + K.glass + K.pearl, start + 13);
step(5); assert.equal(K.tide.length, 0, 'the tide only comes in once a day');
offset += 864e5; step(1); assert.equal(K.tide.length, 13); const left = JSON.stringify(K.tide);
offset += 864e5; step(1); assert.equal(K.tide.length, 26); assert.equal(JSON.stringify(K.tide.slice(0, 13)), left, 'treasure left on the sand stays there');
offset += 60 * 864e5; step(1); assert.equal(K.tide.length, 26);

// everything can be made, put down, picked up and put away for a full refund
K.shell = K.glass = K.pearl = 50; goTo(-1, -4); press('KeyB'); assert(DECO.on); const full = purse();
for (const k of Object.keys(DECOR)) {
  const n = K.deco.length; W.choose(k); assert(DECO.hold?.ok, k + ' starts somewhere with room'); W.turn(); if (!DECO.hold.ok) W.turn();
  let tries = 0; while (!DECO.hold.ok && tries++ < 16) W.turn(); W.putDown(); if (DECO.hold) press('Escape'); assert.equal(K.deco.length, n + 1, k);
}
assert.equal(saved().deco.length, 16); const spent = Object.values(DECOR).reduce((a, d) => a + d.cost[0], 0); assert.equal(K.shell, 50 - spent);
while (K.deco.length) { const d = K.deco[0]; W.hold(d[0], d[1], d[2], d[3], d); W.putAway(); } assert.equal(purse(), full); assert(!W.colliders.some(c => c.deco));
// undo walks all the way back
DECO.undo.length = 0; W.choose('castle'); W.putDown(); W.choose('clam'); W.putDown(); W.hold(...K.deco[0], K.deco[0]); W.slide(8, 8); W.slide(DECO.hold.x, DECO.hold.z, true); if (DECO.hold.ok) W.putDown(); else press('Escape');
while (DECO.undo.length) press('KeyZ'); assert.equal(K.deco.length, 0); assert.equal(purse(), full);
// letting go of something being moved leaves it where it was
W.choose('bench'); W.putDown(); const at = K.deco[0].join(); W.hold(...K.deco[0], K.deco[0]); W.slide(3, 3); press('Escape'); assert.equal(K.deco[0].join(), at);
// not on rocks, corals patches, the bell, or each other
for (const [x, z] of [[5, 11], [11, 2], [-4, -4], K.deco[0].slice(1, 3)]) assert(!W.fits('castle', x, z), 'castle fits at ' + [x, z]);
// can't spend what isn't there
K.shell = 0; W.choose('arch'); assert(!DECO.hold); K.shell = 50;
// the bell
W.showTab('bell'); const b0 = purse(); for (const k of Object.keys(BELL)) W.dress(k); W.dress('lagoon'); W.dress('lilac'); assert.equal(saved().bell.paint, 'lilac'); for (const k of Object.keys(BELL)) W.dress(k); W.dress('copper'); assert.equal(purse(), b0);
press('KeyB'); assert(!DECO.on);
// a sit down, and up again
const [, x, z, a] = K.deco[0]; goTo(x + Math.sin(a) * 1.2, z + Math.cos(a) * 1.2); step(0.2); const act = W.nearestAction(); assert.equal(act?.type, 'sit'); W.doAction(act); step(1); assert.equal(D.mode, 'sit'); W.input.k.KeyW = true; step(0.2); W.input.k = {}; assert.equal(D.mode, 'walk');
// watch me play decorates its own reef and leaves the player's alone
const mine = JSON.stringify(W.S().kit); W.startWatch(); step(150); assert(W.kit().deco.length >= 2, 'the demo decorates'); W.stopWatch(); step(1); assert.equal(JSON.stringify(W.S().kit), mine);
console.log('OK');
