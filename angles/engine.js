/* Moteur de « Chasse aux angles »
   1. des structures (figures paramétrées, angles entiers par construction)
   2. des règles : chaque théorème devient une équation linéaire sur les angles
   3. une clôture déductive : on n'accepte un problème que si la réponse se
      déduit pas à pas des données, et on garde la preuve.                     */
(function (root) {
'use strict';
const RAD = Math.PI / 180, EPS = 1e-6;

/* ---------- outils ---------- */
function mulberry(a) {
  return function () {
    a |= 0; a = a + 0x6D2B79F5 | 0;
    let t = Math.imul(a ^ a >>> 15, 1 | a);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}
const pol = (c, deg, r) => [c[0] + r * Math.cos(deg * RAD), c[1] + r * Math.sin(deg * RAD)];
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const dirOf = (a, b) => (Math.atan2(b[1] - a[1], b[0] - a[0]) / RAD + 360) % 360;
const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
const side = (a, b, p) => Math.sign((b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]));
function meet(p, q, r, s) {
  const a = q[0] - p[0], b = q[1] - p[1], c = s[0] - r[0], d = s[1] - r[1], D = a * d - b * c;
  const t = ((r[0] - p[0]) * d - (r[1] - p[1]) * c) / D;
  return [p[0] + a * t, p[1] + b * t];
}
const foot = (p, a, b) => {
  const u = [b[0] - a[0], b[1] - a[1]], t = ((p[0] - a[0]) * u[0] + (p[1] - a[1]) * u[1]) / (u[0] ** 2 + u[1] ** 2);
  return mix(a, b, t);
};
function circum(a, b, c) {
  const d = 2 * (a[0] * (b[1] - c[1]) + b[0] * (c[1] - a[1]) + c[0] * (a[1] - b[1]));
  const n = p => p[0] ** 2 + p[1] ** 2;
  const o = [(n(a) * (b[1] - c[1]) + n(b) * (c[1] - a[1]) + n(c) * (a[1] - b[1])) / d,
             (n(a) * (c[0] - b[0]) + n(b) * (a[0] - c[0]) + n(c) * (b[0] - a[0])) / d];
  return { xy: o, r: dist(o, a) };
}
function segDist(p, a, b) {
  const u = [b[0] - a[0], b[1] - a[1]];
  const t = Math.max(0, Math.min(1, ((p[0] - a[0]) * u[0] + (p[1] - a[1]) * u[1]) / (u[0] ** 2 + u[1] ** 2)));
  return dist(p, mix(a, b, t));
}
const seg = (a, b) => a < b ? a + b : b + a;

/* ---------- structures ----------
   P points · L droites (points alignés, dans l'ordre) · C cercles {o,xy,r,pts}
   S classes de longueurs égales · par droites parallèles · perp [V,P,Q]
   bis [A,V,X,B] · tan [T, indice de droite, indice de cercle]                 */
function tools(R) {
  const ri = (a, b) => a + Math.floor(R() * (b - a + 1));
  const ev = (a, b) => 2 * ri(Math.ceil(a / 2), Math.floor(b / 2));
  const tri = (a, b) => ({ A: [0, 0], B: [1, 0], C: pol([0, 0], a, Math.sin(b * RAD) / Math.sin((a + b) * RAD)) });
  const arcs = (n, min) => {
    for (;;) {
      const p = []; let s = 360;
      for (let i = 0; i < n - 1; i++) { const x = ev(min, 360 - min * (n - 1)); p.push(x); s -= x; }
      if (s >= min) return p.concat(s);
    }
  };
  // n points sur le cercle unité, dans l'ordre trigonométrique
  const ring = (names, min) => {
    const P = {}; let t = 0; arcs(names.length, min).forEach((x, i) => { P[names[i]] = pol([0, 0], t, 1); t += x; });
    return P;
  };
  return { ri, ev, tri, arcs, ring };
}
const unit = pts => ({ xy: [0, 0], r: 1, pts });
const unitO = pts => ({ o: 'O', xy: [0, 0], r: 1, pts });

const G = {
  /* triangles */
  cevienne({ ri, tri }) {
    const a = ri(50, 105), b = ri(28, 65), P = tri(a, b);
    P.D = meet(P.A, pol(P.A, ri(20, a - 20), 1), P.B, P.C);
    return { P, L: ['AB', 'AC', 'BDC', 'AD'] };
  },
  exterieur({ ri, tri }) {
    const P = tri(ri(35, 95), ri(30, 75)); P.D = mix(P.B, P.C, 1.55);
    return { P, L: ['AB', 'AC', 'BCD'] };
  },
  papillon({ ri }) {
    const E = [0, 0], t = ri(50, 120), x = ri(35, 140 - t / 2), y = ri(30, 150 - t);
    const P = { E, A: pol(E, 0, 1), C: pol(E, 180, .95) };
    const x2 = Math.min(x, 150 - t);
    P.B = meet(E, pol(E, t, 1), P.A, pol(P.A, 180 - x2, 1));
    P.D = meet(E, pol(E, t + 180, 1), P.C, pol(P.C, -y, 1));
    return { P, L: ['AEC', 'BED', 'AB', 'CD'] };
  },
  deuxCeviennes({ ri, tri }) {
    const a = ri(50, 85), b = ri(45, 80), P = tri(a, b);
    P.D = meet(P.A, pol(P.A, ri(18, a - 18), 1), P.B, P.C);
    P.E = meet(P.B, pol(P.B, 180 - ri(18, b - 18), 1), P.A, P.C);
    P.F = meet(P.A, P.D, P.B, P.E);
    return { P, L: ['AB', 'AEC', 'BDC', 'AFD', 'BFE'] };
  },
  etoile({ ring }) {
    const P = ring('ABCDE', 52);
    const L = [['A', 'C'], ['C', 'E'], ['E', 'B'], ['B', 'D'], ['D', 'A']];
    const X = (n, p, q, r, s) => { P[n] = meet(P[p], P[q], P[r], P[s]); };
    X('P', 'A', 'C', 'E', 'B'); X('Q', 'A', 'C', 'B', 'D'); X('R', 'C', 'E', 'B', 'D'); X('S', 'C', 'E', 'D', 'A'); X('T', 'E', 'B', 'D', 'A');
    return { P, L: ['APQC', 'CRSE', 'ETPB', 'BQRD', 'DSTA'] };
  },
  /* isocèles */
  iso({ ev, tri }) {
    const a = ev(28, 120), b = 90 - a / 2, T = tri(b, b);
    const P = { A: T.C, B: T.A, C: T.B }; P.D = mix(P.B, P.C, 1.45);
    return { P, L: ['AB', 'AC', 'BCD'], S: [['AB', 'AC']] };
  },
  isoDansIso({ ev, tri }) {
    const a = ev(28, 52), b = 90 - a / 2, T = tri(b, b), P = { A: T.C, B: T.A, C: T.B };
    P.D = meet(P.B, pol(P.B, a, 1), P.A, P.C);
    return { P, L: ['AB', 'ADC', 'BC', 'BD'], S: [['AB', 'AC'], ['BC', 'BD']] };
  },
  isoAdjacents({ ri }) {
    const x = ri(22, 38), P = { B: [0, 0], D: [1, 0] };
    P.A = pol(P.D, 2 * x, 1); P.C = [P.A[0] * 2 - 1, 0];
    return { P, L: ['AB', 'AC', 'BDC', 'AD'], S: [['AD', 'BD', 'AC']] };
  },
  isoMediane({ ri }) {
    const x = ri(22, 68), D = [0, 0], P = { D, B: [-1, 0], C: [1, 0], A: pol(D, 2 * x, 1) };
    P.E = pol(P.C, 0, .7);
    return { P, L: ['AB', 'AC', 'BDCE', 'AD'], S: [['AD', 'BD', 'CD']] };
  },
  equilateral({ ev }) {
    const a = ev(30, 100), A = [0, 0];
    const P = { A, B: pol(A, 0, 1), C: pol(A, a, 1), D: pol(A, -60, 1) };
    return { P, L: ['AB', 'AC', 'BC', 'AD', 'BD', 'CD'], S: [['AB', 'AC', 'AD', 'BD']] };
  },
  zigzag({ ri }) {
    const x = ri(15, 21), A = [0, 0], c = Math.cos(x * RAD);
    const P = { A, B: [1, 0], C: pol(A, x, 2 * c) };
    P.D = [2 * P.C[0] - 1, 0];
    P.E = pol(A, x, 2 * P.D[0] * c - 2 * c);
    return { P, L: ['ABD', 'ACE', 'BC', 'CD', 'DE'], S: [['AB', 'BC', 'CD', 'DE']] };
  },
  /* parallèles */
  secante({ ri }) {
    const t = ri(38, 142), P = { M: [0, 0] };
    P.N = pol(P.M, t, 1 / Math.sin(t * RAD));
    P.A = [-1.1, 0]; P.B = [1.1, 0]; P.C = [P.N[0] - 1.1, P.N[1]]; P.D = [P.N[0] + 1.1, P.N[1]];
    P.E = mix(P.N, P.M, 1.7); P.F = mix(P.M, P.N, 1.7);
    return { P, L: ['AMB', 'CND', 'EMNF'], par: [[0, 1]] };
  },
  thales({ ri, tri }) {
    const P0 = tri(ri(38, 85), ri(38, 80)), k = .45 + ri(0, 15) / 100;
    const P = { A: P0.C, B: P0.A, C: P0.B }; P.D = mix(P.A, P.B, k); P.E = mix(P.A, P.C, k);
    return { P, L: ['ADB', 'AEC', 'BC', 'DE'], par: [[2, 3]] };
  },
  trapeze({ ri }) {
    const a = ri(24, 55), b = ri(24, 55), P = { A: [0, 0], B: [1, 0] };
    P.X = meet(P.A, pol(P.A, a, 1), P.B, pol(P.B, 180 - b, 1));
    const k = 1.55 + ri(0, 25) / 100; P.C = mix(P.A, P.X, k); P.D = mix(P.B, P.X, k);
    return { P, L: ['AB', 'CD', 'AXC', 'BXD', 'AD'], par: [[0, 1]] };
  },
  coude({ ri }) {
    const a = ri(28, 65), b = ri(28, 65), M = [0, 0];
    const P = { M, N: [1.3, 0], P: pol(M, a, .9 / Math.sin(a * RAD)), Q: pol(M, -b, .8 / Math.sin(b * RAD)) };
    P.A = [P.P[0] + 1.1, P.P[1]]; P.B = [P.Q[0] + 1.1, P.Q[1]];
    return { P, L: ['PA', 'MN', 'QB', 'MP', 'MQ'], par: [[0, 1], [1, 2], [0, 2]] };
  },
  parSommet({ ri, tri }) {
    const T = tri(ri(35, 80), ri(35, 80)), A = T.C;
    return { P: { A, B: T.A, C: T.B, D: [A[0] - .75, A[1]], E: [A[0] + .75, A[1]] }, L: ['AB', 'AC', 'BC', 'DAE'], par: [[2, 3]] };
  },
  parallelogramme({ ri }) {
    const x = ri(27, 55), A = [0, 0], P = { A, B: [1.65, 0], D: pol(A, 2 * x, 1) };
    P.C = [P.B[0] + P.D[0], P.D[1]]; P.E = [P.D[0] + 1, P.D[1]];
    return { P, L: ['AB', 'DEC', 'AD', 'BC', 'AE', 'BE'], par: [[0, 1], [2, 3]], bis: [['D', 'A', 'E', 'B']] };
  },
  /* bissectrices et hauteurs */
  bissectrice({ ri, ev, tri }) {
    const a = ev(44, 110), P = tri(a, ri(28, 60));
    P.D = meet(P.A, pol(P.A, a / 2, 1), P.B, P.C);
    return { P, L: ['AB', 'AC', 'BDC', 'AD'], bis: [['B', 'A', 'D', 'C']] };
  },
  incentre({ ev, tri }) {
    const a = ev(44, 88), b = ev(44, 88), P = tri(a, b);
    P.D = meet(P.A, pol(P.A, a / 2, 1), P.B, P.C); P.E = meet(P.B, pol(P.B, 180 - b / 2, 1), P.A, P.C);
    P.I = meet(P.A, P.D, P.B, P.E);
    return { P, L: ['AB', 'AEC', 'BDC', 'AID', 'BIE'], bis: [['B', 'A', 'I', 'C'], ['A', 'B', 'I', 'C']] };
  },
  hauteurBissectrice({ ri, tri }) {
    const b = ri(26, 42); let c = ri(b + 30, 80); if ((b + c) % 2) c--;
    const T = tri(b, c), P = { A: T.C, B: T.A, C: T.B };
    P.H = foot(P.A, P.B, P.C);
    const a = 180 - b - c; P.D = meet(P.A, pol(P.A, dirOf(P.A, P.B) + a / 2, 1), P.B, P.C);
    return { P, L: ['AB', 'AC', 'BDHC', 'AH', 'AD'], perp: [['H', 'A', 'B']], bis: [['B', 'A', 'D', 'C']] };
  },
  deuxHauteurs({ ri, tri }) {
    const T = tri(ri(50, 76), ri(50, 76)), P = { A: T.C, B: T.A, C: T.B };
    P.E = foot(P.B, P.A, P.C); P.F = foot(P.C, P.A, P.B); P.H = meet(P.B, P.E, P.C, P.F);
    return { P, L: ['AFB', 'AEC', 'BC', 'BHE', 'CHF'], perp: [['E', 'B', 'A'], ['F', 'C', 'A']] };
  },
  rectangleHauteur({ ri, tri }) {
    const b = ri(26, 64), T = tri(b, 90 - b), P = { A: T.C, B: T.A, C: T.B };
    P.H = foot(P.A, P.B, P.C);
    return { P, L: ['AB', 'AC', 'BHC', 'AH'], perp: [['A', 'B', 'C'], ['H', 'A', 'B']] };
  },
  /* angle inscrit */
  centre({ ring }) {
    return { P: Object.assign(ring('ABM', 60), { O: [0, 0] }), L: ['OA', 'OB', 'MA', 'MB', 'AB'], C: [unitO('ABM')] };
  },
  memeArc({ ring }) {
    const P = ring('ABMN', 44); P.X = meet(P.A, P.M, P.B, P.N);
    return { P, L: ['AXM', 'BXN', 'AN', 'BM'], C: [unit('ABMN')] };
  },
  diametre({ ev, ri }) {
    const O = [0, 0], c = ev(50, 130), P = { O, A: pol(O, 180, 1), B: pol(O, 0, 1), C: pol(O, c, 1), D: pol(O, -ev(50, 130), 1) };
    return { P, L: ['AOB', 'AC', 'BC', 'CD', 'AD'], C: [unitO('ABCD')] };
  },
  troisRayons({ ring }) {
    const P = Object.assign(ring('ABC', 84), { O: [0, 0] });
    return { P, L: ['AB', 'BC', 'CA', 'OA', 'OB', 'OC'], C: [unitO('ABC')] };
  },
  centreMemeArc({ ring }) {
    const P = Object.assign(ring('ABMN', 46), { O: [0, 0] });
    return { P, L: ['OA', 'OB', 'MA', 'MB', 'NA', 'NB'], C: [unitO('ABMN')] };
  },
  /* quadrilatères inscrits */
  quadExt({ ring }) {
    const P = ring('ABCD', 50); P.E = mix(P.D, P.C, 1.5);
    return { P, L: ['AB', 'BC', 'DCE', 'AD', 'AC'], C: [unit('ABCD')] };
  },
  quadDiag({ ring }) {
    const P = ring('ABCD', 50); P.X = meet(P.A, P.C, P.B, P.D);
    return { P, L: ['AB', 'BC', 'CD', 'AD', 'AXC', 'BXD'], C: [unit('ABCD')] };
  },
  quadCentre({ ring }) {
    const P = Object.assign(ring('ABCD', 50), { O: [0, 0] });
    return { P, L: ['AB', 'BC', 'CD', 'AD', 'OB', 'OD'], C: [unitO('ABCD')] };
  },
  quadSecantes({ ev }) {
    const O = [0, 0], a = ev(20, 40), b = ev(90, 130), c = ev(20, 40), d = ev(90, 130);
    const P = { B: pol(O, a, 1), A: pol(O, b, 1), C: pol(O, -c, 1), D: pol(O, -d, 1) };
    P.E = meet(P.A, P.B, P.D, P.C);
    return { P, L: ['ABE', 'DCE', 'BC', 'AD', 'AC'], C: [unit('ABCD')] };
  },
  quadDiametre({ ev }) {
    const O = [0, 0], b = ev(100, 145), c = ev(35, 80), P = { O, A: [-1, 0], D: [1, 0], B: pol(O, b, 1), C: pol(O, c, 1) };
    P.X = meet(P.A, P.C, P.B, P.D);
    return { P, L: ['AOD', 'AB', 'BC', 'CD', 'AXC', 'BXD'], C: [unitO('ABCD')] };
  },
  /* tangentes */
  tangenteCorde({ ev }) {
    const O = [0, 0], a = ev(50, 130), b = ev(a + 60, 310), T = pol(O, 0, 1);
    return { P: { T, A: pol(O, a, 1), B: pol(O, b, 1), P: [1, 1.15], Q: [1, -1.15] }, L: ['PTQ', 'TA', 'TB', 'AB'], C: [unit('TAB')], tan: [['T', 0, 0]] };
  },
  deuxTangentes({ ev }) {
    const O = [0, 0], h = ev(40, 66), P = { O, P: [1 / Math.cos(h * RAD), 0], A: pol(O, h, 1), B: pol(O, -h, 1), C: pol(O, ev(140, 220), 1) };
    return { P, L: ['PA', 'PB', 'OA', 'OB', 'CA', 'CB', 'AB'], C: [unitO('ABC')], tan: [['A', 0, 0], ['B', 1, 0]], S: [['PA', 'PB']] };
  },
  tangenteSecante({ ev }) {
    const O = [0, 0], T = pol(O, 90, 1), a = ev(20, 55), b = ev(200, 290);
    const P = { T, A: pol(O, a, 1), B: pol(O, b, 1) };
    P.P = meet(P.A, P.B, T, [1, 1]); P.Q = [-1, 1];
    return { P, L: ['PTQ', 'PAB', 'TA', 'TB'], C: [unit('TAB')], tan: [['T', 0, 0]] };
  },
  tangenteDiametre({ ev }) {
    const O = [0, 0], T = pol(O, -90, 1), a = ev(-40, 50), P = { O, T, S: [0, 1], A: pol(O, a, 1), P: [1.15, -1], Q: [-1.15, -1], B: pol(O, ev(140, 220), 1) };
    return { P, L: ['QTP', 'TOS', 'TA', 'SA', 'BT', 'BA'], C: [unitO('TSAB')], tan: [['T', 0, 0]] };
  },
  /* cocyclicité */
  diagonales({ ring }) {
    const P = ring('ABCD', 50); P.X = meet(P.A, P.C, P.B, P.D);
    return { P, L: ['AB', 'BC', 'CD', 'AD', 'AXC', 'BXD'] };
  },
  projetes({ ri }) {
    const A = [0, 0], a = ri(24, 48), b = ri(24, 48), P = { A, P: [1, 0], B: pol(A, a, 1.4), C: pol(A, -b, 1.4) };
    P.M = foot(P.P, A, P.B); P.N = foot(P.P, A, P.C);
    return { P, L: ['AMB', 'ANC', 'PM', 'PN', 'AP', 'MN'], perp: [['M', 'P', 'A'], ['N', 'P', 'A']] };
  },
  orthique({ ri, tri }) {
    const T = tri(ri(52, 74), ri(52, 74)), P = { A: T.C, B: T.A, C: T.B };
    P.E = foot(P.B, P.A, P.C); P.F = foot(P.C, P.A, P.B); P.H = meet(P.B, P.E, P.C, P.F);
    return { P, L: ['AFB', 'AEC', 'BC', 'BHE', 'CHF', 'EF', 'AH'], perp: [['E', 'B', 'A'], ['F', 'C', 'A']] };
  },
  orthiqueComplet({ ri, tri }) {
    const T = tri(ri(52, 74), ri(52, 74)), P = { A: T.C, B: T.A, C: T.B };
    P.D = foot(P.A, P.B, P.C); P.E = foot(P.B, P.A, P.C); P.F = foot(P.C, P.A, P.B); P.H = meet(P.B, P.E, P.C, P.F);
    return { P, L: ['AFB', 'AEC', 'BDC', 'AHD', 'BHE', 'CHF', 'DE', 'DF'], perp: [['D', 'A', 'B'], ['E', 'B', 'A'], ['F', 'C', 'A']] };
  },
  reim({ ri }) {
    // deux cercles sécants en A et B, une sécante par A, une par B
    const A = [0, .5], B = [0, -.5], c = ri(28, 50), d = ri(28, 50), s = ri(-16, 16), t = ri(-16, 16);
    const P = { A, B };
    const on = (V, W, dir, ang) => { // point X sur la droite (V,dir) avec angle VXW = ang
      const x = Math.abs(((dirOf(V, W) - dir + 540) % 360) - 180), l = Math.sin((180 - x - ang) * RAD) / Math.sin(ang * RAD);
      return pol(V, dir, l);
    };
    P.C = on(A, B, 180 + s, c); P.D = on(A, B, s, d); P.E = on(B, A, 180 + t, c); P.F = on(B, A, t, d);
    const c1 = circum(A, B, P.C), c2 = circum(A, B, P.D);
    return { P, L: ['CAD', 'EBF', 'AB', 'CE', 'DF'], C: [{ ...c1, pts: 'ABCE' }, { ...c2, pts: 'ABDF' }] };
  },
};

/* ---------- petites figures pour le cours ---------- */
Object.assign(G, {
  triangle({ ri, tri }) { return { P: tri(ri(35, 95), ri(35, 70)), L: ['AB', 'AC', 'BC'] }; },
  isoSimple({ ev, tri }) {
    const a = ev(30, 116), b = 90 - a / 2, T = tri(b, b);
    return { P: { A: T.C, B: T.A, C: T.B }, L: ['AB', 'AC', 'BC'], S: [['AB', 'AC']] };
  },
  isoReciproque({ ri, ev }) {
    const b = ri(48, 70), t = 180 - 2 * b, A = [0, 0], c = ev(26, 70);
    return { P: { A, B: pol(A, 0, 1), C: pol(A, t, 1), D: pol(A, t + c, 1) }, L: ['AB', 'AC', 'AD', 'BC', 'BD'], S: [['AC', 'AD']] };
  },
});

/* ---------- grandes figures pour les problèmes ---------- */
// range des points alignés dans l'ordre où ils se trouvent sur la droite
const ord = (P, l) => { const a = P[l[0]], u = [P[l[1]][0] - a[0], P[l[1]][1] - a[1]], t = q => (P[q][0] - a[0]) * u[0] + (P[q][1] - a[1]) * u[1]; return [...l].sort((x, y) => t(x) - t(y)).join(''); };
Object.assign(G, {
  ceviennesParallele({ ri, tri }) {
    const a = ri(50, 85), b = ri(45, 80), P = tri(a, b);
    P.D = meet(P.A, pol(P.A, ri(24, a - 18), 1), P.B, P.C); P.E = meet(P.B, pol(P.B, 180 - ri(18, b - 18), 1), P.A, P.C);
    P.F = meet(P.A, P.D, P.B, P.E); P.G = meet(P.A, P.D, P.C, [P.C[0] + 1, P.C[1]]);
    return { P, L: ['AB', 'AEC', 'BDC', 'AFDG', 'BFE', 'CG'], par: [[0, 5]] };
  },
  bissectricesParalleles({ ev }) {
    const t = ev(56, 124), M = [0, 0], N = pol(M, -t, 1 / Math.sin(t * RAD)), P = { M, N };
    P.K = meet(M, pol(M, -t / 2, 1), N, pol(N, 90 - t / 2, 1)); P.P = meet(M, P.K, N, [N[0] + 1, N[1]]);
    P.A = [-.6, 0]; P.B = [Math.max(.9, P.P[0] * .8), 0]; P.C = [N[0] - .6, -1]; P.D = [P.P[0] + .6, -1];
    return { P, L: ['AMB', 'CNPD', 'MN', 'MKP', 'NK'], par: [[0, 1]], bis: [['N', 'M', 'K', 'B'], ['M', 'N', 'K', 'P']] };
  },
  losange({ ev }) {
    const a = ev(74, 106), A = [0, 0], D = pol(A, a, 1);
    return { P: { A, B: [1, 0], C: [D[0] + 1, D[1]], D, E: pol(A, 60, 1) }, L: ['AB', 'BC', 'CD', 'AD', 'AE', 'BE', 'CE', 'DE'], S: [['AB', 'BC', 'CD', 'AD', 'AE', 'BE']], par: [[0, 2], [1, 3]] };
  },
  paralleleIncentre({ ev, tri }) {
    const b = ev(46, 84), c = ev(46, 84), T = tri(b, c), P = { A: T.C, B: T.A, C: T.B };
    P.I = meet(P.B, pol(P.B, b / 2, 1), P.C, pol(P.C, 180 - c / 2, 1)); const h = [P.I[0] + 1, P.I[1]];
    P.D = meet(P.I, h, P.A, P.B); P.E = meet(P.I, h, P.A, P.C);
    return { P, L: ['ADB', 'AEC', 'BC', 'DIE', 'BI', 'CI'], par: [[2, 3]], bis: [['D', 'B', 'I', 'C'], ['E', 'C', 'I', 'B']] };
  },
  etoileInscrite(T) { const F = G.etoile(T); F.C = [unit('ABCDE')]; return F; },
  hauteurRayon({ ring }) {
    const P = Object.assign(ring('ABC', 84), { O: [0, 0] }); P.H = foot(P.A, P.B, P.C);
    return { P, L: ['AB', 'AC', 'BHC', 'AH', 'OA', 'OB', 'OC'], C: [unitO('ABC')], perp: [['H', 'A', 'B']] };
  },
  quadComplet({ ring }) {
    const P = ring('ABCD', 40); P.E = meet(P.A, P.B, P.D, P.C); P.F = meet(P.A, P.D, P.B, P.C); P.X = meet(P.A, P.C, P.B, P.D);
    if (Math.hypot(...P.E) > 2.7 || Math.hypot(...P.F) > 2.7) return null; // sinon le cercle devient minuscule
    return { P, L: [ord(P, 'ABE'), ord(P, 'DCE'), ord(P, 'ADF'), ord(P, 'BCF'), 'AXC', 'BXD'], C: [unit('ABCD')] };
  },
  tangentesDiametre({ ev }) {
    const O = [0, 0], h = ev(40, 64), P = { O, P: [1 / Math.cos(h * RAD), 0], A: pol(O, h, 1), B: pol(O, -h, 1), D: pol(O, 180 + h, 1), C: pol(O, h + ev(40, 140), 1) };
    return { P, L: ['PA', 'PB', 'AOD', 'OB', 'AB', 'BD', 'AC', 'BC'], C: [unitO('ABCD')], tan: [['A', 0, 0], ['B', 1, 0]], S: [['PA', 'PB']] };
  },
  poleSud({ ev }) {
    const O = [0, 0], a = ev(46, 80), b = ev(40, 134 - a), P = { B: pol(O, 0, 1), C: pol(O, 2 * a, 1), A: pol(O, 2 * a + 2 * b, 1), S: pol(O, a, 1) };
    P.I = meet(P.A, P.S, P.B, pol(O, 2 * a + b, 1)); P.K = meet(P.A, P.S, P.B, P.C);
    return { P, L: ['AB', 'AC', 'BKC', 'AIKS', 'BI', 'CI', 'BS', 'CS'], C: [unit('ABCS')], bis: [['B', 'A', 'I', 'C'], ['A', 'B', 'I', 'C'], ['A', 'C', 'I', 'B']] };
  },
  reimTangente(T) {
    const F = G.reim(T), c = F.C[0], d = dirOf(c.xy, F.P.C);
    F.P.T = pol(F.P.C, d + 90, .75); F.P.U = pol(F.P.C, d - 90, .75); F.L.push('TCU'); F.tan = [['C', 5, 0]];
    return F;
  },
  miquel({ ri, tri }) {
    const a = ri(48, 76), b = ri(48, 76), P = tri(a, b), t = ri(62, 118);
    P.M = meet(P.A, pol(P.A, ri(20, a - 20), 1), P.B, pol(P.B, 180 - ri(20, b - 20), 1));
    const on = (a, b) => meet(P.M, pol(P.M, dirOf(P[a], P[b]) - t, 1), P[a], P[b]);
    P.D = on('B', 'C'); P.E = on('C', 'A'); P.F = on('A', 'B');
    const L = [ord(P, 'ABF'), ord(P, 'BCD'), ord(P, 'CAE'), 'DM', 'EM', 'FM', 'AM', 'BM', 'EF', 'DF'];
    if (L[0][1] !== 'F' || L[1][1] !== 'D' || L[2][1] !== 'E') return null;
    return { P, L, C: [{ ...circum(P.A, P.E, P.F), pts: 'AEFM' }, { ...circum(P.B, P.D, P.F), pts: 'BDFM' }, { ...circum(P.C, P.D, P.E), pts: 'CDEM' }] };
  },
  simson({ ring }) {
    const P = ring('ABPC', 40); P.D = foot(P.P, P.B, P.C); P.F = foot(P.P, P.A, P.B);
    return { P, L: [ord(P, 'ABF'), ord(P, 'BCD'), 'AC', 'DP', 'FP', 'BP', 'CP', 'DF'], C: [unit('ABCP')], perp: [['D', 'P', 'B'], ['F', 'P', 'B']] };
  },
  orthiqueTotal(T) { const F = G.orthiqueComplet(T); F.L.push('EF'); return F; },
});

/* ---------- compilation d'une figure en équations ---------- */
function compile(F) {
  const P = F.P, names = Object.keys(P), rays = {}, rayOf = {}, A = {};
  F.C = F.C || []; F.S = F.S || []; F.par = F.par || []; F.perp = F.perp || []; F.bis = F.bis || []; F.tan = F.tan || [];
  for (const V of names) {
    const rs = [];
    F.L.forEach((l, li) => {
      const i = l.indexOf(V); if (i < 0) return;
      if (i > 0) rs.push({ pts: l.slice(0, i).split('').reverse(), l: li });
      if (i < l.length - 1) rs.push({ pts: l.slice(i + 1).split(''), l: li });
    });
    rs.forEach(r => { r.d = dirOf(P[V], P[r.pts[0]]); });
    rs.sort((a, b) => a.d - b.d);
    rs.forEach((r, i) => r.pts.forEach(p => { rayOf[V + p] = i; }));
    rays[V] = rs;
  }
  const val = (V, i, j) => { const x = Math.abs(rays[V][i].d - rays[V][j].d); return x > 180 ? 360 - x : x; };
  const flat = (V, i, j) => rays[V][i].l === rays[V][j].l;
  const kk = (V, i, j) => i < j ? V + i + ',' + j : V + j + ',' + i;
  for (const V of names) for (let i = 0; i < rays[V].length; i++) for (let j = i + 1; j < rays[V].length; j++) {
    if (flat(V, i, j)) continue;
    const n = rays[V].length, v = val(V, i, j);
    A[kk(V, i, j)] = { k: kk(V, i, j), V, i, j, v, elem: j === i + 1 && rays[V][j].d - rays[V][i].d < 180 || (i === 0 && j === n - 1 && 360 - rays[V][j].d + rays[V][i].d < 180), a: rays[V][i].pts[0], b: rays[V][j].pts[0] };
  }
  const key = (a, V, b) => {
    const i = rayOf[V + a], j = rayOf[V + b];
    return i === undefined || j === undefined || i === j || flat(V, i, j) ? null : kk(V, i, j);
  };
  const cons = [], seen = new Set();
  const add = (k, c, T, r, why, dep) => {
    if (k.some(x => !x)) return;
    const s = k.map((x, i) => c[i] + '*' + x).sort().join('+') + '=' + T;
    if (!dep) { if (seen.has(s)) return; seen.add(s); }
    const o = { k, c, T, r, why, dep: dep || [] }; if (dep) return o; cons.push(o);
  };
  const eq = (a, b, r, why) => a !== b && add([a, b], [1, -1], 0, r, why);

  for (const V of names) {
    const n = rays[V].length, on = (i, j) => (rays[V][j].d - rays[V][i].d + 360) % 360;
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) for (let m = 0; m < n; m++) {
      if (i === j || j === m || i === m) continue;
      const x = on(i, j), y = on(j, m);
      if (x > 179.9999 || y > 179.9999) continue;
      if (Math.abs(x + y - 180) < EPS && flat(V, i, m)) add([kk(V, i, j), kk(V, j, m)], [1, 1], 180, 'plat', `angle plat en ${V}`);
      else if (x + y < 180 - EPS) add([kk(V, i, j), kk(V, j, m), kk(V, i, m)], [1, 1, -1], 0, 'adj', `angles adjacents en ${V}`);
      else if (i < j && i < m && on(m, i) < 179.9999) add([kk(V, i, j), kk(V, j, m), kk(V, m, i)], [1, 1, 1], 360, 'tour', `tour complet autour de ${V}`);
    }
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
      const opp = x => rays[V].findIndex((r, q) => q !== x && r.l === rays[V][x].l), a = opp(i), b = opp(j);
      if (i !== j && a >= 0 && b >= 0 && a !== j) eq(kk(V, i, j), kk(V, a, b), 'opp', `angles opposés par le sommet en ${V}`);
    }
  }
  const tris = [];
  for (let i = 0; i < names.length; i++) for (let j = i + 1; j < names.length; j++) for (let m = j + 1; m < names.length; m++) {
    const [a, b, c] = [names[i], names[j], names[m]], k = [key(b, a, c), key(a, b, c), key(a, c, b)];
    if (k.every(Boolean)) { tris.push([a, b, c]); add(k, [1, 1, 1], 180, 'tri', `somme des angles du triangle ${a + b + c}`); }
  }
  for (const [x, y] of F.par) {
    const l = F.L[x], m = F.L[y], ln = `(${l[0]}${l[l.length - 1]}) ∥ (${m[0]}${m[m.length - 1]})`;
    const ends = (line, V, u) => { const i = line.indexOf(V); // rayons de V sur la droite, côté +u et −u
      const s = { p: null, m: null };
      for (const q of line) if (q !== V) { const w = (P[q][0] - P[V][0]) * u[0] + (P[q][1] - P[V][1]) * u[1]; if (w > 0) s.p = q; else s.m = q; } return s; };
    const u = [P[l[1]][0] - P[l[0]][0], P[l[1]][1] - P[l[0]][1]];
    for (const p of l) for (const q of m) {
      if (rayOf[p + q] === undefined) continue;
      const e = ends(l, p, u), f = ends(m, q, u);
      const K = (s, V, t) => s ? key(s, V, t) : null;
      const beyond = (V, W) => { const L = F.L.find(z => z.includes(V) && z.includes(W)), i = L.indexOf(V), j = L.indexOf(W); return L[j + Math.sign(j - i)]; };
      const q2 = beyond(p, q), p2 = beyond(q, p);
      const E = (a, b, r, w) => a && b && eq(a, b, r, w);
      E(K(e.p, p, q), K(f.m, q, p), 'par', `angles alternes-internes, ${ln}`);
      E(K(e.m, p, q), K(f.p, q, p), 'par', `angles alternes-internes, ${ln}`);
      if (q2) { E(K(e.p, p, q), K(f.p, q, q2), 'par', `angles correspondants, ${ln}`); E(K(e.m, p, q), K(f.m, q, q2), 'par', `angles correspondants, ${ln}`); }
      if (p2) { E(K(e.p, p, p2), K(f.p, q, p), 'par', `angles correspondants, ${ln}`); E(K(e.m, p, p2), K(f.m, q, p), 'par', `angles correspondants, ${ln}`); }
      if (!q2 && !p2) for (const s of ['p', 'm']) add([K(e[s], p, q), K(f[s], q, p)], [1, 1], 180, 'par', `angles intérieurs d'un même côté, ${ln}`);
    }
  }
  for (const [a, V, x, b] of F.bis) {
    eq(key(a, V, x), key(x, V, b), 'bis', `[${V}${x}) est une bissectrice`);
    for (const s of [a, b]) add([key(a, V, b), key(s, V, x)], [1, -2], 0, 'bis', `[${V}${x}) est une bissectrice`);
  }
  // relations d'un ensemble de points cocycliques
  const cyc = (pts, emit) => {
    for (let i = 0; i < pts.length; i++) for (let j = i + 1; j < pts.length; j++) {
      const a = pts[i], b = pts[j], rest = [...pts].filter(p => p !== a && p !== b);
      for (let m = 0; m < rest.length; m++) for (let n = m + 1; n < rest.length; n++) {
        const M = rest[m], N = rest[n], k1 = key(a, M, b), k2 = key(a, N, b);
        if (!k1 || !k2) continue;
        if (side(P[a], P[b], P[M]) === side(P[a], P[b], P[N])) emit([k1, k2], [1, -1], 0, 'insc', `angles inscrits interceptant le même arc ${a + b}`, [a, b, M, N], true);
        else emit([k1, k2], [1, 1], 180, 'quad', `${a + M + b + N} inscrit : angles opposés supplémentaires`, [a, b, M, N], false);
      }
    }
  };
  for (const C of F.C) {
    cyc(C.pts, (k, c, T, r, w) => add(k, c, T, r, w));
    const O = C.o; if (!O) continue;
    for (let i = 0; i < C.pts.length; i++) for (let j = i + 1; j < C.pts.length; j++) {
      const a = C.pts[i], b = C.pts[j], diam = F.L.some(l => l.includes(a) && l.includes(b) && l.includes(O));
      for (const M of C.pts) {
        if (M === a || M === b) continue;
        if (diam) add([key(a, M, b)], [1], 90, 'diam', `[${a + b}] est un diamètre`);
        else {
          const small = side(P[a], P[b], P[M]) === side(P[a], P[b], P[O]);
          if (small) add([key(a, O, b), key(a, M, b)], [1, -2], 0, 'centre', `angle au centre = 2 × angle inscrit (arc ${a + b})`);
          else add([key(a, O, b), key(a, M, b)], [1, 2], 360, 'centre', `angle au centre rentrant = 2 × angle inscrit (arc ${a + b})`);
        }
      }
    }
  }
  for (const [T, li, ci] of F.tan) {
    const C = F.C[ci], l = F.L[li];
    for (const p of l) {
      if (p === T) continue;
      if (C.o) for (const q of names) if (q === C.o) add([key(p, T, q)], [1], 90, 'rayon', `la tangente en ${T} est perpendiculaire au rayon [${C.o}${T}]`);
      for (const a of C.pts) for (const M of C.pts) {
        if (a === T || M === T || a === M) continue;
        if (side(P[T], P[a], P[M]) !== side(P[T], P[a], P[p])) { const x = key(p, T, a), y = key(T, M, a); if (x && y) eq(x, y, 'tang', `angle tangente-corde en ${T} (corde [${T + a}])`); }
        else add([key(p, T, a), key(T, M, a)], [1, 1], 180, 'tang', `angle tangente-corde en ${T} (corde [${T + a}])`);
      }
    }
  }
  // longueurs égales données
  const edges = {};
  const link = (s, t) => s < t ? s + '=' + t : t + '=' + s;
  F.S.forEach(c => { for (const s of c) for (const t of c) if (s !== t) edges[link(seg(...s), seg(...t))] = 1; });
  for (const C of F.C) if (C.o) for (const a of C.pts) for (const b of C.pts) if (a !== b) edges[link(seg(C.o, a), seg(C.o, b))] = 2;
  // droits donnés
  const right = {};
  for (const [V, p, q] of F.perp) {
    const lp = rays[V][rayOf[V + p]].l, lq = rays[V][rayOf[V + q]].l;
    rays[V].forEach((r, i) => rays[V].forEach((s, j) => { if (r.l === lp && s.l === lq) right[kk(V, i, j)] = 1; }));
  }
  // quadruplets cocycliques à découvrir
  const quads = [];
  for (let a = 0; a < names.length; a++) for (let b = a + 1; b < names.length; b++) for (let c = b + 1; c < names.length; c++) for (let d = c + 1; d < names.length; d++) {
    const q = [names[a], names[b], names[c], names[d]];
    if (F.C.some(C => q.every(x => C.pts.includes(x)))) continue;
    if (F.L.some(l => q.filter(x => l.includes(x)).length > 2)) continue;
    const o = circum(P[q[0]], P[q[1]], P[q[2]]);
    if (Math.abs(dist(o.xy, P[q[3]]) - o.r) > 1e-7 * o.r || o.r > 50) continue;
    const tests = []; cyc(q, (k, c, T, r, w, pts, same) => tests.push({ k, c, T, r, w, pts, same }));
    if (tests.length > 1) quads.push({ q, o, tests });
  }
  return { F, P, names, rays, rayOf, A, key, kk, cons, tris, edges, right, quads, link };
}

