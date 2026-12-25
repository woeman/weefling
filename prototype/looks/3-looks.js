// ---------------------------------------------------------------- the palettes: night, dawn, day and dusk for each look
const LOOKS = [
  { name: 'Today' },
  { name: 'Cathedral', hour: 12, build: buildCathedral, sand: '#e2c48c', grass: '#d8ff9a', sun: [0.42, 0.72, -0.62], toon: 0, paint: false, sat: 1.14, con: 1.16, shade: '#00263f', light: '#fffaf0', aur: 0,
    night: { top: '#1f5f96', mid: '#0a3560', deep: '#04142c', sun: '#a8ccff', si: 1.1, hs: '#3a78ad', hg: '#1c3a4c', hi: 0.8, ca: 0.35, ray: 0.35, ex: 1.15, fog: 0.017, rim: '#3a7fc0', haze: [0.12, 0.35], rays: 0.5 },
    dawn: { top: '#ffd0b0', mid: '#3f9bb5', deep: '#0f3c60', sun: '#ffc48f', si: 2.8, hs: '#a4d2e0', hg: '#b98f6a', hi: 0.8, ca: 1.0, ray: 0.6, ex: 1.0, fog: 0.015, rim: '#ffb37a', haze: [0.4, 0.7], rays: 0.8 },
    day: { top: '#74dcf0', mid: '#1592cc', deep: '#053f7a', sun: '#fff0c4', si: 3.3, hs: '#8cd4f2', hg: '#c0a07a', hi: 1.0, ca: 1.25, ray: 0.75, ex: 0.95, fog: 0.0145, rim: '#9fe8ff', haze: [0.22, 0.9], rays: 0.62 },
    dusk: { top: '#ff9d6e', mid: '#3a6fa6', deep: '#152a58', sun: '#ff9a55', si: 2.6, hs: '#a98fc8', hg: '#8a5f58', hi: 0.7, ca: 0.8, ray: 0.6, ex: 1.05, fog: 0.015, rim: '#ff9a66', haze: [0.42, 0.8], rays: 0.9 } },
  { name: 'Lanterns', hour: 22, build: buildLanterns, sand: '#8f86c8', grass: '#6fffe0', sun: [-0.35, 0.8, -0.6], toon: 0, paint: false, sat: 1.18, con: 1.1, shade: '#1a0540', light: '#d8f4ff', aur: 1,
    night: { top: '#2f3fa8', mid: '#1b1f66', deep: '#0a0628', sun: '#9fb4ff', si: 1.15, hs: '#4a52c0', hg: '#4a1f6a', hi: 0.75, ca: 0.3, ray: 0.3, ex: 1.12, fog: 0.017, rim: '#5f7dff', haze: [0.14, 0.2], rays: 0.45, vein: '#0fa9b5', glow: 1.25 },
    dawn: { top: '#f0a8d8', mid: '#5a64b8', deep: '#211a5a', sun: '#ffc0d8', si: 2, hs: '#a49ae0', hg: '#7a4f86', hi: 0.8, ca: 0.6, ray: 0.5, ex: 1.05, fog: 0.016, rim: '#ff9fe0', haze: [0.3, 0.5], rays: 0.7, vein: '#0a4f5a', glow: 1 },
    day: { top: '#8fb4ff', mid: '#3f6cc8', deep: '#1a2a7a', sun: '#ffeeff', si: 2.6, hs: '#9ab0ff', hg: '#7a5fa0', hi: 0.85, ca: 1.0, ray: 0.6, ex: 1.0, fog: 0.0155, rim: '#c0b8ff', haze: [0.28, 0.6], rays: 0.75, vein: '#000000', glow: 0.8 },
    dusk: { top: '#ff7fb8', mid: '#5a3fa0', deep: '#1f1250', sun: '#ff9fc0', si: 1.9, hs: '#8f6fd0', hg: '#6a2f6a', hi: 0.75, ca: 0.5, ray: 0.5, ex: 1.08, fog: 0.016, rim: '#ff7fd0', haze: [0.35, 0.5], rays: 0.7, vein: '#0b7f8a', glow: 1.3 } },
  { name: 'Storybook', hour: 18.4, build: buildStorybook, sand: '#f0dcbc', grass: '#f0e07a', sun: [0.5, 0.55, -0.7], toon: 0.45, paint: true, sat: 1.32, con: 1.24, shade: '#2b2560', light: '#fff6e6', aur: 0, band: [0.1, 0.62],
    night: { top: '#4a5fa8', mid: '#263a78', deep: '#141a44', sun: '#c8d0ff', si: 1.3, hs: '#5f74c0', hg: '#4a3a5a', hi: 0.85, ca: 0.3, ray: 0.3, ex: 1.15, fog: 0.015, rim: '#7f90e0', haze: [0.15, 0.3], rays: 0.4 },
    dawn: { top: '#ffd9b8', mid: '#7fb8c0', deep: '#35608a', sun: '#ffd0a0', si: 2.6, hs: '#c0d8e0', hg: '#c89a78', hi: 0.85, ca: 0.8, ray: 0.5, ex: 1.0, fog: 0.014, rim: '#ffd0a0', haze: [0.35, 0.5], rays: 0.7 },
    day: { top: '#a8ece0', mid: '#3fb0b8', deep: '#1a6088', sun: '#fff0c8', si: 2.9, hs: '#a0e0dc', hg: '#c8a070', hi: 0.85, ca: 0.9, ray: 0.5, ex: 0.98, fog: 0.014, rim: '#d8fff0', haze: [0.28, 0.5], rays: 0.7 },
    dusk: { top: '#ffa078', mid: '#2f9cc0', deep: '#2a4a90', sun: '#ffb27a', si: 2.9, hs: '#b8b4dc', hg: '#b07c78', hi: 0.95, ca: 0.9, ray: 0.55, ex: 1.06, fog: 0.0125, rim: '#ffc08a', haze: [0.1, 0.6], rays: 0.3 } }
];
const lkKeys0 = KEYS.map(k => Object.assign({}, k, { rim: C('#000000'), vein: C('#000000'), glow: 1, haze: [0, 0], rays: 0 }));
const lkSlot = ['night', 'night', 'dawn', 'day', 'day', 'dusk', 'night', 'night'];
const lkSun0 = SUN_DIR.clone(), lkGrass = scene.children.find(o => o.isInstancedMesh && o.count > 500);
let lkComp = null, lkRays, lkGrade, lkPaint, lkRayMesh = {}, lkRayBase = raysM;

