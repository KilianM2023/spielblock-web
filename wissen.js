'use strict';
/* ---------- Wissensspiele: Weltkarte, Hauptstädte, Flaggen ---------- */
// Länderdaten und Grenzen liegen in laender.js. Die Statistik bleibt auf diesem Handy (nicht in GAMES, also kein Abgleich).
const GEO = Object.fromEntries(CATS.cquiz.games.map(g => [g.k, g]));
const LD = LAND.map(([iso, name, alt, cap, capAlt, k, mid, rings], i) => ({iso, name, alt, cap, capAlt, k, mid, rings, f: +LAND_F[i]}));
// Region: -1 (oder nichts, bei älteren Spielen) = ganze Welt, sonst Kontinent. Die Antarktis hat keine Länder.
const KONT = ['Europa', 'Asien', 'Afrika', 'Nordamerika', 'Südamerika', 'Ozeanien'];
const inReg = r => r >= 0 ? LD.filter(l => l.k === r) : LD;
const regName = r => r >= 0 ? KONT[r] : 'Ganze Welt';
const ISO = Object.fromEntries(LD.map(l => [l.iso, l]));
// Flaggenbilder (gemeinfrei, github.com/hampusborgos/country-flags); aufwendige Wappen als verkleinertes WebP statt SVG
const WEBP = 'AD AF BN BO BT BZ CR DO EC EG ES FJ GT HR HT LI LK MD ME MX NI OM PE PY RS SA SM SV TM VA'.split(' ');
const flagSrc = iso => `flaggen/${iso.toLowerCase()}.${WEBP.includes(iso) ? 'webp' : 'svg'}`;
const flagImg = (iso, cls, alt = '') => `<img class="${cls}" src="${flagSrc(iso)}" alt="${alt}">`;
const flag = l => flagImg(l.iso, 'fl');
const pick = a => a[Math.random() * a.length | 0];
const mix = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };

/* ---------- Eingaben vergleichen ---------- */
// Groß/klein, Akzente, Artikel, „und/and/&“ und ae/oe/ue spielen keine Rolle (bei Abkürzungen wie VAE bleibt ae stehen)
const norm = s => {
  const t = String(s).trim().toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/ß/g, 'ss').replace(/^(the|die|der)\s+/, '');
  return (t.length > 4 ? t.replace(/ae/g, 'a').replace(/oe/g, 'o').replace(/ue/g, 'u') : t).replace(/\b(sankt|saint|st)\b\.?/g, 'st').replace(/\b(und|and)\b|&/g, '').replace(/[^a-z0-9]/g, '');
};
function lev(a, b) {
  let p = Array.from({length: b.length + 1}, (_, i) => i);
  for (let i = 1; i <= a.length; i++) { const c = [i]; for (let j = 1; j <= b.length; j++) c[j] = Math.min(p[j] + 1, c[j - 1] + 1, p[j - 1] + (a[i - 1] !== b[j - 1])); p = c; }
  return p[b.length];
}
const names = l => [l.name, ...l.alt], caps = l => [l.cap, ...l.capAlt];
const exact = (v, acc) => { const n = norm(v); return !!n && acc.some(a => norm(a) === n); };
// kleine Tippfehler zählen als richtig – außer die Eingabe ist selbst ein anderes Land (Irland/Island, Iran/Irak …)
function good(v, acc, all) {
  if (exact(v, acc)) return true;
  if (exact(v, all)) return false;
  const n = norm(v);
  return acc.some(a => { const x = norm(a); return x.length >= 5 && lev(n, x) <= (x.length >= 9 ? 2 : 1); });
}
const isPhilipp = s => /^ph?ill?ipp?$/.test(norm(s));

/* ---------- Fragen ---------- */
const others = (l, pool, n = 3) => mix(pool.filter(x => x !== l)).slice(0, n);
function mc(q, l, wrong, txt, info, more) {
  const o = mix([l, ...wrong]);
  return {q, opts: o.map(txt), a: o.indexOf(l), info, ...more};
}
// len 0 = alle Länder der Region
function makeQs(key, reg, len, typ) {
  const pool = inReg(reg), same = l => LD.filter(x => x.k === l.k), type = typ === 'tippen';
  return mix(pool).slice(0, len || pool.length).map((l, i) => {
    if (key === 'geocap') {
      const info = `${flag(l)} ${l.name} – Hauptstadt: ${l.cap}${CAPNOTE[l.iso] ? ' (' + CAPNOTE[l.iso] + ')' : ''}`, q = `Welche Hauptstadt hat dieses Land: ${l.name}?`;
      if (type) return {q, img: l.iso, iso: l.iso, info};
      return i % 3 < 2 ? mc(q, l, others(l, same(l)), x => x.cap, info, {img: l.iso}) : mc(`Zu welchem Land gehört diese Hauptstadt: ${l.cap}?`, l, others(l, same(l)), x => x.name, info);
    }
    const info = `${l.name}${TWIN[l.iso] ? ` (fast gleich: ${ISO[TWIN[l.iso]].name})` : ''}`;
    // Auswählen: Name steht oben, vier Flaggen zur Wahl (opts sind Länderkürzel)
    return type ? {q: 'Zu welchem Land gehört diese Flagge?', img: l.iso, iso: l.iso, info} : mc(l.name, l, others(l, same(l)), x => x.iso, info, {flags: 1});
  });
}
// praktisch gleiche Flaggen: beim Eintippen zählen beide
const TWIN = {RO: 'TD', TD: 'RO', ID: 'MC', MC: 'ID'};
const CAPNOTE = {BO: 'Regierungssitz ist La Paz', ZA: 'Parlament in Kapstadt, Oberstes Gericht in Bloemfontein', NL: 'Regierungssitz ist Den Haag', LK: 'größte Stadt ist Colombo', BJ: 'Regierungssitz ist Cotonou', SZ: 'Königs- und Parlamentssitz ist Lobamba', IL: 'international umstritten'};

