// ---------------------------------------------------------------- creature behaviour
const tmpV = new V3(), tmpW = new V3();
function steer(c, target, speed, dt, k = 1.6) {
  tmpV.subVectors(target, c.pos); const d = tmpV.length();
  if (d > 0.001) tmpV.multiplyScalar(Math.min(speed, d * 1.2) / d); else tmpV.set(0, 0, 0);
  c.vel.lerp(tmpV, 1 - Math.exp(-k * dt)); c.pos.addScaledVector(c.vel, dt);
  const hs = Math.hypot(c.vel.x, c.vel.z); if (hs > 0.05) c.yaw = dampAng(c.yaw, Math.atan2(c.vel.x, c.vel.z), 4, dt);
  return d;
}
function wanderTarget(c, rad, y) { const a = Math.random() * TAU, r = Math.sqrt(Math.random()) * rad, x = c.h.x + Math.cos(a) * r, z = c.h.z + Math.sin(a) * r; c.target.set(x, y === undefined ? groundH(x, z) : groundH(x, z) + y, z); }
function faceDiver(c, dt) { c.yaw = dampAng(c.yaw, Math.atan2(D.pos.x - c.pos.x, D.pos.z - c.pos.z), 3, dt); }
function creatureTick(c, dt, t) {
  const h = c.h, id = c.id;
  const targetVis = c.present ? (h.night ? smooth(0.45, 0.7, nightNow) : 1) : 0;
  c.vis = damp(c.vis, targetVis, 1.5, dt);
  c.model.root.visible = c.vis > 0.02;
  if (!c.model.root.visible) return;
  c.happy = Math.max(0, c.happy - dt * 0.6);
  const dd = Math.hypot(D.pos.x - c.pos.x, D.pos.z - c.pos.z);
  let moving = 0;
  if (c.arrive) {
    const a = c.arrive; a.t += dt / 7; const k = easeOutCubic(Math.min(1, a.t)), u = 1 - k;
    const nx = u * u * a.from.x + 2 * u * k * a.mid.x + k * k * a.to.x, ny = u * u * a.from.y + 2 * u * k * a.mid.y + k * k * a.to.y, nz = u * u * a.from.z + 2 * u * k * a.mid.z + k * k * a.to.z;
    tmpW.set(nx - c.pos.x, 0, nz - c.pos.z); if (tmpW.lengthSq() > 1e-6) c.yaw = dampAng(c.yaw, Math.atan2(tmpW.x, tmpW.z), 5, dt);
    c.pos.set(nx, ny, nz); moving = 1;
    if (Math.random() < 0.3) glow.emit(c.pos.x, c.pos.y + 0.3, c.pos.z, 0, 0.2, 0, C('#fff2c4').multiplyScalar(1.3), 0.1, 1.0);
    if (a.t >= 1) { c.arrive = null; c.target.copy(c.pos); sfx('home'); if (h.need) toast('Someone new has turned up ' + h.where + '.', 4.5); else toast(LINES[id].name + ' came home.'); }
  } else {
    c.timer -= dt;
    if (NEW_TICK[id]) moving = NEW_TICK[id](c, dt, t, dd); // in 12b-newcomers.js
    else if (id === 'shelby' || id === 'frill') {
      if (c.timer <= 0) { wanderTarget(c, h.r); c.timer = id === 'frill' ? 7 + Math.random() * 6 : 2.5 + Math.random() * 3.5; }
      const sp = id === 'frill' ? 0.12 : (c.timer > 1 ? 0.55 : 0);
      const d = steer(c, c.target, sp, dt, 3); c.pos.y = groundH(c.pos.x, c.pos.z) + 0.02; moving = d > 0.1 && sp > 0 ? 1 : 0;
      if (id === 'shelby' && moving) c.yaw = dampAng(c.yaw, Math.atan2(c.vel.x, c.vel.z) - PI / 2, 4, dt);
      if (dd < 3 && S.friends[id] && !moving) faceDiver(c, dt);
    } else if (id === 'inky') {
      if (c.timer <= 0) { wanderTarget(c, h.r); c.timer = 6 + Math.random() * 6; }
      const d = steer(c, c.target, 0.25, dt, 2); c.pos.y = groundH(c.pos.x, c.pos.z) + 0.02; moving = d > 0.2 ? 1 : 0;
      const shy = !S.friends[id] && dd < 6 ? 1 : 0; c.camo = damp(c.camo, shy, 1.2, dt);
      const pink = C('#e8708f'), sand = C('#d9c79f'), blush = C('#ff5fa0');
      c.model.mat.color.copy(pink).lerp(sand, c.camo * 0.85).lerp(blush, Math.min(1, c.happy));
      if (dd < 4) faceDiver(c, dt);
    } else if (id === 'wisp') {
      if (c.timer <= 0) { wanderTarget(c, h.r, 1.0 + Math.random() * 1.2); c.timer = 4 + Math.random() * 4; }
      steer(c, c.target, 0.3, dt, 1); if (dd < 3.5) faceDiver(c, dt);
    } else if (id === 'puff') {
      const fast = D.speed > 1.9 && dd < 3.6 && !S.friends[id];
      if (fast && c.puffed < 0.5) { c.puffed = 1; c.timer = 2.6; sfx('puff'); tmpW.set(c.pos.x - D.pos.x, 0, c.pos.z - D.pos.z).normalize().multiplyScalar(2.5); c.target.copy(c.pos).add(tmpW); c.target.y = groundH(c.target.x, c.target.z) + 1.5; }
      if (c.puffed > 0 && c.timer < 0) c.puffed = Math.max(0, c.puffed - dt * 0.8);
      const curious = D.still > 1.2 && dd < 8 && c.puffed < 0.2;
      if (curious) { tmpW.set(c.pos.x - D.pos.x, 0, c.pos.z - D.pos.z); if (tmpW.lengthSq() < 0.01) tmpW.set(0, 0, 1); tmpW.normalize().multiplyScalar(1.6); c.target.set(D.pos.x + tmpW.x, D.pos.y + 1.2, D.pos.z + tmpW.z); c.timer = 1.5; faceDiver(c, dt); }
      else if (c.timer <= 0 && c.puffed < 0.2) { wanderTarget(c, h.r, 1.0 + Math.random() * 0.8); c.timer = 3 + Math.random() * 3; }
      steer(c, c.target, curious ? 0.9 : 0.6, dt, 1.5); if (curious) faceDiver(c, dt);
    } else if (id === 'moss') {
      const near = dd < 6.5;
      c.low = damp(c.low, near ? 1 : 0, 0.8, dt);
      const a = t * 0.12 + 1.3, rr = lerp(h.r, 2.4, c.low);
      let tx = h.x + Math.cos(a) * rr, tz = h.z + Math.sin(a) * rr;
      if (near) { tmpW.set(c.pos.x - D.pos.x, 0, c.pos.z - D.pos.z); if (tmpW.lengthSq() < 0.01) tmpW.set(1, 0, 0); tmpW.normalize().multiplyScalar(2.2); tx = lerp(tx, D.pos.x + tmpW.x, c.low); tz = lerp(tz, D.pos.z + tmpW.z, c.low); }
      c.target.set(tx, groundH(tx, tz) + lerp(h.y, 1.3, c.low), tz);
      steer(c, c.target, 0.9, dt, 0.8); moving = 1 - c.low * 0.7; if (c.low > 0.6) faceDiver(c, dt);
    } else if (id === 'sola') {
      const wait = Math.hypot(D.pos.x - h.x, D.pos.z - h.z) < 8 && D.still > 0.8;
      c.low = damp(c.low, wait || (c.low > 0.5 && dd < 6) ? 1 : 0, 0.7, dt);
      const a = t * 0.22; let tx = h.x + Math.sin(a) * h.r, tz = h.z + Math.sin(a * 2) * h.r * 0.5;
      if (c.low > 0.01) { tmpW.set(Math.sin(t * 0.4), 0, Math.cos(t * 0.4)).multiplyScalar(2.4); tx = lerp(tx, D.pos.x + tmpW.x, c.low); tz = lerp(tz, D.pos.z + tmpW.z, c.low); }
      c.target.set(tx, groundH(tx, tz) + lerp(h.y, 2.0, c.low), tz);
      steer(c, c.target, 2.2, dt, 0.9); moving = 1;
    } else if (id === 'lumen') {
      if (S.friends[id] && dd < 7 && nightNow > 0.5) { tmpW.set(-Math.sin(D.yaw), 0, -Math.cos(D.yaw)).multiplyScalar(1.6); c.target.set(D.pos.x + tmpW.x + 0.8, D.pos.y + 2.2, D.pos.z + tmpW.z); }
      else if (c.timer <= 0) { wanderTarget(c, h.r, 2 + Math.random() * 1.5); c.timer = 5 + Math.random() * 4; }
      steer(c, c.target, 0.35, dt, 0.8);
    }
  }
  // the grounded ones stay out of the diver's boots
  if (h.ground && !c.arrive && dd < 0.8) { tmpW.set(c.pos.x - D.pos.x, 0, c.pos.z - D.pos.z).normalize().multiplyScalar(0.8 - dd); c.pos.add(tmpW); }
  const r = c.model.root; r.position.copy(c.pos); r.rotation.y = c.yaw;
  if (id === 'sola' || id === 'moss') r.rotation.z = clamp(-angDiff(c.yaw, Math.atan2(c.vel.x, c.vel.z)) * 0.8, -0.5, 0.5) * (id === 'sola' ? 1 : 0.4);
  if (id === 'lumen') r.rotation.set(Math.sin(t * 0.6) * 0.1, c.yaw, Math.cos(t * 0.5) * 0.1);
  c.model.anim(t, { moving, happy: Math.min(1, c.happy), puffed: c.puffed, night: nightNow, vis: c.vis });
}
