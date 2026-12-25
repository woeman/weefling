// Joins the game files, writes them beside the tests and runs them with the stub browser.
import { writeFileSync } from 'node:fs';
import './harness.mjs';
import { joinGame } from '../join.mjs';
const out = new URL('./joined.tmp.js', import.meta.url);
writeFileSync(out, joinGame());
await import(out.href);