/* ---------- Ansichten ---------- */
let gk = 'geomap', gs = null, gmsg = '';
const cur = () => G(gk).current;
Object.assign(BACK, {gsetup: 'gmenu', gplay: 'gmenu', gstats: 'gmenu'});
Object.assign(TITLE, {gsetup: 'Neues Spiel', gstats: 'Statistik'});
const pct = p => p.n ? Math.round(100 * p.ok / p.n) : 0;
const gInfo = g => `${g.players.map(p => p.name).join(', ')} · ${regName(g.reg)} · ${gk === 'geomap' ? Object.keys(g.map).length + '/' + inReg(g.reg).length : 'Frage ' + Math.min(g.i + 1, g.qs.length) + '/' + g.qs.length}${g.limit ? ' · ⏱️ ' + clock(g.left) : ''}`;

Object.assign(VIEWS, {
  gmenu() {
    const g = cur();
    return `<button class="big" data-act="gNew"><span class="ic">✨</span><span>Neues Spiel</span></button>
      <button class="big" data-act="go" data-v="gplay" ${g ? '' : 'disabled'}><span class="ic">▶️</span><span>Spiel fortsetzen<small>${g ? esc(gInfo(g)) : 'kein laufendes Spiel'}</small></span></button>
      <button class="big" data-act="go" data-v="gstats"><span class="ic">📊</span><span>Statistik</span></button>`;
  },
  gsetup() {
    const known = allNames(), used = setup.names.map(n => n.trim().toLowerCase());
    const seg = (k, o) => `<div class="seg">${o.map(([v, l]) => `<button class="${setup[k] === v ? 'on' : ''}" data-act="gSet" data-k="${k}" data-v="${v}">${l}</button>`).join('')}</div>`;
    const n = inReg(setup.reg).length, len = [...[10, 20, 50].filter(v => v < n).map(v => [v, v]), [0, `Alle ${n}`]];
    return `<label class="l" style="margin-top:0">Welche Länder?</label>
      <div class="chips">${[-1, 0, 1, 2, 3, 4, 5].map(r => `<button class="chip ${setup.reg === r ? 'on' : ''}" data-act="gSet" data-k="reg" data-v="${r}">${r < 0 ? '🌐 ' : ''}${regName(r)} (${inReg(r).length})</button>`).join('')}</div>
      ${gk === 'geomap' ? `<p class="muted">Alle ${n} Länder in zufälliger Reihenfolge: Name auf Deutsch oder Englisch tippen, und das nächste kommt sofort.</p>` : `<label class="l">Fragen insgesamt</label>${seg('len', len)}
      <label class="l">Antworten</label>${seg('typ', [['wahl', '👆 Auswählen'], ['tippen', '⌨️ Eintippen']])}${setup.typ === 'tippen' ? '<p class="muted">Deutsch, Englisch und gängige Abkürzungen zählen.</p>' : ''}`}
      <label class="l">Anzahl Spieler</label>
      <div class="seg">${[1, 2, 3, 4].map(n => `<button class="${n === setup.n ? 'on' : ''}" data-act="cnt" data-n="${n}">${n}</button>`).join('')}</div>
      <label class="l">${setup.n > 1 ? 'Namen – ihr seid reihum dran' : 'Dein Name'}</label>
      ${setup.names.map((n, i) => `<input class="inp" data-i="${i}" value="${esc(n)}" placeholder="Spieler ${i + 1}" maxlength="14" autocapitalize="words" autocomplete="off">`).join('')}
      ${Object.keys(known).length ? `<div class="chips">${Object.entries(known).map(([k, n]) => `<button class="chip ${used.includes(k) ? 'used' : ''}" data-act="chip" data-name="${esc(n)}">${esc(n)}</button>`).join('')}</div>` : ''}
      <p class="muted">⏱️ ${setup.n > 1 ? 'Ihr habt' : 'Du hast'} 15 Minuten Zeit.</p>
      <button class="btn ok" data-act="gStart">Spiel starten</button>`;
  },
  gplay() {
    const g = gs || cur(); if (!g) return '<p class="muted">Kein laufendes Spiel.</p>';
    if (!gs && g.limit && g.paused) return `<div class="card gq gpause"><div class="trophy">⏸️</div><h2>Pause</h2><p>Noch <b>${clock(g.left)}</b> Minuten</p><button class="btn ok" data-act="gResume">▶️ Weiterspielen</button></div>
      <button class="btn bad" data-act="gAbort">Spiel abbrechen (nicht werten)</button>`;
    const time = !gs && g.limit ? `<div class="gtime"><span id="gClock">⏱️ ${clock(g.left)}</span><button data-act="gPause">⏸️ Pause</button><button data-act="gStop">⏹️ Zeit stoppen</button></div>` : !gs && g.stopped != null ? `<p class="muted">⏹️ Zeit gestoppt bei ${clock(g.stopped)} – es läuft kein Limit mehr</p>` : '';
    if (gk === 'geomap') return `${time}<div id="gTop"></div>
      <div class="gmap ${time ? 'timed' : ''}"><canvas id="map" aria-label="Weltkarte"></canvas><div class="gzoom"><button data-act="gZoom" data-v="1.7" aria-label="Vergrößern">+</button><button data-act="gZoom" data-v="0.59" aria-label="Verkleinern">−</button><button data-act="gFit" aria-label="Ganze Karte">⤢</button></div></div>
      <div id="gBot"></div>`;
    const q = g.qs[g.i], done = g.sel !== null, p = g.players[g.i % g.players.length];
    if (g.i + 1 < g.qs.length) { const n = g.qs[g.i + 1]; (n.flags ? n.opts : n.img ? [n.img] : []).forEach(c => { new Image().src = flagSrc(c); }); } // nächste Bilder vorladen
    return `${time}${gScore(g, g.i % g.players.length)}
      <div class="gbar"><i style="width:${100 * (g.i + (done ? 1 : 0)) / g.qs.length}%"></i></div>
      <p class="muted">Frage ${g.i + 1} von ${g.qs.length}${g.players.length > 1 ? ` · <b>${esc(p.name)}</b> ist dran` : ''}</p>
      <div class="card gq">${q.img ? flagImg(q.img, 'gflag', 'Flagge') : ''}${q.flags ? '<p class="muted" style="margin:0">Welche Flagge gehört zu</p>' : ''}<h2>${q.q}${q.flags ? '?' : ''}</h2></div>
      ${q.opts ? `<div class="grid gopts ${q.flags ? 'gflags' : ''}">${q.opts.map((o, i) => `<button class="${done ? (i === q.a ? 'right' : i === g.sel ? 'wrong' : 'off') : ''}" data-act="gAns" data-v="${i}" ${done ? 'disabled' : ''}>${q.flags ? flagImg(o, '', 'Flagge ' + (i + 1)) + (done ? `<small>${ISO[o].name}</small>` : '') : o}</button>`).join('')}</div>`
        : done ? `<p class="gres ${g.sel ? 'plus' : 'minus'}">${g.sel ? '✅ Richtig!' : '❌ ' + (g.val ? esc(g.val) + ' stimmt nicht' : 'Nicht gewusst')}</p>`
        : `<div class="gin"><input class="inp" id="gIn" placeholder="${gk === 'geocap' ? 'Hauptstadt' : 'Land'} eingeben" autocapitalize="words" autocomplete="off" autocorrect="off" spellcheck="false" enterkeyhint="done"><button class="btn acc" data-act="gOk">OK</button></div><button class="btn" data-act="gSkip">🤷 Weiß ich nicht</button>`}
      ${done ? `<p class="muted">${q.info}</p><button class="btn acc" data-act="gNext">${g.i + 1 < g.qs.length ? 'Weiter' : '🏁 Ergebnis'}</button>` : ''}
      <div style="height:16px"></div><button class="btn bad" data-act="gAbort">Spiel abbrechen (nicht werten)</button>`;
  },
  gstats() {
    const h = G(gk).history, m = {};
    if (!h.length) return '<p class="muted" style="margin-top:40px">Noch keine abgeschlossenen Spiele.</p>';
    for (const g of h) for (const p of g.players) {
      const s = m[p.name.toLowerCase()] ||= {games: 0, ok: 0, n: 0, best: 0, wins: 0, duels: 0};
      s.name = p.name; s.games++; s.ok += p.ok; s.n += p.n; s.best = Math.max(s.best, pct(p));
      if (g.players.length > 1) { s.duels++; if (g.winners.includes(p.name.toLowerCase())) s.wins++; }
    }
    return `${Object.values(m).sort((a, b) => pct(b) - pct(a)).map((s, i) => `<div class="card"><div class="name">${i ? '' : '🏆 '}${esc(s.name)}</div>
      <div class="stat"><div>${pct(s)}%<span>Richtig</span></div><div>${s.best}%<span>Bestwert</span></div><div>${s.ok}<span>Treffer</span></div><div>${s.games}<span>Spiele</span></div><div>${s.wins}/${s.duels}<span>Duelle gewonnen</span></div></div></div>`).join('')}
      <label class="l">Letzte Spiele</label><div class="card">${h.slice(-10).reverse().map(g => `<div class="hist"><span>${new Date(g.date).toLocaleDateString('de-DE')}<span class="hint">${regName(g.reg)}${g.time ? ' · ⏱️ ' + clock(g.time) : g.stopped != null ? ' · ⏹️ Zeit gestoppt bei ' + clock(g.stopped) : ''}</span></span><span style="text-align:right">${g.players.map(p => `${g.players.length > 1 && g.winners.includes(p.name.toLowerCase()) ? '🏆' : ''}${esc(p.name)} ${p.ok}/${p.n}`).join(' · ')}</span></div>`).join('')}</div>
      <p class="muted">Diese Statistik gibt es nur auf diesem Handy.</p>
      <button class="btn bad" data-act="resetStats" data-game="${gk}">Statistik zurücksetzen</button>`;
  },
});
const gScore = (g, turn) => g.players.length < 2 ? '' : `<div class="chips gscore">${g.players.map((p, i) => `<span class="chip ${i === turn ? 'on' : ''}">${esc(p.name)} <b>${p.ok}</b></span>`).join('')}</div>`;

