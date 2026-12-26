{
const { CH, PB, G, puzzle, level, compile, mulberry, tools, legible, place } = Angles, $ = i => document.getElementById(i), RAD = Math.PI / 180;
const TIER = ['Facile', 'Intermédiaire', 'Difficile'], KEY = 'chasse-angles-1', NEX = 3;
const FRESH = { tab: 'cours', sub: 'themes', done: {}, open: 0, best: {}, cours: {}, pb: {}, mix: { tiers: [0], run: 0, best: 0, n: 0 }, cur: null, lev: 'M', scores: [], tries: {}, pseudo: '', mine: [], held: {}, queue: [] };
let S = structuredClone(FRESH), p = null, view = {}, focus = null, zoom = false, lesson = null;
// mode essai : false = rien n'est lu ni enregistré, chaque ouverture repart de zéro ; true = progression gardée dans le navigateur
const KEEP = true;
if (KEEP) try { S = { ...S, ...JSON.parse(localStorage.getItem(KEY) || '{}') }; } catch (e) {}
delete S.hold; if (S.cur && S.cur.race && !S.cur.race.t0) S.cur = null; // course d'une ancienne version
for (const x of S.scores) { const w = x.n.trim().toLowerCase(); if (!S.mine.includes(w)) S.mine.push(w); } // pseudos déjà utilisés ici
S.queue = S.queue.filter(q => /^(defi-\d+|sprint-[CLOM])$/.test(q.k));
const save = () => { if (KEEP) try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} cloud(); };
const id = (c, l) => c + '-' + l, star = n => '★'.repeat(n) + '☆'.repeat(3 - n), any = n => Math.floor(Math.random() * n);
const count = c => CH[c].lv.filter((_, l) => S.done[id(c, l)]).length;
const chOpen = c => c <= S.open || count(c - 1) >= 4;
const lvOpen = (c, l) => chOpen(c) && (l === 0 || !!S.done[id(c, l - 1)]);
const pbOpen = i => i === 0 || PB[i - 1].tier !== PB[i].tier || !!S.pb[i] || !!S.pb[i - 1];
// acquise par ses 3 mini-exercices, ou en finissant les 6 niveaux du thème
const got = (c, i) => S.cours[id(c, i)] >= NEX || count(c) === CH[c].lv.length;
const seen = c => COURS[c].filter((_, i) => got(c, i)).length;
const hat = s => `<span class="hat">${s}<svg viewBox="0 0 100 20" preserveAspectRatio="none"><path d="M4 18 50 3 96 18" fill="none" stroke="currentColor" stroke-width="1.700" vector-effect="non-scaling-stroke"/></svg></span>`;
const show = s => { for (const i of ['map', 'less', 'play']) $(i).hidden = i !== s; };

/* ---------- dessin d'une figure, partout le même ----------
   o : { w, h, z, wedges:{angle:couleur}, texts:{angle:texte}, sel, circ, bare }  */
function figure(svg, M, o) {
  const F = M.F, W = 1000, H = Math.max(o.minH || 500, Math.min(1500, W * o.h / o.w)), z = o.z, m = o.bare ? 60 : 62 * z + 14;
  const s = Math.min((W - 2 * m) / F.box.w, (H - 2 * m) / F.box.h), ox = (W - s * F.box.w) / 2, oy = (H - s * F.box.h) / 2;
  const T = q => [ox + (q[0] - F.box.x) * s, H - oy - (q[1] - F.box.y) * s], P = {};
  for (const n of M.names) P[n] = T(M.P[n]);
  const at = (v, d, r) => [P[v][0] + r * Math.cos(d * RAD), P[v][1] - r * Math.sin(d * RAD)], f = q => q[0].toFixed(1) + ' ' + q[1].toFixed(1);
  const near = v => Math.min(...M.rays[v].map(r => Math.hypot(P[r.pts[0]][0] - P[v][0], P[r.pts[0]][1] - P[v][1])));
  const span = a => { let d1 = M.rays[a.V][a.i].d, d2 = M.rays[a.V][a.j].d; if (d2 - d1 > 180) [d1, d2] = [d2, d1 + 360]; return [d1, d2]; };
  const wedge = (k, fill, r, extra = '') => { const a = M.A[k], [x, y] = span(a); return `<path class="w" d="M${f(P[a.V])}L${f(at(a.V, x, r))}A${r} ${r} 0 0 0 ${f(at(a.V, y, r))}Z" fill="${fill}" ${extra}/>`; };
  const base = v => Math.min((o.bare ? 170 : 100) * z, near(v) * .46);
  let g = '', lab = '', top = '', wed = '';
  F.C.forEach(C => { const c = T(C.xy); g += `<circle class="ln" cx="${c[0]}" cy="${c[1]}" r="${C.r * s}"/>`; });
  const ks = Object.keys(o.wedges).sort((a, b) => M.A[b].v - M.A[a].v), inside = (a, b) => { const [x, y] = span(M.A[a]), [u, v] = span(M.A[b]); return a !== b && M.A[a].V === M.A[b].V && [0, 360, -360].some(t => u + t >= x - .01 && v + t <= y + .01); };
  const texts = [];
  ks.forEach(k => {
    const a = M.A[k], n = ks.filter(q => inside(k, q)).length, r = base(a.V) * (1 + .38 * Math.min(n, 2)), [x, y] = span(a), rs = r * (k === o.sel ? 1.18 : 1), half = (y - x) / 2 * RAD;
    wed += wedge(k, o.wedges[k], r);
    if (o.bare || !o.texts[k]) return;
    const rr = Math.max(rs + 21 * z, Math.min(150 * z, 25 * z / Math.sin(Math.min(half, 1.5)))), r0 = Math.min(rr, Math.max(near(a.V) * .8, rs + 16 * z));
    // on écarte l'étiquette si une autre occupe déjà la place
    const spot = [[r0, 0], [r0, .25], [r0, -.25], [r0 * 1.3, 0], [r * .6, 0], [r0 * 1.6, 0]].map(([d, e]) => at(a.V, (x + y) / 2 + e * (y - x), d));
    const gap = q => Math.min(48 * z, ...texts.map(t => Math.hypot(t[0][0] - q[0], (t[0][1] - q[1]) * 1.4)));
    texts.push([spot.reduce((u, w) => gap(w) > gap(u) + 1 ? w : u), o.texts[k]]);
  });
  const sel = o.sel ? wedge(o.sel, 'none', base(M.A[o.sel].V) * 1.18, 'stroke="var(--ink)" stroke-width="5" stroke-dasharray="3 9" stroke-linecap="round"') : '';
  F.L.forEach(l => { g += `<path class="ln" d="M${f(P[l[0]])}L${f(P[l[l.length - 1]])}"/>`; });
  if (!o.bare) {
    F.perp.forEach(([V, a, b]) => { const e = M.key(a, V, b); if (!e) return; const A = M.A[e], q = 24 * z, u = at(V, M.rays[V][A.i].d, q), w = at(V, M.rays[V][A.j].d, q); top += `<path class="sq" d="M${f(u)}L${f([u[0] + w[0] - P[V][0], u[1] + w[1] - P[V][1]])}L${f(w)}"/>`; });
    F.S.forEach((c, i) => c.forEach(([a, b]) => { const A = P[a], B = P[b], L = Math.hypot(B[0] - A[0], B[1] - A[1]), u = [(B[0] - A[0]) / L, (B[1] - A[1]) / L]; for (let t = 0; t <= i; t++) { const e = L / 2 + (t - i / 2) * 11 * z, x = A[0] + u[0] * e, y = A[1] + u[1] * e, h = 13 * z; top += `<path class="ln" style="stroke:var(--red)" d="M${x - u[1] * h} ${y + u[0] * h}L${x + u[1] * h} ${y - u[0] * h}"/>`; } }));
    M.names.forEach(v => { // chaque nom va dans le secteur le plus libre
      let bd = 0, bs = -1e9;
      for (let d = 0; d < 360; d += 12) {
        const q = at(v, d, 32 * z + 2); let c = Math.min(...M.rays[v].map(r => Math.abs(((r.d - d + 540) % 360) - 180)), 70);
        F.C.forEach(C => { const e = T(C.xy); c -= Math.max(0, 26 * z - Math.abs(Math.hypot(q[0] - e[0], q[1] - e[1]) - C.r * s)) * 1.5; });
        ks.forEach(k => { const a = M.A[k]; if (a.V !== v) return; const [x, y] = span(a); if ([0, 360].some(t => d + t > x - 8 && d + t < y + 8)) c -= 60; });
        M.names.forEach(n => { if (n !== v) c -= Math.max(0, 40 * z - Math.hypot(P[n][0] - q[0], P[n][1] - q[1])); });
        texts.forEach(t => { c -= Math.max(0, 44 * z - Math.hypot(t[0][0] - q[0], t[0][1] - q[1])) * 1.5; });
        c += Math.hypot(q[0] - W / 2, q[1] - H / 2) * .02; if (q[0] < 18 || q[0] > W - 18 || q[1] < 18 || q[1] > H - 18) c -= 200;
        if (c > bs) { bs = c; bd = d; }
      }
      const q = at(v, bd, 32 * z + 2); lab += `<circle class="pt" cx="${P[v][0]}" cy="${P[v][1]}" r="${6.5 * z}"/><text class="nm" x="${q[0]}" y="${q[1]}" style="font-size:${36 * z}px">${v}</text>`;
    });
    texts.forEach(t => { lab += `<text class="vl" x="${t[0][0]}" y="${t[0][1]}" style="font-size:${(t[1] === '?' ? 38 : 30) * z}px">${t[1]}</text>`; });
  }
  (o.circ || []).forEach(C => { const c = T(C.xy); top += `<circle class="hid" cx="${c[0]}" cy="${c[1]}" r="${C.r * s}"/>`; });
  svg.style.setProperty('--sw', o.bare ? 8 : 4.5 * z); svg.setAttribute('viewBox', `0 0 ${W} ${H}`); svg.innerHTML = wed + g + top + sel + lab;
  return { P, W, H, z };
}
const scale = (w, h) => Math.max(.36, Math.min(1.05, 520 / (Math.min(w, h * 1.2) || 520)));
// vignette : la figure seule, trois angles en couleur
function thumb(svg, gen, seed, ratio) {
  const R = mulberry(seed); let F; do F = G[gen](tools(R)); while (!legible(F)); do place(F, R); while (!legible(F));
  const M = compile(F), A = Object.values(M.A).filter(a => a.elem && a.v > 24 && a.v < 125), col = ['var(--red)', 'var(--wb)', 'var(--yel)', 'var(--wb)'], w = {}, used = new Set();
  for (let t = 0; t < 60 && Object.keys(w).length < Math.min(4, M.names.length - 1); t++) { const a = A[Math.floor(R() * A.length)]; if (a && !used.has(a.V)) { used.add(a.V); w[a.k] = col[used.size - 1]; } }
  figure(svg, M, { w: ratio, h: 1, z: 1, wedges: w, texts: {}, bare: true });
}

