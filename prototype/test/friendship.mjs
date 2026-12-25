// Lives through many days on the reef: every favour, keepsake and story must be reachable,
// and time away must never cost anything.
import assert from 'node:assert/strict';
const Real = Date; let offset = 0;
globalThis.Date = class extends Real { constructor(...a) { if (a.length) super(...a); else super(Real.UTC(2027, 0, 5, 12) + offset); } static now() { return Real.now(); } };
await import('./load.mjs');
const W = globalThis.__weefling, { D, BONDS, ORDER, creatures } = W;
let now = 0; const step = sec => { for (let i = 0; i < sec * 30; i++) { now += 1000 / 30; W.frame(now); } };
const goTo = (x, z) => { D.pos.x = x; D.pos.z = z; D.vel.set(0, 0, 0); };
const closeAll = () => ['journal', 'letter', 'story'].forEach(id => globalThis.__els[id]?.classList.remove('on'));

// every spot on the sand is clear of rocks and inside the reef
for (const id of ORDER) for (const f of BONDS[id].favours) {
  if (!f.at) { assert(BONDS[f.to], id + ' tells ' + f.to); continue; }
  assert(Math.hypot(...f.at) < 31, `${id} spot is out of bounds`);
  for (const c of W.colliders) assert(Math.hypot(f.at[0] - c.x, f.at[1] - c.z) > c.r + 0.5, `${id} spot ${f.at} is inside a rock`);
}

W.dive(false); step(5);
const S = W.S(); for (const p of W.PATCHES) S.restored[p.id] = true;
for (const id of ORDER) { creatures[id].present = true; if (creatures[id].h.need) S.came[id] = true; }
while (![19.5, 20, 21, 22, 23].some(h => W.creatures.lumen.vis > 0.9)) { W.cyclePeek(); step(3); } // night, so Lumen is out
const talk = id => { const c = creatures[id]; if (id === 'sola') { goTo(c.h.x + 2, c.h.z); step(8); } for (let i = 0; i < 90; i++) { goTo(c.pos.x + (c.h.need ? 1.3 : 0.9), c.pos.z); if (c.hid && i % 30 === 5) W.hop(); step(0.1); const a = W.nearestAction(); if (a?.type === 'hello' && a.c === c) { W.doAction(a); step(1.6); closeAll(); return; } } assert.fail('could not reach ' + id); };
ORDER.forEach(talk); assert.equal(Object.keys(S.friends).length, ORDER.length);
const seen = {}, reached = {}; let day = 0;
for (; day < 90 && ORDER.some(id => W.levelOf(id) < 3 || S.bond[id].lv < 3 || (seen[id]?.size || 0) < 3); day++) {
  step(3);
  for (let round = 0; round < 3; round++) for (const id of ORDER) {
    if (W.chatKind(id) !== 'chat' || S.bond[id]?.day !== S.wish.day) talk(id);
    const f = S.fav[id] && !S.fav[id].got && BONDS[id].favours[S.fav[id].i];
    if (f) (seen[id] ||= new Set()).add(S.fav[id].i);
    if (f?.t === 'find') { goTo(f.at[0] + 0.8, f.at[1]); step(0.2); const a = W.nearestAction(); assert.equal(a?.type, 'pick', `${id} find: ${a?.type} ${a?.c?.id || ''}`); W.doAction(a); }
    if (f?.t === 'sit') { goTo(...f.at); step(3.5); assert(S.fav[id].got, id + ' sit'); }
  }
  for (const id of ORDER) { const l = W.levelOf(id); (reached[id] ||= [])[l] ??= day + 1; }
  offset += 86400000;
}
assert(day < 90, 'some favours or stories were never reached: ' + JSON.stringify(ORDER.map(id => [id, W.levelOf(id), S.bond[id].lv, [...(seen[id] || [])]])));
console.log('every favour, keepsake and story reached by day', day);
console.log('day each friend became good / close / best:', ORDER.map(id => id + ' ' + reached[id].slice(1).join('/')).join(', '));
// a month away
const before = JSON.stringify(S.bond); offset += 30 * 86400000; step(3); assert.equal(JSON.stringify(S.bond), before, 'time away changed a friendship');
assert.equal(ORDER.filter(id => W.shelf.items[id].visible).length, ORDER.length);
// watch me play leaves the player's own friendships alone
W.startWatch(); step(60); W.stopWatch(); assert.equal(JSON.stringify(W.S().bond), before);
assert.deepEqual(JSON.parse(globalThis.__store['weefling-v1']).bond, S.bond, 'saved');
console.log('OK');