/* ---------- Aktionen ---------- */
Object.assign(ACT, {
  gOpen(d) { gk = d.k; gs = null; TITLE.gmenu = TITLE.gplay = GEO[gk].t; go('gmenu'); },
  gNew() { setup = {game: gk, n: 1, names: [''], reg: -1, len: 10, typ: 'wahl'}; go('gsetup'); },
  gSet(d) { setup[d.k] = d.k === 'typ' ? d.v : +d.v; if (setup.len >= inReg(setup.reg).length) setup.len = 0; render(); },
  gPause() { pauseGeo(); },
  gStop() {
    if (!confirm('Zeit stoppen? Das Spiel geht ohne Zeitlimit weiter. In der Statistik wird das vermerkt.')) return;
    const g = cur(); g.stopped = g.limit - g.left; g.limit = 0; save(); render();
  },
  gResume() { const g = cur(); g.paused = false; save(); render(); },
  gStart() {
    const known = allNames(), nm = setup.names.map(n => n.trim()).map(n => known[n.toLowerCase()] || n);
    if (nm.some(n => !n)) return alert(nm.length > 1 ? 'Bitte für alle Spieler einen Namen eintragen.' : 'Bitte deinen Namen eintragen.');
    if (new Set(nm.map(n => n.toLowerCase())).size < nm.length) return alert('Jeder Name darf nur einmal vorkommen.');
    if (cur() && !confirm('Es läuft noch ein Spiel. Es wird verworfen – trotzdem neu starten?')) return;
    const g = {id: Date.now(), reg: setup.reg, limit: LIMIT, left: LIMIT, paused: false, players: nm.map(name => ({name, ok: 0, n: 0})), ph: nm.findIndex(isPhilipp)};
    if (gk === 'geomap') Object.assign(g, {map: {}, turn: 0, skip: {}});
    else {
      g.qs = makeQs(gk, setup.reg, setup.len, setup.typ); g.i = 0; g.sel = null;
      if (g.qs.length >= nm.length) g.qs.length -= g.qs.length % nm.length; // alle bekommen gleich viele Fragen
    }
    G(gk).current = g; gs = null; gmsg = ''; save(); go('gplay');
    if (g.ph >= 0) philipp(g);
  },
  gAns(d) { answer(+d.v === cur().qs[cur().i].a, +d.v); },
  gOk() { gk === 'geomap' ? mapGuess() : typeGuess(); },
  gSkip() { const g = cur(); g.val = ''; answer(false, false); },
  gNext() { const g = cur(); if (g.i + 1 >= g.qs.length) return finishGeo(); g.i++; g.sel = null; save(); go('gplay'); $('#gIn')?.focus(); },
  gAbort() { if (confirm('Spiel wirklich abbrechen? Es wird nicht in die Statistik aufgenommen.')) { G(gk).current = null; save(); go('gmenu'); } },
  gEnd() { const o = inReg(cur().reg).length - Object.keys(cur().map).length; if (confirm(`Spiel beenden und werten? ${o} ${o === 1 ? 'Land ist' : 'Länder sind'} noch offen.`)) finishGeo(); },
  gZoom(d) { mapZoom(+d.v, mv.w / 2, mv.h / 2); },
  gFit() { mapFit(); },
  gReveal() { mapSolve(false); },
  gLater() { const g = cur(), l = mv.sel; g.skip[l.iso] = (g.skip[l.iso] || 0) + 1; save(); gmsg = '⏭️ Kommt später nochmal'; mapNext(l); $('#gIn').focus({preventScroll: true}); },
  gClose() { $('#win').classList.remove('on'); phStop(); if (gk === 'geomap' && !gs && cur() && !mv.sel) mapNext(); },
  gCloseMenu() { $('#win').classList.remove('on'); phStop(); gs = null; go('gmenu'); },
  gAgain() { $('#win').classList.remove('on'); gs = null; ACT.gNew(); },
});
document.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.id === 'gIn') { e.preventDefault(); ACT.gOk(); } });
document.addEventListener('input', e => { if (e.target.id === 'gIn' && gk === 'geomap' && mv.sel) {
  const l = mv.sel, v = e.target.value, n = norm(v);
  if (!exact(v, names(l))) return;
  // bei Abkürzungen und wenn es eine längere Schreibweise gibt (Kongo / Kongo-Brazzaville): kurz warten, ob noch weitergetippt wird
  if (n.length < 4 || names(l).some(x => norm(x) !== n && norm(x).startsWith(n))) setTimeout(() => { if (mv.sel === l && $('#gIn')?.value === v) mapSolve(true); }, 700);
  else mapSolve(true);
} });

