// ---------------------------------------------------------------- the sea itself: haze, rim light, the surface above and the finishing passes
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
const SURFACE = 26; // height of the sea surface above the reef
const SEA = { // uniforms shared by every material
  uSea: { value: 1 }, uTop: domeU.uTop, uMid: domeU.uMid, uDeep: domeU.uDeep, uSunC: domeU.uSun, uSunDir: { value: SUN_DIR },
  uHaze: { value: new THREE.Vector2(0.2, 0.8) }, uFogD: { value: 0.015 }, uRim: { value: C('#9fe8ff') }, uVein: { value: C('#000000') }, uGlow: { value: 1 },
  uRest: { value: PATCHES.map(() => 0) }, uPC: { value: PATCHES.map(p => new THREE.Vector2(p.x, p.z)) } // how far colour has spread from each patch
};
const SEA_GLSL = `
uniform float uSea; uniform vec3 uTop; uniform vec3 uMid; uniform vec3 uDeep; uniform vec3 uSunC; uniform vec3 uSunDir; uniform vec2 uHaze;
vec3 seaCol(vec3 d){
  vec3 c = mix(uMid, uDeep, smoothstep(0.02, -0.5, d.y));
  c = mix(c, uTop, smoothstep(-0.04, 0.72, d.y));
  float s = max(dot(d, normalize(uSunDir)), 0.0);
  return c + uSunC * (pow(s, 5.0) * uHaze.x + pow(s, 28.0) * uHaze.y);
}`;
// Distance fades into exactly the colour of the water behind it, so far things melt away properly.
THREE.ShaderChunk.fog_pars_vertex = '#ifdef USE_FOG\nvarying float vFogDepth;\nvarying vec3 vFogV;\n#endif';
THREE.ShaderChunk.fog_vertex = '#ifdef USE_FOG\nvFogDepth = - mvPosition.z;\nvFogV = mvPosition.xyz;\n#endif';
THREE.ShaderChunk.fog_pars_fragment = '#ifdef USE_FOG\nuniform vec3 fogColor;\nvarying float vFogDepth;\nvarying vec3 vFogV;\nuniform float fogDensity;\nuniform float uFogD;\n' + SEA_GLSL + '\n#endif';
THREE.ShaderChunk.fog_fragment = `#ifdef USE_FOG
  if (uSea > 0.5) {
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
  vec3 sx = dFdx(vp); vec3 sy = dFdy(vp); vec3 r1 = cross(sy, N); vec3 r2 = cross(N, sx); float det = dot(sx, r1);
  return normalize(abs(det) * N - k * sign(det) * (dFdx(h) * r1 + dFdy(h) * r2)); }
`;
// Every material in the scene learns the haze and a rim of light. One that never does falls back to plain fog.
function learnMaterial(m) {
  if (m.userData.sea || m.isShaderMaterial) return; m.userData.sea = true;
  const old = m.onBeforeCompile, had = Object.prototype.hasOwnProperty.call(m, 'customProgramCacheKey'), key = had ? m.customProgramCacheKey() : 'plain', sand = m.userData.sand, rock = m.userData.rock, near = m.userData.near;
  m.customProgramCacheKey = () => 'sea-' + key + (sand ? '-sand' : '') + (rock ? '-rock' : '') + (near ? '-near' : '');
  m.onBeforeCompile = (sh, r) => {
    old.call(m, sh, r); Object.assign(sh.uniforms, SEA);
    let f = sh.fragmentShader;
    if (!f.includes('vCN') || !f.includes('vViewPosition')) return;
    f = 'uniform vec3 uRim; uniform vec3 uVein;\n' + NOISE_GLSL + f;
    if (sand) f = f.replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
      #ifdef USE_FOG
      if (uSea > 0.5) {
        float rw = vCWorld.x * 3.1 + sin(vCWorld.z * 0.55) * 2.6 + vCWorld.z * 1.1 + lkn(vCWorld * 0.7) * 3.0;
        float rh = pow(0.5 + 0.5 * sin(rw), 1.6) * smoothstep(30.0, 6.0, vViewPosition.z);
        normal = lkBump(normal, -vViewPosition, rh * 0.055 + lkn(vCWorld * 9.0) * 0.012, 1.0);
        float big = lkn(vec3(vCWorld.xz * 0.16, 3.0));
        diffuseColor.rgb *= mix(0.72, 1.06, big) * mix(0.9, 1.04, rh);
      }
      #endif`);
    if (rock) f = f.replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
      { float n1 = lkn(vCWorld * vec3(0.5, 0.95, 0.5)); float n2 = lkn(vCWorld * 1.9); float h = n1 * 0.7 + n2 * 0.3;
        normal = lkBump(normal, -vViewPosition, h * 0.55, smoothstep(75.0, 12.0, vViewPosition.z));
        diffuseColor.rgb *= mix(0.6, 1.45, h);
        float st = sin(vCWorld.y * 3.2 + n1 * 5.0); diffuseColor.rgb *= 0.93 + 0.07 * st; }`);
    if (near) f = f.replace('#include <alphatest_fragment>', `#include <alphatest_fragment>
      #ifdef USE_FOG
      if (uSea > 0.5 && lkh(floor(gl_FragCoord.xyz)) > smoothstep(1.2, 2.6, vViewPosition.z)) discard;
      #endif`); // leaves right against the camera dissolve away
    f = f.replace('#include <opaque_fragment>', `#ifdef USE_FOG
    if (uSea > 0.5) {
      float fr = pow(1.0 - clamp(dot(normal, normalize(vViewPosition)), 0.0, 1.0), 2.6);
      outgoingLight += uRim * fr * (0.25 + 0.75 * clamp(vCN.y * 0.6 + 0.5, 0.0, 1.0)) * (0.18 + diffuseColor.rgb);
      ${sand ? 'float ve = causticF(vCWorld.xz * 0.035 + 7.0, uTime * 0.16); outgoingLight += uVein * ve;' : ''}
    }
    #endif
    #include <opaque_fragment>`);
    sh.fragmentShader = f;
  };
  m.needsUpdate = true;
}
const learnSea = root => root.traverse(o => { if (o.material) (Array.isArray(o.material) ? o.material : [o.material]).forEach(learnMaterial); });

