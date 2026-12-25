// ---------------------------------------------------------------- shared character materials
const M = {};
function makeMaterials() {
  M.brass = std('#d6a246', { phys: true, m: 0.92, r: 0.26, cc: 0.6, ck: 0.35 });
  M.brassDark = std('#a8752d', { phys: true, m: 0.9, r: 0.38, ck: 0.3 });
  M.copper = std('#c8784a', { phys: true, m: 0.85, r: 0.35, ck: 0.3 });
  M.suit = std('#d6a964', { phys: true, r: 0.85, cc: 0.05, sheen: 0.6, ck: 0.5 });
  M.leather = std('#7a4e33', { phys: true, r: 0.6, cc: 0.2 });
  M.boot = std('#4d5862', { phys: true, m: 0.3, r: 0.5, cc: 0.4 });
  M.skin = std('#f6c9a6', { phys: true, r: 0.55, cc: 0.15, sheen: 0.3 });
  M.blush = std('#ff8f9a', { r: 0.7, caus: false });
  M.hair = std('#6b3f2a', { phys: true, r: 0.6, cc: 0.3 });
  M.glassDark = std('#123a48', { phys: true, m: 0.2, r: 0.08, cc: 1 });
  M.glass = new THREE.MeshPhysicalMaterial({ color: '#d8f4ff', roughness: 0.04, metalness: 0, transparent: true, opacity: 0.18, clearcoat: 1, depthWrite: false });
  M.eye = new THREE.MeshPhysicalMaterial({ color: '#141418', roughness: 0.12, clearcoat: 1 });
  M.glint = new THREE.MeshBasicMaterial({ color: '#ffffff' });
  M.mouth = new THREE.MeshStandardMaterial({ color: '#6b2633', roughness: 0.7 });
}
function eye(r, parent, x, y, z) { const g = new THREE.Group(); g.position.set(x, y, z); mk(new THREE.SphereGeometry(r, 16, 12), M.eye, 0, 0, 0, g, false); mk(new THREE.SphereGeometry(r * 0.3, 8, 6), M.glint, r * 0.32, r * 0.4, r * 0.75, g, false); parent.add(g); return g; }