/* ---------- accueil : quatre menus ---------- */
const TABS = [['cours', 'Cours'], ['exos', 'Exercices'], ['pb', 'Problèmes'], ['defis', 'Défis']];
const THUMB = ['cevienne', 'isoMediane', 'thales', 'incentre', 'centre', 'quadDiag', 'tangenteCorde', 'orthique'];
function next() {
  for (let c = 0; c < CH.length; c++) if (chOpen(c)) for (let l = 0; l < 6; l++) if (lvOpen(c, l) && !S.done[id(c, l)]) return [c, l];
  return null;
}
function fan(c) {
  const col = [['var(--f0,#174a97)', '#fff', '#10182b'], ['var(--wb)', '#fff', 'var(--ink)'], ['var(--f2,#fff)', 'var(--f3,#b81c10)', 'var(--f2,#fff)']][CH[c].tier], n = next() || [];
  return `<svg viewBox="-160 -156 320 162">` + CH[c].lv.map((_, l) => {
    const a = (180 - 30 * l) * RAD, b = a - 30 * RAD, m = a - 15 * RAD, d = S.done[id(c, l)] || 0, o = lvOpen(c, l), cur = n[0] === c && n[1] === l;
    const q = (r, t) => (r * Math.cos(t)).toFixed(1) + ' ' + (-r * Math.sin(t)).toFixed(1), [x, y] = q(105, m).split(' ');
    const fill = d ? col[0] : cur ? 'var(--paper)' : 'transparent', tx = d ? col[1] : cur ? 'var(--ink)' : col[2];
    return `<g class="sec" data-c="${c}" data-l="${l}" role="button" tabindex="${o ? 0 : -1}" aria-disabled="${!o}" aria-label="${CH[c].t}, niveau ${l + 1}${d ? ', ' + d + ' étoiles sur 3' : o ? '' : ', verrouillé'}">
<path d="M0 0L${q(152, a)}A152 152 0 0 1 ${q(152, b)}Z" fill="${fill}" stroke="${col[2]}"/><text x="${x}" y="${+y + 6}" fill="${tx}" opacity="${o ? 1 : .45}">${l + 1}</text>${d ? `<text class="st" x="${x}" y="${+y + 24}" fill="${tx}">${'★'.repeat(d)}</text>` : ''}</g>`;
  }).join('') + '</svg>';
}
const tiers = (cls, f) => TIER.map((t, i) => `<section class="tier t${i}"><h2>${t}</h2><div class="wrap ${cls(i)}">${f(i)}</div></section>`).join('');
const PAGE = {
  cours: () => tiers(() => 'cards', i => CH.map((C, c) => C.tier !== i ? '' : `<button class="card" data-less="${c}"><svg data-th="${THUMB[c]}" data-seed="${c + 5}" aria-hidden="true"></svg><span><b>${C.t}</b><small>${seen(c)} sur ${COURS[c].length} propriétés acquises</small></span></button>`).join('')),
  themes: () => tiers(i => 'chs' + (i ? '' : ' four'), i => CH.map((C, c) => {
    if (C.tier !== i) return '';
    const o = chOpen(c), all = count(c) === 6, b = !o ? `<button class="line" data-test="${c}">Passer le test</button>` : all ? `<button class="line" data-inf="${c}">Sans fin</button>` : '';
    return `<div class="ch">${fan(c)}<div class="row"><div><h3>${C.t}</h3><p>${!o ? `S'ouvre après 4 niveaux de «\u00a0${CH[c - 1].t}\u00a0» ou avec le test` : all ? `Meilleure série sans faute : ${S.best[c] || 0}` : C.sub}</p></div>${b}</div></div>`;
  }).join('')),
  mix: () => `<section class="tier t0"><div class="wrap mix"><div><h2>Exercices en vrac</h2><p>Des exercices courts, tirés au hasard. Le thème n'est pas indiqué : il faut reconnaître la propriété qui sert.</p>
<div class="chips" role="group" aria-label="Notions tirées">${TIER.map((t, i) => `<button data-tier="${i}" aria-pressed="${S.mix.tiers.includes(i)}">${t}</button>`).join('')}</div>
<button class="big" id="draw">Tirer un exercice</button><dl><div><dt>Résolus</dt><dd>${S.mix.n}</dd></div><div><dt>Série sans faute</dt><dd>${S.mix.run}</dd></div><div><dt>Record</dt><dd>${S.mix.best}</dd></div></dl></div>
<div class="pic"><svg data-th="memeArc" data-seed="3" aria-hidden="true"></svg></div></div></section>`,
  pb: () => tiers(() => 'cards', i => PB.map((q, n) => q.tier !== i ? '' : `<button class="card" data-pb="${n}" ${pbOpen(n) ? '' : 'disabled'}><svg data-th="${q.gens[0]}" data-seed="${n + 11}" aria-hidden="true"></svg><span><b>${q.t}</b>${S.pb[n] ? `<small class="s" role="img" aria-label="${S.pb[n]} étoiles sur 3">${star(S.pb[n])}</small>` : `<small>${pbOpen(n) ? 'À résoudre' : 'Après le précédent'}</small>`}</span></button>`).join('')),
};
/* ---------- défis : 30 séries numérotées, les mêmes pour tous, toujours ouvertes ----------
   Les points s'additionnent dans un classement général qui ne repart jamais à zéro.
   race : { kind: 'defi' | 'sprint', code, rk (compte), who, i, start, t0 (début de la figure), pen, err, skip, log (points) } */