/* ---------- clôture déductive ---------- */
function close(M, given) {
  const N = {}; // nœuds connus : angle ou fait → {v, con, par, anc}
  const root = v => ({ v, par: null, anc: new Set() });
  for (const k of given) N[k] = root(M.A[k].v);
  for (const k in M.right) N[k] = N[k] || root(90);
  for (const e in M.edges) N[e] = root(true);
  const dyn = [], used = new Set();
  const ancOf = ps => { const s = new Set(); for (const p of ps) { for (const x of N[p].anc) s.add(x); if (N[p].par) s.add(p); } return s; };
  let bad = 0;
  for (let round = 0; round < 24; round++) {
    const next = {}, d0 = dyn.length;
    const offer = (k, v, r, why, par) => {
      const anc = ancOf(par); if (next[k] && next[k].anc.size <= anc.size) return;
      next[k] = { v, r, why, par, anc };
    };
    const scan = o => {
      let u = -1, s = o.T;
      for (let i = 0; i < o.k.length; i++) { const n = N[o.k[i]]; if (n) s -= o.c[i] * n.v; else if (u >= 0) return; else u = i; }
      if (u < 0) return;
      const v = s / o.c[u];
      if (Math.abs(v - M.A[o.k[u]].v) > 1e-5) { bad++; return; }
      offer(o.k[u], Math.abs(v - Math.round(v)) < 1e-5 ? Math.round(v) : v, o.r, o.why, o.k.filter((_, i) => i !== u).concat(o.dep));
    };
    M.cons.forEach(scan); dyn.forEach(scan);
    // triangles isocèles : sens direct (équations) et réciproque (fait nouveau)
    for (const t of M.tris) {
      const e = [];
      for (let i = 0; i < 3; i++) {
        const [V, a, b] = [t[i], t[(i + 1) % 3], t[(i + 2) % 3]], f = M.link(seg(V, a), seg(V, b));
        const ka = M.key(V, a, b), kb = M.key(V, b, a), kv = M.key(a, V, b);
        if (N[f]) {
          e.push(f);
          if (!used.has(f)) {
            used.add(f); const w = `triangle ${V + a + b} isocèle en ${V}`;
            for (const o of [{ k: [ka, kb], c: [1, -1], T: 0 }, { k: [kv, ka], c: [1, 2], T: 180 }, { k: [kv, kb], c: [1, 2], T: 180 }]) dyn.push({ ...o, r: 'iso', why: w, dep: [f] });
          }
        } else if (N[ka] && N[kb] && Math.abs(N[ka].v - N[kb].v) < EPS) offer(f, true, 'isoR', `${V + a} = ${V + b} : angles à la base égaux`, [ka, kb]);
      }
      if (e.length >= 2) for (let i = 0; i < 3; i++) { const k = M.key(t[(i + 1) % 3], t[i], t[(i + 2) % 3]); if (!N[k]) offer(k, 60, 'equi', `triangle ${t.join('')} équilatéral`, e.slice(0, 2)); }
    }
    // transitivité des longueurs
    const es = Object.keys(N).filter(k => k.includes('=') && k[0] !== 'c');
    for (const x of es) for (const y of es) {
      if (x === y || (!N[x].par && !N[y].par)) continue;
      const [a, b] = x.split('='), [c, d] = y.split('=');
      const z = a === c ? [b, d] : a === d ? [b, c] : b === c ? [a, d] : b === d ? [a, c] : null;
      if (z && z[0] !== z[1]) { const l = M.link(z[0], z[1]); if (!N[l]) offer(l, true, 'isoR', `${z[0]} = ${z[1]} par transitivité`, [x, y]); }
    }
    // réciproque de l'angle inscrit
    for (const Q of M.quads) {
      const f = 'c=' + Q.q.join('');
      if (N[f]) continue;
      for (const t of Q.tests) {
        const [x, y] = t.k; if (!N[x] || !N[y]) continue;
        const [a, b, m, n] = t.pts;
        offer(f, true, 'cocy', t.same ? `${Q.q.join(', ')} cocycliques : [${a + b}] est vu sous le même angle depuis ${m} et ${n}` : `${Q.q.join(', ')} cocycliques : angles opposés supplémentaires en ${m} et ${n}`, [x, y]);
      }
    }
    let grew = false;
    for (const k in next) if (!N[k]) {
      N[k] = next[k]; grew = true;
      if (k[0] === 'c') { const Q = M.quads.find(q => 'c=' + q.q.join('') === k); N[k].circle = Q.o; for (const t of Q.tests) dyn.push({ k: t.k, c: t.c, T: t.T, r: t.r, why: t.w, dep: [k] }); }
    }
    if (!grew && dyn.length === d0) break;
  }
  return { N, bad };
}
function trace(N, target) {
  const out = [], seen = new Set();
  (function go(k) { if (seen.has(k)) return; seen.add(k); const n = N[k]; if (n.par) { n.par.forEach(go); out.push(k); } })(target);
  return { steps: out, used: seen };
}

