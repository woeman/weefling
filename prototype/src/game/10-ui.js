// ---------------------------------------------------------------- UI helpers
let toastT = 0;
function toast(msg, dur = 3.2) { const el = $('toast'); el.textContent = msg; el.classList.add('on'); toastT = dur; }
const say = { el: $('say'), who: null, t: 0 };
function speak(c, text) { $('sayn').textContent = LINES[c.id].name; $('sayt').textContent = text; say.who = c; say.t = Math.max(4, text.length * 0.07); say.el.classList.add('on'); voice(c.id, text); }
const ICON = {
  tend: '<path d="M12 20v-7"/><path d="M12 13c0-4 3-6 7-6 0 4-3 6-7 6zM12 15c0-3-2.5-5-6-5 0 3 2.5 5 6 5z"/>',
  hello: '<path d="M7 11V6.5a1.5 1.5 0 0 1 3 0V11M10 10V4.5a1.5 1.5 0 0 1 3 0V10M13 10V5.5a1.5 1.5 0 0 1 3 0v6M16 9.5a1.5 1.5 0 0 1 3 0V14a7 7 0 0 1-7 7h-.5A6.5 6.5 0 0 1 6 17l-2-3.5a1.5 1.5 0 0 1 2.6-1.5L7 13"/>',
  chat: '<path d="M4 6h16v10H9l-5 4z"/>',
  heart: '<path d="M12 20C2 13 4 5 9 5c2 0 3 2 3 3 0-1 1-3 3-3 5 0 7 8-3 15z"/>',
  pick: '<path d="M12 3v10M8 9l4 4 4-4M4 14c0 4 3 6 8 6s8-2 8-6"/>',
  read: '<path d="M4 6h16v12H4z"/><path d="M4 7l8 6 8-6"/>',
};
const SUN_SVG = '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>';
const MOON_SVG = '<path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z"/>';
function fmtHour(h) { const hh = Math.floor(h) % 24, mm = Math.floor((h % 1) * 60); const ap = hh < 12 ? 'am' : 'pm'; return ((hh % 12) || 12) + ':' + String(mm).padStart(2, '0') + ' ' + ap; }
function friendCount() { return ORDER.filter(id => S.friends[id]).length; }

function renderJournal() {
  $('jsub').textContent = friendCount() + ' of ' + ORDER.length + ' friends · ' + Object.keys(S.restored).length + ' of ' + PATCHES.length + ' patches blooming';
  $('cards').innerHTML = ORDER.map(id => {
    const L = LINES[id], f = S.friends[id], src = PORTRAITS[id];
    const img = src ? `<img src="${src}" alt="${f ? L.name + ', ' + L.kind : 'Someone not yet met'}">` : '<div class="ph"></div>';
    return `<button class="card${f ? '' : ' unk'}" data-id="${id}">${img}<span class="n">${f ? L.name : '???'}</span><span class="k">${f ? L.kind : L.hint}</span>${f ? heartsRow(id) : ''}</button>`;
  }).join('') + wickCard();
  const fl = favourList(); $('favs').innerHTML = fl ? '<h3>Little favours</h3><ul>' + fl + '</ul>' : '';
  $('sights').textContent = 'Glimmerfish in the school: ' + school.active + (S.whale ? ' · The old whale: heard ' + S.whale + (S.whale === 1 ? ' time' : ' times') : '') + placeNote();
}
function showDetail(id) {
  const L = LINES[id], d = $('detail');
  if (!S.friends[id]) { d.classList.remove('on'); return; }
  $('dimg').src = PORTRAITS[id] || ''; $('dimg').alt = L.name; $('dname').textContent = L.name; $('dkind').textContent = L.kind; $('dlikes').textContent = 'Likes: ' + L.likes; $('dnote').textContent = L.note; $('dbond').innerHTML = heartsRow(id) + '<span>' + LEVELS[levelOf(id)] + '</span>'; $('dextra').innerHTML = friendExtras(id); d.dataset.id = id; d.classList.add('on'); d.scrollIntoView && d.scrollIntoView({ block: 'nearest', behavior: REDUCED ? 'auto' : 'smooth' });
}

// ---------------------------------------------------------------- game state
const G = { mode: 'title', t: 0, camYaw: 0.6, camPitch: 0.26, camDist: 8.6, camTarget: new V3(), shake: 0 };
const D = { pos: new V3(HOME.x, 0, HOME.z), vel: new V3(), yaw: 0, vy: 0, ground: true, mode: 'walk', modeT: 0, walkPh: 0, speed: 0, still: 0, breath: 2, wave: 0, tendPatch: null, introT: 0, kick: 0, lastFoot: 0 };
const input = { k: {}, stick: new THREE.Vector2(), ai: new THREE.Vector2(), walkTo: null, pending: null };
let current = null; // the thing the action button acts on

function placeDiverAtHome() {
  D.pos.set(START.x, groundH(START.x, START.z), START.z); // out on the open sand, facing the big view
  D.vel.set(0, 0, 0); D.vy = 0;
  D.yaw = PI + 0.15; G.camYaw = 0; D.mode = 'walk';
}
function applyState() {
  backToReef();
  for (const [i, p] of PATCHES.entries()) { const on = !!S.restored[p.id]; p.u.uSpread.value = on ? p.r + 3 : 0; SEA.uRest.value[i] = on ? 70 : 0; p.orb.visible = !on; p.spreadAnim = null; }
  for (const id of ORDER) { const c = creatures[id]; c.present = !!(c.h.start || S.restored[c.h.patch] || S.came[id]); c.arrive = null; c.pos.set(c.h.x + (Math.random() - 0.5), 0, c.h.z + (Math.random() - 0.5)); c.pos.y = groundH(c.pos.x, c.pos.z) + (c.h.y || 0.05); c.target.copy(c.pos); c.vis = c.present ? 1 : 0; }
  school.active = 18 + Object.keys(S.restored).length * 15;
  bottle.g.visible = S.bottle !== todayKey();
  if (bottle.g.visible) { const a = (new Date().getDate() * 2.3) % TAU; bottle.g.position.set(HOME.x + Math.cos(a) * 6 - 3, 0, HOME.z - 5 + Math.sin(a) * 2); bottle.g.position.y = groundH(bottle.g.position.x, bottle.g.position.z) + 0.12; }
  $('jcount').textContent = friendCount();
  applyKit();
}
