'use strict';
/* ---------- Tic-Tac-Toe: zu zweit an einem Handy oder gegen den Computer ---------- */
// Jede Runde zählt einzeln in der Statistik. Sie bleibt auf diesem Handy (nicht in GAMES, also kein Abgleich).
const X_LINES = [[0, 1, 2], [3, 4, 5], [6, 7, 8], [0, 3, 6], [1, 4, 7], [2, 5, 8], [0, 4, 8], [2, 4, 6]];
const X_CPU = {leicht: 'Leicht', mittel: 'Mittel', schwer: 'Unschlagbar'};
const xLine = b => X_LINES.find(([i, j, k]) => b[i] !== null && b[i] === b[j] && b[i] === b[k]);
const xFree = b => b.flatMap((v, i) => v === null ? [i] : []);
const xName = (g, p) => p && g.cpu ? 'Computer' : g.names[p];
const xCur = () => G('tictactoe').current;
const xDone = g => !!xLine(g.b) || !xFree(g.b).length;

// Bewertung aus Sicht von p, der gerade am Zug ist: Sieg > Unentschieden > Niederlage, schnelle Siege zuerst
function xBest(b, p) {
  if (xLine(b)) return {v: -1 - xFree(b).length, moves: []};
  const free = xFree(b); if (!free.length) return {v: 0, moves: []};
  let v = -99, moves = [];
  for (const i of free) {
    b[i] = p; const s = -xBest(b, 1 - p).v; b[i] = null;
    if (s > v) { v = s; moves = [i]; } else if (s === v) moves.push(i);
  }
  return {v, moves};
}
function xCpuMove(b, level) {
  const free = xFree(b), any = a => a[Math.random() * a.length | 0];
  if (level === 'schwer') return any(xBest(b.slice(), 1).moves);
  if (level === 'mittel') for (const p of [1, 0]) { // erst selbst gewinnen, dann den Gegner blocken
    const m = free.find(i => { const c = b.slice(); c[i] = p; return xLine(c); });
    if (m !== undefined) return m;
  }
  return any(free);
}

Object.assign(BACK, {xmenu: 'home', xsetup: 'xmenu', xgame: 'xmenu', xstats: 'xmenu'});
Object.assign(TITLE, {xmenu: 'Tic-Tac-Toe', xsetup: 'Neues Spiel', xgame: 'Tic-Tac-Toe', xstats: 'Statistik'});
Object.assign(VIEWS, {
  xmenu() {
    const g = xCur();
    return `<button class="big" data-act="xNew"><span class="ic">✨</span><span>Neues Spiel</span></button>
      <button class="big" data-act="go" data-v="xgame" ${g ? '' : 'disabled'}><span class="ic">▶️</span><span>Spiel fortsetzen<small>${g ? `${esc(xName(g, 0))} ${g.score[0]} : ${g.score[1]} ${esc(xName(g, 1))}` : 'kein laufendes Spiel'}</small></span></button>
      <button class="big" data-act="go" data-v="xstats"><span class="ic">📊</span><span>Statistik</span></button>`;
  },
  xsetup() {
    const known = allNames(), used = setup.names.map(n => n.trim().toLowerCase());
    const seg = (k, o) => `<div class="seg">${o.map(([v, l]) => `<button class="${setup[k] === v ? 'on' : ''}" data-act="xSet" data-k="${k}" data-v="${v}">${l}</button>`).join('')}</div>`;
    return `<label class="l" style="margin-top:0">Gegner</label>${seg('mode', [['duo', '👥 Zu zweit'], ['cpu', '🤖 Computer']])}
      ${setup.mode === 'cpu' ? `<label class="l">Wie stark?</label>${seg('level', Object.entries(X_CPU))}` : ''}
      <label class="l">${setup.n > 1 ? 'Namen' : 'Dein Name'}</label>
      ${setup.names.map((n, i) => `<input class="inp" data-i="${i}" value="${esc(n)}" placeholder="${setup.n > 1 ? `Spieler ${i + 1} (${i ? '⭕' : '❌'})` : 'Name'}" maxlength="14" autocapitalize="words" autocomplete="off">`).join('')}
      ${Object.keys(known).length ? `<div class="chips">${Object.entries(known).map(([k, n]) => `<button class="chip ${used.includes(k) ? 'used' : ''}" data-act="chip" data-name="${esc(n)}">${esc(n)}</button>`).join('')}</div>` : ''}
      <div style="height:20px"></div><button class="btn ok" data-act="xStart">Spiel starten</button>`;
  },
  xgame() {
    const g = xCur(); if (!g) return '<p class="muted">Kein laufendes Spiel.</p>';
    const win = xLine(g.b), done = xDone(g), wait = g.cpu && g.turn === 1 && !done;
    const msg = win ? (g.cpu && g.b[win[0]] ? '🤖 Der Computer gewinnt' : `🏆 ${esc(xName(g, g.b[win[0]]))} gewinnt!`) : done ? '🤝 Unentschieden' : wait ? '🤖 Computer überlegt …' : `${g.turn ? '⭕' : '❌'} ${esc(xName(g, g.turn))} ist dran`;
    return `<div class="xscore">${[0, 1].map(p => `<div class="card ${!done && g.turn === p ? 'on' : ''}"><span>${p ? '⭕' : '❌'} ${esc(xName(g, p))}</span><b>${g.score[p]}</b></div>`).join('')}</div>
      <p class="xmsg" aria-live="polite">${msg}</p>
      <div class="xboard">${g.b.map((v, i) => `<button class="${v === null ? '' : v ? 'o' : 'x'} ${win?.includes(i) ? 'win' : ''} ${g.last === i ? 'last' : ''}" data-act="xCell" data-v="${i}" ${v !== null || done || wait ? 'disabled' : ''} aria-label="Feld ${i + 1}${v === null ? '' : v ? ': Kreis' : ': Kreuz'}">${v === null ? '' : v ? '<svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="27"/></svg>' : '<svg viewBox="0 0 100 100"><path d="M25 25 75 75M75 25 25 75"/></svg>'}</button>`).join('')}</div>
      <p class="muted">Runde ${g.score[0] + g.score[1] + g.score[2] + (done ? 0 : 1)}${g.score[2] ? ` · ${g.score[2]} unentschieden` : ''}</p>
      ${done ? '<button class="btn ok" data-act="xNext">Nächste Runde</button>' : ''}<button class="btn" data-act="xEnd">🏁 Spiel beenden</button>`;
  },
  xstats() {
    const h = G('tictactoe').history, m = {};
    if (!h.length) return '<p class="muted" style="margin-top:40px">Noch keine gespielten Runden.</p>';
    for (const r of h) r.players.forEach((p, i) => {
      const s = m[p.name.toLowerCase()] ||= {n: 0, w: 0, d: 0};
      s.name = p.name; s.n++; if (r.win === i) s.w++; if (r.win < 0) s.d++;
    });
    const pc = s => Math.round(100 * s.w / s.n), nm = (r, i) => i && r.cpu ? `Computer (${X_CPU[r.cpu]})` : r.players[i].name;
    return `${Object.values(m).sort((a, b) => pc(b) - pc(a) || b.w - a.w).map((s, i) => `<div class="card"><div class="name">${i ? '' : '🏆 '}${esc(s.name)}</div>
      <div class="stat"><div>${s.w}<span>Siege</span></div><div>${s.d}<span>Remis</span></div><div>${s.n - s.w - s.d}<span>Verloren</span></div><div>${pc(s)}%<span>Siegquote</span></div><div>${s.n}<span>Runden</span></div></div></div>`).join('')}
      <label class="l">Letzte Runden</label><div class="card">${h.slice(-10).reverse().map(r => `<div class="hist"><span>${new Date(r.date).toLocaleDateString('de-DE')}</span><span style="text-align:right">${[0, 1].map(i => `${r.win === i ? '🏆' : ''}${esc(nm(r, i))}`).join(r.win < 0 ? ' 🤝 ' : ' – ')}</span></div>`).join('')}</div>
      <p class="muted">Diese Statistik gibt es nur auf diesem Handy.</p>
      <button class="btn bad" data-act="resetStats" data-game="tictactoe">Statistik zurücksetzen</button>`;
  },
});

