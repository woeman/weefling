// ---------------------------------------------------------------- home: an old diving bell turned cottage
function buildHome() {
  const g = new THREE.Group(); g.position.set(HOME.x, groundH(HOME.x, HOME.z), HOME.z);
  g.rotation.y = Math.atan2(-HOME.x, -HOME.z);
  const prof = [[0.01, 4.3], [0.5, 4.26], [1.15, 4.05], [1.75, 3.55], [2.15, 2.8], [2.38, 1.9], [2.58, 1.0], [2.85, 0.35], [3.05, 0.06], [3.1, 0]].reverse().map(([x, y]) => new THREE.Vector2(x, y)); // bottom to top, so the wall faces outwards
  const lg = new THREE.LatheGeometry(prof, 56); strip(lg);
  const cop = C('#c47a4d'), pat = C('#5fb3a1'), dk = C('#8a4f31');
  vcolor(lg, (c, x, y, z) => { const n = fbm(x * 0.9 + 3, z * 0.9 + y * 0.8); c.copy(cop).lerp(pat, smooth(0.5, 0.75, n) * 0.85).lerp(dk, smooth(0.7, 0, y) * 0.4); });
  const bellM = std('#ffffff', { vc: true, phys: true, m: 0.6, r: 0.42, cc: 0.3, ck: 0.5, em: '#54301f' }); bellM.envMapIntensity = 2.2;
  const bell = mk(lg, bellM, 0, 0, 0, g); bell.receiveShadow = true;
  mk(new THREE.TorusGeometry(3.02, 0.14, 10, 56), M.brassDark, 0, 0.12, 0, g).rotation.x = PI / 2;
  mk(new THREE.TorusGeometry(2.46, 0.08, 8, 56), M.brassDark, 0, 1.6, 0, g, false).rotation.x = PI / 2;
  const winM = new THREE.MeshStandardMaterial({ color: '#ffe7b0', emissive: '#ffbf6a', emissiveIntensity: 0.3, roughness: 0.3 });
  for (let i = 0; i < 6; i++) { const a = i / 6 * TAU + PI / 6; if (Math.abs(angDiff(a, 0)) < 0.5) continue; const wg = new THREE.Group(); const r = 2.34; wg.position.set(Math.sin(a) * r, 2.15, Math.cos(a) * r); wg.rotation.y = a; wg.rotation.x = -0.16; g.add(wg); mk(new THREE.CircleGeometry(0.34, 24), winM, 0, 0, 0.06, wg, false); mk(new THREE.TorusGeometry(0.36, 0.07, 8, 26), M.brass, 0, 0, 0.07, wg, false); }
  const door = new THREE.Group(); door.position.set(0, 0, 2.82); door.rotation.x = -0.18; g.add(door);
  mk(new THREE.CircleGeometry(0.75, 28, 0, PI), std('#6a4632', { r: 0.8 }), 0, 0.02, 0.05, door, false);
  mk(new THREE.PlaneGeometry(1.5, 1.0), std('#6a4632', { r: 0.8 }), 0, -0.48, 0.05, door, false);
  mk(new THREE.TorusGeometry(0.78, 0.08, 8, 30, PI), M.brass, 0, 0.02, 0.08, door, false);
  mk(new THREE.SphereGeometry(0.07, 10, 8), M.brass, 0.45, -0.25, 0.12, door, false);
  mk(new THREE.CircleGeometry(0.18, 18), winM, 0, 0.25, 0.08, door, false);
  const pipe = tubeVar([new V3(-0.7, 3.9, -0.4), new V3(-0.75, 4.6, -0.5), new V3(-0.6, 5.1, -0.55)], () => 0.13, 12);
  mk(pipe, M.copper, 0, 0, 0, g); mk(new THREE.CylinderGeometry(0.24, 0.18, 0.22, 14), M.copper, -0.6, 5.2, -0.55, g, false);
  const post = new THREE.Group(); post.position.set(1.7, 0, 3.6); g.add(post);
  mk(new THREE.CylinderGeometry(0.06, 0.08, 1.7, 8), M.brassDark, 0, 0.85, 0, post);
  const lantern = mk(new THREE.SphereGeometry(0.2, 16, 12), winM, 0, 1.85, 0, post, false); lantern.scale.y = 1.25;
  mk(new THREE.ConeGeometry(0.24, 0.2, 10), M.brassDark, 0, 2.15, 0, post, false);
  const lampLight = new THREE.PointLight('#ffc37a', 0, 10, 1.6); lampLight.position.set(1.7, 2.0, 3.9); g.add(lampLight);
  const mail = new THREE.Group(); mail.position.set(-1.9, 0, 3.5); g.add(mail);
  mk(new THREE.CylinderGeometry(0.05, 0.05, 1.0, 8), M.leather, 0, 0.5, 0, mail);
  const shellM = std('#f7c8b9', { phys: true, r: 0.4 }); const top = mk(new THREE.SphereGeometry(0.3, 18, 8, 0, TAU, 0, PI / 2), shellM, 0, 1.0, 0, mail); top.scale.set(1, 0.55, 0.8); top.rotation.x = -0.35;
  mk(new THREE.SphereGeometry(0.3, 18, 8, 0, TAU, 0, PI / 2), shellM, 0, 1.0, 0, mail, false).scale.set(1, -0.35, 0.8);
  const R = rng(2), st = []; for (let i = 0; i < 9; i++) { const t = i / 8, x = Math.sin(t * 1.2) * 0.6, z = 3.4 + t * 5; st.push(sph(0.28 + R() * 0.1, x + (R() - 0.5) * 0.4, -0.02, z, 1, 0.12, 0.8, 12, 6)); }
  mk(merge(st), std('#e9e2d2', { r: 0.7 }), 0, 0, 0, g, false).receiveShadow = true;
  scene.add(g);
  colliders.push({ x: HOME.x, z: HOME.z, r: 3.25 });
  const doorWorld = new V3(0, 0, 4.4).applyEuler(g.rotation).add(g.position);
  return { g, bell, winM, lampLight, doorWorld, chimney: new V3(-0.6, 5.3, -0.55).applyEuler(g.rotation).add(g.position) };
}
function buildBottle() {
  const g = new THREE.Group();
  const prof = [[0, 0], [0.12, 0], [0.13, 0.04], [0.13, 0.3], [0.08, 0.38], [0.05, 0.44], [0.05, 0.52], [0, 0.52]].map(([x, y]) => new THREE.Vector2(x, y));
  const glassM = new THREE.MeshPhysicalMaterial({ color: '#9fe8d0', roughness: 0.05, transparent: true, opacity: 0.45, clearcoat: 1, emissive: '#3fd0b0', emissiveIntensity: 0.15, depthWrite: false });
  mk(new THREE.LatheGeometry(prof, 18), glassM, 0, 0, 0, g);
  mk(new THREE.CylinderGeometry(0.05, 0.045, 0.08, 10), std('#b5875a', { r: 0.9 }), 0, 0.55, 0, g, false);
  mk(new THREE.CylinderGeometry(0.06, 0.06, 0.22, 12), std('#fff6dc', { r: 0.9 }), 0, 0.17, 0, g, false);
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: TEX.glow, color: '#bfffe8', blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, opacity: 0.6 })); halo.scale.setScalar(1.4); halo.position.y = 0.25; g.add(halo);
  g.rotation.z = PI / 2.3; g.visible = false; scene.add(g);
  return { g, halo };
}

