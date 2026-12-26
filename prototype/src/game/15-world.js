// ---------------------------------------------------------------- camera
function cameraTick(dt, t) {
  if (show.on) { showCamera(dt, t); return; }
  if (G.mode === 'title') {
    camera.position.set(-3.5 + Math.sin(t * 0.06) * 2.2, 0, 5.5); camera.position.y = groundH(camera.position.x, camera.position.z) + 2.6;
    camera.lookAt(-1.5, 5.6, -16); followCamera(); return;
  }
  if (studioCamera(dt, t)) return; // the wardrobe and photo mode frame their own shots
  const playing = !anyOpen();
  if (playing && !watch.on) {
    const k = input.k;
    if (k.KeyJ) G.camYaw += dt * 1.8; if (k.KeyL) G.camYaw -= dt * 1.8;
    if (k.KeyI) { G.camPitch -= dt * 0.7; G.camDist -= dt * 4; } if (k.KeyK) { G.camPitch += dt * 0.7; G.camDist += dt * 4; }
  }
  if (watch.on) { G.camYaw = dampAng(G.camYaw, D.yaw + PI + Math.sin(t * 0.07) * 0.9, 0.25, dt); G.camPitch = damp(G.camPitch, 0.29 + Math.sin(t * 0.05) * 0.05, 0.3, dt); G.camDist = damp(G.camDist, 9, 0.3, dt); }
  G.camPitch = clamp(G.camPitch, 0.22, 1.15); G.camDist = clamp(G.camDist, 5, 15);
  const at = DECO.on ? DECO.focus : D.pos, tgt = tmpV.set(at.x, at.y + 1.25, at.z); // decorating looks at what is in hand
  if (D.mode === 'intro') tgt.y = Math.max(tgt.y, groundH(D.pos.x, D.pos.z) + 1.25);
  G.camTarget.x = damp(G.camTarget.x, tgt.x, 6, dt); G.camTarget.z = damp(G.camTarget.z, tgt.z, 6, dt); G.camTarget.y = damp(G.camTarget.y, tgt.y, 4, dt);
  const cp = Math.cos(G.camPitch), sp = Math.sin(G.camPitch);
  camera.position.set(G.camTarget.x + Math.sin(G.camYaw) * cp * G.camDist, G.camTarget.y + sp * G.camDist, G.camTarget.z + Math.cos(G.camYaw) * cp * G.camDist);
  // if the diving bell is in the way, come in closer and look down over the diver instead of ending up inside it
  let clear = 1; const hy = home.g.position.y;
  for (let s = 0.1; s < 1; s += 0.03) { tmpW.lerpVectors(G.camTarget, camera.position, s); if (tmpW.y < hy + 5 && Math.hypot(tmpW.x - HOME.x, tmpW.z - HOME.z) < lerp(3.9, 2.2, clamp((tmpW.y - hy) / 5, 0, 1)) || townBlocks(tmpW)) { clear = Math.max(0.1, s - 0.06); break; } }
  G.camClear = damp(G.camClear ?? 1, clear, clear < (G.camClear ?? 1) ? 9 : 2.5, dt);
  if (G.camClear < 0.995) { const up = (1 - G.camClear) * G.camDist * 0.6; camera.position.lerpVectors(G.camTarget, camera.position, G.camClear); camera.position.y += up; }
  const mx = midX(), r = Math.hypot(camera.position.x - mx, camera.position.z); if (r > 36) { camera.position.x = mx + (camera.position.x - mx) * 36 / r; camera.position.z *= 36 / r; } // stay clear of the rock walls
  const floor = groundH(camera.position.x, camera.position.z) + 0.7; if (camera.position.y < floor) camera.position.y = floor;
  if (G.shake > 0) { G.shake -= dt; camera.position.y += Math.sin(t * 40) * G.shake * 0.08; }
  tmpV.copy(G.camTarget); tmpV.y += lerp(2.05, 0, smooth(0.25, 0.9, G.camPitch)); camera.lookAt(tmpV); // a low camera looks up towards the light
  followCamera();
}
// things that travel with the camera: the surface above, the fill light and the shafts of light
function followCamera() {
  camera.updateMatrixWorld(); dome.position.copy(camera.position); skyU.uCamP.value.copy(camera.position);
  tmpV.set(1.6, 0.9, 0).applyQuaternion(camera.quaternion); fill.position.copy(camera.position).lerp(G.camTarget, 0.55).add(tmpV);
  if (!shafts) return;
  tmpV.copy(SUN_DIR).transformDirection(camera.matrixWorldInverse);
  const seen = shaftsNow * smooth(-0.15, 0.45, -tmpV.z), k = Math.max(0.2, -tmpV.z) * Math.tan(camera.fov * PI / 360) * 2, u = shafts.uniforms;
  u.uSun.value.set(0.5 + tmpV.x / k / camera.aspect, 0.5 + tmpV.y / k); u.uI.value = seen; u.uAsp.value = camera.aspect;
  u.uCol.value.copy(domeU.uSun.value).lerp(domeU.uTop.value, 0.35); shafts.enabled = bloom.enabled && seen > 0.02;
}

