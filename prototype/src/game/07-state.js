// ---------------------------------------------------------------- save state
const SAVE_KEY = 'weefling-v1';
const fresh = () => ({ v: 1, restored: {}, friends: {}, chat: {}, bond: {}, fav: {}, wish: { day: '', ids: [], done: [] }, bottle: '', intro: false, muted: false, whale: 0, came: {} });
function loadSave() { try { const s = JSON.parse(localStorage.getItem(SAVE_KEY) || 'null'); if (s && s.v === 1) return Object.assign(fresh(), s); } catch (e) {} return fresh(); }
let mainState = loadSave();
let S = mainState;
function save() { if (S !== mainState) return; try { localStorage.setItem(SAVE_KEY, JSON.stringify(mainState)); } catch (e) {} }
const todayKey = () => { const d = new Date(); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); };

// ---------------------------------------------------------------- build the world
const terrain = buildTerrain();
const rockGeo0 = buildRocks();
const grass = buildPlants();
PATCHES.forEach(buildPatch);
makeMaterials();
const diver = buildDiver(); scene.add(diver.root);
const home = buildHome();
const bottle = buildBottle();
const school = buildFish();
const gardens = new Garden(505);
buildGardens(rockGeo0, gardens);
const giants = buildGiants(gardens);
gardens.build(scene);
glow = new Pool(PHONE ? 300 : 500, TEX.glow, THREE.AdditiveBlending, 0.015);
puffs = new Pool(120, TEX.soft, THREE.NormalBlending, 0.02);
hearts = new Pool(60, TEX.heart, THREE.NormalBlending, 0.0);
bubbles = new Pool(160, TEX.bubble, THREE.NormalBlending, 0.01);
const snowM = buildSnow();
const raysM = buildRays();
const fill = new THREE.PointLight('#fff1dc', 9, 16, 1.1); scene.add(fill); // carried beside the camera, so faces and brass always read clearly
const extraJellies = [];
for (let i = 0; i < 5; i++) { const j = buildJelly(0.45 + i * 0.07); scene.add(j.root); extraJellies.push({ m: j, ph: i * 1.7, r: 2.5 + i * 0.6 }); }

const BUILD = { shelby: buildCrab, wisp: buildSeahorse, puff: buildPuffer, moss: buildTurtle, inky: buildOctopus, sola: buildManta, frill: buildNudi, lumen: () => buildJelly(1.1), noodle: buildEel, tumble: buildStar, bobbin: buildSeal, nell: buildNautilus, marigold: buildDugong, ember: buildBobtail };
const HOMES = {
  shelby: { x: HOME.x - 1.5, z: HOME.z + 4.5, r: 2.2, start: true, ground: true, helloR: 2.4 },
  wisp: { x: 15, z: 15, r: 1.8, start: true, y: 1.6, helloR: 2.6 },
  puff: { patch: 'sunny', r: 3, y: 1.3, helloR: 2.4, shy: true },
  moss: { patch: 'shelf', r: 5, y: 2.6, helloR: 3.0 },
  frill: { patch: 'garden', r: 2.4, ground: true, helloR: 2.0 },
  inky: { patch: 'arch', r: 2.0, ground: true, helloR: 2.4 },
  sola: { patch: 'deep', r: 6, y: 6, helloR: 3.4, shy: true },
  lumen: { patch: 'lantern', r: 2.2, y: 2.6, helloR: 2.8, night: true },
  // newcomers: `need` is how many patches must be blooming before they turn up, `where` finishes "Someone new has turned up..."
  noodle: { need: 1, x: -4.5, z: 3, r: 0, helloR: 2.6, where: 'in the middle of the reef' },
  tumble: { need: 2, x: -19, z: 8.5, r: 3.4, helloR: 2.4, where: 'past the pebble garden' },
  bobbin: { need: 3, x: 24, z: 0.5, r: 4, y: 0.9, helloR: 2.8, where: 'on the eastern sand' },
  nell: { need: 4, x: 22, z: 11, r: 4.5, y: 0.9, helloR: 2.6, where: 'beyond the near kelp' },
  marigold: { need: 5, x: -23, z: -12.5, r: 3.4, helloR: 3, where: 'past the blue deep' },
  ember: { need: 6, x: 1.5, z: 18.5, r: 2.6, y: 1.3, helloR: 2.6, where: 'behind your home' },
};
const creatures = {};
for (const id of ORDER) {
  const h = HOMES[id]; const p = h.patch ? PATCHES.find(q => q.id === h.patch) : null;
  if (p) { h.x = p.x; h.z = p.z; }
  const model = BUILD[id](); model.root.traverse(o => { if (o.isMesh && !o.material.transparent) o.castShadow = true; });
  scene.add(model.root);
  const c = { id, h, model, pos: new V3(h.x, 0, h.z), vel: new V3(), yaw: Math.random() * TAU, target: new V3(h.x, 0, h.z), timer: 0, happy: 0, puffed: 0, vis: 0, present: false, arrive: null, still: 0, camo: 0, low: 0 };
  c.pos.y = groundH(c.pos.x, c.pos.z) + (h.y || 0);
  creatures[id] = c;
}