/* ---------- qualité graphique ---------- */
function place(F, R) {
  const t = R() * 360, m = R() < .5 ? -1 : 1, c = Math.cos(t * RAD), s = Math.sin(t * RAD);
  const f = p => [c * p[0] * m - s * p[1], s * p[0] * m + c * p[1]];
  for (const k in F.P) F.P[k] = f(F.P[k]);
  (F.C || []).forEach(C => { C.xy = f(C.xy); });
}
function legible(F) {
  if (!F) return false;
  const xs = [], ys = [];
  for (const k in F.P) { xs.push(F.P[k][0]); ys.push(F.P[k][1]); }
  (F.C || []).forEach(C => { xs.push(C.xy[0] - C.r, C.xy[0] + C.r); ys.push(C.xy[1] - C.r, C.xy[1] + C.r); });
  if (![...xs, ...ys].every(isFinite)) return false;
  const x0 = Math.min(...xs), y0 = Math.min(...ys), w = Math.max(...xs) - x0, h = Math.max(...ys) - y0, S = Math.max(w, h);
  if (Math.min(w, h) / S < .3) return false;
  const n = Object.keys(F.P), dm = n.length > 8 ? .065 : n.length > 6 ? .085 : .125;
  for (let i = 0; i < n.length; i++) {
    for (let j = i + 1; j < n.length; j++) if (dist(F.P[n[i]], F.P[n[j]]) < dm * S) return false;
    for (const l of F.L) if (!l.includes(n[i]) && segDist(F.P[n[i]], F.P[l[0]], F.P[l[l.length - 1]]) < dm * .4 * S) return false;
  }
  F.box = { x: x0, y: y0, w, h };
  return true;
}

