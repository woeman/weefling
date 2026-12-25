// ---------------------------------------------------------------- HUD
function hudTick(dt) {
  if (toastT > 0) { toastT -= dt; if (toastT <= 0) $('toast').classList.remove('on'); }
  if (say.t > 0) {
    say.t -= dt; const c = say.who; tmpV.set(c.pos.x, c.pos.y + c.model.headY + 0.25, c.pos.z).project(camera);
    if (tmpV.z < 1) { say.el.style.left = clamp((tmpV.x * 0.5 + 0.5) * W, 150, W - 150) + 'px'; say.el.style.top = clamp((-tmpV.y * 0.5 + 0.5) * H - 8, 110, H - 40) + 'px'; }
    if (say.t <= 0) say.el.classList.remove('on');
  }
  if (G.mode !== 'play') return;
  const a = nearestAction(); current = a;
  const act = $('act');
  if (a && !watch.on && !anyOpen()) { if (act.dataset.k !== a.label) { act.dataset.k = a.label; $('acticon').innerHTML = ICON[a.icon]; $('actlbl').textContent = a.label; } act.classList.add('on'); }
  else act.classList.remove('on');
  const night = nightNow > 0.5, icon = night ? 'moon' : 'sun';
  if ($('clockicon').dataset.k !== icon) { $('clockicon').dataset.k = icon; $('clockicon').innerHTML = night ? MOON_SVG : SUN_SVG; }
  const lbl = watch.on ? fmtHour(watch.hour) : peekHour !== null ? 'Peek · ' + fmtHour(peekHour) : fmtHour(hourNow);
  if ($('clocktxt').textContent !== lbl) $('clocktxt').textContent = lbl;
}

// ---------------------------------------------------------------- input
addEventListener('keydown', e => {
  if (G.mode === 'title') { if (e.code === 'Enter' || e.code === 'Space') { e.preventDefault(); dive(false); } return; }
  if (watch.on) { stopWatch(); return; }
  if (e.code === 'Escape') { closeAll(); return; }
  if (anyOpen()) { if (e.code === 'KeyG' || e.code === 'Enter' || e.code === 'KeyE') closeAll(); return; }
  input.k[e.code] = true;
  if (e.code === 'Space') { e.preventDefault(); hop(); }
  if (e.code === 'KeyE' || e.code === 'Enter') doAction(current);
  if (e.code === 'KeyG') open('journal');
  if (e.code === 'KeyV') startWatch();
  if (e.code === 'KeyT') cyclePeek();
  if (e.code === 'KeyM') toggleSound();
  if (e.code.startsWith('Arrow')) e.preventDefault();
});
addEventListener('keyup', e => { input.k[e.code] = false; });
addEventListener('blur', () => { input.k = {}; });
const ptrs = new Map(); let stickId = null, stickO = new THREE.Vector2(), pinchD = 0;
canvas.addEventListener('pointerdown', e => {
  canvas.focus && canvas.focus({ preventScroll: true });
  if (watch.on) { stopWatch(); return; }
  if (G.mode !== 'play') return;
  ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY, t: performance.now(), moved: 0 });
  canvas.setPointerCapture && canvas.setPointerCapture(e.pointerId);
  if (e.pointerType === 'touch' && e.clientX < W * 0.45 && stickId === null && ptrs.size === 1) {
    stickId = e.pointerId; stickO.set(e.clientX, e.clientY); const s = $('stick'); s.style.display = 'block'; s.style.left = e.clientX + 'px'; s.style.top = e.clientY + 'px'; s.firstElementChild.style.transform = '';
  }
  if (ptrs.size === 2) { const [a, b] = [...ptrs.values()]; pinchD = Math.hypot(a.x - b.x, a.y - b.y); }
});
canvas.addEventListener('pointermove', e => {
  const p = ptrs.get(e.pointerId); if (!p) return;
  const dx = e.clientX - p.x, dy = e.clientY - p.y; p.x = e.clientX; p.y = e.clientY; p.moved += Math.abs(dx) + Math.abs(dy);
  if (e.pointerId === stickId) {
    const v = new THREE.Vector2(e.clientX - stickO.x, e.clientY - stickO.y); const len = v.length(), max = 50;
    if (len > max) v.multiplyScalar(max / len); $('stick').firstElementChild.style.transform = `translate(${v.x}px,${v.y}px)`;
    input.stick.set(v.x / max, -v.y / max); if (input.stick.length() < 0.15) input.stick.set(0, 0);
    return;
  }
  if (ptrs.size === 2 && stickId === null) { const [a, b] = [...ptrs.values()]; const nd = Math.hypot(a.x - b.x, a.y - b.y); G.camDist *= pinchD / Math.max(1, nd); pinchD = nd; return; }
  if (p.moved > 6) { G.camYaw -= dx * 0.006; G.camPitch += dy * 0.004; }
});
function endPtr(e) {
  const p = ptrs.get(e.pointerId); if (!p) return; ptrs.delete(e.pointerId);
  if (e.pointerId === stickId) { stickId = null; input.stick.set(0, 0); $('stick').style.display = 'none'; return; }
  if (p.moved < 10 && performance.now() - p.t < 400 && e.type === 'pointerup') tapAt(e.clientX, e.clientY);
}
canvas.addEventListener('pointerup', endPtr); canvas.addEventListener('pointercancel', endPtr);
canvas.addEventListener('wheel', e => { e.preventDefault(); G.camDist *= 1 + Math.sign(e.deltaY) * 0.08; }, { passive: false });
const ray = new THREE.Raycaster();
function tapAt(x, y) {
  if (G.mode !== 'play' || anyOpen()) return;
  let best = null, bd = 60;
  const test = (pos, item) => { if (pos.distanceTo(camera.position) > 90) return; tmpV.copy(pos).project(camera); if (tmpV.z > 1) return; const sx = (tmpV.x * 0.5 + 0.5) * W, sy = (-tmpV.y * 0.5 + 0.5) * H, d = Math.hypot(sx - x, sy - y); if (d < bd) { bd = d; best = item; } };
  for (const id of ORDER) { const c = creatures[id]; if (c.present && c.vis > 0.5 && !c.arrive) test(new V3(c.pos.x, c.pos.y + c.model.headY * 0.5, c.pos.z), { type: 'hello', c }); }
  for (const p of PATCHES) if (!S.restored[p.id] && !p.spreadAnim) test(p.orb.position, { type: 'tend', p });
  for (const id of finds()) test(spotFor(id).clone().setY(spotFor(id).y + 0.3), { type: 'pick', id });
  if (bottle.g.visible) test(bottle.g.position, { type: 'read' });
  placeTaps(test);
  if (best) {
    const near = nearestAction();
    if (near && near.type === best.type && near.c === best.c && near.p === best.p && near.id === best.id) { doAction(near); return; }
    input.pending = best; input.walkTo = best.at ? best.at.clone() : best.c ? best.c.pos.clone() : best.p ? new V3(best.p.x, 0, best.p.z) : best.id ? spotFor(best.id).clone() : bottle.g.position.clone(); return;
  }
  ray.setFromCamera(new THREE.Vector2(x / W * 2 - 1, -(y / H) * 2 + 1), camera);
  const o = ray.ray.origin, d = ray.ray.direction;
  for (let s = 0.5; s < 70; s += 0.35) { const px = o.x + d.x * s, py = o.y + d.y * s, pz = o.z + d.z * s; if (py <= groundH(px, pz)) { input.walkTo = new V3(px, 0, pz); input.pending = null; for (let i = 0; i < 6; i++) glow.emit(px, py + 0.1, pz, Math.cos(i) * 0.6, 0.4, Math.sin(i) * 0.6, C('#fff1c8').multiplyScalar(1.4), 0.12, 0.7); return; } }
}

