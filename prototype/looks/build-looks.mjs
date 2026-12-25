// Joins the real game with the three art prototypes into prototype/looks/weefling-looks.html.
// It never touches the live game. Run: node prototype/looks/build-looks.mjs
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
const here = new URL('./', import.meta.url), game = new URL('../src/game/', here), read = (f, d) => readFileSync(new URL(f, d), 'utf8');
const files = readdirSync(game).filter(f => f.endsWith('.js')).sort(), looks = ['1-shared.js', '2-scenery.js', '3-looks.js'].map(f => read(f, here)).join('\n');
const js = files.map(f => (f.startsWith('17-') ? looks + '\n' : '') + read(f, game)).join('\n').replace(/\nglobalThis\.__weefling[^\n]*\n?$/, '\n').replace("'Dive back in'", "'Dive in'").replace("'weefling-v1'", "'weefling-looks'");
const css = `#looks{position:fixed;z-index:5;left:50%;top:calc(66px + env(safe-area-inset-top));transform:translateX(-50%);display:flex;flex-wrap:wrap;justify-content:center;gap:4px;padding:4px;width:max-content;max-width:calc(100vw - 16px);border-radius:26px;background:rgba(6,30,48,.5);border:1px solid rgba(255,255,255,.18);-webkit-backdrop-filter:blur(10px);backdrop-filter:blur(10px)}
#looks button{min-height:44px;padding:0 14px;border-radius:22px;font-size:15px}#looks [aria-pressed=true]{background:#ffe2a6;color:#3b2406;font-weight:600}#looks #wake{color:#ffe2a6}#looks.busy{opacity:.5}
#toast{top:calc(132px + env(safe-area-inset-top))}@media(max-width:480px){#looks{flex-wrap:nowrap;gap:0}#looks button{padding:0 9px;font-size:14px}#looks #wake span{display:none}}
@media(min-width:900px){#looks{top:calc(12px + env(safe-area-inset-top))}#toast{top:80px}}
`;
const out = read('../src/template.html', here).replace('/*GAME*/', () => js).replace('</style>', () => css + '</style>')
  .replace(/<title>[^<]*<\/title>/, '<title>Weefling art prototypes</title>').replace(/<meta name="claude:search"[^>]*>/, '<meta name="claude:search" content="Three playable art directions for Weefling, a cosy underwater life game with a small diver in a brass helmet. Switch between today\'s look, a sunlit rock cathedral, a glowing night reef and a painted storybook town while you walk around, or let the game play itself.">')
  .replace(/<link rel="(manifest|icon|apple-touch-icon)"[^>]*>\n?/g, '').replace('A pale little reef is waiting for you.', 'Three new looks to try. Pick one above, then dive in.');
if (js.includes('</script')) throw new Error('script tag inside the code');
writeFileSync(new URL('weefling-looks.html', here), out); console.log('built weefling-looks.html', (out.length / 1024) | 0, 'KB');
