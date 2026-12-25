// ---------------------------------------------------------------- the wardrobe view and photo mode
// Both hold the game in their own G.mode ('dress' or 'photo') and frame the diver with their own camera.
// In photo mode: drag or J L I K to look around, pinch, wheel or I K to zoom, two touches or WASD to shift the shot.
const studio = { kind: null, out: 0, yaw: 0, pitch: 0.1, dist: 4, lift: 0, pan: new V3(), h: 0.8, ox: 0, oy: 0, spin: 0, wiggle: 0, pose: 'stand', k: 0, joint: null, frame: 'postcard', rect: { x: 0, y: 0, w: 1, h: 1 }, was: null, busy: false };
const POSES = { // arms: [forward, out] for left and right; legs: forward swing; hips: height; up: drift off the sand
  stand: { n: 'Stand', arms: [0, 0.1, 0, 0.1], legs: [0, 0], hips: 0.52, up: 0 },
  wave: { n: 'Wave', arms: [0, 0.12, 0, 2.35], legs: [0, 0], hips: 0.52, up: 0 },
  cheer: { n: 'Hooray', arms: [0, 2.45, 0, 2.45], legs: [0, 0], hips: 0.52, up: 0 },
  sit: { n: 'Sit', arms: [-0.35, 0.3, -0.35, 0.3], legs: [-1.45, -1.45], hips: 0.17, up: 0, h: 0.75 },
  float: { n: 'Float', arms: [-0.3, 1.25, -0.3, 1.25], legs: [0.5, -0.35], hips: 0.52, up: 0.75, h: 1.4 },
  hide: { n: 'Just the reef', arms: [0, 0.1, 0, 0.1], legs: [0, 0], hips: 0.52, up: 0 },
};
const FRAMES = { postcard: 'Postcard', snap: 'Snapshot', plain: 'Plain' };
const cardUp = () => $('card').classList.contains('on') || $('album').classList.contains('on');

function openStudio(kind) {
  if (G.mode !== 'play' || D.mode !== 'walk' || !D.ground || anyOpen()) return;
  const s = studio;
  if (!s.out) { s.yaw = G.camYaw; s.pitch = G.camPitch; s.dist = G.camDist; s.lift = lerp(2.05, 0, smooth(0.25, 0.9, G.camPitch)); s.h = 1.25; s.ox = s.oy = 0; }
  s.kind = kind; s.out = 0; s.spin = 0; s.pan.set(0, 0, 0); s.joint = null; s.was = [peekI, peekHour];
  s.goal = kind === 'dress' ? { yaw: G.camYaw, pitch: 0.1, dist: 3.5, h: 0.8 } : { yaw: G.camYaw, pitch: 0.12, dist: 4.8, h: 0.95 };
  G.mode = kind; input.k = {}; input.walkTo = input.pending = null; input.stick.set(0, 0); say.t = 0; say.el.classList.remove('on');
  ptrs.clear(); stickId = null; $('stick').style.display = 'none';
  toastT = 0; $('toast').classList.remove('on');
  for (const id of ORDER) marks.s[id].visible = false;
  document.body.classList.add('studio', kind === 'dress' ? 'dressing' : 'shooting');
  if (kind === 'dress') renderRacks(); else { setPose('stand'); showFrame(); }
  layoutStudio(); canvas.focus && canvas.focus({ preventScroll: true });
}
function closeStudio() {
  const s = studio; if (!s.kind) return;
  if (s.kind === 'photo' && !watch.on) [peekI, peekHour] = s.was;
  s.kind = null; s.out = 0.7; G.mode = 'play'; diver.root.visible = true; diver.lampGlow.material.opacity = nightNow * 0.8; touches.clear();
  document.body.classList.remove('studio', 'dressing', 'shooting');
}
// where the shot sits on the screen, clear of the controls
function layoutStudio() {
  const s = studio, box = id => $(id).getBoundingClientRect ? $(id).getBoundingClientRect() : { left: 0, top: H * 0.75, width: W, height: H * 0.25 }, r = s.rect;
  if (s.kind === 'dress') {
    const b = box('dress'); if (b.width > W * 0.8) Object.assign(r, { x: 0, y: 0, w: W, h: b.top }); else Object.assign(r, { x: 0, y: 0, w: b.left, h: H });
    s.goal.dist = clamp(1.75 / (Math.min(r.h, r.w * 1.15) / H * 0.78 * 2 * Math.tan(camera.fov * PI / 360)), 2.4, 6);
  } else if (s.kind === 'photo') {
    const b = box('shotbar'), side = b.width < W * 0.8, pad = 20, x1 = side ? b.left - pad : W - pad, y0 = side ? pad : 74, y1 = side ? H - pad : b.top - pad - (s.frame === 'snap' ? 24 : 0);
    const asp = W > H ? 1.5 : 0.8, left = side ? 70 : pad, w = Math.max(80, Math.min(x1 - left, (y1 - y0) * asp)), h = w / asp;
    Object.assign(r, { w, h, x: left + (x1 - left - w) / 2, y: y0 + (y1 - y0 - h) / 2 });
    Object.assign($('vf').style, { left: r.x + 'px', top: r.y + 'px', width: r.w + 'px', height: r.h + 'px' });
  }
}
addEventListener('resize', () => { if (studio.kind) layoutStudio(); });

