// ---------------------------------------------------------------- the diver's wardrobe
// Everything is free to wear from the start. The outfit is kept apart from the reef's save, so it
// survives a fresh reef and is still worn in watch me play.
const HELMETS = { // colour, then metalness and roughness for anything that isn't glossy paint
  brass: ['Polished brass', '#d6a246', 0.92, 0.26], coral: ['Coral', '#f0563f'], sun: ['Sunshine', '#f7b718'], glass: ['Sea glass', '#4cc3a0'],
  lagoon: ['Lagoon', '#1f86c9'], lilac: ['Lilac', '#9a78e6'], shell: ['Shell pink', '#f58bab'], pearl: ['Pearl', '#f1e9dc', 0.25, 0.2],
};
const SUITS = { // suit, gloves and belt, boots
  canvas: ['Old canvas', '#d6a964', '#7a4e33', '#4d5862'], coral: ['Coral', '#e8674f', '#8a3f35', '#5b4650'], kelp: ['Kelp', '#6f9e55', '#6a4a2c', '#40554a'], lagoon: ['Lagoon', '#3796c4', '#f0b455', '#35506e'],
  lilac: ['Lilac', '#a287dc', '#5c4a8c', '#4c4770'], rose: ['Rose', '#ee88a6', '#a4506c', '#6b4a5c'], cream: ['Cream', '#efe3cb', '#b57f4d', '#7a6250'], navy: ['Midnight', '#33457c', '#d79a4a', '#2b3350'],
};
const svgI = s => '<svg viewBox="0 0 24 24">' + s + '</svg>';
const TOPS = {
  none: ['Just the helmet', svgI('<circle cx="12" cy="12" r="7" stroke-dasharray="2.5 3.2"/>')],
  star: ['Starfish', svgI('<path fill="#ff9a5c" stroke="#ffd2a8" d="M12 3l2.6 6 6.4.5-4.9 4.2 1.6 6.300L12 16.5 6.3 20l1.6-6.300L3 9.5 9.4 9z"/>')],
  flower: ['Sea daisy', svgI('<g fill="#ff9ec4" stroke="none"><circle cx="12" cy="6.5" r="3.6"/><circle cx="17.2" cy="10.3" r="3.6"/><circle cx="15.2" cy="16.4" r="3.6"/><circle cx="8.8" cy="16.4" r="3.6"/><circle cx="6.8" cy="10.3" r="3.6"/></g><circle cx="12" cy="12" r="3.2" fill="#ffd75e" stroke="none"/>')],
  bow: ['Ribbon bow', svgI('<path fill="#ffc93f" stroke="#fff0b8" d="M12 12C9 7 4 6 3.5 8v8c.5 2 5.5 1 8.5-4zM12 12c3-5 8-6 8.5-4v8c-.5 2-5.5 1-8.5-4z"/>')],
  spin: ['Propeller', svgI('<path stroke="#ff8a7a" stroke-width="4" d="M4 9h7"/><path stroke="#6ad6ff" stroke-width="4" d="M13 9h7"/><path d="M12 9v7M7 19c1-4 9-4 10 0"/>')],
  crown: ['Shell crown', svgI('<path fill="#ffd98a" stroke="#fff3cf" d="M4 18l-1-9 5 3.500L12 5l4 7.500L21 9l-1 9z"/>')],
};
const LOOK_KEY = 'weefling-look', LOOK0 = { helmet: 'brass', suit: 'canvas', top: 'none' }, RACKS = { helmet: HELMETS, suit: SUITS, top: TOPS };
const look = { ...LOOK0 };
try { const l = JSON.parse(localStorage.getItem(LOOK_KEY) || '{}'); for (const k in RACKS) if (Object.hasOwn(RACKS[k], l[k])) look[k] = l[k]; } catch (e) {}