/* ---------- chapitres ---------- */
// niveau : [structures, étapes min, étapes max, nombre max d'angles donnés]
const CH = [
  { t: 'Triangles', tier: 0, sub: 'La somme fait 180°', key: ['tri'], lv: [
    [['cevienne', 'exterieur'], 1, 1, 2], [['exterieur', 'cevienne'], 2, 2, 2], [['papillon', 'cevienne'], 2, 3, 3], [['papillon', 'deuxCeviennes'], 3, 4, 3], [['deuxCeviennes'], 4, 6, 4], [['etoile'], 4, 8, 4]] },
  { t: 'Isocèles', tier: 0, sub: 'Côtés égaux, angles égaux', key: ['iso'], lv: [
    [['iso'], 1, 2, 1], [['iso', 'isoMediane'], 2, 3, 1], [['isoDansIso', 'isoMediane'], 3, 4, 1], [['isoAdjacents', 'isoDansIso'], 4, 5, 1], [['equilateral'], 4, 7, 1], [['zigzag', 'isoMediane'], 5, 9, 1]] },
  { t: 'Parallèles', tier: 0, sub: 'Alternes, correspondants', key: ['par'], lv: [
    [['secante'], 1, 2, 1], [['thales', 'parSommet'], 2, 3, 2], [['coude', 'parSommet'], 2, 4, 2], [['thales', 'trapeze'], 3, 4, 3], [['trapeze', 'coude'], 3, 5, 3], [['parallelogramme'], 4, 6, 2]] },
  { t: 'Bissectrices et hauteurs', tier: 0, sub: 'Couper en deux, tomber droit', key: ['bis', 'tri'], lv: [
    [['bissectrice'], 2, 3, 2], [['rectangleHauteur'], 2, 3, 1], [['deuxHauteurs', 'bissectrice'], 3, 4, 2], [['incentre'], 3, 5, 2], [['hauteurBissectrice'], 4, 6, 2], [['hauteurBissectrice', 'incentre', 'deuxHauteurs'], 5, 9, 2]] },
  { t: 'Angle inscrit', tier: 1, sub: 'Le centre voit double', key: ['insc', 'centre', 'diam'], lv: [
    [['centre'], 1, 2, 1], [['memeArc', 'centre'], 2, 3, 2], [['centreMemeArc', 'diametre'], 2, 4, 2], [['diametre'], 3, 5, 2], [['troisRayons'], 3, 4, 2], [['centre', 'diametre', 'troisRayons'], 4, 8, 2]] },
  { t: 'Quadrilatères inscrits', tier: 1, sub: 'Opposés : 180° à deux', key: ['quad', 'insc'], lv: [
    [['quadExt'], 1, 2, 1], [['quadExt', 'quadCentre'], 2, 3, 2], [['quadDiag'], 3, 4, 3], [['quadSecantes', 'quadCentre'], 3, 5, 3], [['quadDiametre'], 4, 6, 2], [['quadDiametre', 'quadSecantes', 'quadDiag'], 5, 9, 3]] },
  { t: 'Tangentes', tier: 2, sub: 'La corde et sa tangente', key: ['tang', 'rayon'], lv: [
    [['tangenteCorde'], 1, 2, 2], [['tangenteCorde', 'deuxTangentes'], 2, 3, 2], [['tangenteDiametre'], 3, 4, 1], [['tangenteSecante'], 3, 5, 2], [['deuxTangentes'], 4, 6, 2], [['tangenteDiametre', 'deuxTangentes', 'tangenteSecante'], 5, 10, 3]] },
  { t: 'Points cocycliques', tier: 2, sub: 'Trouver le cercle caché', key: ['cocy'], lv: [
    [['projetes'], 2, 3, 1], [['diagonales'], 2, 4, 3], [['reim'], 3, 5, 3, ['quad']], [['projetes', 'orthique'], 4, 6, 2], [['orthique', 'diagonales'], 5, 8, 3], [['orthiqueComplet'], 5, 12, 2]] },
];