// keeps the shot out of the diving bell, the rock walls and the sand
function placeCamera(at) {
  const s = studio, cp = Math.cos(s.pitch), hy = home.g.position.y;
  camera.position.set(at.x + Math.sin(s.yaw) * cp * s.dist, at.y + Math.sin(s.pitch) * s.dist, at.z + Math.cos(s.yaw) * cp * s.dist);
  for (let k = 0.1; k < 1; k += 0.04) { tmpW.lerpVectors(at, camera.position, k); if (tmpW.y < hy + 5 && Math.hypot(tmpW.x - HOME.x, tmpW.z - HOME.z) < lerp(3.9, 2.2, clamp((tmpW.y - hy) / 5, 0, 1))) { camera.position.lerpVectors(at, camera.position, Math.max(0.25, k - 0.06)); break; } }
  const mx = midX(), r = Math.hypot(camera.position.x - mx, camera.position.z); if (r > 36) { camera.position.x = mx + (camera.position.x - mx) * 36 / r; camera.position.z *= 36 / r; }
  camera.position.y = Math.max(camera.position.y, groundH(camera.position.x, camera.position.z) + 0.4);
}
// seagrass between the diver and the lens lies down for the picture, then stands back up
const tufts = { base: null, k: null };
function partGrass(dt, on) {
  const m = grass.instanceMatrix.array, n = grass.count;
  if (!tufts.base) { tufts.base = m.slice(); tufts.k = new Float32Array(n).fill(1); }
  const b = tufts.base, dx = camera.position.x - D.pos.x, dz = camera.position.z - D.pos.z, L = Math.hypot(dx, dz) || 1, far = Math.min(L, 4.5), show = on && diver.root.visible; let moved = false;
  for (let i = 0; i < n; i++) {
    const q = i * 16, x = b[q + 12] - D.pos.x, z = b[q + 14] - D.pos.z, along = clamp((x * dx + z * dz) / L, 0, far), off = Math.hypot(x - dx / L * along, z - dz / L * along), want = show && off < 0.85 - along * 0.07 ? 0.12 : 1;
    if (Math.abs(tufts.k[i] - want) < 0.004) continue;
    const f = tufts.k[i] = dt ? damp(tufts.k[i], want, 9, dt) : want; for (let c = 4; c < 7; c++) m[q + c] = b[q + c] * f; moved = true;
  }
  if (moved) grass.instanceMatrix.needsUpdate = true;
}
// points the camera's window so (x, y, w, h) of the screen fills the picture; the light shafts follow it
function aimWindow(x, y, w, h) {
  camera.setViewOffset(W, H, x, y, w, h); followCamera();
  if (!shafts) return;
  const u = shafts.uniforms.uSun.value; u.set((u.x * W - x) / w, (u.y * H - (H - y - h)) / h); shafts.uniforms.uAsp.value = w / h;
}
function studioCamera(dt, t) { // returns true while it has the camera
  const s = studio;
  outfitTick(dt);
  if (!s.kind) {
    if (s.out <= 0) return false;
    s.out -= dt; if (s.out <= 0) { partGrass(0, false); camera.clearViewOffset(); G.camClear = 1; return false; }
  }
  const out = !s.kind, k = out ? 8 : 5, g = out ? { yaw: G.camYaw, pitch: G.camPitch, dist: G.camDist, h: 1.25 } : s.goal, r = s.rect;
  if (!out && !cardUp()) {
    const key = input.k, turn = s.kind === 'dress' ? 'spin' : 'yaw', tgt = s.kind === 'dress' ? s : g;
    if (key.KeyJ) tgt[turn] += dt * 1.8; if (key.KeyL) tgt[turn] -= dt * 1.8;
    if (key.KeyI) { g.pitch -= dt * 0.6; g.dist -= dt * 2.5; } if (key.KeyK) { g.pitch += dt * 0.6; g.dist += dt * 2.5; }
    if (s.kind === 'photo') shiftShot(((key.KeyD || key.ArrowRight ? 1 : 0) - (key.KeyA || key.ArrowLeft ? 1 : 0)) * dt * 3, 0, ((key.KeyW || key.ArrowUp ? 1 : 0) - (key.KeyS || key.ArrowDown ? 1 : 0)) * dt * 3);
  }
  if (!out) { g.pitch = clamp(g.pitch, s.kind === 'dress' ? 0 : -0.6, 1.2); g.dist = clamp(g.dist, 1.8, 16); }
  s.yaw = dampAng(s.yaw, g.yaw, k, dt); s.pitch = damp(s.pitch, g.pitch, k, dt); s.dist = damp(s.dist, g.dist, k, dt); s.h = damp(s.h, g.h, k, dt);
  s.lift = damp(s.lift, out ? lerp(2.05, 0, smooth(0.25, 0.9, G.camPitch)) : Math.max(0, 0.1 - s.pitch) * s.dist * 0.75, k, dt); // tilting right down looks up towards the light
  s.ox = damp(s.ox, out ? 0 : W / 2 - r.x - r.w / 2, k, dt); s.oy = damp(s.oy, out ? 0 : H / 2 - r.y - r.h / 2, k, dt);
  if (out) s.pan.multiplyScalar(Math.exp(-8 * dt));
  tmpV.set(D.pos.x, D.pos.y + 1.25, D.pos.z); G.camTarget.lerp(tmpV, 1 - Math.exp(-6 * dt));
  const at = new V3(D.pos.x + s.pan.x, 0, D.pos.z + s.pan.z); at.y = lerp(D.pos.y, groundH(at.x, at.z), smooth(0, 1.5, Math.hypot(s.pan.x, s.pan.z))) + s.h + s.pan.y;
  placeCamera(at); at.y += s.lift; camera.lookAt(at);
  if (!out) { poseDiver(dt, t); fill.position.lerp(at, 0.2); }
  partGrass(dt, !out); aimWindow(s.ox, s.oy, W, H);
  return true;
}
function shiftShot(side, up, ahead) {
  const p = studio.pan, y = studio.yaw; p.x += Math.cos(y) * side - Math.sin(y) * ahead; p.z += -Math.sin(y) * side - Math.cos(y) * ahead; p.y = clamp(p.y + up, -0.7, 5);
  const d = Math.hypot(p.x, p.z), max = 10; if (d > max) { p.x *= max / d; p.z *= max / d; }
}
// diverTick has already stood the diver up this frame; ease from there into the pose
function poseDiver(dt, t) {
  const s = studio, p = POSES[s.kind === 'dress' ? 'stand' : s.pose];
  D.yaw = dampAng(D.yaw, Math.atan2(camera.position.x - D.pos.x, camera.position.z - D.pos.z) + s.spin, 7, dt); diver.root.rotation.y = D.yaw;
  const want = [...p.arms, ...p.legs, p.hips, p.up]; if (!s.joint) s.joint = [0, 0.08, 0, 0.08, 0, 0, 0.52, 0];
  const j = s.joint; want.forEach((v, i) => { j[i] = damp(j[i], v, 8, dt); });
  const wv = s.pose === 'wave' && s.kind === 'photo' ? Math.sin(t * 7) * 0.22 : 0, ch = s.pose === 'cheer' && s.kind === 'photo' ? Math.sin(t * 8) * 0.08 : 0, fl = j[7] / 0.75;
  s.wiggle = Math.max(0, s.wiggle - dt * 1.6); const wig = Math.sin(s.wiggle * 14) * s.wiggle * 0.12;
  diver.arms[0].rotation.set(j[0], 0, -j[1] - ch - fl * Math.sin(t * 1.6) * 0.15 - Math.abs(wig) * 3); diver.arms[1].rotation.set(j[2], 0, j[3] + wv + ch + fl * Math.sin(t * 1.6) * 0.15 + Math.abs(wig) * 3);
  diver.legs[0].rotation.x = j[4] + fl * Math.sin(t * 1.9) * 0.25; diver.legs[1].rotation.x = j[5] - fl * Math.sin(t * 1.9) * 0.25;
  diver.hips.position.y = j[6] + Math.sin(t * 2) * 0.01 + Math.abs(wig) * 0.4; diver.root.position.y = D.pos.y + j[7] + fl * Math.sin(t * 1.1) * 0.08;
  diver.body.rotation.x = fl * 0.15; diver.head.rotation.z = Math.sin(t * 0.9) * 0.05 + wig; diver.head.rotation.x = clamp(-s.pitch * 0.45, -0.45, 0.1) + Math.sin(t * 1.3) * 0.02;
  diver.lampGlow.material.opacity = nightNow * 0.12; // the lamp turns down so the face shows
  diver.root.visible = s.kind === 'dress' || s.pose !== 'hide';
}
function setPose(id) { studio.pose = id; studio.goal.h = POSES[id].h ?? 0.95; $('poses').innerHTML = Object.entries(POSES).map(([k, p]) => `<button data-id="${k}" aria-pressed="${k === id}">${p.n}</button>`).join(''); }
function showFrame() { $('vf').className = studio.frame; $('frames').innerHTML = Object.entries(FRAMES).map(([k, n]) => `<button data-id="${k}" aria-pressed="${k === studio.frame}">${n}</button>`).join(''); }

