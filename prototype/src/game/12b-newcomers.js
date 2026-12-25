// ---------------------------------------------------------------- how the newcomers turn up, move and play
Object.assign(VOICES, {
  noodle: { type: 'triangle', base: 72, span: 7, len: 0.09, gap: 0.11, glide: 9, cut: 2600, vol: 0.085 },
  tumble: { type: 'square', base: 67, span: 9, len: 0.08, gap: 0.1, glide: -6, wob: 0.8, rate: 7, cut: 1300, vol: 0.06 },
  bobbin: { type: 'triangle', base: 65, span: 7, len: 0.14, gap: 0.13, glide: 6, wob: 0.6, rate: 22, cut: 1900, vol: 0.11 },
  nell: { type: 'sine', base: 60, span: 7, len: 0.24, gap: 0.24, glide: -4, cut: 2200, vol: 0.13, third: 7 },
  marigold: { type: 'triangle', base: 48, span: 5, len: 0.42, gap: 0.36, glide: 3, wob: 0.3, rate: 4, cut: 800, vol: 0.19 },
  ember: { type: 'sine', base: 76, span: 5, len: 0.12, gap: 0.17, glide: 2, wob: 0.7, rate: 13, cut: 3500, vol: 0.08 },
});
const cousins = buildCousins(HOMES.noodle.x, HOMES.noodle.z);
Object.assign(shelf.items, buildShelf(NEWCOMERS, [3.4, 7.2], 0.35).items);

// They arrive one at a time, and the next sets out only once you've met the last. No waiting for tomorrow, no crowd at the door.
let newT = 9;
function newcomersTick(dt, t) {
  const n = creatures.noodle; cousins.g.visible = n.present && !n.arrive; if (cousins.g.visible) cousinsTick(dt, t);
  n.model.st.swim = n.arrive ? damp(n.model.st.swim, smooth(1, 0.75, n.arrive.t), 6, dt) : damp(n.model.st.swim, 0, 4, dt); if (n.arrive) n.model.st.up = 1;
  if (creatures.tumble.arrive) creatures.tumble.model.st.ang -= dt * 5; // cartwheels all the way down
  if (G.mode !== 'play' || D.mode !== 'walk' || anyOpen()) return;
  const id = NEWCOMERS.find(k => !S.came[k]);
  if (!id || place.at !== 'reef' || Object.keys(S.restored).length < HOMES[id].need || ORDER.some(k => creatures[k].arrive) || PATCHES.some(p => p.spreadAnim) || NEWCOMERS.some(k => S.came[k] && !S.friends[k])) { newT = Math.max(newT, watch.on ? 1.5 : 6); return; }
  newT -= dt; if (newT > 0) return;
  newT = watch.on ? 2 : 18; S.came[id] = true; save();
  const c = creatures[id], h = c.h, k = 26 / Math.max(1, Math.hypot(h.x, h.z)), y = groundH(h.x, h.z);
  const from = new V3(h.x * (1 + k), y + 7, h.z * (1 + k)), to = new V3(h.x, y + (h.y || 0), h.z);
  c.present = true; c.vis = 1; c.pos.copy(from); c.timer = 0; c.arrive = { t: 0, from, to, mid: from.clone().lerp(to, 0.5).add(new V3(h.z * k * 0.2, 3, -h.x * k * 0.2)) };
}

// like steer, but leaves the turning to whoever is swimming
function drift(c, x, y, z, speed, dt, k = 1.6) {
  tmpV.set(x, y, z).sub(c.pos); const d = tmpV.length(); tmpV.multiplyScalar(d > 0.001 ? Math.min(speed, d * 1.2) / d : 0);
  c.vel.lerp(tmpV, 1 - Math.exp(-k * dt)); c.pos.addScaledVector(c.vel, dt); return d;
}
const heading = c => Math.atan2(c.vel.x, c.vel.z);
const toDiver = c => Math.atan2(D.pos.x - c.pos.x, D.pos.z - c.pos.z);
const flat = c => Math.hypot(c.vel.x, c.vel.z);
const onSand = (c, y = 0) => { resolveCollisions(c.pos); c.pos.y = groundH(c.pos.x, c.pos.z) + y; };
// keeps the bigger or stiller ones from standing inside the diver
function giveRoom(c, r, dt) { const x = c.pos.x - D.pos.x, z = c.pos.z - D.pos.z, d = Math.hypot(x, z); if (d < r && d > 0.01) { const k = Math.min(r - d, dt * 2.4) / d; c.pos.x += x * k; c.pos.z += z * k; } }

