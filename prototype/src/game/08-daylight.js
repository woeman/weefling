// ---------------------------------------------------------------- time of day
// By day the reef is a sunlit cathedral of rock. As the sun goes the palette slides into the glowing lantern night.
const KEYS = (() => {
  const night = { top: '#2f3fa8', mid: '#1b1f66', deep: '#0a0628', sun: '#9fb4ff', si: 1.15, hs: '#4a52c0', hg: '#4a1f6a', hi: 0.75, ca: 0.3, n: 1, ray: 0.3, fog: 0.0165, ex: 1.12, rim: '#5f7dff', haze: [0.14, 0.2], shafts: 0.45, vein: '#0fa9b5', glow: 1.25 };
  const dawn = { top: '#ffc2b8', mid: '#3a9cc6', deep: '#0f3c60', sun: '#ffc48f', si: 2.7, hs: '#aed4ee', hg: '#c09a80', hi: 0.8, ca: 1.0, n: 0.2, ray: 0.6, fog: 0.015, ex: 1.0, rim: '#ffb37a', haze: [0.16, 0.6], shafts: 0.42, vein: '#000000', glow: 1 };
  const day = { top: '#74dcf0', mid: '#1592cc', deep: '#053f7a', sun: '#fff0c4', si: 3.3, hs: '#8cd4f2', hg: '#c0a07a', hi: 1.0, ca: 1.25, n: 0, ray: 0.75, fog: 0.0145, ex: 0.95, rim: '#9fe8ff', haze: [0.22, 0.9], shafts: 0.62, vein: '#000000', glow: 1 };
  const dusk = { top: '#ff9a86', mid: '#5a58ae', deep: '#1c1a52', sun: '#ffa070', si: 2.3, hs: '#a28ad0', hg: '#80506a', hi: 0.75, ca: 0.7, n: 0.45, ray: 0.55, fog: 0.0155, ex: 1.05, rim: '#ff9a80', haze: [0.34, 0.65], shafts: 0.75, vein: '#07444c', glow: 1.3 };
  const tints = ['top', 'mid', 'deep', 'sun', 'hs', 'hg', 'rim', 'vein'];
  return [[0, night], [5, night], [6.6, dawn], [9, day], [16, day], [18.4, dusk], [19.9, night], [24, night]].map(([h, k]) => { const o = { ...k, h }; for (const c of tints) o[c] = C(k[c]); return o; });
})();
const SAND = [C('#e2c48c'), C('#8f86c8')], GRASS = [C('#d8ff9a'), C('#6fffe0')], SHADE = [C('#00263f'), C('#1a0540')], LIGHT = [C('#fffaf0'), C('#d8f4ff')]; // day, night
const PEEKS = [null, 18.6, 22, 7.2, 12];
let peekI = 0, peekHour = null;
const realHour = () => { const d = new Date(); return d.getHours() + d.getMinutes() / 60; };
let shaftsNow = 0, hourNow = 12, nightNow = 0;
const TK = { top: new THREE.Color(), mid: new THREE.Color(), deep: new THREE.Color(), sun: new THREE.Color(), hs: new THREE.Color(), hg: new THREE.Color(), rim: SEA.uRim.value, vein: SEA.uVein.value };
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
  raysM.uniforms.uI.value = lerp(a.ray, b.ray, t) * 1.5; raysM.uniforms.uCol.value.copy(TK.sun).lerp(WHITE, 0.5);
  renderer.toneMappingExposure = lerp(a.ex, b.ex, t);
  if (scene.environmentIntensity !== undefined) scene.environmentIntensity = 0.6 - n * 0.25;
  home.winM.emissiveIntensity = 0.3 + n * 2.2; home.lampLight.intensity = n * 9;
  diver.lamp.intensity = n * 7; diver.lampGlow.material.opacity = n * 0.8;
  SEA.uFogD.value = scene.fog.density; SEA.uGlow.value = lerp(a.glow, b.glow, t); SEA.uHaze.value.set(lerp(a.haze[0], b.haze[0], t), lerp(a.haze[1], b.haze[1], t));
  skyU.uAur.value = smooth(0.4, 1, n); shaftsNow = lerp(a.shafts, b.shafts, t);
  terrain.material.color.copy(SAND[0]).lerp(SAND[1], n); grass.material.color.copy(GRASS[0]).lerp(GRASS[1], n);
  if (!bloom) return;
  bloom.strength = 0.3 + n * 0.22; bloom.threshold = lerp(0.95, 0.75, n);
  const u = grade.uniforms; u.uSat.value = lerp(1.14, 1.18, n); u.uCon.value = lerp(1.16, 1.1, n); u.uShade.value.copy(SHADE[0]).lerp(SHADE[1], n); u.uLight.value.copy(LIGHT[0]).lerp(LIGHT[1], n);
}
