// ---------------------------------------------------------------- resize and quality
let quality = PHONE ? 1 : 2, slowT = 0;
function resize() {
  W = innerWidth; H = innerHeight; camera.aspect = W / H; camera.updateProjectionMatrix();
  renderer.setPixelRatio(pixelRatio); renderer.setSize(W, H, false);
  if (composer) { composer.setPixelRatio(pixelRatio); composer.setSize(W, H); }
  const sc = H * pixelRatio / (2 * Math.tan(camera.fov * PI / 360));
  for (const p of [glow, puffs, hearts, bubbles]) p.mat.uniforms.uScale.value = sc;
  snowM.uniforms.uScale.value = sc;
}
addEventListener('resize', resize);
if (!TEST) {
  const rt = new THREE.WebGLRenderTarget(W * pixelRatio, H * pixelRatio, { type: THREE.HalfFloatType, samples: PHONE ? 2 : 4 });
  composer = new EffectComposer(renderer, rt);
  renderPass = new RenderPass(scene, camera); composer.addPass(renderPass);
  bloom = new UnrealBloomPass(new THREE.Vector2(W, H), 0.4, 0.6, 0.85); composer.addPass(bloom);
  composer.addPass(new OutputPass());
  buildPasses();
}
resize();
function governor(dt) {
  if (TEST || REDUCED && false) return;
  if (dt > 1 / 28) slowT += dt; else slowT = Math.max(0, slowT - dt * 0.5);
  if (slowT > 3 && pixelRatio > 1) { pixelRatio = Math.max(1, pixelRatio - 0.25); slowT = 0; resize(); }
  else if (slowT > 3 && bloom && bloom.enabled) { bloom.enabled = false; slowT = 0; }
}

// ---------------------------------------------------------------- main loop
let last = performance.now(), ready = false;
learnSea(scene);
applyTime(realHour());
applyState();
placeDiverAtHome();
function frame(now) {
  const dt = clamp((now - last) / 1000, 0, 0.05); last = now; G.t += dt; const t = G.t;
  hourNow = realHour();
  const h = watch.on ? watch.hour : peekHour !== null ? peekHour : hourNow;
  if (Math.abs(h - (frame.h ?? -1)) > 0.002) { frame.h = h; applyTime(h); }
  if (watch.on && G.mode === 'play') (show.on ? showTick : aiTick)(dt);
  diverTick(dt, t);
  worldTick(dt, t);
  cameraTick(dt, t);
  hudTick(dt);
  padTick();
  governor(dt);
  if (composer) composer.render(dt); else renderer.render(scene, camera);
}
function loop(now) { if (show.paused) last = now; else frame(now); requestAnimationFrame(loop); }
function boot() {
  if (!openingShow()) { makePortraits(); renderJournal(); }
  ready = true; $('dive').disabled = false; $('watchbtn').disabled = false; $('dive').textContent = mainState.intro ? 'Dive back in' : 'Dive in';
  $('keys').textContent = PHONE ? 'Drag to walk, or tap the sand to go there.' : 'WASD to walk · I J K L to look · Space to hop · E to say hello · B to decorate';
  $('sndwave').style.opacity = mainState.muted ? 0 : 1;
  if (!TEST) requestAnimationFrame(loop);
}
const hot = globalThis.claude && globalThis.claude.hot;
if (hot && hot.snapshot) hot.snapshot(() => ({ save: mainState }));
if (hot && hot.ready) hot.ready(d => { if (d && d.save && d.save.v === 1) { mainState = Object.assign(fresh(), d.save); S = mainState; applyState(); } boot(); });
else boot();

// exposed for the automated play-test
globalThis.__weefling = { G, D, S: () => S, save: () => save(), applyState, watch, creatures, PATCHES, frame, dive, startWatch, stopWatch, show, startShow, PROGRAMMES, cine, inSolid: p => solidAt(p.x, p.y, p.z) === 1, mess: () => clutter(cine.shot.pv || cine.at, camera.position), input, nearestAction, doAction, hop, tapAt, applyTime, camera, scene, cyclePeek, colliders, finds, chatKind, levelOf, bond, BONDS, ORDER, home, shelf, AU, music, sfx, speak, voice, place, town: () => town, townS, LAMPS, GATE, travel, swapPlace, gateOpen, wick, groundH, renderer, route, studio, diver, openStudio, closeStudio, wear, look, POSES, setPose, night: () => nightNow, DECO, DECOR, BELL, PAINTS, kit, tideObjs, choose: chooseDeco, slide, turn, putDown, putAway, undoDeco, dress, showTab, startDecorating, stopDecorating, fits, hold, standing };
