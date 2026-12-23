'use strict';
/* =====================================================================
   CASAS: los planos de las doce viviendas y cómo se convierten en objetos.
   · Un plano son cuartos (rectángulos por piso), puertas, escaleras, techos,
     jardín y muebles. De ahí sale TODO: lo que se camina, la fachada, la
     casa de muñecas y las miniaturas. Paredes, pisos y ventanas son objetos
     normales de la casa, así que el editor los puede mover y pintar.
   · Medidas en metros; +z es el frente (la calle). Cada piso mide 3.4.
   · am = pertenece a una ampliación · sin = solo está mientras NO exista esa ampliación
   ===================================================================== */
const Casas = {
  P: {}, ORDEN: ['original'], H: 3.4,
  PISO: { par: ['#e7c6a0', 'parquet'], tab: ['#c98f5a', 'tablas'], osc: ['#8f5d3c', 'tablas'], baj: ['#ffffff', 'ajedrez'], azu: ['#dff1f5', 'azulejo'], ros: ['#ffd9ea', 'azulejo'], mar: ['#f6f1fa', 'marmol'], alf: ['#e3d2f2', 'peluche'], pie: ['#d3ccdc', 'piedra'], cem: ['#dcdce4', 'cemento'], dec: ['#d9a679', 'tablas'], roj: ['#7a2636', 'peluche'], gal: ['#e0ab74', 'azulejo'] },
  // Alturas de lo que va en la pared
  ALTO: { pecera: 0, cuadro: 1.45, reloj: 1.95, alacena: 1.6, espejo: 1.05, repisa: 1.5, toallero: 1, 'letra-corazon': 1.7, banderines: 2.5, 'pantalla-cine': 0.75, estandarte: 1.1, interruptor: 1.15, cortinas: 0.25, 'neon-corazon': 1.7, 'dibujo-1': 1.4, 'dibujo-2': 1.4, 'dibujo-3': 1.4, 'luz-luna': 1.8 },
  plano(id) { return this.P[id]; },
  activos(P, amp) { return P.cuartos.filter(c => !c.am || amp[c.am]); },
  cuartos(est) { const e = est || Casa.est, P = this.P[est ? est.casa : Casa.id]; return P ? this.activos(P, e.amp || {}) : []; },
  nivelDe(y) { return Math.floor((y + 0.35) / this.H); },
  dentro(x, z, n) { const L = this._cu || this.cuartos(); return L.some(c => (n == null || c.f === n) && !c.ab && x > c.r[0] - 0.05 && x < c.r[2] + 0.05 && z > c.r[1] - 0.05 && z < c.r[3] + 0.05); },
  cuartoEn(x, y, z) { const n = this.nivelDe(y); return (this._cu || this.cuartos()).find(c => c.f === n && x > c.r[0] && x < c.r[2] && z > c.r[1] && z < c.r[3]) || null; },
  area(c) { return (c.r[2] - c.r[0]) * (c.r[3] - c.r[1]); },
  // Superficie interior: cuartos techados que se pueden pisar
  superficie(id, amp) { if (id === 'original') return 154; return Math.round(this.activos(this.P[id], amp).filter(c => !c.ab && !c.hueco).reduce((s, c) => s + this.area(c), 0)); },
  lote(P) { if (P.lote) return P.lote; const R = P.cuartos.map(c => c.r), m = (i, f) => f(...R.map(r => r[i])); return [m(0, Math.min) - 7, m(1, Math.min) - 6, m(2, Math.max) + 7, m(3, Math.max) + 12]; },
  limites(est) { const L = this.lote(this.P[est.casa]); return { x0: L[0], z0: L[1], x1: L[2], z1: L[3], y: 14 }; },
  llega(P) { return P.llega || [0, this.lote(P)[3] - 3.4]; },

  /* ---------------------------------------------- del plano a objetos */
  q(g) { const a = g * Math.PI / 360; return [0, +Math.sin(a).toFixed(6), 0, +Math.cos(a).toFixed(6)]; },
  estructura(id, amp) {
    const P = this.P[id], H = this.H, S = {}, act = this.activos(P, amp), si = o => !(o && (o.am && !amp[o.am] || o.sin && amp[o.sin])), pon = (k, t, p, g, s, o) => { S[k] = Object.assign({ id: k, t, p: p.map(v => +v.toFixed(3)), q: this.q(g || 0), s: s || [1, 1, 1], k: 1, or: 1, es: 1 }, o || {}); return S[k]; }, tinta = c => ({ c: c[0], m: c[1] || 'liso' }), n3 = v => String(Math.round(v * 10)).replace('-', 'm');
    const niveles = Array.from(new Set(P.cuartos.map(c => c.f))), puertas = (P.puertas || []).map((d, i) => ({ d, i })).filter(q => si(q.d[5]));
    niveles.forEach(f => {
      const todos = P.cuartos.filter(c => c.f === f), M = new Map();
      // Cada orilla de cuarto se parte donde toque una esquina de cualquier cuarto del plano: así las paredes son las mismas con o sin ampliaciones
      const orillas = (c, activo) => [['x', c.r[1], c.r[0], c.r[2], 1], ['x', c.r[3], c.r[0], c.r[2], -1], ['z', c.r[0], c.r[1], c.r[3], 1], ['z', c.r[2], c.r[1], c.r[3], -1]].forEach(([e, l, a, b, lado]) => {
        const cor = new Set([a, b]); todos.forEach(o => { const R = o.r, L = e === 'x' ? [R[1], R[3]] : [R[0], R[2]]; if (!L.includes(l)) return; (e === 'x' ? [R[0], R[2]] : [R[1], R[3]]).forEach(v => { if (v > a && v < b) cor.add(v); }); });
        const K = Array.from(cor).sort((p, q) => p - q); for (let i = 0; i < K.length - 1; i++) { const k = [e, l, K[i], K[i + 1]].join('|'), o = M.get(k) || M.set(k, { e, l, a: K[i], b: K[i + 1] }).get(k); if (activo) o[lado] = c; else o['i' + lado] = c; }
      });
      todos.forEach(c => orillas(c, act.includes(c)));
      const T = Array.from(M.values()), abierta = (a, b) => (P.sinMuro || []).some(q => q[0] === a.id && q[1] === b.id || q[0] === b.id && q[1] === a.id);
      T.forEach(o => { const A = o[1], B = o[-1], ca = A && !A.ab, cb = B && !B.ab; o.muro = (ca || cb) && !(A && B && abierta(A, B)) && !(A && A.hueco && B && B.hueco) && !(!ca && A && B && B.hueco && P.alAire) ; o.bar = !o.muro && (f > 0 || P.bar0) && ((A && !A.hueco) !== (B && !B.hueco)) && !(P.pasos || []).some(q => { const x = o.e === 'x' ? (o.a + o.b) / 2 : o.l, z = o.e === 'x' ? o.l : (o.a + o.b) / 2; return q[0] === f && x >= q[1] && x <= q[3] && z >= q[2] && z <= q[4]; }); });
      T.forEach(o => {
        const L = o.b - o.a, m = (o.a + o.b) / 2, k = f + '_' + o.e + '_' + n3(o.l) + '_' + n3(o.a) + '_' + n3(o.b), g = o.e === 'x' ? 0 : 90, xz = u => o.e === 'x' ? [u, o.l] : [o.l, u];
        if (o.bar) { const n = Math.max(1, Math.round(L / 1.2)); for (let i = 0; i < n; i++) { const u = xz(o.a + L * (i + 0.5) / n); pon('sb' + k + '_' + i, P.bar || 'baranda', [u[0], f * H, u[1]], g, [L / n / 1.2, 1, 1], P.cBar && { c: P.cBar }); } }
        if (!o.muro) return; const junto = v => T.some(q => q !== o && q.muro && q.e === o.e && q.l === o.l && (q.a === v || q.b === v)), e0 = junto(o.a) ? 0 : 0.08, e1 = junto(o.b) ? 0 : 0.08, c = xz(m + (e1 - e0) / 2), fa = tinta(f < 0 ? P.base || ['#cfc8da', 'piedra'] : (P.fachN && P.fachN[f]) || P.fach), lado = r => r && !r.ab ? tinta(r.par || P.par || ['#fff6ea']) : fa;
        pon('sm' + k, 'm-muro', [c[0], f * H, c[1]], g, [+(L + e0 + e1).toFixed(3), 3.2, 0.16], { c: { a: lado(o[1]), b: lado(o[-1]) } });
        // Ventanas: solo en paredes que dan afuera y que ninguna ampliación va a tapar
        const c1 = o[1], c2 = o[-1], solo = c1 && c2 ? (c1.ab ? c2 : c2.ab ? c1 : null) : c1 || c2, otro = c1 && c2 && solo ? (solo === c1 ? c2 : c1) : null; if (!solo || solo.ab || f < 0 || (o.i1 || o['i-1']) || solo.v === 0) return;
        const tv = solo.v || P.vent || 'm-ventana', w = CasaCat.T[tv].vano.w + 0.5; if (L < w) return; const n = Math.max(1, Math.floor(L / (P.cadaV || 3.3)));
        for (let i = 0; i < n; i++) { const u = o.a + L * (i + 0.5) / n; if (puertas.some(q => q.d[1] === f && q.d[4] === o.e && Math.abs((o.e === 'x' ? q.d[3] : q.d[2]) - o.l) < 0.1 && Math.abs((o.e === 'x' ? q.d[2] : q.d[3]) - u) < (CasaCat.T[q.d[0]].vano.w + w) / 2 - 0.1)) continue; const p = xz(u); pon('sv' + k + '_' + i, tv, [p[0], f * H, p[1]], g + (solo === c1 ? 180 : 0), null, P.cVent && { c: P.cVent }); }
      });
    });
    act.forEach(c => { if (c.hueco) return; const R = c.r; pon('sp_' + c.id, 'm-piso', [(R[0] + R[2]) / 2, c.f * H - 0.2, (R[1] + R[3]) / 2], 0, [R[2] - R[0], 0.2, R[3] - R[1]], { c: { a: tinta(this.PISO[c.piso] || c.piso || this.PISO.par), b: { c: c.f > 0 ? P.cielo || '#ffffff' : '#b8b0c0' } }, es: 2 }); });
    puertas.forEach(({ d, i }) => { const o = d[5] || {}, ext = d[1] >= 0 && (o.ent || 0); pon('sd' + i, d[0], [d[2], d[1] * H, d[3]], (d[4] === 'x' ? 0 : 90) + (o.g || 0), d[0] === 'puerta' ? [1.28, 1, 1] : null /* con el marco, la puerta normal deja pasar apenas */, Object.assign({ es: ext ? 2 : 1 }, o.ab || !ext && d[0] === 'puerta' ? { ab: 1 } : {}, o.c || P.cPuerta ? { c: o.c || P.cPuerta } : {})); });
    (P.esc || []).forEach((e, i) => { if (si(e[4])) pon('se' + i, 'm-escalera', [e[1], e[0] * H, e[2]], e[3], null, Object.assign({ es: 2 }, P.cEsc ? { c: P.cEsc } : {})); });
    (P.techos || []).forEach((t, i) => { const o = t[7] || {}; if (!si(o)) return; const g = o.g || 0, w = t[3] - t[1], d = t[4] - t[2]; pon('st' + i, t[0], [(t[1] + t[3]) / 2, t[5], (t[2] + t[4]) / 2], g, g % 180 ? [d, t[6], w] : [w, t[6], d], o.c || P.cTecho ? { c: Object.assign({}, P.cTecho, o.c) } : {}); });
    // El terreno se recorta donde hay casa (por si abajo hay sótano)
    const L = this.lote(P), ys = P.suelo != null ? P.suelo : -0.2; Casa.restar(L, act.filter(c => c.f === 0 && !c.pasto).map(c => c.r)).forEach(r => { pon('sg' + r.map(n3).join('_'), 'm-suelo', [(r[0] + r[2]) / 2, ys - 0.2, (r[1] + r[3]) / 2], 0, [r[2] - r[0], 0.2, r[3] - r[1]], { es: 2, c: { a: tinta(P.pasto || ['#79ba74', 'pasto']) } }); });
    (P.obra || []).forEach((q, i) => { const o = q[5] || {}; if (si(o)) pon('so' + i, q[0], [q[1], q[2], q[3]], q[4] || 0, Array.isArray(o.s) ? o.s : o.s ? [o.s, o.s, o.s] : null, Object.assign({}, o.c && { c: o.c }, o.x != null && { x: o.x }, o.es && { es: o.es }, o.tx && { tx: o.tx })); });
    return S;
  },
  /* Muebles: ['tipo', lado, corrimiento, {opciones}] pegados a una pared (N fondo, S frente, O izquierda, E derecha),
     ['tipo', 'C', dx, dz, giro] sueltos en el cuarto, ['tipo', '+', dx, dz, giro] encima del último mueble con cubierta */
  MACROS: {
    '*cocina': (l, t) => [['refri', l, t - 2.25], ['gabinete2', l, t - 1.24], ['microondas', '+', 0.05, -0.06], ['fregadero', l, t + 0.01], ['alacena', l, t + 0.01], ['estufa', l, t + 0.99], ['gabinete2', l, t + 1.97], ['tabla-picar', '+', 0.2, 0.02]],
    '*coc2': (l, t) => [['refri', l, t - 1.33], ['gabinete', l, t - 0.62], ['microondas', '+', 0, -0.06], ['fregadero', l, t + 0.33], ['estufa', l, t + 1.32]],
    '*dorm': (l, t) => [['cama2', l, t], ['buro', l, t - 1.32], ['lampara-mesa', '+', 0, 0], ['buro', l, t + 1.32], ['florero', '+', 0, 0]],
    '*bano': (l, t) => [['excusado', l, t - 1.15], ['lavabo', l, t], ['espejo', l, t], ['regadera', l, t + 1.35]],
    '*tina': (l, t) => [['tina', l, t - 1.3], ['lavabo', l, t + 0.45], ['espejo', l, t + 0.45], ['excusado', l, t + 1.5]],
    '*sala': (l, t) => [['sofa', l, t], ['mesa-lado', l, t - 1.7], ['lampara-mesa', '+', 0, 0]]
  },
  amueblar(id, amp, soloAm, tomados) {
    const P = this.P[id], H = this.H, I = {}, pal = P.pal || {}; let mesa = null;
    const mete = (k, c, t, p, g, o) => { const T = CasaCat.T[t], s = Array.isArray(o.s) ? o.s : [o.s || 1, o.s || 1, o.s || 1], it = I[k] = { id: k, t, p: p.map(v => +v.toFixed(3)), q: this.q(g), s }; const col = {}; Object.keys(T.sl).forEach(sl => { if (pal[sl] && !['lampara-mesa', 'florero'].includes(t)) col[sl] = { c: pal[sl] }; }); if (o.c) Object.keys(o.c).forEach(q => { col[q] = typeof o.c[q] === 'string' ? { c: o.c[q] } : o.c[q]; }); if (Object.keys(col).length) it.c = col; if (o.tx) it.tx = o.tx; if (o.on) it.on = o.on; if (o.am) it.am = o.am; if (o.v) it.v = o.v; if (o.dib != null) it.dib = o.dib; if (T.mesa) mesa = { it, T, g }; return it; };
    const pone = (c, L, pre) => L.forEach((q, i) => {
      const k = pre + i, [t, l, a, b, e] = q, o = Object.assign({}, typeof q[q.length - 1] === 'object' ? q[q.length - 1] : {}); if (c.am) o.am = c.am;
      if (t[0] === '*') {
        if (this.MACROS[t]) return pone(c, this.MACROS[t](l, a || 0), k + '-');
        // Mesa con sus sillas: largo libre para pasar aunque estén ocupadas
        const g = typeof e === 'number' ? e : 0, n = o.n || 4, ro = t === '*redonda', w = ro ? 0 : 0.42, d = ro ? 0.86 : 0.78, R = (x, z) => { const an = g * Math.PI / 180; return [a + x * Math.cos(an) + z * Math.sin(an), b - x * Math.sin(an) + z * Math.cos(an)]; }, si = o.silla || 'silla'; const base = [[ro ? 'mesa-redonda' : o.mesa || 'mesa', 'C', a, b, g]];
        (ro ? [[0, -d, 0], [0, d, 180], [-d, 0, 90], [d, 0, -90]] : [[-w, -d, 0], [w, d, 180], [w, -d, 0], [-w, d, 180]]).slice(0, n).forEach(s => { const p = R(s[0], s[1]); base.push([si, 'C', p[0], p[1], g + s[2]]); }); return pone(c, base, k + '-');
      }
      const T = CasaCat.armar(t), B = T._bb, s = Array.isArray(o.s) ? o.s : [o.s || 1, o.s || 1, o.s || 1], R = c.r, cx = (R[0] + R[2]) / 2, cz = (R[1] + R[3]) / 2, y0 = c.f * H, m = 0.09, f = -B.min.z * s[2] + m; let y = y0 + (o.y != null ? o.y : T.donde === 'pared' ? this.ALTO[t] != null ? this.ALTO[t] : 1.2 : T.donde === 'techo' ? 3.2 - B.max.y * s[1] : 0);
      if (l === '+') { const M = mesa.T.mesa, an = mesa.g * Math.PI / 180, mx = (M.x0 + M.x1) / 2 + (a || 0), mz = (M.z0 + M.z1) / 2 + (b || 0), S = mesa.it.s; mete(k, c, t, [mesa.it.p[0] + mx * S[0] * Math.cos(an) + mz * S[2] * Math.sin(an), mesa.it.p[1] + M.y * S[1], mesa.it.p[2] - mx * S[0] * Math.sin(an) + mz * S[2] * Math.cos(an)], mesa.g + (typeof e === 'number' ? e : 0), Object.assign(o, { v: mesa.it.id })); return; }
      const P3 = l === 'N' ? [cx + a, y, R[1] + f, 0] : l === 'S' ? [cx + a, y, R[3] - f, 180] : l === 'O' ? [R[0] + f, y, cz + a, 90] : l === 'E' ? [R[2] - f, y, cz + a, -90] : [cx + a, y, cz + b, typeof e === 'number' ? e : 0]; mete(k, c, t, P3.slice(0, 3), P3[3] + (o.g || 0), o);
    });
    this.activos(P, amp).forEach(c => {
      if (soloAm && c.am !== soloAm) return; pone(c, (P.muebles || {})[c.id] || [], 'f_' + c.id + '_');
      // Una luz de techo y su apagador en cada cuarto cerrado
      if (c.ab || c.hueco || c.luz === 0) return; const R = c.r, cx = (R[0] + R[2]) / 2, cz = (R[1] + R[3]) / 2, u = c.luz || [0, 0], n = this.area(c) > 85 ? 2 : 1, a = R[2] - R[0] > R[3] - R[1]; for (let i = 0; i < n; i++) { const d = n > 1 ? (i ? 1 : -1) * (a ? R[2] - R[0] : R[3] - R[1]) / 4 : 0; mete('f_' + c.id + '_luz' + i, c, 'lampara-plafon', [cx + u[0] + (a ? d : 0), c.f * H + 3.2 - 0.1, cz + u[1] + (a ? 0 : d)], 0, { am: c.am }); }
      const D = (P.puertas || []).find(d => d[1] === c.f && (!d[5] || !d[5].am || amp[d[5].am]) && d[2] > R[0] - 0.1 && d[2] < R[2] + 0.1 && d[3] > R[1] - 0.1 && d[3] < R[3] + 0.1); if (D) { const w = CasaCat.T[D[0]].vano.w / 2 + 0.3, ex = D[4] === 'x'; let v = ex ? D[2] + w : D[3] + w; if (v > (ex ? R[2] : R[3]) - 0.2) v = (ex ? D[2] : D[3]) - w; const pos = ex ? Math.abs(D[3] - R[1]) < 0.1 : Math.abs(D[2] - R[0]) < 0.1; mete('f_' + c.id + '_int', c, 'interruptor', ex ? [v, c.f * H + 1.15, D[3] + (pos ? 0.085 : -0.085)] : [D[2] + (pos ? 0.085 : -0.085), c.f * H + 1.15, v], ex ? pos ? 0 : 180 : pos ? 90 : -90, { am: c.am }); }
    });
    if (tomados) Object.keys(I).forEach(k => { if (tomados[k]) { const o = I[k], n = Casa.nid(); delete I[k]; o.id = n; I[n] = o; Object.values(I).forEach(x => { if (x.v === k) x.v = n; }); } });
    return I;
  },
  jardin(id, amp) { const P = this.P[id], I = {}; (P.fuera || []).forEach((q, i) => { const o = q[5] || {}; if (o.am && !amp[o.am] || o.sin && amp[o.sin]) return; const s = Array.isArray(o.s) ? o.s : [o.s || 1, o.s || 1, o.s || 1], k = 'x_' + i; I[k] = { id: k, t: q[0], p: [q[1], q[2], q[3]], q: this.q(q[4] || 0), s }; if (o.c) I[k].c = JSON.parse(JSON.stringify(o.c)); if (o.tx) I[k].tx = o.tx; if (o.am) I[k].am = o.am; }); return I; },
  nueva(id, vacia, amp) {
    const e = Casa.original(); e.casa = id; e.items = Object.assign(this.estructura(id, amp || {}), this.jardin(id, amp || {}), vacia ? {} : this.amueblar(id, amp || {})); e.amp = Object.assign({}, amp); if (vacia) e.vacia = 1;
    // La refri de las casas amuebladas trae algo preparado para recalentar
    if (!vacia && typeof Comida !== 'undefined') { const r = Object.values(e.items).find(o => o.t === 'refri'); if (r) Comida.surtir(e, r.id); }
    return Casa.revisar(e);
  },

  /* ------------------------------------------------- ampliaciones */
  // Compara la casa con y sin la zona nueva y solo toca lo que cambia: lo demás se queda donde ella lo dejó
  aplicarAmp(E, k, poner) {
    const id = E.casa, a = Object.assign({}, E.amp), b = Object.assign({}, a); if (poner) b[k] = 1; else delete b[k]; const A = Object.assign(this.estructura(id, a), this.jardin(id, a)), B = Object.assign(this.estructura(id, b), this.jardin(id, b)), I = E.items; let pasto = null;
    Object.values(I).some(o => o.t === 'm-suelo' && o.c && o.c.a && (pasto = o.c.a));
    Object.keys(A).forEach(q => { if (!B[q]) delete I[q]; }); Object.keys(B).forEach(q => { if (!A[q]) { I[q] = JSON.parse(JSON.stringify(B[q])); if (B[q].t === 'm-suelo' && pasto) I[q].c = { a: pasto }; } else if (I[q] && B[q].c) ['a', 'b'].forEach(l => { const x = JSON.stringify((A[q].c || {})[l]), y = (B[q].c || {})[l]; if (y && x !== JSON.stringify(y) && I[q].c && JSON.stringify(this.igual(I[q].c[l])) === JSON.stringify(this.igual((A[q].c || {})[l]))) I[q].c[l] = JSON.parse(JSON.stringify(y)); }); });
    E.amp = b; return E;
  },
  igual(c) { return c && { c: (c.c || '').toLowerCase(), m: c.m || 'liso' }; },
  ampliar(E, k, amueblada) { this.aplicarAmp(E, k, true); if (amueblada) Object.assign(E.items, this.amueblar(E.casa, E.amp, k, E.items)); return E; },
  // Muebles que quedaron dentro de la zona que se va a retirar
  enZona(E, k) { const R = this.P[E.casa].cuartos.filter(c => c.am === k), otros = this.cuartos(E).filter(c => c.am !== k && !c.ab); /* lo colgado en la pared compartida es del cuarto vecino */ const vecino = o => { const f = this.nivelDe(o.p[1] - (CasaCat.T[o.t].donde === 'techo' ? 0.8 : 0)); return otros.some(c => c.f === f && o.p[0] > c.r[0] && o.p[0] < c.r[2] && o.p[2] > c.r[1] && o.p[2] < c.r[3]); }; return Object.values(E.items).filter(o => !o.es && !vecino(o) && R.some(c => o.p[0] > c.r[0] - 0.3 && o.p[0] < c.r[2] + 0.3 && o.p[2] > c.r[1] - 0.3 && o.p[2] < c.r[3] + 0.3 && this.nivelDe(o.p[1] - (CasaCat.T[o.t].donde === 'techo' ? 0.8 : 0)) === c.f)); },
  retirar(E, k, guardar) {
    const L = this.enZona(E, k), ids = new Set(L.map(o => o.id)), hecho = new Set(); L.forEach(o => { if (hecho.has(o.id)) return; const raiz = o.g && o.g[o.g.length - 1], fam = L.filter(x => x === o || raiz && x.g && x.g[x.g.length - 1] === raiz || x.v === o.id); if (o.v && ids.has(o.v)) return; fam.forEach(x => hecho.add(x.id)); if (guardar) { const c = o.p, its = fam.map(x => Object.assign(JSON.parse(JSON.stringify(x)), { p: [x.p[0] - c[0], x.p[1] - c[1], x.p[2] - c[2]] })); its.forEach(x => { delete x.am; }); E.inv.push({ id: Casa.nid('p'), n: o.n || CasaCat.T[o.t].n, items: its }); } });
    ids.forEach(q => delete E.items[q]); return this.aplicarAmp(E, k, false), L.length;
  },
  puedeAmp(E, k) { const A = this.P[E.casa].amps[k]; if (E.amp[k]) { const h = Object.keys(this.P[E.casa].amps).find(q => E.amp[q] && this.P[E.casa].amps[q].pide === k); return h ? 'Primero retira «' + this.P[E.casa].amps[h].n + '», que se entra por ahí.' : ''; } return A.pide && !E.amp[A.pide] ? 'Primero agrega «' + this.P[E.casa].amps[A.pide].n + '».' : ''; },

  /* -------------------------------------------- mientras se juega */
  // Afuera se ve la casa entera; adentro se quita el techo y los pisos de arriba para no perderla de vista
  vista(dt) {
    if (Casa.visita && Casa.visita.modo !== 'recorrer') return; if (Casa.id === 'original' || !Jardin.dentro) { Casa.afuera = false; return; } const p = G.player; if (!p || Casa.editando) return; this._cu = this.cuartos(); const x = p.pos.x - Jardin.X0; // Al plegar las piernas el origen del avatar puede quedar debajo del suelo.
    const uso = typeof Acc !== 'undefined' && (Acc.zona || Acc.sentada);
    const mueble = uso && Acc.it(uso.it);
    let n = this.nivelDe(mueble ? mueble.p[1] : p.pos.y); if (n < 0 && !this.dentro(x, p.pos.z, -1)) n = 0;
    const bajo = this.dentro(x, p.pos.z, n) || this._cu.some(c => c.f > n && x > c.r[0] && x < c.r[2] && p.pos.z > c.r[1] && p.pos.z < c.r[3]); Casa.afuera = !bajo; if (G.cam.fp || !bajo) Casa.mostrar(null, true); else Casa.mostrar(n, false); G.cam.dist = lerp(G.cam.dist, bajo ? 7 : 10, 1 - Math.exp(-dt * 3));
  },
  aparecer() { const P = this.P[Casa.id], q = P ? this.llega(P) : [0, 3.2]; G.teleport(Jardin.X0 + q[0], P ? (P.suelo != null ? P.suelo : -0.2) + 0.3 : 0.3, q[1]); G.player.yaw = Math.PI; G.player.checkpoint.set(Jardin.X0 + q[0], 0.3, q[1]); G.cam.yaw = 0; G.cam.pitch = 0.3; G.cam.dist = P ? 10 : 7; G.cam.zoom = 1; },
  salida() { const P = this.P[Casa.id]; if (!P) return [0, 4.6]; const L = this.llega(P); return [L[0], L[1] + 2.4]; },
  // Pasto, seto y árboles alrededor: por la ventana y por encima de los muros nunca se ve el vacío
  entorno() {
    if (this.ent) { if (this.ent.parent) this.ent.parent.remove(this.ent); this.ent.traverse(o => o.geometry && o.geometry.dispose()); } const P = this.P[Casa.id], g = this.ent = new THREE.Group(), L = P ? this.lote(P) : [-12, -11, 12, 11], y = P ? (P.suelo != null ? P.suelo : -0.2) : -0.12, nieve = P && P.nieve; g.position.x = Jardin.X0;
    const M = (geo, c, x, y1, z) => { const m = new THREE.Mesh(geo, mat(c)); m.position.set(x, y1, z); m.userData.suelo = 1; m.receiveShadow = true; g.add(m); return m; }, cx = (L[0] + L[2]) / 2, cz = (L[1] + L[3]) / 2, w = L[2] - L[0], d = L[3] - L[1];
    // El pasto de afuera rodea el terreno sin meterse debajo (ahí puede haber sótano)
    const v = nieve ? 0xcfdcf0 : 0x6dab69, B = 95; [[cx, cz - d / 2 - B / 2, w + 2 * B, B], [cx, cz + d / 2 + B / 2, w + 2 * B, B], [cx - w / 2 - B / 2, cz, B, d], [cx + w / 2 + B / 2, cz, B, d]].forEach(r => M(new THREE.BoxGeometry(r[2], 0.1, r[3]), v, r[0], y - 0.07, r[1])); if (!P) M(new THREE.BoxGeometry(w, 0.1, d), v, cx, y - 0.07, cz);
    const set = [], cop = [], tro = [], caja = (A, w1, h, d1, x, y1, z) => { const q = new THREE.BoxGeometry(w1, h, d1).toNonIndexed(); q.translate(x, y1, z); A.push(q); }; const r = i => { const s = Math.sin(i * 127.1 + 3.7) * 43758.5; return s - Math.floor(s); };
    if (P) { caja(set, w, 1, 0.6, cx, y + 0.5, L[1]); caja(set, 0.6, 1, d, L[0], y + 0.5, cz); caja(set, 0.6, 1, d, L[2], y + 0.5, cz); const e = this.llega(P)[0]; caja(set, e - 1.6 - L[0], 1, 0.6, (L[0] + e - 1.6) / 2, y + 0.5, L[3]); caja(set, L[2] - e - 1.6, 1, 0.6, (L[2] + e + 1.6) / 2, y + 0.5, L[3]); }
    for (let i = 0; i < 46; i++) { const a = i / 46 * 6.283, R = 1.15 + r(i) * 0.6, x = cx + Math.cos(a) * (w / 2 + 6) * R, z = cz + Math.sin(a) * (d / 2 + 6) * R, h = 3 + r(i + 50) * 3; const t = new THREE.CylinderGeometry(0.18, 0.28, h * 0.5, 6).toNonIndexed(); t.translate(x, y + h * 0.25, z); tro.push(t); const c = nieve || i % 3 === 0 ? new THREE.ConeGeometry(h * 0.33, h, 8).toNonIndexed() : new THREE.SphereGeometry(h * 0.34, 9, 7).toNonIndexed(); c.translate(x, y + h * (nieve || i % 3 === 0 ? 0.85 : 0.75), z); cop.push(c); }
    [[set, 0x5fa862], [cop, nieve ? 0x9cc6b4 : 0x66b072], [tro, 0x7a5236]].forEach(q => { if (q[0].length) M(CasaGeo.unir(q[0]), q[1], 0, 0, 0).castShadow = false; }); G.scene.add(g);
  },
  // Paredes invisibles en las orillas del terreno (y piso para la casita original)
  orillas() {
    const L = Casa.LIM, o = Casa.id === 'original', c = (x, y, z, w, h, d) => ({ mesh: { position: new V3(x + Jardin.X0, y, z) }, hx: w / 2, hy: h / 2, hz: d / 2, vel: new V3(), bounce: 0, tag: 'casa', checkpoint: null }), cx = (L.x0 + L.x1) / 2, cz = (L.z0 + L.z1) / 2, w = L.x1 - L.x0, d = L.z1 - L.z0, A = [c(cx, 5, L.z0 - 0.5, w + 2, 22, 1), c(cx, 5, L.z1 + 0.5, w + 2, 22, 1), c(L.x0 - 0.5, 5, cz, 1, 22, d + 2), c(L.x1 + 0.5, 5, cz, 1, 22, d + 2)]; if (o) A.push(c(0, -0.5, 0, 14, 1, 11)); else A.push(c(cx, -6.5, cz, w, 1, d)); return A;
  }
};