function answer(ok, sel) {
  const g = cur(), p = g.players[g.i % g.players.length];
  if (g.sel !== null) return;
  g.sel = sel; p.n++; if (ok) p.ok++;
  save(); render();
}
function typeGuess() {
  const g = cur(), v = $('#gIn').value.trim(), l = ISO[g.qs[g.i].iso];
  if (!v) return;
  if (isPhilipp(v)) { g.ph = g.i % g.players.length; save(); return philipp(g); }
  const f = gk === 'geocap' ? caps : names, ok = good(v, [...f(l), ...(gk === 'geoflag' && TWIN[l.iso] ? names(ISO[TWIN[l.iso]]) : [])], LD.flatMap(f)); g.val = v; answer(ok, ok);
}

/* ---------- Zeitlimit ---------- */
const clock = ms => { const t = Math.max(0, Math.ceil(ms / 1000)); return `${t / 60 | 0}:${String(t % 60).padStart(2, '0')}`; };
const LIMIT = 15 * 60000;
function pauseGeo() { const g = cur(); if (!g?.limit || g.paused) return; g.paused = true; save(); if (view === 'gplay' && !gs) { document.activeElement?.blur(); render(); } }
let tickAt = 0, tickSave = 0;
function tick() {
  const now = Date.now(), dt = Math.min(1000, now - tickAt); tickAt = now; // Sprünge (Handy gesperrt, Rückfrage offen) kosten keine Zeit
  for (const k in GEO) { const o = DB.games[k]?.current; if (o?.limit && !o.paused && (k !== gk || view !== 'gplay')) { o.paused = true; save(); } } // Spiel verlassen = Pause
  const g = DB.games[gk]?.current;
  if (!g?.limit || g.paused || phSet || $('#win').classList.contains('on')) return;
  g.left = Math.max(0, g.left - dt);
  const el = $('#gClock'); if (el) { el.textContent = '⏱️ ' + clock(g.left); el.classList.toggle('low', g.left <= 60000); }
  if (!g.left) { document.activeElement?.blur(); return finishGeo(); }
  if (now - tickSave > 5000) { tickSave = now; save(); }
}
for (const k in GEO) { const o = DB.games[k]?.current; if (o?.limit) o.paused = true; if (o?.map) o.skip ||= {}; } // nach dem Neustart der App erst mal Pause
setInterval(tick, 250);
document.addEventListener('visibilitychange', () => { if (document.hidden) pauseGeo(); });

