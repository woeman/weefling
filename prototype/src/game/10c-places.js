// ---------------------------------------------------------------- going to Tidewick and back, and what there is to do there
// S.town: lamps already lit, met (Wick), seen (been there), told (heard that the gate opened)
const townS = () => S.town || (S.town = { lamps: {}, met: false, seen: false, told: false });
const litCount = () => Object.keys(townS().lamps).length;
const GATE_FRIENDS = 3;
const goodFriends = () => ORDER.filter(id => S.friends[id] && levelOf(id) >= 1).length;
const gateLit = () => watch.on ? (Object.keys(S.restored).length >= 5 ? 3 : Math.min(2, goodFriends())) : townS().seen ? 3 : Math.min(3, goodFriends()); // once open it never shuts
const gateOpen = () => gateLit() >= GATE_FRIENDS;
let town = null; // built on the first visit
const spread = LAMPS.map(() => 0); // how far colour has run from each lamp

LINES.wick = { name: 'Wick', kind: 'Lamplighter',
  first: "A visitor! With a lamp of your own, even. I'm Wick. I light this village. Well. I did, until my own light went out.",
  dark: ["Would you do the next one? I'd do it myself, but I've no spark to lend.", "Every lamp remembers being lit. They only need reminding.", "I still do my rounds. It's harder to feel useful in the dark, but I'm punctual.", "That bell hasn't rung since the water came in. It's waiting for someone to be home."],
  lit: ["Oh! Look at the colour come back. That door was always blue. I'd started to doubt it.", "That's two. Someone's kettle just went on. I heard it.", "Three! We're halfway, and I'm not even crying. That's just the sea.", "Four. The crabs are coming out. They took the good teacups, you know. I let them.", "Only one more. I've gone all fluttery. It might be the current.", "That's all of them. Look at it. Look at me! I'm glowing. Am I glowing? I'm glowing."],
  day: ["Good timing. I've just finished polishing the sun off everything.", "The boats float up on their ropes like kites. Nobody ever told them which way was down.", "I leave one window dark each night, in case someone wants a rest from being cheerful.", "The crabs hold a tea party at four. There's no tea. They're very strict about it.", "Give the bell a ring if you're passing. It gets lonely between o'clocks."],
  night: ["This is my favourite part. Every lamp on, and no one in a hurry.", "I used to think I was the only light down here. Then you walked in with one on your hat.", "From the hill it looks like the stars moved in and brought their curtains."] };
VOICES.wick = { type: 'triangle', base: 67, span: 7, len: 0.12, gap: 0.15, glide: 3, wob: 0.3, rate: 8, cut: 2600, vol: 0.1 };
ICON.gate = '<path d="M5 21V11a7 7 0 0 1 14 0v10M3 21h18M9 21v-9a3 3 0 0 1 6 0v9"/>';
ICON.lamp = '<path d="M9 9h6l1.500 7h-9zM10 9V6h4v3M12 3v3M8 19h8"/>';
ICON.bell = '<path d="M6 16V11a6 6 0 0 1 12 0v5l1.500 2h-15zM10.500 20.500h3"/>';