const applyTime0 = applyTime;
applyTime = h => {
  applyTime0(h); if (!LK.id) return;
  let i = 0; while (i < KEYS.length - 2 && h > KEYS[i + 1].h) i++;
  const a = KEYS[i], b = KEYS[i + 1], t = smooth(0, 1, (h - a.h) / Math.max(0.001, b.h - a.h));
  LU.uRim.value.copy(a.rim).lerp(b.rim, t); LU.uVein.value.copy(a.vein).lerp(b.vein, t); LU.uGlow.value = lerp(a.glow, b.glow, t);
  LU.uFogD.value = lerp(a.fog, b.fog, t); LU.uHaze.value.set(lerp(a.haze[0], b.haze[0], t), lerp(a.haze[1], b.haze[1], t));
  LK.rays = lerp(a.rays, b.rays, t); if (LK.rayM) { LK.rayM.uniforms.uI.value = raysM.uniforms.uI.value * 1.5; LK.rayM.uniforms.uCol.value.copy(raysM.uniforms.uCol.value); }
  if (scene.environmentIntensity !== undefined) scene.environmentIntensity = 0.6 - nightNow * 0.25;
  diver.lamp.intensity *= 0.4;
  if (bloom) { bloom.strength = 0.3 + nightNow * 0.22; bloom.threshold = lerp(0.95, 0.75, nightNow); }
};