// ---------------------------------------------------------------- fish school
function buildFish() {
  const body = new THREE.SphereGeometry(0.09, 12, 8); body.scale(0.45, 0.75, 1.5);
  const tail = new THREE.SphereGeometry(0.07, 8, 6); tail.scale(0.15, 0.9, 0.6); tail.translate(0, 0, -0.15);
  const g = merge([body, tail]), top = C('#7fb8d8'), bel = C('#f2fbff'), str = C('#ffd34d');
  vcolor(g, (c, x, y, z) => { c.copy(bel).lerp(top, smooth(-0.02, 0.04, y)); if (Math.abs(y) < 0.014 && z > -0.1) c.copy(str); if (z < -0.12) c.copy(str); });
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.35, metalness: 0.25 }); m.userData.near = true;
  causticify(m, { k: 0.4, key: 'fish', vBegin: `
    #ifdef USE_INSTANCING
      float fph = instanceMatrix[3][0] * 1.7 + instanceMatrix[3][2] * 1.3;
    #else
      float fph = 0.0;
    #endif
    float back = clamp(-position.z / 0.15, 0.0, 1.0);
    transformed.x += sin(uTime * 14.0 + fph) * 0.05 * back;` });
  const N = 110, mesh = new THREE.InstancedMesh(g, m, N);
  mesh.castShadow = true; mesh.frustumCulled = false; scene.add(mesh);
  const R = rng(17), fish = [];
  for (let i = 0; i < N; i++) { fish.push({ p: new V3((R() - 0.5) * 20, 2 + R() * 3, (R() - 0.5) * 20), v: new V3(), off: R() * TAU, rad: 1.2 + R() * 2.4, hy: (R() - 0.5) * 1.6, sp: 0.8 + R() * 0.5 }); mesh.setColorAt(i, C('#ffffff')); }
  return { mesh, fish, active: 18 };
}