const topper = new THREE.Group(); diver.head.add(topper); // rests on the crown of the helmet, y up and z forward
const tops = {}; // built the first time each is worn
function buildTop(kind) {
  const g = new THREE.Group();
  if (kind === 'star') {
    const pts = [], col = std('#ff8a4a', { phys: true, r: 0.6, cc: 0.3 }), dots = [];
    for (let i = 0; i < 5; i++) { const a = i / 5 * TAU, dx = Math.sin(a), dy = Math.cos(a); pts.push(tubeVar([0, 0.07, 0.14, 0.2].map((r, k) => new V3(dx * r, dy * r, -k * k * 0.008)), k => 0.062 - k * 0.034, 10)); for (const r of [0.07, 0.13]) dots.push(sph(0.012, dx * r, dy * r, 0.05 - r * 0.12, 1, 1, 0.6, 6, 4)); }
    pts.push(sph(0.07, 0, 0, 0, 1, 1, 0.9)); mk(merge(pts), col, 0, 0, 0, g); mk(merge(dots), std('#ffe0b8', { r: 0.6 }), 0, 0, 0, g, false);
    g.position.set(0.29, 0.31, 0.29); g.lookAt(0.7, 0.72, 0.85); g.rotateZ(0.3); // clinging to one side
  } else if (kind === 'flower') {
    const pet = []; for (let i = 0; i < 7; i++) { const a = i / 7 * TAU; const p = new THREE.SphereGeometry(0.075, 14, 10); p.scale(0.8, 1.25, 0.4); p.translate(0, 0.115, 0); p.rotateX(-0.25); p.rotateZ(a); pet.push(p); }
    mk(merge(pet), std('#ff86b6', { phys: true, r: 0.5, sheen: 0.6 }), 0, 0, 0, g); mk(new THREE.SphereGeometry(0.065, 16, 12), std('#ffd34e', { r: 0.6 }), 0, 0, 0.025, g);
    g.position.set(-0.3, 0.32, 0.29); g.lookAt(-0.7, 0.72, 0.95);
  } else if (kind === 'bow') {
    const m = std('#ffc02e', { phys: true, r: 0.5, cc: 0.3, sheen: 0.5 });
    for (const s of [-1, 1]) { const l = new THREE.SphereGeometry(0.14, 20, 14), p = l.attributes.position; for (let i = 0; i < p.count; i++) { const k = p.getX(i) / 0.14 * 0.5 + 0.5; p.setY(i, p.getY(i) * lerp(0.25, 0.95, k)); p.setZ(i, p.getZ(i) * lerp(0.35, 0.55, k)); } l.computeVertexNormals(); l.translate(0.16, 0, 0); const o = mk(l, m, 0, 0.09, 0, g); o.rotation.set(0, s < 0 ? PI : 0, s * 0.22); }
    mk(new THREE.SphereGeometry(0.058, 16, 12), m, 0, 0.09, 0, g); g.position.set(0, 0.5, 0.02); g.scale.setScalar(1.35);
  } else if (kind === 'spin') {
    mk(new THREE.CylinderGeometry(0.014, 0.018, 0.16, 8), M.brassDark, 0, 0.08, 0, g); mk(new THREE.SphereGeometry(0.16, 20, 8, 0, TAU, 0, 0.75), std('#fff1d6', { phys: true, r: 0.5 }), 0, -0.13, 0, g);
    const r = new THREE.Group(); r.position.y = 0.17; g.add(r); g.userData.rotor = r;
    for (const s of [-1, 1]) { const b = mk(new THREE.SphereGeometry(0.13, 16, 10), std(s < 0 ? '#f0563f' : '#2f9fdc', { phys: true, r: 0.35, cc: 0.8 }), s * 0.13, 0, 0, r); b.scale.set(1, 0.1, 0.42); b.rotation.x = s * 0.4; }
    mk(new THREE.SphereGeometry(0.035, 12, 8), M.brass, 0, 0.005, 0, r); g.position.set(0, 0.5, -0.02); g.scale.setScalar(1.45); g.rotation.x = 0.16;
  } else if (kind === 'crown') {
    const gold = std('#f2b632', { phys: true, m: 0.75, r: 0.28, cc: 0.6 }), pink = std('#ffb3c6', { phys: true, r: 0.35, cc: 0.8 }), pearl = std('#fdf6ff', { phys: true, r: 0.15, cc: 1 }), fans = [], ps = [];
    mk(new THREE.TorusGeometry(0.2, 0.024, 10, 36), gold, 0, 0.02, 0, g).rotation.x = PI / 2;
    for (let i = 0; i < 7; i++) { const a = i / 7 * TAU, big = i === 0 ? 1.3 : 1, ribs = []; for (let k = -2; k <= 2; k++) { const q = new THREE.SphereGeometry(0.02 * big, 8, 6); q.scale(1, 3, 0.8); q.translate(0, 0.055 * big, 0); q.rotateZ(k * 0.34); ribs.push(q); } const f = merge(ribs); f.rotateX(0.18); f.translate(0, 0.03, 0.2); f.rotateY(a); fans.push(f); ps.push(sph(0.022, Math.sin(a + TAU / 14) * 0.2, 0.06, Math.cos(a + TAU / 14) * 0.2, 1, 1, 1, 10, 8)); }
    mk(merge(fans), pink, 0, 0, 0, g); mk(merge(ps), pearl, 0, 0, 0, g); g.position.set(0, 0.44, 0.02); g.scale.setScalar(1.4); g.rotation.x = 0.1;
  }
  topper.add(g); return g;
}
function wear() { // dress the diver in whatever `look` says
  const h = HELMETS[look.helmet], s = SUITS[look.suit];
  M.paint.color.set(h[1]); M.paint.metalness = h[2] ?? 0.12; M.paint.roughness = h[3] ?? 0.3; M.paint.clearcoat = look.helmet === 'brass' ? 0.6 : 1;
  M.suit.color.set(s[1]); M.glove.color.set(s[2]); M.boot.color.set(s[3]);
  if (look.top !== 'none' && !tops[look.top]) { tops[look.top] = buildTop(look.top); learnSea(tops[look.top]); }
  for (const k in tops) tops[k].visible = k === look.top;
}
function outfitTick(dt) { // the propeller turns faster the quicker the diver goes
  const r = tops.spin && tops.spin.visible && tops.spin.userData.rotor; if (r) r.rotation.y += dt * (1.5 + D.speed * 4 + (D.ground ? 0 : 10));
}
wear();

