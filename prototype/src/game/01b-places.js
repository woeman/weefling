// ---------------------------------------------------------------- the places the diver can be
// There are two: the reef, and Tidewick, a small sunken village. Only one is ever in the scene, so a phone never draws both.
// Tidewick sits far off to the east of the reef, in the same sea, so walking, the camera and the creatures work there unchanged.
const TOWN_X = 400;
const place = { at: 'reef', local: false, trip: 0 }; // local: while the village is being built, around its own middle
const midX = () => place.at === 'town' ? TOWN_X : 0;
const GATE = { x: 29.6, z: 5.2 }; // on the reef, past the Sunny shallows
const LAMPS = [
  { id: 'street', name: 'Gate Street', x: 3.1, z: 16.5 },
  { id: 'square', name: 'Fountain Square', x: -4.4, z: 4.6 },
  { id: 'market', name: 'The market', x: -16.5, z: 2.6 },
  { id: 'jetty', name: 'The jetty', x: 16.5, z: 4.6 },
  { id: 'row', name: 'Kelp Row', x: -11.5, z: -13.5 },
  { id: 'hill', name: 'Bell Hill', x: 3.4, z: -16.2 },
];
// paved ways: from, to, half width
const LANES = [[0, 25, 0.9, 16, 2.1], [0.9, 16, 0, 5, 2.1], [-5, 0, -18, 0.6, 1.6], [5, 0, 17, 2, 1.6], [0, -5, 0, -18, 1.8], [-4.5, -4.5, -12.5, -11.5, 1.3], [1.6, 23.5, 5, 26.8, 1.5]];
function paved(x, z) {
  let m = smooth(7.6, 7.0, Math.hypot(x, z));
  for (const [ax, az, bx, bz, w] of LANES) { const dx = bx - ax, dz = bz - az, k = clamp(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz), 0, 1); m = Math.max(m, smooth(w + 0.35, w - 0.25, Math.hypot(x - ax - dx * k, z - az - dz * k))); }
  return m;
}
const PADS = [[-6, -11.8], [8.2, -14.8], [-16.6, -13], [9.4, -7.2], [-14.4, -6.2]]; // level ground for the cottages on the slopes
function townH(x, z) {
  let h = slopeH(x, z);
  for (const p of PADS) { const dx = x - p[0], dz = z - p[1], d2 = dx * dx + dz * dz; if (d2 < 17) h = lerp(p[2] ?? (p[2] = slopeH(p[0], p[1])), h, smooth(2.5, 4.1, Math.sqrt(d2))); }
  return h;
}
function slopeH(x, z) {
  const r = Math.hypot(x, z);
  let h = 0.15 + (fbm(x * 0.07 + 8, z * 0.07 + 2) - 0.5) * 1.5 * smooth(9, 21, r) * (1 - paved(x, z) * 0.8);
  h += 2.9 * smooth(-7, -15.5, z) * smooth(17, 7, Math.abs(x)); // Bell Hill
  h += Math.pow(smooth(WORLD_R - 3, WORLD_R + 16, r), 1.2) * (9 + 5 * fbm(x * 0.04 + 5, z * 0.04));
  return h;
}
