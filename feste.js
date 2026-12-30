'use strict';
/* ---------- Festtage: Deko, Karte auf der Startseite und kleine Gimmicks ---------- */
// Zum Ausprobieren: Adresse mit ?datum=2026-12-31T23:59:50 öffnen
const festOff = (Date.parse(new URLSearchParams(location.search).get('datum')) || Date.now()) - Date.now();
const festNow = () => new Date(Date.now() + festOff);
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const dayNo = (y, m, d) => Date.UTC(y, m - 1, d) / 864e5;
function easter(y) { // Ostersonntag (gregorianisch)
  const a = y % 19, b = y / 100 | 0, c = y % 100, h = (19 * a + b - (b >> 2) - ((b - ((b + 8) / 25 | 0) + 1) / 3 | 0) + 15) % 30,
    l = (32 + 2 * (b % 4) + 2 * (c >> 2) - h - c % 4) % 7, k = (a + 11 * h + 22 * l) / 451 | 0, n = h + l - 7 * k + 114;
  return dayNo(y, n / 31 | 0, n % 31 + 1);
}
const advent1 = y => { const x = dayNo(y, 12, 24); return x - (x + 4) % 7 - 21; }; // 4. Advent = letzter Sonntag bis 24.12.
// Kalendertag mit Abständen: e = Tage seit Ostersonntag, a = Tage seit dem 1. Advent, md = Monat*100+Tag
function festDay(d = festNow()) { const y = d.getFullYear(), m = d.getMonth() + 1, t = d.getDate(), n = dayNo(y, m, t); return {y, m, t, md: m * 100 + t, e: n - easter(y), a: n - advent1(y)}; }
const inDays = n => n === 1 ? 'Noch 1 Tag' : `Noch ${n} Tage`;