// ---- taking the picture
function takeShot() { // draws the framed part of the view at full size, off to one side, and puts everything back
  const { rect: r, ox, oy } = studio, w = r.w > r.h ? (PHONE ? 1350 : 1650) : (PHONE ? 1080 : 1200), h = Math.round(w * r.h / r.w), bloomWas = bloom.enabled, dprWas = pixelRatio;
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
  try {
    pixelRatio = 1; bloom.enabled = true;
    renderer.setPixelRatio(1); renderer.setSize(w, h, false); composer.setPixelRatio(1); composer.setSize(w, h);
    const sc = H * (h / r.h) / (2 * Math.tan(camera.fov * PI / 360)); for (const p of [glow, puffs, hearts, bubbles]) p.mat.uniforms.uScale.value = sc; snowM.uniforms.uScale.value = sc;
    aimWindow(ox + r.x, oy + r.y, r.w, r.h);
    composer.render(0); cv.getContext('2d').drawImage(canvas, 0, 0, w, h);
  } finally {
    pixelRatio = dprWas; bloom.enabled = bloomWas; resize(); aimWindow(ox, oy, W, H); composer.render(0);
  }
  return cv;
}
function placeName() {
  if (place.at === 'town') return 'Tidewick';
  const x = D.pos.x + studio.pan.x, z = D.pos.z + studio.pan.z, spots = [...PATCHES.map(p => [p.name, p.x, p.z, 7]), ['The kelp grove', 15, 15, 5], ['Home sweet home', HOME.x, HOME.z, 7]];
  const near = spots.map(([n, a, b, r]) => [n, Math.hypot(x - a, z - b) / r]).sort((a, b) => a[1] - b[1])[0];
  return near[1] < 1 ? near[0] : 'The reef';
}
// a stamp with the diver's own helmet on it
function drawStamp(g, x, y, s) {
  const paint = HELMETS[look.helmet][1], w = s, h = s * 1.2; g.save(); g.translate(x, y); g.rotate(0.05);
  g.shadowColor = 'rgba(40,30,10,.35)'; g.shadowBlur = s * 0.06; g.shadowOffsetY = s * 0.02; g.fillStyle = '#fffaf0'; g.beginPath(); g.rect(-w / 2, -h / 2, w, h);
  g.fill(); g.shadowColor = 'transparent';
  g.globalCompositeOperation = 'source-over'; g.fillStyle = '#e9dfc8'; const n = 9, m = 11;
  for (let i = 0; i <= n; i++) for (const e of [-1, 1]) { g.beginPath(); g.arc(-w / 2 + w * i / n, e * h / 2, s * 0.028, 0, TAU); g.fill(); }
  for (let i = 1; i < m; i++) for (const e of [-1, 1]) { g.beginPath(); g.arc(e * w / 2, -h / 2 + h * i / m, s * 0.028, 0, TAU); g.fill(); }
  const iw = w * 0.82, ih = h * 0.84, sky = g.createLinearGradient(0, -ih / 2, 0, ih / 2); sky.addColorStop(0, '#9be8f2'); sky.addColorStop(1, '#2b8fb0'); g.fillStyle = sky; g.beginPath(); g.rect(-iw / 2, -ih / 2, iw, ih); g.fill(); g.clip();
  g.fillStyle = SUITS[look.suit][1]; g.beginPath(); g.ellipse(0, ih * 0.52, s * 0.3, s * 0.26, 0, 0, TAU); g.fill();
  const R = s * 0.27, cy = -s * 0.02; const ball = g.createRadialGradient(-R * 0.4, cy - R * 0.5, R * 0.1, 0, cy, R); ball.addColorStop(0, '#fff'); ball.addColorStop(0.35, paint); ball.addColorStop(1, paint);
  g.fillStyle = ball; g.beginPath(); g.arc(0, cy, R, 0, TAU); g.fill();
  g.fillStyle = '#e0a94c'; g.beginPath(); g.arc(0, cy + R * 0.08, R * 0.68, 0, TAU); g.fill(); g.fillStyle = '#f6c9a6'; g.beginPath(); g.arc(0, cy + R * 0.08, R * 0.54, 0, TAU); g.fill();
  g.fillStyle = '#6b3f2a'; g.beginPath(); g.ellipse(0, cy - R * 0.34, R * 0.36, R * 0.13, 0, 0, TAU); g.fill();
  g.fillStyle = '#22222a'; for (const e of [-1, 1]) { g.beginPath(); g.arc(e * R * 0.2, cy + R * 0.08, R * 0.07, 0, TAU); g.fill(); }
  g.fillStyle = '#ff9aa4'; for (const e of [-1, 1]) { g.beginPath(); g.ellipse(e * R * 0.34, cy + R * 0.24, R * 0.08, R * 0.05, 0, 0, TAU); g.fill(); }
  g.strokeStyle = '#6b2633'; g.lineWidth = R * 0.05; g.lineCap = 'round'; g.beginPath(); g.arc(0, cy + R * 0.2, R * 0.12, 0.3, PI - 0.3); g.stroke();
  g.restore();
}
function drawPostmark(g, x, y, s, date) {
  g.save(); g.translate(x, y); g.rotate(-0.16); g.strokeStyle = g.fillStyle = 'rgba(255,248,234,.92)'; g.lineWidth = s * 0.022; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.beginPath(); g.arc(0, 0, s * 0.5, 0, TAU); g.stroke(); g.beginPath(); g.arc(0, 0, s * 0.42, 0, TAU); g.lineWidth = s * 0.012; g.stroke(); g.lineWidth = s * 0.022;
  g.font = `600 ${s * 0.15}px Fredoka, sans-serif`; g.fillText(date[0], 0, -s * 0.12); g.fillText(date[1], 0, s * 0.06); g.font = `500 ${s * 0.1}px Fredoka, sans-serif`; g.fillText('WEEFLING', 0, s * 0.24);
  g.strokeStyle = 'rgba(34,54,72,.55)'; for (let i = 0; i < 3; i++) { g.beginPath(); for (let k = 0; k <= 13; k++) { const px = s * (0.56 + k * 0.035), py = s * (0.12 + i * 0.12) + Math.sin(k * 0.8) * s * 0.03; k ? g.lineTo(px, py) : g.moveTo(px, py); } g.stroke(); }
  g.restore();
}
async function makeCard(shot, frame, place, night) {
  if (frame === 'plain') return shot;
  try { await Promise.all(['600 40px Fredoka', '700 40px Fredoka', '40px "Patrick Hand"'].map(f => document.fonts.load(f))); } catch (e) {} // the card still works in a plainer hand
  const w = shot.width, h = shot.height, L = Math.max(w, h), m = Math.round(L * 0.035), foot = frame === 'snap' ? Math.round(L * 0.1) : m, d = new Date();
  const cv = document.createElement('canvas'); cv.width = w + m * 2; cv.height = h + m + foot; const g = cv.getContext('2d');
  g.fillStyle = frame === 'snap' ? '#ffffff' : '#fff8ea'; g.fillRect(0, 0, cv.width, cv.height); g.drawImage(shot, m, m);
  const day = d.toLocaleDateString('en-AU', { day: 'numeric', month: 'long', year: 'numeric' });
  if (frame === 'snap') { g.fillStyle = '#2b4b57'; g.font = `${L * 0.05}px "Patrick Hand", cursive`; g.textBaseline = 'middle'; g.textAlign = 'left'; g.fillText(place + (night ? ' by moonlight' : ''), m * 1.4, m + h + foot / 2); g.textAlign = 'right'; g.font = `${L * 0.034}px "Patrick Hand", cursive`; g.fillStyle = '#7f949c'; g.fillText(day, m + w - m * 0.4, m + h + foot / 2); return cv; }
  const shade = g.createLinearGradient(0, m + h * 0.66, 0, m + h); shade.addColorStop(0, 'rgba(4,24,38,0)'); shade.addColorStop(1, 'rgba(4,24,38,.5)'); g.fillStyle = shade; g.fillRect(m, m + h * 0.66, w, h * 0.34);
  let size = L * 0.095; g.font = `700 ${size}px Fredoka, sans-serif`; size *= Math.min(1, w * 0.88 / g.measureText(place).width); g.font = `700 ${size}px Fredoka, sans-serif`;
  const x = m + w * 0.045, y = m + h - w * 0.05; g.textBaseline = 'alphabetic'; g.fillStyle = '#e7a94e'; g.fillText(place, x, y + size * 0.05); g.fillStyle = '#fff6e2'; g.fillText(place, x, y);
  g.font = `${L * 0.042}px "Patrick Hand", cursive`; g.fillText(night ? 'Moonlit greetings from' : 'Greetings from', x + size * 0.03, y - size * 0.92);
  const st = L * 0.12; drawStamp(g, m + w - st * 0.72, m + st * 0.82, st); drawPostmark(g, m + w - st * 1.72, m + st * 0.92, st * 0.9, [d.getDate() + ' ' + d.toLocaleDateString('en-AU', { month: 'short' }).toUpperCase().slice(0, 3), String(d.getFullYear())]);
  return cv;
}
async function snap() {
  if (studio.kind !== 'photo' || studio.busy || cardUp() || !composer) return;
  studio.busy = true;
  try {
    const shot = takeShot(), sh = $('shoot'); sh.classList.remove('flash'); void sh.offsetWidth; sh.classList.add('flash');
    if (AU.on) { const n = AU.ctx.currentTime; note(1500, n, 0.05, 0.06, 'square'); note(900, n + 0.07, 0.06, 0.05, 'square'); }
    for (const id of ORDER) { const c = creatures[id]; if (S.friends[id] && c.pos.distanceTo(D.pos) < 7) c.happy = 1.4; } // friends nearby love a photo
    const cv = await makeCard(shot, studio.frame, placeName(), nightNow > 0.5);
    const blob = await new Promise((ok, no) => cv.toBlob(b => b ? ok(b) : no(new Error('no picture')), 'image/jpeg', 0.9));
    const card = { at: Date.now(), blob, name: placeName() }; const kept = await album.add(card); showCard(card); if (!kept) toast('This browser can’t keep an album, so save the ones you love.', 4.5);
  } catch (e) { console.warn('photo', e); toast('That one didn’t come out. Try again?'); }
  studio.busy = false;
}