/* ---------- problèmes : une grande figure chacun ---------- */
const pb = (t, tier, gen, lo, hi, k, keys) => ({ t, tier, gens: [gen], lo, hi, k, keys, deep: 1 });
const PB = [
  pb('Céviennes et parallèle', 0, 'ceviennesParallele', 5, 12, 4, ['par']),
  pb('Deux bissectrices', 0, 'bissectricesParalleles', 5, 12, 2, ['bis']),
  pb('Losange et équilatéral', 0, 'losange', 6, 14, 1, ['equi']),
  pb('Par le centre inscrit', 0, 'paralleleIncentre', 5, 12, 2, ['bis']),
  pb('Étoile inscrite', 1, 'etoileInscrite', 4, 12, 4, ['insc', 'quad']),
  pb('Hauteur et rayons', 1, 'hauteurRayon', 5, 12, 2, ['centre']),
  pb('Quadrilatère complet', 1, 'quadComplet', 5, 12, 3, ['insc', 'quad']),
  pb('Tangentes et diamètre', 2, 'tangentesDiametre', 6, 14, 2, ['tang', 'rayon']),
  pb('Le pôle Sud', 2, 'poleSud', 6, 14, 2, ['insc']),
  pb('Cercles et tangente', 2, 'reimTangente', 5, 12, 4, ['tang', 'quad']),
  pb('Trois cercles de Miquel', 2, 'miquel', 5, 12, 3, ['quad', 'insc']),
  pb('Les pieds de Simson', 2, 'simson', 5, 12, 2, ['cocy']),
  pb('Triangle orthique', 2, 'orthiqueTotal', 6, 14, 2, ['cocy']),
];

