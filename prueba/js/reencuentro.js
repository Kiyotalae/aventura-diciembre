'use strict';
/* =====================================================================
   🐾 REENCUENTRO: la primera vez que ella vuelve a las escaleras después
   de La caída, una animación le enseña todo lo que han avanzado los gatos.
     · Sale una sola vez, al acercarse (aventura_campamento_visto = '1').
       Su avance (candados, cofre, cartas, La caída…) no se toca.
     · Los escalones nuevos de colores aparecen aquí y se quedan para siempre.
     · Se puede saltar, y se puede volver a ver desde el Panel Admin.
   Usa la misma pantalla de cine que La caída (#caida: barras y "Saltar").
   ===================================================================== */
const Reencuentro = {
  CLAVE: 'aventura_campamento_visto',
  activa: false, cerrando: false, mem: false, forzar: false,
  ELLA: { x: -19.6, z: 7 },                    // donde la reciben los gatos
  N: 16,                                        // escalones nuevos (el 17 es el que se cae)
  COL: [0xffb3d1, 0xc8b0ff, 0xa9dcff, 0xb6f0c0, 0xfff0a8, 0xffc9a3],

  visto() { if (Caida.prueba) return this.mem; try { return localStorage.getItem(this.CLAVE) === '1'; } catch (e) { return true; } },
  marcar() { this.forzar = false; if (Caida.prueba) { this.mem = true; return; } try { localStorage.setItem(this.CLAVE, '1'); } catch (e) { } },
  // Mientras no la haya visto, la cuadrilla no empieza sus otras escenas
  pendiente() { return !!window.gsap && (this.forzar || !this.visto()); },

  /* ------------------------------------------------- escalones nuevos */
  armar(R) {
    this.desmontar(); this.escena = G.scene; this.espera = 1.2;
    const T = Ep1.STAIRS, y = z => (z - T.z0) / (T.z1 - T.z0) * T.h - 0.3, P = this.piezas = [];
    for (let i = 0; i < this.N; i++) { const z = T.z0 + i + 0.5; P.push({ x: T.x, y: y(z), z, w: T.w + 0.08, h: 0.58, d: 1.02, c: this.COL[(i + 3) % 6], n: i }); }
    // Postes y travesaños de madera que sostienen los que ya van sobre el hueco
    [27.5, 29.5].forEach((z, k) => { const h = y(z) - 0.29; [-1, 1].forEach(s => P.push({ x: T.x + s * 2.4, y: h / 2, z, w: 0.24, h, d: 0.24, c: 0xa8784a, n: 13 + k * 2 })); [0.35, 0.7].forEach(f => P.push({ x: T.x, y: h * f, z, w: 5, h: 0.18, d: 0.14, c: 0xb98a55, n: 13 + k * 2 })); });
    const m = this.malla = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshLambertMaterial({ color: 0xffffff }), P.length), c = new THREE.Color();
    P.forEach((p, i) => { p.k = 0; m.setColorAt(i, c.setHex(p.c)); });
    m.frustumCulled = false; m.castShadow = m.receiveShadow = !!GuatemalaWorldSync.sombras; m.userData.suelo = true; R.add(m);
    const z = T.z0 + this.N + 0.5; this.flojo = box(T.w, 0.5, 1, 0xfff0a8); this.flojo.visible = false; this.casaF = new V3(T.x, y(z), z); R.add(this.flojo);
    this.obj = new THREE.Object3D(); this.poner(this.pendiente() ? 0 : 1);
  },
  poner(k) { this.piezas.forEach(p => { p.k = k; }); this.pintar(); },
  pintar() {
    const o = this.obj; this.piezas.forEach((p, i) => { o.position.set(p.x, p.y + (1 - Math.min(1, p.k)) * 1.6, p.z); o.scale.set(p.w, p.h, p.d).multiplyScalar(Math.max(0.0001, p.k)); o.updateMatrix(); this.malla.setMatrixAt(i, o.matrix); });
    this.malla.instanceMatrix.needsUpdate = true;
  },
  desmontar() { if (this.activa) this.apagar(); this.escena = null; },

  /* ----------------------------------------------------- cuándo sale */
  update(dt) {
    if (this.activa || !this.escena || G.scene !== this.escena || !this.pendiente()) return;
    const p = G.player, T = Ep1.STAIRS, C = Campamento.CENTRO;
    const cerca = Math.hypot(p.pos.x - T.x, p.pos.z - T.z0 + 1) < 11.5 || Math.hypot(p.pos.x - C.x, p.pos.z - C.z) < 13;
    if (G.busy || G.cam.override || p.guion || !p.onGround || !cerca) { this.espera = Math.max(this.espera, 0.4); return; }
    this.espera -= dt; if (this.espera <= 0) this.iniciar();
  },
  desdeAdmin() {
    if (!window.gsap || this.activa || Caida.activa) return;
    if (!Caida.quedo() || !Ep1.escalerasBloqueadas()) { UI.toast('Los gatos llegan después de «La caída», con las escaleras cerradas', 3000); return; }
    this.forzar = true; if (Ep1.cdTimer) Ep1.hideCountdown(); G.go('lobby', { at: 'stairs' });
  },

  /* ------------------------------------------------------ animación */
  // Cada toma va de "a" a "b": dónde está la cámara (x, y, z) y a dónde mira. "k" = cuánto se aleja en vertical
  TOMAS: {
    amplia: { a: [-13, 5, -1.5, -21, 1.6, 12], b: [-14, 9.5, -4, -21.5, 4.5, 18], k: 1.35 },
    escalones: { a: [-14.6, 5.4, 12.2, -20, 1.2, 17.5], b: [-12, 10.5, 22, -20, 6.6, 26], k: 1.3 },
    oficina: { a: [-29.7, 1.7, 10.5, -31.2, 0.9, 14.2], b: [-32.3, 1.6, 10.8, -31.3, 0.9, 14.2], k: 1.2 },
    cartas: { a: [-23.7, 1.7, 10.9, -25.5, 0.95, 14.2], b: [-24.9, 1.25, 11.6, -25.6, 0.95, 14.3], k: 1.15 },
    comida: { a: [-23.4, 2.4, 8.4, -26.8, 0.7, 4.9], b: [-25.6, 2, 8.8, -27.4, 0.7, 4.9], k: 1.35 },
    jefe: { a: [-27.2, 3.7, 9.8, -28.6, 4.0, 13.3], b: [-27.9, 3.8, 11.2, -28.6, 4.0, 13.3], k: 1 },
    saludo: { a: [-15.4, 2.7, 2.4, -20.6, 1.2, 9], b: [-17, 3.1, 1.2, -21, 1.6, 10], k: 1.45 },
    flojo: { a: [-15, 10, 34, -20, 8.1, 29.4], b: [-14.6, 9.3, 35, -20, 6.2, 29.8], k: 1.3 }
  },
  camara(cam) {
    const S = this.S, v = this._v || (this._v = [0, 0, 0, 0, 0, 0]), t = this.TOMAS[this.toma];
    if (S.fin > 0) {                             // al final baja suave a la cámara de siempre
      const c = G.cam, p = G.player, P = this._p || (this._p = new V3()), M = this._m || (this._m = new V3()); c.ty = p.pos.y + (c.head || 1.5) * 0.84; G.tercera(P, M);
      cam.position.set(lerp(-16, P.x, S.fin), lerp(8, P.y, S.fin), lerp(-6, P.z, S.fin)); cam.lookAt(lerp(-21, M.x, S.fin), lerp(3, M.y, S.fin), lerp(13, M.z, S.fin)); return;
    }
    for (let i = 0; i < 6; i++) v[i] = lerp(t.a[i], t.b[i], S.a);
    const k = cam.aspect < 1 ? t.k : 1;          // en vertical se aleja para que quepan todos
    cam.position.set(v[3] + (v[0] - v[3]) * k, v[4] + (v[1] - v[4]) * k, v[5] + (v[2] - v[5]) * k); cam.lookAt(v[3], v[4], v[5]);
  },
  texto(s) { const e = $('#cine-texto'); if (!e) return; e.classList.toggle('on', !!s); if (s) e.textContent = s; },
  todos() { return Cuadrilla.gatos.concat(Campamento.gatos); },

  iniciar() {
    const Q = Cuadrilla, C = Campamento, p = G.player; if (this.activa || !Q.on || !C.on) return;
    this.activa = true; this.cerrando = false; G.busy = true; Input.reset(); UI.hideAll();
    document.body.classList.add('cinematica'); const ov = $('#caida'); ov.classList.add('on'); requestAnimationFrame(() => ov.classList.add('cine'));
    $('#caida-saltar').onclick = e => { e.stopPropagation(); Sfx.click(); this.terminar(); };
    [Q, C].forEach(o => { if (o.tl) o.tl.progress(1); });
    this.poner(0); this.S = { a: 0, fin: 0 }; this.toma = 'amplia'; p.group.visible = true; G.cam.override = cam => this.camara(cam);
    this.todos().forEach(q => { if (q.id !== 'carreta') q.libre = false; });
    const F = this.flojo; F.position.copy(this.casaF); F.rotation.set(0, 0, 0); F.visible = false;

    const tl = this.tl = gsap.timeline({ onUpdate: () => { if (this.activa && G.scene !== this.escena) this.apagar(); }, onComplete: () => this.terminar(true) }), S = this.S;
    const toma = (t, n, d, ease) => { tl.call(() => { this.toma = n; }, null, t); tl.fromTo(S, { a: 0 }, { a: 1, duration: d, ease: ease || 'sine.inOut', immediateRender: false }, t); };
    const di = (t, s) => tl.call(() => this.texto(s), null, t);
    const hace = (t, q, acc, e, s) => tl.call(() => { q.acc = acc; if (e) Q.globo(q, e, s || 1.8); }, null, t);

    // 1) Desde donde ella está, la cámara sube y se ve todo el campamento
    toma(0, 'amplia', 5); di(0.6, '🐾 Mientras tanto, en las escaleras…');
    // 2) Aparecen, uno por uno, los escalones que ya arreglaron
    toma(5, 'escalones', 5.4, 'none'); di(5.2, '🔨 ¡Los gatos ya avanzaron un montón!');
    for (let i = 0; i < this.N; i++) {
      const t = 5.5 + i * 0.27, L = this.piezas.filter(x => x.n === i);
      tl.to(L, { k: 1, duration: 0.38, ease: 'back.out(1.8)', onUpdate: () => this.pintar() }, t);
      tl.call(() => { const c = L[0], v = new V3(c.x, c.y + 0.4, c.z); Q.son(i % 3 ? 'martillo' : 'tabla', new V3(c.x, 0, 14)); G.sparks(v, c.c, 5, 3); }, null, t + 0.2);
    }
    // 3) La oficina de los arquitectos
    toma(10.5, 'oficina', 4); di(10.7, '📐 Ya tienen oficina, planos y hasta arquitecto');
    hace(10.6, C.regla, 'dibuja', '✏️'); hace(10.8, C.nivel, 'apunta'); hace(12.3, C.nivel, 'habla', '💡'); hace(12.9, C.regla, 'piensa', '❓');
    // 4) Los que leen las cartas que caen
    toma(14.5, 'cartas', 3.9); di(14.7, '💌 Unos se quedan leyendo las cartas que caen');
    hace(14.5, C.pluma, 'lee', '📖'); hace(14.5, C.lagrima, 'lee'); hace(15.8, C.lagrima, 'llora', '😭', 2.2); hace(16.9, C.pluma, 'amor', '🥹'); hace(14.5, C.red, 'caza');
    // 5) La hora de la comida
    toma(18.4, 'comida', 3.7); di(18.6, '🐟 Y otros… llevan horas en su hora de comida');
    hace(18.4, C.chef, 'asa', '🔥'); hace(18.4, C.panza, 'come', '😋'); hace(18.4, C.bigotes, 'come'); hace(20.2, C.bigotes, 'habla', '😹');
    // 6) El jefe la ve llegar
    toma(22.1, 'jefe', 2.5); di(22.3, '📢 «¡YA LLEGÓ! ¡TODOS A SALUDARLA!»');
    tl.call(() => { this.mirar(C.jefe); C.jefe.acc = 'megafono'; Q.globo(C.jefe, '❗', 1.6); C.son('miau', C.jefe.g.position); }, null, 22.2); tl.call(() => C.son('miau', C.jefe.g.position), null, 23.3);
    // Fuera de cuadro: ella queda frente a las escaleras y los que van a correr, listos
    const E = this.ELLA, corren = [[Q.martin, 0.75], [Q.faro, 0.35], [Q.tuerca, 1.15], [Q.chispa, 0.0], [C.red, -0.4], [C.nivel, -0.8], [C.regla, -1.2]];
    tl.call(() => {
      G.teleport(E.x, 0.2, E.z); p.yaw = 0; G.cam.yaw = Math.PI - 0.35; G.cam.pitch = 0.3;
      this.todos().forEach(q => { if (q.id !== 'siesta' && q.id !== 'carreta') { this.mirar(q); q.acc = 'mira'; } });
    }, null, 24);
    // 7) Todos corren a saludarla
    toma(24.6, 'saludo', 5.2); di(24.8, '💖 «¡Volviste, linda! ¡Mira cuánto llevamos!»');
    corren.forEach(([q, a], i) => {
      const dx = Math.sin(a), dz = Math.cos(a), t = 24.6 + i * 0.09;
      tl.call(() => { q.g.position.x = E.x + dx * 6.2; q.g.position.z = E.z + dz * 6.2; q.vel = 3; q.acc = 'corre'; }, null, 24.55);
      tl.to(q.g.position, { x: E.x + dx * 2.5, z: E.z + dz * 2.5, duration: 1.25, ease: 'power1.out' }, t);
      tl.call(() => { q.vel = 0; this.mirar(q); q.acc = i % 2 ? 'saluda' : 'festeja'; Q.globo(q, ['👋', '💖', '😺', '🎉', '💌', '😻', '📐'][i], 2.4); if (i % 2 === 0) Q.son('miau', q.g.position); }, null, t + 1.25);
    });
    tl.call(() => {
      this.todos().forEach(q => { if (!corren.some(c => c[0] === q) && q.id !== 'siesta' && q.id !== 'carreta') { this.mirar(q); q.acc = q.papel ? 'amor' : 'saluda'; } });
    }, null, 25.2);
    [26, 27.2, 28.2].forEach((t, i) => tl.call(() => G.puff(['💖', '🎉', '✨'][i], new V3(E.x, 1.9, E.z + 0.8), 6, 0.55), null, t));
    // 8) Y presumiendo el último escalón… se cae
    const f = 29.8, G0 = this.casaF;
    tl.call(() => { F.visible = true; this.todos().forEach(q => { if (q.id !== 'carreta') this.aCasa(q); }); [[Q.martin, -1.3], [Q.tuerca, 1.2]].forEach(([q, x]) => { q.g.position.set(G0.x + x, G0.y - 0.21, G0.z - 1); q.g.rotation.y = q.ry = 0.35; q.acc = 'festeja'; }); }, null, f - 0.02);
    toma(f, 'flojo', 3.6, 'power1.inOut'); di(f + 0.1, '✨ Y este es el último que pusieron…');
    const pie = new V3(G0.x, 0, 14);
    tl.call(() => Q.son('cruje', pie), null, f + 1.2); tl.to(F.rotation, { z: 0.14, duration: 0.45, ease: 'power1.in' }, f + 1.2); tl.to(F.rotation, { z: -0.1, x: 0.25, duration: 0.4 }, f + 1.7); tl.call(() => { this.texto(''); Q.son('cruje', pie); }, null, f + 1.8);
    tl.to(F.position, { y: 0.4, duration: 0.85, ease: 'power2.in' }, f + 2.15); tl.to(F.rotation, { x: -2.6, z: 0.5, duration: 0.85, ease: 'power1.in' }, f + 2.15);
    tl.call(() => { F.visible = false; Q.romper(G0.x, 0.5, G0.z, 4); this.texto('😹 …bueno, todavía falta tantito'); Q.son('maullon', Q.martin.g.position); }, null, f + 3);
    tl.call(() => { Q.martin.acc = 'mira'; Q.tuerca.acc = 'rasca'; Q.globo(Q.tuerca, '❓', 0.9); }, null, f + 1.3); tl.call(() => { [Q.martin, Q.tuerca].forEach((q, i) => { q.acc = 'grita'; Q.globo(q, i ? '😿' : '🙀', 2.4); }); }, null, f + 2.2);
    tl.to({}, { duration: 0.1 }, f + 5.2);
  },
  mirar(q) { q.ry = Math.atan2(this.ELLA.x - q.g.position.x, this.ELLA.z - q.g.position.z); },
  aCasa(q) { q.g.position.set(q.casa.x, q.y || 0, q.casa.z); q.px = q.casa.x; q.pz = q.casa.z; q.ry = q.casa.ry; q.vel = 0; q.acc = q.mañas[0]; },

  /* ----------------------------------------------------------- final */
  terminar(solo) {
    if (!this.activa || this.cerrando) return;
    this.cerrando = true; if (this.tl) this.tl.kill(); this.tl = null; const escena = this.escena;
    UI.fade(() => {
      if (!this.activa || G.scene !== escena) return;
      this.marcar(); this.poner(1); this.flojo.visible = false; this.texto('');
      this.todos().forEach(q => { if (q.id === 'carreta') return; this.aCasa(q); q.libre = true; q.t = 2 + Math.random() * 3; });
      Cuadrilla.espera = 7; Cuadrilla.primera = false; Cuadrilla.saludoT = 20; Campamento.espera = 5;
      const p = G.player, c = G.cam; G.teleport(this.ELLA.x, 0.2, this.ELLA.z); p.yaw = 0; c.yaw = Math.PI - 0.35; c.pitch = 0.3; this.S.fin = 0.001;
      this.tl = gsap.to(this.S, { fin: 1, duration: 2, ease: 'power2.inOut', onComplete: () => this.apagar() });
    });
  },
  apagar() {
    if (this.tl) this.tl.kill(); this.tl = null; this.activa = false; this.cerrando = false; this.texto('');
    const ov = $('#caida'); ov.classList.remove('cine'); setTimeout(() => { if (!this.activa && !Caida.activa) ov.classList.remove('on'); }, 700);
    document.body.classList.remove('cinematica'); G.cam.override = null; G.busy = false; Input.reset();
  }
};
