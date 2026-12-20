import './harness.mjs';
import * as THREE from 'three';
import { parser } from '@shaderfrog/glsl-parser';
import { preprocess } from '@shaderfrog/glsl-parser/preprocessor/index.js';
await import('../src/game.js');
const W = globalThis.__weefling;
const names = new Map(); let nid = 1000;
const sources = [];
const special = {
  getParameter: p => { const n = names.get(p) || ''; if (n === 'VERSION') return 'WebGL 2.0'; if (n === 'SHADING_LANGUAGE_VERSION') return 'WebGL GLSL ES 3.00'; if (n === 'VIEWPORT' || n === 'SCISSOR_BOX') return new Int32Array([0,0,390,844]); if (n.startsWith('MAX')) return 16384; return 0; },
  getContextAttributes: () => ({ alpha: true, antialias: false, depth: true, stencil: false, premultipliedAlpha: true, preserveDrawingBuffer: false }),
  getShaderPrecisionFormat: () => ({ precision: 23, rangeMin: 127, rangeMax: 127 }),
  getExtension: () => new Proxy({}, { get: (t, k) => typeof k === 'string' && /^[A-Z_0-9]+$/.test(k) ? 1 : () => {} }),
  getSupportedExtensions: () => [], isContextLost: () => false,
  getShaderParameter: () => true, getProgramParameter: (p, k) => names.get(k) === 'LINK_STATUS' ? true : 0,
  getShaderInfoLog: () => '', getProgramInfoLog: () => '',
  shaderSource: (s, src) => sources.push(src),
  createShader: () => ({}), createProgram: () => ({}), createTexture: () => ({}), createBuffer: () => ({}), createFramebuffer: () => ({}), createRenderbuffer: () => ({}), createVertexArray: () => ({}),
  getUniformLocation: () => ({}), getAttribLocation: () => 0, checkFramebufferStatus: () => 0x8CD5,
};
const gl = new Proxy({}, { get: (t, k) => { if (k in special) return special[k]; if (typeof k === 'string' && /^[A-Z_0-9]+$/.test(k)) { if (!t[k]) { t[k] = nid++; names.set(t[k], k); } return t[k]; } if (k === 'canvas') return { width: 390, height: 844, style: {}, addEventListener() {} }; if (k === 'drawingBufferWidth') return 390; if (k === 'drawingBufferHeight') return 844; return () => null; } });
const canvas = { width: 390, height: 844, style: {}, addEventListener() {}, removeEventListener() {}, getContext: () => gl };
const r = new THREE.WebGLRenderer({ canvas, context: gl });
r.shadowMap.enabled = true; r.toneMapping = THREE.ACESFilmicToneMapping;
W.scene.environment = new THREE.Texture();
r.compile(W.scene, W.camera);
r.render(W.scene, W.camera);
console.log('captured', sources.length, 'shader sources');
let bad = 0;
const seen = new Set();
for (const src of sources) {
  if (seen.has(src)) continue; seen.add(src);
  const body = src.replace(/^#version.*\n/, '');
  let pp;
  try { pp = preprocess(body, { preserve: { version: () => false } }); } catch (e) { console.log('PREPROCESS FAIL', e.message); bad++; continue; }
  try { parser.parse('vec4 gl_Position; bool gl_FrontFacing; vec2 gl_PointCoord; vec4 gl_FragCoord; float gl_PointSize; int gl_InstanceID; int gl_VertexID; float gl_FragDepth;\n' + pp, { quiet: true, failOnWarn: true }); }
  catch (e) { bad++; const m = /line (\d+)/.exec(e.message); console.log('PARSE FAIL:', e.message.split('\n').slice(0, 6).join('\n')); }
}
console.log('unique', seen.size, 'bad', bad);
