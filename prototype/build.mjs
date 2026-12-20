// Joins template.html and game.js into one playable file.
import { readFileSync, writeFileSync } from 'node:fs';
const dir = new URL('./src/', import.meta.url); // run from prototype/
const html = readFileSync(new URL('template.html', dir), 'utf8');
const js = readFileSync(new URL('game.js', dir), 'utf8').replace(/\nglobalThis\.__weefling[^\n]*\n?$/, '\n');
if (js.includes('</script')) throw new Error('script tag inside game.js');
writeFileSync(new URL('../weefling.html', dir), html.replace('/*GAME*/', () => js));
console.log('built weefling.html', (html.length + js.length) / 1024 | 0, 'KB');
