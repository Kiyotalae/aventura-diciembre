'use strict';
/* =====================================================================
   CASA: lo que hay dentro de la casita del Jardín y cómo se guarda.
   · Cada objeto es un dato simple con identificador único:
       { id, t: tipo, p: posición, q: giro (cuaternión), s: escala por eje,
         c: { parte: { c: color, m: material, o: opacidad, b: brillo, k: tamaño de textura } },
         k: bloqueado, x: choca (1/0), g: [grupos, de adentro hacia afuera], v: va pegado a…,
         l: { on, c, i, d } luz, n: nombre, ab: puerta abierta }
   · Las posiciones son relativas al centro del piso de la casita (Jardin.X0).
   · Mientras se juega, los objetos chicos se juntan en pocas mallas para que el
     teléfono no sufra; al editar cada uno vuelve a ser independiente.
   El editor (js/casa-editor.js) solo cambia estos datos y llama a Casa.confirmar().
   ===================================================================== */
const Casa = {
  CLAVE: 'aventura_casa_v1', LIM: { x: 7, z0: -5.5, z1: 5.5, y: 6 }, MAX: 3000,
  est: null, objs: new Map(), raiz: null, listo: false, editando: false, juntos: [], cols: [], luces: [], cerca: null, fantasmas: new Set(),

  /* -------------------------------------------------------- estado */
  ORIGINALES: [
    { id: 'o1', t: 'o-cama', p: [-4.4, 0, -3.6] }, { id: 'o2', t: 'peluche-oso', p: [-5.3, 1.25, -4.6], s: 0.9, c: '#ffd1ec' }, { id: 'o3', t: 'peluche-conejo', p: [-3.6, 1.25, -4.6], s: 0.9, c: '#fff0b8' },
    { id: 'o4', t: 'o-alfombra', p: [0.5, 0, 0.6] },
    { id: 'o5', t: 'peluche-oso', p: [4.6, 0.05, -3.8], s: 1.7, c: '#cbb2ff', y: -0.5 }, { id: 'o6', t: 'peluche-conejo', p: [5.6, 0.05, -2.9], s: 1.3, c: '#ffd1ec', y: -0.3 }, { id: 'o7', t: 'peluche-conejo', p: [3.6, 0.05, -4.2], s: 1.2, c: '#ffffff', y: -0.1 },
    { id: 'o8', t: 'peluche-oso', p: [5.4, 0.05, -4.4], s: 1.5, c: '#fff0b8', y: 0.1 }, { id: 'o9', t: 'peluche-oso', p: [4.4, 0.05, -2.7], s: 1, c: '#ffb6dd', y: 0.3 },
    { id: 'o10', t: 'o-mesita', p: [5, 0, 2.6] }, { id: 'o11', t: 'o-ventana', p: [1.2, 2.45, -5.5] }, { id: 'o12', t: 'o-cuadro', p: [4.6, 2.55, -5.49] }, { id: 'o13', t: 'o-guirnalda', p: [0, 4.77, -5.53] }
  ],
  SUPERFICIES: {
    piso: { n: 'Piso', c: '#e7a6c6' }, fondo: { n: 'Pared del fondo', c: '#e8d6ff' }, izq: { n: 'Pared izquierda', c: '#dcc6ff' }, der: { n: 'Pared derecha', c: '#dcc6ff' }, zocalo: { n: 'Zócalo', c: '#ff9ad5' }
  },
  original() {
    const items = {};
    this.ORIGINALES.forEach(o => { const s = o.s || 1; items[o.id] = { id: o.id, t: o.t, p: o.p.slice(), q: [0, Math.sin((o.y || 0) / 2), 0, Math.cos((o.y || 0) / 2)], s: [s, s, s], e: s, k: 1, or: 1 }; if (o.c) items[o.id].c = { pelaje: { c: o.c } }; });
    return { v: 1, items, sup: {}, amb: { modo: 'auto', i: 1, c: '#ffffff' }, nom: {}, inv: [], mias: [] };
  },
  nid(p) { this._n = (this._n || 0) + 1; return (p || 'i') + Date.now().toString(36) + this._n.toString(36) + Math.floor(Math.random() * 1296).toString(36); },

  // Revisa dato por dato lo que viene del teléfono o de un archivo importado: nada raro entra a la casa
  num(v, d, a, b) { v = +v; return isFinite(v) ? clamp(v, a, b) : d; },
  revisarItem(o) {
    if (!o || typeof o !== 'object' || !CasaCat.T[o.t]) return null;
    const N = this.num, id = v => typeof v === 'string' && /^[\w-]{1,40}$/.test(v), hex = v => typeof v === 'string' && /^#[0-9a-f]{6}$/i.test(v), p = o.p || [], q = o.q || [], s = o.s || [];
    const r = { id: id(o.id) ? o.id : this.nid(), t: o.t, p: [0, 1, 2].map(i => N(p[i], 0, -200, 200)), q: [0, 1, 2, 3].map(i => N(q[i], i === 3 ? 1 : 0, -1, 1)), s: [0, 1, 2].map(i => N(s[i], 1, 1e-5, 1000)) };
    const l = Math.hypot(...r.q); r.q = l > 1e-6 ? r.q.map(v => v / l) : [0, 0, 0, 1];
    if (o.c && typeof o.c === 'object') { const c = {}; Object.keys(o.c).slice(0, 40).forEach(k => { const a = o.c[k]; if (!/^[\w-]{1,24}$/.test(k) || !a) return; const b = {}; if (hex(a.c)) b.c = a.c.toLowerCase(); if (CasaMat.LISTA[a.m]) b.m = a.m; if (a.o != null) b.o = N(a.o, 1, 0.03, 1); if (a.b != null) b.b = N(a.b, 0, 0, 100); if (a.k != null) b.k = N(a.k, 1, 0.001, 50); if (Object.keys(b).length) c[k] = b; }); if (Object.keys(c).length) r.c = c; }
    if (o.k) r.k = 1; if (o.or) r.or = 1; if (o.x != null) r.x = o.x ? 1 : 0; if (o.ab) r.ab = 1; if (o.dib) r.dib = N(o.dib, 0, 0, 2) | 0; if (id(o.v)) r.v = o.v;
    if (Array.isArray(o.g)) { const g = o.g.filter(id).slice(0, 12); if (g.length) r.g = g; }
    if (o.e != null) r.e = N(o.e, 1, 1e-4, 100); if (typeof o.n === "string" && o.n.trim()) r.n = o.n.trim().slice(0, 40);
    if (o.l && typeof o.l === 'object') r.l = { on: o.l.on === 0 || o.l.on === false ? 0 : 1, c: hex(o.l.c) ? o.l.c : '#ffe2a0', i: N(o.l.i, 0.7, 0, 5), d: N(o.l.d, 5, 0.05, 40) };
    return r;
  },
  revisarLista(L) { return (Array.isArray(L) ? L : []).slice(0, this.MAX).map(o => this.revisarItem(o)).filter(Boolean); },
  revisar(e) {
    if (!e || typeof e !== 'object' || !e.items) return null;
    const r = { v: 1, items: {}, sup: {}, amb: { modo: 'auto', i: 1, c: '#ffffff' }, nom: {}, inv: [], mias: [] }, txt = (v, d) => (typeof v === 'string' && v.trim() ? v.trim().slice(0, 40) : d);
    this.revisarLista(Object.values(e.items)).forEach(i => { r.items[i.id] = i; });
    Object.values(r.items).forEach(i => { if (i.v && (!r.items[i.v] || i.v === i.id)) delete i.v; });
    Object.keys(this.SUPERFICIES).forEach(k => { const a = e.sup && e.sup[k]; if (!a) return; const f = this.revisarItem({ t: 'cubo', c: { pieza: a } }), b = (f.c && f.c.pieza) || {}; if (a.no) b.no = 1; if (Object.keys(b).length) r.sup[k] = b; });
    if (e.amb) { r.amb = { modo: ['auto', 'dia', 'noche'].includes(e.amb.modo) ? e.amb.modo : 'auto', i: this.num(e.amb.i, 1, 0, 2.5), c: /^#[0-9a-f]{6}$/i.test(e.amb.c) ? e.amb.c : '#ffffff' }; }
    if (e.nom) Object.keys(e.nom).slice(0, 500).forEach(k => { if (/^[\w-]{1,40}$/.test(k)) r.nom[k] = txt(e.nom[k], 'Grupo'); });
    ['inv', 'mias'].forEach(k => { r[k] = (Array.isArray(e[k]) ? e[k] : []).slice(0, 400).map(x => ({ id: typeof x.id === 'string' && /^[\w-]{1,40}$/.test(x.id) ? x.id : this.nid('p'), n: txt(x.n, 'Objeto'), items: this.revisarLista(x.items) })).filter(x => x.items.length); });
    return r;
  },

  /* ------------------------------------------------------- guardado */
  prueba() { return /[?&]prueba=casa\b/.test(location.search); },
  // index.html?prueba=casa: entra directo a la casita. No manda correos ni toca su progreso; la casa se guarda aparte.
  prepararPrueba() {
    window.notificarPorCorreo = async () => false; Correo.enviar = async () => true; Correo.oraculo = async () => true; Correo.cofre = () => { };
    Save.data = Save.defaults(); Save.commit = () => true;
    $("#start-title").textContent = "🏠 Prueba: la casita"; $("#start-sub").textContent = "Entra directo a la casita del Jardín para decorarla"; $("#btn-start").textContent = "▶ Entrar";
  },
  entrarPrueba() { const t = setInterval(() => { if (G.modeName !== "jardin" || !G.player) return; clearInterval(t); setTimeout(() => Jardin.entrar(), 900); }, 200); },
  clave(s) { return this.CLAVE + (this.prueba() ? '_prueba' : '') + (s || ''); },
  leer(k, d) { try { const v = JSON.parse(localStorage.getItem(this.clave(k)) || 'null'); return v == null ? d : v; } catch (e) { return d; } },
  escribir(k, v) { try { localStorage.setItem(this.clave(k), JSON.stringify(v)); return true; } catch (e) { console.warn('Casa: no se pudo guardar', e); return false; } },
  cargar() { if (!this.est) this.est = this.revisar(this.leer('', null)) || this.original(); this.foto(); return this.est; },
  guardar() { clearTimeout(this._tg); this._tg = null; const E = this.est, items = {}; Object.keys(E.items).forEach(k => { if (!this.fantasmas.has(k)) items[k] = E.items[k]; }); const ok = this.escribir("", Object.assign({}, E, { items })); if (!ok) UI.toast('⚠️ No queda memoria en el teléfono. Exporta tu casa o borra diseños.', 4200); if (this.alGuardar) this.alGuardar(ok); return ok; },
  limpio() { const e = JSON.parse(JSON.stringify(this.est)); this.fantasmas.forEach(k => delete e.items[k]); return e; },
  pronto() { clearTimeout(this._tg); this._tg = setTimeout(() => this.guardar(), 350); },

  /* ------------------------------------------------------ historial */
  // Se compara todo el estado contra la última foto: cada acción guarda solo lo que cambió
  pasado: [], futuro: [], TOPE: 200,
  foto() { const f = new Map(), E = this.est; Object.keys(E.items).forEach(k => this.fantasmas.has(k) || f.set(k, JSON.stringify(E.items[k]))); f.set('*sup', JSON.stringify(E.sup)); f.set('*amb', JSON.stringify(E.amb)); f.set('*nom', JSON.stringify(E.nom)); f.set('*inv', JSON.stringify(E.inv)); f.set('*mias', JSON.stringify(E.mias)); return this._foto = f; },
  confirmar(nombre) {
    const a = this._foto, b = this.foto(), cam = []; b.forEach((v, k) => { if (a.get(k) !== v) cam.push([k, a.get(k), v]); }); a.forEach((v, k) => { if (!b.has(k)) cam.push([k, v, undefined]); });
    if (!cam.length) return false;
    this.pasado.push({ n: nombre, cam }); if (this.pasado.length > this.TOPE) this.pasado.shift(); this.futuro = [];
    this.pronto(); if (this.alCambiar) this.alCambiar(); return true;
  },
  _aplicar(cam, i) {
    const E = this.est;
    cam.forEach(c => { const v = c[i]; if (c[0][0] === '*') { E[c[0].slice(1)] = JSON.parse(v); return; } if (v === undefined) { delete E.items[c[0]]; this.quitarObj(c[0]); } else { E.items[c[0]] = JSON.parse(v); this.poner(c[0]); } });
    if (cam.some(c => c[0] === '*sup')) this.pintarSuperficies();
    this.foto(); this.pronto(); if (this.alCambiar) this.alCambiar();
  },
  deshacer() { const h = this.pasado.pop(); if (!h) return null; this.futuro.push(h); this._aplicar(h.cam, 1); return h; },
  rehacer() { const h = this.futuro.pop(); if (!h) return null; this.pasado.push(h); this._aplicar(h.cam, 2); return h; },
  // Cambia toda la casa (cargar un diseño, importar, restaurar). También se puede deshacer.
  reemplazar(est, nombre, todo) {
    if (this.fantasmas.size) CasaEditor.cancelarFant();
    const E = this.est; E.items = est.items; E.sup = est.sup; E.amb = est.amb; E.nom = est.nom; if (todo) { E.inv = est.inv; E.mias = est.mias; }
    Array.from(this.objs.keys()).forEach(k => this.quitarObj(k)); Object.keys(E.items).forEach(k => this.poner(k)); this.pintarSuperficies(); this.confirmar(nombre);
  },

  /* ------------------------------------------------------- diseños */
  disenos() { return (this._dis || (this._dis = this.leer('_disenos', []))); },
  guardarDiseno(n) { const L = this.disenos(), d = { id: this.nid('d'), n: n.slice(0, 40), f: Date.now(), est: this.limpio() }; const v = L.find(x => x.n === d.n); if (v) Object.assign(v, d, { id: v.id }); else L.unshift(d); if (!this.escribir('_disenos', L)) { this._dis = null; return false; } return true; },
  borrarDiseno(id) { this._dis = this.disenos().filter(d => d.id !== id); this.escribir('_disenos', this._dis); },

  /* ---------------------------------------------- objetos en la escena */
  // Arma el objeto 3D de un dato (sirve para la casa, la vista previa y las miniaturas)
  armar(it) {
    const T = CasaCat.armar(it.t), g = new THREE.Group(); g.userData.casa = it.id; g.userData.t = it.t; let piv = null;
    if (T.hoja) { piv = new THREE.Group(); piv.position.set(...T.hoja.eje); g.add(piv); g.userData.hoja = piv; }
    Object.keys(T._g).forEach(sl => { const m = new THREE.Mesh(T._g[sl], undefined); m.userData.parte = sl; if (piv && T.hoja.sl.includes(sl)) { m.position.set(-T.hoja.eje[0], -T.hoja.eje[1], -T.hoja.eje[2]); piv.add(m); } else g.add(m); });
    if (T.extra) T.extra(g, it); this.vestir(g, it); this.colocar(g, it); return g;
  },
  vestir(g, it) {
    const apagada = it.l && !it.l.on; const T = CasaCat.T[it.t], W = typeof GuatemalaWorldSync !== 'undefined' && GuatemalaWorldSync.sombras;
    g.traverse(m => { const sl = m.userData.parte; if (!sl) return; const r = CasaMat.ranura(T.sl[sl] || ["#ffffff"], it.c && it.c[sl]); if (apagada && r.m === "neon") { r.m = "liso"; r.c = "#" + new THREE.Color(r.c).multiplyScalar(0.62).getHexString(); } m.material = CasaMat.dar(r); m.castShadow = W && r.o > 0.6 && r.m !== 'neon'; m.receiveShadow = W && r.m !== 'neon'; m.renderOrder = r.o < 0.995 ? 1 : 0; });
    if (g.userData.hoja) g.userData.hoja.rotation.y = it.ab ? -1.75 : 0;
  },
  colocar(g, it) { g.position.set(it.p[0], it.p[1], it.p[2]); g.quaternion.set(it.q[0], it.q[1], it.q[2], it.q[3]); g.scale.set(it.s[0], it.s[1], it.s[2]); g.updateMatrix(); g.updateMatrixWorld(true); },
  poner(id) {
    const it = this.est.items[id]; if (!it || !this.raiz) return null; let g = this.objs.get(id);
    if (g && g.userData.t !== it.t) { this.quitarObj(id); g = null; }
    if (!g) { g = this.armar(it); this.raiz.add(g); this.objs.set(id, g); g.updateMatrixWorld(true); } else { this.vestir(g, it); this.colocar(g, it); }
    const T = CasaCat.T[it.t]; g.visible = !(T.soloEditor && !this.editando); return g;
  },
  quitarObj(id) { const g = this.objs.get(id); if (!g) return; if (g.parent) g.parent.remove(g); g.traverse(o => { if (o.isSprite) o.material.dispose(); }); this.objs.delete(id); },

  // Piso, paredes y zócalo: son los de siempre (mismas medidas); solo cambia cómo están pintados
  superficies() {
    const M = (w, h, d, x, y, z) => { const m = new THREE.Mesh(CasaGeo.hacer('caja', w, h, d)); m.position.set(x, y, z); m.geometry.computeBoundingSphere(); this.raiz.add(m); return m; };
    this.sup = { piso: M(14, 1, 11, 0, -0.5, 0), fondo: M(14, 6, 0.4, 0, 3, -5.7), izq: M(0.4, 6, 11, -7.2, 3, 0), der: M(0.4, 6, 11, 7.2, 3, 0), zocalo: M(14, 1, 0.1, 0, 0.5, -5.45) };
    Object.keys(this.sup).forEach(k => { this.sup[k].userData.sup = k; }); this.juntas = new THREE.Group(); this.raiz.add(this.juntas);
    for (let i = 0; i < 7; i++) put(box(0.06, 0.02, 11, 0xe9a9c8), -6 + i * 2, 0.01, 0, this.juntas);
    this.pintarSuperficies();
  },
  pintarSuperficies() {
    if (!this.sup) return; const W = GuatemalaWorldSync.sombras;
    Object.keys(this.sup).forEach(k => { const s = this.est.sup[k] || {}, m = this.sup[k]; m.material = CasaMat.dar(CasaMat.ranura([this.SUPERFICIES[k].c, 'liso'], s)); m.visible = !s.no; m.userData.no = !!s.no; m.castShadow = m.receiveShadow = !!W; });
    this.juntas.visible = !(this.est.sup.piso && Object.keys(this.est.sup.piso).length);
  },

  /* ---------------------------------------------- entrar y salir */
  montar() {
    this.cargar(); CasaCat.refrescar(); this.objs.clear(); this.juntos = []; this.cols = []; this.luces = []; this.editando = false;
    this.raiz = new THREE.Group(); this.raiz.position.set(Jardin.X0, 0, 0); G.scene.add(this.raiz); this.raiz.updateMatrixWorld(true);
    this.superficies(); Object.keys(this.est.items).forEach(id => this.poner(id));
    // Una sola «acción» para lo que se puede usar dentro: puertas y lámparas
    const C = this; this.cerca = null;
    G.addInteract({ get x() { return C.cerca ? C.cerca.x : 0; }, get y() { return C.cerca ? C.cerca.y : -99; }, get z() { return C.cerca ? C.cerca.z : 0; }, r: 1.9, get icon() { return C.cerca && C.cerca.puerta ? '🚪' : '💡'; }, get label() { return !C.cerca ? '' : C.cerca.puerta ? (C.cerca.it.ab ? 'Cerrar puerta' : 'Abrir puerta') : (C.luzDe(C.cerca.it).on ? 'Apagar luz' : 'Prender luz'); }, cond: () => !!C.cerca && Jardin.dentro && !C.editando, fn: () => C.usar() });
    this.asentar(); this.listo = true;
  },
  desmontar() { if (this._tg) this.guardar(); if (typeof CasaEditor !== 'undefined' && this.editando) CasaEditor.salir(true); this.listo = false; this.raiz = null; this.sup = null; this.objs.clear(); this.juntos = []; this.cols = []; this.luces = []; this.cerca = null; },
  usar() {
    const c = this.cerca; if (!c) return; const it = c.it;
    if (c.puerta) { it.ab = it.ab ? 0 : 1; if (!it.ab) delete it.ab; this.objs.get(it.id).userData.gira = 1; if (typeof Sonido !== 'undefined') Sonido.fx(it.ab ? 'puerta-madera-abre' : 'puerta-madera-cierra', { vol: 0.55 }); this.choques(); }
    else { it.l = Object.assign(this.luzDe(it), { on: this.luzDe(it).on ? 0 : 1 }); this.vestir(this.objs.get(it.id), it); Sfx.click(); }
    this.foto(); this.pronto();
  },
  luzDe(it) { const L = CasaCat.T[it.t].luz; return Object.assign({ on: 1, c: L ? L.c : '#ffe2a0', i: L ? L.i : 0.7, d: L ? L.d : 5 }, it.l || {}); },

  /* Al terminar de editar: junta lo chico, pone los choques y las luces */
  asentar() { this.separar(); Object.keys(this.est.items).forEach(id => { const g = this.objs.get(id); if (g) g.visible = !(CasaCat.T[this.est.items[id].t].soloEditor && !this.editando); }); if (!this.editando) this.juntar(); this.choques(); },
  separar() { this.juntos.forEach(m => { this.raiz.remove(m); m.geometry.dispose(); }); this.juntos = []; this._verPartes(); },
  juntar() {
    const por = new Map(), e = new V3(), M = new THREE.Matrix4(), N = new THREE.Matrix3(), v = new V3(), n = new V3();
    this.objs.forEach((g, id) => {
      const it = this.est.items[id], T = CasaCat.T[it.t]; if (T.extra || T.hoja || T.soloEditor || T.anima || T.luz) return;
      T._bb.getSize(e); if (Math.max(e.x * it.s[0], e.y * it.s[1], e.z * it.s[2]) > 1.3) return;      // lo grande queda suelto (la cámara lo vuelve transparente si tapa)
      g.children.forEach(m => { const K = m.material.userData.casa; if (!K || m.material.transparent) return; (por.get(K) || por.set(K, []).get(K)).push([m, g, it]); });
    });
    // En trozos de hasta 150 mil vértices, para no armar mallas enormes
    const trozos = []; por.forEach((L, K) => { let T = [], n = 0; L.forEach(q => { const c = q[0].geometry.attributes.position.count; if (n + c > 150000 && T.length) { trozos.push([T, K]); T = []; n = 0; } T.push(q); n += c; }); trozos.push([T, K]); });
    trozos.forEach(([L, K]) => {
      if (L.length < 3) return; const total = L.reduce((a, q) => a + q[0].geometry.attributes.position.count, 0);
      const A = ['position', 'normal', 'tp', 'tn'].map(() => new Float32Array(total * 3)); let i = 0;
      L.forEach(([m, g, it]) => {
        const p = m.geometry.attributes.position, q = m.geometry.attributes.normal; M.copy(g.matrix); N.getNormalMatrix(M); const s = it.s;
        for (let k = 0; k < p.count; k++, i += 3) { v.fromBufferAttribute(p, k); n.fromBufferAttribute(q, k); A[2][i] = v.x * s[0]; A[2][i + 1] = v.y * s[1]; A[2][i + 2] = v.z * s[2]; A[3][i] = n.x / s[0]; A[3][i + 1] = n.y / s[1]; A[3][i + 2] = n.z / s[2]; v.applyMatrix4(M).toArray(A[0], i); n.applyMatrix3(N).normalize().toArray(A[1], i); }
        m.visible = false; m.userData.junto = 1;
      });
      const g = new THREE.BufferGeometry(); ['position', 'normal', 'tp', 'tn'].forEach((k, j) => g.setAttribute(k, new THREE.BufferAttribute(A[j], 3)));
      const r = K.split('|'), m = new THREE.Mesh(g, CasaMat.dar({ c: r[0], m: r[1], o: +r[2], b: +r[3], k: +r[4] }, true)); m.userData.suelo = 1; m.castShadow = L[0][0].castShadow; m.receiveShadow = L[0][0].receiveShadow; this.raiz.add(m); this.juntos.push(m);
    });
  },
  _verPartes() { this.objs.forEach(g => g.traverse(m => { if (m.userData.junto) { m.visible = true; m.userData.junto = 0; } })); },

  /* ------------------------------------------------------- choques */
  chocan(it) { const T = CasaCat.T[it.t]; return it.x != null ? !!it.x : T.col !== 0; },
  // Cajas locales con las que choca un objeto
  cajas(it) {
    const T = CasaCat.armar(it.t);
    if (T.escalones) { const n = T.escalones, b = T._bb, L = []; for (let i = 0; i < n; i++) L.push(new THREE.Box3(new V3(b.min.x, b.min.y, b.min.z), new V3(b.max.x, lerp(b.min.y, b.max.y, (i + 1) / n), lerp(b.max.z, b.min.z, i / n)))); return L; }
    if (T.huecosArco) { const b = T._bb, w = (b.max.x - b.min.x) * 0.16; return [new THREE.Box3(b.min.clone(), new V3(b.min.x + w, b.max.y, b.max.z)), new THREE.Box3(new V3(b.max.x - w, b.min.y, b.min.z), b.max.clone()), new THREE.Box3(new V3(b.min.x, b.max.y - w, b.min.z), b.max.clone())]; }
    if (T.huecos) return T._partes.filter(p => !(p.hoja && it.ab)).map(p => p.b);
    return [T._bb];
  },
  choques() {
    const v = new V3(), X = Jardin.X0; this.cols.forEach(c => { const i = G.colliders.indexOf(c); if (i >= 0) G.colliders.splice(i, 1); }); this.cols = [];
    const mete = b => { const s = b.getSize(new V3()), c = b.getCenter(new V3()); if (s.x > 60 || s.z > 60) return; const k = { mesh: { position: new V3(c.x + X, c.y, c.z) }, hx: s.x / 2, hy: s.y / 2, hz: s.z / 2, vel: new V3(), bounce: 0, tag: 'casa', checkpoint: null }; this.cols.push(k); G.colliders.push(k); };
    this.objs.forEach((g, id) => {
      const it = this.est.items[id]; if (!it || !this.chocan(it)) return;
      this.cajas(it).forEach(b => {
        const s = b.getSize(new V3()), w = s.clone().multiply(new V3(...it.s)), recto = Math.max(...[0, 1, 2].map(i => { const e = new V3().setComponent(i, 1).applyQuaternion(g.quaternion); return Math.min(Math.abs(e.x) + Math.abs(e.y) + Math.abs(e.z) - 1, 1); })) < 0.02;
        // Girado: se corta en pedacitos para que la caja invisible siga la forma
        const paso = Math.max(0.3, Math.min(w.x, w.y, w.z)), n = recto ? [1, 1, 1] : [w.x, w.y, w.z].map(a => clamp(Math.ceil(a / paso), 1, 10));
        for (let i = 0; i < n[0]; i++) for (let j = 0; j < n[1]; j++) for (let k = 0; k < n[2]; k++) {
          const a = new V3(b.min.x + s.x * i / n[0], b.min.y + s.y * j / n[1], b.min.z + s.z * k / n[2]), c = new V3(a.x + s.x / n[0], a.y + s.y / n[1], a.z + s.z / n[2]);
          mete(new THREE.Box3(a, c).applyMatrix4(g.matrix));
        }
      });
    });
  },

  /* --------------------------------------------------- luz y ambiente */
  // Solo unas cuantas luces reales a la vez (las más cercanas); las demás brillan pero no alumbran
  prenderLuces() { if (this.luces.length || !this.raiz) return; const n = window.matchMedia && matchMedia('(pointer:coarse)').matches ? 4 : 6; for (let i = 0; i < n; i++) { const l = new THREE.PointLight(0xffffff, 0, 6); l.userData.casa = 1; this.raiz.add(l); this.luces.push(l); } },
  quitarLuces() { this.luces.forEach(l => { if (l.parent) l.parent.remove(l); }); this.luces = []; },
  update(dt) {
    if (!this.listo) return; const W = GuatemalaWorldSync, p = G.player;
    if (!Jardin.dentro) { if (this.luces.length) this.quitarLuces(); this.cerca = null; return; }
    this.prenderLuces();
    // Ambiente de la casita: automático (la hora real), siempre de día o siempre de noche
    const A = this.est.amb; if (W.hemi && W.on) {
      if (A.modo === 'auto') { W.hemi.intensity = Math.min(W.hemi.intensity, 0.88); W.sol.intensity = Math.min(W.sol.intensity, 0.38); }      // adentro el sol pega suave: si no, los colores se ven blancos
      else if (A.modo === 'dia') { W.hemi.intensity = 0.88; W.hemi.color.set(0xffffff); W.hemi.groundColor.set(0xd8c8dc); W.sol.intensity = 0.4; W.sol.color.set(0xfff4e0); }
      else if (A.modo === 'noche') { W.hemi.intensity = 0.34; W.hemi.color.set(0x9fb0ff); W.hemi.groundColor.set(0x3a3060); W.sol.intensity = 0.12; W.sol.color.set(0x9fb4ff); }
      W.hemi.intensity *= A.i; W.sol.intensity *= Math.min(1.5, A.i); if (A.c !== '#ffffff') W.hemi.color.multiply(this._ca && this._ca._h === A.c ? this._ca : (this._ca = Object.assign(new THREE.Color(A.c), { _h: A.c })));
    }
    this._tl = (this._tl || 0) - dt; const foco = this.editando && typeof CasaEditor !== 'undefined' ? CasaEditor.cam.o : p ? this._fo || (this._fo = new V3()) : null; if (foco && foco === this._fo) foco.set(p.pos.x - Jardin.X0, p.pos.y + 1, p.pos.z);
    if (foco && this._tl <= 0) {
      this._tl = 0.12; const L = []; let mejor = null, md = 1.9;
      this.objs.forEach((g, id) => {
        const it = this.est.items[id], T = it && CasaCat.T[it.t]; if (!T) return;
        if (T.luz) { const l = this.luzDe(it), q = new V3(...T.luz.p).applyMatrix4(g.matrix); if (l.on && l.i > 0) L.push([q.distanceTo(foco) - l.i * 2, q, l]); if (!this.editando) { const d = Math.hypot(g.position.x - foco.x, g.position.z - foco.z); if (d < Math.min(md, 1.5)) { md = d; mejor = { it, x: p.pos.x, y: p.pos.y, z: p.pos.z }; } } }
        if (T.hoja && !this.editando) { const c = T._bb.getCenter(new V3()).applyMatrix4(g.matrix), d = Math.hypot(c.x - foco.x, c.z - foco.z); if (d < md) { md = d; mejor = { it, puerta: 1, x: p.pos.x, y: p.pos.y, z: p.pos.z }; } }
      });
      this.cerca = mejor; if (mejor) { mejor.x += md * 0.99; }
      L.sort((a, b) => a[0] - b[0]); this.luces.forEach((l, i) => { const q = L[i]; if (q) { l.position.copy(q[1]); l.color.set(q[2].c); l.intensity = q[2].i; l.distance = q[2].d; } else l.intensity = 0; });
    }
    this.objs.forEach((g, id) => { const it = this.est.items[id], T = it && CasaCat.T[it.t]; if (!T) return; if (T.anima) T.anima(g, G.time); if (g.userData.gira) { const h = g.userData.hoja, f = it.ab ? -1.75 : 0; h.rotation.y = lerp(h.rotation.y, f, 1 - Math.exp(-dt * 7)); if (Math.abs(h.rotation.y - f) < 0.005) { h.rotation.y = f; g.userData.gira = 0; } } });
  }
};
addEventListener('pagehide', () => { if (Casa._tg) Casa.guardar(); });
document.addEventListener('visibilitychange', () => { if (document.hidden && Casa._tg) Casa.guardar(); });
