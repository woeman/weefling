// ---------------------------------------------------------------- actions
function nearestAction() {
  if (D.mode !== 'walk' || G.mode !== 'play') return null;
  let best = null, bd = 1e9;
  for (const p of PATCHES) { if (S.restored[p.id] || p.spreadAnim) continue; const d = Math.hypot(D.pos.x - p.x, D.pos.z - p.z); if (d < p.r + 0.6 && d < bd) { bd = d; best = { type: 'tend', p, label: 'Tend', icon: 'tend' }; } }
  for (const id of ORDER) {
    const c = creatures[id]; if (!c.present || c.arrive || c.vis < 0.5 || c.hid) continue;
    const d = c.pos.distanceTo(D.pos.clone().setY(D.pos.y + 1.0));
    const rank = d - 0.5 + (c.tag || 0); // someone tagging along gives way to whoever you walked up to
    if (d < c.h.helloR && rank < bd) { bd = rank; best = { type: 'hello', c, label: S.friends[id] ? CHAT_LABEL[chatKind(id)] : 'Say hello', icon: !S.friends[id] ? 'hello' : chatKind(id) === 'chat' || chatKind(id) === 'wish' ? 'chat' : 'heart' }; }
  }
  for (const id of finds()) { const p = spotFor(id), d = Math.hypot(D.pos.x - p.x, D.pos.z - p.z) - 0.6; if (d < 1.5 && d < bd) { bd = d; best = { type: 'pick', id, label: 'Pick up', icon: 'pick' }; } }
  if (bottle.g.visible) { const d = Math.hypot(D.pos.x - bottle.g.position.x, D.pos.z - bottle.g.position.z); if (d < 1.9 && d < bd) best = { type: 'read', label: 'Read', icon: 'read' }; }
  return placeAction(best, bd);
  if (bottle.g.visible) { const d = Math.hypot(D.pos.x - bottle.g.position.x, D.pos.z - bottle.g.position.z); if (d < 1.9 && d < bd) bd = d, best = { type: 'read', label: 'Read', icon: 'read' }; }
  return seatAction(bd) || best;
}
function doAction(a) {
  if (!a) return;
  input.walkTo = null; input.pending = null;
  if (a.type === 'tend') startTend(a.p);
  else if (a.type === 'hello') hello(a.c);
  else if (a.type === 'pick') pickUp(a.id);
  else if (a.type === 'read') readBottle();
  else if (a.type === 'place') a.go();
  else if (a.type === 'sit') sitDown(a.d);
}
function startTend(p) {
  D.mode = 'tend'; D.modeT = 0; D.tendPatch = p; D.yaw = Math.atan2(p.x - D.pos.x, p.z - D.pos.z);
  p.spreadAnim = { t: 0, from: p.orb.position.clone() };
}
function tendTick(dt) {
  const p = D.tendPatch, a = p.spreadAnim; a.t += dt; D.modeT += dt;
  const hands = D.pos.clone().add(new V3(Math.sin(D.yaw) * 0.6, 1.15, Math.cos(D.yaw) * 0.6));
  const centre = new V3(p.x, groundH(p.x, p.z) + 0.6, p.z);
  if (a.t < 1.0) p.orb.position.lerpVectors(a.from, hands, easeOutCubic(a.t));
  else if (a.t < 1.8) { p.orb.position.copy(hands).lerp(centre, easeOutCubic((a.t - 1.0) / 0.8)); if (Math.random() < 0.6) glow.emit(p.orb.position.x, p.orb.position.y, p.orb.position.z, (Math.random() - 0.5) * 0.4, (Math.random() - 0.5) * 0.4, (Math.random() - 0.5) * 0.4, C(p.pal[0]).lerp(WHITE, 0.4).multiplyScalar(1.6), 0.18, 0.8); }
  else if (!a.burst) {
    a.burst = true; p.orb.visible = false; sfx('bloom'); G.shake = 0.25;
    for (let i = 0; i < 70; i++) { const an = Math.random() * TAU, el = Math.random() * 1.2, sp = 1.5 + Math.random() * 3; glow.emit(centre.x, centre.y, centre.z, Math.cos(an) * Math.cos(el) * sp, Math.sin(el) * sp, Math.sin(an) * Math.cos(el) * sp, C(p.pal[i % p.pal.length]).multiplyScalar(2), 0.16 + Math.random() * 0.14, 1.4 + Math.random(), 4); }
  }
  if (a.t > 1.8) {
    const k = clamp((a.t - 1.8) / 4.2, 0, 1); const sp = easeOutCubic(k) * (p.r + 3); p.u.uSpread.value = sp;
    if (k < 1 && Math.random() < 0.8) { const an = Math.random() * TAU, x = p.x + Math.cos(an) * sp * 0.9, z = p.z + Math.sin(an) * sp * 0.9; glow.emit(x, groundH(x, z) + 0.3, z, 0, 0.5, 0, C(p.pal[Math.floor(Math.random() * 6)]).multiplyScalar(1.4), 0.12, 1.1); }
  }
  if (D.modeT > 3.0 && D.mode === 'tend') D.mode = 'walk';
  if (a.t > 6.0) {
    p.spreadAnim = null; S.restored[p.id] = true; save();
    school.active = 18 + Object.keys(S.restored).length * 15;
    toast(p.name + ' is blooming again.');
    const c = creatures[p.who]; c.present = true;
    const dir = new V3(p.x, 0, p.z).normalize(); if (dir.lengthSq() < 0.1) dir.set(1, 0, 0);
    const from = new V3(p.x, 0, p.z).addScaledVector(dir, 26); from.y = groundH(p.x, p.z) + 7;
    const to = new V3(p.x + 1.2, groundH(p.x + 1.2, p.z + 1.2) + (c.h.y || 0.05), p.z + 1.2);
    c.arrive = { t: 0, from, to, mid: from.clone().lerp(to, 0.5).add(new V3(dir.z * 6, 3, -dir.x * 6)) }; c.vis = 1; c.pos.copy(from);
  }
}
function hello(c) {
  const L = LINES[c.id], f = S.friends[c.id];
  D.wave = 1.6; D.yaw = Math.atan2(c.pos.x - D.pos.x, c.pos.z - D.pos.z); c.happy = 1.6; c.puffed = 0;
  let line;
  if (!f) { S.friends[c.id] = true; line = L.first; sfx('friend'); $('jb').classList.remove('ping'); void $('jb').offsetWidth; $('jb').classList.add('ping'); setTimeoutGame(1.8, () => toast('New friend: ' + L.name)); renderJournal(); }
  else line = friendChat(c);
  burstHearts(c, 6);
  speak(c, line); save(); $('jcount').textContent = friendCount();
}
function readBottle() {
  const notes = NOTES, d = new Date(); const i = (d.getFullYear() * 372 + d.getMonth() * 31 + d.getDate()) % notes.length;
  $('lettertxt').innerHTML = '<p>' + notes[i] + '</p><p style="text-align:right">Ida, at the lighthouse</p>';
  open('letter'); S.bottle = todayKey(); save(); bottle.g.visible = false; sfx('chime');
  if (watch.on) setTimeoutGame(3.8, () => close('letter'));
}
function open(id) { $(id).classList.add('on'); if (id === 'journal') { renderJournal(); $('detail').classList.remove('on'); } }
function close(id) { $(id).classList.remove('on'); }
const anyOpen = () => ['journal', 'letter', 'story'].some(id => $(id).classList.contains('on'));
