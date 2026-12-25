// ================================================================ art prototypes
// Three possible looks for Weefling, on top of the real game. Joined into the
// game just before 17-main.js by build-looks.mjs. The live game never loads this.
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';

const LKQ = PHONE ? 0.45 : 1; // how much scenery a phone gets
const SURFACE = 26;           // height of the sea surface above the reef
const LK = { id: 0, on: { value: 0 }, groups: {}, colliders: [], ready: false };
const LU = { // uniforms shared by every material while a look is on
  uLk: LK.on, uLkP: LK.on, uTop: domeU.uTop, uMid: domeU.uMid, uDeep: domeU.uDeep, uSunC: domeU.uSun, uSunDir: { value: SUN_DIR },
  uHaze: { value: new THREE.Vector2(0.5, 0.6) }, uBand: { value: new THREE.Vector2(-0.04, 0.72) }, uFogD: { value: 0.016 }, uRim: { value: C('#000000') }, uToon: { value: 0 }, uVein: { value: C('#000000') },
  uRest: { value: PATCHES.map(() => 0) }, uPC: { value: PATCHES.map(p => new THREE.Vector2(p.x, p.z)) }, uGlow: { value: 1 }
};
const SEA_GLSL = `
uniform float uLk; uniform vec3 uTop; uniform vec3 uMid; uniform vec3 uDeep; uniform vec3 uSunC; uniform vec3 uSunDir; uniform vec2 uHaze; uniform vec2 uBand;
vec3 seaCol(vec3 d){
  vec3 c = mix(uMid, uDeep, smoothstep(0.02, -0.5, d.y));
  c = mix(c, uTop, smoothstep(uBand.x, uBand.y, d.y));
  float s = max(dot(d, normalize(uSunDir)), 0.0);
  return c + uSunC * (pow(s, 5.0) * uHaze.x + pow(s, 28.0) * uHaze.y);
}`;
// Distance fades into exactly the colour of the water behind it, so far things melt away properly.
THREE.ShaderChunk.fog_pars_vertex = '#ifdef USE_FOG\nvarying float vFogDepth;\nvarying vec3 vFogV;\n#endif';
THREE.ShaderChunk.fog_vertex = '#ifdef USE_FOG\nvFogDepth = - mvPosition.z;\nvFogV = mvPosition.xyz;\n#endif';
THREE.ShaderChunk.fog_pars_fragment = '#ifdef USE_FOG\nuniform vec3 fogColor;\nvarying float vFogDepth;\nvarying vec3 vFogV;\nuniform float fogDensity;\nuniform float uFogD;\n' + SEA_GLSL + '\n#endif';
THREE.ShaderChunk.fog_fragment = `#ifdef USE_FOG
  if (uLk > 0.5) {
    float fl = length(vFogV); vec3 fd = (vec4(vFogV / fl, 0.0) * viewMatrix).xyz;
    gl_FragColor.rgb = mix(gl_FragColor.rgb, seaCol(fd), 1.0 - exp(-pow(fl * uFogD, 1.5)));
  } else gl_FragColor.rgb = mix(gl_FragColor.rgb, fogColor, 1.0 - exp(-fogDensity * fogDensity * vFogDepth * vFogDepth));
#endif`;
const NOISE_GLSL = `
float lkh(vec3 p){ p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float lkn(vec3 x){ vec3 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(lkh(i), lkh(i + vec3(1,0,0)), f.x), mix(lkh(i + vec3(0,1,0)), lkh(i + vec3(1,1,0)), f.x), f.y),
             mix(mix(lkh(i + vec3(0,0,1)), lkh(i + vec3(1,0,1)), f.x), mix(lkh(i + vec3(0,1,1)), lkh(i + vec3(1,1,1)), f.x), f.y), f.z); }
vec3 lkBump(vec3 N, vec3 vp, float h, float k){
  vec3 sx = dFdx(vp), sy = dFdy(vp), r1 = cross(sy, N), r2 = cross(N, sx); float det = dot(sx, r1);
  return normalize(abs(det) * N - k * sign(det) * (dFdx(h) * r1 + dFdy(h) * r2)); }
`;
// Every material in the scene learns the new fog, a rim of light, and (for the painted look) soft bands of shade.
function lkMaterial(m) {
  if (m.userData.lk || m.isShaderMaterial) return; m.userData.lk = true;
  const old = m.onBeforeCompile, had = Object.prototype.hasOwnProperty.call(m, 'customProgramCacheKey'), key = had ? m.customProgramCacheKey() : 'plain', sand = m === terrain.material, rock = m.userData.rock, near = m.userData.near;
  m.customProgramCacheKey = () => 'lk-' + key + (sand ? '-sand' : '') + (rock ? '-rock' : '') + (near ? '-near' : '');
  m.onBeforeCompile = (sh, r) => {
    old.call(m, sh, r); Object.assign(sh.uniforms, LU);
    let f = sh.fragmentShader.replace('vGrow * 1.25 + 0.04', 'vGrow * mix(1.25, 0.32, uLkP) + 0.04');
    if (key.includes('coral')) f = 'uniform float uLkP;\n' + f;
    if (!f.includes('vCN') || !f.includes('vViewPosition')) return;
    f = 'uniform vec3 uRim; uniform float uToon; uniform vec3 uVein;\n' + NOISE_GLSL + f;
    if (sand) f = f.replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
      if (uLk > 0.5) {
        float rw = vCWorld.x * 3.1 + sin(vCWorld.z * 0.55) * 2.6 + vCWorld.z * 1.1 + lkn(vCWorld * 0.7) * 3.0;
        float rh = pow(0.5 + 0.5 * sin(rw), 1.6) * smoothstep(30.0, 6.0, vViewPosition.z);
        normal = lkBump(normal, -vViewPosition, rh * 0.055 + lkn(vCWorld * 9.0) * 0.012, 1.0);
        float big = lkn(vec3(vCWorld.xz * 0.16, 3.0));
        diffuseColor.rgb *= mix(0.72, 1.06, big) * mix(0.9, 1.04, rh);
      }`);
    if (rock) f = f.replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
      { float n1 = lkn(vCWorld * vec3(0.5, 0.95, 0.5)), n2 = lkn(vCWorld * 1.9), h = n1 * 0.7 + n2 * 0.3;
        normal = lkBump(normal, -vViewPosition, h * 0.55, smoothstep(75.0, 12.0, vViewPosition.z));
        diffuseColor.rgb *= mix(0.6, 1.45, h);
        float st = sin(vCWorld.y * 3.2 + n1 * 5.0); diffuseColor.rgb *= 0.93 + 0.07 * st; }`);
    if (near) f = f.replace('#include <alphatest_fragment>', `#include <alphatest_fragment>
      if (uLk > 0.5 && lkh(floor(gl_FragCoord.xyz)) > smoothstep(1.6, 4.0, vViewPosition.z)) discard;`); // leaves right against the camera dissolve away
    f = f.replace('#include <opaque_fragment>', `if (uLk > 0.5) {
      float fr = pow(1.0 - clamp(dot(normal, normalize(vViewPosition)), 0.0, 1.0), 2.6);
      outgoingLight += uRim * fr * (0.25 + 0.75 * clamp(vCN.y * 0.6 + 0.5, 0.0, 1.0)) * (0.18 + diffuseColor.rgb);
      ${sand ? 'float ve = causticF(vCWorld.xz * 0.035 + 7.0, uTime * 0.16); outgoingLight += uVein * ve;' : ''}
      float tl = max(dot(outgoingLight, vec3(0.3, 0.6, 0.1)), 0.001), tq = tl * 5.0, tb = (floor(tq) + smoothstep(0.3, 0.7, fract(tq))) / 5.0;
      outgoingLight *= mix(1.0, max(tb, tl * 0.65) / tl, uToon);
    }
    #include <opaque_fragment>`);
    sh.fragmentShader = f;
  };
  m.needsUpdate = true;
}
const lkAll = root => root.traverse(o => { if (o.material) (Array.isArray(o.material) ? o.material : [o.material]).forEach(lkMaterial); });

