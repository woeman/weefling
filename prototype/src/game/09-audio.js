// ---------------------------------------------------------------- audio
const AU = { ctx: null, master: null, on: false, pad: null };
function audioStart() {
  if (AU.ctx || TEST) { if (AU.ctx && AU.ctx.state === 'suspended') AU.ctx.resume(); return; }
  try {
    const ctx = new (window.AudioContext || window.webkitAudioContext)(); AU.ctx = ctx;
    const master = ctx.createGain(); master.gain.value = S.muted ? 0 : 0.5; const soft = ctx.createDynamicsCompressor(); soft.threshold.value = -14; soft.ratio.value = 4; master.connect(soft); soft.connect(ctx.destination); AU.master = master;
    const verb = ctx.createConvolver(); const len = ctx.sampleRate * 3, ir = ctx.createBuffer(2, len, ctx.sampleRate);
    for (let ch = 0; ch < 2; ch++) { const d = ir.getChannelData(ch); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2.6); }
    verb.buffer = ir; const wet = ctx.createGain(); wet.gain.value = 0.5; verb.connect(wet); wet.connect(master); AU.verb = verb;
    const nb = ctx.createBuffer(1, ctx.sampleRate * 4, ctx.sampleRate), nd = nb.getChannelData(0); let last = 0;
    for (let i = 0; i < nd.length; i++) { last = (last + 0.02 * (Math.random() * 2 - 1)) / 1.02; nd[i] = last * 3.5; }
    const ns = ctx.createBufferSource(); ns.buffer = nb; ns.loop = true; const nf = ctx.createBiquadFilter(); nf.type = 'lowpass'; nf.frequency.value = 420;
    const ng = ctx.createGain(); ng.gain.value = 0.22; const lfo = ctx.createOscillator(); lfo.frequency.value = 0.08; const lg = ctx.createGain(); lg.gain.value = 0.08; lfo.connect(lg); lg.connect(ng.gain); lfo.start();
    ns.connect(nf); nf.connect(ng); ng.connect(master); ns.start();
    const pf = ctx.createBiquadFilter(); pf.type = 'lowpass'; pf.frequency.value = 1100; pf.Q.value = 0.4; const pg = ctx.createGain(); pg.gain.value = 0.5; pf.connect(pg); pg.connect(master); pg.connect(verb); AU.pad = pf;
    AU.on = true;
  } catch (e) { AU.ctx = null; }
}
const CHORDS = [[48, 55, 64, 71], [45, 52, 60, 67], [41, 48, 57, 64], [43, 50, 59, 66]];
const mtof = m => 440 * Math.pow(2, (m - 69) / 12);
function note(freq, when, dur, gain, type = 'sine', dest = null) {
  const ctx = AU.ctx; if (!ctx) return;
  const o = ctx.createOscillator(), g = ctx.createGain(); o.type = type; o.frequency.value = freq;
  g.gain.setValueAtTime(0, when); g.gain.linearRampToValueAtTime(gain, when + Math.min(0.02, dur * 0.2)); g.gain.exponentialRampToValueAtTime(0.0001, when + dur);
  o.connect(g); g.connect(dest || AU.master); if (AU.verb) g.connect(AU.verb); o.start(when); o.stop(when + dur + 0.05);
}
// The music is built in layers that fade in as patches bloom, so a healed reef sounds fuller than a pale one:
// pads always, then a soft bass, a plucked pattern, a tune, and little high answers once every patch is back.
const BEAT = 0.75, BAR = 12; // one chord lasts twelve beats
const PLUCK = [0, 2, 1, 3, 2, 1, 0, 2, 3, 1, 2, 3];
const TUNE = [ // [beat, note, beats], one line for each chord
  [[0, 76, 2], [2, 79, 1], [3, 83, 3], [7, 81, 1], [8, 79, 3]],
  [[0, 76, 2], [3, 72, 1], [4, 74, 2], [6, 76, 4]],
  [[0, 81, 2], [2, 79, 1], [3, 76, 3], [7, 77, 1], [8, 76, 3]],
  [[0, 74, 2], [2, 76, 1], [3, 79, 2], [6, 74, 5]],
];
const music = { life: 0, swell: 0, step: 0, next: 0, last: 0 };
const layer = (from, to) => smooth(from, to, music.life);
function swellMusic() { music.swell = 1; } // called when a patch blooms
function padTick() {
  if (!AU.on || AU.ctx.state !== 'running') return;
  const now = AU.ctx.currentTime, dt = Math.min(1, now - music.last); music.last = now;
  music.life = damp(music.life, Object.keys(S.restored).length, 0.35, dt);
  music.swell = Math.max(0, music.swell - dt / 14);
  const night = nightNow > 0.5, open = (night ? 620 : 950) + music.life * 110 + music.swell * 1700;
  AU.pad.frequency.setTargetAtTime(open, now, 0.8);
  if (music.next < now - 0.5) music.next = now + 0.1; // the tab was asleep: carry on from here
  while (music.next < now + 0.3) { musicBeat(music.step++, music.next, night); music.next += BEAT; }
}
function musicBeat(step, at, night) {
  const beat = step % BAR, ci = Math.floor(step / BAR) % CHORDS.length, chord = CHORDS[ci], ctx = AU.ctx;
  const quiet = night ? 0.65 : 1, lift = 1 + music.swell * 0.7;
  if (beat === 0) {
    const notes = layer(1, 3) > 0.5 ? chord.concat(chord[1] + 19) : chord, len = BEAT * BAR; // the extra note opens the chord up
    for (const m of notes) for (const det of [-4, 4]) {
      const o = ctx.createOscillator(), g = ctx.createGain(), v = 0.036 * lift * (0.85 + music.life * 0.03); o.type = det < 0 ? 'sine' : 'triangle'; o.frequency.value = mtof(m); o.detune.value = det;
      g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(v, at + 3); g.gain.setValueAtTime(v, at + len - 2); g.gain.linearRampToValueAtTime(0, at + len + 2);
      o.connect(g); g.connect(AU.pad); o.start(at); o.stop(at + len + 2.2);
    }
  }
  const bass = layer(0.4, 1.6); if (bass > 0.05 && (beat === 0 || beat === 6)) note(mtof(chord[0] - (beat ? 5 : 0)), at, 4.2, 0.11 * bass * quiet, 'sine');
  const pluck = layer(1.6, 3.2) * (night ? (beat % 2 ? 0 : 0.7) : 1); if (pluck > 0.05) note(mtof(chord[PLUCK[beat]] + 12), at + (beat % 2) * 0.02, 1.5, (beat % 3 ? 0.042 : 0.06) * pluck * lift, 'triangle');
  const tune = layer(3.4, 5); if (tune > 0.05 && Math.floor(step / (BAR * 4)) % 2 === 0) for (const [b, m, len] of TUNE[ci]) if (b === beat) { note(mtof(m), at, len * BEAT + 1.2, 0.085 * tune * quiet); note(mtof(m + 12), at, len * BEAT * 0.6, 0.02 * tune * quiet); }
  const answer = layer(5, 6); if (answer > 0.3 && beat % 3 === 2 && Math.random() < 0.45) note(mtof(chord[1 + Math.floor(Math.random() * 3)] + 24), at + BEAT / 2, 2.4, 0.034 * answer);
  if (music.life < 3 && Math.random() < 0.09 + music.life * 0.05) note(mtof([72, 74, 76, 79, 81, 84][Math.floor(Math.random() * 6)]), at, 2.2, 0.04); // a stray sparkle while it is still quiet
}