const LEV = { C: ['Facile', [0]], L: ['Intermédiaire', [1]], O: ['Difficile', [2]], M: ['Mélange', [0, 1, 2]] };
const SPRINT = 180, FIVE = 5, NB = 30, WORTH = [100, 200, 300];
const esc = s => String(s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const hash = s => { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 1; };
const mmss = t => { t = Math.max(0, Math.round(t)); return Math.floor(t / 60) + ':' + String(t % 60).padStart(2, '0'); };
const low = s => s.trim().toLowerCase(), pl = (n, w) => n + ' ' + w + (n > 1 ? 's' : '');
const keyOf = r => r.kind + '-' + (r.kind === 'sprint' ? r.code[0] : r.code);
const nameOf = r => r.kind === 'sprint' ? `Sprint, ${LEV[r.code[0]][0].toLowerCase()}` : `Défi ${r.code}`;
const left = r => SPRINT - (Date.now() - r.start) / 1000 - r.pen;
// valeur de la figure en cours : baisse avec le temps et les erreurs, jamais sous la moitié
const worth = r => { const b = WORTH[CH[S.cur.c].tier]; return Math.max(b / 2, Math.round(b - (Date.now() - r.t0) / 1000 - r.pen)); };
const face = r => r.kind === 'sprint' ? mmss(left(r)) : worth(r) + ' pts';
const MIXES = [[0, 0, 0, 0, 1], [0, 1, 1, 1, 2], [1, 1, 2, 2, 2]];
function item(r) { // la i-ème figure ne dépend que du code
  const R = mulberry(hash(r.kind + r.code) + r.i * 7919), n = r.code - 1, ts = r.kind === 'sprint' ? LEV[r.code[0]][1] : [MIXES[Math.floor(n / 10)][r.i]];
  const tier = ts[Math.floor(R() * ts.length)], cs = CH.map((_, c) => c).filter(c => CH[c].tier === tier), c = cs[Math.floor(R() * cs.length)];
  return [c, r.kind === 'sprint' ? Math.floor(R() * 3) : Math.min(5, Math.floor((n % 10) / 3) + Math.floor(R() * 3)), Math.floor(R() * 1e9)];
}
const played = (k, who) => !!S.tries[k + '|' + low(who)] || data().some(x => x.k === k && low(x.n) === low(who));
function race(kind, code) {
  const who = S.pseudo, k = kind + '-' + code, now = Date.now();
  const rk = kind === 'sprint' || !played(k, who); // un défi compte une seule fois, un sprint garde le record
  if (kind === 'defi') S.tries[k + '|' + low(who)] = 1; else code += '-' + any(1e9);
  leg({ kind, code: String(code), rk, who, i: 0, start: now, t0: now, pen: 0, err: 0, skip: 0, log: [] });
}
function leg(r, msg) {
  const [c, l, seed] = item(r); r.t0 = Date.now(); start('race', c, l, { c, l, mode: 'race', seed, found: [], miss: 0, tips: {}, run: 0, race: r });
  if (msg) say(msg, 'ok');
}
function step(ok) {
  const r = S.cur.race, sp = r.kind === 'sprint', v = ok ? sp ? 1 : worth(r) : 0; r.log.push(v); if (!ok) r.skip++;
  if (!sp) r.pen = 0; else if (!ok) r.pen += 10;
  r.i++; if (sp ? left(r) <= 0 : r.i >= FIVE) return finish(r);
  leg(r, (ok ? sp ? 'Trouvé !' : `Trouvé, ${v} points !` : 'Passée.') + ' Figure suivante.');
}

/* ---------- classement ----------
   En ligne si config.js donne l'adresse et la clé publique d'une base Supabase,
   sinon sur cet appareil. Un score non envoyé attend dans S.queue. Ligne : { k, n, v, e } */
const NET = window.CLASSEMENT && CLASSEMENT.url && CLASSEMENT.cle ? CLASSEMENT : null;
let LIVE = null, note = '', busy = null;
const data = () => LIVE ? [...LIVE, ...S.queue, ...S.scores.filter(x => !x.n)] : S.scores;
/* ---------- compte facultatif ----------
   Pseudo et mot de passe, gérés par Supabase Auth (le mot de passe n'est jamais gardé ici).
   Supabase demande un e-mail : on en fabrique un, sans boîte aux lettres, à partir du pseudo. */
const AK = 'chasse-angles-compte', DOM = 'joueurs.matteomiannay.github.io';
let AU = null, timer = 0, last = '', going = null, renew = null, state = '';
try { AU = NET && JSON.parse(localStorage.getItem(AK) || 'null'); } catch (e) {}
const keep = a => { AU = a; try { a ? localStorage.setItem(AK, JSON.stringify(a)) : localStorage.removeItem(AK); } catch (e) {} };
const mailOf = async who => { const h = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(low(who).normalize('NFC'))); return 'j' + [...new Uint8Array(h)].map(b => b.toString(16).padStart(2, '0')).join('').slice(0, 40) + '@' + DOM; };
async function http(path, o = {}) {
  const c = new AbortController(), t = setTimeout(() => c.abort(), 9000);
  try {
    const r = await fetch(NET.url.replace(/\/+$/, '') + path, { method: o.method || (o.body ? 'POST' : 'GET'), body: o.body && JSON.stringify(o.body), signal: c.signal,
      headers: { apikey: NET.cle, 'Content-Type': 'application/json', Prefer: o.prefer || 'return=minimal', ...(o.token ? { Authorization: 'Bearer ' + o.token } : {}) } });
    const x = await r.text(); let j = null; try { j = x ? JSON.parse(x) : null; } catch (e) {}
    if (!r.ok) throw Object.assign(Error(r.status), { status: r.status, code: j && (j.error_code || j.code) }); return j;
  } finally { clearTimeout(t); }
}
const session = (a, who) => ({ t: a.access_token, r: a.refresh_token, x: Date.now() + (a.expires_in || 3600) * 1000, id: a.user.id, n: who });
async function token() {
  if (!AU) return null;
  if (AU.x > Date.now() + 60000) return AU.t;
  const old = AU;
  return renew ||= http('/auth/v1/token?grant_type=refresh_token', { body: { refresh_token: old.r } }).then(a => { keep(session(a, old.n)); return AU.t; })
    .catch(e => { if (e.status >= 400 && e.status < 500 && e.status !== 429) { keep(null); S.pseudo = ''; } throw e; }).finally(() => { renew = null; });
}
const api = async (path, body, o = {}) => http('/rest/v1/' + path, { ...o, body, token: await token() });