// ---------------------------------------------------------------- the diver
function buildDiver() {
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body);
  const hips = new THREE.Group(); hips.position.y = 0.52; body.add(hips);
  const torso = mk(new THREE.CapsuleGeometry(0.32, 0.22, 8, 18), M.suit, 0, 0.3, 0, hips); torso.scale.set(1.05, 1, 0.92);
  const belt = mk(new THREE.TorusGeometry(0.325, 0.045, 8, 28), M.leather, 0, 0.12, 0, hips); belt.rotation.x = PI / 2;
  mk(new THREE.CylinderGeometry(0.07, 0.07, 0.04, 14), M.brass, 0, 0.12, 0.33, hips).rotation.x = PI / 2;
  // corselet (shoulder plate) with rivets
  const cors = mk(new THREE.SphereGeometry(0.47, 30, 16, 0, TAU, 0, PI * 0.5), M.brass, 0, 0.56, 0, hips); cors.scale.set(1, 0.5, 0.94);
  const rivets = []; for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; rivets.push(sph(0.022, Math.cos(a) * 0.44, 0.6, Math.sin(a) * 0.41, 1, 1, 1, 6, 4)); }
  mk(merge(rivets), M.brassDark, 0, 0, 0, hips, false);
  for (const [x, z] of [[0.3, 0.28], [-0.3, 0.28], [0.3, -0.28], [-0.3, -0.28]]) { const wn = mk(new THREE.BoxGeometry(0.1, 0.035, 0.035), M.brassDark, x, 0.66, z, hips, false); wn.rotation.y = Math.atan2(x, z) + PI / 2; }
  // helmet
  const head = new THREE.Group(); head.position.y = 0.98; hips.add(head);
  mk(new THREE.SphereGeometry(0.5, 44, 30), M.brass, 0, 0, 0, head);
  mk(new THREE.TorusGeometry(0.36, 0.05, 10, 36), M.brassDark, 0, -0.33, 0, head, false).rotation.x = PI / 2;
  // face behind the front porthole
  const face = new THREE.Group(); face.position.set(0, 0.0, 0.43); head.add(face);
  mk(new THREE.SphereGeometry(0.255, 26, 18), M.skin, 0, 0, 0, face, false).scale.set(1, 1, 0.42);
  eye(0.042, face, -0.085, 0.02, 0.1); eye(0.042, face, 0.085, 0.02, 0.1);
  for (const sx of [-1, 1]) mk(new THREE.SphereGeometry(0.04, 12, 8), M.blush, sx * 0.14, -0.06, 0.085, face, false).scale.set(1.3, 0.7, 0.4);
  const smile = mk(new THREE.TorusGeometry(0.035, 0.009, 6, 14, PI), M.mouth, 0, -0.07, 0.105, face, false); smile.rotation.z = PI;
  const curls = []; for (let i = 0; i < 5; i++) curls.push(sph(0.06, -0.12 + i * 0.06, 0.2 - Math.abs(i - 2) * 0.015, 0.03, 1, 0.8, 0.8, 10, 8));
  mk(merge(curls), M.hair, 0, 0, 0, face, false);
  const collar = mk(new THREE.CylinderGeometry(0.29, 0.31, 0.1, 40, 1, true), M.brass, 0, 0, 0.45, head, false); collar.rotation.x = PI / 2;
  const rim = mk(new THREE.TorusGeometry(0.27, 0.05, 12, 40), M.brass, 0, 0, 0.49, head); rim.scale.z = 0.8;
  for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; mk(new THREE.SphereGeometry(0.02, 6, 4), M.brassDark, Math.cos(a) * 0.27, Math.sin(a) * 0.27, 0.535, head, false); }
  const glassG = new THREE.SphereGeometry(0.6, 28, 12, 0, TAU, 0, 0.47); glassG.rotateX(PI / 2);
  const glass = new THREE.Mesh(glassG, M.glass); glass.renderOrder = 3; head.add(glass);
  // side ports with little grilles
  for (const sx of [-1, 1]) {
    const sp = new THREE.Group(); sp.position.set(sx * 0.47, 0.02, 0); sp.rotation.y = sx * PI / 2; head.add(sp);
    mk(new THREE.CircleGeometry(0.15, 22), M.glassDark, 0, 0, 0.045, sp, false);
    mk(new THREE.TorusGeometry(0.155, 0.035, 8, 26), M.brass, 0, 0, 0.05, sp, false);
    for (const gx of [-0.06, 0, 0.06]) mk(new THREE.CylinderGeometry(0.012, 0.012, 0.3, 6), M.brassDark, gx, 0, 0.08, sp, false);
  }
  // top port and back valve
  const tp = new THREE.Group(); tp.position.set(0, 0.44, 0.17); tp.rotation.x = -1.2; head.add(tp);
  mk(new THREE.CircleGeometry(0.09, 16), M.glassDark, 0, 0, 0.035, tp, false); mk(new THREE.TorusGeometry(0.095, 0.025, 6, 18), M.brass, 0, 0, 0.04, tp, false);
  const valve = mk(new THREE.CylinderGeometry(0.06, 0.07, 0.14, 12), M.brassDark, 0, 0.12, -0.5, head, false); valve.rotation.x = PI / 2;
  mk(new THREE.TorusGeometry(0.06, 0.015, 6, 14), M.copper, 0, 0.12, -0.6, head, false);
  // air hose to a little copper tank
  const tank = mk(new THREE.CapsuleGeometry(0.12, 0.3, 6, 14), M.copper, 0, 0.36, -0.36, hips);
  mk(new THREE.TorusGeometry(0.12, 0.018, 6, 18), M.brassDark, 0, 0.47, -0.36, hips, false).rotation.x = PI / 2;
  const hose = tubeVar([new V3(0, 1.08, -0.58), new V3(0, 1.0, -0.72), new V3(0.05, 0.82, -0.7), new V3(0.02, 0.68, -0.5)], () => 0.035, 8);
  mk(hose, M.leather, 0, 0, 0, hips, false);
  // arms and legs
  const arms = [], legs = [];
  for (const sx of [-1, 1]) {
    const sh = new THREE.Group(); sh.position.set(sx * 0.4, 0.46, 0); hips.add(sh);
    const ua = mk(new THREE.CapsuleGeometry(0.12, 0.22, 6, 12), M.suit, 0, -0.2, 0, sh); ua.rotation.z = sx * 0.12;
    mk(new THREE.TorusGeometry(0.1, 0.03, 8, 18), M.brass, sx * 0.04, -0.37, 0, sh, false).rotation.x = PI / 2;
    const glove = mk(new THREE.SphereGeometry(0.115, 16, 12), M.leather, sx * 0.04, -0.47, 0.02, sh); glove.scale.set(0.9, 1, 1);
    mk(new THREE.SphereGeometry(0.05, 10, 8), M.leather, sx * -0.04, -0.44, 0.09, sh, false);
    arms.push(sh);
    const hp = new THREE.Group(); hp.position.set(sx * 0.16, 0.02, 0); hips.add(hp);
    mk(new THREE.CapsuleGeometry(0.135, 0.18, 6, 12), M.suit, 0, -0.2, 0, hp);
    const boot = mk(new THREE.SphereGeometry(0.17, 18, 12), M.boot, 0, -0.42, 0.05, hp); boot.scale.set(0.95, 0.62, 1.32);
    mk(new THREE.SphereGeometry(0.1, 14, 10, 0, TAU, 0, PI / 2), M.brass, 0, -0.46, 0.2, hp, false).rotation.x = PI / 2.4;
    legs.push(hp);
  }
  // helmet lamp for night
  const lamp = new THREE.SpotLight('#ffd9a0', 0, 14, 0.62, 0.75, 1.4); lamp.position.set(0, 0.15, 0.4); head.add(lamp);
  const lt = new THREE.Object3D(); lt.position.set(0, -1.6, 4); head.add(lt); lamp.target = lt;
  const lampGlow = new THREE.Sprite(new THREE.SpriteMaterial({ map: TEX.glow, color: '#ffe2b0', blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, opacity: 0 }));
  lampGlow.scale.setScalar(0.9); lampGlow.position.set(0, 0, 0.62); head.add(lampGlow);
  root.scale.setScalar(0.78);
  return { root, body, hips, head, arms, legs, lamp, lampGlow, valveLocal: new V3(0, 1.62, -0.48) };
}