// ---------------------------------------------------------------- portraits for the journal
const PORTRAITS = {};
function makePortraits() {
  if (TEST) return;
  try {
    const cv = document.createElement('canvas'); cv.width = cv.height = 256;
    const r2 = new THREE.WebGLRenderer({ canvas: cv, antialias: true, preserveDrawingBuffer: true, alpha: true });
    r2.toneMapping = THREE.ACESFilmicToneMapping; r2.outputColorSpace = THREE.SRGBColorSpace;
    const ps = new THREE.Scene(); ps.environment = studioLight(r2); ps.environmentIntensity = 0.5;
    ps.add(new THREE.HemisphereLight('#bff2ff', '#e8d5b0', 1.6)); const dl = new THREE.DirectionalLight('#fff2d8', 2.6); dl.position.set(2, 4, 3); ps.add(dl);
    const pc = new THREE.PerspectiveCamera(30, 1, 0.05, 50);
    // fit each model to the frame, whatever its size
    const shoot = (root, side, up, room, bust) => { // bust: [height, radius], for someone who is mostly underground
      ps.add(root); root.updateMatrixWorld(true); const box = new THREE.Box3();
      root.traverse(o => { if (o.isMesh && o.visible) box.expandByObject(o); });
      const mid = box.getCenter(new V3()), rad = bust ? bust[1] : box.getSize(new V3()).length() / 2; if (bust) mid.y = bust[0];
      pc.position.set(side, up, 1).normalize().multiplyScalar(rad * room / Math.sin(PI / 12)).add(mid); pc.lookAt(mid);
      r2.setClearColor(0x000000, 0); r2.render(ps, pc); ps.remove(root); return cv.toDataURL('image/png');
    };
    for (const id of ORDER) {
      const m = BUILD[id](); m.anim && m.anim(1.2, { moving: 0, happy: 0, puffed: 0, night: 0.2, vis: 1 });
      PORTRAITS[id] = shoot(m.root, 0.55, 0.25, 0.85, m.bust);
    }
    for (const id of ORDER) PORTRAITS['gift-' + id] = shoot(buildTreasure(BONDS[id].gift.kind), 0.3, 0.4, 0.95); // their keepsakes
    { const m = buildWick(); m.anim(1.2, { happy: 0, lit: 1 }); PORTRAITS.wick = shoot(m.root, 0.55, 0.25, 0.85); }
    for (const t of [DECOR, BELL]) for (const k in t) PORTRAITS['make-' + k] = shoot(iconModel(t, k), 0.4, k === 'step' ? 1.6 : 0.4, 0.97); // things to make
    r2.dispose(); r2.forceContextLoss && r2.forceContextLoss();
  } catch (e) { console.warn('portraits', e); }
}
