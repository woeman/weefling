// ---------------------------------------------------------------- watch me play: a real lens
// A soft focus pass that only watch me play uses: whoever the shot is about stays sharp and the sea beyond melts a little.
// It is the first thing to go if the computer is struggling.
let lens = null;
function buildLens() {
  if (lens || !composer || PHONE) return;
  for (const r of [composer.renderTarget1, composer.renderTarget2]) { r.depthTexture = new THREE.DepthTexture(r.width, r.height); r.depthTexture.type = THREE.UnsignedIntType; r.dispose(); }
  lens = new ShaderPass({ uniforms: { tDiffuse: { value: null }, tDepth: { value: null }, uFocus: { value: 5 }, uWide: { value: 0 }, uNear: { value: 0.1 }, uFar: { value: 500 }, uAsp: { value: 1 } }, vertexShader: QUADV,
    fragmentShader: `uniform sampler2D tDiffuse; uniform sampler2D tDepth; uniform float uFocus; uniform float uWide; uniform float uNear; uniform float uFar; uniform float uAsp; varying vec2 vUv;
      float dist(vec2 u){ float z = texture2D(tDepth, u).x; return uNear * uFar / (uFar - z * (uFar - uNear)); }
      float blur(float d){ return min(uWide * abs(d - uFocus) / max(d, 0.4), 0.013) * smoothstep(0.0, 0.16, abs(d - uFocus) / uFocus); }
      void main(){
        float d0 = dist(vUv), c0 = blur(d0); vec4 s0 = texture2D(tDiffuse, vUv); vec3 sum = s0.rgb; float w = 1.0;
        float spin = fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5) * 1.2, R = max(c0, uWide * 0.35 > 0.013 ? 0.013 : uWide * 0.35);
        for (int i = 1; i < 23; i++) {
          float f = float(i), r = sqrt(f / 23.0) * R, a = f * 2.39996 + spin; vec2 u = vUv + vec2(cos(a) / uAsp, sin(a)) * r;
          float d = dist(u), c = blur(d); if (d > d0) c = min(c, c0 * 1.6); // sharp things don't smear, and what is behind them doesn't creep in front
          float k = smoothstep(r - 0.0012, r + 0.0012, c); vec3 q = min(texture2D(tDiffuse, u).rgb, vec3(6.0)); sum += q * k; w += k;
        }
        gl_FragColor = vec4(sum / w, s0.a);
      }` });
  const draw = lens.render; lens.render = function (r, wb, rb, ...a) { this.uniforms.tDepth.value = rb.depthTexture; draw.call(this, r, wb, rb, ...a); };
  lens.enabled = false; composer.insertPass(lens, 1);
}
const lensNow = { focus: 5, wide: 0, lag: 0, off: false };
function lensTick(dt, s, k) { // s: the shot. `soft` is how strong, 0 to 1
  if (!lens) return;
  if (dt > 1 / 32) lensNow.lag += dt; else lensNow.lag = Math.max(0, lensNow.lag - dt * 0.6); if (lensNow.lag > 1.6 && !globalThis.__lensStays) lensNow.off = true;
  const target = camera.position.distanceTo(s.focus || cine.at), snap = s.age < dt * 1.5 && cine.k >= 1; lensNow.focus = snap ? target : damp(lensNow.focus, target, 3, dt);
  const soft = (s.o.soft ?? clamp(1.25 - target / 14, 0.12, 0.8)); lensNow.wide = snap ? soft : damp(lensNow.wide, soft, 1.5, dt);
  const u = lens.uniforms; u.uFocus.value = lensNow.focus; u.uWide.value = lensNow.wide * 0.02; u.uAsp.value = camera.aspect; u.uNear.value = camera.near; u.uFar.value = camera.far;
  lens.enabled = show.on && !lensNow.off && lensNow.wide > 0.04;
}
