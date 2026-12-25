// ---------------------------------------------------------------- time of day
const KEYS = [
  { h: 0, top: '#1d4b78', mid: '#0a2a4a', deep: '#030c1d', sun: '#9fc3ff', si: 0.5, hs: '#2b5785', hg: '#1a2b3a', hi: 0.5, ca: 0.16, n: 1, ray: 0.18, fog: 0.025, ex: 1.15 },
  { h: 5, top: '#1d4b78', mid: '#0a2a4a', deep: '#030c1d', sun: '#9fc3ff', si: 0.5, hs: '#2b5785', hg: '#1a2b3a', hi: 0.5, ca: 0.16, n: 1, ray: 0.18, fog: 0.025, ex: 1.15 },
  { h: 6.6, top: '#d8b8cf', mid: '#3e7f9e', deep: '#10324f', sun: '#ffc9a0', si: 1.7, hs: '#a9c4dd', hg: '#c9a98a', hi: 0.85, ca: 0.6, n: 0.25, ray: 0.5, fog: 0.022, ex: 1.05 },
  { h: 9, top: '#86dbe8', mid: '#2ba2b6', deep: '#0e4a66', sun: '#fff4d6', si: 2.7, hs: '#9be3f0', hg: '#ddc9a0', hi: 1.15, ca: 1.0, n: 0, ray: 0.6, fog: 0.02, ex: 1.0 },
  { h: 16, top: '#86dbe8', mid: '#2ba2b6', deep: '#0e4a66', sun: '#fff4d6', si: 2.7, hs: '#9be3f0', hg: '#ddc9a0', hi: 1.15, ca: 1.0, n: 0, ray: 0.6, fog: 0.02, ex: 1.0 },
  { h: 18.4, top: '#ffb38a', mid: '#3f6f99', deep: '#13284a', sun: '#ffa66b', si: 1.6, hs: '#c79bc0', hg: '#b48a78', hi: 0.75, ca: 0.55, n: 0.4, ray: 0.55, fog: 0.022, ex: 1.05 },
  { h: 19.9, top: '#1d4b78', mid: '#0a2a4a', deep: '#030c1d', sun: '#9fc3ff', si: 0.5, hs: '#2b5785', hg: '#1a2b3a', hi: 0.5, ca: 0.16, n: 1, ray: 0.18, fog: 0.025, ex: 1.15 },
  { h: 24, top: '#1d4b78', mid: '#0a2a4a', deep: '#030c1d', sun: '#9fc3ff', si: 0.5, hs: '#2b5785', hg: '#1a2b3a', hi: 0.5, ca: 0.16, n: 1, ray: 0.18, fog: 0.025, ex: 1.15 },
].map(k => Object.assign(k, { top: C(k.top), mid: C(k.mid), deep: C(k.deep), sun: C(k.sun), hs: C(k.hs), hg: C(k.hg) }));
const PEEKS = [null, 18.6, 22, 7.2, 12];
let peekI = 0, peekHour = null;
const realHour = () => { const d = new Date(); return d.getHours() + d.getMinutes() / 60; };
let hourNow = 12, nightNow = 0;
const TK = { top: new THREE.Color(), mid: new THREE.Color(), deep: new THREE.Color(), sun: new THREE.Color(), hs: new THREE.Color(), hg: new THREE.Color() };
function applyTime(h) {
  let a = KEYS[0], b = KEYS[1];
  for (let i = 0; i < KEYS.length - 1; i++) if (h >= KEYS[i].h && h <= KEYS[i + 1].h) { a = KEYS[i]; b = KEYS[i + 1]; break; }
  const t = smooth(0, 1, (h - a.h) / Math.max(0.001, b.h - a.h));
  for (const k of Object.keys(TK)) TK[k].copy(a[k]).lerp(b[k], t);
  const n = lerp(a.n, b.n, t); nightNow = n; U.night.value = n;
  domeU.uTop.value.copy(TK.top); domeU.uMid.value.copy(TK.mid); domeU.uDeep.value.copy(TK.deep); domeU.uSun.value.copy(TK.sun);
  scene.fog.color.copy(TK.mid); scene.fog.density = lerp(a.fog, b.fog, t);
  sun.color.copy(TK.sun); sun.intensity = lerp(a.si, b.si, t);
  hemi.color.copy(TK.hs); hemi.groundColor.copy(TK.hg); hemi.intensity = lerp(a.hi, b.hi, t);
  U.caus.value = lerp(a.ca, b.ca, t); U.causCol.value.copy(TK.sun).lerp(WHITE, 0.4);
  raysM.uniforms.uI.value = lerp(a.ray, b.ray, t); raysM.uniforms.uCol.value.copy(TK.sun).lerp(WHITE, 0.5);
  renderer.toneMappingExposure = lerp(a.ex, b.ex, t);
  if (scene.environmentIntensity !== undefined) scene.environmentIntensity = 0.85 - n * 0.55;
  home.winM.emissiveIntensity = 0.3 + n * 2.2; home.lampLight.intensity = n * 9;
  diver.lamp.intensity = n * 18; diver.lampGlow.material.opacity = n * 0.8;
  if (bloom) { bloom.strength = 0.28 + n * 0.62; bloom.threshold = lerp(0.92, 0.55, n); }
}