/* Maqueta: la misma casa, con sus mismos datos, armada aparte y unida en pocas mallas. Sirve para la
   fachada que se ve en el Jardín y para las miniaturas de las tarjetas. */
Object.assign(Casas, {
  // Arma los objetos de un guardado sin tocar la casa activa. filtro(it, T) decide qué se incluye.
  maqueta(est, filtro) {
    const C = Casa, v = { est: C.est, id: C.id, objs: C.objs, raiz: C.raiz, cu: this._cu, sup: C.sup, juntas: C.juntas, nivel: C.nivel, tapas: C.tapas, ed: C.editando, H: C.H }, g = new THREE.Group();
    try {
      C.est = est; C.id = est.casa || 'original'; C.objs = new Map(); C.raiz = g; C.nivel = null; C.tapas = true; C.editando = false; C.H = this.H; this._cu = this.P[C.id] ? this.cuartos() : null;
      if (C.id === 'original') { C.superficies(); }
      Object.values(est.items).forEach(it => { const T = CasaCat.T[it.t]; if (!T.soloEditor && (!filtro || filtro(it, T))) C.poner(it.id); }); C.recortar(); g.updateMatrixWorld(true); return this.fundir(g);
    } finally { C.est = v.est; C.id = v.id; C.objs = v.objs; C.raiz = v.raiz; this._cu = v.cu; C.sup = v.sup; C.juntas = v.juntas; C.nivel = v.nivel; C.tapas = v.tapas; C.editando = v.ed; C.H = v.H; }
  },
  // Une todo por color: de cientos de mallas quedan unas pocas
  fundir(g) {
    const por = new Map(), out = new THREE.Group(), v = new V3(), n = new V3(), N = new THREE.Matrix3();
    g.traverse(m => { if (!m.isMesh || !m.visible || !m.geometry.attributes.normal) return; let o = m; while (o) { if (!o.visible) return; o = o.parent; } const M = m.material; if (M.map && !M._keep && !M.userData.casa) return; const o1 = M.transparent ? +M.opacity.toFixed(2) : 1, k = (M.userData.casa ? M.color.getHexString() : M.color ? M.color.getHexString() : 'ffffff') + '|' + o1 + '|' + (M._env != null ? 2 : M.isMeshBasicMaterial || M.emissive && M.emissive.getHex() > 0 ? 1 : 0); (por.get(k) || por.set(k, []).get(k)).push(m); });
    por.forEach((L, k) => {
      const [c, o, b] = k.split('|'), L2 = L.map(m => m.geometry.index ? m.geometry.toNonIndexed() : m.geometry), t = L2.reduce((a, q) => a + q.attributes.position.count, 0), P = new Float32Array(t * 3), Q = new Float32Array(t * 3); let i = 0;
      L.forEach((m, j) => { const p = L2[j].attributes.position, q = L2[j].attributes.normal; N.getNormalMatrix(m.matrixWorld); for (let a = 0; a < p.count; a++, i += 3) { v.fromBufferAttribute(p, a).applyMatrix4(m.matrixWorld).toArray(P, i); n.fromBufferAttribute(q, a).applyMatrix3(N).normalize().toArray(Q, i); } });
      const G2 = new THREE.BufferGeometry(); G2.setAttribute('position', new THREE.BufferAttribute(P, 3)); G2.setAttribute('normal', new THREE.BufferAttribute(Q, 3)); const M = b === '1' ? new THREE.MeshBasicMaterial({ color: '#' + c }) : new THREE.MeshLambertMaterial({ color: '#' + c }); if (+o < 1) { M.transparent = true; M.opacity = +o; M.depthWrite = false; } if (b === '2') { M._o = Math.min(0.5, +o); M._env = 0; CasaMat.ventanas.push(M); } out.add(new THREE.Mesh(G2, M));
    });
    return out;
  },
  soltar(g) { if (!g) return; if (g.parent) g.parent.remove(g); g.traverse(o => { if (o.isMesh) { o.geometry.dispose(); o.material.dispose(); if (o.material._env != null) CasaMat.ventanas = CasaMat.ventanas.filter(m => m !== o.material); } }); },
  // Lo que se ve desde la calle: estructura, techos y todo lo que está afuera de los cuartos
  soloFuera(it, T) { if (it.es) return !T.suelo && it.p[1] > -1.9; if (T.tapa || T.muro) return true; return !this.dentro(it.p[0], it.p[2]) || (it.p[1] < 0 && false); },
  fachada() {
    this.soltar(this.fach); this.fach = null; const o = Casa.id === 'original', J = Jardin; (J.clasica || []).forEach(m => { if (m.isMesh) m.visible = o; }); if (o || Casa.visita) return;
    const P = this.P[Casa.id], act = this.cuartos().map(c => c.r), x0 = Math.min(...act.map(r => r[0])) - 1.2, x1 = Math.max(...act.map(r => r[2])) + 1.2, z0 = Math.min(...act.map(r => r[1])) - 1, z1 = Math.max(...act.map(r => r[3])) + 1.5, k = Math.min(6.4 / (x1 - x0), 5.4 / (z1 - z0));
    const g = this.fach = this.maqueta(Casa.est, (it, T) => this.soloFuera(it, T) && it.p[0] > x0 && it.p[0] < x1 && it.p[2] > z0 && it.p[2] < z1), s = P.suelo != null ? P.suelo : -0.2; g.scale.setScalar(k); g.position.set(-11 - (x0 + x1) / 2 * k, -s * k + 0.02, -7.8 - z1 * k); g.traverse(m => { m.userData.suelo = 1; }); G.scene.add(g);
  }
});