Object.assign(ACT, {
  xNew() { setup = {game: 'tictactoe', mode: 'duo', level: 'mittel', n: 2, names: ['', '']}; go('xsetup'); },
  xSet(d) { setup[d.k] = d.v; if (d.k === 'mode') { setup.n = d.v === 'cpu' ? 1 : 2; setup.names = Array.from({length: setup.n}, (_, i) => setup.names[i] || ''); } render(); },
  xStart() {
    const known = allNames(), names = setup.names.map(n => n.trim()).map(n => known[n.toLowerCase()] || n);
    if (names.some(n => !n)) return alert(names.length > 1 ? 'Bitte beide Namen eintragen.' : 'Bitte deinen Namen eintragen.');
    if (names.length > 1 && names[0].toLowerCase() === names[1].toLowerCase()) return alert('Jeder Name darf nur einmal vorkommen.');
    if (xCur() && !confirm('Es läuft noch ein Spiel. Trotzdem neu starten? Gespielte Runden bleiben in der Statistik.')) return;
    G('tictactoe').current = {id: Date.now(), names, cpu: setup.mode === 'cpu' ? setup.level : null, b: Array(9).fill(null), start: 0, turn: 0, last: null, score: [0, 0, 0]};
    save(); go('xgame');
  },
  xCell(d) { const g = xCur(); if (g && !(g.cpu && g.turn === 1)) xPlay(+d.v); },
  xNext() { const g = xCur(); if (!xDone(g)) return; g.start = 1 - g.start; Object.assign(g, {b: Array(9).fill(null), turn: g.start, last: null}); save(); render(); },
  xEnd() {
    const g = xCur(); if (!xDone(g) && xFree(g.b).length < 9 && !confirm('Spiel beenden? Die angefangene Runde zählt nicht.')) return;
    G('tictactoe').current = null; save(); go('xmenu');
  },
});

function xPlay(i) {
  const g = xCur(); if (!g || xDone(g) || g.b[i] !== null) return;
  g.b[i] = g.turn; g.last = i; g.turn = 1 - g.turn;
  if (xDone(g)) {
    const win = xLine(g.b) ? g.b[i] : -1;
    g.score[win < 0 ? 2 : win]++;
    G('tictactoe').history.push({id: Date.now(), date: Date.now(), cpu: g.cpu, win, players: g.names.map(name => ({name}))});
    if (win === 0 || win === 1 && !g.cpu) { fanfare(); confetti(); }
  }
  save(); render();
}
// Computer zieht mit kurzer Denkpause, auch nach dem Fortsetzen eines Spiels
let xTimer = 0;
AFTER.xgame = () => {
  clearTimeout(xTimer);
  const g = xCur(); if (!g?.cpu || g.turn !== 1 || xDone(g)) return;
  xTimer = setTimeout(() => { if (view === 'xgame' && xCur() === g && g.turn === 1) xPlay(xCpuMove(g.b, g.cpu)); }, 550);
};