/* ---------- fabrication d'un problème ---------- */
// spec : { gens, lo, hi, k, keys, all (toutes les règles), match (texte), right }
const level = (c, l) => { const [gens, lo, hi, k, key] = CH[c].lv[l]; return { gens, lo, hi, k, keys: key || CH[c].key }; };
function puzzle({ gens, lo, hi, k: kmax, keys, all: every, match, right, deep }, seed) {
  const R = mulberry(seed), T = tools(R);
  const int = x => Math.abs(x - Math.round(x)) < 1e-5;
  let best = null;
  for (let a = 0; a < 90; a++) {
    if (best && a > 45) break;
    const gen = gens[Math.floor(R() * gens.length)]; let F = G[gen](T);
    for (let q = 0; q < 200 && !legible(F); q++) F = G[gen](T);
    if (!legible(F)) continue;
    place(F, R); if (!legible(F)) continue;
    const M = compile(F), all = Object.values(M.A);
    if (all.some(x => x.v < 11)) continue;
    const pool = all.filter(x => int(x.v) && x.v <= 160 && !M.right[x.k] && (x.elem || R() < .2));
    if (!pool.length) continue;
    for (let t = 0; t < (deep ? 30 : 12); t++) {
      const k = 1 + Math.floor(R() * kmax), g = [];
      while (g.length < Math.min(k, pool.length)) { const x = pool[Math.floor(R() * pool.length)].k; if (!g.includes(x)) g.push(x); }
      const { N } = close(M, g);
      for (const x of all) {
        const n = N[x.k]; if (!n || !n.par || !int(n.v)) continue;
        const size = n.anc.size + 1; if (size < lo || size > hi) continue;
        const tr = trace(N, x.k);
        if (!g.every(y => tr.used.has(y)) || !tr.steps.every(s => N[s].v === true || int(N[s].v))) continue;
        const rs = new Set(tr.steps.map(s => N[s].r)); if (!keys[every ? 'every' : 'some'](r => rs.has(r))) continue;
        if (match && !tr.steps.some(s => match.test(N[s].why)) || right && ![...tr.used].some(y => M.right[y])) continue;
        const pts = new Set(); for (const y of tr.used) if (M.A[y]) { const z = M.A[y]; pts.add(z.V); pts.add(z.a); pts.add(z.b); }
        let sc = pts.size / M.names.length + .08 * rs.size + (x.elem ? .12 : 0) - .05 * g.length + R() * .15 + (deep ? .05 * size : 0);
        if (F.bis.length || F.perp.length || F.S.length) sc += (rs.has('bis') ? .15 : 0) + ([...tr.used].some(y => M.right[y]) ? .15 : 0);
        if (best && sc <= best.sc) continue;
        // aucune donnée superflue
        if (g.some(y => close(M, g.filter(z => z !== y)).N[x.k])) continue;
        best = { sc, gen, M, N, given: g, target: x.k, steps: tr.steps, seed };
      }
    }
    if (best && best.sc > (deep ? 1.7 : 1.25)) break;
  }
  return best;
}

root.Angles = { CH, PB, G, level, puzzle, compile, close, mulberry, tools, legible, place, dist, dirOf };
})(typeof window === 'undefined' ? module.exports : window);