/* progression : on fusionne toujours avec ce qui est en ligne, en gardant le meilleur des deux */
const MAXS = ['done', 'pb', 'cours', 'best'], num = v => Number.isFinite(+v) ? +v : 0;
const pack = () => JSON.stringify({ z: S.z || 0, open: S.open, ...Object.fromEntries([...MAXS, 'tries'].map(k => [k, S[k]])), mix: { n: S.mix.n, run: S.mix.run, best: S.mix.best } });
function merge(c) {
  if (!c || typeof c !== 'object') return;
  for (const k in c.tries || {}) S.tries[k] = 1;
  const cz = num(c.z), z = S.z || 0; if (cz < z) return; // remise à zéro plus récente ici
  if (cz > z) { S.z = cz; S.open = 0; for (const k of MAXS) S[k] = {}; Object.assign(S.mix, { n: 0, run: 0, best: 0 }); }
  S.open = Math.max(S.open, num(c.open)); for (const k of MAXS) for (const i in c[k] || {}) S[k][i] = Math.max(num(S[k][i]), num(c[k][i]));
  const m = c.mix || {}; if (num(m.n) > S.mix.n) { S.mix.n = num(m.n); S.mix.run = num(m.run); } S.mix.best = Math.max(S.mix.best, num(m.best));
}
function cloud() { if (NET && AU && pack() !== last) { clearTimeout(timer); timer = setTimeout(push, 2500); } }
function push() {
  return going ||= (async () => {
    try {
      const who = AU && AU.id; if (!who) return;
      const a = await api('progressions?select=donnees'); if (!AU || AU.id !== who) return;
      const was = pack(); merge(a[0] && a[0].donnees); const now = pack();
      if (!a[0] || JSON.stringify(a[0].donnees) !== now) await api('progressions?on_conflict=joueur', { joueur: who, donnees: JSON.parse(now) }, { prefer: 'resolution=merge-duplicates,return=minimal' });
      last = now; state = 'Progression sauvegardée.'; save(); if (was !== now && !p && !$('map').hidden && document.activeElement.tagName !== 'INPUT') { const y = scrollY; map(); scrollTo(0, y); }
    } catch (e) { state = 'Sauvegarde en ligne impossible pour l\'instant : la progression reste sur cet appareil et sera envoyée plus tard.'; }
    finally { going = null; if ($('etat')) $('etat').textContent = state; who(); }
  })();
}
// bouton de l'accueil
function who() { const b = $('acct'); b.hidden = !NET; b.textContent = AU ? AU.n : 'Compte (facultatif)'; }
async function enter(a, name) {
  keep(session(a, name)); const id = AU.id;
  if (S.qui && S.qui !== id) S = structuredClone(FRESH); // la progression locale est celle d'un autre compte
  S.qui = id; S.pseudo = name;
  for (const o of [S.tries, S.held]) for (const k of Object.keys(o)) if (k.endsWith('|')) { o[k + low(name)] = o[k]; if (o[k].race) o[k].race.who = name; delete o[k]; }
  for (const x of S.scores) if (!x.n) { x.n = name; S.queue.push({ ...x }); }
  save(); await push(); pull();
}
const RULES = `<p>Le jeu est entièrement accessible sans compte. Le compte est <b>facultatif</b> et ne sert qu'à deux choses :</p><ul><li>sauvegarder la progression, pour la retrouver sur un autre appareil ;</li><li>figurer dans les classements.</li></ul>`;
function account(mode = 'new', msg = '') {
  show('less'); p = null; S.cur = null; lesson = null; save(); scrollTo(0, 0);
  const top = `<div class="bar"><button data-home="${S.tab}" aria-label="Retour"><svg width="24" height="24" fill="none" stroke="currentColor" stroke-width="2.6"><path d="M15 4 7 12l8 8"/></svg></button><b>Compte</b></div>`;
  if (AU) {
    $('less').innerHTML = top + `<section class="tier t1"><div class="wrap acc"><h2 class="cl">${esc(AU.n)}</h2><p id="etat" role="status">${state}</p><div class="btns"><button class="big" id="out">Se déconnecter</button></div>
<form id="chg"><h3>Changer de mot de passe</h3><label for="np">Nouveau mot de passe</label><input id="np" type="password" minlength="8" maxlength="72" autocomplete="new-password" required><div class="btns"><button class="line">Changer</button></div><p id="err" role="alert"></p></form>
<h3>Supprimer le compte</h3><p>Le pseudo, la progression en ligne et les scores sont effacés définitivement.</p><div class="btns"><button class="line" id="del">Supprimer le compte</button></div></div></section>`;
    $('out').onclick = async () => { $('out').disabled = true; clearTimeout(timer); await push(); try { await http('/auth/v1/logout?scope=local', { body: {}, token: await token() }); } catch (e) {} leave(); };
    $('chg').onsubmit = async e => { e.preventDefault(); try { await http('/auth/v1/user', { method: 'PUT', body: { password: $('np').value }, token: await token() }); $('np').value = ''; $('err').textContent = 'Mot de passe changé.'; } catch (x) { $('err').textContent = explain(x); } };
    $('del').onclick = async () => {
      const b = $('del'); if (!b.dataset.sure) { b.dataset.sure = 1; b.textContent = 'Confirmer la suppression définitive'; return; }
      b.disabled = true; clearTimeout(timer); if (going) await going;
      try { await api('rpc/supprimer_compte', {}); leave(); } catch (x) { b.disabled = false; $('err').textContent = 'Suppression impossible pour l\'instant.'; }
    };
    return;
  }
  const nw = mode === 'new';
  $('less').innerHTML = top + `<section class="tier t1"><div class="wrap acc">${RULES}<div class="chips" role="group" aria-label="Action"><button data-acc="new" aria-pressed="${nw}">Créer un compte</button><button data-acc="in" aria-pressed="${!nw}">Se connecter</button></div>
<form id="log"><label for="un">Pseudo</label><input id="un" name="username" minlength="2" maxlength="16" autocomplete="username" autocapitalize="none" spellcheck="false" required>
<label for="pw">Mot de passe${nw ? ' (8 caractères au moins)' : ''}</label><input id="pw" name="password" type="password" ${nw ? 'minlength="8"' : ''} maxlength="72" autocomplete="${nw ? 'new-password' : 'current-password'}" required>
<label class="see"><input type="checkbox" id="see"> Afficher le mot de passe</label>
${nw ? '<p class="sm">Les pseudos et scores sont visibles par tous. Le mot de passe ne sert qu\'à vous permettre de vous reconnecter à votre compte, et n\'est pas accessible à l\'auteur du site.</p>' : '<p class="sm">Mot de passe oublié ? Il faut écrire à l\'auteur du site, qui peut en attribuer un nouveau.</p>'}
<p id="err" role="alert">${msg}</p><div class="btns"><button class="big" id="ok">${nw ? 'Créer le compte' : 'Se connecter'}</button><button type="button" class="line" data-home="${S.tab}">Continuer sans compte</button></div></form></div></section>`;
  $('see').onchange = e => { $('pw').type = e.target.checked ? 'text' : 'password'; };
  $('log').onsubmit = async e => {
    e.preventDefault(); const name = $('un').value.trim().replace(/\s+/g, ' '), pass = $('pw').value;
    if (name.length < 2) { $('err').textContent = 'Il faut un pseudo d\'au moins 2 caractères.'; return; }
    $('ok').disabled = true; $('err').textContent = 'Connexion en cours…';
    try {
      const email = await mailOf(name), a = await http(nw ? '/auth/v1/signup' : '/auth/v1/token?grant_type=password', { body: { email, password: pass, ...(nw ? { data: { pseudo: name } } : {}) } });
      if (!a.access_token) throw Object.assign(Error(), { code: 'confirm' });
      await enter(a, (a.user.user_metadata && a.user.user_metadata.pseudo) || name); map(); scrollTo(0, 0);
    } catch (x) { if ($('ok')) { $('ok').disabled = false; $('err').textContent = explain(x); } }
  };
}
const explain = x => ({ user_already_exists: 'Ce pseudo est déjà pris. Si c\'est le vôtre, choisissez « Se connecter ».', email_exists: 'Ce pseudo est déjà pris.', invalid_credentials: 'Pseudo ou mot de passe incorrect.', weak_password: 'Mot de passe trop simple : il faut au moins 8 caractères.', same_password: 'C\'est déjà le mot de passe actuel.', confirm: 'Les inscriptions ne sont pas encore ouvertes.', signup_disabled: 'Les inscriptions sont fermées pour le moment.' })[x.code] || (x.status === 429 ? 'Trop d\'essais : il faut patienter quelques minutes.' : x.status ? 'Le serveur a refusé la demande.' : 'Connexion impossible : vérifiez le réseau.');
function leave() { keep(null); S = structuredClone(FRESH); last = ''; state = ''; LIVE = null; save(); map('cours'); scrollTo(0, 0); }

