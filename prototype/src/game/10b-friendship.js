// ---------------------------------------------------------------- friendships that grow
// S.bond[id]: p points, day last chatted, lv level already celebrated, n next favour, h closer lines heard
// S.fav[id]:  a favour under way: i which one, got true once it is ready to hand back
// S.wish:     who is hoping for a favour today (two a day, or three once you know more than eight friends)
// Nothing here ever goes down. Time away costs nothing, and a favour waits as long as it needs to.
const favDef = id => BONDS[id].favours[S.fav[id].i];
function bond(id) { return S.bond[id] || (S.bond[id] = { p: 0, day: '', lv: 0, n: 0, h: 0 }); }
const steps = () => watch.on ? [1, 3, 99] : [3, 7, 12]; // the demo shows a keepsake without the wait
function levelOf(id) { const p = S.bond[id] ? S.bond[id].p : 0; return steps().filter(n => p >= n).length; }
const rewardDue = id => !!S.friends[id] && levelOf(id) > bond(id).lv;
const deliverFor = id => ORDER.find(o => S.fav[o] && !S.fav[o].got && favDef(o).t === 'tell' && favDef(o).to === id);
const wishing = id => S.wish.ids.includes(id) && !S.fav[id] && !S.wish.done.includes(id) && S.friends[id] && nextFavour(id) >= 0;

function nextFavour(id) {
  for (let k = 0; k < 3; k++) { const i = (bond(id).n + k) % 3, f = BONDS[id].favours[i]; if (f.t !== 'tell' || S.friends[f.to]) return i; }
  return -1;
}
function pickWishes() {
  const w = S.wish, today = todayKey();
  if (w.day !== today) { w.day = today; w.done = []; w.ids = ORDER.filter(id => S.fav[id] && id !== 'lumen'); }
  const most = friendCount() > 8 ? 3 : 2; if (w.ids.length >= most) return;
  const free = ORDER.filter(id => S.friends[id] && !w.ids.includes(id) && !S.fav[id] && (id !== 'lumen' || nightNow > 0.55) && nextFavour(id) >= 0).sort((a, b) => bond(a).n - bond(b).n);
  if (free.length) { w.ids.push(...free.slice(0, most - w.ids.length)); save(); }
}
function warm(id, n) {
  const was = levelOf(id); bond(id).p += n; const now = levelOf(id);
  if (now > was) { const c = creatures[id]; c.happy = 2.4; burstHearts(c, 16); setTimeoutGame(1.2, () => { sfx('bond'); toast('You and ' + LINES[id].name + ' are ' + LEVELS[now].toLowerCase() + 's now.'); }); }
}
function burstHearts(c, n) { for (let i = 0; i < n; i++) hearts.emit(c.pos.x + (Math.random() - 0.5) * 0.5, c.pos.y + c.model.headY * 0.7, c.pos.z + (Math.random() - 0.5) * 0.5, (Math.random() - 0.5) * 0.8, 0.8 + Math.random() * 0.6, (Math.random() - 0.5) * 0.8, WHITE, 0.32, 1.8, 2); }