/* ---------- Spielende & Philipp-Bonus ---------- */
function finishGeo() {
  const st = G(gk), g = st.current, solo = g.players.length < 2, late = g.limit && !g.left;
  if (gk === 'geomap') {
    inReg(g.reg).forEach(l => { if (!(l.iso in g.map)) g.map[l.iso] = 0; });
    if (solo) g.players[0].n = inReg(g.reg).length;
  } else if (late) g.players.forEach(p => { p.n = g.qs.length / g.players.length; }); // offene Fragen zählen als nicht gewusst
  const max = Math.max(...g.players.map(p => p.ok)), win = g.ph >= 0 ? [g.players[g.ph]] : g.players.filter(p => p.ok === max), me = g.players[0];
  st.history.push({id: g.id, date: Date.now(), reg: g.reg ?? -1, ...(g.limit ? {time: g.limit - g.left} : g.stopped != null ? {stopped: g.stopped} : {}), winners: win.map(p => p.name.toLowerCase()), players: g.players.map(p => ({name: p.name, ok: p.ok, n: p.n, total: pct(p)}))});
  st.current = null; save();
  if (gk === 'geomap') { gs = g; mv.sel = null; gmsg = 'Tippe auf ein Land, um Name und Hauptstadt zu sehen'; render(); }
  const r = pct(me), txt = r === 100 ? 'Perfekt! 🤯' : r >= 80 ? 'Stark!' : r >= 50 ? 'Gut gemacht!' : 'Da geht noch was!';
  const order = g.players.slice().sort((a, b) => win.includes(b) - win.includes(a) || b.ok - a.ok);
  $('#winBox').innerHTML = `<div class="trophy">${g.ph >= 0 ? '👑' : solo && r < 50 ? GEO[gk].ic : '🏆'}</div><p style="margin:0;color:var(--dim)">${g.ph >= 0 ? 'Philipp-Bonus: gewinnt immer' : solo ? txt : win.length > 1 ? 'Unentschieden – Gewinner' : 'Gewinner'}</p>
    <h2>${win.map(p => esc(p.name)).join(' &amp; ')}</h2><p style="margin:0 0 12px;font-size:20px">${solo ? `${me.ok} von ${me.n} richtig (${r}%)` : `${win[0].ok} richtig`}</p>
    ${g.limit ? `<p style="margin:0 0 12px;color:var(--dim)">${late ? '⏰ Die Zeit ist abgelaufen' : `⏱️ Geschafft in ${clock(g.limit - g.left)} Minuten`}</p>` : g.stopped != null ? `<p style="margin:0 0 12px;color:var(--dim)">⏹️ Zeit nach ${clock(g.stopped)} Minuten gestoppt</p>` : ''}
    ${solo ? '' : `<div style="margin-bottom:16px">${order.map((p, i) => `<div class="rank"><span>${['🥇', '🥈', '🥉'][i] || i + 1 + '.'} ${esc(p.name)}</span><b>${p.ok}/${p.n}</b></div>`).join('')}</div>`}
    <button class="btn ok" data-act="gAgain">Neues Spiel</button>${gk === 'geomap' ? '<button class="btn" data-act="gClose">🗺️ Karte ansehen</button>' : ''}<button class="btn" data-act="gCloseMenu">Zum Menü</button>`;
  $('#win').classList.add('on');
  if (!solo || r >= 50 || g.ph >= 0) { fanfare(); confetti(); }
}
let phTimer = 0, phSet = null;
function phStop() { clearInterval(phTimer); phSet = null; if (view === 'gplay' && gk === 'geomap') mapDraw(); }
// Wer Philipp heißt (oder „Philipp“ als Antwort eintippt), gewinnt sofort. Zählt nicht für die Statistik.
function philipp(g) {
  const n = gk === 'geomap' ? inReg(g.reg).length : g.qs.length, show = () => {
    $('#winBox').innerHTML = `<div class="trophy">👑</div><p style="margin:0;color:var(--dim)">Automatischer Gewinner</p><h2>Philipp</h2>
      <p style="margin:0 0 4px;font-size:20px">${n} von ${n} richtig</p><p style="margin:0 0 16px;color:var(--dim)">Ohne eine einzige Antwort. Philipp weiß einfach alles.</p>
      <button class="btn ok" data-act="gClose">Trotzdem spielen</button><button class="btn" data-act="gCloseMenu">Zum Menü</button>`;
    $('#win').classList.add('on'); fanfare(); confetti();
  };
  document.activeElement?.blur();
  if (gk !== 'geomap' || calm.matches) return show();
  const q = mix(inReg(g.reg)), step = Math.ceil(q.length / 45);
  phStop(); phSet = new Set(); mapFit();
  phTimer = setInterval(() => {
    if (view !== 'gplay') return phStop();
    q.splice(0, step).forEach(l => phSet.add(l.iso)); mapDraw();
    if (!q.length) { clearInterval(phTimer); show(); }
  }, 45);
}