// buttons
$('act').addEventListener('click', () => doAction(current));
$('hop').addEventListener('click', hop);
$('jb').addEventListener('click', () => open('journal'));
$('wb').addEventListener('click', startWatch);
$('watchpill').addEventListener('click', stopWatch);
$('clock').addEventListener('click', cyclePeek);
$('snd').addEventListener('click', toggleSound);
document.querySelectorAll('[data-close]').forEach(b => b.addEventListener('click', closeAll));
document.querySelectorAll('.sheet').forEach(s => s.addEventListener('click', e => { if (e.target === s) closeAll(); }));
$('cards').addEventListener('click', e => { const b = e.target.closest('.card'); if (b) showDetail(b.dataset.id); });
$('dextra').addEventListener('click', e => { const b = e.target.closest('.chip'); if (!b) return; if (b.dataset.gift) showGift(b.dataset.gift); else showStory($('detail').dataset.id, +b.dataset.story); });
let resetArm = 0;
$('reset').addEventListener('click', () => {
  if (performance.now() - resetArm > 4000) { resetArm = performance.now(); $('reset').textContent = 'Tap again to start fresh'; return; }
  mainState = fresh(); mainState.intro = true; S = mainState; save(); applyState(); renderJournal(); $('reset').textContent = 'Start a fresh reef'; closeAll(); toast('A fresh, pale reef. Off you go.');
});
function cyclePeek() { peekI = (peekI + 1) % PEEKS.length; peekHour = PEEKS[peekI]; toast(peekHour === null ? 'Back to real time' : nightOf(peekHour) ? 'Peeking at night' : peekHour > 17 ? 'Peeking at dusk' : peekHour < 8 ? 'Peeking at morning' : 'Peeking at midday', 1.8); }
const nightOf = h => h < 5.5 || h > 19.5;
function toggleSound() { S.muted = !S.muted; mainState.muted = S.muted; save(); if (AU.master) AU.master.gain.value = S.muted ? 0 : 0.5; $('sndwave').style.opacity = S.muted ? 0 : 1; }
$('dive').addEventListener('click', () => dive(false));
$('watchbtn').addEventListener('click', () => dive(true));

function dive(watching) {
  if (G.mode !== 'title' || !ready) return;
  audioStart();
  G.mode = 'play'; $('title').classList.add('gone'); $('hud').classList.add('on');
  if (watching) { startWatch(); return; }
  applyState(); placeDiverAtHome(); D.mode = 'intro'; D.introT = 0;
  if (!S.intro) { S.intro = true; save(); setTimeoutGame(3.8, () => toast('The reef has gone pale and quiet.', 3.4)); setTimeoutGame(7.6, () => toast('Tend the glowing seeds to bring it back.', 3.6)); }
  else setTimeoutGame(3.5, () => toast(Object.keys(S.restored).length === 6 ? 'Welcome home. The whole reef is glowing.' : 'Welcome back.', 2.6));
}
