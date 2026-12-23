'use strict';
/* =====================================================================
   COMIDA y cosas que se llevan en la mano.
   · Cada alimento es UN dato con identificador, cantidad, preparación,
     temperatura y un solo lugar (d):
       { id, t, q, prep, temp (0 fría … 1 caliente), ing: [...], col, molde, sucio, lav, d }
       d: { k: 'mano' }                              lo lleva ella
          { k: 'en', o: mueble, r: ranura }          adentro de un aparato o gabinete
          { k: 'sobre', o: mueble, p: [x, z], g }    apoyado (en medidas del mueble: viaja, gira y crece con él)
          { k: 'piso', p: [x, y, z] }                en el suelo
   · t 'cosa' envuelve un adorno chico (it) mientras lo lleva o lo guarda en un cajón:
     así tampoco puede estar en dos lugares a la vez.
   · ap[mueble] = estado de ese aparato: { micro|horno|horn: { r: segundos que faltan, T: total, on } }
   Las recetas y los movimientos están en js/casa-acciones.js.
   ===================================================================== */
const Comida = {
  TIPOS: {
    pizza: { n: 'Pizza', i: '🍕', r: 0.19 }, porcion: { n: 'Porción de pizza', i: '🍕', r: 0.13, max: 4 }, verduras: { n: 'Verduras', i: '🥕', r: 0.15 }, olla: { n: 'Olla', i: '🍲', r: 0.16, max: 4 }, sopa: { n: 'Tazón de sopa', i: '🥣', r: 0.1, max: 5 },
    taza: { n: 'Taza', i: '☕', r: 0.06, max: 4 }, vaso: { n: 'Vaso', i: '🥤', r: 0.05, max: 4 }, sandwich: { n: 'Sándwich', i: '🥪', r: 0.13, max: 6 }, galletas: { n: 'Charola de galletas', i: '🍪', r: 0.19, max: 6 }, galleta: { n: 'Galleta', i: '🍪', r: 0.06, max: 3 },
    palomitas: { n: 'Palomitas', i: '🍿', r: 0.08, max: 6 }, cosa: { n: 'Objeto', i: '🤲', r: 0.12 }
  },
  // Ingredientes que se ven: color y forma
  ING: {
    pepperoni: ['Pepperoni', '🍖', '#d8402f'], champi: ['Champiñones', '🍄', '#f0e2cc'], aceituna: ['Aceitunas', '🫒', '#3a4a2a'], pimiento: ['Pimiento', '🫑', '#4fb84f'], pina: ['Piña', '🍍', '#ffd84a'], albahaca: ['Albahaca', '🌿', '#3f9a4a'], jamon: ['Jamón', '🥓', '#ff9fae'],
    queso: ['Queso', '🧀', '#ffd35a'], lechuga: ['Lechuga', '🥬', '#7fd05a'], tomate: ['Tomate', '🍅', '#ff4b3c'], pepino: ['Pepino', '🥒', '#9adf7a'], aguacate: ['Aguacate', '🥑', '#a8c95a'], zanahoria: ['Zanahoria', '🥕', '#ff8a3a'], papa: ['Papa', '🥔', '#ecd08a'], elote: ['Elote', '🌽', '#ffd84a']
  },
  MOLDES: { estrella: ['Estrella', '⭐'], corazon: ['Corazón', '💗'], arbol: ['Arbolito', '🎄'], muneco: ['Muñequito', '🍪'] },
  get f() { return Casa.est.com.f; }, get ap() { return Casa.est.com.ap; },

  /* ---------------------------------------------------- datos */
  revisar(c) {
    const r = { f: {}, ap: {} }, N = Casa.num, id = v => typeof v === 'string' && /^[\w-]{1,40}$/.test(v); if (!c || typeof c !== 'object') return r; let mano = 0; const lleno = new Set();
    Object.values(c.f || {}).slice(0, 300).forEach(e => {
      const T = e && this.TIPOS[e.t]; if (!T || !id(e.id) || r.f[e.id]) return; const o = { id: e.id, t: e.t, q: N(e.q, 0, 0, 8) | 0, temp: N(e.temp, 0, 0, 1) }, d = e.d || {};
      if (typeof e.prep === 'string' && /^[a-z0-9]{1,14}$/.test(e.prep)) o.prep = e.prep; if (Array.isArray(e.ing)) o.ing = e.ing.filter(k => this.ING[k]).slice(0, 8); if (this.MOLDES[e.molde]) o.molde = e.molde; if (/^#[0-9a-f]{6}$/i.test(e.col)) o.col = e.col; if (e.sucio) o.sucio = 1; if (e.lav) o.lav = N(e.lav, 0, 0, 2) | 0; if (e.pan) o.pan = 1;
      Recetas.leer(o,e);
      if (e.t === 'cosa') { o.it = Casa.revisarItem(e.it); if (!o.it) return; }
      if (d.k === 'mano' && !mano) { mano = 1; o.d = { k: 'mano' }; } else if (d.k === 'en' && id(d.o) && !lleno.has(d.o + '|' + d.r)) { lleno.add(d.o + '|' + d.r); o.d = { k: 'en', o: d.o, r: N(d.r, 0, 0, 40) | 0 }; } else if (d.k === 'sobre' && id(d.o)) o.d = { k: 'sobre', o: d.o, p: [N((d.p || [])[0], 0, -200, 200), N((d.p || [])[1], 0, -200, 200)], g: N(Math.atan2(Math.sin(d.g), Math.cos(d.g)), 0, -4, 4) };
      else { const w = d.p && d.p.length === 3 ? d.p : d.w || [0, 0, 0]; o.d = { k: 'piso', p: [0, 1, 2].map(i => N(w[i], 0, -200, 200)) }; }
      if (Array.isArray(d.w)) o.d.w = [0, 1, 2].map(i => N(d.w[i], 0, -200, 200)); r.f[o.id] = o;
    });
    Object.keys(c.ap || {}).slice(0, 200).forEach(k => { if (!id(k)) return; const a = {}, x = c.ap[k] || {}; ['micro', 'horno', 'horn', 'uso'].forEach(m => { if (x[m]) a[m] = { r: N(x[m].r, 0, 0, 120), T: N(x[m].T, 8, 1, 120), on: x[m].on ? 1 : 0 }; }); if (Object.keys(a).length) r.ap[k] = a; });
    return r;
  },
  nuevo(t, o, d) { const e = Object.assign({ id: Casa.nid('c'), t, q: 0, temp: 0.3 }, o || {}, { d: d || { k: 'mano' } }); this.f[e.id] = e; this.pintar(e); Casa.pronto(); return e; },
  quitar(e) { delete this.f[e.id]; this.soltarMalla(e.id); Casa.pronto(); },
  mano() { return Object.values(this.f).find(e => e.d.k === 'mano') || null; },
  en(o, r) { return Object.values(this.f).filter(e => e.d.k === 'en' && e.d.o === o && (r == null || e.d.r === r)); },
  sobre(o) { return Object.values(this.f).filter(e => e.d.k === 'sobre' && e.d.o === o); },
  // Algo preparado en la refri de las casas amuebladas
  surtir(est, refri) { const m = (t, r, x) => { const e = Object.assign({ id: Casa.nid('c'), t, temp: 0, d: { k: 'en', o: refri, r } }, x); est.com.f[e.id] = e; }; m('porcion', 2, { q: 4, ing: ['pepperoni', 'albahaca'] }); m('porcion', 3, { q: 4, ing: ['champi', 'aceituna'] }); m('sopa', 0, { q: 5, ing: ['zanahoria', 'papa', 'elote'] }); },
  // Al sacar un mueble del inventario trae otro identificador: su contenido lo sigue
  mudar(a, b) { if (a === b) return; Object.values(this.f).forEach(e => { if (e.d.o === a) e.d.o = b; }); if (this.ap[a]) { this.ap[b] = this.ap[a]; delete this.ap[a]; } },
  // Comida de muebles borrados para siempre: queda en el piso, donde estaba. Si el mueble está en el inventario, espera adentro.
  huerfanos() {
    const E = Casa.est, inv = new Set(); E.inv.forEach(x => x.items.forEach(i => inv.add(i.id))); let n = 0;
    Object.values(this.f).forEach(e => { if (e.t === 'cosa' && E.items[e.it.id]) { this.quitar(e); return; } if (!e.d.o || E.items[e.d.o] || inv.has(e.d.o)) return; const w = e.d.w || [0, 0, 0]; e.d = { k: 'piso', p: [w[0], w[3] != null ? w[3] : Math.floor((w[1] + 0.3) / Casa.H) * Casa.H, w[2]] }; n++; });
    Object.keys(this.ap).forEach(k => { if (!E.items[k] && !inv.has(k)) delete this.ap[k]; }); return n;
  },
  caliente(e) { return (e.temp || 0) > 0.55; },
  comible(e) { if(Recetas.tipos[e.t])return !e.sucio && (e.q>0||e.caldo>0) && Recetas.listo(e);return e.q > 0 && !e.sucio && ({ porcion: 1, sopa: 1, sandwich: e.prep === 'mitad', taza: e.prep !== 'cacao', vaso: 1, galleta: 1, palomitas: 1 })[e.t]; },
  calentable(e) { return e.q > 0 && ['porcion', 'sopa', 'taza', 'sandwich'].includes(e.t); },
  traste(e) { return !!e.sucio || e.q === 0 && ['porcion', 'sopa', 'taza', 'vaso', 'sandwich', 'pizza', 'olla', 'galletas','frances','helado','fideos','sushi','pastel','tajada'].includes(e.t) && !e.prep; },
  nombre(e) {
    if (e.t === 'cosa') return e.it.n || CasaCat.T[e.it.t].n; const T = this.TIPOS[e.t], s = e.temp > 0.55 ? ' caliente' : e.temp < 0.12 ? ' fría' : '';
    if (e.sucio || this.traste(e)) return ({ sopa: 'Tazón', taza: 'Taza', vaso: 'Vaso', olla: 'Olla', pizza: 'Charola', galletas: 'Charola' }[e.t] || 'Plato') + (e.sucio ? ' por lavar' : ['sopa', 'vaso'].includes(e.t) || e.t === 'porcion' || e.t === 'sandwich' ? ' limpio' : ' limpia');
    if (Recetas.tipos[e.t])return Recetas.nombre(e);
    if (e.t === 'pizza') return ({ masa: 'Bola de masa', extendida: 'Masa extendida', salsa: 'Pizza con salsa', queso: 'Pizza con queso', lista: 'Pizza cruda', horneada: 'Pizza entera', cortada: 'Pizza en porciones' })[e.prep] || T.n; if (e.t === 'verduras') return e.prep === 'picada' ? 'Verduras picadas' : 'Verduras';
    if (e.t === 'taza') return ({ leche: 'Taza de leche', cacao: 'Leche con cacao', chocolate: 'Chocolate', cafe: 'Café' })[e.prep] + (s && e.prep !== 'cafe' ? s.replace('fría', e.prep === 'chocolate' ? 'frío' : 'fría') : ''); if (e.t === 'vaso') return ({ agua: 'Vaso de agua', licuado: 'Licuado', leche: 'Vaso de leche' })[e.prep] || T.n;
    if (e.t === 'galletas') return ({ masa: 'Masa de galletas', extendida: 'Masa extendida', cortada: 'Galletas crudas', horneada: 'Galletas horneadas', decorada: 'Galletas decoradas', bandeja: 'Bandeja de galletas' })[e.prep]; if (e.t === 'sandwich') return e.prep === 'mitad' ? 'Medio sándwich' : T.n; if (e.t === 'sopa') return 'Sopa' + s; if (e.t === 'porcion') return T.n + s;
    if (e.t === 'olla') return ({ agua: 'Olla con agua', cruda: 'Olla con verduras', lista: 'Olla de sopa' })[e.prep] || T.n; return T.n + (e.t === 'galleta' || e.t === 'palomitas' ? '' : s);
  },

  /* --------------------------------------------------- figuras */
  _geo: new Map(), M: new Map(),
  pz(g, k, col, m, p, r, o, mt, op) { const K = k + JSON.stringify([m, o]); let G1 = this._geo.get(K); if (!G1) this._geo.set(K, G1 = k === 'gajo' ? this.gajo(...m) : this.geometria(k,m,o)); const x = new THREE.Mesh(G1, CasaMat.dar(CasaMat.ranura([col, mt || 'liso', op == null ? 1 : op]))); x.position.set(...p); if (r) x.rotation.set(r[0] * Math.PI / 180, (r[1] || 0) * Math.PI / 180, (r[2] || 0) * Math.PI / 180); x.userData.suelo = 1; g.add(x); return x; },
  geometria(k,m,o) {
    // La silueta manda. Reservamos más caras para platos y bordes grandes.
    const [w,h,d]=m;
    if(k==='cil'||k==='palo')return new THREE.CylinderGeometry(.5,.5,1,w<.034?8:w<.1?14:28).scale(w,h,d);
    if(k==='esf'||k==='bola')return new THREE.SphereGeometry(.5,w<.04?7:14,w<.04?5:8).scale(w,h,d);
    return CasaGeo.hacer(k,w,h,d,o);
  },
  // Gajo de pizza: anillo de r0 a r1 (r0 crece con cada mordida)
  gajo(r0, r1, alto, ang) { const a = (ang || 45) * Math.PI / 360, P = [], n = 5; for (let i = 0; i <= n; i++) { const t = -a + 2 * a * i / n; P.push([Math.sin(t) * r1, Math.cos(t) * r1]); } if (r0 < 0.004) P.push([0, 0]); else for (let i = n; i >= 0; i--) { const t = -a + 2 * a * i / n, w = r0 + (i % 2 ? 0.008 : -0.004); P.push([Math.sin(t) * w, Math.cos(t) * w]); } const g = CasaGeo.prisma(P.reverse(), alto); g.rotateX(Math.PI / 2); return g.index ? g.toNonIndexed() : g; },
  plato(g, d, col) { this.pz(g, 'torno', col || '#ffffff', [d, 0.02, d], [0, 0.01, 0], null, [[0, 0], [0.6, 0], [0.96, 0.8], [0.94, 1], [0.58, 0.3], [0, 0.3]], 'ceramica'); this.pz(g, 'toro', '#ffc6e2', [d, d, 0.008], [0, 0.018, 0], [90, 0, 0], null, 'ceramica'); },
  tropiezo(g, k, x, y, z, s) { const c = this.ING[k][2]; s = s || 1; if (k === 'pepperoni' || k === 'tomate' || k === 'pepino') this.pz(g, 'cil', c, [0.036 * s, 0.005, 0.036 * s], [x, y, z]); else if (k === 'aceituna') this.pz(g, 'toro', c, [0.024 * s, 0.024 * s, 0.009], [x, y, z], [90, 0, 0]); else if (k === 'champi') this.pz(g, 'semi', c, [0.03 * s, 0.012, 0.024 * s], [x, y + 0.003, z]); else if (k === 'albahaca') this.pz(g, 'esf', c, [0.034 * s, 0.006, 0.018 * s], [x, y + 0.002, z], [0, x * 900, 0]); else this.pz(g, 'caja', c, [0.026 * s, 0.009, 0.02 * s], [x, y + 0.002, z], [0, x * 700, 0]); },
  liquido(e) { return e.t === 'sopa' || e.t === 'olla' ? (e.prep === 'agua' ? '#a8dcf4' : e.prep === 'cruda' ? '#d9d39a' : '#f0903a') : ({ leche: '#ffffff', cacao: '#c99a78', chocolate: '#6b3f26', cafe: '#4a2a18', agua: '#bfe9ff', licuado: e.col || '#ff9fc8' })[e.prep] || '#ffffff'; },
  galletaForma(g, m, col, x, y, z, s) { const a = [90, 0, 0]; if (m === 'estrella') this.pz(g, 'estrella', col, [0.09 * s, 0.09 * s, 0.014], [x, y, z], a); else if (m === 'corazon') this.pz(g, 'corazon', col, [0.08 * s, 0.075 * s, 0.014], [x, y, z], [-90, 0, 0]); else if (m === 'arbol') { this.pz(g, 'tri', col, [0.08 * s, 0.05 * s, 0.014], [x, y, z - 0.012 * s], [-90, 0, 0]); this.pz(g, 'tri', col, [0.09 * s, 0.05 * s, 0.013], [x, y, z + 0.018 * s], [-90, 0, 0]); } else { this.pz(g, 'cil', col, [0.04 * s, 0.014, 0.04 * s], [x, y, z - 0.03 * s]); this.pz(g, 'suave', col, [0.036 * s, 0.013, 0.07 * s], [x, y, z + 0.008 * s]); this.pz(g, 'suave', col, [0.09 * s, 0.013, 0.02 * s], [x, y, z]); } },
  // Arma la figura de un alimento según su estado
  malla(e) {
    const g = new THREE.Group(), P = (...a) => this.pz(g, ...a), al = e._alzada; let R = 0;
    if (Recetas.tipos[e.t]) {
      if(e.sucio || this.traste(e))this.plato(g,.21);else Recetas.detalle(g,e);
    }
    else if ((e.t==='pizza' && e.q && ['horneada','cortada'].includes(e.prep)) || e.t==='porcion') Cocina.pizza(g,e);
    else if (e.t === 'cosa') { const it = JSON.parse(JSON.stringify(e.it)); it.p = [0, 0, 0]; const o = Casa.armar(it), b = CasaCat.T[it.t]._bb; o.position.y = -b.min.y * it.s[1]; g.add(o); g.userData.obj = o; }
    else if (e.t === 'pizza') {
      const t = e.prep; P('cil', '#b9bcc9', [0.38, 0.008, 0.38], [0, 0.004, 0], null, null, 'metal'); if (!e.q) { P('bola', '#e8b56a', [0.02, 0.01, 0.02], [0.05, 0.01, 0.04]); P('bola', '#e8b56a', [0.014, 0.01, 0.014], [-0.06, 0.01, -0.02]); }
      else if (t === 'masa') P('esf', '#f6e3bd', [0.16, 0.11, 0.16], [0, 0.06, 0]);
      else { const h = t === 'horneada', c = h ? '#e0a354' : '#f6e3bd'; P('cil', c, [0.34, 0.014, 0.34], [0, 0.015, 0]); P('toro', h ? '#c98a45' : '#f1d7a4', [0.35, 0.35, 0.028], [0, 0.022, 0], [90, 0, 0]); if (t !== 'extendida') P('cil', e.salsa==='blanca'?'#fff2c9':'#d8432c', [0.3, 0.004, 0.3], [0, 0.024, 0]); if (['queso', 'lista'].includes(t)) for (let i = 0; i < 34; i++) { const a = i * 2.4, r = Math.sqrt(i / 34) * 0.135; P('caja', '#fff0b0', [0.03, 0.006, 0.007], [Math.cos(a) * r, 0.029, Math.sin(a) * r], [0, i * 50, 0]); } if (h) { P('cil', '#ffc93f', [0.3, 0.006, 0.3], [0, 0.028, 0]); for (let i = 0; i < 9; i++) { const a = i * 2.4, r = Math.sqrt(i / 9) * 0.12; P('esf', '#ffb52a', [0.05, 0.007, 0.04], [Math.cos(a) * r, 0.03, Math.sin(a) * r]); } } const L = e.ing || []; if (L.length && (t === 'lista' || h)) for (let i = 0; i < 18; i++) { const a = i * 2.4 + 0.6, r = Math.sqrt((i + 0.4) / 18) * 0.13; this.tropiezo(g, L[i % L.length], Math.cos(a) * r, 0.034, Math.sin(a) * r); } }
    } else if (e.t === 'sandwich') {
      const L = e.ing || [], una = (x, k, z) => { const s = new THREE.Group(); s.position.set(x, 0.014, 0); s.scale.set(k, 1, z || 1); let y = 0.011; this.pz(s, 'suave', '#e8b878', [0.14, 0.022, 0.15], [0, y, 0]); y += 0.012; L.forEach(q => { const h = q === 'queso' || q === 'jamon' ? 0.008 : 0.012; y += h / 2; if (q === 'tomate' || q === 'pepino') [-0.035, 0.035].forEach(a => [-0.035, 0.035].forEach(b => this.pz(s, 'cil', this.ING[q][2], [0.066, h, 0.066], [a, y, b]))); else this.pz(s, q === 'lechuga' ? 'cojin' : 'caja', this.ING[q][2], [0.15, h, 0.158], [0, y, 0]); y += h / 2; }); if (L.length) this.pz(s, 'suave', '#dba45e', [0.14, 0.024, 0.15], [0, y + 0.012, 0]); g.add(s); };
      this.plato(g, 0.26); if (al) { } else if (e.prep === 'mitad') { if (e.q > 0) una(0, 0.5, clamp(e.q / 3, 0.33, 1)); } else if (e.prep === 'cortado') { if (e.q > 3) una(-0.045, 0.5); una(e.q > 3 ? 0.045 : 0, 0.5); } else if (e.q) una(0, 1);
    } else if (e.t === 'sopa') { P('torno', '#ffffff', [0.18, 0.075, 0.18], [0, 0.0375, 0], null, [[0, 0], [0.5, 0], [0.8, 0.3], [1, 1], [0.92, 1], [0.72, 0.34], [0, 0.16]], 'ceramica'); P('toro', '#8fdcc8', [0.182, 0.182, 0.007], [0, 0.073, 0], [90, 0, 0], null, 'ceramica'); if (e.q > 0) { const y = 0.02 + e.q * 0.0088, w = 0.105 + e.q * 0.009; P('cil', this.liquido(e), [w, 0.004, w], [0, y, 0]); for (let i = 0; i < 3 + e.q; i++) { const a = i * 2.4, r = Math.sqrt(i / 8) * w * 0.4; P('caja', (this.ING[(e.ing || ['zanahoria'])[i % (e.ing || [1]).length]] || this.ING.zanahoria)[2], [0.015, 0.01, 0.015], [Math.cos(a) * r, y + 0.003, Math.sin(a) * r], [0, i * 40, 0]); } } else if (e.sucio) P('cil', '#f0a860', [0.09, 0.002, 0.09], [0, 0.0135, 0], null, null, 'liso', 0.6); if (e.q > 0 && !al) { P('caja', '#dfe3ea', [0.008, 0.003, 0.13], [0.12, 0.004, 0.02], null, null, 'metal'); } }
    else if (e.t === 'olla') {
      P('torno', '#ff6f9f', [0.28, 0.16, 0.28], [0, 0.08, 0], null, [[0, 0], [0.9, 0], [1, 0.1], [1, 1], [0.92, 1], [0.92, 0.12], [0, 0.1]], 'ceramica'); [-0.16, 0.16].forEach(x => P('caja', '#4a4456', [0.05, 0.02, 0.08], [x, 0.12, 0], null, null, 'plastico'));
      if (e.q > 0) { const y = 0.03 + e.q * 0.026; g.userData.superficie=P('cil', this.liquido(e), [0.255, 0.004, 0.255], [0, y, 0]); if (e.prep !== 'agua') for (let i = 0; i < 16; i++) { const a = i * 2.4, r = Math.sqrt(i / 16) * 0.11; P('caja', this.ING[(e.ing || ['zanahoria'])[i % e.ing.length]][2], [0.018, 0.012, 0.018], [Math.cos(a) * r, y + 0.003, Math.sin(a) * r], [0, i * 40, 0]); } g.userData.bur = [0, 1, 2, 3, 4, 5].map(i => { const b = P('bola', '#ffffff', [0.022, 0.014, 0.022], [Math.cos(i * 2.4) * 0.07, y, Math.sin(i * 2.4) * 0.07], null, null, 'transparente', 0.6); b.visible = false; b.userData.y = y; return b; }); }
    } else if (e.t === 'taza') { P('torno', '#ffb6dd', [0.095, 0.1, 0.095], [0, 0.05, 0], null, [[0, 0], [0.74, 0], [0.86, 0.08], [1, 0.4], [1, 1], [0.9, 1], [0.88, 0.4], [0.7, 0.12], [0, 0.1]], 'ceramica'); P('toro', '#ffb6dd', [0.055, 0.06, 0.012], [0.06, 0.052, 0], null, null, 'ceramica'); if (e.q > 0) { g.userData.superficie=P('cil', this.liquido(e), [0.082, 0.004, 0.082], [0, 0.018 + e.q * 0.017, 0]); if (e.prep === 'chocolate' && e.q === 4) [0, 1, 2].forEach(i => P('suave', '#ffffff', [0.02, 0.014, 0.02], [Math.cos(i * 2.1) * 0.018, 0.09, Math.sin(i * 2.1) * 0.018])); } }
    else if (e.t === 'vaso') { P('tubo', '#dff4ff', [0.08, 0.14, 0.08], [0, 0.07, 0], null, 0.9, 'vidrio', 0.4); P('cil', '#dff4ff', [0.076, 0.008, 0.076], [0, 0.004, 0], null, null, 'vidrio', 0.5); if (e.q > 0) P('cil', this.liquido(e), [0.07, 0.028 * e.q, 0.07], [0, 0.008 + 0.014 * e.q, 0], null, null, e.prep === 'agua' ? 'transparente' : 'liso', e.prep === 'agua' ? 0.6 : 1); if (e.prep === 'licuado' && e.q) P('palo', '#ff5f9e', [0.008, 0.17, 0.008], [0.015, 0.1, 0], [0, 0, -10]); }
    else if (e.t === 'verduras') {
      P('suave', '#d9a86c', [0.32, 0.018, 0.22], [0, 0.009, 0], null, null, 'madera'); if (e.prep === 'picada') for (let i = 0; i < 36; i++) { const a = i * 2.4, r = Math.sqrt(i / 36) * 0.09; P('caja', this.ING[(e.ing || ['zanahoria', 'papa', 'elote'])[i % (e.ing || [1, 2, 3]).length]][2], [0.017, 0.014, 0.017], [Math.cos(a) * r * 1.25, 0.026 + (i % 3) * 0.007, Math.sin(a) * r], [0, i * 37, 0]); }
      else { P('cono', '#ff8a3a', [0.04, 0.17, 0.04], [-0.06, 0.04, 0.03], [0, 0, 90]); [0, 1, 2].forEach(i => P('esf', '#4fae4a', [0.05, 0.012, 0.016], [0.045, 0.042, 0.02 + i * 0.012], [0, i * 25 - 25, 20])); P('esf', '#ecd08a', [0.085, 0.06, 0.065], [0.09, 0.046, -0.03]); P('esf', '#ff4b3c', [0.06, 0.056, 0.06], [-0.08, 0.045, -0.05]); P('esf', '#7fd05a', [0.1, 0.075, 0.09], [0.005, 0.05, -0.055]); }
    } else if (e.t === 'galletas') {
      const t = e.prep; P('suave', t === 'bandeja' ? '#ffd1ec' : '#a9adba', [0.38, 0.014, 0.28], [0, 0.007, 0], null, null, t === 'bandeja' ? 'ceramica' : 'metal'); if (e.q) { if (t === 'masa') { P('esf', '#d9a066', [0.17, 0.1, 0.15], [0, 0.055, 0]); } else if (t === 'extendida') P('suave', '#d9a066', [0.32, 0.014, 0.22], [0, 0.021, 0]); else for (let i = 0; i < e.q; i++) { const x = -0.12 + (i % 3) * 0.12, z = i < 3 ? -0.062 : 0.062, c = t === 'cortada' ? '#dca86e' : '#b87a45'; this.galletaForma(g, e.molde, c, x, 0.021, z, 1); if (t === 'decorada' || t === 'bandeja') this.galletaForma(g, e.molde, e.col || '#ffffff', x, 0.0265, z, 0.68); } }
    } else if (e.t === 'galleta') { if (e.q > 0) { const s = new THREE.Group(); s.scale.z = clamp(e.q / 3, 0.3, 1); this.galletaForma(s, e.molde, '#b87a45', 0, 0.008, 0, 1.15); this.galletaForma(s, e.molde, e.col || '#ffffff', 0, 0.0135, 0, 0.78); g.add(s); } }
    else if (e.t === 'palomitas') { for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; P('caja', i % 2 ? '#ffffff' : '#e0344f', [0.058, 0.17, 0.006], [Math.sin(a) * 0.066, 0.085, Math.cos(a) * 0.066], [0, i * 45, 0]); } P('cil', '#fff0c0', [0.13, 0.01, 0.13], [0, 0.03 + e.q * 0.02, 0]); for (let i = 0; i < 16 && e.q; i++) { const a = i * 2.4, r = Math.sqrt(i / 16) * 0.055; P('bola', i % 3 ? '#fff6d8' : '#ffe08a', [0.032, 0.028, 0.032], [Math.cos(a) * r, 0.045 + e.q * 0.02 + (i % 3) * 0.008, Math.sin(a) * r]); } }
    if(e.t==='pizza'&&e.caja)Recetas.caja(g,e);
    if (e.lav === 1) for (let i = 0; i < 12; i++) { const a = i * 2.4, r = Math.sqrt(i / 12) * 0.1; P('bola', '#ffffff', [0.05, 0.045, 0.05], [Math.cos(a) * r, 0.03 + (i % 3) * 0.02, Math.sin(a) * r], null, null, 'transparente', 0.85); }
    return g;
  },
  firma(e) { return [e.t, e.t==='helado'||e.t==='lata'?0:e.q, (e.vr||e.pieza!=null||e.caja||e.masa)?Recetas.firma(e):'', e.prep, (e.ing || []).join(), e.molde, e.col, e.sucio, e.lav, e._alzada ? 1 : 0, e.t === 'cosa' ? e.it.id : ''].join('|'); },
  soltarMalla(id) { const m = this.M.get(id); if (!m) return; if (m.parent) m.parent.remove(m); Cocina.borrar(m); m.traverse(o => { if (o.isSprite) o.material.dispose(); }); this.M.delete(id); },
  // Dónde está un alimento, en medidas de la casa. null: su mueble está guardado en el inventario.
  lugar(e, d) {
    d = d || e.d; if (d.k === 'piso') return { p: new V3(...d.p), g: 0 }; if (d.k === 'mano') return Acc.lugarMano(e);
    const it = Casa.est.items[d.o], g = it && Casa.objs.get(d.o); if (!g) return null; const T = CasaCat.T[it.t], s = Acc.mesaDe(it); let v, y = Acc.giroDe(it);
    if (d.k === 'en') { const r = T.ranuras && T.ranuras[d.r] || (() => { const b = T._bb, n = d.r % 6; return [lerp(b.min.x, b.max.x, 0.3 + (n % 2) * 0.4), b.min.y + (b.max.y - b.min.y) * (0.12 + Math.floor(n / 2) * 0.3), (b.min.z + b.max.z) / 2]; })(); v = new V3(...r);
      if (T.acc === 'cajones') v.add(g.userData.hojas[0].position);
      const k = g.userData.hojas && g.userData.hojas[1]; if (it.t === 'microondas' && k) y += k.rotation.y; }
    else { if (!s) return null; v = new V3(d.p[0], s.y, d.p[1]); y += d.g || 0; }
    return { p: v.applyMatrix4(g.matrix), g: y, n: g.userData.nivel, chico: d.k === 'en' ? (T.acc === 'cajones' ? Math.min(.62, .064 / Acc.radioDe(e)) : 1) * Math.min(1, Math.min(Math.abs(it.s[0]), Math.abs(it.s[2]))) : 1 };
  },
  // (al recargar, primero llega la casa y luego ella)
  pintar(e) {
    if (!Casa.raiz || e.d.k === 'mano' && !G.player) return; let m = this.M.get(e.id); const f = this.firma(e); if (!m || m.userData.f !== f) { this.soltarMalla(e.id); m = this.malla(e); m.userData.f = f; m.userData.com = e.id; m.traverse(o => { if (o.isMesh) o.castShadow = GuatemalaWorldSync.sombras; }); this.M.set(e.id, m); Casa.raiz.add(m); }
    const v = Acc.vuelo && Acc.vuelo.id === e.id ? Acc.vuelo : null, L = v ? { p: v.p, g: v.g,rx:v.rx,rz:v.rz } : this.lugar(e); m.visible = !m.userData.oculto && !!L && (e.d.k === 'mano' || !!v || L.n == null || Casa.nivel == null || L.n <= Casa.nivel) && !(Casa.editando && e.d.k === 'mano'); if (!L) return m;
    if (e.d.k === 'mano' && G.cam.fp && !v) m.visible = true; m.position.copy(L.p); m.rotation.set(L.rx || 0, L.g, L.rz || 0, 'YXZ'); m.scale.setScalar(L.chico || 1);
    if (e.d.o && !v) e.d.w = [+L.p.x.toFixed(2), +L.p.y.toFixed(2), +L.p.z.toFixed(2)]; return m;
  },

  /* ------------------------------------------------ calor y tiempo */
  SEG: { micro: 8, horno: 12, horn: 14 },
  update(dt) {
    if (!Casa.listo || !Casa.raiz || typeof Acc === 'undefined') return; const F = this.f, vivo = Jardin.dentro && !Casa.editando;
    this.M.forEach((m, id) => { if (!F[id]) this.soltarMalla(id); }); if (!Jardin.dentro) return;
    // La física limita sus pasos a 50 ms. El reloj de cocina conserva el tiempo de los cuadros lentos.
    const paso = dt === .05 ? Math.max(dt, G.dtAccion || 0) : dt;
    if (vivo && !document.hidden) Object.keys(this.ap).forEach(k => {
      const it = Casa.est.items[k];
      if (it) for (const q of ['micro', 'horno', 'horn']) {
        const a = this.ap[k][q];
        if (a) this.cocer(it, q, a, paso);
      }
    });
    Object.values(F).forEach(e => {
      if (vivo && e.t !== 'cosa') { const en = e.d.k === 'en' && Casa.est.items[e.d.o], frio = en && en.t === 'refri', a = en && this.ap[e.d.o], fuego = a && (e.d.r === 0 && a.horn && a.horn.on || e.d.r === 1 && a.horno && a.horno.on || a.micro && a.micro.on); if (!fuego && e.temp > 0) { const m = frio ? 0 : 0.3; if (e.temp !== m) e.temp = e.temp > m ? Math.max(m, e.temp - dt / (frio ? 12 : 130)) : Math.min(m, e.temp + dt / 200); } else if (!fuego && !frio && e.temp < 0.3) e.temp = Math.min(0.3, e.temp + dt / 200); }
      const m = this.pintar(e); if (!m || !m.visible) return;
      if(e.d.k==='en' && !Acc.vuelo){const it=Casa.est.items[e.d.o]; if(it && !it.ab && !(Acc.T(it).acc==='cajones' && Casa.objs.get(it.id)?.userData.gira) && ['refri','trastes','cajones'].includes(Acc.T(it).acc)){m.visible=false;return;}} const B = m.userData.bur; if (B) { const h = e.d.k === 'en' && this.ap[e.d.o] && this.ap[e.d.o].horn, on = h && h.on && e.temp > 0.5; B.forEach((b, i) => { b.visible = !!on; const k = (G.time * 1.6 + i * 0.37) % 1; b.scale.setScalar(Math.sin(k * Math.PI) + 0.05); }); }
      if(e.t==='pizza'||e.t==='banana'||e.t==='paleta')Recetas.tick(e,m,dt);
      // Vapor de lo que está caliente
      if(this.caliente(e)&&e.q>0&&m.position.distanceToSquared(Acc.yo())<16&&!(e.d.k==='en'&&!Casa.est.items[e.d.o]?.ab&&e.t!=='olla'))this.vapor(m,e);
      else if(m.userData.vaho)m.userData.vaho.visible=false;
    });
  },
  vapor(m,e) {
    let g=m.userData.vaho;
    if(!g){
      g=m.userData.vaho=Cocina.grupo(m);
      for(let j=0;j<3;j++)this.pz(g,'bola','#fff4da',[.029,.035,.03],[0,0,0],null,null,'transparente',.31);
    }
    g.visible=true;
    g.children.forEach((b,j)=>{const t=(G.time*.72+j/3)%1;b.position.set(.035*Math.sin(5*t+2*j),(e.t==='olla'?.16:.085)+t*.177,.031*Math.cos(4*t+j));b.scale.setScalar(Math.sin(t*Math.PI));});
  },
  // Avanza un aparato encendido. Solo cocina si está cerrado y trae algo.
  cocer(it, q, a, dt) {
    const g = Casa.objs.get(it.id), e = this.en(it.id, q === 'horno' ? 1 : 0)[0]; if (!a.on) return;
    if (q !== 'horn' && it.ab || !e) { this.apagar(it, q); return; }
    a.r = Math.max(0, a.r - dt); const k = 1 - a.r / a.T; this._pg = (this._pg || 0) - dt; if (this._pg <= 0) { this._pg = 1.5; Casa.pronto(); }
    if (q === 'micro') { if (g.userData.hojas) g.userData.hojas[1].rotation.y += dt * 1.6; e.temp = Math.max(e.temp, k); Acc.zumba('micro' + it.id, it, 0.5); } else if (q === 'horn') { e.temp = Math.max(e.temp, Math.min(1, k * 1.6)); Acc.zumba('horn' + it.id, it, 0.25); } else { e.temp = Math.max(e.temp, k); Acc.zumba('horno' + it.id, it, 0.2); }
    Acc.contador(it, q, a.r); if (a.r > 0) return;
    a.on = 0; if (q === 'horno') { if (e.t === 'pizza') e.prep = 'horneada'; if (e.t === 'galletas') e.prep = 'horneada'; } else if (q === 'horn') { if (e.t === 'olla' && e.prep === 'cruda') e.prep = 'lista'; } if (e.t === 'taza' && e.prep === 'cacao') e.prep = 'chocolate'; e.temp = 1;
    if (q !== 'micro') { const b = q === 'horno' ? 2 : 1; Casa.activar(it, (it.on || 0) & ~b); } else { g.userData.andando = 0; Casa.vestir(g, it); } delete this.ap[it.id][q]; Acc.contador(it, q, null); Acc.pitido(it); Casa.guardar();
    // Si estaba viendo la olla al sonar, el menú pasa de Revolver a Servir.
    if (Acc.menuAb?.q?.it === it && !Acc.menuAb.clic && !Acc.op) {
      const foco = { it };
      Acc.menu(Acc.nom(it),Acc.opciones(foco),foco);
    }
    UI.toast({ micro: '🔔 ¡Listo! Abre el microondas y retíralo', horno: '🔔 ¡Listo! Ya puedes abrir el horno', horn: '🔔 La sopa está lista. Ya puedes servirla' }[q], 2600);
  },
  encender(it, q) { const A = this.ap[it.id] || (this.ap[it.id] = {}), T = this.SEG[q]; if (!A[q]) A[q] = { r: T, T, on: 1 }; else { A[q].on = 1; if (A[q].r <= 0) A[q].r = T; } if (q === 'micro') { const g = Casa.objs.get(it.id); g.userData.andando = 1; Casa.vestir(g, it); } else Casa.activar(it, (it.on || 0) | (q === 'horno' ? 2 : 1)); Casa.pronto(); },
  // Pausa: guarda los segundos que faltaban
  apagar(it, q) { const a = this.ap[it.id] && this.ap[it.id][q]; if (a) a.on = 0; if (q === 'micro') { const g = Casa.objs.get(it.id); if (g) { g.userData.andando = 0; Casa.vestir(g, it); } } else Casa.activar(it, (it.on || 0) & ~(q === 'horno' ? 2 : 1)); Acc.contador(it, q, null); Casa.pronto(); },
  andando(it, q) { const a = this.ap[it.id] && this.ap[it.id][q]; return !!(a && a.on); },
  montar() { this.M.clear(); const n = this.huerfanos(); Object.values(this.f).forEach(e => this.pintar(e)); Object.keys(this.ap).forEach(k => { const g = Casa.objs.get(k), a = this.ap[k]; if (g && a.micro && a.micro.on) { g.userData.andando = 1; Casa.vestir(g, Casa.est.items[k]); } }); return n; },
  desmontar() { Array.from(this.M.keys()).forEach(k => this.soltarMalla(k)); }
};