// ---------------------------------------------------------------- creatures (all face +z)
function buildCrab() {
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body);
  const sh = []; for (let i = 0; i < 10; i++) { const t = i / 9, a = t * TAU * 1.25, rr = 0.2 * (1 - t * 0.7), rad = 0.12 * (1 - t * 0.5); sh.push(sph(rr, Math.cos(a) * rad, 0.24 + t * 0.3, -0.1 + Math.sin(a) * rad, 1, 1, 1, 16, 12)); }
  const sg = merge(sh), s1 = C('#f6d7b0'), s2 = C('#d9886a'), s3 = C('#fff1df');
  vcolor(sg, (c, x, y) => { const b = Math.sin(y * 40) * 0.5 + 0.5; c.copy(s1).lerp(s2, b * 0.75).lerp(s3, smooth(0.45, 0.6, y) * 0.5); });
  mk(sg, std('#ffffff', { vc: true, phys: true, r: 0.35, cc: 0.7 }), 0, 0, 0, body);
  const red = std('#ea5a3f', { phys: true, r: 0.45, cc: 0.4 });
  mk(new THREE.SphereGeometry(0.13, 16, 12), red, 0, 0.15, 0.12, body).scale.set(1.2, 0.8, 1);
  const stalks = []; for (const sx of [-1, 1]) { const st = new THREE.Group(); st.position.set(sx * 0.05, 0.19, 0.2); body.add(st); mk(new THREE.CylinderGeometry(0.013, 0.017, 0.15, 6), red, 0, 0.075, 0, st, false); eye(0.04, st, 0, 0.16, 0.01); stalks.push(st); }
  const claws = []; for (const sx of [-1, 1]) { const cg = new THREE.Group(); cg.position.set(sx * 0.12, 0.12, 0.22); body.add(cg); const big = sx > 0 ? 1.4 : 1; mk(new THREE.SphereGeometry(0.06 * big, 14, 10), red, 0, 0, 0.04, cg).scale.set(1, 0.8, 1.4); mk(new THREE.SphereGeometry(0.035 * big, 10, 8), red, 0, 0.03, 0.1 * big, cg, false).scale.set(0.8, 0.6, 1.5); claws.push(cg); }
  const legs = []; for (const sx of [-1, 1]) for (let k = 0; k < 3; k++) { const lg = new THREE.Group(); lg.position.set(sx * 0.12, 0.1, 0.13 - k * 0.07); body.add(lg); const l = mk(new THREE.CapsuleGeometry(0.018, 0.13, 4, 6), red, sx * 0.07, -0.05, 0, lg, false); l.rotation.z = sx * 1.0; legs.push({ g: lg, ph: k * 2 + (sx > 0 ? 1 : 0) }); }
  root.scale.setScalar(1.35);
  return { root, headY: 0.85, anim(t, s) { const w = s.moving; legs.forEach(l => l.g.rotation.x = Math.sin(t * 16 + l.ph) * 0.4 * w); stalks.forEach((st, i) => { st.rotation.z = Math.sin(t * 2 + i) * 0.15; st.rotation.x = Math.sin(t * 1.3 + i * 2) * 0.12 - s.happy * 0.3; }); claws.forEach((c, i) => c.rotation.x = -s.happy * 1.1 * (0.6 + 0.4 * Math.sin(t * 12 + i * 2))); body.position.y = Math.abs(Math.sin(t * 16)) * 0.012 * w + s.happy * Math.abs(Math.sin(t * 9)) * 0.05; } };
}
function buildSeahorse() {
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body);
  const curve = new THREE.CatmullRomCurve3([new V3(0, 0.8, -0.02), new V3(0, 0.7, 0.04), new V3(0, 0.55, 0.11), new V3(0, 0.38, 0.1), new V3(0, 0.24, 0.02), new V3(0, 0.13, -0.06), new V3(0, 0.08, -0.14), new V3(0, 0.13, -0.2), new V3(0, 0.18, -0.15), new V3(0, 0.15, -0.1)]);
  const pts = curve.getPoints(48);
  const rf = t => t < 0.08 ? 0.07 + t * 0.3 : t < 0.35 ? lerp(0.08, 0.1, Math.sin((t - 0.08) / 0.27 * PI)) + 0.02 : lerp(0.08, 0.012, Math.pow((t - 0.35) / 0.65, 0.8));
  const g = tubeVar(pts, rf, 14), y1 = C('#ffcf5a'), y2 = C('#ff9f3d'), y3 = C('#fff0b0');
  vcolor(g, (c, x, y, z, nx, ny, nz) => { const band = Math.sin(y * 62) * 0.5 + 0.5; c.copy(y1).lerp(y2, band * 0.55); if (nz > 0.5) c.lerp(y3, 0.35); });
  const bm = std('#ffffff', { vc: true, phys: true, r: 0.45, cc: 0.4 }); mk(g, bm, 0, 0, 0, body);
  mk(new THREE.SphereGeometry(0.085, 16, 12), bm, 0, 0.78, 0.02, body).scale.set(0.9, 1, 1.1);
  const snout = tubeVar([new V3(0, 0.77, 0.07), new V3(0, 0.74, 0.15), new V3(0, 0.72, 0.21)], t => 0.032 - t * 0.008, 10);
  mk(snout, std('#ffb84a', { phys: true, r: 0.5 }), 0, 0, 0, body);
  mk(new THREE.ConeGeometry(0.035, 0.08, 8), std('#ff9f3d', { phys: true }), 0, 0.88, -0.02, body, false);
  eye(0.03, body, -0.06, 0.8, 0.06); eye(0.03, body, 0.06, 0.8, 0.06);
  const finM = std('#fff3c2', { tr: true, op: 0.75, ds: true, r: 0.4 });
  const fin = new THREE.Group(); fin.position.set(0, 0.42, -0.0); body.add(fin);
  const fg = new THREE.CircleGeometry(0.1, 14, 0, PI); fg.rotateY(PI / 2); mk(fg, finM, 0, 0, -0.02, fin, false).rotation.x = 0.9;
  root.scale.setScalar(1.25);
  return { root, headY: 1.3, anim(t, s) { fin.scale.z = 1 + Math.sin(t * 22) * 0.25; body.rotation.x = Math.sin(t * 1.2) * 0.06 - s.happy * 0.2 * Math.sin(t * 8); body.position.y = Math.sin(t * 1.6) * 0.04; } };
}
function buildPuffer() {
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body);
  const bg = new THREE.SphereGeometry(0.3, 30, 22), top = C('#f2c75c'), belly = C('#fff6e0'), spot = C('#a26f2e');
  vcolor(bg, (c, x, y, z, nx, ny) => { c.copy(belly).lerp(top, smooth(-0.25, 0.25, ny)); if (ny > 0 && Math.sin(x * 70) * Math.sin(z * 70 + y * 30) > 0.72) c.copy(spot); });
  mk(bg, std('#ffffff', { vc: true, phys: true, r: 0.4, cc: 0.5 }), 0, 0, 0, body).scale.set(1, 0.92, 1.05);
  eye(0.07, body, -0.15, 0.08, 0.21); eye(0.07, body, 0.15, 0.08, 0.21);
  const mouth = mk(new THREE.TorusGeometry(0.035, 0.014, 8, 16), M.mouth, 0, -0.04, 0.305, body, false);
  const finM = std('#ffe08a', { tr: true, op: 0.85, ds: true });
  const tail = mk(new THREE.SphereGeometry(0.12, 12, 8), finM, 0, 0.02, -0.33, body, false); tail.scale.set(0.15, 0.9, 0.6);
  const fins = []; for (const sx of [-1, 1]) { const f = mk(new THREE.SphereGeometry(0.07, 10, 8), finM, sx * 0.29, -0.02, 0.02, body, false); f.scale.set(0.15, 0.7, 1); fins.push(f); }
  const sp = []; for (let i = 0; i < 44; i++) { const y = 1 - (i + 0.5) / 44 * 2, r = Math.sqrt(1 - y * y), a = i * 2.39996, n = new V3(Math.cos(a) * r, y, Math.sin(a) * r); if (n.z > 0.75 && Math.abs(n.y) < 0.4) continue; const cg = new THREE.ConeGeometry(0.018, 0.07, 5); cg.translate(0, 0.3, 0); cg.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(UP, n)); sp.push(strip(cg)); }
  const spikes = mk(merge(sp), std('#e8b14b', { phys: true }), 0, 0, 0, body, false);
  root.scale.setScalar(1.2);
  return { root, headY: 0.85, anim(t, s) { const pf = s.puffed; body.scale.setScalar(1 + pf * 0.55 + Math.sin(t * 3) * 0.015); spikes.scale.setScalar(0.35 + pf * 0.75); fins.forEach((f, i) => f.rotation.y = Math.sin(t * 12 + i * PI) * 0.6); tail.rotation.y = Math.sin(t * 7) * 0.4; mouth.scale.setScalar(1 + pf * 0.5 + s.happy * 0.4); body.rotation.z = s.happy * Math.sin(t * 10) * 0.2; } };
}
function buildTurtle() {
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body);
  const sg = new THREE.SphereGeometry(0.55, 40, 24, 0, TAU, 0, PI * 0.55); sg.scale(1, 0.48, 1.25);
  const cells = []; const R = rng(4); for (let i = 0; i < 13; i++) cells.push(new V3((R() - 0.5) * 1.1, 0, (R() - 0.5) * 1.4));
  const sA = C('#5e8a52'), sB = C('#8fb46a'), sE = C('#3d5a37'), moss = C('#a7cf6a');
  vcolor(sg, (c, x, y, z) => { let d1 = 9, d2 = 9; for (const ce of cells) { const d = Math.hypot(x - ce.x, z - ce.z); if (d < d1) { d2 = d1; d1 = d; } else if (d < d2) d2 = d; } const e = smooth(0, 0.06, d2 - d1); c.copy(sE).lerp(sA.clone().lerp(sB, smooth(0.25, 0, d1)), e); if (y > 0.2 && fbm(x * 6, z * 6) > 0.62) c.lerp(moss, 0.6); });
  mk(sg, std('#ffffff', { vc: true, phys: true, r: 0.45, cc: 0.55 }), 0, 0, 0, body);
  mk(new THREE.SphereGeometry(0.52, 28, 12), std('#f0dc9a', { phys: true, r: 0.6 }), 0, -0.02, 0, body).scale.set(0.95, 0.2, 1.18);
  const skin = std('#7fae8c', { phys: true, r: 0.5, cc: 0.3 });
  const head = new THREE.Group(); head.position.set(0, 0.05, 0.72); body.add(head);
  mk(new THREE.CapsuleGeometry(0.11, 0.16, 6, 12), skin, 0, -0.02, -0.08, head).rotation.x = PI / 2;
  mk(new THREE.SphereGeometry(0.17, 18, 14), skin, 0, 0.04, 0.08, head).scale.set(1, 0.85, 1.1);
  eye(0.045, head, -0.1, 0.09, 0.15); eye(0.045, head, 0.1, 0.09, 0.15);
  const sm = mk(new THREE.TorusGeometry(0.05, 0.01, 6, 14, PI), M.mouth, 0, -0.02, 0.255, head, false); sm.rotation.z = PI;
  const fl = []; for (const [sx, z, big] of [[-1, 0.38, 1], [1, 0.38, 1], [-1, -0.42, 0], [1, -0.42, 0]]) { const p = new THREE.Group(); p.position.set(sx * 0.42, -0.02, z); body.add(p); const f = mk(new THREE.SphereGeometry(0.2, 16, 10), skin, sx * (big ? 0.32 : 0.14), 0, big ? -0.08 : -0.04, p); f.scale.set(big ? 1.7 : 0.8, 0.14, big ? 0.55 : 0.5); f.rotation.y = sx * (big ? -0.5 : 0.4); fl.push({ p, sx, big }); }
  root.scale.setScalar(1.1);
  return { root, headY: 0.9, anim(t, s) { const sp = 1.6 + s.moving * 0.8; fl.forEach(f => { const ph = Math.sin(t * sp + (f.big ? 0 : 1.4)); f.p.rotation.z = f.sx * ph * (f.big ? 0.45 : 0.25); f.p.rotation.y = f.sx * Math.cos(t * sp) * 0.2; }); head.rotation.x = Math.sin(t * 0.8) * 0.08 - s.happy * 0.25 * Math.sin(t * 6); body.rotation.z = Math.sin(t * sp) * 0.04 + s.happy * Math.sin(t * 3) * 0.35; } };
}
function buildOctopus() {
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body);
  const om = std('#ffffff', { vc: true, phys: true, r: 0.45, cc: 0.45 }); om.color.set('#e8708f');
  const mg = new THREE.SphereGeometry(0.3, 30, 22);
  vcolor(mg, (c, x, y, z) => { if (fbm(x * 22 + 5, y * 22 + z * 11) > 0.62) c.setRGB(1.3, 1.25, 1.3); });
  const mant = mk(mg, om, 0, 0.62, -0.06, body); mant.scale.set(1, 1.2, 1.05); mant.rotation.x = -0.35;
  mk(new THREE.SphereGeometry(0.24, 22, 16), om, 0, 0.36, 0.05, body).scale.set(1.1, 0.8, 1);
  eye(0.065, body, -0.12, 0.42, 0.2); eye(0.065, body, 0.12, 0.42, 0.2);
  const sm = mk(new THREE.TorusGeometry(0.035, 0.01, 6, 14, PI), M.mouth, 0, 0.31, 0.25, body, false); sm.rotation.z = PI;
  const arms = [];
  for (let i = 0; i < 8; i++) {
    const a = i / 8 * TAU + 0.2, base = new THREE.Group(); base.position.set(Math.sin(a) * 0.14, 0.25, Math.cos(a) * 0.14); base.rotation.y = a; body.add(base);
    let parent = base; const segs = [];
    for (let k = 0; k < 5; k++) { const j = new THREE.Group(); if (k) j.position.z = 0.12; parent.add(j); const r = 0.065 * (1 - k * 0.17); const cap = mk(new THREE.CapsuleGeometry(r, 0.08, 4, 8), om, 0, 0, 0.06, j, k < 2); cap.rotation.x = PI / 2; segs.push(j); parent = j; }
    arms.push({ base, segs, ph: i * 0.9 });
  }
  root.scale.setScalar(1.15);
  return { root, mat: om, headY: 1.1, anim(t, s) { arms.forEach((ar, i) => { ar.base.rotation.x = 0.55 + Math.sin(t * 1.3 + ar.ph) * 0.12; ar.segs.forEach((j, k) => { j.rotation.x = -0.18 - Math.sin(t * 2 + ar.ph + k * 0.7) * 0.16 * (1 + s.moving) - k * 0.06; }); }); if (s.happy > 0) { const w = arms[1]; w.base.rotation.x = -0.6 * s.happy; w.segs.forEach((j, k) => j.rotation.x = -0.3 + Math.sin(t * 12 + k) * 0.4 * s.happy); } mant.rotation.x = -0.35 + Math.sin(t * 1.5) * 0.05; mant.scale.y = 1.2 + Math.sin(t * 1.5) * 0.04; } };
}
function buildManta() {
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body);
  const shape = (u, w) => { const front = 0.7 * Math.pow(1 - Math.abs(u), 0.75) + 0.08, back = -0.5 * Math.pow(1 - Math.abs(u), 1.3) - 0.06; return lerp(back, front, w); };
  const surf = (top) => {
    const NU = 34, NW = 14, pos = [], idx = [];
    for (let i = 0; i <= NU; i++) for (let k = 0; k <= NW; k++) { const u = i / NU * 2 - 1, w = k / NW, x = u * 1.35, z = shape(u, w); const th = 0.17 * Math.pow(1 - u * u, 1.4) * Math.sin(PI * w); pos.push(x, top ? th : -th * 0.55, z); }
    for (let i = 0; i < NU; i++) for (let k = 0; k < NW; k++) { const a = i * (NW + 1) + k, b = a + NW + 1; if (top) idx.push(a, a + 1, b, b, a + 1, b + 1); else idx.push(a, b, a + 1, b, b + 1, a + 1); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
  };
  const mU = { uFlap: { value: 0 } };
  const flap = `float ax = abs(transformed.x); transformed.y += sin(uFlap - ax * 1.3) * 0.32 * pow(ax, 1.5);`;
  const mkM = (col, key) => { const m = new THREE.MeshPhysicalMaterial({ color: col, roughness: 0.45, clearcoat: 0.4, vertexColors: true }); causticify(m, { k: 0.45, key, uniforms: mU, vHead: 'uniform float uFlap;\n', vBegin: flap }); return m; };
  const tg = surf(true), d1 = C('#3c5a78'), d2 = C('#6e8fae');
  vcolor(tg, (c, x, y, z) => { c.copy(d1).lerp(d2, smooth(0.2, 0.9, Math.abs(x)) * 0.5); if (Math.abs(x) < 0.5 && z > 0.05) c.lerp(C('#e8f2ff'), smooth(0.25, 0.5, Math.abs(x) + (0.5 - z) * 0.3) * 0.5); });
  const bgm = surf(false); vcolor(bgm, c => c.set('#f2f6fb'));
  mk(tg, mkM('#ffffff', 'manta'), 0, 0, 0, body); mk(bgm, mkM('#ffffff', 'manta'), 0, 0, 0, body);
  for (const sx of [-1, 1]) { mk(new THREE.CapsuleGeometry(0.04, 0.16, 4, 8), std('#3c5a78', { phys: true }), sx * 0.2, 0, 0.82, body, false).rotation.x = PI / 2.4; eye(0.04, body, sx * 0.27, 0.04, 0.6); }
  mk(new THREE.ConeGeometry(0.03, 0.9, 6), std('#3c5a78', { phys: true }), 0, 0, -0.95, body, false).rotation.x = -PI / 2;
  const dots = []; for (let i = 0; i < 14; i++) { const u = (i % 7) / 6 * 1.6 - 0.8, z = i < 7 ? 0.12 : -0.08; dots.push(sph(0.025, u, 0.17 * Math.pow(1 - u * u, 1.4) * 0.95, z)); }
  const dotM = new THREE.MeshBasicMaterial({ color: C('#7fe9ff'), transparent: true, opacity: 0 });
  const dm = mk(merge(dots), dotM, 0, 0, 0, body, false);
  root.scale.setScalar(1.25);
  return { root, headY: 0.9, anim(t, s) { mU.uFlap.value = t * (1.4 + s.moving * 0.5); dm.position.y = Math.sin(mU.uFlap.value) * 0.0; dotM.opacity = s.night; dotM.color.setRGB(0.5 + s.night * 1.5, 1.4 + s.night, 1.8 + s.night); body.rotation.z = s.happy * Math.sin(t * 4) * 0.5; } };
}
function buildNudi() {
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body);
  const bg = new THREE.CapsuleGeometry(0.07, 0.24, 8, 16); bg.rotateX(PI / 2); bg.scale(1, 0.6, 1);
  const p1 = C('#8e5cff'), o1 = C('#ff9d2e'), w1 = C('#ffffff');
  vcolor(bg, (c, x, y, z, nx) => { c.copy(p1).lerp(o1, smooth(0.6, 0.95, Math.abs(nx))); if (y > 0.02 && Math.sin(x * 120) * Math.sin(z * 90) > 0.7) c.copy(w1); });
  const bm = std('#ffffff', { vc: true, phys: true, r: 0.35, cc: 0.6 }); mk(bg, bm, 0, 0.045, 0, body);
  const fr = []; for (let i = 0; i < 9; i++) for (const sx of [-1, 1]) fr.push(sph(0.03, sx * 0.07, 0.035 + Math.sin(i) * 0.005, -0.13 + i * 0.032, 1.2, 0.35, 1, 8, 6));
  mk(merge(fr), std('#ffb347', { phys: true, r: 0.4 }), 0, 0, 0, body, false);
  const orange = std('#ff8a1f', { phys: true, r: 0.4, em: '#ff8a1f', ei: 0 });
  for (const sx of [-1, 1]) { mk(new THREE.ConeGeometry(0.014, 0.08, 6), orange, sx * 0.03, 0.12, 0.13, body, false).rotation.x = 0.3; }
  const gill = new THREE.Group(); gill.position.set(0, 0.1, -0.1); body.add(gill);
  for (let i = 0; i < 7; i++) { const a = i / 7 * TAU, g = mk(new THREE.ConeGeometry(0.018, 0.08, 5), orange, Math.cos(a) * 0.03, 0.03, Math.sin(a) * 0.03, gill, false); g.rotation.set(Math.sin(a) * 0.6, 0, -Math.cos(a) * 0.6); }
  eye(0.016, body, -0.03, 0.08, 0.15); eye(0.016, body, 0.03, 0.08, 0.15);
  root.scale.setScalar(2.1);
  return { root, glowMat: orange, headY: 0.55, anim(t, s) { body.scale.z = 1 + Math.sin(t * 3) * 0.04 * (0.3 + s.moving); gill.rotation.y = t * 0.4; gill.scale.setScalar(1 + Math.sin(t * 2.5) * 0.08 + s.happy * 0.3); orange.emissiveIntensity = s.night * 1.4; body.rotation.z = s.happy * Math.sin(t * 9) * 0.25; } };
}
function buildJelly(scale = 1) {
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body);
  const bellM = new THREE.MeshPhysicalMaterial({ color: '#d7ecff', roughness: 0.15, transparent: true, opacity: 0.5, emissive: C('#7fd3ff'), emissiveIntensity: 0, side: THREE.DoubleSide, depthWrite: false, clearcoat: 1 });
  const bell = new THREE.Mesh(new THREE.SphereGeometry(0.42, 32, 16, 0, TAU, 0, PI * 0.5), bellM); bell.scale.y = 0.62; body.add(bell);
  const inner = new THREE.Mesh(new THREE.SphereGeometry(0.3, 24, 12, 0, TAU, 0, PI * 0.5), bellM); inner.scale.y = 0.5; body.add(inner);
  const ringM = new THREE.MeshBasicMaterial({ color: C('#ff9fd0'), transparent: true, opacity: 0.85 });
  for (let i = 0; i < 4; i++) { const a = i / 4 * TAU; const r = mk(new THREE.TorusGeometry(0.06, 0.018, 8, 18), ringM, Math.cos(a) * 0.1, 0.12, Math.sin(a) * 0.1, body, false); r.rotation.x = PI / 2; }
  const armM = new THREE.MeshPhysicalMaterial({ color: '#f3c9ff', transparent: true, opacity: 0.6, emissive: C('#c38cff'), emissiveIntensity: 0, roughness: 0.3, depthWrite: false });
  const armsG = []; for (let i = 0; i < 4; i++) { const a = i / 4 * TAU + 0.4, pts = []; for (let k = 0; k <= 12; k++) { const t = k / 12; pts.push(new V3(Math.cos(a) * 0.06 + Math.sin(t * 9 + i) * 0.04, -t * 0.75, Math.sin(a) * 0.06 + Math.cos(t * 8 + i) * 0.04)); } armsG.push(tubeVar(pts, t => 0.035 * (1 - t * 0.8), 6)); }
  const arms = new THREE.Mesh(merge(armsG), armM); body.add(arms);
  const NT = 28, NS = 6, lp = new Float32Array(NT * NS * 2 * 3);
  const lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.BufferAttribute(lp, 3));
  const lm = new THREE.LineBasicMaterial({ color: C('#bfe8ff'), transparent: true, opacity: 0.5, blending: THREE.AdditiveBlending, depthWrite: false });
  const lines = new THREE.LineSegments(lg, lm); lines.frustumCulled = false; body.add(lines);
  const glowS = new THREE.Sprite(new THREE.SpriteMaterial({ map: TEX.glow, color: '#7fd3ff', blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, opacity: 0 })); glowS.scale.setScalar(1.6); glowS.position.y = 0.05; body.add(glowS);
  root.scale.setScalar(scale);
  return { root, headY: 0.8, bellM, anim(t, s) {
    const pl = Math.sin(t * 2.2); bell.scale.set(1 - pl * 0.07, 0.62 + pl * 0.08, 1 - pl * 0.07); inner.scale.set(1 - pl * 0.07, 0.5 + pl * 0.06, 1 - pl * 0.07);
    let q = 0; for (let i = 0; i < NT; i++) { const a = i / NT * TAU, rx = Math.cos(a) * 0.4 * (1 - pl * 0.07), rz = Math.sin(a) * 0.4 * (1 - pl * 0.07); let px = rx, py = 0, pz = rz; for (let k = 1; k <= NS; k++) { const y = -k * 0.13, nx = rx * (1 - k * 0.04) + Math.sin(t * 1.5 + i + k * 0.6) * 0.05 * k * 0.4, nz = rz * (1 - k * 0.04) + Math.cos(t * 1.3 + i * 0.7 + k * 0.5) * 0.05 * k * 0.4; lp[q++] = px; lp[q++] = py; lp[q++] = pz; lp[q++] = nx; lp[q++] = y; lp[q++] = nz; px = nx; py = y; pz = nz; } }
    lg.attributes.position.needsUpdate = true;
    bellM.emissiveIntensity = 0.15 + s.night * 1.4 * (0.75 + 0.25 * pl); armM.emissiveIntensity = s.night * 1.2; glowS.material.opacity = s.night * 0.55 * s.vis; lm.opacity = (0.25 + s.night * 0.5) * s.vis;
    bellM.opacity = 0.5 * s.vis; armM.opacity = 0.6 * s.vis; ringM.opacity = 0.85 * s.vis; body.position.y = -pl * 0.05;
  } };
}
function buildWhale() {
  const root = new THREE.Group(), m = std('#2f4f6e', { r: 0.6, caus: false }), belly = std('#9fb7c9', { r: 0.6, caus: false });
  mk(new THREE.SphereGeometry(1, 28, 18), m, 0, 0, 0, root, false).scale.set(2.2, 1.9, 7);
  mk(new THREE.SphereGeometry(1, 24, 14), belly, 0, -0.8, 0.8, root, false).scale.set(1.8, 1.1, 5.4);
  for (const sx of [-1, 1]) { const f = mk(new THREE.SphereGeometry(1, 16, 10), m, sx * 2.6, -0.8, 2.2, root, false); f.scale.set(2.6, 0.2, 0.8); f.rotation.y = sx * 0.4; f.rotation.z = sx * -0.3; }
  const tail = new THREE.Group(); tail.position.z = -6; root.add(tail);
  mk(new THREE.CylinderGeometry(0.4, 1.4, 4, 16), m, 0, 0, -1.6, tail, false).rotation.x = -PI / 2;
  const fl = mk(new THREE.SphereGeometry(1, 16, 10), m, 0, 0, -3.8, tail, false); fl.scale.set(3.4, 0.18, 1.1);
  return { root, anim(t) { tail.rotation.x = Math.sin(t * 0.5) * 0.25; root.rotation.x = Math.sin(t * 0.5 + 1.2) * 0.04; } };
}