// Der erste passende Eintrag gilt. fall = was herunterfällt (rise = steigt auf), tips = Zufallskarten beim Antippen
const FESTE = [
  {id: 'bday', on: x => x.md === 502, ic: '🎂', bg: '#b8327a,#4a2f9e', act: 'bigFire', card: () => ['Kilian hat heute Geburtstag!', 'Tippen für noch mehr Feuerwerk'], fall: ['🎈', '🎈', '🎉'], rise: 1},
  {id: 'ny', on: x => x.md <= 106, ic: '🎆', bg: '#4a2f9e,#1f2a6b', act: 'fireworks', card: x => [`Frohes neues Jahr ${x.y}!`, 'Tippen für ein Feuerwerk']},
  {id: 'nye', on: x => x.md >= 1227, ic: '🥂', bg: '#4a2f9e,#1f2a6b', act: 'fireworks', card: x => [x.t < 31 ? `${inDays(32 - x.t)} bis ${x.y + 1}` : `<b id="nyCount">${nyLeft()}</b> bis ${x.y + 1}`, 'Tippen für ein Probe-Feuerwerk']},
  {id: 'xmas', on: x => x.a >= 0 && x.md <= 1226, ic: '🎅', cardIc: '🎁', bg: '#a3202c,#6b1220', cols: ['#d6293a', '#1f9d55', '#ffc83d', '#fff'],
    card: x => [x.md < 1224 ? `${inDays(dayNo(x.y, 12, 24) - dayNo(x.y, x.m, x.t))} bis Weihnachten` : 'Frohe Weihnachten!', 'Tippen und Geschenk auspacken'], ok: 'Frohes Spielen!', more: '🎁 Noch eins auspacken', tips: [
    ['👶', 'Jugend voran', 'Die jüngste Person am Tisch fängt heute an.'],
    ['🍪', 'Plätzchen-Regel', 'Wer die nächste Runde verliert, holt Plätzchen für alle.'],
    ['🎶', 'Weihnachtssänger', 'Wer die nächste Runde gewinnt, stimmt ein Weihnachtslied an.'],
    ['🤝', 'Fest der Liebe', 'Eine Runde lang wird nicht geschimpft – auch nicht über schlechte Karten.'],
    ['🦌', 'Rentier-Dienst', 'Wer gerade hinten liegt, darf sich ein Getränk bringen lassen.'],
    ['⭐', 'Glücksstern', 'Heute hast du Glück. Der Punkteblock weiß aber von nichts.'],
    ['🎅', 'Ho, ho, ho!', 'Vor dem nächsten Zug muss jeder einmal „Ho, ho, ho!“ rufen.'],
    ['🧦', 'Sockentest', 'Wer die weihnachtlichsten Socken trägt, sucht das nächste Spiel aus.']]},
  {id: 'easter', on: x => x.e >= -3 && x.e <= 1, ic: '🐰', cardIc: '🥚', bg: '#2f8f5b,#b8862b', act: 'eggInfo', cols: ['#ffd1dc', '#fff3a6', '#b9f0c2', '#bfe0ff', '#e2c6ff'],
    card: () => { const n = eggs().length; return [n >= EGG_VIEWS.length ? 'Alle Ostereier gefunden!' : 'Frohe Ostern!', n >= EGG_VIEWS.length ? 'Du bist der Osterhase 🐰' : `Eiersuche: ${n} von ${EGG_VIEWS.length} gefunden`]; }},
  {id: 'april', on: x => x.md === 401, ic: '🐟', cardIc: '🫥', bg: '#2b6ea3,#1f4a6b', act: 'april', card: () => ['Neu: Unsichtbares Kniffel', 'Jetzt als Erster ausprobieren']},
  {id: 'valentin', on: x => x.md === 214, ic: '💘', bg: '#c2255c,#7a1740', fall: ['❤️', '💕', '💖'], rise: 1, cols: ['#ff4d6d', '#ff8fa3', '#ffc2d1', '#fff'], card: () => ['Alles Liebe zum Valentinstag!', 'Tippen für eine Liebes-Regel'], ok: 'Wie süß!', more: '💌 Noch eine', tips: [
    ['💌', 'Kompliment-Pflicht', 'Vor jedem Zug gibt es ein Kompliment für die Person links.'],
    ['🍫', 'Schoko-Steuer', 'Wer gewinnt, gibt der letzten Person ein Stück Schokolade ab.'],
    ['😘', 'Kein böses Wort', 'Eine Runde lang wird nur geflüstert.']]},
  {id: 'fasching', on: x => x.e >= -52 && x.e <= -47, ic: '🤡', cardIc: '🎭', bg: '#b8327a,#c98a12', fall: ['🎊', '🎉', '🎭', '🍩'], card: () => ['Helau und Alaaf!', 'Tippen für eine Narren-Regel'], ok: 'Helau!', more: '🎭 Noch eine', tips: [
    ['🤪', 'Verkehrte Welt', 'In der nächsten Runde spielt ihr andersherum.'],
    ['🎩', 'Kostümzwang', 'Wer nicht verkleidet ist, muss den nächsten Zug mit verstellter Stimme ansagen.'],
    ['🍩', 'Krapfen-Regel', 'Wer gerade führt, spendiert die nächsten Krapfen.'],
    ['📣', 'Tusch!', 'Nach jedem richtig guten Zug rufen alle „Tätä, tätä, tätä!“']]},
  {id: 'hose', on: x => x.md === 121, ic: '👖', bg: '#4b5563,#2b3140', fall: ['👖', '🛋️'], card: () => ['Tag der Jogginghose!', 'Tippen für die Kleiderordnung'], ok: 'Bequem!', more: '👖 Noch eine', tips: [
    ['👖', 'Dresscode', 'Wer Jeans trägt, fängt heute als Letzter an.'], ['🛋️', 'Sofa-Bonus', 'Aufstehen ist heute verboten. Getränke holt, wer verliert.']]},
  {id: 'pi', on: x => x.md === 314, ic: '🥧', bg: '#1d6f8a,#1f3a6b', fall: ['π', '3', '1', '4', '1', '5', '9'], card: () => ['Heute ist Pi-Tag: 3,14159…', 'Tippen für eine runde Sache'], ok: 'Runde Sache!', more: '🥧 Noch eine', tips: [
    ['🥧', 'Kreisverkehr', 'Alle rutschen einen Platz nach links. Einmal rundherum gibt Kuchen.'], ['🔢', 'Zahlenkünstler', 'Wer die meisten Stellen von Pi aufsagen kann, fängt an. Los geht es mit 3,1415926535…']]},
  {id: 'wars', on: x => x.md === 504, ic: '🌌', bg: '#10131f,#2a3a7a', fall: ['⭐', '✨', '🚀', '🛸'], card: () => ['Möge der Vierte mit dir sein!', 'Tippen für einen weisen Rat'], ok: 'Weise ist das.', more: '🌌 Noch ein Rat', tips: [
    ['🧘', 'Der Meister spricht', 'Gewinnen du willst? Würfeln du musst!'], ['🤖', 'Statistik-Droide', 'Die Chance auf fünf Gleiche in einem Wurf liegt bei 1 zu 1296. Sag mir niemals die Chancen!']]},
  {id: 'spieltag', on: x => x.md === 528, ic: '🎲', bg: '#2f6fdb,#5b2fb0', fall: ['🎲', '🃏', '♟️', '🎯'], card: () => ['Heute ist Weltspieltag!', 'Tippen: Was spielen wir?'], ok: 'Auf geht’s!', more: '🎲 Etwas anderes', tips: () => Object.values(CATS).flatMap(c => c.games.map(g => [g.ic, g.t, 'Das spielt ihr jetzt. Keine Widerrede!']))},
  {id: 'katze', on: x => x.md === 808, ic: '🐱', bg: '#c2702a,#6b3a1a', fall: ['🐾', '🐾', '🐱'], card: () => ['Heute ist Weltkatzentag!', 'Tippen und Katze streicheln'], ok: 'Miau!', more: '🐾 Nochmal streicheln', tips: [
    ['😺', 'Schnurrrr …', 'Die Katze ist zufrieden und legt sich auf deinen Punktestand.'], ['😾', 'Fauch!', 'Falsche Stelle. Die Katze hat gerade einen Würfel vom Tisch geschoben.'], ['😼', 'Katzen-Regel', 'Wer verliert, muss einmal miauen.']]},
  {id: 'pirat', on: x => x.md === 919, ic: '🏴‍☠️', bg: '#3a2a1a,#7a1f1f', fall: ['🪙', '🦜', '⚓'], card: () => ['Arrr! Sprich wie ein Pirat!', 'Tippen und Schatz heben'], ok: 'Aye!', more: '🪙 Weitergraben', tips: [
    ['🦜', 'Papageien-Pflicht', 'Die Person rechts von dir wiederholt eine Runde lang alles, was du sagst.'], ['🪙', 'Schatz gefunden', 'Leider nur Schokotaler. Teilen musst du trotzdem.'], ['☠️', 'Über die Planke', 'Wer verliert, räumt das Spiel weg. Arrr!']]},
  {id: 'halloween', on: x => x.md >= 1025 && x.md <= 1031, ic: '🎃', bg: '#c4560f,#2a1440', fall: ['🦇', '👻', '🦇', '🕷️'], rise: 1, cols: ['#ff7a1a', '#8a3ffc', '#30c86a', '#1a1a1a'], card: x => [x.t < 31 ? `${inDays(31 - x.t)} bis Halloween` : 'Happy Halloween!', 'Süßes oder Saures? Tippen!'], ok: 'Buh!', more: '🎃 Nochmal klingeln', boo: 1, tips: [
    ['🍬', 'Süßes!', 'Du darfst dir von jedem am Tisch etwas zum Naschen wünschen.'],
    ['🍋', 'Saures!', 'Bis zu deinem nächsten Zug musst du ein Gruselgesicht machen.'],
    ['👻', 'Spuk am Tisch', 'Eine Runde lang wird nur mit Geisterstimme gesprochen.'],
    ['🧛', 'Graf Zahl', 'Wer gerade führt, zählt seine Punkte laut und mit Blitz und Donner vor.'],
    ['🕯️', 'Licht aus', 'Die nächste Runde wird bei Kerzenschein gespielt.']]},
];
let lastTip = -1, lastFest = null, flakes = [], flakeId = '', rockets = [], sparks = [], festOn = false;