// what a chat with a friend would do right now, which also names the action button
function chatKind(id) {
  if (rewardDue(id)) return bond(id).lv === 1 ? 'gift' : 'story';
  if (S.fav[id] && S.fav[id].got) return 'thanks';
  if (deliverFor(id)) return 'deliver';
  if (wishing(id)) return 'wish';
  return 'chat';
}
const CHAT_LABEL = { gift: 'Gift', story: 'Listen', thanks: 'Hand over', deliver: 'Pass it on', wish: 'Ask', chat: 'Chat' };
function friendChat(c) { // returns the line to say
  const id = c.id, B = BONDS[id], b = bond(id), kind = chatKind(id), today = todayKey();
  if (b.day !== today) { b.day = today; warm(id, 1); }
  if (kind === 'gift' || kind === 'story') {
    b.lv++; const lv = b.lv;
    if (kind === 'gift') { sfx('chime'); if (watch.on) { toast(LINES[id].name + ' gave you a keepsake: ' + lower(B.gift.name) + '.'); } else setTimeoutGame(1.1, () => showGift(id)); return 'This is for you.'; }
    if (watch.on) return id === 'lumen' ? '...I like it when you visit.' : 'I like it when you visit.';
    setTimeoutGame(1.1, () => showStory(id, lv === 1 ? 0 : 1)); return id === 'lumen' ? '...sit with me a moment?' : 'Sit with me a moment?';
  }
  if (kind === 'thanks') {
    const f = favDef(id); b.n = S.fav[id].i + 1; delete S.fav[id]; if (!S.wish.done.includes(id)) S.wish.done.push(id);
    burstHearts(c, 10); sfx('friend'); warm(id, 2); return f.thanks;
  }
  if (kind === 'deliver') { const from = deliverFor(id), f = favDef(from); S.fav[from].got = true; setTimeoutGame(4.5, () => toast('Take the news back to ' + LINES[from].name + '.')); return f.reply; }
  if (kind === 'wish') { S.fav[id] = { i: nextFavour(id), got: false }; c.told = true; return favDef(id).ask; }
  if (S.fav[id] && !c.told) { c.told = true; return favDef(id).ask; }
  c.told = false;
  const near = B.chat.slice(0, levelOf(id)).flat();
  if (b.h < near.length) return near[b.h++];
  const L = LINES[id], pool = (nightNow > 0.55 && L.night.length ? L.night.concat(L.day.slice(0, 2)) : L.day).concat(near);
  const i = (S.chat[id] || 0) % pool.length; S.chat[id] = (S.chat[id] || 0) + 1; return pool[i];
}

// ---- things on the sand, and quiet spots
const treasures = {}; // built the first time each is needed
function finds() { return ORDER.filter(id => S.fav[id] && !S.fav[id].got && favDef(id).t === 'find'); }
function spotFor(id) { const [x, z] = favDef(id).at; return tmpS.set(x, groundH(x, z), z); }
const tmpS = new V3();
function pickUp(id) {
  const f = favDef(id), p = spotFor(id); S.fav[id].got = true; save(); sfx('find'); D.wave = 0.9; D.yaw = Math.atan2(p.x - D.pos.x, p.z - D.pos.z);
  for (let i = 0; i < 18; i++) glow.emit(p.x, p.y + 0.3, p.z, (Math.random() - 0.5) * 1.6, 0.6 + Math.random(), (Math.random() - 0.5) * 1.6, C('#ffe6a0').multiplyScalar(1.7), 0.14, 1.2);
  toast(f.got, 4);
}
function buildMarks() {
  const draw = (inner) => canvasTex(128, (g, s) => {
    g.clearRect(0, 0, s, s); g.fillStyle = '#fff6e2'; g.beginPath(); g.arc(64, 54, 42, 0, TAU); g.fill(); g.beginPath(); g.moveTo(50, 90); g.lineTo(64, 114); g.lineTo(78, 90); g.fill(); inner(g);
  });
  const tex = {
    wish: draw(g => { g.fillStyle = '#e79a3c'; for (const x of [44, 64, 84]) { g.beginPath(); g.arc(x, 54, 7, 0, TAU); g.fill(); } }),
    heart: draw(g => { g.fillStyle = '#ff6f98'; g.beginPath(); g.moveTo(64, 80); g.bezierCurveTo(28, 56, 36, 30, 52, 32); g.bezierCurveTo(60, 33, 63, 38, 64, 43); g.bezierCurveTo(65, 38, 68, 33, 76, 32); g.bezierCurveTo(92, 30, 100, 56, 64, 80); g.fill(); }),
  };
  const out = {};
  for (const id of ORDER) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex.wish, color: '#dcdcdc', transparent: true, depthWrite: false, fog: false })); s.visible = false; scene.add(s); out[id] = s; }
  return { tex, s: out };
}
const shelf = buildShelf(), marks = buildMarks();
let wishT = 0;
function friendshipTick(dt, t) {
  if (G.mode !== 'play') return;
  wishT -= dt; if (wishT <= 0) { wishT = 1; pickWishes(); }
  for (const id of ORDER) {
    const c = creatures[id], m = marks.s[id], kind = S.friends[id] ? chatKind(id) : 'chat';
    m.visible = kind !== 'chat' && c.present && !c.arrive && c.vis > 0.5 && !(say.t > 0 && say.who === c);
    if (m.visible) { m.material.map = kind === 'wish' ? marks.tex.wish : marks.tex.heart; m.position.set(c.pos.x, c.pos.y + c.model.headY + 0.5 + Math.sin(t * 2.2 + c.h.x) * 0.06, c.pos.z); m.scale.setScalar(0.62); }
    shelf.items[id].visible = !!S.bond[id] && S.bond[id].lv >= 2;
    const f = S.fav[id] && !S.fav[id].got ? favDef(id) : null;
    const tr = treasures[id]; if (tr && (!f || f.t !== 'find')) tr.visible = false;
    if (!f || f.t === 'tell') continue;
    const p = spotFor(id);
    if (f.t === 'find') {
      let o = tr; if (!o) { o = treasures[id] = buildTreasure(f.kind); o.scale.setScalar(1.5); scene.add(o); learnSea(o); }
      o.visible = true; o.position.set(p.x, p.y + 0.1 + Math.sin(t * 1.7) * 0.05, p.z); o.rotation.y = t * 0.6;
      if (Math.random() < dt * 5) glow.emit(p.x + (Math.random() - 0.5) * 0.5, p.y + 0.2, p.z + (Math.random() - 0.5) * 0.5, 0, 0.7, 0, C('#ffe6a0').multiplyScalar(1.5), 0.11, 2.6);
      if (Math.random() < dt * 0.9) bubbles.emit(p.x, p.y + 0.3, p.z, 0, 0.6, 0, WHITE, 0.16, 4, 1);
    } else {
      if (Math.random() < dt * 14) { const a = Math.random() * TAU; glow.emit(p.x + Math.cos(a) * 1.7, groundH(p.x + Math.cos(a) * 1.7, p.z + Math.sin(a) * 1.7) + 0.08, p.z + Math.sin(a) * 1.7, 0, 0.35, 0, C('#bff4ff').multiplyScalar(1.5), 0.11, 1.8); }
      if (D.mode === 'walk' && D.still > 2.2 && Math.hypot(D.pos.x - p.x, D.pos.z - p.z) < 2.2) { S.fav[id].got = true; save(); sfx('find'); toast(f.got, 4); }
    }
  }
}

