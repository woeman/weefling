// ---------------------------------------------------------------- shared uniforms and shader bits
const U = { time: { value: 0 }, caus: { value: 1 }, causCol: { value: new THREE.Color('#fff1cc') }, night: { value: 0 } };
const CAUSTIC_GLSL = `
float causticF(vec2 uv, float t){
  vec2 p = uv * 6.28318 - 250.0;
  vec2 i = p; float c = 1.0; float inten = 0.005;
  for (int n = 0; n < 4; n++) {
    float tt = t * (1.0 - (3.5 / float(n + 1)));
    i = p + vec2(cos(tt - i.x) + sin(tt + i.y), sin(tt - i.y) + cos(tt + i.x));
    c += 1.0 / length(vec2(p.x / (sin(i.x + tt) / inten), p.y / (cos(i.y + tt) / inten)));
  }
  c /= 4.0;
  c = 1.17 - pow(c, 1.4);
  return clamp(pow(abs(c), 8.0), 0.0, 2.5);
}
`;
// Adds sunlight caustics (and optional extra shader code) to a built-in material.
function causticify(mat, o = {}) {
  mat.defines = Object.assign(mat.defines || {}, { CAUS_K: (o.k ?? 0.6).toFixed(3) });
  if (o.rgb) mat.defines.CAUS_RGB = '';
  const key = o.key || 'base';
  mat.customProgramCacheKey = () => 'wf-' + key + (o.rgb ? '-rgb' : '');
  mat.onBeforeCompile = sh => {
    sh.uniforms.uTime = U.time; sh.uniforms.uCaus = U.caus; sh.uniforms.uCausCol = U.causCol; sh.uniforms.uNight = U.night;
    if (o.uniforms) Object.assign(sh.uniforms, o.uniforms);
    let v = 'uniform float uTime;\nuniform float uNight;\nvarying vec3 vCWorld;\nvarying vec3 vCN;\n' + (o.vHead || '') + sh.vertexShader;
    if (o.vBegin) v = v.replace('#include <begin_vertex>', '#include <begin_vertex>\n' + o.vBegin);
    v = v.replace('#include <worldpos_vertex>', `#include <worldpos_vertex>
      vec4 cwp = vec4(transformed, 1.0);
      #ifdef USE_INSTANCING
        cwp = instanceMatrix * cwp;
      #endif
      cwp = modelMatrix * cwp;
      vCWorld = cwp.xyz;
      vCN = normalize(mat3(modelMatrix) * objectNormal);`);
    sh.vertexShader = v;
    let f = 'uniform float uTime;\nuniform float uCaus;\nuniform vec3 uCausCol;\nuniform float uNight;\nvarying vec3 vCWorld;\nvarying vec3 vCN;\n' + CAUSTIC_GLSL + (o.fHead || '') + sh.fragmentShader;
    for (const [a, b] of (o.fReplace || [])) f = f.replace(a, b);
    f = f.replace('#include <opaque_fragment>', `{
      vec2 cuv = vCWorld.xz * 0.085;
      float ct = uTime * 0.5;
      #ifdef CAUS_RGB
        vec3 cz = vec3(causticF(cuv + vec2(0.0035, 0.0), ct), causticF(cuv, ct), causticF(cuv - vec2(0.0035, 0.0), ct));
      #else
        vec3 cz = vec3(causticF(cuv, ct));
      #endif
      float upf = clamp(vCN.y * 0.75 + 0.3, 0.0, 1.0);
      outgoingLight += uCausCol * diffuseColor.rgb * cz * upf * uCaus * CAUS_K;
    }
    #include <opaque_fragment>`);
    sh.fragmentShader = f;
  };
  return mat;
}
function std(color, o = {}) {
  const P = o.phys ? THREE.MeshPhysicalMaterial : THREE.MeshStandardMaterial;
  const m = new P({ color, roughness: o.r ?? 0.55, metalness: o.m ?? 0, vertexColors: !!o.vc, emissive: o.em ?? 0x000000, emissiveIntensity: o.ei ?? 1, transparent: !!o.tr, opacity: o.op ?? 1, side: o.ds ? THREE.DoubleSide : THREE.FrontSide, depthWrite: o.dw ?? true, flatShading: !!o.flat });
  if (o.phys) { m.clearcoat = o.cc ?? 0.35; m.clearcoatRoughness = 0.35; if (o.sheen) { m.sheen = o.sheen; m.sheenColor = C('#ffffff'); } }
  if (o.caus !== false) causticify(m, { k: o.ck ?? 0.5, key: 'base' });
  return m;
}