const festCur = () => DB.deko === false ? null : FESTE.find(f => f.on(festDay())) || null;
const fest = () => festCur()?.id || '';
function festCard() {
  const f = festCur(), x = festDay(); if (!f) return '';
  const card = (bg, act, ic, [txt, small]) => `<button class="big fest" style="background:linear-gradient(135deg,${bg})" data-act="${act}"><span class="ic">${ic}</span><span>${txt}<small>${small}</small></span></button>`;
  // Sonderkarten in der Weihnachtszeit
  const extra = f.id !== 'xmas' ? '' : x.a % 7 === 0 && x.a < 28 ? card('#1f6b45,#123d2a', 'advent', '🕯️', [`Schönen ${x.a / 7 + 1}. Advent!`, 'Tippen und Kerzen anzünden'])
    : x.md === 1206 ? card('#8a1c1c,#5a3a12', 'niko', '🥾', ['Der Nikolaus war da!', 'Tippen und in den Stiefel schauen']) : '';
  return extra + card(f.bg, f.act || 'gift', f.cardIc || f.ic, f.card(x));
}
function festBox(ic, title, text, btns) {
  $('#modalBox').innerHTML = `<div style="text-align:center"><div style="font-size:64px">${ic}</div><h3>${title}</h3><p style="font-size:16px;margin-top:8px">${text}</p></div>${btns || '<button class="btn ok" data-act="closeModal">Alles klar</button>'}`;
  $('#modal').classList.add('on');
}
Object.assign(ACT, {
  gift() {
    const f = festCur(); if (!f?.tips) return;
    const l = typeof f.tips === 'function' ? f.tips() : f.tips;
    let i; do i = Math.random() * l.length | 0; while (i === lastTip && l.length > 1); lastTip = i;
    if (f.boo) boo();
    festBox(...l[i], `<button class="btn ok" data-act="closeModal">${f.ok}</button><button class="btn" data-act="gift">${f.more}</button>`);
  },
  fireworks() { fireworks(6); },
  bigFire() { bigFire(); },
  niko() { festBox('🥜', 'Im Stiefel war …', ['ein Säckchen Nüsse. Wer verliert, muss sie knacken.', 'eine Mandarine. Vitamine für die Verlierer!', 'ein Schoko-Nikolaus. Den Kopf bekommt, wer gewinnt.', 'eine Rute! Wer beim letzten Spiel geschummelt hat, weiß Bescheid.'][Math.random() * 4 | 0]); },
  advent() {
    const n = Math.min(4, (festDay().a / 7 | 0) + 1);
    festBox(`<div class="wreath">${[1, 2, 3, 4].map(i => `<i class="${i <= n ? 'lit' : ''}" style="animation-delay:${i * .5}s"></i>`).join('')}</div>`, `${n}. Advent`,
      ['Advent, Advent, das erste Lichtlein brennt! Zeit für eine gemütliche Runde.', 'Zwei Kerzen brennen. Wer verliert, backt die nächste Ladung Plätzchen.', 'Drei Kerzen brennen. Wer jetzt noch keine Geschenke hat, darf anfangen.', 'Alle vier Kerzen brennen. Gleich ist Weihnachten!'][n - 1]);
  },
  april() {
    document.body.classList.add('flip'); setTimeout(() => document.body.classList.remove('flip'), 3500);
    festBox('🐟', 'April, April!', 'Das unsichtbare Kniffel hat leider niemand gefunden. Dafür steht jetzt alles kopf.');
  },
  eggInfo() {
    const n = eggs().length;
    festBox('🐰', n >= EGG_VIEWS.length ? 'Alle gefunden!' : 'Ostereiersuche', n >= EGG_VIEWS.length ? 'Der Osterhase verneigt sich vor dir.' : `Auf der Startseite und in jeder Kategorie ist ein Ei versteckt. ${n ? `Du hast schon ${n} von ${EGG_VIEWS.length}.` : 'Findest du alle?'}`);
  },
  egg(d, el) {
    const l = eggs(); if (l.includes(view)) return;
    l.push(view); DB.eggs = {y: festDay().y, found: l}; save(); render();
    if (l.length < EGG_VIEWS.length) return festBox('🥚', 'Ei gefunden!', `${l.length} von ${EGG_VIEWS.length} – such weiter!`);
    festBox('🏆', 'Alle Ostereier gefunden!', 'Du darfst dir das nächste Spiel aussuchen.'); fanfare(); confetti();
  },
});