// ---- keepsake and story pages
const lower = s => s.charAt(0).toLowerCase() + s.slice(1);
function page(title, text, img, foot) {
  $('storytxt').innerHTML = (img ? `<img src="${img}" alt="">` : '') + `<h3>${title}</h3>` + text.split('\n\n').map(p => `<p>${p}</p>`).join('') + (foot ? `<p class="foot">${foot}</p>` : '');
  close('journal'); open('story');
}
function showGift(id) { const g = BONDS[id].gift; page(g.name, g.text, PORTRAITS['gift-' + id], 'From ' + LINES[id].name + '. It’s on the shelf by your front path.'); }
function showStory(id, i) { const s = BONDS[id].stories[i]; page(s.title, s.text, PORTRAITS[id], LINES[id].name); }
const HEART_SVG = on => `<svg viewBox="0 0 24 24" class="hrt${on ? ' on' : ''}"><path d="M12 20C2 13 4 5 9 5c2 0 3 2 3 3 0-1 1-3 3-3 5 0 7 8-3 15z"/></svg>`;
const heartsRow = id => { const n = levelOf(id); return `<span class="hearts" role="img" aria-label="${LEVELS[n]}">${[0, 1, 2].map(i => HEART_SVG(i < n)).join('')}</span>`; };
function favourList() {
  return ORDER.filter(id => S.fav[id] || (S.friends[id] && wishing(id))).map(id => {
    const n = LINES[id].name;
    if (!S.fav[id]) return `<li><b>${n}</b> looks like they’d love to ask you something.</li>`;
    return S.fav[id].got ? `<li><b>${n}</b> is waiting to hear how it went.</li>` : `<li><b>For ${n}:</b> ${favDef(id).hint}.</li>`;
  }).join('');
}
function friendExtras(id) {
  const lv = bond(id).lv, B = BONDS[id];
  return (lv >= 2 ? `<button class="chip" data-gift="${id}">${PORTRAITS['gift-' + id] ? `<img src="${PORTRAITS['gift-' + id]}" alt="">` : ''}${B.gift.name}</button>` : '') +
    (lv >= 1 ? `<button class="chip" data-story="0">${B.stories[0].title}</button>` : '') + (lv >= 3 ? `<button class="chip" data-story="1">${B.stories[1].title}</button>` : '');
}