function renderRacks() {
  for (const k in RACKS) {
    $('n' + k).textContent = RACKS[k][look[k]][0];
    $('sw' + k).innerHTML = Object.entries(RACKS[k]).map(([id, o]) => `<button data-id="${id}" aria-label="${o[0]}" aria-pressed="${id === look[k]}">${k === 'top' ? o[1] : `<i style="--c:${o[1]}"></i>`}</button>`).join('');
  }
}
function choose(part, id) {
  if (look[part] === id) return;
  look[part] = id; wear(); changed();
}
function changed() {
  try { localStorage.setItem(LOOK_KEY, JSON.stringify(look)); } catch (e) {}
  for (const k in RACKS) { $('n' + k).textContent = RACKS[k][look[k]][0]; for (const b of $('sw' + k).children) b.setAttribute('aria-pressed', b.dataset.id === look[k]); }
  sfx('find'); studio.wiggle = 1;
  for (let i = 0; i < 16; i++) { const a = i / 16 * TAU; glow.emit(D.pos.x + Math.cos(a) * 0.55, D.pos.y + 0.3 + Math.random() * 1.2, D.pos.z + Math.sin(a) * 0.55, Math.cos(a) * 0.5, 0.5, Math.sin(a) * 0.5, C('#fff0c0').multiplyScalar(1.3), 0.07, 0.9); }
}
for (const k in RACKS) $('sw' + k).addEventListener('click', e => { const b = e.target.closest('button'); if (b) choose(k, b.dataset.id); });
$('shuffle').addEventListener('click', () => { for (const k in RACKS) { const ids = Object.keys(RACKS[k]).filter(id => id !== look[k]); look[k] = ids[Math.floor(Math.random() * ids.length)]; } wear(); changed(); });