// ---------------------------------------------------------------- the water above
const lkDomeU = Object.assign({ uTime: U.time, uNight: U.night, uSurf: { value: 1 }, uAur: { value: 0 }, uCamP: { value: new V3() } }, LU);
const lkDome = new THREE.Mesh(new THREE.SphereGeometry(400, 32, 20), new THREE.ShaderMaterial({
  uniforms: lkDomeU, side: THREE.BackSide, depthWrite: false, fog: false,
  vertexShader: 'varying vec3 vD; void main(){ vD = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
  fragmentShader: `uniform float uTime; uniform float uNight; uniform float uSurf; uniform float uAur; uniform vec3 uCamP; varying vec3 vD;` + SEA_GLSL + CAUSTIC_GLSL + NOISE_GLSL + `
  void main(){
    vec3 d = normalize(vD); vec3 c = seaCol(d);
    if (d.y > 0.02) {
      float t = (${SURFACE.toFixed(1)} - min(uCamP.y, 20.0)) / d.y; vec2 p = uCamP.xz + d.xz * t;
      float fade = exp(-t * 0.018), a = causticF(p * 0.022, uTime * 0.35), b = lkn(vec3(p * 0.16, uTime * 0.35));
      c += (uSunC * 0.75 + uTop * 0.5) * (a * 0.55 + (b - 0.45) * 0.5) * fade * uSurf;
    }
    if (uAur > 0.0) {
      vec2 q = d.xz / (abs(d.y) + 0.35); float w = lkn(vec3(q * 1.4, uTime * 0.05)) * 6.0;
      float r = pow(0.5 + 0.5 * sin(q.x * 3.0 + w + uTime * 0.08), 7.0) * smoothstep(-0.02, 0.3, d.y);
      c += mix(vec3(0.05, 0.75, 0.7), vec3(0.6, 0.15, 0.95), 0.5 + 0.5 * sin(w * 1.3 + q.y)) * r * 0.42 * uAur;
      vec3 sp = d * 70.0; float st = lkh(floor(sp)); vec3 sf = fract(sp) - 0.5;
      c += vec3(0.6, 0.95, 1.0) * step(0.986, st) * smoothstep(0.32, 0.0, length(sf)) * (0.5 + 0.5 * sin(uTime * 1.5 + st * 900.0)) * uAur * 1.3 * smoothstep(0.0, 0.2, d.y);
    }
    gl_FragColor = vec4(max(c, 0.0), 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`
}));
lkDome.renderOrder = -11; lkDome.frustumCulled = false; lkDome.visible = false; scene.add(lkDome);