// ---------------------------------------------------------------- finishing passes: shafts of light, paint and colour
const QUADV = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }';
function buildPasses() {
  lkRays = new ShaderPass({ uniforms: { tDiffuse: { value: null }, uSun: { value: new THREE.Vector2() }, uI: { value: 0 }, uCol: { value: C('#fff') }, uTime: U.time, uAsp: { value: 1 } }, vertexShader: QUADV,
    fragmentShader: `uniform sampler2D tDiffuse; uniform vec2 uSun; uniform float uI; uniform float uTime; uniform float uAsp; uniform vec3 uCol; varying vec2 vUv;
      void main(){ vec4 s = texture2D(tDiffuse, vUv); vec2 to = uSun - vUv; float L = length(to); vec2 st = to / L * min(L, 0.62) / ${PHONE ? '12.0' : '22.0'};
        float j = fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5), g = 0.0, w = 1.0, ws = 0.0; vec2 p = vUv + st * j;
        for (int i = 0; i < ${PHONE ? 12 : 22}; i++) { vec3 c = texture2D(tDiffuse, clamp(p, 0.002, 0.998)).rgb; float inside = step(p.y, 1.0) * step(0.0, p.x) * step(p.x, 1.0); g += smoothstep(0.25, 1.1, dot(c, vec3(0.25, 0.5, 0.25))) * w * mix(0.8, 1.0, inside); ws += w; w *= 0.965; p += st; }
        vec2 q = vec2(to.x * uAsp, to.y); float a = atan(q.x, q.y); float sh = 0.55 + 0.45 * sin(a * 23.0 + uTime * 0.16) * sin(a * 41.0 - uTime * 0.11 + 1.3) + 0.35 * sin(a * 9.0 + uTime * 0.07);
        s.rgb += uCol * (g / ws) * max(sh, 0.0) * uI * 0.42 * smoothstep(1.7, 0.1, L); gl_FragColor = s; }` });
  lkPaint = new ShaderPass({ uniforms: { tDiffuse: { value: null }, uPx: { value: new THREE.Vector2() } }, vertexShader: QUADV,
    fragmentShader: `uniform sampler2D tDiffuse; uniform vec2 uPx; varying vec2 vUv; const int R = ${PHONE ? 2 : 3};
      void main(){ vec3 m[4]; vec3 v[4]; float n = float((R + 1) * (R + 1)); 
        for (int k = 0; k < 4; k++) { m[k] = vec3(0.0); v[k] = vec3(0.0); vec2 o = vec2(k == 0 || k == 2 ? -float(R) : 0.0, k < 2 ? -float(R) : 0.0);
          for (int y = 0; y <= R; y++) for (int x = 0; x <= R; x++) { vec3 c = texture2D(tDiffuse, vUv + (vec2(float(x), float(y)) + o) * uPx).rgb; m[k] += c; v[k] += c * c; } }
        float best = 1e9; vec3 col = vec3(0.0); for (int k = 0; k < 4; k++) { m[k] /= n; v[k] = abs(v[k] / n - m[k] * m[k]); float s = v[k].r + v[k].g + v[k].b; if (s < best) { best = s; col = m[k]; } }
        vec3 W = vec3(0.3, 0.6, 0.1); float gx = dot(m[1] + m[3] - m[0] - m[2], W), gy = dot(m[2] + m[3] - m[0] - m[1], W), e = smoothstep(0.16, 0.6, length(vec2(gx, gy)));
        col = mix(col, col * vec3(0.42, 0.34, 0.5), e * 0.45); gl_FragColor = vec4(col, 1.0); }` });
  lkGrade = new ShaderPass({ uniforms: { tDiffuse: { value: null }, uSat: { value: 1 }, uCon: { value: 1 }, uShade: { value: new THREE.Color() }, uLight: { value: new THREE.Color() }, uPaper: { value: 0 } }, vertexShader: QUADV,
    fragmentShader: `uniform sampler2D tDiffuse; uniform float uSat; uniform float uCon; uniform float uPaper; uniform vec3 uShade; uniform vec3 uLight; varying vec2 vUv;
      float h(vec2 p){ return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5); } float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }
      void main(){ vec3 c = texture2D(tDiffuse, vUv).rgb; float l = dot(c, vec3(0.3, 0.6, 0.1)); c = mix(vec3(l), c, uSat); c = (c - 0.46) * uCon + 0.46;
        c = mix(c, uShade, 0.22 * smoothstep(0.45, 0.0, l)); c *= mix(vec3(1.0), uLight, 0.6 * smoothstep(0.4, 1.0, l));
        vec2 p = gl_FragCoord.xy; float g = n(p * 0.45) * 0.5 + n(p * vec2(0.11, 0.17)) * 0.5; c *= 1.0 + (g - 0.5) * 0.11 * uPaper;
        vec2 v = vUv - vec2(0.5, 0.52); c *= 1.0 - dot(v, v) * 0.55; gl_FragColor = vec4(clamp(c, 0.0, 1.0) + (h(p) - 0.5) / 200.0, 1.0); }` });
  const P = composer.passes; composer.insertPass(lkRays, P.indexOf(bloom)); composer.addPass(lkPaint); composer.addPass(lkGrade); lkComp = composer;
}
// a soft light carried beside the camera, so the diver's face and brass always read clearly
const lkFill = new THREE.PointLight('#fff1dc', 0, 16, 1.1); scene.add(lkFill);

