// ---------------------------------------------------------------- the diver controller
const fwd = new V3(), right = new V3(), mv = new V3();
function resolveCollisions(p) {
  for (const c of colliders) { const dx = p.x - c.x, dz = p.z - c.z, d = Math.hypot(dx, dz), r = c.r + 0.35; if (d < r && d > 1e-4) { p.x = c.x + dx / d * r; p.z = c.z + dz / d * r; } }
  const mx = midX(), rr = Math.hypot(p.x - mx, p.z); if (rr > WORLD_R) { p.x = mx + (p.x - mx) * WORLD_R / rr; p.z *= WORLD_R / rr; }
}
function diverTick(dt, t) {
  let ix = 0, iz = 0;
  const playing = G.mode === 'play' && !anyOpen();
  if (playing && !watch.on && !DECO.on) {
    if (input.k.KeyW || input.k.ArrowUp) iz += 1; if (input.k.KeyS || input.k.ArrowDown) iz -= 1;
    if (input.k.KeyA || input.k.ArrowLeft) ix -= 1; if (input.k.KeyD || input.k.ArrowRight) ix += 1;
    ix += input.stick.x; iz += input.stick.y;
    if (ix || iz) { input.walkTo = null; input.pending = null; }
  }
  if (watch.on) { ix = input.ai.x; iz = input.ai.y; }
  fwd.set(-Math.sin(G.camYaw), 0, -Math.cos(G.camYaw)); right.set(-fwd.z, 0, fwd.x);
  mv.set(0, 0, 0).addScaledVector(fwd, iz).addScaledVector(right, ix);
  if (input.walkTo && D.mode === 'walk') {
    tmpW.set(input.walkTo.x - D.pos.x, 0, input.walkTo.z - D.pos.z); const d = tmpW.length();
    if (input.pending) { const pa = input.pending; const near = nearestAction(); if (near && near.type === pa.type && (near.c === pa.c && near.p === pa.p && near.id === pa.id)) { doAction(near); } else if (pa.c) { input.walkTo.copy(pa.c.pos); } }
    if (d < 0.35) input.walkTo = null; else mv.copy(tmpW).multiplyScalar(1 / d * Math.min(1, d));
  }
  if (mv.length() > 1) mv.normalize();
  if (D.mode !== 'walk' || G.mode !== 'play' && !watch.on) mv.set(0, 0, 0);
  const SPEED = 3.3;
  D.vel.x = damp(D.vel.x, mv.x * SPEED, 6, dt); D.vel.z = damp(D.vel.z, mv.z * SPEED, 6, dt);
  D.speed = Math.hypot(D.vel.x, D.vel.z);
  D.pos.x += D.vel.x * dt; D.pos.z += D.vel.z * dt; resolveCollisions(D.pos);
  if (D.speed > 0.3) D.yaw = dampAng(D.yaw, Math.atan2(D.vel.x, D.vel.z), 8, dt);
  D.still = D.speed < 0.25 && D.ground ? D.still + dt : 0;
  const gh = groundH(D.pos.x, D.pos.z);
  if (D.mode === 'intro') { D.introT += dt; const k = clamp(D.introT / 3.6, 0, 1); D.pos.y = gh + 9 * (1 - easeOutCubic(k)); D.vy = 0; if (k >= 1) { D.mode = 'walk'; landPuff(); } }
  else {
    D.vy -= 6.5 * dt; D.pos.y += D.vy * dt;
    if (D.pos.y <= gh) { if (!D.ground && D.vy < -1.5) landPuff(); D.pos.y = gh; D.vy = 0; D.ground = true; } else D.ground = D.pos.y - gh < 0.02;
  }
  // animation
  const walk = clamp(D.speed / SPEED, 0, 1);
  D.walkPh += dt * (3 + D.speed * 2.4);
  const sw = Math.sin(D.walkPh) * walk;
  const air = D.ground ? 0 : 1;
  diver.legs[0].rotation.x = sw * 0.7 - air * 0.5; diver.legs[1].rotation.x = -sw * 0.7 - air * 0.2;
  diver.arms[0].rotation.x = -sw * 0.55 - air * 0.6; diver.arms[1].rotation.x = sw * 0.55 - air * 0.6;
  diver.arms[0].rotation.z = -0.08 - air * 0.4; diver.arms[1].rotation.z = 0.08 + air * 0.4;
  diver.hips.position.y = 0.52 + Math.abs(Math.sin(D.walkPh)) * 0.06 * walk + Math.sin(t * 2) * 0.01;
  diver.body.rotation.x = walk * 0.12;
  diver.head.rotation.z = Math.sin(D.walkPh * 0.5) * 0.04 * walk; diver.head.rotation.x = Math.sin(t * 1.3) * 0.03;
  if (D.mode === 'tend') { const k = Math.min(1, D.modeT * 3); diver.arms.forEach((a, i) => { a.rotation.x = lerp(a.rotation.x, -1.35 + Math.sin(t * 6 + i) * 0.08, k); a.rotation.z = (i ? 1 : -1) * -0.25 * k; }); diver.hips.position.y = 0.52 - 0.1 * k; diver.head.rotation.x = 0.2 * k; }
  if (D.wave > 0) { D.wave -= dt; const k = Math.min(1, D.wave * 3); diver.arms[1].rotation.x = lerp(diver.arms[1].rotation.x, -2.6, k); diver.arms[1].rotation.z = lerp(diver.arms[1].rotation.z, 0.3 + Math.sin(t * 14) * 0.35, k); }
  diver.root.position.copy(D.pos); diver.root.rotation.y = D.yaw;
  // breathing bubbles from the valve
  D.breath -= dt;
  if (D.breath <= 0) { D.breath = 2.2 + Math.random() * 1.2; const vp = diver.valveLocal.clone().multiplyScalar(0.78).applyAxisAngle(UP, D.yaw).add(D.pos); for (let i = 0; i < 4 + Math.random() * 4; i++) setTimeoutGame(i * 0.09, () => bubbles.emit(vp.x + (Math.random() - 0.5) * 0.1, vp.y, vp.z + (Math.random() - 0.5) * 0.1, (Math.random() - 0.5) * 0.3, 0.6, (Math.random() - 0.5) * 0.3, WHITE, 0.08 + Math.random() * 0.1, 3.5, 1)); if (Math.random() < 0.5) sfx('bubble'); }
  // night plankton sparkles around the boots
  if (nightNow > 0.4 && D.speed > 0.5 && D.ground && Math.random() < dt * 30 * nightNow) { const a = Math.random() * TAU; glow.emit(D.pos.x + Math.cos(a) * 0.4, D.pos.y + 0.05, D.pos.z + Math.sin(a) * 0.4, Math.cos(a) * 0.4, 0.3 + Math.random() * 0.4, Math.sin(a) * 0.4, C(Math.random() < 0.5 ? '#5ff7e0' : '#7fb8ff').multiplyScalar(2.2), 0.1, 1.3); }
  if (D.speed > 0.8 && D.ground && Math.sin(D.walkPh) * Math.sin(D.lastFoot) < 0) puffs.emit(D.pos.x, D.pos.y + 0.05, D.pos.z, (Math.random() - 0.5) * 0.3, 0.2, (Math.random() - 0.5) * 0.3, C('#efe1c1'), 0.35, 0.9, 3);
  D.lastFoot = D.walkPh;
}
function landPuff() { for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; puffs.emit(D.pos.x + Math.cos(a) * 0.3, D.pos.y + 0.05, D.pos.z + Math.sin(a) * 0.3, Math.cos(a) * 1.2, 0.3, Math.sin(a) * 1.2, C('#efe1c1'), 0.45, 1.3, 3); } }
function hop() { if (D.mode !== 'walk' || !D.ground) return; D.vy = 4.3; D.ground = false; D.pos.y += 0.02; sfx('hop'); }
const timers = [];
function setTimeoutGame(delay, fn) { timers.push({ t: G.t + delay, fn }); }