// ---------------------------------------------------------------- geometry helpers
function strip(g) {
  for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal') g.deleteAttribute(k);
  if (!g.index) { const n = g.attributes.position.count, idx = new Array(n); for (let i = 0; i < n; i++) idx[i] = i; g.setIndex(idx); }
  return g;
}
function merge(list) { return mergeGeometries(list.map(strip), false); }
const _c = new THREE.Color();
function vcolor(g, fn) {
  const p = g.attributes.position, n = g.attributes.normal, a = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) { _c.setRGB(1, 1, 1); fn(_c, p.getX(i), p.getY(i), p.getZ(i), n.getX(i), n.getY(i), n.getZ(i)); a[i * 3] = _c.r; a[i * 3 + 1] = _c.g; a[i * 3 + 2] = _c.b; }
  g.setAttribute('color', new THREE.BufferAttribute(a, 3));
  return g;
}
function tubeVar(pts, rFn, radial = 10) {
  const n = pts.length, pos = [], idx = [];
  const T = new V3(), N = new V3(), B = new V3(), prevN = new V3();
  for (let i = 0; i < n; i++) {
    const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n - 1, i + 1)];
    T.subVectors(b, a).normalize();
    if (i === 0) N.crossVectors(T, Math.abs(T.y) < 0.9 ? new V3(0, 1, 0) : new V3(1, 0, 0)).normalize();
    else N.copy(prevN).addScaledVector(T, -prevN.dot(T)).normalize();
    prevN.copy(N); B.crossVectors(T, N).normalize();
    const r = rFn(i / (n - 1));
    for (let j = 0; j < radial; j++) {
      const an = j / radial * TAU, cx = Math.cos(an) * r, cy = Math.sin(an) * r;
      pos.push(pts[i].x + N.x * cx + B.x * cy, pts[i].y + N.y * cx + B.y * cy, pts[i].z + N.z * cx + B.z * cy);
    }
  }
  for (let i = 0; i < n - 1; i++) for (let j = 0; j < radial; j++) {
    const a = i * radial + j, b = i * radial + (j + 1) % radial, c = a + radial, d = b + radial;
    idx.push(a, b, c, b, d, c);
  }
  const s = n * radial; pos.push(pts[0].x, pts[0].y, pts[0].z);
  for (let j = 0; j < radial; j++) idx.push(s, (j + 1) % radial, j);
  const e = s + 1, l = (n - 1) * radial; pos.push(pts[n - 1].x, pts[n - 1].y, pts[n - 1].z);
  for (let j = 0; j < radial; j++) idx.push(e, l + j, l + (j + 1) % radial);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
  return g;
}
const UP = new V3(0, 1, 0);
function seg(a, b, r0, r1, rs = 7) {
  const d = new V3().subVectors(b, a), L = d.length();
  const g = new THREE.CylinderGeometry(r1, r0, L, rs, 1, false); g.translate(0, L / 2, 0);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(UP, d.normalize())); g.translate(a.x, a.y, a.z);
  return strip(g);
}
function sph(r, x, y, z, sx = 1, sy = 1, sz = 1, ws = 14, hs = 10) { const g = new THREE.SphereGeometry(r, ws, hs); g.scale(sx, sy, sz); g.translate(x, y, z); return strip(g); }
function mk(geo, m, x = 0, y = 0, z = 0, parent = null, shadow = true) { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = shadow; o.receiveShadow = false; if (parent) parent.add(o); return o; }

// ---------------------------------------------------------------- canvas textures
function canvasTex(size, draw) {
  const cv = document.createElement('canvas'); cv.width = cv.height = size; const g = cv.getContext('2d'); draw(g, size);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t;
}
const TEX = {};
function makeTextures() {
  TEX.glow = canvasTex(64, (g, s) => { const gr = g.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.25, 'rgba(255,255,255,.65)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, s, s); });
  TEX.bubble = canvasTex(64, (g, s) => { g.clearRect(0, 0, s, s); g.strokeStyle = 'rgba(255,255,255,.9)'; g.lineWidth = 3; g.beginPath(); g.arc(32, 32, 26, 0, TAU); g.stroke(); const gr = g.createRadialGradient(32, 32, 10, 32, 32, 26); gr.addColorStop(0, 'rgba(200,245,255,0)'); gr.addColorStop(1, 'rgba(200,245,255,.35)'); g.fillStyle = gr; g.fill(); g.fillStyle = 'rgba(255,255,255,.95)'; g.beginPath(); g.ellipse(22, 21, 7, 4.5, -0.7, 0, TAU); g.fill(); });
  TEX.heart = canvasTex(64, (g, s) => { g.clearRect(0, 0, s, s); g.fillStyle = '#ff7fa8'; g.beginPath(); g.moveTo(32, 54); g.bezierCurveTo(4, 36, 6, 10, 22, 10); g.bezierCurveTo(28, 10, 31, 14, 32, 19); g.bezierCurveTo(33, 14, 36, 10, 42, 10); g.bezierCurveTo(58, 10, 60, 36, 32, 54); g.fill(); g.fillStyle = 'rgba(255,255,255,.75)'; g.beginPath(); g.ellipse(21, 20, 5, 3.5, -0.6, 0, TAU); g.fill(); });
  TEX.soft = canvasTex(64, (g, s) => { const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,255,255,.9)'); gr.addColorStop(0.6, 'rgba(255,255,255,.35)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, s, s); });
}