// ---------------------------------------------------------------- switching looks
function lkInit() { LK.ready = true; if (!TEST) buildPasses(); lkSaved = { sand: terrain.material.color.clone(), grass: lkGrass.material.color.clone(), fov: camera.fov }; }
let lkSaved;
function setLook(id) {
  if (!LK.ready) lkInit();
  const L = LOOKS[id]; LK.id = id; LK.on.value = id ? 1 : 0;
  if (id && !LK.common) { LK.common = buildCommon(); scene.add(LK.common); }
  if (id && !LK.groups[id]) { LK.groups[id] = L.build(); scene.add(LK.groups[id]); }
  for (const [k, g] of Object.entries(LK.groups)) g.visible = +k === id;
  if (LK.common) { LK.common.visible = !!id; LK.oldRocks.visible = !id; }
  dome.visible = !id; lkDome.visible = !!id; whale.root.visible = school.mesh.visible = !id; lkFill.intensity = id ? 9 : 0;
  for (const m of [M.brass, M.brassDark, M.copper]) m.envMapIntensity = id ? 2.4 : 1;
  home.g.traverse(o => { if (o.isMesh && o.material.metalness > 0.1) { o.material.envMapIntensity = id ? 2.2 : 1; if (o.material.vertexColors) o.material.emissive.set(id ? '#54301f' : '#000000'); } });
  for (let i = colliders.length - 1; i >= 0; i--) if (LK.colliders.includes(colliders[i])) colliders.splice(i, 1);
  if (id) colliders.push(...LK.colliders.filter(c => !c.look || c.look === id));
  KEYS.forEach((k, i) => { Object.assign(k, lkKeys0[i]); if (id) { const s = L[lkSlot[i]]; for (const q of Object.keys(s)) k[q] = typeof s[q] === 'string' ? C(s[q]) : s[q]; } });
  SUN_DIR.copy(lkSun0); if (id) SUN_DIR.set(...L.sun).normalize(); domeU.uSunDir.value.copy(SUN_DIR);
  // shafts of light that lean with this look's sun
  const base = scene.children.find(o => o.material === raysM); base.visible = !id;
  if (id && !lkRayMesh[id]) { const m = buildRays(); lkRayMesh[id] = scene.children[scene.children.length - 1]; lkRayMesh[id].userData.m = m; }
  for (const [k, m] of Object.entries(lkRayMesh)) m.visible = +k === id;
  LK.rayM = id ? lkRayMesh[id].userData.m : null;
  terrain.material.color.copy(id ? C(L.sand) : lkSaved.sand); lkGrass.material.color.copy(id ? C(L.grass) : lkSaved.grass);
  LU.uToon.value = L.toon || 0; LU.uBand.value.set(...(L.band || [-0.04, 0.72])); lkDomeU.uAur.value = L.aur || 0;
  if (lkComp) { lkRays.enabled = lkGrade.enabled = !!id; lkPaint.enabled = !!L.paint; if (id) { const u = lkGrade.uniforms; u.uSat.value = L.sat; u.uCon.value = L.con; u.uShade.value.set(L.shade); u.uLight.value.set(L.light); u.uPaper.value = L.paint ? 1 : 0; } }
  camera.fov = id ? (PHONE ? 58 : 52) : lkSaved.fov; resize();
  G.camPitch = id ? 0.26 : 0.62; G.camDist = id ? 8.6 : 9.5;
  lkAll(scene); peekHour = id ? L.hour : 12; watch.hour = peekHour; applyTime(peekHour); frame.h = peekHour;
  document.querySelectorAll('#looks [data-look]').forEach(b => b.setAttribute('aria-pressed', String(+b.dataset.look === id)));
}

