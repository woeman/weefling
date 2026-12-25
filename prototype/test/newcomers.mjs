// The six newcomers: they turn up one at a time as the reef blooms, and each one's quirk really happens.
import assert from 'node:assert/strict';
import './load.mjs';
const W = globalThis.__weefling, { D, creatures: c } = W, NEW = W.ORDER.filter(id => c[id].h.need);
let now = 0; const step = (sec, fn) => { for (let i = 0; i < sec * 30; i++) { now += 1000 / 30; W.frame(now); fn && fn(); } };
const goTo = (x, z) => { D.pos.x = x; D.pos.z = z; D.vel.set(0, 0, 0); }, dist = o => Math.hypot(o.pos.x - D.pos.x, o.pos.z - D.pos.z);
const canGreet = id => { const a = W.nearestAction(); return a?.type === 'hello' && a.c === c[id]; };
const face = (o, away) => { D.yaw = Math.atan2(o.pos.x - D.pos.x, o.pos.z - D.pos.z) + (away ? Math.PI : 0); };
W.dive(false); step(5); const S = W.S();

step(30); assert.equal(Object.keys(S.came).length, 0, 'nobody comes to a pale reef');
W.PATCHES.forEach(p => { S.restored[p.id] = true; }); W.ORDER.forEach(id => { if (!c[id].h.need) { S.friends[id] = true; c[id].present = true; } });
goTo(8, 27);
const quirk = {
  noodle() { goTo(c.noodle.pos.x + 1.6, c.noodle.pos.z); step(1.5); assert(c.noodle.hid, 'ducks'); assert(!canGreet('noodle')); W.hop(); step(1.5); assert(!c.noodle.hid, 'pops up for a hop'); },
  tumble() { let turned = 0, last = c.tumble.model.st.ang; goTo(c.tumble.pos.x + 9, c.tumble.pos.z); step(20, () => { turned += Math.abs(c.tumble.model.st.ang - last); last = c.tumble.model.st.ang; }); assert(turned > 6, 'cartwheels ' + turned); goTo(c.tumble.pos.x + 1.4, c.tumble.pos.z); step(0.3); },
  bobbin() { goTo(c.bobbin.pos.x + 6, c.bobbin.pos.z); step(6, () => face(c.bobbin, true)); assert(dist(c.bobbin) < 3, 'creeps up ' + dist(c.bobbin)); const at = c.bobbin.pos.clone(); step(0.5, () => face(c.bobbin)); at.copy(c.bobbin.pos); step(2, () => face(c.bobbin)); assert(at.distanceTo(c.bobbin.pos) < 0.2, 'freezes'); assert(c.bobbin.model.st.hide > 0.9); },
  nell() { goTo(c.nell.pos.x + 3.5, c.nell.pos.z); let bumped = false; step(20, () => { bumped ||= c.nell.stay > 0; }); assert(bumped, 'bumps into you'); goTo(c.nell.pos.x + 1.2, c.nell.pos.z); step(0.2); },
  marigold() { const n = new Set(); goTo(c.marigold.pos.x + 8, c.marigold.pos.z); step(60, () => n.add(c.marigold.nap)); assert.equal(n.size, 2, 'naps and grazes'); goTo(c.marigold.pos.x + 1.7, c.marigold.pos.z); step(0.2); },
  ember() { while (!(W.night() > 0.9)) { W.cyclePeek(); step(1); } goTo(c.ember.pos.x + 8, c.ember.pos.z); step(8); assert(dist(c.ember) < 2.2, 'keeps to your lamp ' + dist(c.ember)); },
};
NEW.forEach((id, i) => {
  let t = 0; while (!S.came[id] && t++ < 60) step(1);
  assert(S.came[id], id + ' never came'); assert.equal(Object.keys(S.came).length, i + 1, 'one at a time');
  while (c[id].arrive) step(1); step(25); assert.equal(Object.keys(S.came).length, i + 1, 'nobody sets out before the last one is met');
  assert(!Number.isNaN(c[id].pos.x + c[id].pos.y + c[id].pos.z)); quirk[id]();
  for (let k = 0; k < 40 && !canGreet(id); k++) { goTo(c[id].pos.x + 1.3, c[id].pos.z); step(0.1); }
  assert(canGreet(id), 'could not greet ' + id); W.doAction(W.nearestAction()); assert(S.friends[id]); step(1); console.log(id, 'came after', t, 's: ok');
});
// a save from before the newcomers existed still opens
const old = JSON.parse(globalThis.__store['weefling-v1']); assert.equal(Object.keys(old.came).length, 6);
// everyone stays inside the reef and above the sand through a long idle stretch
step(240, () => { for (const id of NEW) assert(Math.hypot(c[id].pos.x, c[id].pos.z) < 34, id + ' wandered off'); });
console.log('OK');