async function sync() {
  note = '';
  try {
    while (AU && S.queue.length) {
      const q = S.queue[0];
      try { await api('scores', { defi: q.k, valeur: q.v, erreurs: q.e }); }
      catch (e) { if (![400, 409, 422].includes(e.status)) throw e; note = e.status === 409 ? 'Ce défi avait déjà été fait avec ce compte : le premier score reste.' : 'Le classement a refusé ce score.'; }
      S.queue.shift(); save();
    }
    const all = []; for (let o = 0; ; o += 1000) { const a = await api(`classement?select=defi,pseudo,valeur,erreurs&order=id.asc&limit=1000&offset=${o}`); all.push(...a); if (a.length < 1000) break; }
    LIVE = all.map(x => ({ k: String(x.defi), n: String(x.pseudo), v: +x.valeur || 0, e: +x.erreurs || 0 }));
  } catch (e) { note = 'Classement en ligne injoignable pour l\'instant. Rien n\'est perdu : le score sera envoyé à la prochaine visite.'; }
  paint();
}
// k = 'tout' : total des défis ; sinon le meilleur score de chacun à ce défi ou ce sprint
function ranking(k) {
  const by = {}, seen = new Set();
  for (const x of data()) {
    if (!x.n) continue; // joué sans compte : hors classement
    const w = low(x.n), me = by[w];
    if (k === 'tout') { if (!x.k.startsWith('defi-') || seen.has(w + x.k)) continue; seen.add(w + x.k); if (me) { me.v += x.v; me.c++; } else by[w] = { w, n: x.n, v: x.v, c: 1 }; }
    else if (x.k === k && (!me || x.v > me.v || x.v === me.v && x.e < me.e)) by[w] = { w, n: x.n, v: x.v, e: x.e };
  }
  return Object.values(by).sort((a, b) => b.v - a.v || (a.e || 0) - (b.e || 0));
}
function rows(k, n) {
  const a = ranking(k), me = low(S.pseudo), i = a.findIndex(x => x.w === me), no = x => a.findIndex(y => y.v === x.v && (y.e || 0) === (x.e || 0)) + 1;
  if (!a.length) return `<p class="nil">Encore personne au classement.</p>`;
  const li = (x, j) => `<li class="${j === i ? 'me' : ''}"><i>${no(x)}</i><span>${esc(x.n)}</span><small>${k === 'tout' ? pl(x.c, 'défi') : x.e ? pl(x.e, 'erreur') : 'sans erreur'}</small><b>${k.startsWith('sprint') ? pl(x.v, 'figure') : x.v + ' pts'}</b></li>`;
  return `<ol class="rk">${a.slice(0, n).map(li).join('')}${i >= n ? li(a[i], i) : ''}</ol>`;
}
const board = (k, n) => `<div data-rk="${k}" data-n="${n}">${rows(k, n)}</div>`;
const tiles = () => { const own = {}, me = low(S.pseudo); for (const x of data()) if (low(x.n) === me) own[x.k] ??= x.v; return [0, 1, 2].map(g => `<h3>${TIER[g]}</h3><div class="tiles">${Array.from({ length: 10 }, (_, j) => { const n = g * 10 + j + 1, v = own['defi-' + n], h = S.held['defi-' + n + '|' + me]; return `<button data-race="defi" data-n="${n}" class="${v !== undefined ? 'on' : ''}" aria-label="Défi ${n}${v !== undefined ? ', ' + v + ' points' : ''}"><b>${n}</b><small>${h ? 'en cours' : v !== undefined ? v + ' pts' : S.pseudo && played('defi-' + n, S.pseudo) ? '0 pt' : ''}</small></button>`; }).join('')}</div>`).join(''); };
function paint() {
  document.querySelectorAll('[data-rk]').forEach(x => { x.innerHTML = rows(x.dataset.rk, +x.dataset.n); });
  document.querySelectorAll('.note').forEach(x => { x.textContent = note; });
  if ($('grid')) $('grid').innerHTML = tiles();
}
const pull = () => { if (NET && !busy) busy = sync().finally(() => { busy = null; }); };
function finish(r) {
  const k = keyOf(r), sp = r.kind === 'sprint', v = r.log.reduce((a, b) => a + b, 0), row = { k, n: r.who, v, e: r.err };
  const old = sp && ranking(k).find(x => x.w === low(r.who)), rec = sp && v > 0 && (!old || v > old.v || v === old.v && r.err < old.e), ok = r.rk && v > 0 && (!sp || rec);
  if (ok) { S.scores.push(row); if (AU) S.queue.push(row); }
  S.cur = null; S.tab = 'defis'; p = null; lesson = null; save(); show('less'); scrollTo(0, 0);
  const nx = !sp && Array.from({ length: NB }, (_, j) => (+r.code + j) % NB + 1).find(n => !played('defi-' + n, r.who));
  $('less').innerHTML = `<div class="bar"><button data-home="defis" aria-label="Retour aux défis"><svg width="24" height="24" fill="none" stroke="currentColor" stroke-width="2.6"><path d="M15 4 7 12l8 8"/></svg></button><b>${nameOf(r)}</b></div>
<section class="res"><div><p>${sp ? 'Figures résolues' : 'Points gagnés'}</p><strong>${v}</strong><p>${r.err ? pl(r.err, 'erreur') : 'Aucune erreur'}${r.skip ? `, ${pl(r.skip, 'figure')} passée${r.skip > 1 ? 's' : ''}` : ''}. ${sp ? rec ? old ? 'Nouveau record !' : 'Premier sprint enregistré !' : v ? `Le record reste à ${old.v}.` : '' : !r.rk ? 'Entraînement : le premier score reste au classement.' : v ? `Bien joué${r.who ? ', ' + esc(r.who) : ''} !` : ''}${ok && NET && !AU ? ' Score gardé sur cet appareil : avec un compte, facultatif, il rejoint le classement.' : ''}</p>
<div class="btns">${sp ? `<button class="big" data-race="sprint">Rejouer</button>` : nx ? `<button class="big" data-race="defi" data-n="${nx}">Défi ${nx}</button>` : ''}<button class="line" data-home="defis">Tous les défis</button>${ok && NET && !AU ? '<button class="line" data-acc="new">Créer un compte</button>' : ''}</div></div></section>
<section class="tier t1"><div class="wrap duo top">${sp ? '' : `<div><h2 class="cl">Classement général</h2>${board('tout', 20)}</div>`}<div><h2 class="cl">${nameOf(r)}</h2>${board(k, 20)}</div></div><p class="wrap note" role="status"></p></section>`;
  pull();
}
setInterval(() => { // le chrono tourne même si la page est rechargée
  const r = p && S.cur && S.cur.race; if (!r) return;
  if (r.kind === 'sprint' && left(r) <= 0) return finish(r);
  $('stars').textContent = face(r);
}, 250);
PAGE.defis = () => { pull(); return `<section class="tier t0"><div class="wrap duo top"><div class="df">${NET ? `<p class="qui">${AU ? `Connecté : <b>${esc(AU.n)}</b>` : 'Jouer est possible sans compte. Pour figurer au classement et sauvegarder la progression, un compte facultatif suffit.'}</p><button class="line" data-acc="new">${AU ? 'Mon compte' : 'Créer un compte ou se connecter'}</button><p></p>` : `<label for="pseudo">Pseudo</label><input id="pseudo" maxlength="16" autocomplete="nickname" value="${esc(S.pseudo)}"><p id="bad" role="status"></p>`}
<h2>30 défis à points</h2><p>Chaque défi compte 5 figures, les mêmes pour tous. Une figure vaut 100, 200 ou 300 points selon le niveau. Elle perd 1 point par seconde et 10 par erreur, mais jamais plus de la moitié. Seul le premier essai compte, et tout s'additionne.</p></div><div><h2 class="cl">Classement général</h2>${board('tout', 10)}<p class="note" role="status">${note}</p></div></div><div class="wrap" id="grid">${tiles()}</div></section>
<section class="tier t1"><div class="wrap duo"><div class="df"><h2>Sprint de 3 minutes</h2><p>Le but : résoudre le plus de figures possible. Une erreur ou une figure passée coûte 10 s. Le nombre d'essais est libre, seul le record est gardé.</p><div class="chips" role="group" aria-label="Niveau">${Object.keys(LEV).map(k => `<button data-lev="${k}" aria-pressed="${S.lev === k}">${LEV[k][0]}</button>`).join('')}</div><button class="big" data-race="sprint">Lancer le sprint</button></div><div><h2 class="cl">Records, ${LEV[S.lev][0].toLowerCase()}</h2>${board('sprint-' + S.lev, 10)}</div></div></section>
<section class="tier t2"><div class="wrap"><p>${NET ? 'Le compte est facultatif : il sert uniquement à sauvegarder la progression et à figurer dans les classements.' : 'Ce classement réunit les joueurs de cet appareil.'}</p></div></section>`; };
let asked = '';
function launch(g) {
  const stop = t => { $('bad').textContent = t; $('pseudo').focus(); $('pseudo').scrollIntoView({ block: 'center' }); }, me = low(S.pseudo);
  if (!NET && !S.pseudo) return stop('Il faut d\'abord un pseudo.');
  if (!NET && !S.mine.includes(me)) { // pseudo nouveau sur cet appareil : est-il déjà pris ?
    if (asked !== me && data().some(x => low(x.n) === me)) { asked = me; return stop('Ce pseudo est déjà au classement. Si c\'est le vôtre, relancez ; sinon, choisissez-en un autre.'); }
    S.mine.push(me); save();
  }
  const n = g.dataset.n, q = 'defi-' + n + '|' + low(S.pseudo), h = S.held[q];
  if (h) { delete S.held[q]; return start('race', h.c, h.l, h); }
  n ? race('defi', n) : race('sprint', S.lev);
}
$('tiers').addEventListener('input', e => { if (e.target.id === 'pseudo') { S.pseudo = e.target.value.trim(); $('bad').textContent = ''; save(); paint(); } });
PAGE.exos = () => `<div class="sub"><div role="group" aria-label="Type d'exercices">${[['themes', 'Par thème'], ['mix', 'En vrac']].map(([k, t]) => `<button data-sub="${k}" aria-pressed="${S.sub === k}">${t}</button>`).join('')}</div></div>` + PAGE[S.sub]();
function map(tab) {
  if (tab) S.tab = tab; if (S.tab === 'themes' || S.tab === 'mix') { S.sub = S.tab; S.tab = 'exos'; } show('map'); p = null; S.cur = null; lesson = null; save();
  $('tabs').innerHTML = TABS.map(([k, t]) => `<button role="tab" id="tab-${k}" data-tab="${k}" aria-selected="${S.tab === k}">${t}</button>`).join('');
  $('tiers').innerHTML = PAGE[S.tab]();
  document.querySelectorAll('[data-th]').forEach(s => thumb(s, s.dataset.th, +s.dataset.seed, s.closest('.pic') ? 1.3 : 1.15));
  who();
  const n = next(), sum = o => Object.values(o).reduce((a, b) => a + b, 0), tot = sum(S.done) + sum(S.pb);
  $('go').textContent = n ? (tot ? 'Continuer : ' : 'Commencer : ') + `${CH[n[0]].t}, niveau ${n[1] + 1}` : 'Tirer un exercice';
  $('tot').textContent = `${tot} étoile${tot > 1 ? 's' : ''} sur ${CH.length * 18 + PB.length * 3}`;
  $('reset').textContent = 'Remettre à zéro'; $('reset').dataset.sure = '';
}