// ---------------------------------------------------------------- renderer and scene
const canvas = $('c');
let renderer, composer, bloom, renderPass;
let W = innerWidth, H = innerHeight;
let pixelRatio = Math.min(devicePixelRatio || 1, PHONE ? 1.5 : 1.75);
if (!TEST) {
  try { renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' }); }
  catch (e) { $('dive').textContent = "This device can't show 3D yet"; $('tag').textContent = 'Weefling needs WebGL. Try another browser, or turn hardware acceleration on.'; throw e; }
  renderer.setPixelRatio(pixelRatio); renderer.setSize(W, H, false);
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.0;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
} else {
  renderer = { render() {}, setSize() {}, setPixelRatio() {}, toneMappingExposure: 1, shadowMap: {}, domElement: canvas, compile() {} };
}
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(PHONE ? 52 : 46, W / H, 0.1, 500);
scene.fog = new THREE.FogExp2('#2b9fb4', 0.021);
makeTextures();

// environment map so the brass and glass have something to reflect
if (!TEST) {
  const es = new THREE.Scene();
  const eg = new THREE.SphereGeometry(10, 32, 16);
  vcolor(eg, (c, x, y) => { const t = y / 10; c.set('#1d6f86').lerp(C('#9be8f2'), smooth(-0.1, 0.9, t)).lerp(C('#063049'), smooth(0, -0.9, t)); if (t > 0.85) c.lerp(C('#fff6dc'), (t - 0.85) * 5); });
  es.add(new THREE.Mesh(eg, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide })));
  const pm = new THREE.PMREMGenerator(renderer);
  scene.environment = pm.fromScene(es, 0.02).texture;
  scene.environmentIntensity = 0.85;
}

const hemi = new THREE.HemisphereLight('#9be3f0', '#d9c7a0', 1.1); scene.add(hemi);
const sun = new THREE.DirectionalLight('#fff4d6', 2.6);
sun.castShadow = true;
sun.shadow.mapSize.set(PHONE ? 1024 : 2048, PHONE ? 1024 : 2048);
Object.assign(sun.shadow.camera, { left: -16, right: 16, top: 16, bottom: -16, near: 1, far: 80 });
sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.03; sun.shadow.radius = 4;
scene.add(sun, sun.target);
const SUN_DIR = new V3(0.35, 1, 0.25).normalize();

// ---------------------------------------------------------------- water dome (sky)
const domeU = { uTop: { value: C('#7fd6e6') }, uMid: { value: C('#2b9fb4') }, uDeep: { value: C('#0e4a66') }, uSun: { value: C('#fff4d6') }, uSunDir: { value: SUN_DIR.clone() }, uTime: U.time, uNight: U.night };
const dome = new THREE.Mesh(new THREE.SphereGeometry(400, 48, 24), new THREE.ShaderMaterial({
  uniforms: domeU, side: THREE.BackSide, depthWrite: false, fog: false,
  vertexShader: `varying vec3 vDir; void main(){ vDir = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
  fragmentShader: `uniform vec3 uTop; uniform vec3 uMid; uniform vec3 uDeep; uniform vec3 uSun; uniform vec3 uSunDir; uniform float uTime; uniform float uNight; varying vec3 vDir;
  void main(){
    vec3 d = normalize(vDir); float y = d.y;
    vec3 col = mix(uMid, uDeep, smoothstep(0.02, -0.55, y));
    col = mix(col, uTop, smoothstep(0.02, 0.85, y));
    float w = smoothstep(0.5, 0.92, y);
    vec2 p = d.xz / (y + 0.25) * 5.0;
    float rip = sin(p.x * 1.7 + uTime * 0.6) * sin(p.y * 1.3 - uTime * 0.5) + 0.5 * sin((p.x + p.y) * 2.3 + uTime * 0.9);
    col += w * (0.10 + 0.09 * rip) * uSun;
    float s = max(dot(d, normalize(uSunDir)), 0.0);
    col += uSun * pow(s, 10.0) * 0.32 * (1.0 - uNight * 0.5);
    gl_FragColor = vec4(col, 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`
}));
dome.renderOrder = -10; dome.frustumCulled = false; scene.add(dome);
