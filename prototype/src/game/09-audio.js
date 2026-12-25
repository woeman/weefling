// ---------------------------------------------------------------- audio
const AU = { ctx: null, master: null, on: false, pad: null, lastChord: -1, nextSpark: 0 };
function audioStart() {
  if (AU.ctx || TEST) { if (AU.ctx && AU.ctx.state === 'suspended') AU.ctx.resume(); return; }
  try {
    const ctx = new (window.AudioContext || window.webkitAudioContext)(); AU.ctx = ctx;
    const master = ctx.createGain(); master.gain.value = S.muted ? 0 : 0.5; master.connect(ctx.destination); AU.master = master;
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
function padTick(t) {
  if (!AU.on) return;
  const ci = Math.floor(t / 9) % CHORDS.length;
  if (ci !== AU.lastChord) {
    AU.lastChord = ci; const ctx = AU.ctx, now = ctx.currentTime;
    const low = nightNow > 0.5 ? -12 : 0;
    for (const m of CHORDS[ci]) for (const det of [-4, 4]) {
      const o = ctx.createOscillator(), g = ctx.createGain(); o.type = det < 0 ? 'sine' : 'triangle'; o.frequency.value = mtof(m + low * (m < 50 ? 0 : 0)); o.detune.value = det;
      g.gain.setValueAtTime(0, now); g.gain.linearRampToValueAtTime(0.045, now + 3); g.gain.setValueAtTime(0.045, now + 7); g.gain.linearRampToValueAtTime(0, now + 11);
      o.connect(g); g.connect(AU.pad); o.start(now); o.stop(now + 11.2);
    }
    AU.pad.frequency.setTargetAtTime(nightNow > 0.5 ? 650 : 1200, now, 2);
  }
  if (t > AU.nextSpark) {
    const life = Object.keys(S.restored).length;
    AU.nextSpark = t + (8 - life) * 0.8 + Math.random() * 3;
    const scale = [72, 74, 76, 79, 81, 84, 86, 88];
    note(mtof(scale[Math.floor(Math.random() * scale.length)]), AU.ctx.currentTime, 2.2, 0.04 + life * 0.005);
  }
}
function sfx(kind, x = 0) {
  if (!AU.on) return; const now = AU.ctx.currentTime;
  if (kind === 'chime') [72, 76, 79, 83, 84, 88].forEach((m, i) => note(mtof(m), now + i * 0.12, 2.4, 0.09));
  if (kind === 'hello') { note(mtof(76 + x), now, 0.6, 0.1, 'triangle'); note(mtof(81 + x), now + 0.12, 0.8, 0.09, 'triangle'); }
  if (kind === 'friend') [79, 83, 86, 91].forEach((m, i) => note(mtof(m + x * 0), now + i * 0.09, 1.6, 0.08));
  if (kind === 'bubble') note(300 + Math.random() * 300, now, 0.12, 0.03, 'sine');
  if (kind === 'hop') note(180, now, 0.3, 0.05, 'sine');
  if (kind === 'puff') { note(220, now, 0.25, 0.07, 'square'); note(160, now + 0.05, 0.3, 0.05, 'sine'); }
  if (kind === 'home') [67, 71, 74, 79].forEach((m, i) => note(mtof(m), now + i * 0.25, 2.6, 0.07));
  if (kind === 'whale') { const o = AU.ctx.createOscillator(), g = AU.ctx.createGain(), f = AU.ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 500; o.type = 'sine'; o.frequency.setValueAtTime(110, now); o.frequency.linearRampToValueAtTime(190, now + 2.5); o.frequency.linearRampToValueAtTime(140, now + 4.5); g.gain.setValueAtTime(0, now); g.gain.linearRampToValueAtTime(0.06, now + 1); g.gain.linearRampToValueAtTime(0, now + 5); o.connect(f); f.connect(g); g.connect(AU.master); g.connect(AU.verb); o.start(now); o.stop(now + 5.2); }
}
