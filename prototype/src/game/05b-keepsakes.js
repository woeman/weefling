// ---------------------------------------------------------------- little treasures: things to find and keepsakes from friends
// Each stands on y = 0, is about 0.4 across and faces +z.
function buildTreasure(kind) {
  const g = new THREE.Group();
  if (kind === 'bell') {
    const p = [[0.01, 0.34], [0.08, 0.33], [0.12, 0.26], [0.14, 0.14], [0.2, 0.05], [0.21, 0.03]].map(([x, y]) => new THREE.Vector2(x, y));
    const m = M.brass.clone(); m.side = THREE.DoubleSide; mk(new THREE.LatheGeometry(p, 24), m, 0, 0.02, 0, g);
    mk(new THREE.TorusGeometry(0.05, 0.016, 8, 16), M.brassDark, 0, 0.4, 0, g); mk(new THREE.SphereGeometry(0.045, 10, 8), M.brassDark, 0, 0.05, 0, g);
  } else if (kind === 'spiral') {
    const pts = []; for (let i = 0; i <= 60; i++) { const k = i / 60, a = k * TAU * 3.2, r = lerp(0.17, 0.01, k); pts.push(new V3(Math.cos(a) * r, 0.14 + k * 0.3, Math.sin(a) * r)); }
    const geo = tubeVar(pts, k => lerp(0.13, 0.012, k), 12); strip(geo);
    vcolor(geo, (c, x, y) => { c.set('#ffd9c2').lerp(C('#e58f86'), 0.5 + 0.5 * Math.sin(y * 42)); });
    mk(geo, std('#ffffff', { vc: true, phys: true, r: 0.3, cc: 0.7 }), 0, 0, 0, g); g.children[0].rotation.z = -0.25;
  } else if (kind === 'ribbon' || kind === 'kelpbow') {
    const m = std(kind === 'ribbon' ? '#ffc93f' : '#58b368', { phys: true, r: 0.5, cc: 0.3 });
    for (const s of [-1, 1]) {
      const loop = mk(new THREE.TorusGeometry(0.1, 0.035, 10, 20), m, s * 0.12, 0.24, 0, g); loop.scale.set(1.15, 0.8, 1.2); loop.rotation.z = s * 0.35;
      mk(tubeVar([new V3(0, 0.22, 0.02), new V3(s * 0.08, 0.12, 0.05), new V3(s * 0.17, 0.03, 0.03)], k => 0.035 - k * 0.012, 8), m, 0, 0, 0, g);
    }
    mk(new THREE.SphereGeometry(0.06, 14, 10), m, 0, 0.23, 0.02, g);
  } else if (kind === 'pebble') {
    const b = mk(new THREE.SphereGeometry(0.2, 24, 18), std('#a9b6bd', { phys: true, r: 0.6, cc: 0.3 }), 0, 0.15, 0, g); b.scale.set(1.1, 0.78, 0.95);
    for (const s of [-1, 1]) mk(new THREE.SphereGeometry(0.022, 10, 8), M.eye, s * 0.065, 0.18, 0.175, g, false);
    const sm = mk(new THREE.TorusGeometry(0.032, 0.008, 6, 14, PI), M.mouth, 0, 0.145, 0.185, g, false); sm.rotation.z = PI;
  } else if (kind === 'cup') {
    const p = [[0, 0], [0.1, 0], [0.11, 0.02], [0.15, 0.24], [0.135, 0.24], [0.1, 0.04], [0, 0.04]].map(([x, y]) => new THREE.Vector2(x, y));
    const m = std('#5b9fd6', { phys: true, r: 0.25, cc: 1, ds: true }); mk(new THREE.LatheGeometry(p, 24), m, 0, 0, 0, g);
    mk(new THREE.TorusGeometry(0.065, 0.02, 8, 18), m, 0.17, 0.13, 0, g); mk(new THREE.SphereGeometry(0.035, 10, 8), std('#c98b4a'), 0.02, 0.07, 0.02, g, false);
  } else if (kind === 'garden') {
    const p = [[0, 0], [0.12, 0], [0.2, 0.09], [0.18, 0.09], [0, 0.05]].map(([x, y]) => new THREE.Vector2(x, y));
    mk(new THREE.LatheGeometry(p, 24), std('#f3ead6', { phys: true, r: 0.35, cc: 0.6, ds: true }), 0, 0, 0, g);
    const R = rng(5), moss = []; for (let i = 0; i < 9; i++) { const a = R() * TAU, r = R() * 0.1; moss.push(sph(0.05 + R() * 0.03, Math.cos(a) * r, 0.1, Math.sin(a) * r, 1, 0.8, 1, 10, 8)); }
    mk(merge(moss), std('#6fbf5a', { r: 0.9 }), 0, 0, 0, g);
    mk(tubeVar([new V3(0, 0.1, 0), new V3(0.02, 0.22, 0), new V3(0, 0.32, 0.02)], () => 0.012, 6), std('#4f9a48'), 0, 0, 0, g);
    const pet = []; for (let i = 0; i < 5; i++) { const a = i / 5 * TAU; pet.push(sph(0.035, Math.cos(a) * 0.042, 0.33 + Math.sin(a) * 0.042, 0.03, 1, 1, 0.5, 10, 8)); }
    mk(merge(pet), std('#ff9ec4', { r: 0.5 }), 0, 0, 0, g); mk(new THREE.SphereGeometry(0.026, 10, 8), std('#ffd75e'), 0, 0.33, 0.045, g, false);
  } else if (kind === 'button') {
    const b = new THREE.Group(); b.position.y = 0.2; b.rotation.x = -0.25; g.add(b);
    mk(new THREE.CylinderGeometry(0.19, 0.19, 0.05, 32), M.brass, 0, 0, 0, b).rotation.x = PI / 2; mk(new THREE.TorusGeometry(0.17, 0.028, 10, 32), M.brass, 0, 0, 0.025, b);
    for (const x of [-1, 1]) for (const y of [-1, 1]) mk(new THREE.CylinderGeometry(0.024, 0.024, 0.02, 12), M.leather, x * 0.05, y * 0.05, 0.022, b, false).rotation.x = PI / 2;
  } else if (kind === 'glass') {
    const geo = new THREE.IcosahedronGeometry(0.17, 3); geo.scale(1.15, 0.95, 0.5);
    const m = new THREE.MeshPhysicalMaterial({ color: '#4fa8e8', roughness: 0.35, transparent: true, opacity: 0.85, clearcoat: 0.5, emissive: '#2f7fd0', emissiveIntensity: 0.35 });
    const o = mk(geo, m, 0, 0.17, 0, g); o.rotation.z = 0.4;
  } else if (kind === 'hat') {
    const m = std('#ff6fae', { phys: true, r: 0.6, sheen: 0.6 });
    mk(new THREE.CylinderGeometry(0.2, 0.21, 0.025, 28), m, 0, 0.02, 0, g); mk(new THREE.SphereGeometry(0.12, 20, 12, 0, TAU, 0, PI / 2), m, 0, 0.03, 0, g).scale.y = 1.15;
    mk(new THREE.TorusGeometry(0.12, 0.018, 8, 26), std('#ffd75e', { r: 0.4 }), 0, 0.05, 0, g).rotation.x = PI / 2;
    const fr = []; for (let i = 0; i < 7; i++) { const a = i / 7 * PI; fr.push(sph(0.03, 0.1 + Math.cos(a) * 0.05, 0.14 + Math.sin(a) * 0.1, 0.05, 1, 1.3, 0.6, 8, 6)); }
    mk(merge(fr), std('#ff9f43', { r: 0.5, em: '#ff7a20', ei: 0.15 }), 0, 0, 0, g);
  } else if (kind === 'pearl') {
    const m = new THREE.MeshPhysicalMaterial({ color: '#fdf3ff', roughness: 0.15, clearcoat: 1, emissive: '#bfe9ff', emissiveIntensity: 0.45 }); mk(new THREE.SphereGeometry(0.16, 28, 20), m, 0, 0.16, 0, g);
  } else if (kind === 'jar') {
    const p = [[0, 0], [0.13, 0], [0.15, 0.03], [0.15, 0.24], [0.1, 0.3], [0.1, 0.33]].map(([x, y]) => new THREE.Vector2(x, y));
    mk(new THREE.LatheGeometry(p, 24), new THREE.MeshPhysicalMaterial({ color: '#bfeaf5', roughness: 0.05, transparent: true, opacity: 0.35, clearcoat: 1, depthWrite: false, side: THREE.DoubleSide }), 0, 0, 0, g, false);
    mk(new THREE.CylinderGeometry(0.105, 0.1, 0.07, 18), std('#b5875a', { r: 0.9 }), 0, 0.35, 0, g);
    mk(new THREE.SphereGeometry(0.07, 16, 12), new THREE.MeshStandardMaterial({ color: '#c9fff4', emissive: '#7ff5e2', emissiveIntensity: 1.3 }), 0, 0.13, 0, g, false);
    const h = new THREE.Sprite(new THREE.SpriteMaterial({ map: TEX.glow, color: '#8ff5e4', blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, opacity: 0.5 })); h.scale.setScalar(0.75); h.position.y = 0.14; g.add(h);
  }
  else if (NEW_TREASURES[kind]) NEW_TREASURES[kind](g);
  return g;
}