// ---------------------------------------------------------------- world tick
function worldTick(dt, t) {
  U.time.value = t;
  for (const p of PATCHES) {
    if (p.orb.visible && !p.spreadAnim) {
      p.orb.position.copy(p.orbHome); p.orb.position.y += Math.sin(t * 1.4 + p.x) * 0.18;
      p.halo.material.opacity = 0.7 + 0.3 * Math.sin(t * 2 + p.z);
      if (Math.random() < dt * 2) glow.emit(p.orb.position.x + (Math.random() - 0.5) * 0.3, p.orb.position.y - 0.1, p.orb.position.z + (Math.random() - 0.5) * 0.3, (Math.random() - 0.5) * 0.2, -0.3, (Math.random() - 0.5) * 0.2, C(p.pal[0]).lerp(WHITE, 0.5).multiplyScalar(1.3), 0.08, 2.4, 4);
    }
    if (p.spreadAnim && D.tendPatch === p) tendTick(dt);
  }
  for (const id of ORDER) creatureTick(creatures[id], dt, t);
  newcomersTick(dt, t);
  friendshipTick(dt, t);
  treasureTick(dt, t);
  decoTick(dt, t);
  // the little cousin jellies at night, round the lantern hollow
  const lp = PATCHES.find(p => p.id === 'lantern'), jv = smooth(0.5, 0.8, nightNow) * (S.restored.lantern ? 1 : 0);
  extraJellies.forEach((j, i) => { const a = t * 0.08 + j.ph; j.m.root.visible = jv > 0.02; if (!j.m.root.visible) return; j.m.root.position.set(lp.x + Math.cos(a) * j.r, groundH(lp.x, lp.z) + 2.2 + Math.sin(t * 0.3 + i) * 0.8 + i * 0.3, lp.z + Math.sin(a) * j.r); j.m.anim(t + i, { night: nightNow, vis: jv }); });
  // fish
  const ctr = new V3(Math.sin(t * 0.045) * 11, 0, Math.cos(t * 0.033) * 11); ctr.y = groundH(ctr.x, ctr.z) + 2.6;
  const dm = new THREE.Object3D(), tint = C('#c8d2d6').lerp(WHITE, Object.keys(S.restored).length / 6);
  for (let i = 0; i < school.fish.length; i++) {
    const f = school.fish[i];
    if (i >= school.active) { dm.position.set(0, -50, 0); dm.scale.setScalar(0.001); dm.updateMatrix(); school.mesh.setMatrixAt(i, dm.matrix); continue; }
    const a = t * 0.5 * f.sp + f.off;
    tmpW.set(ctr.x + Math.cos(a) * f.rad * 1.6, ctr.y + f.hy + Math.sin(a * 1.7) * 0.4, ctr.z + Math.sin(a) * f.rad);
    tmpV.subVectors(tmpW, f.p).multiplyScalar(1.2);
    const dx = f.p.x - D.pos.x, dy = f.p.y - (D.pos.y + 1), dz = f.p.z - D.pos.z, dd = Math.hypot(dx, dy, dz);
    if (dd < 2.6) tmpV.add(new V3(dx, dy * 0.5, dz).multiplyScalar(6 / Math.max(0.3, dd) * (2.6 - dd)));
    f.v.lerp(tmpV.clampLength(0, 4.5), 1 - Math.exp(-2.5 * dt)); f.p.addScaledVector(f.v, dt);
    const gh = groundH(f.p.x, f.p.z) + 0.5; if (f.p.y < gh) f.p.y = gh;
    dm.position.copy(f.p); dm.scale.setScalar(1); dm.lookAt(f.p.x + f.v.x, f.p.y + f.v.y, f.p.z + f.v.z); dm.updateMatrix(); school.mesh.setMatrixAt(i, dm.matrix);
  }
  school.mesh.instanceMatrix.needsUpdate = true;
  if (!school.tinted || school.tinted !== Object.keys(S.restored).length + 1) { school.tinted = Object.keys(S.restored).length + 1; for (let i = 0; i < school.fish.length; i++) school.mesh.setColorAt(i, tint.clone().multiplyScalar(0.9 + (i % 5) * 0.05)); school.mesh.instanceColor.needsUpdate = true; }
  // colour runs outwards from a restored patch, far past its edge and up the slopes
  PATCHES.forEach((p, i) => { const on = S.restored[p.id] || p.u.uSpread.value > 0.5, v = SEA.uRest.value; v[i] = on ? Math.min(70, v[i] + dt * 8) : 0; });
  giants.tick(dt, t);
  placeTick(dt, t);
  // bottle bob, home chimney bubbles
  if (bottle.g.visible) { bottle.g.rotation.y = Math.sin(t * 0.6) * 0.3; bottle.halo.material.opacity = 0.45 + 0.25 * Math.sin(t * 2.4); }
  if (Math.random() < dt * 1.5) bubbles.emit(home.chimney.x, home.chimney.y, home.chimney.z, (Math.random() - 0.5) * 0.2, 0.5, (Math.random() - 0.5) * 0.2, WHITE, 0.12 + Math.random() * 0.12, 5, 1);
  // shadows follow the diver
  sun.position.copy(D.pos).addScaledVector(SUN_DIR, 40); sun.target.position.copy(D.pos);
  snowM.uniforms.uCam.value.copy(camera.position);
  glow.update(dt, t); puffs.update(dt, t); hearts.update(dt, t); bubbles.update(dt, t);
  for (let i = timers.length - 1; i >= 0; i--) if (G.t >= timers[i].t) { const f = timers[i].fn; timers.splice(i, 1); f(); }
}
