// Tries on every outfit and pose, and checks that the camera hands back cleanly.
import assert from 'node:assert/strict';
import './load.mjs';
const W = globalThis.__weefling, { G, D } = W;
let now = 0; const step = sec => { for (let i = 0; i < sec * 30; i++) { now += 1000 / 30; W.frame(now); } };
step(1); W.dive(false); step(5);
const ok = () => { const p = W.camera.position; assert([p.x, p.y, p.z, W.studio.dist].every(Number.isFinite), 'camera went astray'); };
W.openStudio('dress'); assert.equal(G.mode, 'dress');
for (const [k, n] of [['helmet', ['brass', 'coral', 'sun', 'glass', 'lagoon', 'lilac', 'shell', 'pearl']], ['suit', ['canvas', 'coral', 'kelp', 'lagoon', 'lilac', 'rose', 'cream', 'navy']], ['top', ['star', 'flower', 'bow', 'spin', 'crown', 'none']]]) for (const id of n) { W.look[k] = id; W.wear(); step(0.3); ok(); }
const at = D.pos.clone(); W.input.stick.set(0, 1); step(1); assert(D.pos.distanceTo(at) < 0.05, 'the diver walked off mid fitting'); W.input.stick.set(0, 0);
W.closeStudio(); step(1); assert.equal(G.mode, 'play'); assert(W.camera.view === null || !W.camera.view.enabled, 'camera window left behind');
W.openStudio('photo');
for (const id in W.POSES) { W.setPose(id); step(1); ok(); assert.equal(W.scene.getObjectById(W.diver.root.id).visible, id !== 'hide'); }
W.studio.pan.set(8, 2, 0); W.studio.goal.pitch = -0.7; step(2); ok();
W.closeStudio(); assert(W.diver.root.visible); step(1.5); assert(Math.abs(W.studio.pan.length()) < 0.1);
W.startWatch(); step(5); W.openStudio('photo'); step(2); assert.equal(G.mode, 'photo'); W.closeStudio(); step(20); assert(W.watch.on, 'watch me play carries on after a photo');
W.stopWatch(); step(1); // photo mode works in the village too
for (const id of ['shelby', 'wisp', 'puff']) { W.S().friends[id] = true; Object.assign(W.bond(id), { lv: 1, p: 4 }); }
if (W.place.at === 'reef') W.swapPlace('town'); D.pos.set(400.3, W.groundH(400.3, 21), 21); D.mode = 'walk'; step(2);
W.openStudio('photo'); assert.equal(G.mode, 'photo'); step(2); assert(W.camera.position.distanceTo(D.pos) < 8, 'photo camera left the village'); W.closeStudio(); step(1);
console.log('OK');
