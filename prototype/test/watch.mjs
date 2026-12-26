// Plays every chapter of every watch me play programme (?watch=1) from start to finish, without a screen.
// Fails if one stops early, throws, leaves the diver stuck, keeps the camera inside rock, or touches the player's save.
// node prototype/test/watch.mjs [--write]   --write measures the chapters and saves their lengths in watch.json
import { writeFileSync } from 'node:fs';
import './load.mjs';
const W = globalThis.__weefling, S = W.show; let now = 0, bad = 0;
const before = JSON.stringify(globalThis.__store), keep = JSON.stringify(W.look), out = { game: 'weefling', styles: [] };
for (const [id, P] of Object.entries(W.PROGRAMMES)) {
  const chapters = [];
  for (let i = 0; i < P.chapters.length; i++) {
    W.startShow(id, i); let n = 0, rock = 0, lost = 0;
    while (S.main && !S.held && n < 9000) { now += 1000 / 30; W.frame(now); n++; if (S.fade < 0.5 && W.cine.shot) { if (W.inSolid(W.camera.position)) rock++; if (W.cine.clear < 0.5 && !W.cine.shot.o.free) lost++; } }
    const s = n / 30, ok = S.held && !S.failed && rock < s * 4 && lost < s * 6 && Number.isFinite(W.camera.position.x); if (!ok) bad++;
    console.log(ok ? 'ok  ' : 'FAIL', id, i, P.chapters[i].title, s.toFixed(0) + 's', 'in rock', (rock / 30).toFixed(1), 'blocked', (lost / 30).toFixed(1), S.failed ? S.failed.stack : '');
    S.failed = null; chapters.push({ title: P.chapters[i].title, seconds: Math.round(s) });
  }
  out.styles.push({ id, title: P.title, seconds: chapters.reduce((a, c) => a + c.seconds, 0), chapters });
}
// a pause freezes everything; leaving puts the player's own reef, clothes and saves back untouched
const untouched = JSON.stringify(globalThis.__store) === before; W.stopWatch(); for (let i = 0; i < 60; i++) { now += 1000 / 30; W.frame(now); }
const own = W.S(), same = untouched && !Object.keys(own.restored).length && !Object.keys(own.friends).length && JSON.stringify(W.look) === keep && !W.watch.on && !S.on; if (!same) { bad++; console.log('FAIL the save, the outfit or the mode changed', JSON.stringify(globalThis.__store).slice(0, 200), before, JSON.stringify(W.look), keep, W.watch.on, S.on); }
console.log(out.styles.map(s => s.id + ' ' + (s.seconds / 60).toFixed(1) + ' min').join(', '), bad ? bad + ' failed' : 'all good');
if (process.argv.includes('--write')) writeFileSync(new URL('../../watch.json', import.meta.url), JSON.stringify(out, null, 2) + '\n');
process.exit(bad ? 1 : 0);