// ---- the album, kept in this browser
const album = {
  db: null, list: [], ready: null,
  open() {
    return this.ready ||= new Promise(ok => {
      try {
        const q = indexedDB.open('weefling-album', 1); q.onupgradeneeded = () => q.result.createObjectStore('cards', { keyPath: 'at' }); q.onerror = q.onblocked = () => ok();
        q.onsuccess = () => { this.db = q.result; const all = this.db.transaction('cards').objectStore('cards').getAll(); all.onsuccess = () => { this.list = [...all.result, ...this.list]; ok(); }; all.onerror = () => ok(); };
      } catch (e) { ok(); }
    });
  },
  write(fn) { return new Promise(ok => { if (!this.db) return ok(false); try { const tx = this.db.transaction('cards', 'readwrite'); fn(tx.objectStore('cards')); tx.oncomplete = () => ok(true); tx.onerror = tx.onabort = () => ok(false); } catch (e) { ok(false); } }); },
  async add(c) { await this.open(); this.list.push(c); const ok = await this.write(s => s.put({ at: c.at, blob: c.blob, name: c.name })); this.thumb(); return ok; },
  async remove(c) { this.list = this.list.filter(o => o !== c); if (c.url) URL.revokeObjectURL(c.url); await this.write(s => s.delete(c.at)); this.thumb(); },
  url(c) { return c.url ||= URL.createObjectURL(c.blob); },
  thumb() { const c = this.list[this.list.length - 1]; $('albumb').innerHTML = c ? `<img src="${this.url(c)}" alt="">` : '<svg viewBox="0 0 24 24"><rect x="4" y="5" width="16" height="14" rx="2"/><path d="M4 16l5-5 4 4 2-2 5 5"/></svg>'; },
};
function renderAlbum() {
  const l = album.list; $('albumsub').textContent = l.length ? l.length + (l.length === 1 ? ' postcard' : ' postcards') + ', kept in this browser' : 'No postcards yet. Take one and it lands here.';
  $('snaps').innerHTML = l.map((c, i) => `<button data-i="${i}" aria-label="${c.name}, ${new Date(c.at).toLocaleDateString('en-AU')}"><img src="${album.url(c)}" alt="" loading="lazy"></button>`).reverse().join('');
}
let shown = null, binArm = 0;
const fileOf = c => new File([c.blob], 'weefling-' + new Date(c.at).toLocaleDateString('en-CA') + '-' + (c.at % 100000) + '.jpg', { type: 'image/jpeg' });
function showCard(c) {
  shown = c; binArm = 0; $('cardbin').textContent = 'Remove'; $('cardimg').src = album.url(c); $('cardimg').alt = 'Postcard: ' + c.name;
  let can = false; try { can = !!navigator.canShare && navigator.canShare({ files: [fileOf(c)] }); } catch (e) {} $('cardshare').style.display = can ? '' : 'none';
  $('card').classList.add('on');
}
function closeCard() { $('card').classList.remove('on'); shown = null; if ($('album').classList.contains('on')) renderAlbum(); }
$('cardok').addEventListener('click', closeCard);
$('cardimg').addEventListener('click', closeCard);
$('cardsave').addEventListener('click', () => { const a = document.createElement('a'); a.href = album.url(shown); a.download = fileOf(shown).name; a.click(); });
$('cardshare').addEventListener('click', () => { navigator.share({ files: [fileOf(shown)] }).catch(() => {}); });
$('cardbin').addEventListener('click', async () => {
  if (performance.now() - binArm > 4000) { binArm = performance.now(); $('cardbin').textContent = 'Tap again'; return; }
  await album.remove(shown); closeCard();
});
$('albumb').addEventListener('click', async () => { await album.open(); renderAlbum(); $('album').classList.add('on'); });
$('albumx').addEventListener('click', () => $('album').classList.remove('on'));
$('album').addEventListener('click', e => { if (e.target === $('album')) $('album').classList.remove('on'); });
$('snaps').addEventListener('click', e => { const b = e.target.closest('button'); if (b) showCard(album.list[+b.dataset.i]); });