// ---------------------------------------------------------------- rock that looks like rock
const lkNoise = (x, y, z) => (fbm(x + y * 0.31 + 11, z - y * 0.47) + fbm(y * 0.83 + 5, x * 0.6 + z * 0.8)) * 0.5;
const ROCK = std(0xffffff, { vc: true, r: 0.9, ck: 0.8 }); ROCK.userData.rock = true;
function rockColours(g, pal) {
  const [dk, md, lt, mossA, mossB] = pal.map(C);
  return vcolor(g, (c, x, y, z, nx, ny) => {
    c.copy(dk).lerp(md, smooth(-0.7, 0.3, ny)).lerp(lt, smooth(0.2, 1, ny) * 0.7);
    const n = lkNoise(x * 0.35, y * 0.35, z * 0.35);
    if (ny > 0.25) c.lerp(n > 0.5 ? mossA : mossB, smooth(0.25, 0.75, ny) * smooth(0.38, 0.55, Math.abs(n - 0.5) * 2 + 0.3) * 0.8);
  });
}
const LKPAL = ['#33505c', '#7d918d', '#cdbf9d', '#c56f86', '#6f9a5c'];
function weld(g) { for (const k of Object.keys(g.attributes)) if (k !== 'position') g.deleteAttribute(k); const w = mergeVertices(g, 0.002); w.computeVertexNormals(); return w; }
function boulder(x, y, z, r, sy, seed, det = 3) {
  const g = new THREE.IcosahedronGeometry(1, det), p = g.attributes.position, v = new V3();
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); v.multiplyScalar(0.7 + lkNoise(v.x * 1.3 + seed, v.y * 1.3, v.z * 1.3) * 0.65); p.setXYZ(i, v.x * r + x, v.y * r * sy + y, v.z * r + z); }
  return weld(g);
}
// a tall sea stack: narrow waist, broad shoulders, worn into ledges
function stack(x, z, h, r, seed) {
  const N = 34, S = 44, pos = [], idx = [], y0 = groundH(x, z) - 1.5;
  for (let k = 0; k <= S; k++) for (let i = 0; i < N; i++) {
    const t = k / S, a = i / N * TAU, cx = Math.cos(a), cz = Math.sin(a), y = t * h;
    let q = lerp(1.35, 0.72, smooth(0, 0.35, t)); q = lerp(q, 1.12, smooth(0.35, 0.8, t)); q *= Math.sqrt(Math.max(0, 1 - Math.pow(Math.max(0, (t - 0.82) / 0.18), 2.4)));
    const n = lkNoise(cx * 1.2 + seed, y * 0.16, cz * 1.2 - seed), led = (y * 0.3 + n * 5) % 1;
    const R = r * q * (0.62 + n * 0.78 + 0.1 * smooth(0, 0.75, led) * (1 - smooth(0.8, 1, led)));
    pos.push(x + cx * R + Math.sin(y * 0.12 + seed) * r * 0.22, y0 + y, z + cz * R);
  }
  for (let k = 0; k < S; k++) for (let i = 0; i < N; i++) { const a = k * N + i, b = k * N + (i + 1) % N, c = a + N, d = b + N; idx.push(a, c, b, b, c, d); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
function greatArch(x0, z0, x1, z1, h, r, seed) {
  const pts = [], y0 = groundH(x0, z0) - 2, y1 = groundH(x1, z1) - 2;
  for (let i = 0; i <= 40; i++) { const t = i / 40, a = t * PI; pts.push(new V3(lerp(x0, x1, 0.5 - Math.cos(a) * 0.5), lerp(y0, y1, t) + Math.pow(Math.sin(a), 0.75) * h, lerp(z0, z1, 0.5 - Math.cos(a) * 0.5) + Math.sin(t * 7 + seed) * 0.8)); }
  const g = tubeVar(pts, t => r * (1.35 - Math.sin(t * PI) * 0.6), 22), p = g.attributes.position, n = g.attributes.normal;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = (lkNoise(x * 0.32 + seed, y * 0.32, z * 0.32) - 0.42) * r * 1.7; p.setXYZ(i, x + n.getX(i) * k, y + n.getY(i) * k * 0.8, z + n.getZ(i) * k); }
  g.computeVertexNormals(); return g;
}

// ---------------------------------------------------------------- corals by the hundred
const O3 = new V3();
const curl = (R, a, len, lean, rise, n = 5, from = O3) => { const pts = []; let x = from.x, y = from.y, z = from.z, l = lean; for (let i = 0; i <= n; i++) { pts.push(new V3(x, y, z)); const s = len / n; x += Math.cos(a) * l * s; z += Math.sin(a) * l * s; y += rise * s; l *= 0.82; a += (R() - 0.5) * 0.7; } return pts; };
// lo: fewer facets, for phones and for corals that are always far away
const CORAL = {
  stag(lo) { const R = rng(41), g = []; for (let i = 0; i < 8; i++) { const a = i / 8 * TAU + R(), pts = curl(R, a, 0.7 + R() * 0.45, 0.55 + R() * 0.5, 1); g.push(tubeVar(pts, t => 0.075 * (1 - t * 0.55), lo ? 4 : 6)); for (let k = 2; k < 5; k++) if (R() < 0.8) g.push(tubeVar(curl(R, a + (R() - 0.5) * 3, 0.24 + R() * 0.14, 0.7, 1, 2, pts[k]), t => 0.045 * (1 - t * 0.5), lo ? 3 : 5)); } return [merge(g), 1.0, 0.12]; },
  plate(lo) { const g = [], R = rng(8); g.push(tubeVar([new V3(0, -0.1, 0), new V3(0.03, 0.4, 0), new V3(0, 0.95, 0.03)], t => 0.13 - t * 0.05, 7)); for (let k = 0; k < 3; k++) { const s = 0.78 - k * 0.17, h = new THREE.RingGeometry(0.02, s, lo ? 16 : 24, lo ? 2 : 3); h.rotateX(-PI / 2); const p = h.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), r = Math.hypot(x, z) / s, a = Math.atan2(z, x); p.setXYZ(i, x * (1 + Math.sin(a * 5 + k) * 0.08 * r), r * r * 0.12 + Math.sin(a * 7 + k * 2) * 0.035 * r, z * (1 + Math.sin(a * 3 + k) * 0.08 * r)); } h.computeVertexNormals(); h.translate((R() - 0.5) * 0.25, 0.42 + k * 0.27, (R() - 0.5) * 0.25); g.push(h); } return [merge(g), 1.0, 0]; },
  brain(lo) { const g = new THREE.SphereGeometry(0.5, lo ? 16 : 26, lo ? 9 : 14), p = g.attributes.position, v = new V3(); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const r = 1 + 0.05 * Math.sin(v.x * 26 + Math.sin(v.z * 15) * 2); p.setXYZ(i, v.x * r, v.y * r * 0.72 + 0.1, v.z * r); } g.computeVertexNormals(); return [strip(g), 0.5, 0]; },
  tubes(lo) { const g = [], R = rng(5); for (let i = 0; i < 6; i++) { const a = i * 2.4, d = i ? 0.17 + R() * 0.06 : 0, h = 0.5 + R() * 0.65; const pts = [new V3(Math.cos(a) * d * 0.5, -0.05, Math.sin(a) * d * 0.5), new V3(Math.cos(a) * d, h * 0.5, Math.sin(a) * d), new V3(Math.cos(a) * d * 1.35, h, Math.sin(a) * d * 1.35)]; g.push(tubeVar(pts, t => 0.075 + t * 0.045, lo ? 6 : 9)); const rim = new THREE.TorusGeometry(0.105, 0.028, lo ? 3 : 5, lo ? 7 : 10); rim.rotateX(PI / 2); rim.translate(pts[2].x, h, pts[2].z); g.push(rim); } return [merge(g), 1.1, 0.03]; },
  anem(lo) { const g = [sph(0.2, 0, 0.05, 0, 1, 0.8, 1, 10, 6)], R = rng(3), N = lo ? 18 : 26; for (let i = 0; i < N; i++) { const a = i * 2.39996, q = Math.sqrt((i + 0.5) / N); g.push(tubeVar(curl(R, a, 0.5 + R() * 0.15, 0.25 + q * 0.95, 0.95 - q * 0.45, 3, new V3(Math.cos(a) * q * 0.15, 0.12, Math.sin(a) * q * 0.15)), t => 0.028 * (1 + t * 0.35), lo ? 3 : 4)); } return [merge(g), 0.62, 0.5]; },
  rose(lo) { const g = [], R = rng(6); for (let i = 0; i < 9; i++) { const a = i * 2.4, w = 0.3 + i * 0.018, h = 0.62 - i * 0.03, out = 0.05 + i * 0.045, b = new THREE.PlaneGeometry(w * 2, h, lo ? 5 : 7, lo ? 3 : 4), p = b.attributes.position; for (let k = 0; k < p.count; k++) { const u = p.getX(k) / w, v = p.getY(k) / h + 0.5; p.setXYZ(k, u * w * (0.4 + v * 0.7), v * h * (1 - u * u * 0.3), out + v * v * (0.16 + i * 0.03) - u * u * 0.16 + Math.sin(u * 8 + i) * 0.04 * v); } b.rotateY(a); b.computeVertexNormals(); g.push(b); } return [merge(g), 0.6, 0.04]; },
  fan(lo) { const R = rng(12), parts = []; const grow = (a, an, len, r, d) => { const b = new V3(a.x + Math.sin(an) * len, a.y + Math.cos(an) * len, Math.sin(a.x * 5) * 0.03); parts.push(seg(a, b, r, r * 0.8, lo ? 3 : 4)); if (d <= 0) return; for (const s of [-1, 1]) grow(b, an + s * (0.24 + R() * 0.24), len * 0.83, r * 0.78, d - 1); }; grow(new V3(0, -0.05, 0), 0, 0.27, 0.035, lo ? 4 : 5); return [merge(parts), 1.25, 0.1]; },
  bulbs(lo) { const g = [], R = rng(9); for (let i = 0; i < 9; i++) { const a = i * 2.4, d = Math.sqrt(i / 9) * 0.32, r = 0.1 + R() * 0.09; g.push(sph(r, Math.cos(a) * d, r * 0.8 + (1 - d * 2) * 0.12, Math.sin(a) * d, 1, 1.1, 1, lo ? 7 : 9, lo ? 5 : 7)); } return [merge(g), 0.45, 0]; }
};
const CKINDS = Object.keys(CORAL);
const coralMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.62, side: THREE.DoubleSide });
coralMat.userData.near = true;
causticify(coralMat, {
  k: 0.6, key: 'lkcoral', uniforms: { uRest: LU.uRest, uPC: LU.uPC, uGlow: LU.uGlow },
  vHead: 'attribute float aPi; attribute float aSw; uniform float uRest[6]; uniform vec2 uPC[6]; varying float vGrow; varying float vTip;\n',
  vBegin: `{ vec3 ip = vec3(instanceMatrix[3][0], instanceMatrix[3][1], instanceMatrix[3][2]); int pi = int(aPi + 0.5);
      float g = clamp((uRest[pi] - distance(ip.xz, uPC[pi])) / 3.0, 0.0, 1.0); vGrow = g; vTip = color.r;
      float gm = g - 1.0; transformed *= mix(0.6, 1.0, 1.0 + 2.70158 * gm * gm * gm + 1.70158 * gm * gm);
      float hh = max(position.y, 0.0); transformed.x += sin(uTime * 1.2 + ip.x * 1.7 + hh * 2.0) * hh * aSw; transformed.z += cos(uTime + ip.z * 1.9 + hh * 1.6) * hh * aSw; }`,
  fHead: 'varying float vGrow; varying float vTip; uniform float uGlow;\n',
  fReplace: [['#include <color_fragment>', `vec3 vivid = vColor.rgb; float lum = dot(vivid, vec3(0.3, 0.59, 0.11));
      diffuseColor.rgb *= mix(mix(vec3(lum), vec3(0.80, 0.83, 0.82), 0.7), vivid, vGrow);`],
    ['#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      totalEmissiveRadiance += vivid * vGrow * (0.05 + uNight * uGlow * (0.12 + 0.62 * vTip * vTip) * (0.7 + 0.3 * sin(uTime * 1.2 + vCWorld.x * 0.6 + vCWorld.z * 0.4)));`]]
});
function nearestPatch(x, z) { let b = 0, bd = 1e9; PATCHES.forEach((p, i) => { const d = Math.hypot(x - p.x, z - p.z); if (d < bd) { bd = d; b = i; } }); return b; }
class Garden {
  constructor(seed) { this.R = rng(seed); this.l = Object.fromEntries(CKINDS.map(k => [k, []])); }
  add(x, y, z, s, kind, n) {
    const R = this.R, pi = nearestPatch(x, z), pal = PATCHES[pi].pal, c = C(pal[Math.floor(R() * pal.length)]);
    if (R() < 0.3) c.set(['#ff5f7e', '#ff9d4d', '#ffcf4a', '#c06bff', '#35d3c4', '#ff7fc0'][Math.floor(R() * 6)]);
    const h = {}; c.getHSL(h); c.setHSL(h.h + (R() - 0.5) * 0.03, Math.min(1, h.s * 0.94), h.l * (0.78 + R() * 0.2));
    this.l[kind || CKINDS[Math.floor(R() * CKINDS.length)]].push({ x, y, z, s, yaw: R() * TAU, c, pi, n });
  }
  // sprinkle over the upward faces of a rock
  onto(g, n, s0, s1) {
    const p = g.attributes.position, nn = g.attributes.normal, R = this.R;
    for (let i = 0, t = 0; i < n && t < n * 30; t++) { const k = Math.floor(R() * p.count), ny = nn.getY(k); if (ny < 0.35 || p.getY(k) < groundH(p.getX(k), p.getZ(k)) - 0.1) continue; i++; this.add(p.getX(k) - nn.getX(k) * 0.05, p.getY(k) - 0.06, p.getZ(k) - nn.getZ(k) * 0.05, s0 + R() * R() * ((Math.hypot(p.getX(k), p.getZ(k)) < 33 ? Math.min(s1, 1.35) : s1) - s0), null, [nn.getX(k), ny, nn.getZ(k)]); }
  }
  build(parent, shadow, list = this.l) {
    if (shadow === 'near') { // only corals the diver can walk up to are detailed and cast shadows
      const part = keep => Object.fromEntries(CKINDS.map(k => [k, list[k].filter(o => (Math.hypot(o.x, o.z) < 31) === keep)]));
      this.build(parent, true, part(true)); this.build(parent, false, part(false)); return;
    }
    const d = new THREE.Object3D(), q = new THREE.Quaternion(), v = new V3();
    for (const k of CKINDS) {
      const L = list[k]; if (!L.length) continue; const [g, top, sw] = CORAL[k](PHONE || !shadow);
      vcolor(g, (c, x, y) => c.setScalar(0.42 + 0.68 * smooth(0, top, y + Math.hypot(x, 0) * 0.2)));
      g.setAttribute('aPi', new THREE.InstancedBufferAttribute(new Float32Array(L.map(o => o.pi)), 1));
      g.setAttribute('aSw', new THREE.InstancedBufferAttribute(new Float32Array(L.map(() => sw)), 1));
      const m = new THREE.InstancedMesh(g, coralMat, L.length);
      L.forEach((o, i) => { d.position.set(o.x, o.y, o.z); d.rotation.set(0, o.yaw, 0); d.updateMatrix(); if (o.n) { v.set(o.n[0], o.n[1] + 0.8, o.n[2]).normalize(); q.setFromUnitVectors(UP, v); d.quaternion.premultiply(q); } d.scale.setScalar(o.s); d.updateMatrix(); m.setMatrixAt(i, d.matrix); m.setColorAt(i, o.c); });
      m.castShadow = shadow && !PHONE; m.receiveShadow = shadow; m.frustumCulled = false; parent.add(m);
    }
  }
}

// ---------------------------------------------------------------- big shoals, moved entirely by the graphics chip
function buildShoals(parent, balls) {
  const g = merge([sph(0.13, 0, 0, 0, 0.42, 0.8, 1.7, 7, 5), (() => { const t = new THREE.BufferGeometry(); t.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, -0.17, 0, 0.13, -0.36, 0, -0.13, -0.36], 3)); t.setIndex([0, 1, 2, 0, 2, 1]); t.computeVertexNormals(); return t; })()]);
  vcolor(g, (c, x, y, z) => { c.set('#dfeef2').lerp(C('#3f8fb0'), smooth(-0.02, 0.07, y)); if (z < -0.18) c.set('#ffc145'); });
  const n = Math.round(balls.reduce((a, b) => a + b.n, 0) * LKQ), R = rng(77), A = new Float32Array(n * 4), B = new Float32Array(n * 4), T = [];
  for (let i = 0; i < n; i++) { let k = R() * balls.reduce((a, b) => a + b.n, 0), b = balls[0]; for (const o of balls) { if (k < o.n) { b = o; break; } k -= o.n; } A.set([R() * TAU, b.r * (0.35 + 0.65 * Math.sqrt(R())), (R() * 2 - 1) * b.h, b.sp * (0.85 + R() * 0.3)], i * 4); B.set([b.x, b.y, b.z, b.s * (0.75 + R() * 0.5)], i * 4); T.push(C(b.c).lerp(WHITE, R() * 0.4)); }
  g.setAttribute('aA', new THREE.InstancedBufferAttribute(A, 4)); g.setAttribute('aB', new THREE.InstancedBufferAttribute(B, 4));
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.3, metalness: 0.35 });
  causticify(m, { k: 0.5, key: 'lkshoal', vHead: `attribute vec4 aA; attribute vec4 aB;
    vec3 shoal(float t){ float a = aA.x + t * aA.w, r = aA.y * (1.0 + 0.22 * sin(a * 2.0 + t * 0.3)); return vec3(cos(a) * r, aA.z * cos(a * 1.5 + aA.x) + sin(t * 0.4) * 1.2, sin(a) * r) + aB.xyz + vec3(sin(t * 0.07) * 6.0, 0.0, cos(t * 0.05) * 5.0); }\n`,
    fReplace: [['#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += vColor.rgb * 0.28;']],
    vBegin: `{ vec3 c0 = shoal(uTime), f = normalize(shoal(uTime + 0.15) - c0), s = normalize(cross(vec3(0.0, 1.0, 0.0), f)), u = cross(f, s); vec3 q = position * aB.w; q.x += sin(uTime * 11.0 + aA.x * 9.0 + position.z * 9.0) * 0.05 * aB.w; transformed = c0 + s * q.x + u * q.y + f * q.z;
      #ifndef FLAT_SHADED
        vNormal = normalize(normalMatrix * (s * normal.x + u * normal.y + f * normal.z));
      #endif
    }` });
  const mesh = new THREE.InstancedMesh(g, m, n), I = new THREE.Matrix4(); for (let i = 0; i < n; i++) { mesh.setMatrixAt(i, I); mesh.setColorAt(i, T[i]); }
  mesh.frustumCulled = false; parent.add(mesh);
}