// Creature voices: a few soft syllables of made-up babble, shaped by who is talking and how long the line is.
// base: pitch, span: how far it wanders, len and gap: seconds, glide: bend within a syllable, wob: wobble depth, cut: brightness
const VOICES = {
  shelby: { type: 'square', base: 57, span: 5, len: 0.07, gap: 0.12, glide: -3, cut: 900, vol: 0.1 },
  wisp: { type: 'sine', base: 79, span: 7, len: 0.16, gap: 0.16, glide: 1, wob: 0.5, rate: 9, cut: 4000, vol: 0.075 },
  puff: { type: 'sine', base: 70, span: 6, len: 0.1, gap: 0.14, glide: 7, cut: 2500, vol: 0.11 },
  moss: { type: 'triangle', base: 43, span: 4, len: 0.3, gap: 0.31, glide: -2, cut: 700, vol: 0.2 },
  inky: { type: 'triangle', base: 62, span: 6, len: 0.13, gap: 0.14, glide: 4, wob: 1.2, rate: 17, cut: 1500, vol: 0.12, third: 4 },
  sola: { type: 'sine', base: 64, span: 9, len: 0.5, gap: 0.4, glide: 5, wob: 0.25, rate: 5, cut: 3000, vol: 0.09 },
  frill: { type: 'triangle', base: 84, span: 8, len: 0.06, gap: 0.085, glide: 4, cut: 5000, vol: 0.065 },
  lumen: { type: 'sine', base: 74, span: 5, len: 0.6, gap: 0.5, glide: -1, wob: 0.2, rate: 4, cut: 6000, vol: 0.055, third: 12 },
};
function voice(id, text) {
  if (!AU.on) return;
  const v = VOICES[id], ctx = AU.ctx, R = rng(text.length * 131 + text.charCodeAt(text.length >> 1)), n = clamp(Math.round(Math.min(2.6, text.length * 0.03) / v.gap), 3, 18);
  const steps = [0, 2, 4, 7, 9, 12], asks = /\?/.test(text), out = ctx.createBiquadFilter(); out.type = 'lowpass'; out.frequency.value = v.cut; out.connect(AU.master);
  const wet = ctx.createGain(); wet.gain.value = 0.35; out.connect(wet); wet.connect(AU.verb);
  let at = ctx.currentTime + 0.12;
  for (let i = 0; i < n; i++) {
    const end = i / (n - 1), tail = asks ? smooth(0.7, 1, end) * 5 : -smooth(0.6, 1, end) * 3, len = v.len * (0.8 + R() * 0.5) * (i === n - 1 ? 1.6 : 1);
    const m = v.base + steps.filter(s => s <= v.span)[Math.floor(R() * steps.filter(s => s <= v.span).length)] + tail;
    for (const add of v.third ? [0, v.third] : [0]) {
      const o = ctx.createOscillator(), g = ctx.createGain(); o.type = v.type;
      o.frequency.setValueAtTime(mtof(m + add), at); o.frequency.exponentialRampToValueAtTime(mtof(m + add + v.glide), at + len);
      if (v.wob) { const l = ctx.createOscillator(), lg = ctx.createGain(); l.frequency.value = v.rate; lg.gain.value = v.wob * 100; l.connect(lg); lg.connect(o.detune); l.start(at); l.stop(at + len + 0.05); }
      const vol = v.vol * (add ? 0.4 : 1) * (0.75 + R() * 0.25);
      g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(vol, at + len * 0.25); g.gain.linearRampToValueAtTime(0, at + len);
      o.connect(g); g.connect(out); o.start(at); o.stop(at + len + 0.05);
    }
    at += v.gap * (0.85 + R() * 0.3) + (R() < 0.18 ? v.gap * 0.7 : 0);
  }
}
function sfx(kind, x = 0) {
  if (!AU.on) return; const now = AU.ctx.currentTime;
  if (kind === 'chime') [72, 76, 79, 83, 84, 88].forEach((m, i) => note(mtof(m), now + i * 0.12, 2.4, 0.09));
  if (kind === 'friend') [79, 83, 86, 91].forEach((m, i) => note(mtof(m + x * 0), now + i * 0.09, 1.6, 0.08));
  if (kind === 'bond') [72, 76, 79, 84, 88, 91].forEach((m, i) => note(mtof(m), now + i * 0.16, 2.8, 0.075, i % 2 ? 'sine' : 'triangle'));
  if (kind === 'find') [79, 84, 88].forEach((m, i) => note(mtof(m), now + i * 0.08, 1.4, 0.07, 'triangle'));
  if (kind === 'bloom') { swellMusic(); [60, 64, 67, 71, 74, 76, 79, 83, 86, 88].forEach((m, i) => note(mtof(m), now + i * 0.17, 3.6, 0.03 + i * 0.004, 'triangle')); [48, 55].forEach(m => note(mtof(m), now, 5, 0.08)); }
  if (kind === 'bubble') note(300 + Math.random() * 300, now, 0.12, 0.03, 'sine');
  if (kind === 'hop') note(180, now, 0.3, 0.05, 'sine');
  if (kind === 'puff') { note(220, now, 0.25, 0.07, 'square'); note(160, now + 0.05, 0.3, 0.05, 'sine'); }
  if (kind === 'home') [67, 71, 74, 79].forEach((m, i) => note(mtof(m), now + i * 0.25, 2.6, 0.07));
  if (kind === 'whale') { const o = AU.ctx.createOscillator(), g = AU.ctx.createGain(), f = AU.ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 500; o.type = 'sine'; o.frequency.setValueAtTime(110, now); o.frequency.linearRampToValueAtTime(190, now + 2.5); o.frequency.linearRampToValueAtTime(140, now + 4.5); g.gain.setValueAtTime(0, now); g.gain.linearRampToValueAtTime(0.06, now + 1); g.gain.linearRampToValueAtTime(0, now + 5); o.connect(f); f.connect(g); g.connect(AU.master); g.connect(AU.verb); o.start(now); o.stop(now + 5.2); }
}
