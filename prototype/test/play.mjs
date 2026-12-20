import './harness.mjs';
const errors = [];
process.on('uncaughtException', e => { console.error('UNCAUGHT', e); process.exit(1); });
await import('../src/game.js');
const W = globalThis.__weefling;
let now = 0; const step = (sec, fn) => { for (let i = 0; i < sec * 30; i++) { now += 1000 / 30; fn && fn(); W.frame(now); } };
const restored = () => Object.keys(W.S().restored).length, friends = () => Object.keys(W.S().friends).length;
step(1);
// 1. watch me play from the title: should restore everything and befriend everyone
W.dive(true);
let t = 0; const log = []; let lastR = -1, lastF = -1;
while (t < 900 && (restored() < 6 || friends() < 8)) { step(1); t++; if (restored() !== lastR || friends() !== lastF) { lastR = restored(); lastF = friends(); log.push(`t=${t}s restored=${lastR} friends=${lastF} hour=${W.watch.hour.toFixed(1)} goal=${W.watch.goal?.kind}`); } }
console.log(log.join('\n'));
console.log('WATCH result', { t, restored: restored(), friends: friends(), saved: JSON.stringify(globalThis.__store) });
if (restored() < 6 || friends() < 8) { const g = W.watch.goal; console.log('STUCK goal', g && g.kind, g && (g.c?.id || g.p?.id), 'diver', W.D.pos, 'mode', W.D.mode); for (const id in W.creatures) { const c = W.creatures[id]; console.log(id, c.present, c.vis.toFixed(2), c.pos.toArray().map(v=>v.toFixed(1)).join(','), 'dist', Math.hypot(c.pos.x-W.D.pos.x,c.pos.z-W.D.pos.z).toFixed(1)); } }
step(20);
W.stopWatch();
console.log('after stop: own reef restored', restored(), 'friends', friends());
// 2. own play: keyboard walk to the sunny patch and tend it
const p = W.PATCHES[0];
let k = 0;
while (k++ < 600) { const dx = p.x - W.D.pos.x, dz = p.z - W.D.pos.z; if (Math.hypot(dx, dz) < 2.5) break; const yaw = W.G.camYaw; const fx = -Math.sin(yaw), fz = -Math.cos(yaw); const rx = -fz, rz = fx; const l = Math.hypot(dx, dz); W.input.stick.set((dx*rx+dz*rz)/l, (dx*fx+dz*fz)/l); step(0.1); }
W.input.stick.set(0,0); step(0.5);
const a = W.nearestAction(); console.log('near sunny patch action:', a && a.type, 'dist', Math.hypot(p.x - W.D.pos.x, p.z - W.D.pos.z).toFixed(2));
W.doAction(a); step(16);
console.log('own reef restored', restored(), 'puff present', W.creatures.puff.present, 'arrive', !!W.creatures.puff.arrive);
// rush at the puffer: it should puff up
const c = W.creatures.puff; for (let i = 0; i < 90; i++) { const dx = c.pos.x - W.D.pos.x, dz = c.pos.z - W.D.pos.z, l = Math.hypot(dx, dz) || 1; const yaw = W.G.camYaw, fx = -Math.sin(yaw), fz = -Math.cos(yaw); W.input.stick.set((dx*-fz+dz*fx)/l, (dx*fx+dz*fz)/l); step(1/30); if (c.puffed > 0.5) break; }
console.log('puff puffed when rushed:', c.puffed.toFixed(2));
W.input.stick.set(0, 0); step(8);
console.log('after standing still, puff distance', c.pos.distanceTo(W.D.pos).toFixed(2), 'action', W.nearestAction()?.type);
// time of day checks
for (const h of [3, 7, 12, 18.5, 22]) { W.applyTime(h); }
for (let i = 0; i < 5; i++) { W.cyclePeek(); step(0.2); }
// tap to walk
W.tapAt(195, 500); step(2);
console.log('tap-walk moved diver to', W.D.pos.toArray().map(v=>v.toFixed(1)).join(','));
console.log('OK');
