// Joins src/template.html and every file in src/game/ into one playable file,
// then copies it to the root index.html that GitHub Pages serves.
// The files share one scope and are joined in name order, so a file can use
// anything from an earlier one. Run it from anywhere: node prototype/build.mjs
import { readFileSync, writeFileSync } from 'node:fs';
import { joinGame } from './join.mjs';
const src = new URL('./src/', import.meta.url);
const html = readFileSync(new URL('template.html', src), 'utf8');
let js = joinGame().replace(/\nglobalThis\.__weefling[^\n]*\n?$/, '\n');
let list = 'null'; try { list = JSON.stringify(JSON.parse(readFileSync(new URL('../watch.json', import.meta.url), 'utf8'))); } catch { /* not measured yet */ }
js = js.replace('const WATCH_LIST = null;', () => 'const WATCH_LIST = ' + list + ';');
if (js.includes('</script')) throw new Error('script tag inside the game code');
const kit = readFileSync(new URL('watch-kit.js', src), 'utf8');
const out = html.replace('/*WATCHKIT*/', () => kit).replace('/*GAME*/', () => js);
writeFileSync(new URL('./weefling.html', import.meta.url), out);
writeFileSync(new URL('../index.html', import.meta.url), out);
console.log('built weefling.html and index.html', (out.length / 1024) | 0, 'KB');