// ---- the gate: an old stone arch on the reef, and its twin in the village
function buildGate() {
  const g = new THREE.Group(), R = rng(90), stones = [], brass = [], y = -0.5;
  for (const s of [-1, 1]) { let h = 0; for (let i = 0; i < 5; i++) { const t = 0.62 + R() * 0.12, b = new THREE.BoxGeometry(0.92 + R() * 0.16, t, 0.9 + R() * 0.16, 4, 4, 4); moveGeo(b, v => { v.multiplyScalar(1 - 0.22 * Math.pow(v.length(), 3)); }); b.rotateY((R() - 0.5) * 0.16); b.translate(s * 1.75, y + h + t / 2, 0); h += t; stones.push(strip(b)); } }
  for (let i = 0; i < 9; i++) { const a = (i + 0.5) / 9 * PI, b = new THREE.BoxGeometry(0.74, 0.92, 0.96 + R() * 0.14, 4, 4, 4); moveGeo(b, v => { v.multiplyScalar(1 - 0.2 * Math.pow(v.length(), 3)); v.x *= 1 + v.y * 0.3; }); b.rotateZ(a - PI / 2); b.translate(Math.cos(a) * 1.78, 2.75 + Math.sin(a) * 1.78, 0); stones.push(strip(b)); }
  const sg = weld(merge(stones)), a = C('#8fa3a3'), b = C('#e6d6b4'), m1 = C('#c9788f'), m2 = C('#7fa86a');
  vcolor(sg, (c, x, yy, z, nx, ny) => { const n = noise3(x * 1.2 + 3, yy * 1.2, z * 1.2); c.copy(a).lerp(b, smooth(0.35, 0.65, n)); if (ny > 0.2) c.lerp(n > 0.5 ? m1 : m2, smooth(0.2, 0.8, ny) * 0.75); });
  const sm = mk(sg, std('#ffffff', { vc: true, r: 0.9, ck: 0.8 }), 0, 0, 0, g); sm.receiveShadow = true;
  for (let i = 0; i < 40; i++) { const an = i / 40 * PI; brass.push(sph(0.05, Math.cos(an) * 1.32, 2.75 + Math.sin(an) * 1.32, 0.42, 1, 1, 1, 6, 5)); } mk(merge(brass), M.brass, 0, 0, 0, g, false);
  // three lamps over the arch, one for each good friend
  const lamps = [-0.62, 0, 0.62].map(k => { const an = PI / 2 - k, x = Math.cos(an) * 2.42, yy = 2.75 + Math.sin(an) * 2.42, m = new THREE.MeshStandardMaterial({ color: '#c4cdd0', emissive: '#ffb84f', emissiveIntensity: 0, roughness: 0.3 }); mk(new THREE.SphereGeometry(0.2, 18, 14), m, x, yy, 0.12, g, false).scale.y = 1.2; mk(new THREE.ConeGeometry(0.24, 0.18, 12), M.brass, x, yy + 0.28, 0.12, g, false); mk(new THREE.CylinderGeometry(0.13, 0.17, 0.12, 12), M.brass, x, yy - 0.24, 0.12, g, false);
    const h = new THREE.Sprite(new THREE.SpriteMaterial({ map: TEX.glow, color: '#ffbf62', blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, opacity: 0 })); h.position.set(x, yy, 0.2); h.scale.setScalar(1.7); g.add(h); return { m, h, k: 0 }; });
  // the still, shining water inside it
  const shape = new THREE.Shape(); shape.moveTo(-1.32, -0.5); shape.lineTo(1.32, -0.5); shape.lineTo(1.32, 2.75); shape.absarc(0, 2.75, 1.32, 0, PI, false); shape.lineTo(-1.32, -0.5);
  const wm = new THREE.ShaderMaterial({ uniforms: { uTime: U.time, uOn: { value: 0 } }, transparent: true, depthWrite: false, side: THREE.DoubleSide, vertexShader: 'varying vec2 vP; void main(){ vP = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `uniform float uTime; uniform float uOn; varying vec2 vP;
      void main(){ vec2 p = vP - vec2(0.0, 2.1); float r = length(p * vec2(1.0, 0.72)), a = atan(p.y, p.x);
        float w = sin(r * 9.0 - uTime * 1.6 + sin(a * 3.0 + uTime * 0.5) * 1.3) * 0.5 + 0.5, s = pow(0.5 + 0.5 * sin(a * 5.0 + r * 6.0 - uTime * 0.9), 4.0);
        vec3 c = mix(vec3(0.10, 0.50, 0.62), vec3(1.0, 0.78, 0.42), smoothstep(1.5, 0.0, r)); c += vec3(0.5, 0.9, 0.85) * w * 0.28 + vec3(1.0, 0.85, 0.6) * s * 0.35;
        gl_FragColor = vec4(mix(vec3(0.10, 0.24, 0.30), c, uOn), mix(0.32, 0.86, uOn));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }` });
  const w = new THREE.Mesh(new THREE.ShapeGeometry(shape, 24), wm); g.add(w);
  // a soft beam above it, to be found by
  const beam = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 20), new THREE.ShaderMaterial({ uniforms: { uI: { value: 0 }, uTime: U.time }, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: 'uniform float uI; uniform float uTime; varying vec2 vUv; void main(){ float e = pow(1.0 - abs(vUv.x * 2.0 - 1.0), 2.0); gl_FragColor = vec4(vec3(1.0, 0.78, 0.45) * e * pow(1.0 - vUv.y, 1.4) * uI * (0.85 + 0.15 * sin(uTime * 1.3 + vUv.y * 8.0)), 1.0); }' })); beam.position.y = 13; g.add(beam);
  return { g, lamps, wm, beam, on: 0 };
}
const gates = { reef: buildGate(), town: null };
{ const g = gates.reef.g; g.position.set(GATE.x, groundH(GATE.x, GATE.z) + 0.35, GATE.z); g.rotation.y = Math.atan2(-GATE.x, -GATE.z); scene.add(g); const c = Math.cos(g.rotation.y), s = Math.sin(g.rotation.y); for (const k of [-1.75, 1.75]) colliders.push({ x: GATE.x + k * c, z: GATE.z - k * s, r: 0.62 }); }
const BACK = { x: 7.3, z: 26.6, ry: -2.2 }; // the way home, to one side at the foot of Gate Street
function gateTick(gt, lit, beam, dt, t) {
  gt.on = damp(gt.on, lit >= 3 ? 1 : 0, 1.5, dt); gt.wm.uniforms.uOn.value = gt.on;
  gt.lamps.forEach((l, i) => { l.k = damp(l.k, i < lit ? 1 : 0, 2, dt); l.m.emissiveIntensity = l.k * (1.5 + nightNow); l.h.material.opacity = l.k * (0.55 + nightNow * 0.35 + Math.sin(t * 2 + i) * 0.08); });
  gt.beam.material.uniforms.uI.value = gt.on * beam * 0.5; gt.beam.rotation.y = Math.atan2(camera.position.x - gt.g.position.x, camera.position.z - gt.g.position.z) - gt.g.rotation.y;
}

// ---- travelling
const everywhere = new Set([hemi, sun, sun.target, fill, diver.root, dome, glow.pts, puffs.pts, hearts.pts, bubbles.pts, scene.children.find(o => o.material === snowM)]);
let held = [], guests = [];
const GUEST_SPOTS = [[3.6, 7.6], [-7.8, -2.6]];
// Everything belonging to the other place is lifted out of the scene, so it costs nothing to draw.
function swapPlace(to) {
  if (place.at === to) return;
  if (to === 'town') {
    if (!town) { town = buildTown(); gates.town = buildGate(); gates.town.g.position.set(TOWN_X + BACK.x, townH(BACK.x, BACK.z) + 0.35, BACK.z); gates.town.g.rotation.y = BACK.ry; town.root.updateMatrixWorld(); scene.add(gates.town.g); learnSea(gates.town.g); for (const k of [-1.75, 1.75]) colliders.push({ x: TOWN_X + BACK.x + k * Math.cos(BACK.ry), z: BACK.z - k * Math.sin(BACK.ry), r: 0.62 }); town.solid.push({ x: BACK.x, z: BACK.z, ry: BACK.ry, w: 2.9, d: 0.9, y: groundH(TOWN_X + BACK.x, BACK.z) + 5.6 }); }
    // two good friends come along, a different pair each day
    const day = Math.floor(Date.now() / 864e5), pool = ORDER.filter(id => S.friends[id] && creatures[id].present && !creatures[id].arrive && creatures[id].vis > 0.5 && levelOf(id) >= 1);
    guests = [0, 1].map(i => pool[(day + i) % pool.length]).filter((id, i, l) => id && l.indexOf(id) === i).map((id, i) => { const c = creatures[id], [x, z] = GUEST_SPOTS[i]; const was = c.h; c.h = { ...was, x: TOWN_X + x, z, r: Math.min(was.r, 2.4) }; c.pos.set(c.h.x, groundH(c.h.x, z) + (was.y || 0.05), z); c.target.copy(c.pos); c.vel.set(0, 0, 0); return { c, was }; });
    const stay = new Set([...everywhere, town.root, town.wick.root, gates.town.g, ...guests.map(g => g.c.model.root), ...Object.values(marks.s)]);
    held = scene.children.filter(o => !stay.has(o)); held.forEach(o => scene.remove(o));
    scene.add(town.root, town.wick.root, gates.town.g); place.at = 'town';
    LAMPS.forEach((l, i) => { SEA.uPC.value[i].set(l.x, l.z); spread[i] = townS().lamps[l.id] ? (litCount() === 6 ? 70 : 15) : 0; });
    wick.pos.copy(wickSpot()); wick.t = 0; townTick(0, G.t);
  } else {
    scene.remove(town.root, town.wick.root, gates.town.g); held.forEach(o => scene.add(o)); held = [];
    for (const g of guests) { const c = g.c; c.h = g.was; c.pos.set(c.h.x, groundH(c.h.x, c.h.z) + (c.h.y || 0.05), c.h.z); c.target.copy(c.pos); c.vel.set(0, 0, 0); } guests = [];
    place.at = 'reef'; if (say.who === wick) { say.t = 0; say.el.classList.remove('on'); }
    PATCHES.forEach((p, i) => { SEA.uPC.value[i].set(p.x, p.z); SEA.uRest.value[i] = S.restored[p.id] ? 70 : 0; });
  }
}
// called whenever a different reef is loaded, so nobody is left standing in a village they haven't found
function backToReef() { place.trip++; $('veil').classList.remove('on'); if (place.at === 'reef') return; swapPlace('reef'); placeDiverAtHome(); }
function travel(to) {
  const trip = ++place.trip; D.mode = 'away'; D.vel.set(0, 0, 0); $('veil').classList.add('on'); sfx('chime');
  for (let i = 0; i < 26; i++) setTimeoutGame(i * 0.03, () => bubbles.emit(D.pos.x + (Math.random() - 0.5) * 1.6, D.pos.y + Math.random() * 1.4, D.pos.z + (Math.random() - 0.5) * 1.6, 0, 1.4, 0, WHITE, 0.14 + Math.random() * 0.2, 2, 1));
  setTimeoutGame(1.1, () => {
    if (trip !== place.trip) return; swapPlace(to);
    if (to === 'town') { D.pos.set(TOWN_X + 0.2, 0, 24.6); D.yaw = PI; G.camYaw = 0; } else { const k = 1 - 3.2 / Math.hypot(GATE.x, GATE.z); D.pos.set(GATE.x * k, 0, GATE.z * k); D.yaw = Math.atan2(-GATE.x, -GATE.z); G.camYaw = D.yaw + PI; }
    D.pos.y = groundH(D.pos.x, D.pos.z); G.camTarget.set(D.pos.x, D.pos.y + (to === 'town' ? 9 : 1.25), D.pos.z); G.camPitch = 0.26; G.camClear = 1;
    if (to === 'town') { D.mode = 'intro'; D.introT = 0; } else D.mode = 'walk';
    setTimeoutGame(0.4, () => { if (trip !== place.trip) return; $('veil').classList.remove('on'); if (to === 'town') { const T = townS(), first = !T.seen; T.seen = true; save(); toast(first ? 'Tidewick, a village asleep under the sea.' : 'Tidewick', first ? 4.5 : 2.4); } });
  });
}

// ---- things to do
const near2 = (x, z) => Math.hypot(D.pos.x - x, D.pos.z - z);
const lampAct = l => ({ type: 'place', id: 'lamp-' + l.id, label: 'Light', icon: 'lamp', go: () => lightLamp(l) });
function placeAction(best, bd) { // what the action button would do in this place, unless something nearer already claimed it
  const offer = (d, r, a) => { if (d < r && d < bd) { bd = d; best = a; } };
  if (place.at === 'reef') { const d = near2(GATE.x, GATE.z); offer(d, 3.6, gateOpen() ? { type: 'place', id: 'gate', label: 'Go through', icon: 'gate', go: () => travel('town') } : { type: 'place', id: 'gate', label: 'Look', icon: 'gate', go: lookAtGate }); return best; }
  offer(near2(TOWN_X + BACK.x, BACK.z), 2.9, { type: 'place', id: 'back', label: 'Go home', icon: 'gate', go: () => travel('reef') });
  offer(wick.pos.distanceTo(tmpS.copy(D.pos).setY(D.pos.y + 1)) - 0.4, 2.5, { type: 'place', id: 'wick', label: townS().met ? 'Chat' : 'Say hello', icon: townS().met ? 'chat' : 'hello', go: chatWick });
  for (const l of LAMPS) if (!townS().lamps[l.id] && !l.lighting) offer(near2(TOWN_X + l.x, l.z) - 0.6, 2.4, lampAct(l));
  if (litCount() === 6) offer(near2(TOWN_X, -19.6), 2.2, { type: 'place', id: 'bell', label: 'Ring', icon: 'bell', go: () => ringBell(0.8) });
  return best;
}
function placeTaps(test) { // and what a tap on the picture can choose
  if (place.at === 'reef') { test(tmpS.copy(gates.reef.g.position).setY(gates.reef.g.position.y + 1.8), { type: 'place', id: 'gate', at: new V3(GATE.x * 0.93, 0, GATE.z * 0.93) }); return; }
  test(tmpS.copy(gates.town.g.position).setY(gates.town.g.position.y + 1.8), { type: 'place', id: 'back', at: new V3(TOWN_X + BACK.x - 1.4, 0, BACK.z - 1.1) });
  test(tmpS.copy(wick.pos).setY(wick.pos.y + 0.3), { type: 'place', id: 'wick', at: wick.pos });
  for (const l of LAMPS) if (!townS().lamps[l.id] && !l.lighting) test(l.head, { type: 'place', id: 'lamp-' + l.id, at: new V3(TOWN_X + l.x, 0, l.z) });
}
function lookAtGate() { const n = gateLit(); sfx('bubble'); toast(n ? `${n === 1 ? 'One lamp is' : 'Two lamps are'} lit. Each lamp waits for a good friend.` : 'An old gate with three dark lamps. Each one waits for a good friend.', 4.5); }
function lightLamp(l) { l.lighting = 0.001; l.from = D.pos.clone().add(new V3(0, 1.6, 0)); D.mode = 'light'; D.modeT = 0; D.vel.set(0, 0, 0); D.yaw = Math.atan2(TOWN_X + l.x - D.pos.x, l.z - D.pos.z); sfx('hop'); }
function lampLit(l) {
  const T = townS(); T.lamps[l.id] = true; save(); sfx('bloom'); G.shake = 0.2; const n = litCount();
  for (let i = 0; i < 46; i++) { const a = Math.random() * TAU, e = Math.random() * PI - PI / 2, v = 1 + Math.random() * 2.2; glow.emit(l.head.x, l.head.y, l.head.z, Math.cos(a) * Math.cos(e) * v, Math.sin(e) * v, Math.sin(a) * Math.cos(e) * v, C(['#ffd27a', '#ffb060', '#fff0c4'][i % 3]).multiplyScalar(1.8), 0.14 + Math.random() * 0.1, 1.5 + Math.random(), 4); }
  toast(n < 6 ? l.name + ' is awake.' : 'Tidewick is awake.');
  if (T.met) setTimeoutGame(1.6, () => { if (place.at === 'town') { wick.happy = 2; speak(wick, LINES.wick.lit[n - 1]); } });
  if (n === 6) { setTimeoutGame(2.2, () => ringBell(1.1)); for (let k = 0; k < 6; k++) setTimeoutGame(3 + k * 0.7, () => { const o = LAMPS[(k * 5) % 6].head; for (let i = 0; i < 40; i++) { const a = i / 40 * TAU; glow.emit(o.x, o.y + 6, o.z, Math.cos(a) * 3, 0.6 + Math.random(), Math.sin(a) * 3, C(['#ffd27a', '#ff9fc8', '#8ff0e0', '#c9b0ff'][k % 4]).multiplyScalar(2), 0.2, 2.2, 4); } }); }
}
function ringBell(k) {
  if (place.at !== 'town') return; town.swing = k;
  if (AU.on) for (let b = 0; b < 3; b++) for (const [r, g, d] of [[0.5, 0.05, 6], [1, 0.07, 4.5], [1.19, 0.035, 3.4], [1.5, 0.03, 2.6], [2, 0.03, 2], [2.74, 0.012, 1.2]]) note(mtof(64) * r, AU.ctx.currentTime + b * 1.45, d, g);
}

// ---- Wick, who does the rounds and always waits beside the next dark lamp
const wick = { id: 'wick', pos: new V3(TOWN_X, 2, 18), vel: new V3(), yaw: 0, happy: 0, target: new V3(), t: 0, n: 0, lit: 0, get model() { return town.wick; } };
const ROUNDS = [[2.6, 5], [-7, 1.6], [-13.4, 1.4], [-6, -6.8], [0.8, -13], [7.4, 0.8], [13, 2.6], [1.4, 12]];
const LAMP_SIDE = [[0.9, 17.8], [-2.6, 5.6], [-14.4, 1.6], [14.6, 3.2], [-10.4, -11.7], [1.6, -15.4]];
function wickSpot() {
  const next = LAMPS.findIndex(l => !townS().lamps[l.id] && !l.lighting), s = !townS().met ? [1.1, 19.4] : next >= 0 ? LAMP_SIDE[next] : ROUNDS[Math.floor(wick.t / 11) % ROUNDS.length];
  return tmpS.set(TOWN_X + s[0], townH(s[0], s[1]) + 1.25, s[1]);
}
function chatWick() {
  const T = townS(), L = LINES.wick; D.wave = 1.6; D.yaw = Math.atan2(wick.pos.x - D.pos.x, wick.pos.z - D.pos.z); wick.happy = 1.6; burstHearts(wick, 6);
  if (!T.met) { T.met = true; sfx('friend'); setTimeoutGame(2, () => toast('New friend: Wick')); speak(wick, L.first); save(); return; }
  const pool = litCount() < 6 ? L.dark : nightNow > 0.55 ? L.night.concat(L.day.slice(3)) : L.day; speak(wick, pool[wick.n++ % pool.length]);
}
function wickTick(dt, t) {
  wick.t += dt; wick.happy = Math.max(0, wick.happy - dt * 0.6); wick.lit = damp(wick.lit, litCount() === 6 ? 1 : 0, 0.8, dt);
  const d = near2(wick.pos.x, wick.pos.z), all = litCount() === 6, talking = say.t > 0 && say.who === wick && d < 4.5, stop = talking || (all && d < 3.2);
  if (!stop) steer(wick, wick.target.copy(wickSpot()), 1.9, dt, 1.4); else { wick.t -= dt; wick.vel.multiplyScalar(1 - Math.min(1, dt * 3)); wick.pos.addScaledVector(wick.vel, dt); }
  if (d < 6 && Math.hypot(wick.vel.x, wick.vel.z) < 0.7) wick.yaw = dampAng(wick.yaw, Math.atan2(D.pos.x - wick.pos.x, D.pos.z - wick.pos.z), 3, dt);
  if (d < 0.9) { tmpW.set(wick.pos.x - D.pos.x, 0, wick.pos.z - D.pos.z).normalize().multiplyScalar(0.9 - d); wick.pos.add(tmpW); }
  const r = town.wick.root; r.position.copy(wick.pos); r.rotation.y = wick.yaw; town.wick.anim(t, { happy: Math.min(1, wick.happy), lit: wick.lit });
}

function placeTick(dt, t) {
  if (place.at === 'town') { townTick(dt, t); return; }
  const lit = gateLit(), T = townS(); gateTick(gates.reef, lit, T.seen ? 0 : 1, dt, t);
  if (lit >= 3 && !T.told && G.mode === 'play' && D.mode === 'walk' && toastT <= 0) { T.told = true; save(); sfx('home'); toast('An old gate has lit up, out past the Sunny shallows.', 5.5); }
}
function townTick(dt, t) {
  const all = litCount() === 6, day = 1 - nightNow;
  LAMPS.forEach((l, i) => {
    const on = !!townS().lamps[l.id]; spread[i] = on ? Math.min(all ? 70 : 15, spread[i] + dt * (all ? 9 : 5)) : 0; SEA.uRest.value[i] = spread[i];
    l.k = damp(l.k || 0, on ? 1 : 0, 3, dt); l.halo.material.opacity = l.k * (0.14 + nightNow * 0.72 + Math.sin(t * 2.3 + i) * 0.04);
    l.seed.visible = l.core.visible = !on;
    if (!on) { // the spark waiting above, then flying from the diver's hands into the lantern
      const p = l.core.position, hx = l.head.x - TOWN_X; p.set(hx, l.head.y + 1.15 + Math.sin(t * 1.5 + i) * 0.14, l.head.z);
      if (l.lighting) { l.lighting += dt; const k = l.lighting, hand = tmpS.set(D.pos.x - TOWN_X + Math.sin(D.yaw) * 0.6, D.pos.y + 1.3, D.pos.z + Math.cos(D.yaw) * 0.6); if (k < 0.9) p.lerp(hand, easeOutCubic(k / 0.9)); else p.lerpVectors(hand, tmpV.set(hx, l.head.y, l.head.z), easeOutCubic(Math.min(1, (k - 0.9) / 0.8))); if (Math.random() < 0.5) glow.emit(p.x + TOWN_X, p.y, p.z, 0, 0.1, 0, C('#ffe2a0').multiplyScalar(1.6), 0.13, 0.9); if (k > 1.75) { l.lighting = 0; lampLit(l); } }
      else if (Math.random() < dt * 2) glow.emit(l.head.x, p.y - 0.1, p.z, (Math.random() - 0.5) * 0.2, -0.2, (Math.random() - 0.5) * 0.2, C('#fff0c0'), 0.08, 2, 4);
      l.seed.position.copy(p); l.seed.material.opacity = 0.75 + 0.25 * Math.sin(t * 2.2 + i);
    }
  });
  if (D.mode === 'light') { D.modeT += dt; const k = Math.min(1, D.modeT * 3); diver.arms.forEach((a, i) => { a.rotation.x = lerp(0, D.modeT < 1 ? -1.35 : -2.3, k); a.rotation.z = (i ? 1 : -1) * -0.25 * k; }); if (D.modeT > 2.3) D.mode = 'walk'; }
  // the one real light goes to whichever lit lamp is closest
  let b = null, bd = 1e9; for (const l of LAMPS) if (townS().lamps[l.id]) { const d = near2(l.head.x, l.head.z); if (d < bd) { bd = d; b = l; } }
  town.light.intensity = b ? damp(town.light.intensity, nightNow * 8 * smooth(16, 9, bd), 3, dt) : 0; if (b) town.light.position.set(b.head.x - TOWN_X, b.head.y - 0.1, b.head.z);
  // the clock keeps the hour the sky shows, the bell swings to a stop
  const h = frame.h ?? hourNow; town.hands[0].rotation.z = -(h % 12) / 12 * TAU; town.hands[1].rotation.z = -(h % 1) * TAU;
  town.swing = Math.max(0, town.swing - dt * 0.16); town.bell.rotation.x = Math.sin(t * 4.3) * town.swing * 0.55;
  for (const o of town.boats) { o.m.position.y = o.y + Math.sin(t * 0.7 + o.ph) * 0.22; o.m.rotation.set(Math.sin(t * 0.6 + o.ph) * 0.06, o.ry + Math.sin(t * 0.31 + o.ph) * 0.12, Math.sin(t * 0.8 + o.ph * 2) * 0.08); }
  town.shoals.count = Math.round(town.shoals.instanceMatrix.count * (0.1 + 0.9 * litCount() / 6));
  town.whale.root.visible = all; if (all) { const a = t * 0.04 + 2; town.whale.root.position.set(Math.cos(a) * 25, 19 + Math.sin(t * 0.13), Math.sin(a) * 25 - 4); town.whale.root.rotation.y = -a; town.whale.tick(t); }
  // chimneys and the fountain breathe bubbles once their lamp is lit
  if (dt && Math.random() < dt * 7) { const c = town.chimneys[Math.floor(Math.random() * town.chimneys.length)]; if (townS().lamps[LAMPS[nearestLamp(c.x - TOWN_X, c.z)].id]) bubbles.emit(c.x, c.y, c.z, (Math.random() - 0.5) * 0.2, 0.5, (Math.random() - 0.5) * 0.2, WHITE, 0.14 + Math.random() * 0.14, 5, 1); }
  if (townS().lamps.square && Math.random() < dt * 9) { const a = Math.random() * TAU; bubbles.emit(TOWN_X + Math.cos(a) * 0.3, groundH(TOWN_X, 0) + 1.8, Math.sin(a) * 0.3, Math.cos(a) * 0.5, 1.1, Math.sin(a) * 0.5, WHITE, 0.1 + Math.random() * 0.14, 3.2, 1); }
  // the teacup crabs: out for a wander, under the cup when boots come close
  for (const c of town.crabs) {
    const dd = near2(TOWN_X + c.x, c.z), scared = dd < 1.7 || (dd < 2.6 && D.speed > 1.9); c.hide = damp(c.hide, scared ? 1 : 0, scared ? 9 : 1.6, dt); c.wait -= dt;
    if (c.wait < 0) { const a = Math.random() * TAU, r = Math.random() * 1.7; c.tx = c.hx + Math.cos(a) * r; c.tz = c.hz + Math.sin(a) * r; c.wait = 3 + Math.random() * 4; }
    const dx = c.tx - c.x, dz = c.tz - c.z, l = Math.hypot(dx, dz), go = c.hide < 0.15 && l > 0.08; if (go) { c.x += dx / l * dt * 0.7; c.z += dz / l * dt * 0.7; c.yaw = dampAng(c.yaw, Math.atan2(dx, dz) + PI / 2, 6, dt); }
    c.root.position.set(c.x, townH(c.x, c.z) + 0.03, c.z); c.root.rotation.y = c.yaw; c.cup.position.y = -0.12 * c.hide + (go ? Math.abs(Math.sin(t * 13)) * 0.02 : 0); c.cup.rotation.z = -0.22 * (1 - c.hide); c.cup.rotation.x = go ? Math.sin(t * 13) * 0.05 : 0; c.body.scale.setScalar(1 - 0.45 * c.hide); c.body.visible = c.hide < 0.9;
  }
  wickTick(dt, t); gateTick(gates.town, 3, 0, dt, t);
}
// is this point inside a house? The camera asks, and comes in closer if so
function townBlocks(p) {
  if (place.at !== 'town') return false;
  for (const s of town.solid) { if (p.y > s.y) continue; const x = p.x - TOWN_X - s.x, z = p.z - s.z; if (x * x + z * z > 25) continue; const c = Math.cos(s.ry), n = Math.sin(s.ry); if (Math.abs(x * c - z * n) < s.w && Math.abs(x * n + z * c) < s.d) return true; }
  return false;
}
const placeNote = () => { const T = townS(), n = litCount(); return T.seen ? ' · Tidewick: ' + (n === 6 ? 'every lamp lit' : n + ' of 6 lamps lit') : ' · The old gate past the Sunny shallows: ' + gateLit() + ' of 3 lamps lit'; };

const placeLife = () => place.at === 'town' ? 1 + litCount() * 0.8 : Object.keys(S.restored).length; // how full the music sounds
function wickCard() {
  const T = townS(), L = LINES.wick; if (!T.seen) return '';
  return `<div class="card${T.met ? '' : ' unk'}">${PORTRAITS.wick ? `<img src="${PORTRAITS.wick}" alt="${T.met ? 'Wick, lamplighter' : 'Someone not yet met'}">` : '<div class="ph"></div>'}<span class="n">${T.met ? L.name : '???'}</span><span class="k">${T.met ? L.kind + ' of Tidewick' : 'Waits by the dark lamps in Tidewick.'}</span></div>`;
}

// ---- watch me play goes to see it too, late in the afternoon as the lamps begin to matter
const placeHour = want => place.at === 'town' ? 17.6 + litCount() * 0.36 : townS().seen ? Math.max(want, 19.8) : want;
const NODES = [[0.4, 21], [0.6, 12], [0, 6.2], [-5.8, 0.6], [5.8, 0.6], [0.4, -6.4], [0.6, -13], [-5.6, -5.6], [-12, 0.8], [12, 1.6], [-4.4, 1.9], [3.4, 3.2]];
function seesThrough(ax, az, bx, bz) { for (const c of colliders) { if (c.x < 200) continue; const x = c.x - TOWN_X, dx = bx - ax, dz = bz - az, k = clamp(((x - ax) * dx + (c.z - az) * dz) / (dx * dx + dz * dz || 1), 0, 1); if (k < 0.97 && Math.hypot(x - ax - dx * k, c.z - az - dz * k) < c.r + 0.4 && Math.hypot(ax - x, az - c.z) > c.r + 0.4) return false; } return true; }
function route(x, z) { // straight there if nothing is in the way, otherwise by the street corner that makes the shortest walk
  const ax = D.pos.x - TOWN_X, az = D.pos.z; if (seesThrough(ax, az, x, z)) return new V3(TOWN_X + x, 0, z);
  const cost = NODES.map(([u, v]) => seesThrough(u, v, x, z) ? Math.hypot(u - x, v - z) : 1e6); for (let k = 0; k < 4; k++) NODES.forEach(([u, v], i) => NODES.forEach(([p, q], j) => { const c = cost[j] + Math.hypot(u - p, v - q); if (c < cost[i] && seesThrough(u, v, p, q)) cost[i] = c; }));
  let b = 2, bd = 1e9; NODES.forEach(([u, v], i) => { const d = Math.hypot(u - ax, v - az), c = d + cost[i]; if (d > 0.7 && c < bd && seesThrough(ax, az, u, v)) { bd = c; b = i; } }); return new V3(TOWN_X + NODES[b][0], 0, NODES[b][1]);
}
const STROLL = [[0, 5.6], [2, -15.4], [6.2, 0.4]];
function placeGoal() {
  const T = townS();
  if (place.at === 'reef') return gateOpen() && !T.seen ? { kind: 'place', id: 'gate', pos: () => new V3(GATE.x * 0.95, 0, GATE.z * 0.95), r: 1.6, after: 7 } : null;
  if (!T.met) return { kind: 'place', id: 'wick', pos: () => route(wick.pos.x - TOWN_X, wick.pos.z), r: 1.7, after: 5 };
  const l = LAMPS.find(q => !T.lamps[q.id] && !q.lighting); if (l) return { kind: 'place', id: 'lamp-' + l.id, pos: () => route(l.x, l.z), r: 1.5, after: 3.6 };
  watch.stroll = (watch.stroll || 0) + 1; const s = STROLL[watch.stroll - 1]; if (s) return { kind: 'wander', pos: () => route(...s), r: 1, after: watch.stroll === 1 ? 6 : 4 };
  return { kind: 'place', id: 'back', pos: () => route(BACK.x - 1.4, BACK.z - 1.1), r: 1.2, after: 4 };
}