// ---------------------------------------------------------------- the water above
const skyU = Object.assign({ uTime: U.time, uNight: U.night, uSurf: { value: 1 }, uAur: { value: 0 }, uCamP: { value: new V3() } }, SEA);
const dome = new THREE.Mesh(new THREE.SphereGeometry(400, 32, 20), new THREE.ShaderMaterial({
  uniforms: skyU, side: THREE.BackSide, depthWrite: false, fog: false,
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
dome.renderOrder = -11; dome.frustumCulled = false; scene.add(dome);

const QUADV = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }';
let shafts, grade; // shafts of light from the surface, then colour and a soft vignette
function buildPasses() {
  shafts = new ShaderPass({ uniforms: { tDiffuse: { value: null }, uSun: { value: new THREE.Vector2() }, uI: { value: 0 }, uCol: { value: C('#fff') }, uTime: U.time, uAsp: { value: 1 } }, vertexShader: QUADV,
    fragmentShader: `uniform sampler2D tDiffuse; uniform vec2 uSun; uniform float uI; uniform float uTime; uniform float uAsp; uniform vec3 uCol; varying vec2 vUv;
      void main(){ vec4 s = texture2D(tDiffuse, vUv); vec2 to = uSun - vUv; float L = length(to); vec2 st = to / L * min(L, 0.62) / ${PHONE ? '12.0' : '22.0'};
        float j = fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5), g = 0.0, w = 1.0, ws = 0.0; vec2 p = vUv + st * j;
        for (int i = 0; i < ${PHONE ? 12 : 22}; i++) { vec3 c = texture2D(tDiffuse, clamp(p, 0.002, 0.998)).rgb; float inside = step(p.y, 1.0) * step(0.0, p.x) * step(p.x, 1.0); g += smoothstep(0.25, 1.1, dot(c, vec3(0.25, 0.5, 0.25))) * w * mix(0.8, 1.0, inside); ws += w; w *= 0.965; p += st; }
        vec2 q = vec2(to.x * uAsp, to.y); float a = atan(q.x, q.y); float sh = 0.55 + 0.45 * sin(a * 23.0 + uTime * 0.16) * sin(a * 41.0 - uTime * 0.11 + 1.3) + 0.35 * sin(a * 9.0 + uTime * 0.07);
        s.rgb += uCol * (g / ws) * max(sh, 0.0) * uI * 0.42 * smoothstep(1.7, 0.1, L); gl_FragColor = s; }` });
  grade = new ShaderPass({ uniforms: { tDiffuse: { value: null }, uSat: { value: 1 }, uCon: { value: 1 }, uShade: { value: new THREE.Color() }, uLight: { value: new THREE.Color() } }, vertexShader: QUADV,
    fragmentShader: `uniform sampler2D tDiffuse; uniform float uSat; uniform float uCon; uniform vec3 uShade; uniform vec3 uLight; varying vec2 vUv;
      float h(vec2 p){ return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5); }
      void main(){ vec3 c = texture2D(tDiffuse, vUv).rgb; float l = dot(c, vec3(0.3, 0.6, 0.1)); c = mix(vec3(l), c, uSat); c = (c - 0.46) * uCon + 0.46;
        c = mix(c, uShade, 0.22 * smoothstep(0.45, 0.0, l)); c *= mix(vec3(1.0), uLight, 0.6 * smoothstep(0.4, 1.0, l));
        vec2 p = gl_FragCoord.xy;
        vec2 v = vUv - vec2(0.5, 0.52); c *= 1.0 - dot(v, v) * 0.55; gl_FragColor = vec4(clamp(c, 0.0, 1.0) + (h(p) - 0.5) / 200.0, 1.0); }` });
  composer.insertPass(shafts, composer.passes.indexOf(bloom)); composer.addPass(grade);
}