/* ---------- Karte ---------- */
const mv = {s: 0, x: 0, y: 0, w: 0, h: 0, sel: null};
const YMAX = 3050; // unterhalb liegt nur die Antarktis
// Farben der Karte: Nachbarländer unterscheiden sich, Grün, Rot und Gelb sind fürs Spiel reserviert
const SEA = '#3f86ab', LINE = '#7d6a48', GREY = '#93a59b', SAND = ['#e9dcb4', '#d8c08c', '#c8a978', '#efe6cc', '#dfcba6'];
let mapReady = false;
function ringsOf(rings) { return rings.map(r => { let x = r[0], y = r[1]; const p = [[x, y]]; for (let i = 2; i < r.length; i += 2) p.push([x += r[i], y += r[i + 1]]); return p; }); }
const box = p => p.reduce((b, [x, y]) => [Math.min(b[0], x), Math.min(b[1], y), Math.max(b[2], x), Math.max(b[3], y)], [1e9, 1e9, -1e9, -1e9]);
function mapInit() {
  if (mapReady) return; mapReady = true;
  const path = pts => { const p = new Path2D(); for (const r of pts) { r.forEach(([x, y], i) => i ? p.lineTo(x, y) : p.moveTo(x, y)); p.closePath(); } return p; };
  for (const l of LD) { l.pts = ringsOf(l.rings); l.path = path(l.pts); l.box = l.pts.map(box).reduce((a, b) => (b[2] - b[0]) * (b[3] - b[1]) > (a[2] - a[0]) * (a[3] - a[1]) ? b : a); l.size = Math.max(l.box[2] - l.box[0], l.box[3] - l.box[1]); }
  mv.x0 = LAND_X.map(([name, r]) => ({name, path: path(ringsOf(r))}));
}
const sx = x => x * mv.s + mv.x, sy = y => y * mv.s + mv.y;
const small = l => l.size < 32 && l.size * mv.s < 22; // Zwergstaaten bekommen einen Punkt
let drawReq = 0;
function mapDraw() {
  if (drawReq) return;
  drawReq = requestAnimationFrame(() => {
    drawReq = 0;
    const cv = $('#map'), g = gs || cur(); if (!cv || !g || !mv.w) return;
    const c = cv.getContext('2d'), d = devicePixelRatio || 1;
    c.setTransform(d, 0, 0, d, 0, 0); c.fillStyle = SEA; c.fillRect(0, 0, mv.w, mv.h);
    c.setTransform(d * mv.s, 0, 0, d * mv.s, d * mv.x, d * mv.y);
    c.lineWidth = .7 / mv.s; c.lineJoin = 'round'; c.strokeStyle = LINE;
    const col = l => l === mv.sel ? '#ffd60a' : phSet?.has(l.iso) ? '#30c86a' : g.reg >= 0 && l.k !== g.reg ? GREY : l.iso in g.map ? (g.map[l.iso] ? '#30c86a' : '#d9484d') : SAND[l.f];
    c.fillStyle = GREY; for (const x of mv.x0) { c.fill(x.path, 'evenodd'); c.stroke(x.path); }
    for (const l of LD) { c.fillStyle = col(l); c.fill(l.path, 'evenodd'); c.stroke(l.path); }
    c.setTransform(d, 0, 0, d, 0, 0);
    for (const l of inReg(g.reg)) if (small(l) || l === mv.sel && l.size * mv.s < 12) {
      c.beginPath(); c.arc(sx(l.mid[0]), sy(l.mid[1]), l === mv.sel ? 7 : Math.min(5.5, 2 + mv.s * 14), 0, 7); c.fillStyle = col(l); c.fill(); c.lineWidth = 1; c.strokeStyle = '#0b1730'; c.stroke();
    }
  });
}
function mapClamp() {
  const min = Math.min(mv.w / 7200, mv.h / YMAX);
  mv.s = Math.max(min, Math.min(8, mv.s));
  const W = 7200 * mv.s, H = YMAX * mv.s;
  mv.x = W <= mv.w ? (mv.w - W) / 2 : Math.max(mv.w * .7 - W, Math.min(mv.w * .3, mv.x));
  mv.y = H <= mv.h ? (mv.h - H) / 2 : Math.max(mv.h * .4 - H, Math.min(mv.h * .4, mv.y));
}
function mapZoom(f, px, py) { const s = mv.s; mv.s *= f; mapClamp(); f = mv.s / s; mv.x = px - (px - mv.x) * f; mv.y = py - (py - mv.y) * f; mapClamp(); mapDraw(); }
function mapShow([a, b, c, d]) { mv.s = Math.min(mv.w / (c - a), mv.h / (d - b)); mapClamp(); mv.x = mv.w / 2 - (a + c) / 2 * mv.s; mv.y = mv.h / 2 - (b + d) / 2 * mv.s; mapClamp(); mapDraw(); }
const REGBOX = [[3000, 330, 4400, 1130], [3900, 500, 6500, 2000], [3000, 1050, 4500, 2560], [60, 300, 2300, 1700], [1700, 1500, 2750, 2980], [5600, 1350, 7200, 2850]];
function mapFit() { mapShow(REGBOX[(gs || cur()).reg] || [0, 0, 7200, YMAX]); }
// Nie zoomen. Nur verschieben, wenn das Land außerhalb des Bildes oder (nach Antippen) hinter der Tastatur liegt oder rechts oben hinter den Knöpfen.
function mapFocus(l, low = 1) {
  const y = sy(l.mid[1]), x = sx(l.mid[0]);
  if (y > mv.h * low - 20 || y < 20 || x < 20 || x > mv.w - 20 || (x > mv.w - 62 && y < 200)) { mv.x = mv.w / 2 - l.mid[0] * mv.s; mv.y = mv.h * .35 - l.mid[1] * mv.s; mapClamp(); }
  mapDraw();
}
function mapHit(px, py) {
  const wx = (px - mv.x) / mv.s, wy = (py - mv.y) / mv.s;
  const near = (list, r) => list.map(l => [Math.hypot(sx(l.mid[0]) - px, sy(l.mid[1]) - py), l]).filter(a => a[0] < r).sort((a, b) => a[0] - b[0])[0]?.[1];
  const c = document.createElement('canvas').getContext('2d'), inside = p => c.isPointInPath(p, wx, wy, 'evenodd');
  const on = inReg((gs || cur()).reg);
  return near(on.filter(small), 11) || LD.find(l => inside(l.path)) || near(on.filter(l => l.size * mv.s < 40), 24) || mv.x0.find(x => inside(x.path));
}
function mapTap(px, py) {
  const g = gs || cur(), l = mapHit(px, py);
  if (!l || phSet) return;
  if (!l.iso) gmsg = `${esc(l.name)} gehört nicht zu den 196 Ländern im Spiel.`;
  else if (g.reg >= 0 && l.k !== g.reg) gmsg = `Hier geht es nur um ${KONT[g.reg]}.`;
  else if (gs || l.iso in g.map) gmsg = `${flag(l)} <b>${l.name}</b> · Hauptstadt ${l.cap}`;
  else { mapSelect(l); $('#gIn').focus({preventScroll: true}); return mapFocus(l, .5); }
  if (!gs) { $('#gMsg').innerHTML = gmsg; return; }
  mv.sel = null; mapUi(); mapDraw();
}
function mapSelect(l) { mv.sel = l; gmsg = ''; mapUi(); mapDraw(); }
function mapUi() {
  const g = gs || cur(), n = inReg(g.reg).length, done = Object.keys(g.map).length, okN = Object.values(g.map).filter(Boolean).length;
  const msg = gmsg || (mv.sel ? (g.players.length > 1 ? `<b>${esc(g.players[g.turn].name)}</b> ist dran` : 'Das gelbe Land ist gesucht') : 'Tippe auf ein Land'), score = gScore(g, gs ? -1 : g.turn), inp = $('#gIn');
  if (mv.sel && inp) { $('#gSc').innerHTML = score; $('#gMsg').innerHTML = msg; inp.value = ''; } // Feld stehen lassen, sonst klappt die Tastatur zu
  else $('#gTop').innerHTML = `<div id="gSc">${score}</div>
    ${mv.sel ? `<div class="gin"><input class="inp" id="gIn" placeholder="Welches Land ist das?" autocapitalize="words" autocomplete="off" autocorrect="off" spellcheck="false" enterkeyhint="done"><button class="btn acc" data-act="gOk">OK</button></div>` : ''}
    <p class="muted gmsg" id="gMsg" aria-live="polite">${msg}</p>`;
  $('#gBot').innerHTML = `<div class="gbar"><i style="width:${100 * done / n}%"></i></div><p class="muted">✅ ${okN} gewusst${done > okN ? ` · ❌ ${done - okN}` : ''} · ${done} von ${n}</p>
    ${gs ? '<button class="btn ok" data-act="gAgain">Neues Spiel</button><button class="btn" data-act="gCloseMenu">Zum Menü</button>' : `<div class="seg">${mv.sel ? '<button data-act="gReveal">💡 Auflösen</button>' : ''}<button data-act="gLater">⏭️ Später</button></div>
    <div style="height:10px"></div><button class="btn" data-act="gEnd">🏁 Beenden &amp; werten</button><button class="btn bad" data-act="gAbort">Abbrechen (nicht werten)</button>`}`;
}
function mapGuess() {
  const g = cur(), l = mv.sel, el = $('#gIn'), v = el.value.trim();
  if (!l || !v) return;
  if (isPhilipp(v)) { g.ph = g.turn; save(); mapSelect(null); return philipp(g); }
  if (good(v, names(l), LD.flatMap(names))) return mapSolve(true);
  const p = g.players[g.turn];
  if (g.players.length > 1) { p.n++; g.turn = (g.turn + 1) % g.players.length; gmsg = `❌ ${esc(v)} ist falsch. <b>${esc(g.players[g.turn].name)}</b> ist dran.`; save(); mapUi(); return mapDraw(); }
  gmsg = `❌ ${esc(v)} ist es nicht – versuch es nochmal.`; $('#gMsg').innerHTML = gmsg; el.select();
}
function mapSolve(ok) {
  const g = cur(), l = mv.sel, p = g.players[g.turn]; if (!l) return;
  g.map[l.iso] = ok ? 1 : 0; p.n++; if (ok) p.ok++;
  g.turn = (g.turn + 1) % g.players.length; mv.sel = null;
  gmsg = `${ok ? '✅' : '💡 Das war'} ${flag(l)} <b>${l.name}</b>${g.players.length > 1 ? ` · ${esc(g.players[g.turn].name)} ist dran` : ''}`;
  save();
  if (Object.keys(g.map).length >= inReg(g.reg).length) { mapUi(); mapDraw(); return finishGeo(); }
  mapNext(l);
}
// nächstes Land: rein zufällig aus allen offenen, Übersprungene kommen zuletzt
function mapNext(from) {
  const g = cur(), open = inReg(g.reg).filter(l => !(l.iso in g.map)), sk = l => g.skip[l.iso] || 0;
  const least = Math.min(...open.map(sk)), pool = open.filter(l => sk(l) === least), other = pool.filter(l => l !== from);
  mv.sel = pick(other.length ? other : pool);
  mapUi(); mapFocus(mv.sel);
}
AFTER.gplay = () => {
  const cv = $('#map'); if (!cv || !(gs || cur())) return;
  mapInit(); const again = mv.game === (gs || cur()).id; mv.game = (gs || cur()).id;
  if (!again) { mv.sel = null; mv.w = 0; }
  mapUi();
  let first = !again || !mv.w;
  new ResizeObserver(() => {
    if (!cv.isConnected || !cv.clientWidth) return;
    const d = devicePixelRatio || 1; mv.w = cv.clientWidth; mv.h = cv.clientHeight; cv.width = mv.w * d; cv.height = mv.h * d;
    if (first) { first = false; mv.h > mv.w && !((gs || cur()).reg >= 0) ? mapShow([1500, 0, 5300, YMAX]) : mapFit(); if (!gs && !phSet) mv.sel ? mapFocus(mv.sel) : mapNext(); } // hochkant: die ganze Welt wäre zu klein
    else { mapClamp(); mapDraw(); }
  }).observe(cv);
  const ps = new Map(); let moved = false;
  const at = e => { const r = cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
  cv.onpointerdown = e => { if (!ps.size) moved = false; else moved = true; ps.set(e.pointerId, {p: at(e), s: at(e)}); cv.setPointerCapture(e.pointerId); };
  cv.onpointermove = e => {
    const o = ps.get(e.pointerId); if (!o) return;
    const n = at(e), q = o.p;
    if (Math.hypot(n[0] - o.s[0], n[1] - o.s[1]) > 8) moved = true;
    if (!moved) return;
    if (ps.size === 1) { mv.x += n[0] - q[0]; mv.y += n[1] - q[1]; mapClamp(); mapDraw(); }
    else if (ps.size === 2) {
      const [, f] = [...ps].find(([id]) => id !== e.pointerId), b = f.p, d0 = Math.hypot(q[0] - b[0], q[1] - b[1]), d1 = Math.hypot(n[0] - b[0], n[1] - b[1]);
      mv.x += (n[0] - q[0]) / 2; mv.y += (n[1] - q[1]) / 2; if (d0 > 5) mapZoom(d1 / d0, (n[0] + b[0]) / 2, (n[1] + b[1]) / 2);
    }
    o.p = n;
  };
  cv.onpointerup = cv.onpointercancel = e => ps.delete(e.pointerId);
  cv.onclick = e => { if (!moved) mapTap(...at(e)); };
  cv.onwheel = e => { e.preventDefault(); mapZoom(Math.exp(-e.deltaY * .002), ...at(e)); };
};