// the whole reef goes pale, then colour races outwards from wherever you stand
function wakeReef() {
  LK.wake = 0; PATCHES.forEach((p, i) => { LU.uRest.value[i] = 0; p.wakeAt = 1.6 + Math.hypot(p.x - D.pos.x, p.z - D.pos.z) * 0.09; p.woke = false; if (S.restored[p.id]) p.u.uSpread.value = 0; });
}
const worldTick0 = worldTick;
worldTick = (dt, t) => {
  worldTick0(dt, t);
  if (LK.wake !== undefined) {
    LK.wake += dt; let busy = false;
    PATCHES.forEach((p, i) => { if (!S.restored[p.id]) return; const k = LK.wake - p.wakeAt; if (k < 0) { busy = true; return; }
      if (!p.woke) { p.woke = true; sfx('bloom'); swellMusic(); for (let n = 0; n < 45; n++) { const a = Math.random() * TAU, e = Math.random() * 1.3, s = 2 + Math.random() * 4; glow.emit(p.x, groundH(p.x, p.z) + 0.6, p.z, Math.cos(a) * Math.cos(e) * s, Math.sin(e) * s, Math.sin(a) * Math.cos(e) * s, C(p.pal[n % 6]).multiplyScalar(2), 0.2 + Math.random() * 0.2, 1.8 + Math.random(), 4); } }
      p.u.uSpread.value = Math.min(p.r + 3, k * 4); LU.uRest.value[i] = k * 9; if (k < 7) busy = true; });
    if (!busy) LK.wake = undefined;
  } else PATCHES.forEach((p, i) => { const on = S.restored[p.id] || p.u.uSpread.value > 0.5, v = LU.uRest.value; v[i] = on ? Math.min(70, v[i] + dt * 8) : Math.max(0, v[i] - dt * 60); });
  if (!LK.id) return;
  const tk = LK.groups[LK.id].userData.tick; tk && tk(t);
};
const cameraTick0 = cameraTick;
cameraTick = (dt, t) => {
  if (LK.id && watch.on) G.camPitch = 0.27 + Math.sin(t * 0.05) * 0.04;
  cameraTick0(dt, t); if (!LK.id) return;
  if (G.mode === 'title') { camera.position.set(-3.5 + Math.sin(t * 0.06) * 2.2, 0, 5.5); camera.position.y = groundH(camera.position.x, camera.position.z) + 2.6; camera.lookAt(-1.5, 5.6, -16); }
  else {
    const r = Math.hypot(camera.position.x, camera.position.z), far = 36; if (r > far) { camera.position.x *= far / r; camera.position.z *= far / r; }
    const f = groundH(camera.position.x, camera.position.z) + 0.9; if (camera.position.y < f) camera.position.y = f;
    tmpV.copy(G.camTarget); tmpV.y += lerp(2.05, 0, smooth(0.25, 0.9, G.camPitch)); camera.lookAt(tmpV); // look up towards the light when the camera is low
  }
  tmpV.set(1.6, 0.9, 0).applyQuaternion(camera.quaternion); lkFill.position.copy(camera.position).lerp(G.camTarget, 0.55).add(tmpV);
  camera.updateMatrixWorld(); lkDome.position.copy(camera.position); lkDomeU.uCamP.value.copy(camera.position);
  if (!lkComp) return;
  tmpV.copy(SUN_DIR).transformDirection(camera.matrixWorldInverse); const vis = smooth(-0.15, 0.45, -tmpV.z), T = Math.tan(camera.fov * PI / 360), z = Math.max(0.2, -tmpV.z);
  lkRays.uniforms.uSun.value.set(0.5 + tmpV.x / z / T / camera.aspect * 0.5, 0.5 + tmpV.y / z / T * 0.5); lkRays.uniforms.uI.value = LK.rays * vis; lkRays.uniforms.uCol.value.copy(domeU.uSun.value).lerp(domeU.uTop.value, 0.35); lkRays.uniforms.uAsp.value = camera.aspect;
  lkPaint.uniforms.uPx.value.set(0.9 / (H * camera.aspect), 0.9 / H).multiplyScalar(Math.max(1, H / 800)); lkRays.enabled = bloom.enabled && LK.rays * vis > 0.02;
};

// ---------------------------------------------------------------- the picker
{
  const bar = document.createElement('div'); bar.id = 'looks'; bar.setAttribute('role', 'group'); bar.setAttribute('aria-label', 'Choose a look');
  bar.innerHTML = LOOKS.map((l, i) => `<button data-look="${i}" aria-pressed="false">${l.name}</button>`).join('') + '<button id="wake" aria-label="Wake the reef">Wake<span> the reef</span></button>';
  document.body.appendChild(bar);
  bar.addEventListener('click', e => { const b = e.target.closest('button'); if (!b || !ready || bar.classList.contains('busy')) return; if (b.id === 'wake') { audioStart(); wakeReef(); } else { bar.classList.add('busy'); setTimeout(() => { setLook(+b.dataset.look); bar.classList.remove('busy'); }, 30); } b.blur(); });
  addEventListener('keydown', e => { if (/^Digit[1-4]$/.test(e.code) && ready) setLook(+e.code[5] - 1); if (e.code === 'KeyB' && ready) wakeReef(); });
}
// start out on the open sand, facing the big view, instead of tucked against the front door
const placeDiverAtHome0 = placeDiverAtHome;
placeDiverAtHome = () => { placeDiverAtHome0(); if (LK.id === 0 && LK.ready) return; D.pos.set(-1, groundH(-1, -6), -6); D.yaw = PI + 0.15; G.camYaw = 0.0; };
const makePortraits0 = makePortraits;
makePortraits = () => { makePortraits0(); // start with everyone home and the reef in full colour, so the art can be judged
  if (!mainState.lab) { mainState.lab = mainState.intro = true; PATCHES.forEach(p => { S.restored[p.id] = true; }); ORDER.forEach(id => { S.friends[id] = true; }); save(); applyState(); placeDiverAtHome(); }
  setLook(1); LU.uRest.value.fill(70);
};
