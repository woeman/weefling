// ---------------------------------------------------------------- watch me play (the game plays itself)
const watch = { on: false, goal: null, wait: 0, hour: 9.5, stuck: 0, lastD: 0, lastChat: 0, wanderI: 0 };
const SCENIC = [[0, -4], [14, 12], [-14, -3], [8, -14], [-4, 10], [20, -3], [-20, -10]];
function startWatch() {
  mainState = S === mainState ? mainState : mainState; S = fresh(); S.bottle = ''; watch.on = true; watch.goal = null; watch.wait = 2.5; watch.hour = 9.5;
  applyState(); placeDiverAtHome(); D.mode = 'intro'; D.introT = 0;
  document.body.classList.add('watching'); closeAll();
}
function stopWatch() {
  if (!watch.on) return; watch.on = false; S = mainState; applyState(); placeDiverAtHome(); input.ai.set(0, 0);
  document.body.classList.remove('watching'); closeAll(); toast('Your own reef. Have a wander.'); renderJournal();
}
function closeAll() { close('journal'); close('letter'); close('story'); }
function nextGoal() {
  const shown = id => creatures[id].present && !creatures[id].arrive && creatures[id].vis > 0.6;
  for (const id of ORDER) if (!S.friends[id] && shown(id)) { const c = creatures[id]; return { kind: 'hello', c, pos: () => c.h.shy && D.still < 0.5 && c.pos.distanceTo(D.pos) > 5 ? new V3(c.h.x, 0, c.h.z) : c.pos, r: c.h.shy ? 4.2 : c.h.helloR * 0.55, slow: c.h.shy, patience: c.h.shy ? 9 : 0 }; }
  if (ORDER.some(id => creatures[id].arrive)) return { kind: 'wander', pos: () => D.pos, r: 3, after: 1.5 };
  if (bottle.g.visible) return { kind: 'read', pos: () => bottle.g.position, r: 1.2 };
  if (Object.keys(S.restored).length >= 2) { // a few favours, once there are neighbours to do them for
    for (const id of ORDER) {
      if (S.friends[id] && shown(id) && chatKind(id) !== 'chat') { const c = creatures[id]; return { kind: 'hello', c, pos: () => c.pos, r: c.h.helloR * 0.55 }; }
      const f = S.fav[id] && !S.fav[id].got ? favDef(id) : null;
      if (f && f.t === 'find') return { kind: 'pick', pos: () => new V3(f.at[0], 0, f.at[1]), r: 1.1 };
      if (f && f.t === 'sit') return { kind: 'wander', pos: () => new V3(f.at[0], 0, f.at[1]), r: 1.4, after: 4.5 };
    }
  }
  const make = demoGoal(); if (make) return make;
  const order = ['sunny', 'shelf', 'garden', 'arch', 'deep', 'lantern'];
  for (const id of order) { const p = PATCHES.find(q => q.id === id); if (!S.restored[id] && !p.spreadAnim) return { kind: 'tend', p, pos: () => new V3(p.x, 0, p.z), r: p.r - 0.4 }; }
  const friends = ORDER.filter(id => S.friends[id] && shown(id));
  if (friends.length && G.t - watch.lastChat > 14 && Math.random() < 0.6) { const c = creatures[friends[Math.floor(Math.random() * friends.length)]]; watch.lastChat = G.t; return { kind: 'hello', c, pos: () => c.pos, r: c.h.helloR * 0.55 }; }
  const s = SCENIC[watch.wanderI++ % SCENIC.length]; return { kind: 'wander', pos: () => new V3(s[0], 0, s[1]), r: 1.2, after: 3 };
}
function aiTick(dt) {
  input.ai.set(0, 0);
  const restored = Object.keys(S.restored).length;
  const wantHour = restored >= 6 ? 21.5 : 9.5 + restored * 1.6;
  watch.hour = damp(watch.hour, wantHour, 0.35, dt);
  if (D.mode !== 'walk' || anyOpen()) return;
  if (watch.wait > 0) { watch.wait -= dt; return; }
  if (!watch.goal) { watch.goal = nextGoal(); watch.stuck = 0; watch.lastD = 1e9; watch.held = 0; }
  const g = watch.goal, gp = g.pos(); tmpW.set(gp.x - D.pos.x, 0, gp.z - D.pos.z); const d = tmpW.length();
  if (g.kind === 'hello' && (!g.c.present || g.c.vis < 0.4)) { watch.goal = null; return; }
  g.age = (g.age || 0) + dt;
  if (g.age > 14 && g.kind === 'deco') { demoMake(g.s); watch.goal = null; watch.wait = 2.2; return; } // something in the way: reach over it
  if (g.age > 14 && g.gem) { g.gem.skip = true; watch.goal = null; return; }
  if (d > g.r) {
    tmpW.normalize(); const k = g.slow && d < 7 ? 0.45 : 1;
    // turn world direction into stick input relative to the camera
    fwd.set(-Math.sin(G.camYaw), 0, -Math.cos(G.camYaw)); right.set(-fwd.z, 0, fwd.x);
    input.ai.set(tmpW.dot(right) * k, tmpW.dot(fwd) * k);
    watch.stuck += dt; if (watch.stuck > 2.5) { if (d > watch.lastD - 0.5) hop(); watch.stuck = 0; watch.lastD = d; }
    return;
  }
  const near = nearestAction();
  if (g.kind === 'hello') {
    if (near && near.type === 'hello' && near.c === g.c) { doAction(near); watch.goal = null; watch.wait = 3.5; return; }
    watch.held += dt; if (watch.held > (g.patience || 2)) { g.r = 1.2; g.pos = () => g.c.pos; g.slow = false; }
    return;
  }
  if (g.kind === 'tend' && near && near.type === 'tend') { doAction(near); watch.goal = null; watch.wait = 7.5; return; }
  if (g.kind === 'pick' && near && near.type === 'pick') { doAction(near); watch.goal = null; watch.wait = 2; return; }
  if (g.kind === 'deco') { demoMake(g.s); watch.goal = null; watch.wait = 2.2; return; }
  if (g.kind === 'read' && near && near.type === 'read') { doAction(near); watch.goal = null; watch.wait = 5; return; }
  watch.goal = null; watch.wait = g.after || 0.5;
}
