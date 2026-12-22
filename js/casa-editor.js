'use strict';
/* =====================================================================
   CASA · EDITOR: tocar, mover, girar, estirar, colocar y agrupar.
   Trabaja siempre sobre los datos de Casa.est.items (coordenadas relativas al
   centro del piso) y al terminar cada acción llama a Casa.confirmar(nombre),
   que la guarda en el historial y en el teléfono.
   La interfaz (botones y paneles) está en js/casa-ui.js.
   ===================================================================== */
const CasaEditor = {
  PASOS: [[1, 'Grande', '1'], [0.5, 'Mediana', '0.5'], [0.1, 'Pequeña', '0.1'], [0.01, 'Mini', '0.01'], [0.001, 'Micro', '0.001'], [0, 'Libre', '∞']], ANGULOS: [1, 5, 15, 30, 45, 90, 0],
  sel: new Set(), modo: 'basico', multi: false, abierto: null, fant: null, op: null, punteros: new Map(), porta: null, gota: null, enlazar: false,
  cam: { o: new V3(0, 1.4, -1), yaw: 0, pitch: 0.5, dist: 12, to: new V3(0, 1.4, -1), tyaw: 0, tpitch: 0.5, tdist: 12, dy: 0 },
  pref: null, PREF: { paso: 0.1, angulo: 15, reja: 1, iman: 1, bordes: 1, libre: 0, aire: 0, varios: 1, vincular: 1, local: 0, ocultar: 1, vel: 1, prot: 1, favs: [], rec: [], colFav: [], orden: null },
  guardarPref() { Casa.escribir('_pref', this.pref); },
  paso() { return this.pref.iman ? this.pref.paso : 0; },
  // Con una miniatura, la cuadrícula grande daría brincos más grandes que ella: se afina sola
  pasoFino(m) { const p = this.paso(), t = Math.max(m.h.x, m.h.y, m.h.z) * 2; return !p || t >= 0.5 ? p : [0.5, 0.1, 0.01, 0.001].find(q => q <= p && q <= t / 4) || 0.001; },

  /* --------------------------------------------------- entrar y salir */
  entrar() {
    if (Casa.editando || !Casa.listo || !Jardin.dentro) return; if (typeof Acc !== 'undefined') Acc.pausar();
    this.pref = Object.assign({}, this.PREF, Casa.leer('_pref', {})); ['favs', 'rec', 'colFav'].forEach(k => { if (!Array.isArray(this.pref[k])) this.pref[k] = []; });
    Casa.editando = true; G.busy = true; Input.reset(); G.cam.head = 1.5; document.body.classList.add('casa-edit'); Casa.separar(); Casa.asentar();
    G.player.group.visible = false; (Jardin.rotCasa || []).forEach(s => { s.visible = false; });
    const ap = typeof Apolo !== "undefined" && Apolo.f && Apolo.f.g; if (ap) ap.visible = false; (Jardin.cats || []).forEach(q => { if (q.carga) q.g.visible = false; });
    this.sel.clear(); this.modo = 'basico'; this.multi = false; this.abierto = null; this.fant = null; this.op = null; this.punteros.clear();
    Object.assign(this.cam, { yaw: 0, pitch: 0.4, dist: 7, tyaw: 0, tpitch: 0.52, tdist: innerWidth < innerHeight ? 17 : 13, dy: 0 }); this.cam.o.set(0, 1.4, 1); this.cam.to.set(0, 1.3, -0.6);
    if (Casa.id !== 'original') { const p = G.player.pos, n = Casas.nivelDe(p.y); this.cam.o.set(p.x - Jardin.X0, p.y + 1.4, p.z); this.cam.to.copy(this.cam.o); this.cam.to.z -= 1; this.piso = Casas.dentro(p.x - Jardin.X0, p.z, n) ? n : null; this.verPiso(); }
    this.pref.prot = Object.values(Casa.est.items).some(o => o.or && o.k) ? 1 : 0;
    this.montarAyudas(); G.cam.override = (c, dt) => this.camara(c, dt); CasaUI.abrir(); Casa.alCambiar = () => { this.sel.forEach(id => { if (!Casa.est.items[id]) this.sel.delete(id); }); this.marcar(); CasaUI.refrescar(); };
    if (!this._tecla) { this._tecla = e => this.tecla(e); this._suelta = e => { this.teclas[e.code] = false; }; }
    this.teclas = {}; addEventListener('keydown', this._tecla, true); addEventListener('keyup', this._suelta, true);
  },
  salir(rapido) {
    if (!Casa.editando) return; this.cancelarFant(); this.soltarOp(true); this.sel.clear(); this.marcar();
    removeEventListener('keydown', this._tecla, true); removeEventListener('keyup', this._suelta, true); this.teclas = {};
    Casa.editando = false; Casa.alCambiar = null; if (this.ayudas && this.ayudas.parent) this.ayudas.parent.remove(this.ayudas); this.ayudas = null; CasaUI.cerrar(); document.body.classList.remove('casa-edit');
    const c = G.camera; c.clearViewOffset(); c.near = 0.1; c.far = 500; G.resize(); G.cam.override = null; G.busy = false; Input.reset();
    if (Jardin.dentro) Jardin.arreglarCasa(); if (typeof Apolo !== "undefined" && Apolo.f) Apolo.f.g.visible = true; (Jardin.cats || []).forEach(q => { q.g.visible = true; });
    if (Casa._tg) Casa.guardar(); Casa.pintarSuperficies(); const us = new Set(); Casa.objs.forEach(g => g.traverse(m => m.material && us.add(m.material))); Object.values(Casa.sup).forEach(m => us.add(m.material)); CasaMat.limpiar(us);
    if (rapido) return; Casa.asentar();
    if (Casa.id !== 'original') Casa.LIM = Casas.limites(Casa.est); if (typeof Acc !== 'undefined') Acc.reanudar();
    const p = G.player; p.group.visible = true; if (G.hitH(p) || p.pos.y < -1) this.liberar(p);
  },
  // Piso que se está editando en las casas de varios niveles (null = la casa completa, con techo)
  piso: null, verPiso() { if (Casa.id === 'original') return; Casa.mostrar(this.piso, this.piso == null); this._tm = 0; }, baseY() { return Casa.id === 'original' || this.piso == null ? 0 : this.piso * Casa.H; },
  ponerPiso(n) { this.piso = n; this.verPiso(); if (n != null) { const t = this.cam.to; t.y = n * Casa.H + 1.2; if (!Casas.dentro(t.x, t.z, n)) { const c = Casas.cuartos().filter(q => q.f === n && !q.hueco).sort((a, b) => Casas.area(b) - Casas.area(a))[0]; if (c) { t.x = (c.r[0] + c.r[2]) / 2; t.z = (c.r[1] + c.r[3]) / 2; } } } CasaUI.refrescar(); },
  // Si dejó un mueble justo donde estaba parada, la pone en el lugar libre más cercano
  liberar(p) {
    const X = Jardin.X0, L = [], o = Casa.id === 'original', B = Casa.LIM, y0 = o ? 0 : Math.max(0, Casas.nivelDe(p.pos.y)) * Casa.H, cx = o ? 0 : clamp(p.pos.x - X, B.x0, B.x1), cz = o ? 3.2 : clamp(p.pos.z, B.z0, B.z1); for (let x = B.x0 + 1; x <= B.x1 - 1; x += 0.75) for (let z = B.z0 + 1; z <= B.z1 - 0.7; z += 0.75) L.push([Math.hypot(x - cx, z - cz), x, z]); L.sort((a, b) => a[0] - b[0]);
    for (const q of L) { p.pos.set(X + q[1], y0 + 0.05, q[2]); if (!G.hitH(p) && G.sueloEn(p.pos.x, p.pos.z, y0) > y0 - 0.2) { G.teleport(p.pos.x, y0 + 0.2, p.pos.z); return; } } if (o) G.teleport(X, 0.3, 3.2); else Casas.aparecer();
  },

  /* ---------------------------------------------------------- cámara */
  camara(c, dt) {
    const m = this.cam, k = 1 - Math.exp(-dt * 13), v = this._v || (this._v = new V3());
    this.moverTeclas(dt);
    m.o.lerp(m.to, k); m.yaw = lerp(m.yaw, m.tyaw, k); m.pitch = lerp(m.pitch, m.tpitch, k); m.dist = Math.exp(lerp(Math.log(m.dist), Math.log(m.tdist), k));
    const cp = Math.cos(m.pitch), d = v.set(Math.sin(m.yaw) * cp, Math.sin(m.pitch), Math.cos(m.yaw) * cp);
    c.position.set(Jardin.X0 + m.o.x + d.x * m.dist, m.o.y + d.y * m.dist, m.o.z + d.z * m.dist);
    c.up.set(0, 1, 0); if (Math.abs(m.pitch) > 1.55) c.up.set(-Math.sin(m.yaw), 0, -Math.cos(m.yaw)); c.lookAt(Jardin.X0 + m.o.x, m.o.y, m.o.z); c.up.set(0, 1, 0);
    c.near = clamp(m.dist * 0.02, 0.0004, 0.1); m.dy = lerp(m.dy, CasaUI.alto() / 2, k); c.setViewOffset(innerWidth, innerHeight, 0, m.dy, innerWidth, innerHeight); c.updateMatrixWorld(true);
    this.taparMuros(dt); this.cadaCuadro();
  },
  vista(n) {
    const m = this.cam, V = { libre: [0, 0.52, 13, 0, 1.3, -0.6], arriba: [0, 1.5707, 14, 0, 0, 0], frente: [0, 0.03, 12, 0, 2.2, -1], lado: [Math.PI / 2, 0.03, 13, 0, 2.2, 0], iso: [Math.PI / 4, 0.6155, 16, 0, 0.8, 0] }[n], s = this.caja(this.conj());
    if (!V) return; if (Casa.id !== 'original') { const B = Casa.LIM, g = Math.max((B.x1 - B.x0) / 14, (B.z1 - B.z0) / 11, 1); V[2] *= g; V[3] = (B.x0 + B.x1) / 2; V[4] = this.baseY() + V[4]; V[5] = (B.z0 + B.z1) / 2; } let y = V[0]; const giro = Math.PI * 2; y += Math.round((m.yaw - y) / giro) * giro; m.tyaw = y; m.tpitch = V[1]; const vertical = innerWidth < innerHeight ? 1.45 : 1;
    if (s && n !== 'libre') { s.getCenter(m.to); m.tdist = Math.max(0.03, s.getSize(new V3()).length() * 2.2 * vertical); } else { m.to.set(V[3], V[4], V[5]); m.tdist = V[2] * vertical; }
  },
  enfocar() { const s = this.caja(this.conj()); if (!s) return this.vista('libre'); s.getCenter(this.cam.to); this.cam.tdist = Math.max(0.02, s.getSize(new V3()).length() * (innerWidth < innerHeight ? 2.6 : 1.9)); if (Math.abs(this.cam.tpitch) < 0.2) this.cam.tpitch = 0.45; },
  acercar(f, x, y) {
    const m = this.cam, a = m.tdist, b = clamp(a * f, 0.012, 45); if (x != null) { const P = this.puntoVista(x, y); if (P) m.to.sub(P).multiplyScalar(b / a).add(P); } m.tdist = b; this.limites();
  },
  puntoVista(x, y) { const h = this.golpe(x, y); if (h && h.d < this.cam.dist * 3) return h.p; const r = this.rayo(x, y), n = new V3(); G.camera.getWorldDirection(n); const t = this.cam.o.clone().sub(r.o).dot(n) / r.d.dot(n); return r.o.clone().addScaledVector(r.d, t); },
  limites() { const t = this.cam.to; t.set(clamp(t.x, -45, 45), clamp(t.y, -6, 25), clamp(t.z, -45, 45)); },
  desplazar(dx, dy) { const m = this.cam, k = m.dist * 1.15 / innerHeight * this.pref.vel, r = new V3().setFromMatrixColumn(G.camera.matrixWorld, 0), u = new V3().setFromMatrixColumn(G.camera.matrixWorld, 1); m.to.addScaledVector(r, -dx * k).addScaledVector(u, dy * k); m.o.addScaledVector(r, -dx * k).addScaledVector(u, dy * k); this.limites(); },
  orbitar(dx, dy) { const m = this.cam; m.tyaw -= dx * 0.0065 * this.pref.vel; m.tpitch = clamp(m.tpitch + dy * 0.0055 * this.pref.vel, -1.4, 1.5707); m.yaw = lerp(m.yaw, m.tyaw, 0.6); m.pitch = lerp(m.pitch, m.tpitch, 0.6); },
  // Paredes y techos que quedan entre la cámara y lo que se mira: se esconden mientras estorben
  taparMuros(dt) {
    this._tm = (this._tm || 0) - dt; if (this._tm > 0) return; this._tm = 0.1; const S = Casa.sup, m = this.cam, on = this.pref.ocultar, P = G.camera.position.clone(); P.x -= Jardin.X0;
    const S0 = S.piso; const ve = { fondo: P.z > -5.45, zocalo: P.z > -5.45, izq: P.x > -6.95, der: P.x < 6.95, piso: P.y > -0.02 }; Object.keys(S).forEach(k => { S[k].visible = !S[k].userData.no && (!on || ve[k]); }); Casa.juntas.visible = !!S0 && S.piso.visible && !(Casa.est.sup.piso && Object.keys(Casa.est.sup.piso).length);
    const d = m.o.clone().sub(P), L = d.length(), r = new THREE.Ray(P, d.normalize()), q = new V3(), cj = new Set(this.conj());
    Casa.objs.forEach((g, id) => { const it = Casa.est.items[id]; if (!it) return; const T = CasaCat.T[it.t]; g.userData.tapa = 0; if (!Casa.seVe(g, T)) { g.visible = false; return; } if (on && !cj.has(id) && !T.suelo) { const b = T._bb.clone().applyMatrix4(g.matrix), s = b.getSize(new V3()); if (T.muro || T.tapa || Math.max(s.x, s.z) > 1.6 && s.y > 1.6 && !T.recorta) { const h = r.intersectBox(b, q); if (b.containsPoint(P) || h && h.distanceTo(P) < L * 0.8 && !b.containsPoint(m.o)) g.userData.tapa = 1; } } g.visible = !g.userData.tapa; });
  },

  /* ----------------------------------------------------- rayos y toques */
  rayo(x, y) { const R = this._rc || (this._rc = new THREE.Raycaster()); R.setFromCamera({ x: x / innerWidth * 2 - 1, y: 1 - y / innerHeight * 2 }, G.camera); R.near = 0; R.far = 200; const o = R.ray.origin.clone(); o.x -= Jardin.X0; return { R, o, d: R.ray.direction.clone() }; },
  // Primer objeto o pared bajo el dedo, sin contar los de «fuera»
  golpe(x, y, fuera, soloItems) { return this.tirar(this.rayo(x, y).R, fuera, soloItems); },
  tirar(R, fuera, soloItems) {
    const L = []; Casa.objs.forEach((g, id) => { if (!g.visible || (fuera && fuera.has(id)) || Casa.fantasmas.has(id)) return; g.traverse(m => { if (m.isMesh && m.userData.parte) L.push(m); }); }); if (!soloItems) Object.values(Casa.sup).forEach(m => { if (m.visible) L.push(m); });
    const h = R.intersectObjects(L, false)[0]; if (!h) return null; let o = h.object; const parte = o.userData.parte, sup = o.userData.sup; const n = h.face.normal.clone().applyMatrix3(new THREE.Matrix3().getNormalMatrix(o.matrixWorld)).normalize(); while (o && !o.userData.casa) o = o.parent;
    const p = h.point.clone(); p.x -= Jardin.X0; return { p, n, id: sup ? null : o && o.userData.casa, parte, sup, d: h.distance };
  },
  hacia(o, d, fuera) { const R = this._rb || (this._rb = new THREE.Raycaster()); R.near = 0; R.far = 60; R.set(new V3(o.x + Jardin.X0, o.y, o.z), d); return this.tirar(R, fuera); },
  proyectar(v) { const q = v.clone(); q.x += Jardin.X0; q.project(G.camera); return { x: (q.x + 1) / 2 * innerWidth, y: (1 - q.y) / 2 * innerHeight, z: q.z }; },
  // Lo que se toca. Las miniaturas tienen una zona de toque más generosa para que nunca sean imposibles de elegir
  elegir(x, y, dedo) {
    const h = this.golpe(x, y), T = dedo ? 24 : 13; let mejor = null, md = 1e9;
    if (!h || !h.id || this.pantalla([h.id]).tam > T * 2.5) Casa.objs.forEach((g, id) => { if (!g.visible || Casa.fantasmas.has(id)) return; const s = this.pantalla([id]); if (!s || s.tam > T * 1.6) return; const d = Math.hypot(s.cx - x, s.cy - y); if (d > T || d > md) return; if (h && this.dCam(g.position) > h.d + 0.25) return; md = d; mejor = id; });
    if (mejor) return { id: mejor, parte: CasaCat.T[Casa.est.items[mejor].t]._sl[0], p: Casa.objs.get(mejor).position.clone() }; return h;
  },
  dCam(p) { const c = G.camera.position; return Math.hypot(c.x - Jardin.X0 - p.x, c.y - p.y, c.z - p.z); },
  pantalla(ids) {
    const b = this.caja(ids); if (!b) return null; let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9, det = 0; const v = new V3();
    for (let i = 0; i < 8; i++) { const q = this.proyectar(v.set(i & 1 ? b.max.x : b.min.x, i & 2 ? b.max.y : b.min.y, i & 4 ? b.max.z : b.min.z)); if (q.z > 1) { det++; continue; } x0 = Math.min(x0, q.x); x1 = Math.max(x1, q.x); y0 = Math.min(y0, q.y); y1 = Math.max(y1, q.y); }
    if (det === 8) return null; return { x0, x1, y0, y1, cx: (x0 + x1) / 2, cy: (y0 + y1) / 2, tam: Math.max(x1 - x0, y1 - y0) };
  },

  /* ---------------------------------------------------------- selección */
  it(id) { return Casa.est.items[id]; },
  familia(id) { const g = this.it(id).g; if (!g || !g.length) return [id]; let k = g[g.length - 1]; if (this.abierto) { const i = g.indexOf(this.abierto); if (i === 0) return [id]; if (i > 0) k = g[i - 1]; } return Object.values(Casa.est.items).filter(o => o.g && o.g.includes(k) && !Casa.fantasmas.has(o.id)).map(o => o.id); },
  // Lo seleccionado más lo que va pegado encima (la taza de la mesa)
  conj() { const S = new Set(this.fant ? this.fant.ids : this.sel); let n; do { n = S.size; Object.values(Casa.est.items).forEach(o => { if (o.v && S.has(o.v) && !S.has(o.id)) S.add(o.id); }); } while (S.size > n); return Array.from(S).filter(id => this.it(id)); },
  uno() { const L = Array.from(this.fant ? this.fant.ids : this.sel); return L.length === 1 ? L[0] : null; },
  seleccionar(ids, suma) {
    if (this.fant) this.cancelarFant();
    if (!suma) this.sel.clear(); const L = ids || []; if (suma && L.length && L.every(i => this.sel.has(i))) L.forEach(i => this.sel.delete(i)); else L.forEach(i => this.sel.add(i));
    if (!this.sel.size) { if (!L.length) this.abierto = null; if (this.modo !== 'basico') this.modo = 'basico'; } this.marcar(); CasaUI.refrescar();
  },
  todo() { this.seleccionar(Object.values(Casa.est.items).filter(i => !i.k).map(i => i.id)); },
  bloqueado() { return Array.from(this.sel).some(id => this.it(id).k); },
  libreDeCandado() { if (!this.bloqueado()) return true; Sfx.error(); UI.toast('🔒 Está bloqueado. Toca el candado para desbloquearlo.', 2200); return false; },
  abrirGrupo(id) { const g = this.it(id).g; if (!g || !g.length) return false; let k = g.length - 1; if (this.abierto && g.includes(this.abierto)) k = g.indexOf(this.abierto) - 1; if (k < 0) return false; this.abierto = g[k]; this.seleccionar(this.familia(id)); UI.toast('Estás editando por dentro: «' + (Casa.est.nom[this.abierto] || 'Grupo') + '»', 1800); return true; },
  cerrarGrupo() { const g = this.abierto; this.abierto = null; this.seleccionar(Object.values(Casa.est.items).filter(o => o.g && o.g.includes(g)).map(o => o.id)); },
  ponerModo(m) { if (this.sel.size && m !== 'basico' && !this.libreDeCandado()) return; this.modo = this.modo === m ? 'basico' : m; this.armarGizmo(); CasaUI.refrescar(); },

  /* ------------------------------------------------- cajas y transformaciones */
  caja(ids) { let b = null; ids.forEach(id => { const g = Casa.objs.get(id), o = this.it(id); if (!g || !o) return; const c = CasaCat.T[o.t]._bb.clone().applyMatrix4(g.matrix); b = b ? b.union(c) : c; }); return b; },
  // Marco del objeto (o del conjunto): centro, medio tamaño y giro
  marco() {
    const u = this.uno(); if (u) { const o = this.it(u), b = CasaCat.T[o.t]._bb, s = new V3(...o.s), q = new THREE.Quaternion(...o.q); return { c: b.getCenter(new V3()).multiply(s).applyQuaternion(q).add(new V3(...o.p)), h: b.getSize(new V3()).multiply(s).multiplyScalar(0.5), q, uno: true }; }
    const b = this.caja(Array.from(this.fant ? this.fant.ids : this.sel)); return b && { c: b.getCenter(new V3()), h: b.getSize(new V3()).multiplyScalar(0.5), q: new THREE.Quaternion(), uno: false };
  },
  medidas() { const m = this.marco(); return m && m.h.clone().multiplyScalar(2); },
  tomar() { return this.conj().map(id => { const o = this.it(id); return { id, o, p: new V3(...o.p), q: new THREE.Quaternion(...o.q), s: new V3(...o.s) }; }); },
  fijar(e, p, q, s) { const r = v => +v.toPrecision(9); if (p) e.o.p = [r(p.x), r(p.y), r(p.z)]; if (q) e.o.q = [r(q.x), r(q.y), r(q.z), r(q.w)]; if (s) e.o.s = [r(s.x), r(s.y), r(s.z)]; const g = Casa.objs.get(e.id); if (g) Casa.colocar(g, e.o); },
  regresar(L) { L.forEach(e => this.fijar(e, e.p, e.q, e.s)); },
  trasladar(L, d) { L.forEach(e => this.fijar(e, e.p.clone().add(d), e.q, e.s)); },
  girar(L, c, q) { L.forEach(e => this.fijar(e, e.p.clone().sub(c).applyQuaternion(q).add(c), q.clone().multiply(e.q), e.s)); },
  // f: cuánto crece en cada eje del marco F, dejando quieto el punto «ancla»
  escalar(L, ancla, F, f) {
    const I = F.clone().invert(); L.forEach(e => {
      const p = e.p.clone().sub(ancla).applyQuaternion(I).multiply(f).applyQuaternion(F).add(ancla), s = e.s.clone();
      ['x', 'y', 'z'].forEach((a, i) => { const v = new V3().setComponent(i, 1).applyQuaternion(e.q).applyQuaternion(I).multiply(f); s[a] = Math.max(1e-5, s[a] * v.length()); }); this.fijar(e, p, e.q, s);
    });
  },
  redondear(v, p) { return p ? Math.round(v / p) * p : v; },
  hecho(n) { Casa.recortar(); if (this.fant) { this.marcar(); return; } if (Casa.confirmar(n)) Sfx.click(); this.marcar(); CasaUI.refrescar(); },

  // Con números exactos (panel de herramientas avanzadas)
  ponerPos(eje, v) { if (!isFinite(v) || !this.libreDeCandado()) return; const L = this.tomar(), r = this.referencia(), d = new V3(); d[eje] = clamp(v, -200, 200) - r[eje]; this.trasladar(L, d); this.hecho('Mover'); },
  ponerMedida(eje, v, junto) { if (!isFinite(v) || v <= 0 || !this.libreDeCandado()) return; v = clamp(v, 0.0005, 100); const L = this.tomar(), m = this.marco(), f = new V3(1, 1, 1), k = v / Math.max(1e-7, m.h[eje] * 2); if (junto) f.setScalar(k); else f[eje] = k; this.escalar(L, this.pie(m), m.q, f); this.hecho('Cambiar tamaño'); },
  ponerGiro(eje, g) { if (!isFinite(g) || !this.libreDeCandado()) return; const u = this.uno(), L = this.tomar(), m = this.marco(); if (u) { const e = new THREE.Euler().setFromQuaternion(m.q, 'YXZ'); e[eje] = g * Math.PI / 180; const q = new THREE.Quaternion().setFromEuler(e); this.girar(L, m.c, q.multiply(m.q.clone().invert())); } else { const a = new V3(); a[eje] = 1; this.girar(L, m.c, new THREE.Quaternion().setFromAxisAngle(a, g * Math.PI / 180)); } this.hecho('Girar'); },
  giroRapido(g, eje) { if (!this.fant && !this.libreDeCandado()) return; const a = new V3(); a[eje || 'y'] = 1; this.girar(this.tomar(), this.marco().c, new THREE.Quaternion().setFromAxisAngle(a, g * Math.PI / 180)); if (this.fant) this.revisarFant(); this.hecho('Girar'); },
  crecer(f) { if (!this.fant && !this.libreDeCandado()) return; const m = this.marco(); if (Math.max(m.h.x, m.h.y, m.h.z) * 2 * f < 0.0005 || Math.max(m.h.x, m.h.y, m.h.z) * f > 50) return; this.escalar(this.tomar(), this.pie(m), m.q, new V3(f, f, f)); if (this.fant) this.revisarFant(); this.hecho('Cambiar tamaño'); },
  empujar(eje, n) { if (!this.libreDeCandado()) return; const d = new V3(); d[eje] = n * (this.pref.paso ? this.pasoFino(this.marco()) || this.pref.paso : 0.01); this.trasladar(this.tomar(), d); this.hecho('Mover'); },
  original() { if (!this.libreDeCandado()) return; const L = this.tomar(); L.forEach(e => { const k = e.o.e || 1; this.fijar(e, e.p, e.q, new V3(k, k, k)); }); this.hecho('Tamaño original'); },
  enderezar() { if (!this.libreDeCandado()) return; const m = this.marco(); if (m.uno) this.girar(this.tomar(), m.c, m.q.clone().invert()); this.hecho('Enderezar'); },
  apoyar() { if (!this.libreDeCandado()) return; const L = this.tomar(), b = this.caja(this.conj()), c = b.getCenter(new V3()); const f = new Set(this.conj()), h = this.hacia(new V3(c.x, b.min.y + 0.02 * Math.min(1, b.max.y - b.min.y), c.z), new V3(0, -1, 0), f); this.trasladar(L, new V3(0, (h ? h.p.y : 0) - b.min.y, 0)); this.hecho('Apoyar abajo'); },
  centrar() { if (!this.libreDeCandado()) return; const b = this.caja(this.conj()), c = b.getCenter(new V3()); this.trasladar(this.tomar(), new V3(-c.x, 0, -c.z)); this.hecho('Centrar'); },
  // Punto que se muestra como «posición»: la base del objeto o del conjunto
  referencia() { const u = this.uno(); if (u) return new V3(...this.it(u).p); const b = this.caja(Array.from(this.sel)); const c = b.getCenter(new V3()); c.y = b.min.y; return c; },
  pie(m) { const b = this.caja(Array.from(this.fant ? this.fant.ids : this.sel)); return new V3(m.c.x, b.min.y, m.c.z); },

  /* ------------------------------------------------- colocación inteligente */
  // Pone el conjunto L sobre lo que se tocó: piso, mesa, pared o techo
  posar(L, h, sinIman) {
    const ids = L.map(e => e.id), f = new Set(ids), u = L.length === 1 || this.uno() ? L.find(e => e.id === this.uno()) || L[0] : null, T = u && CasaCat.T[u.o.t], donde = T && T.donde, n = h.n; let q = null, D = new V3(), paso = sinIman ? 0 : this.paso();
    this.regresar(L); if (donde === 'pared' && Math.abs(n.y) < 0.5) { const z = new V3(0, 0, 1).applyQuaternion(u.q); if (z.dot(n) < 0.98) { q = new THREE.Quaternion().setFromAxisAngle(new V3(0, 1, 0), Math.atan2(n.x, n.z)); const rel = q.clone().multiply(u.q.clone().invert()); this.girar(L, u.p, rel); } }
    const b = this.caja(ids), s = b.getSize(new V3()), c = b.getCenter(new V3()), ref = u ? u.p.clone() : new V3(c.x, b.min.y, c.z), t = h.p.clone(); let apoyo = h.id || null, libreY = false;
    if (h.id && paso) { const lim = Math.max(s.x, s.y, s.z) / 4; paso = [1, 0.5, 0.1, 0.01, 0.001].find(p => p <= paso && p <= lim) || 0.001; }
    if (Math.abs(n.y) < 0.5) {
      if (T && T.vano && this.enMuro(L, u, T, h, paso)) return { apoyo: null, libreY: true };
      if (donde === 'pared') { D.copy(t).sub(ref); D.y = this.redondear(t.y - s.y / 2, paso) - b.min.y; if (Math.abs(n.x) > 0.7) D.z = this.redondear(t.z, paso) - ref.z; else if (Math.abs(n.z) > 0.7) D.x = this.redondear(t.x, paso) - ref.x; libreY = true; }
      else { const e = Math.abs(n.x) * s.x / 2 + Math.abs(n.z) * s.z / 2; t.addScaledVector(n, e + 0.0005); const a = this.hacia(new V3(t.x, h.p.y, t.z), new V3(0, -1, 0), f); D.set(t.x - c.x, (a ? a.p.y : 0) - b.min.y, t.z - c.z); apoyo = a && a.id; if (Math.abs(n.x) > 0.7) D.z = this.redondear(t.z, paso) - c.z; else if (Math.abs(n.z) > 0.7) D.x = this.redondear(t.x, paso) - c.x; }
    } else {
      D.set(this.redondear(t.x, paso) - ref.x, 0, this.redondear(t.z, paso) - ref.z);
      if (n.y < 0) D.y = t.y - b.max.y; else if (donde === 'techo') { const a = this.hacia(new V3(t.x, t.y + 0.05, t.z), new V3(0, 1, 0), f); D.y = (a && a.n.y < -0.5 ? a.p.y : Casa.id === 'original' ? Casa.LIM.y : this.baseY() + Casa.H - 0.2) - b.max.y; apoyo = a && a.n.y < -0.5 ? a.id : null; } else D.y = t.y - b.min.y;
    }
    if (this.pref.bordes && !sinIman) this.imanBordes(b, D, f, Math.abs(n.y) < 0.5 ? (Math.abs(n.x) > 0.7 ? 'z' : 'x') : 'xz'); else this.guias([]);
    L.forEach(e => { const p = new V3(...e.o.p).add(D); this.fijar(e, p, null, null); }); return { apoyo, libreY };
  },
  // Puertas y ventanas: se meten dentro de la pared (que abre su hueco sola). Las puertas llegan al piso; las ventanas siguen al dedo.
  enMuro(L, u, T, h, paso) {
    const w = h.id && this.it(h.id); if (!w || CasaCat.T[w.t].recorta !== 'muro') return false; const q = new THREE.Quaternion(...w.q), z = new V3(0, 0, 1).applyQuaternion(q), x = new V3(1, 0, 0).applyQuaternion(q), P = new V3(...w.p); if (z.dot(new V3(0, 0, 1).applyQuaternion(u.q)) < 0) q.multiply(new THREE.Quaternion(0, 1, 0, 0));
    const m = w.s[0] / 2 - T.vano.w * u.s.x / 2 - 0.12; if (m < 0) return false; const a = clamp(this.redondear(h.p.clone().sub(P).dot(x), paso), -m, m), alto = T.vano.h * u.s.y, y = T.vano.y > 0.05 || T.vano.sube ? clamp(this.redondear(h.p.y - w.p[1] - alto / 2, paso), 0.1, Math.max(0.1, w.s[1] - alto - 0.1)) - T.vano.y * u.s.y : 0, d = P.clone().addScaledVector(x, a); d.y = w.p[1] + y;
    this.girar(L, u.p, q.clone().multiply(u.q.clone().invert())); const D = d.sub(u.p); L.forEach(e => this.fijar(e, new V3(...e.o.p).add(D), null, null)); this.guias([]); return true;
  },
  // Se pega a los bordes y centros de otros objetos cuando pasa cerquita
  imanBordes(b, D, f, ejes) {
    const c0 = b.getCenter(new V3()).add(D), px = this.dCam(c0) * 2 * Math.tan(G.camera.fov * Math.PI / 360) / innerHeight, T = px * 9, G0 = []; const cerca = [];
    Casa.objs.forEach((g, id) => { if (f.has(id) || !g.visible) return; const q = CasaCat.T[this.it(id).t]._bb.clone().applyMatrix4(g.matrix); if (q.max.y < b.min.y + D.y - 0.6 || q.min.y > b.max.y + D.y + 0.6) return; cerca.push(q); });
    if (Casa.id === 'original') cerca.push(new THREE.Box3(new V3(-7, 0, -5.5), new V3(7, 0.01, 5.5)));
    ejes.split('').forEach(a => { let m = T, d = 0, en = null; const o = a === 'x' ? 'z' : 'x'; cerca.forEach(q => { if (q.max[o] < b.min[o] + D[o] - 1.6 || q.min[o] > b.max[o] + D[o] + 1.6) return; const A = [b.min[a] + D[a], b.max[a] + D[a], c0[a]], B = [q.min[a], q.max[a], (q.min[a] + q.max[a]) / 2]; A.forEach((v, i) => B.forEach((w, j) => { if ((i === 2) !== (j === 2)) return; const e = Math.abs(w - v); if (e < m) { m = e; d = w - v; en = [w, q]; } })); }); if (en) { D[a] += d; const y = b.min.y + D.y + 0.004, z0 = Math.min(en[1].min[o], b.min[o] + D[o]), z1 = Math.max(en[1].max[o], b.max[o] + D[o]); G0.push(a === 'x' ? [en[0], y, z0, en[0], y, z1] : [z0, y, en[0], z1, y, en[0]]); } }); this.guias(G0);
  },
  // Cajas giradas para saber si dos objetos se encajan
  obbs(id) { const g = Casa.objs.get(id), T = CasaCat.T[this.it(id).t], s = g.scale; return T._partes.map(p => { const c = p.b.getCenter(new V3()).applyMatrix4(g.matrix), h = p.b.getSize(new V3()).multiply(s).multiplyScalar(0.5); return { c, h: [h.x, h.y, h.z], e: [0, 1, 2].map(i => new V3().setComponent(i, 1).applyQuaternion(g.quaternion)) }; }); },
  encajan(A, B) {
    const d = B.c.clone().sub(A.c), ejes = A.e.concat(B.e); A.e.forEach(a => B.e.forEach(b => { const c = a.clone().cross(b); if (c.lengthSq() > 1e-6) ejes.push(c.normalize()); }));
    for (const x of ejes) { let r = 0; for (let i = 0; i < 3; i++) { r += Math.max(0, A.h[i] - Math.min(0.05, A.h[i] * 0.35)) * Math.abs(A.e[i].dot(x)) + Math.max(0, B.h[i] - Math.min(0.02, B.h[i] * 0.2)) * Math.abs(B.e[i].dot(x)); } if (Math.abs(d.dot(x)) >= r) return false; } return true;
  },
  estorbo(ids) {
    const f = new Set(ids), b = this.caja(ids); if (!b) return null; let A = null;
    for (const [id, g] of Casa.objs) { if (f.has(id) || Casa.fantasmas.has(id) || !this.it(id)) continue; const Q = CasaCat.T[this.it(id).t]; if (Q.suelo || Q.zona || !Casa.seVe(g, Q)) continue; if (ids.length === 1) { const P = CasaCat.T[this.it(ids[0]).t]; if (P.vano && Q.recorta === 'muro' || Q.vano && P.recorta === 'muro' || P.hoyo && Q.recorta || Q.hoyo && P.recorta) continue; } const q = CasaCat.T[this.it(id).t]._bb.clone().applyMatrix4(g.matrix); if (!q.intersectsBox(b)) continue; if (!A) A = [].concat(...ids.map(i => this.obbs(i))); const B = this.obbs(id); if (A.some(x => B.some(y => this.encajan(x, y)))) return id; } return null;
  },
  pegarA(ids, apoyo) { const f = new Set(ids); ids.forEach(id => { const o = this.it(id); if (o.v && f.has(o.v)) return; if (!apoyo || !this.pref.vincular) { delete o.v; return; } let a = apoyo, n = 0; while (a && n++ < 60) { if (a === id) return; a = this.it(a) && this.it(a).v; } o.v = apoyo; }); },

  /* --------------------------------------------- colocar (vista previa) */
  copiaDe(items, ref) {
    const m = {}, g = {}, L = JSON.parse(JSON.stringify(items)); L.forEach(o => { m[o.id] = Casa.nid(); }); L.forEach(o => { o.id = m[o.id]; if (o.v) { if (m[o.v]) o.v = m[o.v]; else if (!this.it(o.v) || !ref) delete o.v; } if (o.g) o.g = o.g.map(k => g[k] || (g[k] = Casa.nid('g'))); delete o.or; delete o.k; if (o.es) delete o.es; delete o.am; }); return { L, g };
  },
  // de: { n, items, nom?, inv?, cat? }
  empezar(de, x, y) {
    this.cancelarFant(); if (Object.keys(Casa.est.items).length + de.items.length > Casa.MAX) { UI.toast('La casa ya tiene ' + Casa.MAX + ' piezas, que es el máximo.', 2600); return; }
    this.sel.clear(); this.modo = 'basico'; this.abierto = null; const { L, g } = this.copiaDe(de.items);
    if (L.length > 1) { const c = L[0].g && L[0].g[L[0].g.length - 1]; if (!c || !L.every(o => o.g && o.g[o.g.length - 1] === c)) { const k = Casa.nid('g'); L.forEach(o => { (o.g || (o.g = [])).push(k); }); g._ = k; } }
    const fin = L[0].g && L[0].g[L[0].g.length - 1]; if (fin && L.length > 1) this._nomF = [fin, de.n]; else this._nomF = null;
    this.fant = { ids: L.map(o => o.id), de, apoyo: null, malo: null }; L.forEach(o => { Casa.est.items[o.id] = o; Casa.fantasmas.add(o.id); Casa.poner(o.id); });
    const c = CasaUI.centro(); let h = this.golpe(x == null ? c.x : x, y == null ? c.y : y); const ori = Casa.id === 'original'; if (ori && (!h || Math.abs(h.p.x) > 7.3 || h.p.z > 6)) h = { p: new V3(clamp(this.cam.to.x, -6, 6), 0, clamp(this.cam.to.z, -4, 4)), n: new V3(0, 1, 0) }; if (!h) h = { p: new V3(this.cam.to.x, this.baseY(), this.cam.to.z), n: new V3(0, 1, 0) };
    if (ori && this.fant.ids.length === 1 && CasaCat.T[L[0].t].donde === 'pared' && Math.abs(h.n.y) > 0.5 && !h.id) h = { p: new V3(clamp(h.p.x, -6, 6), 2.6, -5.5), n: new V3(0, 0, 1) };
    this.fant.apoyo = this.posar(this.tomar(), h).apoyo; this.revisarFant(); this.marcar(); CasaUI.refrescar();
  },
  empezarTipo(e, x, y) { const s = Array.isArray(e.s) ? 1 : e.s || 1; this.empezar({ n: e.n || CasaCat.T[e.t].n, cat: e, items: [Object.assign({ id: 'x', t: e.t, p: [0, 0, 0], q: [0, 0, 0, 1], s: Array.isArray(e.s) ? e.s.slice() : [s, s, s], e: s }, e.n ? { n: e.n } : {})] }, x, y); },
  moverFant(x, y) { const h = this.golpe(x, y) || this.planoPiso(x, y); if (!h) return; const L = this.tomar(); this.fant.apoyo = this.posar(L, h).apoyo; this.revisarFant(); },
  revisarFant() { const F = this.fant; if (!F) return; F.malo = this.pref.libre ? null : this.estorbo(this.conj()); F.ids.forEach(id => this.pintarFant(Casa.objs.get(id), !!F.malo)); },
  pintarFant(g, malo) { g.traverse(m => { if (!m.userData.parte) return; if (!m.userData.fm) { m.userData.fm = [m.material.clone(), m.material.color.clone()]; m.material = m.userData.fm[0]; m.material.transparent = true; m.material.opacity = Math.min(0.62, m.material.opacity); m.material.depthWrite = false; m.castShadow = false; m.renderOrder = 2; } m.material.color.copy(m.userData.fm[1]); if (malo) m.material.color.lerp(this._rojo || (this._rojo = new THREE.Color(0xff2040)), 0.65); }); },
  confirmarFant() {
    const F = this.fant; if (!F) return; if (F.malo && !this.pref.libre) { Sfx.error(); UI.toast('Ahí choca con «' + this.nombre(F.malo) + '». Muévelo o prende Construcción libre.', 2600); return; }
    F.ids.forEach(id => { Casa.fantasmas.delete(id); const g = Casa.objs.get(id); g.traverse(m => { if (m.userData.fm) { m.userData.fm[0].dispose(); delete m.userData.fm; } }); Casa.poner(id); });
    this.pegarA(F.ids, F.apoyo); if (this._nomF) Casa.est.nom[this._nomF[0]] = this._nomF[1]; if (F.de.inv) { Casa.est.inv = Casa.est.inv.filter(v => v.id !== F.de.inv); if (typeof Comida !== 'undefined') F.de.items.forEach((o, i) => Comida.mudar(o.id, F.ids[i])); }
    this.fant = null; this.guias([]); Casa.confirmar('Colocar ' + F.de.n); if (typeof Sonido === 'undefined' || !Sonido.fx('tabla-0', { vol: 0.35, rate: 1.4 })) Sfx.pop();
    if (this.pref.varios && F.de.cat) { const o = this.it(F.ids[0]), b = this.caja(F.ids), w = b.max.x - b.min.x, de = Object.assign({}, F.de, { items: [Object.assign(JSON.parse(JSON.stringify(o)), { v: undefined })] }); this.empezar(de); if (!CasaUI.raton) { const L = this.tomar(), r = b.max.x + w * 1.6 < Casa.LIM.x1 ? 1 : -1; this.regresar(L); const q = this.caja(this.fant.ids); this.trasladar(L, new V3(b.min.x - q.min.x + r * (w + 0.02), b.min.y - q.min.y, b.min.z - q.min.z)); this.fant.apoyo = F.apoyo; this.revisarFant(); } }
    else this.seleccionar(F.ids); this.marcar(); CasaUI.refrescar();
  },
  cancelarFant() { const F = this.fant; if (!F) return; F.ids.forEach(id => { const g = Casa.objs.get(id); if (g) g.traverse(m => { if (m.userData.fm) m.userData.fm[0].dispose(); }); Casa.quitarObj(id); delete Casa.est.items[id]; Casa.fantasmas.delete(id); }); this.fant = null; Casa.recortar(); this.guias([]); this.marcar(); CasaUI.refrescar(); },
  planoPiso(x, y, alt) { const r = this.rayo(x, y), a = alt == null ? this.baseY() : alt; if (Math.abs(r.d.y) < 1e-4) return null; const t = (a - r.o.y) / r.d.y; if (t < 0 || t > 60) return null; const p = r.o.clone().addScaledVector(r.d, t); p.x = clamp(p.x, -45, 45); p.z = clamp(p.z, -45, 45); return { p, n: new V3(0, 1, 0) }; },

  /* --------------------------------------------------- copiar, agrupar… */
  nombre(id) { const o = this.it(id); return o ? o.n || CasaCat.T[o.t].n : ''; },
  nombreSel() { const L = Array.from(this.sel); if (!L.length) return ''; if (L.length === 1) return this.nombre(L[0]); const g = this.it(L[0]).g, c = g && g.slice().reverse().find(k => L.every(i => (this.it(i).g || []).includes(k))); return c ? (Casa.est.nom[c] || 'Grupo') + ' · ' + L.length + ' piezas' : L.length + ' objetos'; },
  esGrupo() { const L = Array.from(this.sel); if (L.length < 2) return null; const g = this.it(L[0]).g; return g && g.slice().reverse().find(k => L.every(i => (this.it(i).g || []).includes(k)) && Object.values(Casa.est.items).filter(o => o.g && o.g.includes(k)).length === L.length) || null; },
  datos() { return this.conj().map(id => JSON.parse(JSON.stringify(this.it(id)))); },
  duplicar() {
    if (!this.sel.size) return; const b = this.caja(this.conj()), w = b.max.x - b.min.x, { L, g } = this.copiaDe(this.datos(), true), r = b.max.x + w + 0.02 < Casa.LIM.x1 + 0.05 || b.min.x - w < Casa.LIM.x0 ? 1 : -1; if (Object.keys(Casa.est.items).length + L.length > Casa.MAX) return UI.toast('Ya no caben más piezas.', 2000);
    L.forEach(o => { o.p[0] += r * (w + 0.02); Casa.est.items[o.id] = o; Casa.poner(o.id); }); Object.keys(g).forEach(k => { if (Casa.est.nom[k]) Casa.est.nom[g[k]] = Casa.est.nom[k]; }); this.abierto = null; this.sel = new Set(L.map(o => o.id)); this.hecho('Duplicar'); UI.toast('Duplicado ✨', 900);
  },
  copiar() { if (!this.sel.size) return; this.porta = { n: this.nombreSel().split(' · ')[0], items: this.datos() }; Sfx.click(); UI.toast('Copiado. Toca Pegar para colocarlo.', 1500); CasaUI.refrescar(); },
  pegar() { if (!this.porta) return UI.toast('Primero copia algo.', 1400); this.empezar({ n: this.porta.n, items: this.porta.items }); },
  critico() { if (!Array.from(this.sel).some(id => this.it(id).es === 2)) return false; Sfx.error(); UI.toast('🔑 Es parte de la entrada, el terreno o la escalera: puedes moverla o pintarla, pero no quitarla.', 3000); return true; },
  eliminar() { if (!this.sel.size || !this.libreDeCandado() || this.critico()) return; const f = new Set(this.sel); f.forEach(id => { delete Casa.est.items[id]; Casa.quitarObj(id); }); Object.values(Casa.est.items).forEach(o => { if (o.v && f.has(o.v)) delete o.v; }); this.sel.clear(); this.modo = 'basico'; this.hecho('Eliminar'); Sfx.pop(); },
  alInventario() { if (!this.sel.size || !this.libreDeCandado() || this.critico()) return; const n = this.nombreSel().split(' · ')[0], items = this.datos(), f = new Set(items.map(o => o.id)); Casa.est.inv.unshift({ id: Casa.nid('v'), n, items }); f.forEach(id => { delete Casa.est.items[id]; Casa.quitarObj(id); }); Object.values(Casa.est.items).forEach(o => { if (o.v && f.has(o.v)) delete o.v; }); this.sel.clear(); this.modo = 'basico'; this.hecho('Guardar en inventario'); UI.toast('📦 «' + n + '» está en tu inventario', 1600); },
  bloquear() { if (!this.sel.size) return; const b = this.bloqueado(); this.sel.forEach(id => { const o = this.it(id); if (b) delete o.k; else o.k = 1; }); if (!b) this.modo = 'basico'; this.hecho(b ? 'Desbloquear' : 'Bloquear'); UI.toast(b ? '🔓 Desbloqueado' : '🔒 Bloqueado', 1100); },
  colisiones() { if (!this.sel.size || !this.libreDeCandado()) return; const L = Array.from(this.sel).map(id => this.it(id)), v = L.some(o => Casa.chocan(o)) ? 0 : 1; L.forEach(o => { o.x = v; }); this.hecho(v ? 'Activar choque' : 'Quitar choque'); UI.toast(v ? 'Al jugar choca con esto' : 'Al jugar lo atraviesa', 1400); },
  agrupar(n) { if (this.sel.size < 2) return UI.toast('Elige dos o más objetos para agruparlos.', 1800); if (!this.libreDeCandado()) return; const k = Casa.nid('g'); this.sel.forEach(id => { const o = this.it(id); o.g = (o.g || []).filter(x => x !== this.abierto); o.g.push(k); if (this.abierto) o.g.push(this.abierto); }); Casa.est.nom[k] = n || 'Grupo'; this.hecho('Agrupar'); UI.toast('Agrupado: ahora se mueven juntos', 1400); },
  desagrupar() { const k = this.esGrupo(); if (!k) return UI.toast('Esto no es un grupo.', 1400); if (!this.libreDeCandado()) return; this.sel.forEach(id => { const o = this.it(id); o.g = o.g.filter(x => x !== k); if (!o.g.length) delete o.g; }); delete Casa.est.nom[k]; if (this.abierto === k) this.abierto = null; this.hecho('Desagrupar'); UI.toast('Piezas sueltas otra vez', 1200); },
  guardarMia(n) { const items = this.datos(), r = this.referencia(); items.forEach(o => { o.p = [o.p[0] - r.x, o.p[1] - r.y, o.p[2] - r.z]; delete o.or; delete o.k; }); const f = new Set(items.map(o => o.id)); items.forEach(o => { if (o.v && !f.has(o.v)) delete o.v; }); Casa.est.mias.unshift({ id: Casa.nid('m'), n, items }); this.hecho('Guardar construcción'); UI.toast('🧰 «' + n + '» ya está en Objetos personalizados', 2000); },
  desvincular() { this.sel.forEach(id => { delete this.it(id).v; }); this.hecho('Despegar'); UI.toast('Ya no se mueve con otro objeto', 1400); },
  repetir(n, eje, sep) {
    if (!this.sel.size || !this.libreDeCandado()) return; n = clamp(Math.round(n) || 0, 1, 50); const D = this.datos(), b = this.caja(this.conj()), w = b.max[eje] - b.min[eje] + (isFinite(sep) ? sep : 0), i0 = 'xyz'.indexOf(eje); if (Object.keys(Casa.est.items).length + D.length * n > Casa.MAX) return UI.toast('Son demasiadas piezas.', 1800);
    for (let i = 1; i <= n; i++) { const { L, g } = this.copiaDe(D, true); L.forEach(o => { o.p[i0] += w * i; Casa.est.items[o.id] = o; Casa.poner(o.id); this.sel.add(o.id); }); Object.keys(g).forEach(k => { if (Casa.est.nom[k]) Casa.est.nom[g[k]] = Casa.est.nom[k]; }); } this.hecho('Repetir en fila');
  },

  /* ------------------------------------------------------- pintar */
  partes() { const u = this.sel.size === 1 && this.uno(); if (u) { const T = CasaCat.T[this.it(u).t]; return T._sl; } return []; },
  // Cómo está pintada una parte ahora mismo (parte null = la primera)
  tinta(parte) { const id = Array.from(this.sel)[0]; if (!id) return null; const o = this.it(id), T = CasaCat.T[o.t], k = parte && T._sl.includes(parte) ? parte : T._sl[0]; return k ? CasaMat.ranura(T.sl[k] || ['#ffffff'], o.c && o.c[k]) : null; },
  pintar(que, parte) {
    if (this.bloqueado()) return this.libreDeCandado(); this.sel.forEach(id => { const o = this.it(id), T = CasaCat.T[o.t]; T._sl.forEach(k => { if (parte && this.sel.size === 1 && k !== parte) return; const c = o.c || (o.c = {}), r = c[k] = Object.assign({}, c[k], que); if (que.m && que.o == null) delete r.o; if (que.m && que.b == null) delete r.b; }); Casa.vestir(Casa.objs.get(id), o); }); return true;
  },
  despintar() { if (!this.libreDeCandado()) return; this.sel.forEach(id => { const o = this.it(id); delete o.c; Casa.vestir(Casa.objs.get(id), o); }); this.hecho('Colores originales'); },
  luz(que) { if (this.bloqueado()) return this.libreDeCandado(); this.sel.forEach(id => { const o = this.it(id); if (!CasaCat.T[o.t].luz) return; o.l = Object.assign(Casa.luzDe(o), que); Casa.vestir(Casa.objs.get(id), o); }); Casa._tl = 0; },
  conLuz() { return Array.from(this.sel).filter(id => CasaCat.T[this.it(id).t].luz); },
  // En las casas con cuartos se pinta por habitación: k = «c:id» (paredes) o «p:id» (piso)
  deCuarto(k) {
    const c = Casas.cuartos().find(q => q.id === k.slice(2)); if (!c) return []; const L = [], y = c.f * Casa.H, D = (x, z) => x > c.r[0] - 0.01 && x < c.r[2] + 0.01 && z > c.r[1] - 0.01 && z < c.r[3] + 0.01;
    Object.values(Casa.est.items).forEach(o => { const T = CasaCat.T[o.t]; if (T.recorta === 'piso' && k[0] === 'p' && !T.suelo && Math.abs(o.p[1] + o.s[1] - y) < 0.1 && D(o.p[0], o.p[2])) L.push([o, 'a']); if (T.recorta === 'muro' && k[0] === 'c' && Math.abs(o.p[1] - y) < 0.3) { const z = new V3(0, 0, 0.3).applyQuaternion(new THREE.Quaternion(...o.q)); if (D(o.p[0] + z.x, o.p[2] + z.z)) L.push([o, 'a']); if (D(o.p[0] - z.x, o.p[2] - z.z)) L.push([o, 'b']); } }); return L;
  },
  // Cuarto y tipo de superficie («c:» pared, «p:» piso) al que pertenece la cara tocada
  supDe(id, parte) { const c = Casas.cuartos().find(c => ['c:', 'p:'].some(t => this.deCuarto(t + c.id).some(q => q[0].id === id && q[1] === parte))); return c ? (CasaCat.T[this.it(id).t].recorta === 'piso' ? 'p:' : 'c:') + c.id : null; },
  despintarSup(k) { const S = Casas.estructura(Casa.id, Casa.est.amp || {}); this.deCuarto(k).forEach(([o, sl]) => { const v = S[o.id] && S[o.id].c && S[o.id].c[sl]; if (!o.c) return; if (v) o.c[sl] = JSON.parse(JSON.stringify(v)); else delete o.c[sl]; }); this.pintarSup(k); },

  /* ------------------------------------------------- puntos de función */
  // Una construcción propia puede servir de asiento, cama, mesa o guardado. El punto vive en una pieza, así cada copia trae el suyo.
  conFn() { return Array.from(this.sel).find(id => this.it(id) && this.it(id).fn); },
  ponerFn(t) {
    if (!this.libreDeCandado()) return; const ids = Array.from(this.sel).filter(id => { const T = CasaCat.T[this.it(id).t]; return !T.acc && !T.recorta && !T.suelo && !T.tapa; }); if (!ids.length) { Sfx.error(); return UI.toast('Este mueble ya tiene su propia función.', 1900); }
    this.sel.forEach(id => { delete this.it(id).fn; }); if (!t) return this.hecho('Quitar función');
    const B = ids.map(id => ({ id, b: this.caja([id]) })).map(q => Object.assign(q, { a: (q.b.max.x - q.b.min.x) * (q.b.max.z - q.b.min.z) })).sort((a, b) => b.a - a.a), m = B[0], o = this.it(m.id), p = m.b.getCenter(new V3()); p.y = m.b.max.y;
    if (t === 'superficie' && new V3(0, 1, 0).applyQuaternion(new THREE.Quaternion(...o.q)).y < 0.98) { Sfx.error(); return UI.toast('La tabla debe estar acostada y derecha: prueba con otra pieza.', 2600); }
    // El respaldo dice hacia dónde queda viendo quien se sienta
    const R = B.filter(q => q.b.getCenter(new V3()).y > p.y), r = new V3(); let g = 0; if (R.length) { R.forEach(q => r.add(q.b.getCenter(new V3()))); r.multiplyScalar(1 / R.length); g = Math.round(Math.atan2(p.x - r.x, p.z - r.z) / (Math.PI / 4)) * Math.PI / 4; }
    o.fn = { t, p: this.aPieza(m.id, p), g: g - Acc.giroDe(o) }; this.hecho('Función: ' + CasaCat.FUNCIONES[t].n); UI.toast(CasaCat.FUNCIONES[t].i + ' Listo: al terminar de editar ya se puede usar', 2100);
  },
  aPieza(id, p) { return p.clone().applyMatrix4(new THREE.Matrix4().copy(Casa.objs.get(id).matrix).invert()).toArray().map(v => +v.toFixed(4)); },
  moverFn(e, n) { const id = this.conFn(); if (!id || !this.libreDeCandado()) return; const o = this.it(id), p = Acc.punto(o, o.fn.p), g = Acc.giroDe(o) + o.fn.g, k = 0.05 * n; if (e === 'y') p.y += k; else { const a = e === 'z' ? g : g + Math.PI / 2; p.x += Math.sin(a) * k; p.z += Math.cos(a) * k; } o.fn.p = this.aPieza(id, p); this.hecho('Mover punto de función'); },
  girarFn(g) { const id = this.conFn(); if (!id || !this.libreDeCandado()) return; this.it(id).fn.g += g * Math.PI / 180; this.hecho('Girar punto de función'); },
  // Flecha en el punto: hacia dónde queda viendo
  verFn() {
    const id = !this.fant && this.conFn(); if (!id) return; const o = this.it(id), g = new THREE.Group(), pon = (geo, y, z, rx) => { const m = new THREE.Mesh(geo, this._mfn || (this._mfn = this.mg(0x19b8d8))); m.renderOrder = 999; m.position.set(0, y, z); m.rotation.x = rx; g.add(m); }, Q = this._gfn || (this._gfn = [new THREE.CylinderGeometry(0.13, 0.13, 0.015, 24), new THREE.CylinderGeometry(0.022, 0.022, 0.26, 8), new THREE.ConeGeometry(0.07, 0.14, 14)]);
    pon(Q[0], 0.01, 0, 0); if (o.fn.t === 'asiento' || o.fn.t === 'cama') { pon(Q[1], 0.02, 0.2, Math.PI / 2); pon(Q[2], 0.02, 0.38, Math.PI / 2); } g.position.copy(Acc.punto(o, o.fn.p)); g.rotation.y = Acc.giroDe(o) + o.fn.g; this.cont.add(g);
  },
  pintarSup(k, que) {
    if (k[1] === ':') { this.deCuarto(k).forEach(([o, sl]) => { if (que) { const c = o.c || (o.c = {}), r = c[sl] = Object.assign({}, c[sl], que); if (que.m && que.o == null) delete r.o; if (que.m && que.b == null) delete r.b; } Casa.vestir(Casa.objs.get(o.id), o); }); return; } const s = Casa.est.sup[k] || (Casa.est.sup[k] = {}); Object.assign(s, que); if (que.m && que.o == null) delete s.o; if (que.m && que.b == null) delete s.b; Casa.pintarSuperficies(); },

  /* ------------------------------------------------------- punteros */
  baja(e) {
    const x = e.clientX, y = e.clientY, dedo = e.pointerType !== 'mouse'; CasaUI.raton = !dedo; this.punteros.set(e.pointerId, { x, y }); if (document.activeElement && document.activeElement.blur && /INPUT|TEXTAREA/.test(document.activeElement.tagName)) document.activeElement.blur();
    if (this.punteros.size === 2) { if (this.op && ['giz', 'arr', 'fan'].includes(this.op.t) && this.op.mov) return; this.soltarOp(true); const [a, b] = Array.from(this.punteros.values()); this.op = { t: 'dos', d: Math.hypot(a.x - b.x, a.y - b.y), cx: (a.x + b.x) / 2, cy: (a.y + b.y) / 2 }; return; } if (this.punteros.size > 2) return;
    const o = this.op = { t: 'orb', id: e.pointerId, x0: x, y0: y, x, y, t0: performance.now(), dedo, mov: false, suma: e.shiftKey || this.multi, alt: e.altKey };
    if (e.button === 1 || e.button === 2) { o.t = 'pan'; return; } if (this.gota || this.enlazar) return;
    if (this.fant) { const s = this.pantalla(this.fant.ids); if (s && x > s.x0 - 22 && x < s.x1 + 22 && y > s.y0 - 22 && y < s.y1 + 22) o.t = 'fan'; return this.offset(o); }
    const m = this.manija(x, y, dedo); if (m && !this.bloqueado()) { o.t = 'giz'; o.m = m; this.empezarManija(o); return; }
    if (o.suma) { const h = this.elegir(x, y, dedo); if (!h || !h.id) o.t = 'rect'; return; }
    if (this.sel.size && this.modo === 'basico') { const h = this.elegir(x, y, dedo); if (h && h.id && this.sel.has(h.id) && !this.bloqueado()) { o.t = 'arr'; this.offset(o); } }
  },
  // Para que el objeto no brinque al dedo: se recuerda a qué distancia de su base se agarró
  offset(o) { const u = this.uno(), r = u ? new V3(...this.it(u).p) : (() => { const b = this.caja(this.conj()), c = b.getCenter(new V3()); c.y = b.min.y; return c; })(); if (u) { const T = CasaCat.T[this.it(u).t]; if (T.donde === 'pared') r.copy(this.marco().c); if (T.donde === 'techo') { const h = this.hacia(new V3(r.x, r.y - 0.01, r.z), new V3(0, -1, 0), new Set(this.conj())); if (h) r.y = h.p.y; } } const s = this.proyectar(r); o.ox = s.x - o.x0; o.oy = s.y - o.y0; },
  mueve(e) {
    const P = this.punteros.get(e.pointerId), x = e.clientX, y = e.clientY, o = this.op; if (P) { P.x = x; P.y = y; }
    if (!P) { if (this.fant && e.pointerType === 'mouse') { CasaUI.raton = true; this.moverFant(x, y); } else if (e.pointerType === 'mouse') { const m = this.manija(x, y, false); this.iluminar(m); CasaUI.cursor(m ? 'grab' : this.gota ? 'crosshair' : ''); } return; }
    if (!o) return;
    if (o.t === 'dos') { if (this.punteros.size < 2) return; const [a, b] = Array.from(this.punteros.values()), d = Math.hypot(a.x - b.x, a.y - b.y), cx = (a.x + b.x) / 2, cy = (a.y + b.y) / 2; this.desplazar(cx - o.cx, cy - o.cy); if (d > 20 && o.d > 20) this.acercar(o.d / d); o.d = d; o.cx = cx; o.cy = cy; return; }
    if (e.pointerId !== o.id) return; const dx = x - o.x, dy = y - o.y; if (!o.mov) { if (Math.hypot(x - o.x0, y - o.y0) < (o.dedo ? 9 : 4)) return; o.mov = true; if (o.t === 'arr') { o.L = this.tomar(); this.op.val = null; } } o.x = x; o.y = y;
    if (o.t === 'orb') this.orbitar(dx, dy); else if (o.t === 'pan') this.desplazar(dx, dy); else if (o.t === 'rect') CasaUI.recuadro(o.x0, o.y0, x, y);
    else if (o.t === 'fan') this.moverFant(x + (o.ox || 0), y + (o.oy || 0)); else if (o.t === 'giz') this.moverManija(o, x, y); else if (o.t === 'arr') this.arrastrar(o, x, y);
  },
  arrastrar(o, x, y) {
    const f = new Set(o.L.map(e => e.id)); let h;
    if (this.pref.aire) { this.regresar(o.L); const b = this.caja(o.L.map(e => e.id)); h = this.planoPiso(x + o.ox, y + o.oy, b.min.y); if (!h) return; const u = this.uno(), c = b.getCenter(new V3()), r = u ? new V3(...this.it(u).p) : c, D = new V3(this.redondear(h.p.x, this.paso()) - r.x, 0, this.redondear(h.p.z, this.paso()) - r.z); if (this.pref.bordes) this.imanBordes(b, D, f, 'xz'); this.trasladar(o.L, D); o.apoyo = undefined; }
    else { h = this.golpe(x + o.ox, y + o.oy, f) || this.planoPiso(x + o.ox, y + o.oy); if (!h) return; o.apoyo = this.posar(o.L, h).apoyo; }
    const m = this.pref.libre ? null : this.estorbo(o.L.map(e => e.id)); o.malo = m; if (!m) o.val = [o.L.map(e => [e.o.p.slice(), e.o.q.slice()]), o.apoyo]; this.colorContorno(!!m); const r = this.referencia(); CasaUI.burbuja('X ' + r.x.toFixed(3) + ' · Y ' + r.y.toFixed(3) + ' · Z ' + r.z.toFixed(3));
  },
  sube(e) {
    if (!this.punteros.delete(e.pointerId)) return; const o = this.op; if (!o) return; if (o.t === 'dos') { if (!this.punteros.size) this.op = null; return; } if (e.pointerId !== o.id) return; this.op = null; CasaUI.burbuja(''); CasaUI.recuadro(null);
    if (e.type === 'pointercancel') { if (o.L) { this.regresar(o.L); this.guias([]); this.marcar(); } return; }
    if (!o.mov) { if (o.t === 'pan') return; return this.toque(o); }
    if (o.t === 'giz') { this.guias([]); return this.hecho({ mover: 'Mover', altura: 'Subir o bajar', rotar: 'Girar', tamano: 'Cambiar tamaño' }[this.modo] || 'Editar'); }
    if (o.t === 'arr') {
      this.guias([]); if (o.malo) { UI.toast('Choca con «' + this.nombre(o.malo) + '». Prende Construcción libre para encimarlo.', 2400); Sfx.error(); if (o.val) { o.L.forEach((q, i) => { q.o.p = o.val[0][i][0]; q.o.q = o.val[0][i][1]; Casa.colocar(Casa.objs.get(q.id), q.o); }); o.apoyo = o.val[1]; } else { this.regresar(o.L); this.marcar(); return; } }
      if (o.apoyo !== undefined) this.pegarA(Array.from(this.sel), o.apoyo); this.hecho('Mover');
    }
    if (o.t === 'rect') { const a = Math.min(o.x0, o.x), b = Math.max(o.x0, o.x), c = Math.min(o.y0, o.y), d = Math.max(o.y0, o.y), L = new Set(); Casa.objs.forEach((g, id) => { if (!g.visible || !this.it(id) || this.it(id).k) return; const s = this.pantalla([id]); if (s && s.cx > a && s.cx < b && s.cy > c && s.cy < d) this.familia(id).forEach(i => L.add(i)); }); L.forEach(i => this.sel.add(i)); this.marcar(); CasaUI.refrescar(); }
  },
  soltarOp(cancela) { const o = this.op; this.op = null; CasaUI.burbuja(''); CasaUI.recuadro(null); if (o && cancela && o.L) { this.regresar(o.L); this.guias([]); this.marcar(); } },
  toque(o) {
    const x = o.x0, y = o.y0, ahora = performance.now();
    if (this.fant) { if (o.t !== 'fan' || CasaUI.raton) this.moverFant(x, y); if (CasaUI.raton) this.confirmarFant(); return; }
    if (o.t === 'giz') return; const h = this.elegir(x, y, o.dedo);
    if (this.gota) { if (h && (h.id || h.sup)) { const r = h.id ? CasaMat.ranura(CasaCat.T[this.it(h.id).t].sl[h.parte] || ['#ffffff'], this.it(h.id).c && this.it(h.id).c[h.parte]) : CasaMat.ranura([Casa.SUPERFICIES[h.sup].c, 'liso'], Casa.est.sup[h.sup]), f = this.gota; this.gota = null; CasaUI.cursor(''); f(r); } return; }
    if (this.enlazar) { this.enlazar = false; if (h && h.id && !this.sel.has(h.id)) { this.pegarA(Array.from(this.sel), h.id); const v = this.pref.vincular; if (!v) this.sel.forEach(id => { this.it(id).v = h.id; }); this.hecho('Pegar a otro objeto'); UI.toast('🔗 Ahora se mueve junto con «' + this.nombre(h.id) + '»', 1900); } else UI.toast('No tocaste ningún objeto.', 1300); return; }
    if (h && h.sup && CasaUI.tocarSup(h.sup)) return; if (h && h.id && CasaUI.enSup() && Casa.id !== 'original') { const k = this.supDe(h.id, h.parte); if (k && CasaUI.tocarSup(k)) return; }
    if (!h || !h.id) { if (this.abierto) { this.cerrarGrupo(); return; } if (!o.suma) this.seleccionar([]); return; }
    if (this.abierto && !(this.it(h.id).g || []).includes(this.abierto)) this.abierto = null;
    const doble = this._ult && this._ult.id === h.id && ahora - this._ult.t < 420; this._ult = { id: h.id, t: ahora }; if (doble && !o.suma) { this._ult = null; if (!this.abrirGrupo(h.id)) this.enfocar(); return; }
    Sfx.click(); this.seleccionar(this.familia(h.id), o.suma); CasaUI.parteTocada(h.parte);
  },
  rueda(e) { this.acercar(e.deltaY > 0 ? 1.14 : 0.877, e.clientX, e.clientY); },

  /* -------------------------------------------------------- teclado */
  teclas: {},
  tecla(e) {
    if (/^(TEXTAREA|INPUT|SELECT)$/.test(e.target.tagName) && e.target.type !== 'range') { if (e.key === 'Escape' || e.key === 'Enter') e.target.blur(); e.stopPropagation(); return; }
    if (CasaUI.dialogo()) { if (e.key === 'Escape') CasaUI.cerrarDialogo(); e.stopPropagation(); return; }
    const c = e.ctrlKey || e.metaKey, k = e.key.toLowerCase(); let si = true;
    if (c && k === 'z' && !e.shiftKey) this.atras(); else if (c && (k === 'y' || k === 'z')) this.adelante(); else if (c && k === 'c') this.copiar(); else if (c && k === 'v') this.pegar(); else if (c && k === 'd') this.duplicar(); else if (c && k === 'g') { if (e.shiftKey) this.desagrupar(); else this.agrupar(); } else if (c && k === 'a') this.todo();
    else if (k === 'delete' || k === 'backspace') { if (this.fant) this.cancelarFant(); else this.eliminar(); } else if (k === 'escape') this.escape(); else if (k === 'enter' && this.fant) this.confirmarFant();
    else if (k === 'r' && !c && (this.fant || this.sel.size)) this.giroRapido(e.shiftKey ? -45 : 45); else if (k === 'f' && !c) this.enfocar();
    else if (this.sel.size && !c && /^arrow|^page/.test(k)) { if (k === 'arrowleft') this.empujar('x', -1); if (k === 'arrowright') this.empujar('x', 1); if (k === 'arrowup') this.empujar('z', -1); if (k === 'arrowdown') this.empujar('z', 1); if (k === 'pageup') this.empujar('y', 1); if (k === 'pagedown') this.empujar('y', -1); }
    else si = false; if (!c) this.teclas[e.code] = true; e.stopPropagation(); if (si || k === ' ') e.preventDefault();
  },
  escape() { if (this.op && this.op.L) return this.soltarOp(true); if (this.gota || this.enlazar) { this.gota = null; this.enlazar = false; CasaUI.cursor(''); UI.toast('Cancelado', 700); return; } if (this.fant) return this.cancelarFant(); if (this.modo !== 'basico') return this.ponerModo('basico'); if (this.abierto) return this.cerrarGrupo(); if (this.sel.size) return this.seleccionar([]); CasaUI.cerrarPanel(); },
  atras() { this.soltarOp(true); if (this.fant) { this.cancelarFant(); return; } const h = Casa.deshacer(); if (h) { Sfx.click(); UI.toast('↶ ' + h.n, 800); } else UI.toast('No hay nada que deshacer', 900); },
  adelante() { this.soltarOp(true); if (this.fant) this.cancelarFant(); const h = Casa.rehacer(); if (h) { Sfx.click(); UI.toast('↷ ' + h.n, 800); } else UI.toast('No hay nada que rehacer', 900); },
  moverTeclas(dt) { const t = this.teclas, x = (t.KeyD ? 1 : 0) - (t.KeyA ? 1 : 0), z = (t.KeyW ? 1 : 0) - (t.KeyS ? 1 : 0), y = (t.KeyE ? 1 : 0) - (t.KeyQ ? 1 : 0); if (!x && !y && !z) return; const m = this.cam, v = m.dist * 0.7 * dt * this.pref.vel, a = m.yaw; m.to.x += (Math.cos(a) * x - Math.sin(a) * z) * v; m.to.z += (-Math.sin(a) * x - Math.cos(a) * z) * v; m.to.y += y * v; this.limites(); },

  /* ------------------------------------------- contorno, reja y flechas */
  montarAyudas() {
    this.ayudas = new THREE.Group(); Casa.raiz.add(this.ayudas); this.cont = new THREE.Group(); this.giz = new THREE.Group(); this.lin = new THREE.Group(); this.ayudas.add(this.cont, this.giz, this.lin);
    this.mc = new THREE.ShaderMaterial({ side: THREE.BackSide, transparent: true, depthWrite: false, uniforms: { col: { value: new THREE.Color(0xffd54a) }, res: { value: new THREE.Vector2(1, 1) }, w: { value: 3.2 } }, vertexShader: 'attribute vec3 sn; uniform vec2 res; uniform float w; void main(){ vec4 p = projectionMatrix * modelViewMatrix * vec4(position,1.0); vec3 n = normalize(normalMatrix * sn); vec2 d = n.xy; float l = length(d); if (l > 0.0001) d /= l; p.xy += d * w * 2.0 / res * p.w; gl_Position = p; }', fragmentShader: 'uniform vec3 col; void main(){ gl_FragColor = vec4(col, 1.0); }' });
    this.reja = new THREE.Mesh(new THREE.PlaneGeometry(70, 70), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, extensions: { derivatives: true }, uniforms: { paso: { value: 0.1 }, foco: { value: new V3() }, r: { value: 5 } }, vertexShader: 'varying vec3 vP; void main(){ vP = vec3(position.x, 0.0, -position.y); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: '#ifdef GL_FRAGMENT_PRECISION_HIGH\nprecision highp float;\n#endif\nuniform float paso, r; uniform vec3 foco; varying vec3 vP; float g(float s){ vec2 q = vP.xz / s, f = fwidth(q), a = abs(fract(q - 0.5) - 0.5) / max(f, vec2(1e-6)); return (1.0 - min(min(a.x, a.y), 1.0)) * (1.0 - smoothstep(0.12, 0.4, max(f.x, f.y))); } void main(){ float a = max(g(paso) * 0.4, g(paso * 10.0) * 0.75), d = length(vP.xz - foco.xz); a *= 1.0 - smoothstep(r * 0.5, r, d); if (a < 0.01) discard; gl_FragColor = vec4(0.45, 0.25, 0.85, a); }' }));
    this.reja.rotation.x = -Math.PI / 2; this.reja.renderOrder = 3; this.ayudas.add(this.reja); this.armarGizmo();
  },
  marcar() {
    if (!this.cont) return; this.cont.clear(); const ids = this.fant ? this.fant.ids : Array.from(this.sel);
    if (ids.length <= 400) ids.forEach(id => { const g = Casa.objs.get(id); if (!g) return; g.traverse(m => { if (!m.userData.parte) return; const o = new THREE.Mesh(CasaCat.contorno(m.geometry), this.mc); o.matrixAutoUpdate = false; o.userData.de = m; o.renderOrder = 4; o.frustumCulled = false; this.cont.add(o); }); });
    this.verFn(); this.colorContorno(this.fant && this.fant.malo); this.armarGizmo();
  },
  colorContorno(malo) { if (this.mc) this.mc.uniforms.col.value.set(malo ? 0xff2040 : this.sel.size && this.bloqueado() ? 0x9aa0b8 : this.abierto ? 0x5ff0ff : 0xffd54a); },
  guias(L) { if (!this.lin) return; this.lin.children.forEach(l => l.geometry.dispose()); this.lin.clear(); L.forEach(a => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(a, 3)); const l = new THREE.Line(g, this._ml || (this._ml = new THREE.LineBasicMaterial({ color: 0xff2fa0, depthTest: false, transparent: true }))); l.renderOrder = 998; this.lin.add(l); }); },
  EJES: [['x', 0xff3b52], ['y', 0x2fc65a], ['z', 0x3b7bff]],
  mg(c, op) { return new THREE.MeshBasicMaterial({ color: c, depthTest: false, depthWrite: false, transparent: true, opacity: op == null ? 0.95 : op }); },
  armarGizmo() {
    const g = this.giz; if (!g) return; g.traverse(o => { if (o.isMesh) o.material.dispose(); }); g.clear(); this.man = []; if (this.fant || !this.sel.size || this.modo === 'basico' || this.bloqueado()) return;
    const Q = this._gg || (this._gg = { palo: new THREE.CylinderGeometry(1, 1, 1, 10), cono: new THREE.ConeGeometry(1, 1, 16), aro: new THREE.TorusGeometry(1, 0.016, 8, 72), aroG: new THREE.TorusGeometry(1, 0.1, 6, 40), cubo: new THREE.BoxGeometry(1, 1, 1), bola: new THREE.SphereGeometry(1, 14, 10) });
    const inv = () => new THREE.MeshBasicMaterial({ visible: false }), pon = (geo, mat, padre, d) => { const m = new THREE.Mesh(geo, mat); m.renderOrder = 1000; padre.add(m); if (d) { m.userData.man = d; this.man.push(m); } return m; }, giro = { x: [0, 0, -Math.PI / 2], y: [0, 0, 0], z: [Math.PI / 2, 0, 0] };
    if (this.modo === 'mover' || this.modo === 'altura') this.EJES.forEach(([a, c]) => { if (this.modo === 'altura' && a !== 'y') return; const e = new THREE.Group(); e.rotation.set(...giro[a]); e.userData.eje = a; const d = { t: 'mover', a }; e.userData.palo = pon(Q.palo, this.mg(c), e); e.userData.punta = pon(Q.cono, this.mg(c), e); e.userData.toca = pon(Q.palo, inv(), e, d); d.ve = [e.userData.palo, e.userData.punta]; g.add(e); });
    if (this.modo === 'rotar') this.EJES.forEach(([a, c]) => { const e = new THREE.Group(); e.rotation.set(...{ x: [0, Math.PI / 2, 0], y: [Math.PI / 2, 0, 0], z: [0, 0, 0] }[a]); e.userData.eje = a; const d = { t: 'rotar', a }; d.ve = [pon(Q.aro, this.mg(c), e)]; pon(Q.aroG, inv(), e, d); g.add(e); });
    if (this.modo === 'tamano') { this.EJES.forEach(([a, c]) => [-1, 1].forEach(s => { const d = { t: 'tamano', a, s }, m = pon(Q.cubo, this.mg(c), g); pon(Q.bola, inv(), m, d).scale.setScalar(1.25); d.ve = [m]; m.userData.cara = [a, s]; })); [[1, 1, 1], [-1, 1, 1], [1, 1, -1], [-1, 1, -1]].forEach(k => { const d = { t: 'todo' }, m = pon(Q.bola, this.mg(0x7a4fd0), g); pon(Q.bola, inv(), m, d).scale.setScalar(2); d.ve = [m]; m.userData.esq = k; }); const l = new THREE.LineSegments(new THREE.EdgesGeometry(Q.cubo), new THREE.LineBasicMaterial({ color: 0xffffff, depthTest: false, transparent: true, opacity: 0.8 })); l.renderOrder = 999; l.userData.caja = 1; g.add(l); }
    this.ajustarGizmo();
  },
  ajustarGizmo() {
    const g = this.giz; if (!g || !g.children.length) return; const m = this.marco(); if (!m) return; const dedo = !CasaUI.raton, px = this.dCam(m.c) * 2 * Math.tan(G.camera.fov * Math.PI / 360) / innerHeight, k = px * (Math.min(innerWidth, innerHeight) < 500 ? 72 : 88), loc = this.pref.local && m.uno; this.radio = 0; g.position.copy(m.c); g.quaternion.copy(this.modo === 'tamano' || loc ? m.q : new THREE.Quaternion());
    const b = this.caja(Array.from(this.sel)), hb = b.getSize(new V3()).multiplyScalar(0.5);
    g.children.forEach(e => {
      const a = e.userData.eje; if (this.modo === 'mover' || this.modo === 'altura') { const L = Math.max(k, (loc ? m.h[a] : hb[a]) + k * 0.5), r = px * 2.2; e.userData.palo.scale.set(r, L, r); e.userData.palo.position.y = L / 2; e.userData.punta.scale.set(px * 9, px * 22, px * 9); e.userData.punta.position.y = L + px * 9; this.radio = Math.max(this.radio, L / px + 24); const t = px * (dedo ? 22 : 11); e.userData.toca.scale.set(t, L * 0.85 + px * 34, t); e.userData.toca.position.y = L * 0.15 + (L * 0.85 + px * 34) / 2; }
      else if (this.modo === "rotar") { e.scale.setScalar(clamp(m.h.length() * 1.05, k * 0.85, k * 2)); this.radio = e.scale.x / px; }
      else if (e.userData.cara) { const [j, s] = e.userData.cara, p = new V3(); p[j] = s * (m.h[j] + px * 15); e.position.copy(p); e.scale.setScalar(px * (dedo ? 17 : 13)); } else if (e.userData.esq) { const q = e.userData.esq; e.position.set(q[0] * (m.h.x + px * 5), q[1] * (m.h.y + px * 5), q[2] * (m.h.z + px * 5)); e.scale.setScalar(px * (dedo ? 9 : 7)); } else if (e.userData.caja) e.scale.set(m.h.x * 2, m.h.y * 2, m.h.z * 2);
    }); g.updateMatrixWorld(true);
  },
  manija(x, y, dedo) { if (!this.man || !this.man.length) return null; const R = this.rayo(x, y).R, h = R.intersectObjects(this.man, false); if (!h.length) return null; const u = h.find(q => q.object.userData.man.t === 'todo'); return (u || h[0]).object.userData.man; },
  iluminar(m) { if (this._ilu === m) return; const p = (d, o) => d && d.ve.forEach(v => { v.material.opacity = o; if (d.t !== 'todo' && v.material.userData) { v.material.color.lerp(new THREE.Color(0xffffff), o === 1 ? 0.35 : 0); if (o !== 1) { const c = this.EJES.find(e => e[0] === d.a); if (c) v.material.color.set(c[1]); } } }); p(this._ilu, 0.95); p(m, 1); this._ilu = m; },
  empezarManija(o) {
    const m = this.marco(), a = new V3(); if (o.m.a) a[o.m.a] = 1; if (o.m.t === 'tamano' || (this.pref.local && m.uno)) a.applyQuaternion(m.q); Object.assign(o, { L: this.tomar(), M: m, A: a, B: this.caja(Array.from(this.sel)), ref: this.referencia(), ang: 0 }); const r = this.rayo(o.x0, o.y0);
    if (o.m.t === 'rotar') { o.u = this.enPlano(r, m.c, a); o.canto = Math.abs(r.d.dot(a)) < 0.18 || !o.u; } else if (o.m.t === 'todo') { o.pie = this.pie(m); const s = this.proyectar(o.pie); o.s = s; o.r0 = Math.max(12, Math.hypot(o.x0 - s.x, o.y0 - s.y)); } else o.t0e = this.enEje(r, m.c, a); this.iluminar(o.m);
  },
  enEje(r, c, a) { const w = c.clone().sub(r.o), b = a.dot(r.d), den = 1 - b * b; if (den < 1e-4) return null; return (b * r.d.dot(w) - a.dot(w)) / den; },
  enPlano(r, c, n) { const q = r.d.dot(n); if (Math.abs(q) < 1e-3) return null; const t = c.clone().sub(r.o).dot(n) / q; if (t < 0) return null; const v = r.o.clone().addScaledVector(r.d, t).sub(c); return v.lengthSq() > 1e-14 ? v.normalize() : null; },
  moverManija(o, x, y) {
    const r = this.rayo(x, y), a = o.m.a, paso = this.pasoFino(o.M), F = v => v.toFixed(paso && paso < 0.01 ? 4 : 3);
    if (o.m.t === 'mover') {
      const t = this.enEje(r, o.M.c, o.A); if (t == null || o.t0e == null) return; let d = t - o.t0e; const mundo = !(this.pref.local && o.M.uno); if (paso) d = mundo ? this.redondear(o.ref[a] + d, paso) - o.ref[a] : this.redondear(d, paso); const D = o.A.clone().multiplyScalar(d);
      if (mundo && this.pref.bordes && a !== 'y') { this.regresar(o.L); this.imanBordes(o.B, D, new Set(o.L.map(e => e.id)), a); } this.trasladar(o.L, D); CasaUI.burbuja(a.toUpperCase() + ' ' + F(o.ref[a] + D[a]));
    } else if (o.m.t === 'rotar') {
      if (o.canto) o.ang = (x - o.x0 + (o.y0 - y)) * 0.012; else { const u = this.enPlano(r, o.M.c, o.A); if (!u) return; o.ang += Math.atan2(o.u.clone().cross(u).dot(o.A), o.u.dot(u)); o.u = u; } const g = this.pref.angulo * Math.PI / 180, q = this.redondear(o.ang, g); this.girar(o.L, o.M.c, new THREE.Quaternion().setFromAxisAngle(o.A, q)); CasaUI.burbuja('Giro ' + a.toUpperCase() + ' ' + (q * 180 / Math.PI).toFixed(this.pref.angulo ? 0 : 1) + '°');
    } else if (o.m.t === 'tamano') {
      const t = this.enEje(r, o.M.c, o.A); if (t == null || o.t0e == null) return; const d0 = o.M.h[a] * 2; let d = d0 + (t - o.t0e) * o.m.s; if (paso) d = this.redondear(d, paso) || Math.min(d0, paso); d = Math.max(0.0005, d); const f = new V3(1, 1, 1); f[a] = d / Math.max(1e-7, d0); this.escalar(o.L, o.M.c.clone().addScaledVector(o.A, -o.m.s * d0 / 2), o.M.q, f); CasaUI.burbuja({ x: 'Ancho ', y: 'Alto ', z: 'Fondo ' }[a] + F(d));
    } else { const d0 = Math.max(o.M.h.x, o.M.h.y, o.M.h.z) * 2; let f = Math.hypot(x - o.s.x, y - o.s.y) / o.r0; if (paso) f = Math.max(this.redondear(d0 * f, paso), Math.min(d0, paso)) / d0; f = Math.max(f, 0.0005 / d0); this.escalar(o.L, o.pie, o.M.q, new V3(f, f, f)); CasaUI.burbuja('Tamaño ×' + f.toFixed(2)); }
  },
  cadaCuadro() {
    const C = this.cont; if (!C) return; if (this.op && this.op.mov || this.fant) { this._tr = (this._tr || 0) + 1; if (this._tr % 6 === 0) Casa.recortar(); } G.renderer.getSize(this.mc.uniforms.res.value); C.children.forEach(o => { const m = o.userData.de; if (!m) return; m.updateWorldMatrix(true, false); o.matrix.copy(m.matrixWorld); o.matrix.elements[12] -= Jardin.X0; o.matrixWorldNeedsUpdate = true; }); this.ajustarGizmo();
    const R = this.reja, on = this.pref.reja && this.pref.paso > 0; R.visible = !!on; if (on) { const ids = this.conj(), b = ids.length ? this.caja(ids) : null; R.position.y = Math.max(this.baseY() + 0.021, b ? b.min.y : -99) + this.cam.dist * 0.0006; const U = R.material.uniforms; U.paso.value = this.pref.paso; U.foco.value.set(this.cam.o.x - R.position.x, 0, this.cam.o.z - R.position.z); U.r.value = clamp(Math.max(this.cam.dist * 1.1, this.pref.paso * 12), 0.02, 30); }
    CasaUI.seguir();
  }
};