// ---- buttons, keys and touch
$('dressb').addEventListener('click', () => openStudio('dress'));
$('photob').addEventListener('click', () => { openStudio('photo'); album.open().then(() => album.thumb()); });
$('dressdone').addEventListener('click', closeStudio);
$('dressphoto').addEventListener('click', () => { closeStudio(); $('photob').click(); });
$('shotx').addEventListener('click', closeStudio);
$('shutter').addEventListener('click', snap);
$('lightb').addEventListener('click', () => { if (watch.on) { const h = PEEKS.slice(1), i = h.findIndex(v => Math.abs(v - watch.hour) < 0.1); watch.hour = h[(i + 1) % h.length]; } else cyclePeek(); });
$('poses').addEventListener('click', e => { const b = e.target.closest('button'); if (b) setPose(b.dataset.id); });
$('frames').addEventListener('click', e => { const b = e.target.closest('button'); if (b) { studio.frame = b.dataset.id; showFrame(); layoutStudio(); } });
// These listen first, so the game's own keys and taps rest while the wardrobe or camera is out.
addEventListener('keydown', e => {
  const s = studio;
  if (!s.kind) {
    if (G.mode !== 'play' || anyOpen() || (e.code !== 'KeyO' && e.code !== 'KeyP')) return;
    e.stopImmediatePropagation(); if (e.code === 'KeyO') openStudio('dress'); else $('photob').click(); return;
  }
  e.stopImmediatePropagation();
  if ($('card').classList.contains('on')) { if (e.code === 'Escape') closeCard(); return; }
  if ($('album').classList.contains('on')) { if (e.code === 'Escape') $('album').classList.remove('on'); return; }
  if (e.code === 'Escape' || (s.kind === 'dress' && e.code === 'KeyO')) { closeStudio(); return; }
  if (s.kind === 'dress' && e.code === 'KeyP') { $('dressphoto').click(); return; }
  if (s.kind === 'photo' && !e.repeat && (e.code === 'KeyP' || ((e.code === 'Space' || e.code === 'Enter') && !(e.target && e.target.tagName === 'BUTTON')))) { e.preventDefault(); snap(); return; }
  if (s.kind === 'photo' && e.code === 'KeyT') { $('lightb').click(); return; }
  if (e.code === 'KeyM') { toggleSound(); return; }
  input.k[e.code] = true; if (e.code.startsWith('Arrow') && s.kind === 'photo') e.preventDefault();
}, true);
const touches = new Map();
addEventListener('pointerdown', e => {
  if (!studio.kind || e.target !== canvas) return; e.stopImmediatePropagation(); touches.set(e.pointerId, { x: e.clientX, y: e.clientY }); canvas.setPointerCapture(e.pointerId);
}, true);
addEventListener('pointermove', e => {
  const f = touches.get(e.pointerId); if (!studio.kind || !f) return; e.stopImmediatePropagation();
  const dx = e.clientX - f.x, dy = e.clientY - f.y, g = studio.goal;
  if (touches.size >= 2) {
    const o = [...touches.entries()].find(([id]) => id !== e.pointerId)[1], was = Math.hypot(f.x - o.x, f.y - o.y); g.dist *= was / Math.max(1, Math.hypot(e.clientX - o.x, e.clientY - o.y));
    if (studio.kind === 'photo') { const k = studio.dist * Math.tan(camera.fov * PI / 360) * 2 / H / 2; shiftShot(-dx * k, dy * k, 0); } // each finger moves the shot half way
  } else if (studio.kind === 'dress') { studio.spin += dx * 0.012; g.pitch += dy * 0.003; } else { g.yaw -= dx * 0.006; g.pitch += dy * 0.004; }
  f.x = e.clientX; f.y = e.clientY;
}, true);
for (const k of ['pointerup', 'pointercancel']) addEventListener(k, e => { if (touches.delete(e.pointerId)) e.stopImmediatePropagation(); }, true);
addEventListener('wheel', e => { if (!studio.kind || e.target !== canvas) return; e.preventDefault(); e.stopImmediatePropagation(); studio.goal.dist *= 1 + Math.sign(e.deltaY) * 0.08; }, { capture: true, passive: false });
