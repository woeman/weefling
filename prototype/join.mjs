import { readdirSync, readFileSync } from 'node:fs';
const dir = new URL('./src/game/', import.meta.url);
export const joinGame = () => readdirSync(dir).filter(f => f.endsWith('.js')).sort().map(f => readFileSync(new URL(f, dir), 'utf8')).join('\n');