/* ---------- Ostereier: je eines auf der Startseite und in jeder Kategorie ---------- */
const EGG_VIEWS = ['home', ...Object.keys(CATS)];
const eggs = () => DB.eggs?.y === festDay().y ? DB.eggs.found : [];
EGG_VIEWS.forEach((v, n) => {
  AFTER[v] = () => {
    if (fest() !== 'easter' || eggs().includes(v)) return;
    const c = [...document.querySelectorAll('#app button:not(.fest)')], t = c[(festDay().y + n * 3) % c.length]; if (!t) return;
    const b = document.createElement('button');
    b.className = 'egg'; b.dataset.act = 'egg'; b.setAttribute('aria-label', 'Osterei'); b.style.setProperty('--h', n * 70 + 'deg');
    b.style.left = t.offsetLeft + t.offsetWidth - 46 + 'px'; b.style.top = t.offsetTop + t.offsetHeight - 30 + 'px';
    $('#app').append(b);
  };
});

/* ---------- Countdown und Feuerwerk ---------- */
function nyLeft() {
  const d = festNow(), s = Math.max(0, Math.ceil((new Date(d.getFullYear() + 1, 0, 1) - d) / 1000));
  return [s / 3600, s / 60 % 60, s % 60].map(v => String(Math.floor(v)).padStart(2, '0')).join(':');
}
// jede Sekunde: Countdown weiterzählen, um Mitternacht Feuerwerk (egal, welches Spiel gerade offen ist)
function festTick() {
  const f = fest(), key = f + festNow().getDate(), el = $('#nyCount');
  if (el) el.textContent = nyLeft();
  if (key === lastFest) return;
  const before = lastFest; lastFest = key;
  if (view === 'home') render();
  if (before === 'nye31' && f === 'ny') { fireworks(20); fanfare(); }
  if (before !== null && f === 'bday') { bigFire(); fanfare(); }
}
// beim Öffnen der App, auch wenn das iPhone sie nur aus dem Hintergrund zurückholt
function festOpen() { if (fest() === 'bday') bigFire(); else if (fest() === 'ny') fireworks(5); }
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && fest() === 'bday') bigFire(); });
function bigFire() { if (rockets.length < 10) { fireworks(80, 9, 1.7); confetti(); } }
function fireworks(n, gap = 28, size = 1) {
  if (calm.matches) return;
  for (let i = 0; i < n; i++) rockets.push({x: innerWidth * (.08 + Math.random() * .84), y: innerHeight, top: innerHeight * (.1 + Math.random() * .4), wait: i * gap + Math.random() * 15, h: Math.random() * 360 | 0, size});
  festRun();
}
function boo() {
  if (calm.matches) return;
  const e = document.createElement('div'); e.className = 'boo'; e.textContent = '👻'; document.body.append(e);
  e.onanimationend = () => e.remove();
}
function festRun() {
  if (festOn || calm.matches) return;
  const cv = $('#fest'), ctx = cv.getContext('2d'), falling = () => { const f = view === 'home' && festCur(); return f && (f.id === 'xmas' || f.fall) ? f : null; };
  if (!falling() && !rockets.length && !sparks.length) return;
  festOn = true;
  let W = 0, H = 0, prev = performance.now();
  requestAnimationFrame(function frame(now) {
    const k = Math.min(3, Math.max(0, (now - prev) / 16.7)), f = falling(); prev = now; // gleiches Tempo bei 60 und 120 Hz
    if (W !== innerWidth || H !== innerHeight) {
      const dpr = devicePixelRatio || 1; W = innerWidth; H = innerHeight;
      cv.width = W * dpr; cv.height = H * dpr; ctx.scale(dpr, dpr);
    }
    ctx.clearRect(0, 0, W, H);
    if (f) {
      if (flakeId !== f.id) { flakeId = f.id; flakes = Array.from({length: f.fall ? 16 : 45}, (_, i) => ({x: Math.random() * W, y: Math.random() * H, r: 1 + Math.random() * 2.2, v: .4 + Math.random() * .8, s: Math.random() * 6, c: f.fall?.[i % f.fall.length]})); }
      ctx.fillStyle = '#fff'; ctx.textAlign = 'center';
      for (const p of flakes) {
        p.y += p.v * k * (f.rise ? -1 : 1); p.s += .015 * k; p.x += Math.sin(p.s) * .4 * k;
        if (p.y > H + 30) { p.y = -20; p.x = Math.random() * W; } else if (p.y < -30) { p.y = H + 20; p.x = Math.random() * W; }
        ctx.globalAlpha = p.c ? .55 : .25 + p.r / 6;
        if (p.c) { ctx.font = `${12 + p.r * 4}px -apple-system,sans-serif`; ctx.fillText(p.c, p.x, p.y); } else { ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 7); ctx.fill(); }
      }
    }
    ctx.globalAlpha = 1;
    rockets = rockets.filter(r => {
      if ((r.wait -= k) > 0) return true;
      r.y -= H / 70 * k; ctx.fillStyle = '#ffe9b0'; ctx.fillRect(r.x - 1, r.y, 2, 10);
      if (r.y > r.top) return true;
      for (let i = 0; i < 46 * r.size; i++) { const a = Math.random() * 6.283, v = (1 + Math.random() * 3.4) * r.size; sparks.push({x: r.x, y: r.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, l: 1, h: r.h + Math.random() * 40, r: 2 * r.size}); }
      return false;
    });
    sparks = sparks.filter(p => {
      p.x += p.vx * k; p.y += p.vy * k; p.vy += .035 * k; p.vx *= .985 ** k; p.l -= .014 * k;
      if (p.l <= 0) return false;
      ctx.globalAlpha = p.l; ctx.fillStyle = `hsl(${p.h},95%,65%)`; ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 7); ctx.fill();
      return true;
    });
    ctx.globalAlpha = 1;
    if (falling() || rockets.length || sparks.length) requestAnimationFrame(frame);
    else { ctx.clearRect(0, 0, W, H); festOn = false; }
  });
}
