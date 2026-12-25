// The gate, the trip to Tidewick and back, the lamps, and that only one place is ever in the scene.
import assert from 'node:assert/strict';
await import('./load.mjs');
const W = globalThis.__weefling, { D, scene, LAMPS, place, watch } = W;
let now = 0; const step = (sec, fn) => { for (let i = 0; i < sec * 30; i++) { now += 1000 / 30; fn && fn(); W.frame(now); } };
const goTo = (x, z) => { D.pos.set(x, W.groundH(x, z), z); D.vel.set(0, 0, 0); };
const act = id => { const a = W.nearestAction(); assert.equal(a?.id, id, `expected ${id} but the button offers ${a?.type} ${a?.id || a?.c?.id || ''}`); W.doAction(a); };
const reefThings = scene.children.slice();
W.dive(false); step(5);
const S = () => W.S();
delete S().town; step(0.1); // a save from before the village existed

// closed until three good friends
goTo(W.GATE.x - 2.5, W.GATE.z); step(0.2); act('gate'); step(2); assert.equal(place.at, 'reef', 'a shut gate stays shut');
const befriend = id => { S().friends[id] = true; W.bond(id).p = 3; W.creatures[id].present = true; W.creatures[id].vis = 1; };
befriend('shelby'); befriend('wisp'); assert(!W.gateOpen()); befriend('puff'); assert(W.gateOpen()); step(8);

// through it: the village is in, the reef is out, two friends came along
act('gate'); step(1.5); assert.equal(place.at, 'town'); assert(D.pos.x > 300);
const inTown = scene.children.length, shared = reefThings.filter(o => scene.children.includes(o));
assert(shared.length < reefThings.length / 2, 'the reef is still being drawn');
const guests = W.ORDER.filter(id => W.creatures[id].h.x > 200); assert.equal(guests.length, 2);
step(5); assert.equal(D.mode, 'walk');

// everything can be walked to, following the same corners watch me play uses
const walk = (x, z, r) => { let n = 0; while (Math.hypot(D.pos.x - 400 - x, D.pos.z - z) > r) { assert(n++ < 900, `could not walk to ${x}, ${z}: stuck at ${(D.pos.x - 400).toFixed(1)}, ${D.pos.z.toFixed(1)}`); const g = W.route(x, z), dx = g.x - D.pos.x, dz = g.z - D.pos.z, l = Math.hypot(dx, dz) || 1, y = W.G.camYaw, f = [-Math.sin(y), -Math.cos(y)]; W.input.stick.set((dx * -f[1] + dz * f[0]) / l, (dx * f[0] + dz * f[1]) / l); step(0.1); } W.input.stick.set(0, 0); step(0.4); };
walk(W.wick.pos.x - 400, W.wick.pos.z, 1.6); act('wick'); assert(S().town.met); step(9);
for (const l of LAMPS) { walk(l.x, l.z, 1.6); assert.equal(W.nearestAction()?.id, 'lamp-' + l.id); W.doAction(W.nearestAction()); step(5); assert(S().town.lamps[l.id], l.id + ' did not light'); }
step(12); walk(0, -19.2, 0.8); act('bell'); step(2);
for (const c of W.colliders) if (c.x > 200) for (const l of LAMPS) assert(Math.hypot(c.x - 400 - l.x, c.z - l.z) > c.r + 0.3 || c.r < 0.3, l.id + ' is inside something');
// a guest is still a friend: say hello, whoever they are
const g = W.creatures[guests[0]]; for (let i = 0; i < 80 && W.nearestAction()?.c !== g; i++) { goTo(g.pos.x + 0.9, g.pos.z); step(0.1); } assert.equal(W.nearestAction()?.c, g);

// home again, with everything as it was
walk(5.9, 25.5, 0.8); act('back'); step(3); assert.equal(place.at, 'reef'); assert(D.pos.x < 40);
for (const o of reefThings) assert(scene.children.includes(o), 'something on the reef was left behind');
assert(!scene.children.includes(W.town().root)); for (const id of W.ORDER) assert(W.creatures[id].h.x < 200, id + ' was left in the village');
assert.equal(Object.keys(JSON.parse(globalThis.__store['weefling-v1']).town.lamps).length, 6);

// leaving in the middle of a trip, or starting afresh from the village, both end safely on the reef
goTo(W.GATE.x - 2.5, W.GATE.z); step(0.2); act('gate'); step(0.3); W.startWatch(); step(3); assert.equal(place.at, 'reef'); W.stopWatch(); step(1); assert.equal(D.mode, 'walk');
W.swapPlace('town'); W.applyState(); assert.equal(place.at, 'reef'); assert(D.pos.x < 40); step(1);
const saved = JSON.stringify(S().town);

// watch me play finds its own way there and back
W.startWatch(); const seen = []; let t = 0, was = 'reef', lastHour = 0;
for (; t < 900 && Object.keys(S().restored).length < 6; t++) { step(1); if (place.at !== was) { was = place.at; seen.push(`${was} at ${t}s`); } if (place.at === 'town' && W.LAMPS.every(l => S().town.lamps[l.id]) && !seen.lit) seen.lit = t; }
console.log('watch me play:', seen.join(', '), 'all lamps by', seen.lit + 's');
assert.equal(seen.length, 2); assert(seen.lit); W.stopWatch(); assert.equal(JSON.stringify(S().town), saved, "watch me play touched the player's own village");
console.log('OK');