const cousinO = new THREE.Object3D();
function cousinsTick(dt, t) {
  const jump = D.ground ? 0 : 1;
  cousins.spots.forEach(([x, z], i) => {
    const d = Math.hypot(D.pos.x - x, D.pos.z - z), want = d < 1.1 ? 0 : jump && d < 7 ? 1.08 : creatures.noodle.hid ? 0.12 : S.friends.noodle || d > 6 ? 0.72 + 0.16 * Math.sin(t * 0.5 + i * 2) : 0.25;
    cousins.up[i] = damp(cousins.up[i], want, want > cousins.up[i] ? 3 + i : 9, dt);
    const s = 0.62 + i * 0.07; cousinO.position.set(x, groundH(x, z) - (1 - cousins.up[i]) * EEL_H * s, z); cousinO.rotation.y = d < 8 ? Math.atan2(D.pos.x - x, D.pos.z - z) : i * 1.9 + Math.sin(t * 0.2 + i); cousinO.scale.setScalar(s); cousinO.updateMatrix(); cousins.mesh.setMatrixAt(i, cousinO.matrix);
  });
  cousins.mesh.instanceMatrix.needsUpdate = true;
}

// Each returns how much it is moving, from 0 to 1.
const NEW_TICK = {
  // ducks when you walk up, and pops out to see who is hopping
  noodle(c, dt, t, dd) {
    const h = c.h, st = c.model.st, pal = S.friends.noodle;
    c.pos.set(h.x, groundH(h.x, h.z), h.z); c.peek = Math.max(0, (c.peek || 0) - dt);
    if (!D.ground && dd < 6 && D.mode === 'walk') { if (!pal && c.hid) sfx('bubble'); c.peek = 9; }
    const duck = dd < 0.75 || (!pal && dd < 5.5 && !c.peek);
    if (duck && !c.hid && dd < 5.5) { for (let i = 0; i < 5; i++) puffs.emit(c.pos.x, c.pos.y + 0.08, c.pos.z, (Math.random() - 0.5) * 0.8, 0.3, (Math.random() - 0.5) * 0.8, C('#efe1c1'), 0.25, 0.9, 3); c.wonder = 0; }
    st.up = damp(st.up, duck ? 0.2 : 1, duck ? 10 : 5, dt); c.hid = st.up < 0.6;
    if (c.hid && !pal) { c.wonder = (c.wonder || 0) + dt; if (c.wonder > 3.5 && !c.told1) { c.told1 = true; if (!watch.on) toast('Someone ducked into the sand. Maybe they’d like a hop?', 4.5); } if (watch.on && D.still > 0.8 && dd < 4) hop(); }
    c.yaw = dampAng(c.yaw, dd < 9 ? toDiver(c) : Math.sin(t * 0.23) * 2.4, 3, dt); return 0;
  },
  // cartwheel, dizzy, sit, and round again
  tumble(c, dt, t, dd) {
    const st = c.model.st, R = 0.5;
    if (c.act === undefined) c.act = 'sit';
    if (c.timer <= 0) {
      if (c.act === 'roll') { c.act = 'dizzy'; c.timer = 3.4; }
      else if (c.act === 'dizzy') { c.act = 'sit'; c.timer = 1.6 + Math.random() * 3; }
      else if (dd < 2.6) c.timer = 1.5; // stay and talk
      else {
        c.act = 'roll'; const near = S.friends.tumble && dd < 8;
        if (near) { const a = Math.atan2(c.pos.x - D.pos.x, c.pos.z - D.pos.z) + (Math.random() - 0.5); c.target.set(D.pos.x + Math.sin(a) * 1.5, 0, D.pos.z + Math.cos(a) * 1.5); } else wanderTarget(c, c.h.r);
        c.timer = clamp(Math.hypot(c.target.x - c.pos.x, c.target.z - c.pos.z) / 1.5 + 0.5, 1.2, 5);
      }
    }
    const roll = c.act === 'roll';
    drift(c, roll ? c.target.x : c.pos.x, c.pos.y, roll ? c.target.z : c.pos.z, 1.7, dt, 5); onSand(c, 0.02);
    const sp = flat(c); st.roll = damp(st.roll, roll ? 1 : 0, 5, dt); st.dizzy = damp(st.dizzy, c.act === 'dizzy' ? 1 : 0, 3, dt);
    if (roll) { st.ang -= sp * dt / R; if (sp > 0.2) c.yaw = dampAng(c.yaw, heading(c) - PI / 2, 9, dt); if (Math.random() < dt * 8) puffs.emit(c.pos.x, c.pos.y + 0.05, c.pos.z, 0, 0.25, 0, C('#efe1c1'), 0.22, 0.8, 3); }
    else { st.ang = damp(st.ang, Math.round(st.ang / TAU) * TAU, 4, dt); c.yaw = dampAng(c.yaw, dd < 9 ? toDiver(c) : c.yaw, 3, dt); }
    if (st.dizzy > 0.5 && Math.random() < dt * 7) { const a = t * 5; glow.emit(c.pos.x + Math.cos(a) * 0.42, c.pos.y + 1.2, c.pos.z + Math.sin(a) * 0.42, 0, 0.05, 0, C('#ffe27a').multiplyScalar(1.6), 0.13, 0.7); }
    giveRoom(c, 0.9, dt); return sp > 0.2 ? 1 : 0;
  },
  // creeps up while your back is turned and freezes the moment you look
  bobbin(c, dt, t, dd) {
    const h = c.h, st = c.model.st, pal = S.friends.bobbin;
    if (c.timer <= 0) { c.timer = 9 + Math.random() * 9; c.game = !pal || !c.game; wanderTarget(c, h.r, h.y); }
    const out = Math.hypot(D.pos.x - h.x, D.pos.z - h.z) > 14, play = !out && dd < 12 && c.game;
    const looking = Math.abs(angDiff(D.yaw, Math.atan2(c.pos.x - D.pos.x, c.pos.z - D.pos.z))) < 1.0, frozen = play && looking && dd < 9 && !(c.happy > 0) && !(say.t > 0 && say.who === c);
    if (frozen && !c.froze && dd < 5) sfx('bubble');
    c.froze = frozen; c.tag = pal && play ? 2 : 0; st.hide = damp(st.hide, frozen ? 1 : 0, 9, dt);
    let d = 0;
    if (frozen) { c.vel.multiplyScalar(Math.exp(-7 * dt)); c.pos.addScaledVector(c.vel, dt); }
    else if (play) { const x = D.pos.x - Math.sin(D.yaw) * 1.9, z = D.pos.z - Math.cos(D.yaw) * 1.9; if (dd > 1.7) d = drift(c, x, groundH(x, z) + h.y, z, D.speed > 1 ? 2.6 : 1.5, dt, 2); else c.vel.multiplyScalar(Math.exp(-4 * dt)); }
    else { d = drift(c, c.target.x, c.target.y, c.target.z, 1.1, dt, 1.2); if (d < 0.6) wanderTarget(c, h.r, h.y + Math.random() * 0.8); }
    const sp = flat(c); c.yaw = dampAng(c.yaw, sp > 0.35 ? heading(c) : dd < 6 ? toDiver(c) : c.yaw, 4, dt);
    // a barrel roll now and then, just for the joy of it
    c.spin = c.spin > 0 ? c.spin - dt : !play && Math.random() < dt * 0.12 ? 1.3 : 0; st.roll = c.spin > 0 ? smooth(1.3, 0, c.spin) * TAU : 0;
    const gy = groundH(c.pos.x, c.pos.z) + 0.5; if (c.pos.y < gy) c.pos.y = gy;
    giveRoom(c, 1.2, dt); return clamp(sp, 0, 1);
  },
  // goes everywhere backwards, and finds things by bumping into them
  nell(c, dt, t, dd) {
    const h = c.h, st = c.model.st; c.cool = Math.max(0, (c.cool || 0) - dt); c.stay = Math.max(0, (c.stay || 0) - dt); st.bump = damp(st.bump, 0, 2.5, dt);
    if (c.stay > 0) { c.vel.multiplyScalar(Math.exp(-1.6 * dt)); c.pos.addScaledVector(c.vel, dt); c.yaw = dampAng(c.yaw, toDiver(c), 3, dt); giveRoom(c, 1.3, dt); return 0; }
    const come = D.still > 0.8 && dd < 8 && c.cool <= 0;
    if (come) c.target.set(D.pos.x, D.pos.y + 0.8, D.pos.z); else if (c.timer <= 0) { wanderTarget(c, h.r, h.y + Math.random() * 0.7); c.timer = 6 + Math.random() * 5; }
    drift(c, c.target.x, c.target.y, c.target.z, come ? 0.95 : 0.6, dt, 1.1);
    if (flat(c) > 0.1) c.yaw = dampAng(c.yaw, heading(c) + PI, 2.5, dt);
    if (dd < 1.05 && c.cool <= 0) { // bump
      st.bump = 1; c.stay = 7; c.cool = 20; c.vel.set(c.pos.x - D.pos.x, 0.3, c.pos.z - D.pos.z).normalize().multiplyScalar(1.3); sfx('hop'); sfx('bubble');
      for (let i = 0; i < 7; i++) bubbles.emit(c.pos.x, c.pos.y + 0.5, c.pos.z, (Math.random() - 0.5) * 0.8, 0.5, (Math.random() - 0.5) * 0.8, WHITE, 0.12, 2.5, 1);
    } else if (dd < 1.05) giveRoom(c, 1.05, dt);
    return 1;
  },
  // grazes a little, naps a lot, and will come over for a lean if you stand about
  marigold(c, dt, t, dd) {
    const h = c.h, st = c.model.st, lean = S.friends.marigold && D.still > 1.5 && dd < 7 && dd > 2.4;
    if (c.nap === undefined) c.nap = true;
    if (lean) { const a = Math.atan2(c.pos.x - D.pos.x, c.pos.z - D.pos.z); c.nap = false; c.target.set(D.pos.x + Math.sin(a) * 1.9, 0, D.pos.z + Math.cos(a) * 1.9); c.timer = 1; }
    else if (c.timer <= 0) { c.nap = !c.nap; c.timer = c.nap ? 16 + Math.random() * 10 : 9 + Math.random() * 4; if (!c.nap) wanderTarget(c, h.r); }
    drift(c, c.nap ? c.pos.x : c.target.x, c.pos.y, c.nap ? c.pos.z : c.target.z, 0.65, dt, 1.2); onSand(c);
    const sp = flat(c); st.nap = damp(st.nap, c.nap || sp < 0.08 ? 1 : 0, 1.4, dt);
    if (sp > 0.12) c.yaw = dampAng(c.yaw, heading(c), 1.6, dt); else if (c.happy > 0) c.yaw = dampAng(c.yaw, toDiver(c), 2, dt);
    const nx = c.pos.x + Math.sin(c.yaw) * 1.6, nz = c.pos.z + Math.cos(c.yaw) * 1.6;
    if (st.nap > 0.7 && c.happy <= 0) { if (Math.sin(t * 1.25) > 0.2 && Math.random() < dt * 5) bubbles.emit(nx, c.pos.y + 0.55, nz, 0, 0.45, 0, WHITE, 0.12 + Math.random() * 0.12, 5, 1); }
    else if (sp > 0.12 && Math.random() < dt * 5) puffs.emit(nx, groundH(nx, nz) + 0.08, nz, (Math.random() - 0.5) * 0.4, 0.25, (Math.random() - 0.5) * 0.4, C(Math.random() < 0.4 ? '#b7d97a' : '#efe1c1'), 0.28, 1, 3);
    giveRoom(c, 1.5, dt); return clamp(sp * 2, 0, 1);
  },
  // sleepy by day; after dark they stick close to your lamp
  ember(c, dt, t, dd) {
    const h = c.h, st = c.model.st, dark = nightNow > 0.5, by = dark && dd < 14 && Math.hypot(D.pos.x - h.x, D.pos.z - h.z) < 26;
    c.tag = by && S.friends.ember ? 2 : 0;
    st.sleepy = damp(st.sleepy, dark ? 0 : 1, 1, dt); st.shiver = damp(st.shiver, dark && !by ? 1 : 0, 2, dt);
    if (by) { const a = D.yaw + 0.95; c.target.set(D.pos.x + Math.sin(a) * 1.35, D.pos.y + 1.15, D.pos.z + Math.cos(a) * 1.35); }
    else if (c.timer <= 0) { wanderTarget(c, dark ? 0.6 : h.r, h.y); c.timer = 4 + Math.random() * 5; }
    drift(c, c.target.x, c.target.y, c.target.z, by ? 2.9 : 0.4, dt, by ? 2.2 : 1);
    const sp = flat(c); c.yaw = dampAng(c.yaw, sp > 0.5 ? heading(c) : dd < 5 ? toDiver(c) : sp > 0.08 ? heading(c) : c.yaw, 3.5, dt);
    const gy = groundH(c.pos.x, c.pos.z) + 0.6; if (c.pos.y < gy) c.pos.y = gy;
    giveRoom(c, 1, dt); return clamp(sp, 0, 1);
  },
};