// ---------------------------------------------------------------- a proper whale
function buildGreatWhale() {
  const root = new THREE.Group(), pts = []; for (let i = 0; i <= 30; i++) { const t = i / 30; pts.push(new V3(0, Math.pow(t, 2.2) * 0.9, 7.5 - t * 16)); }
  const prof = t => 2.15 * Math.pow(Math.sin(PI * Math.min(1, Math.pow(t, 0.62) * 0.93 + 0.035)), 0.85) + 0.12;
  const g = tubeVar(pts, prof, 30), top = C('#2d5876'), side = C('#4f86a3'), bel = C('#e6eee8');
  vcolor(g, (c, x, y, z, nx, ny) => { c.copy(side).lerp(top, smooth(-0.1, 0.7, ny)); const b = smooth(-0.05, -0.4, ny) * smooth(-7, -1, z); c.lerp(bel, b); if (b > 0.3 && z > 0) c.multiplyScalar(0.8 + 0.2 * smooth(-0.3, 0.3, Math.sin(Math.atan2(nx, -ny) * 26))); if (ny > 0 && fbm(x * 2, z * 2) > 0.66) c.lerp(bel, 0.35); });
  const m = std('#ffffff', { vc: true, r: 0.55, ck: 0.9, em: '#1b4256' }); mk(g, m, 0, 0, 0, root, false).scale.set(1, 0.88, 1);
  const fm = std('#3c6c8a', { r: 0.55, ck: 0.7 }), fins = [];
  for (const s of [-1, 1]) { const h = new THREE.Group(); h.position.set(s * 1.7, -0.6, 3); root.add(h); const f = tubeVar([new V3(0, 0, 0), new V3(s * 1.6, -0.2, -0.6), new V3(s * 3.2, -0.5, -1.7), new V3(s * 4.3, -0.6, -3)], t => 0.62 * (1 - t * 0.75), 10); f.scale(1, 0.4, 1); f.computeVertexNormals(); mk(f, fm, 0, 0, 0, h, false); fins.push([h, s]); mk(new THREE.SphereGeometry(0.13, 14, 10), M.eye, s * 1.76, -0.15, 4.6, root, false); }
  const tail = new THREE.Group(); tail.position.set(0, 0.85, -8.2); root.add(tail);
  for (const s of [-1, 1]) { const f = tubeVar([new V3(0, 0, 0.3), new V3(s * 1.3, 0, -0.5), new V3(s * 2.7, 0.05, -1.6)], t => 0.6 * (1 - t * 0.8), 10); f.scale(1, 0.25, 1); f.computeVertexNormals(); mk(f, fm, 0, 0, 0, tail, false); }
  return { root, tick(t) { tail.rotation.x = Math.sin(t * 0.7) * 0.32; fins.forEach(([h, s]) => { h.rotation.z = s * (Math.sin(t * 0.7 + 1) * 0.22 - 0.1); }); root.rotation.x = Math.sin(t * 0.7 + 1.2) * 0.05; } };
}