/* ---------- cours ---------- */
const LSEED = {}; // une figure d'exemple par propriété, fixe
function example(c, i) { let s = 40 + c * 10 + i, q; while (!(q = puzzle({ ...COURS[c][i].ex, lo: 1 }, s))) s++; return q; }
function learn(c, i) {
  show('less'); p = null; S.cur = null; S.tab = 'cours'; lesson = c; save();
  $('less').innerHTML = `<div class="bar"><button data-home aria-label="Retour au cours"><svg width="24" height="24" fill="none" stroke="currentColor" stroke-width="2.6"><path d="M15 4 7 12l8 8"/></svg></button><b>${CH[c].t}</b></div><div>` +
    COURS[c].map((q, n) => { const d = got(c, n) ? NEX : S.cours[id(c, n)] || 0; return `<section class="prop" id="prop-${n}"><div><svg class="f" data-n="${n}" role="img" aria-label="Exemple : ${q.t}"></svg><div><h2>${q.t}</h2><p>${q.s}</p><p class="why">Pourquoi ? ${q.w}</p><button class="go ${d >= NEX ? 'done' : ''}" data-ex="${n}">${d >= NEX ? 'Acquis ✓ Refaire 3 exercices' : d ? `Continuer : exercice ${d + 1} sur ${NEX}` : `S'exercer : ${NEX} exercices`}</button></div></div></section>`; }).join('') +
    `</div><div class="after"><div><span>Pour continuer : les exercices sur ce thème</span><button class="big" data-th-go="${c}">Voir les niveaux</button></div></div>`;
  lessonFigs(); if (i !== undefined) $('prop-' + i).scrollIntoView(); else scrollTo(0, 0);
}
function lessonFigs() {
  $('less').querySelectorAll('svg.f').forEach(s => {
    const q = LSEED[lesson + '-' + s.dataset.n] ||= example(lesson, +s.dataset.n), b = s.getBoundingClientRect(), w = {}, t = {};
    q.given.forEach(k => { w[k] = 'var(--wb)'; }); q.steps.forEach(k => { if (q.M.A[k]) w[k] = 'var(--yel)'; }); w[q.target] = 'var(--red)';
    for (const k in w) t[k] = Math.round(q.M.A[k].v) + '°';
    const circ = q.steps.map(k => q.N[k].circle).filter(Boolean);
    figure(s, q.M, { w: b.width, h: b.height, z: scale(b.width, b.height), wedges: w, texts: t, circ });
  });
}
$('less').onclick = e => {
  const x = e.target.closest('[data-ex]'), g = e.target.closest('[data-th-go]');
  const rc = e.target.closest('[data-race]'); if (rc) return launch(rc);
  const ac = e.target.closest('[data-acc]'); if (ac) return account(ac.dataset.acc);
  const hm = e.target.closest('[data-home]'); if (hm) { map(hm.dataset.home || 'cours'); scrollTo(0, 0); }
  if (x) { const n = +x.dataset.ex, k = id(lesson, n); if (S.cours[k] >= NEX) S.cours[k] = -1; start('cours', lesson, n); }
  if (g) { const c = +g.dataset.thGo; map('themes'); document.querySelector(`.sec[data-c="${c}"]`).closest('.ch').scrollIntoView({ block: 'center' }); }
};

/* ---------- partie ----------
   mode : cours (c, propriété) · lv niveau · test saut de chapitre · inf sans fin · mix en vrac · pb problème (c = numéro) */
const specOf = (m, c, l) => m === 'cours' ? COURS[c][l].ex : m === 'pb' ? PB[c] : level(c, l);
function start(mode, c, l, keep) {
  let seed = keep ? keep.seed : any(1e9), q;
  while (!(q = puzzle(specOf(mode, c, l), seed))) seed++;
  p = q;
  const run = mode === 'inf' && S.cur && S.cur.mode === 'inf' ? S.cur.run || 0 : 0;
  S.cur = keep || { c, l, mode, seed, found: [], miss: 0, tips: {}, run }; S.cur.tips ||= {};
  save(); focus = null; p.sel = p.target; p.inp = ''; zoom = false; $('board').classList.remove('zoom');
  if (document.activeElement) document.activeElement.blur(); // sinon Entrée reste sur le bouton qui vient d'être touché
  show('play'); $('pad').hidden = false; $('win').hidden = true; panel(false); scrollTo(0, 0);
  $('again').hidden = mode === 'race'; title(); $('data').innerHTML = facts().map(x => `<span>${x}</span>`).join('');
  say(mode === 'test' ? 'Une seule étoile perdue est permise.' : mode === 'pb' || mode === 'race' || !next() || next()[0] ? 'Angle cherché : le rouge.' : 'Angle cherché : le rouge. Toucher un autre angle permet de noter aussi sa valeur.');
  draw(); if (S.cur.won) win();
}
function title() {
  const { mode: m, c, l, run, race: r } = S.cur;
  if (r) return $('ttl').textContent = r.kind === 'sprint' ? `Sprint, ${r.log.filter(Boolean).length} résolue${r.log.filter(Boolean).length > 1 ? 's' : ''}` : `${nameOf(r)}, ${r.i + 1}/${FIVE}`;
  $('ttl').textContent = m === 'cours' ? COURS[c][l].t : m === 'pb' ? PB[c].t : m === 'mix' ? 'En vrac' : m === 'test' ? `Test : ${CH[c + 1].t}` : m === 'inf' ? `${CH[c].t}, série ${run}` : `${CH[c].t} ${l + 1}`;
}
function mix() {
  const cs = CH.map((_, c) => c).filter(c => S.mix.tiers.includes(CH[c].tier)); start('mix', cs[any(cs.length)], any(3));
}
function facts() {
  const F = p.M.F, out = [], ln = l => `(${l[0]}${l[l.length - 1]})`;
  F.C.forEach(C => { if (C.o) out.push(`${C.o} centre du cercle`); });
  F.L.forEach(l => F.C.forEach(C => { if (C.o && l.includes(C.o) && l.length > 2) out.push(`[${l[0]}${l[l.length - 1]}] diamètre`); }));
  const par = [...new Set(F.par.flat())]; if (F.par.length === 2) F.par.forEach(([a, b]) => out.push(`${ln(F.L[a])} ∥ ${ln(F.L[b])}`)); else if (par.length) out.push(par.map(i => ln(F.L[i])).join(' ∥ '));
  F.S.forEach(s => out.push(s.join(' = ')));
  F.perp.forEach(([V, a, b]) => out.push(`(${a}${V}) ⊥ (${V}${b})`));
  F.bis.forEach(([a, V, x, b]) => out.push(`[${V}${x}) bissectrice de ${hat(a + V + b)}`));
  F.tan.forEach(([T, l]) => out.push(`${ln(F.L[l])} tangente en ${T}`));
  return out;
}
const say = (t, k) => { $('msg').innerHTML = `<span>${t}</span>`; $('msg').className = k || ''; };
const name = k => { const a = p.M.A[k]; return hat(a.a + a.V + a.b); };
const known = k => p.given.includes(k) || p.M.right[k] || S.cur.found.includes(k);
const score = () => Math.max(1, 3 - S.cur.miss), starred = () => S.cur.mode !== 'cours';

function draw() {
  const { M } = p, box = $('fig').getBoundingClientRect(), w = {}, t = {}, won = S.cur.won;
  p.given.forEach(k => w[k] = 'var(--wb)'); S.cur.found.forEach(k => w[k] = 'var(--yel)');
  if (!S.cur.found.includes(p.target)) w[p.target] = 'var(--red)';
  if (focus) { for (const k in w) if (!focus.ks.includes(k)) delete w[k]; focus.ks.forEach((k, i) => { if (M.A[k]) w[k] = i ? 'var(--wb)' : 'var(--yel)'; }); }
  for (const k in w) t[k] = M.right[k] && !p.given.includes(k) ? '' : k === p.target && !S.cur.found.includes(k) && !focus ? '?' : Math.round(M.A[k].v) + '°';
  view = figure($('fig'), M, { w: box.width, h: box.height, z: scale(box.width, box.height), wedges: w, texts: t, sel: !focus && !won && p.sel, circ: focus && focus.circ });
  if (!zoom) { // la loupe se place dans le coin le plus vide
    const pts = Object.values(view.P), far = ([x, y]) => Math.min(...pts.map(q => Math.hypot(q[0] - x * view.W, q[1] - y * view.H)));
    const [x, y] = [[1, 1], [0, 1], [1, 0], [0, 0]].reduce((a, b) => far(b) > far(a) + 60 ? b : a), z = $('zoom').style;
    z.left = x ? 'auto' : '8px'; z.right = x ? '8px' : 'auto'; z.top = y ? 'auto' : '6px'; z.bottom = y ? '6px' : 'auto';
  }
  const c = S.cur;
  if (c.race) { $('stars').textContent = face(c.race); $('stars').setAttribute('aria-label', 'chrono'); } else $('stars').textContent = starred() ? star(score()) : `${Math.min(NEX, Math.max(0, S.cours[id(c.c, c.l)] || 0) + (won ? 0 : 1))}/${NEX}`;
  if (!c.race) $('stars').setAttribute('aria-label', starred() ? score() + ' étoiles sur 3' : 'exercice ' + $('stars').textContent);
  if (p.sel) $('sel').innerHTML = name(p.sel) + ' ='; $('val').textContent = (known(p.sel) ? Math.round(M.A[p.sel].v) : p.inp || '…') + '°';
}
$('zoom').onclick = () => {
  zoom = !zoom; $('board').classList.toggle('zoom', zoom); $('zoom').setAttribute('aria-pressed', zoom); draw();
  if (zoom) { const b = $('scroll'), v = view.P[p.M.A[p.sel].V], k = b.scrollWidth / view.W; b.scrollTo(v[0] * k - b.clientWidth / 2, v[1] * k - b.clientHeight / 2); }
};

/* ---------- toucher un angle ---------- */
$('fig').onclick = e => {
  if (!p || S.cur.won) return;
  const b = $('fig').getBoundingClientRect(), k = Math.min(b.width / view.W, b.height / view.H), M = p.M;
  const x = (e.clientX - b.left - (b.width - view.W * k) / 2) / k, y = (e.clientY - b.top - (b.height - view.H * k) / 2) / k;
  const v = M.names.filter(n => M.rays[n].length > 1).map(n => [Math.hypot(view.P[n][0] - x, view.P[n][1] - y), n]).sort((a, b) => a[0] - b[0])[0][1];
  const d = (Math.atan2(view.P[v][1] - y, x - view.P[v][0]) / RAD + 360) % 360, rs = M.rays[v], n = rs.length;
  const i = rs.findIndex((r, q) => { const w = (rs[(q + 1) % n].d - r.d + 360) % 360, t = (d - r.d + 360) % 360; return t < w; });
  const j = (i + 1) % n, ok = (a, c) => { const w = (rs[c].d - rs[a].d + 360) % 360; return w < 179.99 ? M.kk(v, a, c) : null; };
  const s = ok(i, j); if (!s || !M.A[s]) return;
  let pick = s; const c = p.sel && M.A[p.sel];
  if (c && c.V === v && p.sel !== s) { // secteur voisin : on réunit les deux
    let [a, z] = [c.i, c.j]; if ((rs[z].d - rs[a].d + 360) % 360 > 180) [a, z] = [z, a];
    const u = j === a ? ok(i, z) : i === z ? ok(a, j) : null; if (u) pick = u;
  }
  p.sel = pick; p.inp = ''; panel(false); say(known(pick) ? 'Cet angle est connu.' : pick === p.target ? 'C\'est l\'angle cherché.' : 'Toucher un secteur voisin agrandit l\'angle.'); draw();
};

/* ---------- saisie ---------- */
$('keys').innerHTML = ['1', '2', '3', '⌫', '4', '5', '6', '0', '7', '8', '9', 'Noter'].map(k => `<button data-k="${k}" ${k === '⌫' ? 'aria-label="Effacer"' : ''} class="${k === 'Noter' ? 'ok' : ''}">${k}</button>`).join('');
$('keys').onclick = e => { const b = e.target.closest('button'); if (b) press(b.dataset.k); };
addEventListener('keydown', e => {
  if (!p || S.cur.won || e.ctrlKey || e.metaKey) return;
  if (/^\d$/.test(e.key)) press(e.key); else if (e.key === 'Backspace') press('⌫'); else if (e.key === 'Enter' && e.target === document.body) press('Noter');
});
function press(k) {
  if (!p || S.cur.won || !p.sel) return;
  if (k === '⌫') p.inp = p.inp.slice(0, -1);
  else if (k !== 'Noter') { if (!known(p.sel) && p.inp.length < 3) p.inp += k; }
  else if (p.inp && !known(p.sel)) return check();
  draw();
}
function check() {
  const k = p.sel, v = +p.inp, n = p.N[k]; p.inp = '';
  if (!n || Math.abs(n.v - Math.round(n.v)) > 1e-4) { say('Cet angle ne sert pas ici.'); return draw(); }
  if (v !== Math.round(n.v)) {
    S.cur.miss++; if (S.cur.race) { S.cur.race.err++; S.cur.race.pen += 10; } save(); say(`${name(k)} ne vaut pas ${v}°${S.cur.race ? S.cur.race.kind === 'sprint' ? ' : 10 s de moins' : ' : 10 points de moins' : ''}.`, 'no'); draw();
    $('val').removeAttribute('data-shake'); void $('val').offsetWidth; $('val').setAttribute('data-shake', ''); return;
  }
  put(k);
}
function put(k) {
  S.cur.found.push(k); if (S.cur.tips.pas === k) delete S.cur.tips.pas; save(); panel(false);
  if (k === p.target) return win();
  say(`${name(k)} = ${Math.round(p.M.A[k].v)}°, noté.`, 'ok'); p.sel = p.target; draw();
}

/* ---------- indications déblocables ---------- */
const RULE = { plat: 'angle plat', opp: 'angles opposés par le sommet', tri: 'somme des angles d\'un triangle', adj: 'angles adjacents', tour: 'tour complet autour d\'un point', iso: 'triangle isocèle', equi: 'triangle équilatéral', isoR: 'réciproque du triangle isocèle', par: 'parallèles et sécante', bis: 'bissectrice', insc: 'angles inscrits', centre: 'angle au centre', diam: 'angle inscrit dans un demi-cercle', quad: 'quadrilatère inscrit', tang: 'angle tangente-corde', rayon: 'tangente perpendiculaire au rayon', cocy: 'réciproque : points cocycliques' };
const IDEA = [
  ['cocy', 'Un cercle utile n\'est pas dessiné. Il faut chercher un segment vu sous le même angle depuis deux points, ou deux angles opposés qui font 180° (deux angles droits, par exemple).'],
  ['isoR', 'Un triangle isocèle se cache : deux angles égaux dans un même triangle le trahissent. Les longueurs font le reste.'],
  ['tang', 'Au point de contact, l\'angle entre la tangente et une corde se retrouve sur le cercle, de l\'autre côté de la corde.'],
  ['rayon', 'Un rayon mené au point de contact donne un angle droit.'],
  ['centre', 'Le centre est une aide : l\'angle au centre et l\'angle inscrit qui regardent la même corde sont liés. Deux rayons donnent aussi un triangle isocèle.'],
  ['quad', 'Quatre points d\'un même cercle forment un quadrilatère : ses angles opposés sont liés.'],
  ['insc', 'Une même corde est vue sous le même angle depuis plusieurs points du cercle : lesquels ?'],
  ['equi', 'Un triangle équilatéral donne trois angles de 60° sans rien demander. Les longueurs égales donnent la suite.'],
  ['bis', 'Une bissectrice permet de passer d\'une moitié à l\'angle entier, et inversement.'],
  ['par', 'Une sécante transporte l\'angle d\'une parallèle à l\'autre.'],
  ['iso', 'Les longueurs égales sont la clé : un seul angle suffit pour connaître tout le triangle isocèle.'],
  ['', 'L\'un des triangles de la figure a déjà deux angles connus, ou presque.']];
function tips() {
  const rs = new Set(p.steps.map(k => p.N[k].r)), T = S.cur.tips, st = p.steps.find(k => p.M.A[k] && !S.cur.found.includes(k)), n = p.N[st];
  const why = n.par.filter(x => !p.M.A[x] && p.N[x].par).map(x => p.N[x].why).concat(n.why).join(', puis '), L = [];
  const ang = p.steps.filter(k => p.M.A[k]);
  if (p.steps.length > 2) L.push(['idee', 'L\'idée', IDEA.find(([r]) => !r || rs.has(r))[1]]);
  L.push(['props', 'Les propriétés utiles', [...rs].map(r => RULE[r]).join(', ') + '.']);
  if (ang.length > 3) L.push(['plan', 'Le plan', 'Dans l\'ordre : ' + ang.map(name).join(', puis ') + '.']);
  L.push(['pas', 'Le prochain angle', `${name(st)} : ${why}. <button class="line" id="give">Voir sa valeur</button>`]);
  return L.map(([k, t, x]) => ({ k, t, x, st, on: k === 'pas' ? T.pas === st : !!T[k] }));
}
function panel(on) {
  $('keys').hidden = on; $('tips').hidden = !on; $('hint').textContent = S.cur.race ? 'Passer' : on ? 'Clavier' : 'Indications'; $('hint').setAttribute('aria-expanded', on);
  if (!on) return;
  const L = tips(), cost = starred() && score() > 1;
  $('tips').innerHTML = L.map(q => q.on ? `<div class="tip"><b>${q.t}</b> ${q.x}</div>` : `<button class="tip lock" data-tip="${q.k}"><svg width="20" height="22" viewBox="0 0 20 22" aria-hidden="true"><path d="M5 10V6a5 5 0 0 1 10 0v4" fill="none" stroke="currentColor" stroke-width="2.4"/><rect x="2" y="10" width="16" height="11" rx="2" fill="currentColor"/></svg><b>${q.t}</b><span>${cost ? 'coûte 1 ★' : 'débloquer'}</span></button>`).join('');
}
$('hint').onclick = () => { if (S.cur.race) return step(false); if (!S.cur.won) panel($('tips').hidden); };
$('tips').onclick = e => {
  const b = e.target.closest('[data-tip]'), st = tips()[0].st;
  if (e.target.id === 'give') return put(st);
  if (!b) return;
  S.cur.tips[b.dataset.tip] = b.dataset.tip === 'pas' ? st : 1; S.cur.miss++; save();
  if (b.dataset.tip === 'pas') { p.sel = st; p.inp = ''; }
  panel(true); draw();
};

/* ---------- victoire et preuve ---------- */
function win() {
  if (S.cur.race) return step(true);
  const c = S.cur, n = score(), first = !c.won, m = c.mode; c.won = true; focus = null;
  let head = ['', 'Trouvé !', 'Bien vu !', 'Sans faute !'][n], nxt = 'Niveau suivant', go;
  if (m === 'cours') {
    const k = id(c.c, c.l); if (first) S.cours[k] = Math.max(0, S.cours[k] || 0) + 1;
    const end = S.cours[k] >= NEX; if (end) head = 'Propriété acquise !'; else if (n < 3) head = 'Trouvé !';
    nxt = end ? 'Retour au cours' : 'Exercice suivant'; go = end ? () => learn(c.c, c.l) : () => start('cours', c.c, c.l);
  } else if (m === 'lv') {
    if (first) S.done[id(c.c, c.l)] = Math.max(n, S.done[id(c.c, c.l)] || 0);
    const q = c.l < 5 ? [c.c, c.l + 1] : c.c < CH.length - 1 ? [c.c + 1, 0] : null; go = q ? () => start('lv', ...q) : () => map('pb'); nxt = !q ? 'Voir les problèmes' : c.l === 5 ? 'Thème suivant' : nxt;
  } else if (m === 'test') {
    if (n >= 2) { if (first) S.open = Math.max(S.open, c.c + 1); head = 'Test réussi !'; nxt = 'Entrer dans le thème'; go = () => start('lv', c.c + 1, 0); }
    else { head = 'Trop d\'aides ou d\'erreurs'; nxt = 'Retenter le test'; go = () => start('test', c.c, c.l); }
  } else if (m === 'inf') {
    if (first) { c.run = n === 3 ? c.run + 1 : 0; S.best[c.c] = Math.max(S.best[c.c] || 0, c.run); }
    nxt = 'Figure suivante'; go = () => start('inf', c.c, any(3) + 3); title();
  } else if (m === 'mix') {
    if (first) { S.mix.n++; S.mix.run = n === 3 ? S.mix.run + 1 : 0; S.mix.best = Math.max(S.mix.best, S.mix.run); }
    if (S.mix.run > 1) head = `${S.mix.run} sans faute !`; nxt = 'Exercice suivant'; go = mix;
  } else {
    if (first) S.pb[c.c] = Math.max(n, S.pb[c.c] || 0);
    const q = PB[c.c + 1]; go = q ? () => start('pb', c.c + 1, 0) : () => map('pb'); nxt = q ? 'Problème suivant' : 'Retour aux problèmes';
    if (q && !pbOpen(c.c + 1)) go = () => map('pb');
  }
  save();
  $('pad').hidden = true; $('win').hidden = false; $('win').scrollTop = 0;
  $('win').innerHTML = `<h2>${head}${starred() ? `<span role="img" aria-label="${n} étoiles sur 3">${star(n)}</span>` : ''}</h2><ol>` + p.steps.map(k => { const s = p.N[k]; return `<li><button data-s="${k}" aria-pressed="false">${p.M.A[k] ? `<b>${name(k)} = ${s.v}°</b><br>` : ''}${s.why[0].toUpperCase() + s.why.slice(1)}</button></li>`; }).join('') + `</ol><div class="act"><button id="redo">Autre figure</button><button class="p" id="nxt">${nxt}</button></div>`;
  $('nxt').onclick = go; $('redo').onclick = () => m === 'mix' ? mix() : start(m, c.c, c.l);
  $('redo').hidden = ['mix', 'inf'].includes(m) || m === 'cours';
  requestAnimationFrame(() => p && draw());
}
$('win').onclick = e => {
  const b = e.target.closest('[data-s]'); if (!b) return;
  const on = b.getAttribute('aria-pressed') === 'true', k = b.dataset.s, n = p.N[k];
  document.querySelectorAll('[data-s]').forEach(x => x.setAttribute('aria-pressed', 'false'));
  if (on) focus = null; else { b.setAttribute('aria-pressed', 'true'); focus = { ks: [k, ...n.par], circ: [k, ...n.par].map(x => p.N[x].circle).filter(Boolean) }; }
  draw();
};

/* ---------- navigation ---------- */
const tap = e => {
  const at = s => e.target.closest(s), s = at('.sec'), t = at('[data-test]'), i = at('[data-inf]'), c = at('[data-less]'), q = at('[data-pb]'), r = at('[data-tier]');
  if (s && s.getAttribute('aria-disabled') === 'false') start('lv', +s.dataset.c, +s.dataset.l);
  if (t) start('test', +t.dataset.test - 1, 5);
  if (i) { S.cur = null; start('inf', +i.dataset.inf, 3); }
  if (c) learn(+c.dataset.less);
  if (q && !q.disabled) start('pb', +q.dataset.pb, 0);
  if (r) { const n = +r.dataset.tier, a = S.mix.tiers; S.mix.tiers = a.includes(n) ? a.length > 1 ? a.filter(x => x !== n) : a : [...a, n]; const y = scrollY; map(); scrollTo(0, y); }
  if (at('#draw')) mix();
  if (at('[data-acc]')) return account();
  const g = at('[data-race]'), v = at('[data-lev]'), b = at('[data-sub]');
  if (b) { S.sub = b.dataset.sub; const y = scrollY; map(); scrollTo(0, y); }
  if (v) { S.lev = v.dataset.lev; const y = scrollY; map(); scrollTo(0, y); }
  if (g) launch(g);
};
$('tiers').onclick = tap;
$('tiers').onkeydown = e => { if ((e.key === 'Enter' || e.key === ' ') && e.target.closest('.sec')) { e.preventDefault(); tap(e); } };
$('tabs').onclick = e => { const b = e.target.closest('[data-tab]'); if (!b) return; map(b.dataset.tab); const y = document.querySelector('nav').offsetTop, h = document.querySelector('.hero').offsetHeight; if (scrollY > h) scrollTo(0, h); $('tab-' + S.tab).focus({ preventScroll: true }); };
$('acct').onclick = () => account();
$('go').onclick = () => { const n = next(); n ? start('lv', ...n) : mix(); };
$('back').onclick = () => { const c = S.cur; if (c.race) { if (c.race.kind === 'defi') S.held[keyOf(c.race) + '|' + low(c.race.who)] = c; // on pourra reprendre
   map('defis'); return scrollTo(0, document.querySelector('.hero').offsetHeight); } if (c.mode === 'cours') return learn(c.c, c.l); map({ pb: 'pb', mix: 'mix' }[c.mode] || 'themes'); const e = c.mode === 'mix' ? null : c.mode === 'pb' ? document.querySelector(`[data-pb="${c.c}"]`) : document.querySelector(`.sec[data-c="${c.c}"]`); if (e) (e.closest('.ch') || e).scrollIntoView({ block: 'center' }); else scrollTo(0, 0); };
$('again').onclick = () => { const c = S.cur; if (c.mode === 'mix') return mix(); if (c.mode === 'inf' && !c.won) c.run = 0; start(c.mode, c.c, c.l); };
$('reset').onclick = e => { const b = e.target; if (!b.dataset.sure) { b.dataset.sure = 1; b.textContent = 'Effacer toute la progression ?'; return; } S = { ...structuredClone(FRESH), z: Date.now(), qui: S.qui, tries: S.tries, scores: S.scores, held: S.held, pseudo: S.pseudo, mine: S.mine, queue: S.queue }; map(); scrollTo(0, 0); };
const ro = new ResizeObserver(() => { if (p) draw(); }); ro.observe($('board'));
addEventListener('resize', () => { if (lesson !== null && !$('less').hidden) lessonFigs(); });
if (NET) { // session d'abord, puis synchronisation ; aussi au retour sur la page
  S.pseudo = AU ? AU.n : ''; if (AU) push();
  document.addEventListener('visibilitychange', () => { if (AU && document.visibilityState === 'visible' && !p) push(); });
}
if (S.cur && (S.cur.mode === 'pb' ? PB : CH)[S.cur.c]) start(S.cur.mode, S.cur.c, S.cur.l, S.cur); else map();
}