// driftwood shelves either side of the front path, eight places to a shelf, so every friend's keepsake has a home
function buildShelf(ids = ORDER.slice(0, 8), at = [-2.9, 7.6], turn = -0.35) {
  const g = new THREE.Group(), R = rng(31), wood = std('#b99772', { r: 0.9 }), dark = std('#8d6d50', { r: 0.95 });
  g.position.copy(new V3(at[0], 0, at[1]).applyEuler(home.g.rotation)).add(home.g.position); g.position.y = groundH(g.position.x, g.position.z);
  g.rotation.y = home.g.rotation.y + PI + turn;
  for (const s of [-1, 1]) mk(tubeVar([new V3(s * 1.12, -0.3, 0), new V3(s * (1.12 + R() * 0.08), 0.7, -0.05), new V3(s * 1.08, 1.75, -0.12)], k => 0.1 - k * 0.035, 9), dark, 0, 0, 0, g);
  const plank = (y, z) => { const b = new THREE.CapsuleGeometry(0.2, 2.3, 6, 14); b.rotateZ(PI / 2); b.scale(1, 0.26, 1.05); mk(b, wood, 0, y, z, g).receiveShadow = true; };
  plank(0.5, 0.06); plank(1.15, -0.02);
  mk(new THREE.SphereGeometry(0.09, 12, 8), std('#ff9ea8', { r: 0.6 }), -1.08, 1.78, -0.1, g); mk(new THREE.SphereGeometry(0.06, 12, 8), std('#ffd166', { r: 0.6 }), 1.09, 1.77, -0.1, g);
  const items = {};
  ids.forEach((id, i) => { const t = buildTreasure(BONDS[id].gift.kind), top = i < 4; t.position.set(((i % 4) - 1.5) * 0.56, top ? 1.2 : 0.55, top ? 0 : 0.08); t.scale.setScalar(1.12); t.visible = false; g.add(t); items[id] = t; });
  scene.add(g); colliders.push({ x: g.position.x, z: g.position.z, r: 0.85 });
  return { g, items };
}
