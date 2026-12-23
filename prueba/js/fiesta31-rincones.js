'use strict';
/* =====================================================================
   🎉 LOS DIEZ RINCONES DE LA FIESTA DEL 31
   Cada uno arma su decorado y dice qué pasa al tocarlo. Los textos salen
   de CONFIG.FIESTA_31 y del menú del café (CONFIG.CAFE_MENU).
   ===================================================================== */
Object.assign(Fiesta31, {
  rincones(S) {
    this.anillos = {}; const D = this.T.detalles;
    Object.keys(D).forEach(id => {
      const [x, z, r] = this.SITIOS[id], d = D[id], g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = r; this.fijos.add(g);
      this['r_' + id](g, S, x, z, r);
      // Zona donde se para: un paso al frente del rincón
      const fx = x + Math.sin(r) * 2, fz = z + Math.cos(r) * 2, a = new THREE.Group(); a.position.set(fx, 0.08, fz);
      const aro = new THREE.Mesh(new THREE.RingGeometry(0.72, 0.92, 32), new THREE.MeshBasicMaterial({ color: 0xffd0ee, transparent: true, side: THREE.DoubleSide, depthWrite: false })); aro.rotation.x = -Math.PI / 2; a.add(aro);
      const luz = new THREE.Mesh(new THREE.CylinderGeometry(0.8, 0.8, 3, 24, 1, true), new THREE.MeshBasicMaterial({ color: 0xff8fd0, transparent: true, opacity: 0.13, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending })); luz.position.y = 1.5; a.add(luz); S.add(a);
      const ic = G.emojiSprite(d.icono, 0.85); ic.position.set(fx, 2.7, fz); S.add(ic); const t = G.textSprite(d.n, 0.42, '#ffffff'); t.position.set(x, 3.75, z); S.add(t);
      this.anillos[id] = { a, aro, luz, ic, listo: this.est.d.includes(id), ph: x };
      G.addInteract({ x: fx, y: 0, z: fz, r: 2.3, icon: d.icono, label: d.hacer, cls: 'gold', cond: () => !this.m, fn: () => this['f_' + id]() });
    });
  },
  anillosU(dt, t) {
    Object.values(this.anillos).forEach(A => { A.luz.visible = !A.listo && !this.m; A.luz.material.opacity = G.player ? clamp((G.player.pos.distanceTo(A.a.position) - 2) * 0.03, 0.025, 0.12) : 0.1; A.aro.material.color.setHex(A.listo ? 0x9ff0c8 : 0xffd0ee); A.aro.material.opacity = A.listo ? 0.35 : 0.75; A.aro.scale.setScalar(A.listo ? 1 : 1 + 0.1 * Math.sin(t * 3 + A.ph)); A.ic.visible = !A.listo && !this.m; A.ic.position.y = 2.6 + Math.sin(t * 2.4 + A.ph) * 0.13; });
  },
  carta(html) { Lugares.card('<div class="fiesta-card">' + html + '</div>'); },
  cierra() { Sfx.click(); Lugares.close(); },
  alPlayer(y) { return G.player.pos.clone().add(new V3(0, y || 1.8, 0)); },

  /* ---------------------------------------------------- 🐱 los gatos */
  r_gatos(g, S, x, z) {
    const f = (a, b) => new THREE.Mesh(a, mat(b)); put(f(new THREE.CylinderGeometry(2.3, 2.3, 0.06, 28), 0xffc4e2), 0, 0.03, 0, g); put(f(new THREE.CylinderGeometry(1.8, 1.8, 0.08, 28), 0xe2ccff), 0, 0.04, 0, g);
    [[-1.3, -0.6, 0xff8fc8], [0, -1.1, 0xb98cff], [1.3, -0.6, 0xffd6a0]].forEach(([a, b, c]) => { const t = put(f(new THREE.TorusGeometry(0.62, 0.22, 8, 22), c), a, 0.24, b, g); t.rotation.x = Math.PI / 2; put(f(new THREE.CylinderGeometry(0.6, 0.6, 0.16, 20), 0xfff6fb), a, 0.14, b, g); });
    put(f(new THREE.CylinderGeometry(0.13, 0.13, 2, 12), 0xe8c79a), -2, 1, -1.5, g); put(box(0.9, 0.1, 0.9, 0xb98cff), -2, 2, -1.5, g); put(box(0.8, 0.12, 0.8, 0xff8fc8), -2, 0.1, -1.5, g); put(f(new THREE.SphereGeometry(0.2, 10, 8), 0xff5aa8), 0.9, 0.24, 0.8, g);
    const def = [Object.assign({ nombre: 'Kitty' }, CONFIG.KITTY || {}, { collar: 0xffe14d }), Object.assign({ nombre: 'Apolo' }, CONFIG.APOLO || {}), Object.assign({ nombre: 'Mila', bebe: true, rayas: true }, CONFIG.MILA || {}, { collar: 0xb98cff })];
    this.gatos = def.map((d, i) => {
      const o = d.nombre === 'Apolo' ? Apolo.modelo() : Apolo.modelo(d), k = [1.25, 1.4, 0.8][i], l = [-1.3, 0, 1.3][i], b = i === 1 ? -1.1 : -0.6; Apolo.vestir(o, 'normal', false); o.scale.setScalar(k);
      o.position.set(x + b * Math.sin(Math.PI / 2), 0.2, z - l); o.rotation.y = Math.PI / 2; S.add(o); this.gorrito([0xff4fa3, 0xffd54a, 0x22e0ff][i], 0.13, -0.02, o.userData.cab, 0.55); this.nombreSobre(d.nombre, o, 1.25 / Math.min(1, k) , 0.3 / k); return { o, salto: 0, i };
    });
    this.anima.push((dt, t, p) => this.gatos.forEach(c => { if (c.salto > 0) c.salto = Math.max(0, c.salto - dt); if (!c.fuera) c.o.position.y = 0.2 + Math.abs(Math.sin(c.salto * 7)) * Math.min(0.5, c.salto); Apolo.animar(c.o, dt, 0, p && Math.hypot(p.pos.x - x, p.pos.z - z) < 9 ? p.pos : null, true); }));
  },
  f_gatos() { this.gatos.forEach((c, i) => setTimeout(() => { if (G.mode !== this) return; c.salto = 1.1; G.puff('💕', c.o.position.clone().add(new V3(0, 1.2, 0)), 3, 0.4); if (Sfx.meow) Sfx.meow(); }, i * 260)); Sfx.love(); this.halla('gatos'); },

  /* -------------------------------------------------- 🍜 los antojos */
  r_antojos(g, S, x, z) {
    const C = (r1, r2, h, c, a, b, d, s) => put(new THREE.Mesh(new THREE.CylinderGeometry(r1, r2, h, s || 14), mat(c)), a, b, d, g), y = 1.02;
    put(box(6.4, 0.1, 1.7, 0xfff4fb), 0, 0.95, 0, g); put(box(6.3, 0.9, 1.55, 0xff9fd0), 0, 0.47, 0, g); for (let i = 0; i < 9; i++) put(sph(0.36, i % 2 ? 0xffffff : 0xffd1ec), -2.9 + i * 0.725, 0.86, 0.78, g).scale.set(1, 0.6, 0.18);
    this.choca(x, z, 1.8, 6.5, 1.1);
    // Sushi
    put(box(1, 0.06, 0.6, 0x2a1a28), -2.6, y + 0.03, 0.25, g); for (let i = 0; i < 6; i++) { const a = -2.93 + (i % 3) * 0.32, b = 0.1 + Math.floor(i / 3) * 0.3; C(0.12, 0.12, 0.15, 0x1d2a24, a, y + 0.13, b); C(0.1, 0.1, 0.16, 0xfffaf0, a, y + 0.135, b); C(0.05, 0.05, 0.165, 0xff7f50, a, y + 0.137, b); }
    // Nuggets en su balde
    C(0.33, 0.25, 0.5, 0xe23a4e, -1.55, y + 0.25, -0.15); C(0.335, 0.325, 0.1, 0xfff4e0, -1.55, y + 0.46, -0.15); for (let i = 0; i < 9; i++) put(sph(0.12, 0xdd9a3c), -1.55 + Math.cos(i * 2.4) * 0.2, y + 0.53 + (i % 3) * 0.05, -0.15 + Math.sin(i * 2.4) * 0.18, g).scale.y = 0.7;
    // Café caliente
    [-0.85, -0.45].forEach((a, i) => { C(0.17, 0.13, 0.26, i ? 0xb98cff : 0xff8fc8, a, y + 0.13, 0.3); C(0.15, 0.15, 0.02, 0x5a3420, a, y + 0.26, 0.3); const h = put(new THREE.Mesh(new THREE.TorusGeometry(0.08, 0.025, 6, 12), mat(i ? 0xb98cff : 0xff8fc8)), a + 0.19, y + 0.14, 0.3, g); h.rotation.y = 0; });
    // Buldak: paquete negro y plato rojo
    put(box(0.6, 0.72, 0.14, 0x18121a), 0.05, y + 0.36, -0.42, g).rotation.x = -0.12; C(0.4, 0.26, 0.24, 0x2a1a28, 0.3, y + 0.12, 0.22, 18); C(0.36, 0.36, 0.05, 0xd8291c, 0.3, y + 0.23, 0.22, 18); for (let i = 0; i < 9; i++) { const n = put(new THREE.Mesh(new THREE.TorusGeometry(0.09 + i * 0.024, 0.022, 5, 14), mat(i % 2 ? 0xff6a2a : 0xf0442a)), 0.3 + rand(-0.03, 0.03), y + 0.26, 0.22 + rand(-0.03, 0.03), g); n.rotation.x = Math.PI / 2 + rand(-0.15, 0.15); }
    // Pay de queso
    C(0.42, 0.38, 0.2, 0xd8a45c, 1.15, y + 0.12, -0.1, 20); C(0.38, 0.38, 0.06, 0xfff0c2, 1.15, y + 0.24, -0.1, 20); for (let i = 0; i < 6; i++) put(sph(0.06, 0xe23a4e), 1.15 + Math.cos(i * 1.047) * 0.25, y + 0.3, -0.1 + Math.sin(i * 1.047) * 0.25, g);
    // Pizza, pan con queso y dulces
    C(0.48, 0.48, 0.05, 0xd8944a, 2.15, y + 0.04, 0.2, 22); C(0.42, 0.42, 0.05, 0xffd05a, 2.15, y + 0.06, 0.2, 22); for (let i = 0; i < 7; i++) C(0.07, 0.07, 0.03, 0xc8342a, 2.15 + Math.cos(i * 2.3) * (i ? 0.27 : 0), y + 0.1, 0.2 + Math.sin(i * 2.3) * (i ? 0.27 : 0), 10);
    [2.75, 2.95, 2.85].forEach((a, i) => put(sph(0.17, 0xe0a85a), a, y + 0.13 + (i === 2 ? 0.17 : 0), -0.4, g).scale.set(1.2, 0.75, 1)); C(0.2, 0.2, 0.42, 0xe9f4ff, 2.85, y + 0.21, 0.38, 14); for (let i = 0; i < 8; i++) put(sph(0.065, [0xff5aa8, 0xffd54a, 0x7ddf8a, 0xb98cff][i % 4]), 2.85 + rand(-0.13, 0.13), y + 0.44 + rand(0, 0.05), 0.38 + rand(-0.13, 0.13), g);
    const em = this.letras(0.52, 0.3, 128, 'BULDAK', '#ff3a20', '#ffe08a'); g.updateMatrixWorld(true); const q = new V3(0.05, y + 0.42, -0.33).applyMatrix4(g.matrixWorld); em.position.copy(q); em.rotation.y = g.rotation.y; S.add(em);
    const cafe = new V3(-0.65, y + 0.4, 0.3).applyMatrix4(g.matrixWorld); let v = 0; this.anima.push((dt, t, p) => { if ((v -= dt) < 0) { v = 1.6; if (p && p.pos.distanceTo(cafe) < 9) G.puff('♨️', cafe, 1, 0.24); } if (this.fuego > 0 && p) { this.fuego -= dt; this._fu = (this._fu || 0) - dt; if (this._fu <= 0) { this._fu = 0.09; const a = this.alPlayer(1.62); a.x += Math.sin(p.yaw) * 0.6; a.z += Math.cos(p.yaw) * 0.6; G.puff('🔥', a, 1, 0.5); } } });
  },
  f_antojos() {
    const M = CONFIG.CAFE_MENU || []; this.carta(`<h2>¿Qué se te antoja?</h2><div class="fiesta-menu">${M.map((m, i) => `<button data-i="${i}"><b>${m.icono}</b>${esc(m.nombre)}</button>`).join('')}</div><button class="btn ghost" id="fc-x">Ahorita no</button>`);
    $('#fc-x').onclick = () => this.cierra(); document.querySelectorAll('.fiesta-menu button').forEach(b => { b.onclick = () => { const m = M[b.dataset.i]; Sfx.nom(); Lugares.nota(m.icono + ' ' + m.nombre, m.nota, () => { G.puff(m.icono, this.alPlayer(), 5, 0.5); if (/buldak|picante/i.test(m.nombre)) { this.fuego = 2.6; Sfx.whoosh(); UI.toast('🔥 ¡Pica! …y aun así pides más', 2400); } this.halla('antojos'); }, 'Rico'); }; });
  },

  /* ------------------------------------------- 🎁 cajitas sorpresa */
  COLECCION: [['Chicle', 0xff8fc8], ['Lila', 0xb98cff], ['Crema', 0xffe6c4], ['Menta', 0x9fe8cf], ['Medianoche', 0x4a3f78], ['Dorado secreto', 0xffc83a]],
  orejon(c) {
    const g = new THREE.Group(), B = (x, y, z, a, b, d, col, basico) => { const m = new THREE.Mesh(new THREE.SphereGeometry(1, 10, 8), basico ? glow(col) : mat(col)); m.scale.set(a, b, d); return put(m, x, y, z, g); }, cara = 0xffe3cf;
    B(0, 0.36, 0, 0.3, 0.32, 0.26, c); B(0, 0.86, 0, 0.36, 0.33, 0.31, c); B(0, 0.83, 0.12, 0.28, 0.24, 0.22, cara);
    [-1, 1].forEach(s => { const o = B(s * 0.19, 1.32, -0.02, 0.1, 0.34, 0.08, c); o.rotation.z = -s * 0.14; const i = B(s * 0.19, 1.32, 0.05, 0.05, 0.24, 0.04, 0xffb3cf); i.rotation.z = -s * 0.14; B(s * 0.31, 0.44, 0.06, 0.1, 0.17, 0.1, c).rotation.z = s * 0.5; B(s * 0.15, 0.1, 0.06, 0.12, 0.11, 0.17, c); B(s * 0.13, 0.88, 0.31, 0.06, 0.075, 0.035, 0x1c1018, true); B(s * 0.115, 0.91, 0.342, 0.018, 0.022, 0.01, 0xffffff, true); B(s * 0.21, 0.78, 0.28, 0.045, 0.03, 0.02, 0xff9fb8); });
    B(0, 0.735, 0.31, 0.135, 0.045, 0.03, 0x3a1420, true); for (let i = 0; i < 7; i++) { const d = put(new THREE.Mesh(new THREE.ConeGeometry(0.017, 0.045, 4), glow(0xffffff)), -0.1 + i * 0.033, 0.748, 0.338, g); d.rotation.x = Math.PI; } B(0, 0.82, 0.34, 0.022, 0.016, 0.014, 0xd86a80, true); return this.junta(g);
  },
  r_labubu(g, S, x, z, r) {
    put(box(2.7, 2.5, 1, 0xff8fc8), -0.9, 1.25, -0.3, g); put(box(2.5, 0.22, 1.06, 0xfff0fa), -0.9, 2.36, -0.3, g); put(new THREE.Mesh(new THREE.BoxGeometry(2.3, 1.45, 0.05), glow(0x5a2f7a)), -0.9, 1.45, 0.21, g);
    for (let i = 0; i < 12; i++) { const a = -1.75 + (i % 6) * 0.34, b = i < 6 ? 1 : 1.62; put(box(0.27, 0.36, 0.2, [0xffd1ec, 0xe2ccff, 0xfff0b8][i % 3]), a, b, 0.32, g); put(box(0.08, 0.37, 0.21, 0xff4fa3), a, b, 0.32, g); } [0.79, 1.41].forEach(b => put(box(2.3, 0.05, 0.3, 0xffffff), -0.9, b, 0.3, g)); put(box(1, 0.35, 0.1, 0x3a1d5c), -0.9, 0.42, 0.22, g);
    put(box(2.1, 0.1, 0.7, 0xf3dcff), 1.75, 1.0, -0.2, g); put(box(2.1, 0.1, 0.7, 0xf3dcff), 1.75, 2.15, -0.2, g);[0.72, 2.78].forEach(a => put(box(0.08, 2.2, 0.7, 0xf3dcff), a, 1.1, -0.2, g)); this.choca(x, z, 1.4, 5.4, 2.5);
    g.updateMatrixWorld(true); this.est.col = this.est.col || []; this.estante = [0, 1, 2, 3, 4, 5].map(i => new V3(1.1 + (i % 3) * 0.65, i < 3 ? 1.05 : 2.2, -0.2).applyMatrix4(g.matrixWorld)); this.dirEst = r; this.est.col.forEach(i => this.alEstante(i, S));
  },
  alEstante(i, S) { const o = this.orejon(this.COLECCION[i][1]); o.scale.setScalar(0.5); o.position.copy(this.estante[i]); o.rotation.y = this.dirEst; S.add(o); this.anima.push((dt, t) => { o.rotation.z = Math.sin(t * 3 + i) * 0.06; }); return o; },
  f_labubu() {
    const K = this.est.col, f = this.COLECCION.map((_, i) => i).filter(i => !K.includes(i)); if (!f.length) { UI.toast('¡Colección completa! Ya no quedan cajitas 💜', 2400); Sfx.love(); return this.halla('labubu'); }
    const i = f.length > 1 ? f.filter(k => k !== 5)[Math.floor(Math.random() * f.filter(k => k !== 5).length)] : f[0], p = G.player.pos.clone(), S = this.S, c = new THREE.Group(), [n, col] = this.COLECCION[i]; G.busy = true; Input.reset();
    const d = new V3(Math.sin(this.SITIOS.labubu[2]), 0, Math.cos(this.SITIOS.labubu[2])), q = new V3(this.SITIOS.labubu[0], 0, this.SITIOS.labubu[1]).addScaledVector(d, 1.35); put(box(0.7, 0.9, 0.55, 0xffd1ec), 0, 0.45, 0, c); put(box(0.16, 0.92, 0.57, 0xff4fa3), 0, 0.45, 0, c); c.position.copy(q); S.add(c); let t0 = 0, o = null; Sfx.scanStart ? 0 : 0;
    this.anima.push(dt => { if (t0 > 3.2) return; t0 += dt; if (t0 < 1.1) { c.rotation.z = Math.sin(t0 * 38) * 0.13 * t0; c.position.y = Math.abs(Math.sin(t0 * 12)) * 0.12; } else if (!o) { S.remove(c); o = this.orejon(col); o.position.copy(q); o.rotation.y = Math.atan2(p.x - q.x, p.z - q.z); S.add(o); G.puff('✨', q.clone().add(new V3(0, 1, 0)), 8, 0.5); Sfx.unlock(); UI.toast(`Te salió: ${n} · ${K.length + 1} de 6`, 2600); } else if (t0 < 3) { const u = (t0 - 1.1) / 1.9; o.scale.setScalar(1.15 * Math.min(1, u * 6)); o.position.y = Math.abs(Math.sin(u * 14)) * 0.35 * (1 - u); } else { t0 = 9; S.remove(o); K.push(i); this.guarda(); this.alEstante(i, S); G.busy = false; this.halla('labubu'); } });
  },

  /* ------------------------------------------------------ 💄 tocador */
  r_tocador(g, S, x, z, r) {
    put(box(2.8, 0.12, 1, 0xfff4fb), 0, 0.95, -0.2, g);[-1.2, 1.2].forEach(a => { put(box(0.35, 0.9, 0.85, 0xf6c4e0), a, 0.45, -0.2, g);[0.3, 0.6].forEach(b => put(sph(0.045, 0xffd54a), a, b, 0.25, g)); }); put(box(2.3, 1.9, 0.12, 0xff9fd0), 0, 2, -0.6, g); put(new THREE.Mesh(new THREE.BoxGeometry(1.95, 1.55, 0.04), glow(0xd9c6ff)), 0, 2, -0.52, g); const b = put(new THREE.Mesh(new THREE.BoxGeometry(0.22, 1.9, 0.02), glow(0xf0e6ff)), 0.3, 2, -0.495, g); b.rotation.z = -0.5; b.scale.y = 0.78;
    for (let i = 0; i < 5; i++) [-1.06, 1.06].forEach(a => put(new THREE.Mesh(new THREE.SphereGeometry(0.075, 8, 6), glow(0xfff0c4)), a, 1.25 + i * 0.37, -0.5, g)); for (let i = 0; i < 4; i++) put(new THREE.Mesh(new THREE.SphereGeometry(0.075, 8, 6), glow(0xfff0c4)), -0.6 + i * 0.4, 2.86, -0.5, g);
    const C = (a, h, r1, c, d) => put(new THREE.Mesh(new THREE.CylinderGeometry(r1, r1, h, 10), mat(c)), a, 1.01 + h / 2, d, g); C(-0.9, 0.22, 0.05, 0xe23a93, 0); C(-0.76, 0.18, 0.05, 0xb98cff, 0.08); C(-0.55, 0.05, 0.14, 0xffd1a8, 0.05); C(0.7, 0.3, 0.07, 0xffb3dd, -0.1); C(0.9, 0.2, 0.09, 0xd9c2ff, 0.02); put(box(0.42, 0.04, 0.26, 0x4a2c66), 0.2, 1.03, 0.08, g);[0xff7fbf, 0xc49bff, 0xffd59a].forEach((c, i) => put(box(0.1, 0.02, 0.18, c), 0.07 + i * 0.13, 1.06, 0.08, g));
    put(new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.18, 18), mat(0xc49bff)), 0, 0.55, 0.75, g); put(new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.25, 0.5, 10), mat(0xffd98a)), 0, 0.25, 0.75, g); this.choca(x, z, 1.5, 3, 1.2);
  },
  LOOKS: { brillo: ['✨', 'Brillitos'], corona: ['👑', 'Corona del año'], mono: ['🎀', 'Moño rosado'], gallo: ['🐔', 'Máscara de Jacket'] },
  f_tocador() {
    this.carta(`<h2>¿Cómo te arreglas hoy?</h2><div class="fiesta-menu">${Object.entries(this.LOOKS).map(([k, l]) => `<button data-k="${k}" class="${this.est.look === k ? 'on' : ''}"><b>${l[0]}</b>${l[1]}</button>`).join('')}<button data-k=""><b>💜</b>Así como estoy</button></div>`);
    document.querySelectorAll('.fiesta-menu button').forEach(b => { b.onclick = () => { this.est.look = b.dataset.k || null; this.cierra(); this.ponLook(this.est.look); G.puff(this.est.look ? '✨' : '💜', this.alPlayer(), 7, 0.5); Sfx.love(); UI.toast(this.est.look === 'gallo' ? 'Uy. ¿Ahora quién es el killer?' : 'Qué linda te ves', 2200); this.guarda(); this.halla('tocador'); }; });
  },
  // Accesorio pegado a la cabeza de su avatar (la sigue al moverse)
  ponLook(k) {
    if (this.puesto) { this.puesto.parent && this.puesto.parent.remove(this.puesto); this.puesto = null; } const p = G.player; if (!p || !k) return; const g = p.group, h = g.userData.model && g.userData.model.getObjectByName('head'), a = new THREE.Group(); g.updateMatrixWorld(true);
    const cuello = h ? g.worldToLocal(h.getWorldPosition(new V3())) : new V3(0, 1.45, 0), y0 = cuello.y;
    if (k === 'corona') { const m = mat(0xffd54a, { emissive: 0x6b4a00 }), c = put(new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.18, 0.1, 16, 1, true), m), 0, 0, 0, a); m.side = THREE.DoubleSide; for (let i = 0; i < 7; i++) { const w = i / 7 * 6.283; put(new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.15, 6), m), Math.sin(w) * 0.19, 0.1, Math.cos(w) * 0.19, a); put(new THREE.Mesh(new THREE.SphereGeometry(0.026, 7, 6), glow(i % 2 ? 0xff5fb0 : 0xc49bff)), Math.sin(w) * 0.2, 0, Math.cos(w) * 0.2, a); } a.position.set(0, y0 + 0.5, 0); }
    else if (k === 'mono') { [-1, 1].forEach(s => { const m = put(sph(0.13, 0xff6fbf), s * 0.13, 0, 0, a); m.scale.set(1.1, 0.8, 0.5); m.rotation.z = s * 0.4; }); put(sph(0.06, 0xff3f9f), 0, 0, 0.03, a); a.position.set(0.16, y0 + 0.44, 0.1); a.rotation.z = -0.3; }
    else if (k === 'gallo') { const m = this.gallo(); a.add(m); a.scale.setScalar(1.28); a.position.set(0, y0 + 0.24, 0); }
    else { for (let i = 0; i < 16; i++) { const w = i * 2.4, m = put(new THREE.Mesh(new THREE.OctahedronGeometry(rand(0.018, 0.034)), glow([0xffd1ec, 0xffffff, 0xffe08a, 0xd9c2ff][i % 4])), Math.cos(w) * rand(0.3, 0.55), rand(-1, 0.5), Math.sin(w) * rand(0.3, 0.55), a); m.userData.w = w; } a.position.set(0, y0, 0); }
    g.add(a); if (h && k !== 'brillo') { a.updateMatrixWorld(true); h.attach(a); } this.puesto = a; this.puestoK = k;
    if (!this._lk) { this._lk = true; } if (!this._lkA || this._lkA !== this.anima) { this._lkA = this.anima; this.anima.push((dt, t) => { if (this.puesto && this.puestoK === 'brillo') { this.puesto.rotation.y += dt * 0.8; this.puesto.children.forEach((m, i) => m.scale.setScalar(0.5 + Math.abs(Math.sin(t * 4 + i)))); } }); }
  },

  /* ------------------------------------------------------ 🎤 karaoke */
  r_karaoke(g, S, x, z, r) {
    const f = (a, b) => new THREE.Mesh(a, mat(b)); put(f(new THREE.CylinderGeometry(1.7, 1.8, 0.16, 28), 0x6a3a9a), 0, 0.08, 0.2, g); put(new THREE.Mesh(new THREE.TorusGeometry(1.72, 0.04, 6, 36), glow(0xff7fc4)), 0, 0.16, 0.2, g).rotation.x = Math.PI / 2;
    put(f(new THREE.CylinderGeometry(0.03, 0.03, 1.35, 8), 0xe9d2ff), 0, 0.85, 0.55, g); put(f(new THREE.CylinderGeometry(0.28, 0.32, 0.06, 16), 0x2c1746), 0, 0.2, 0.55, g); const m = put(f(new THREE.CylinderGeometry(0.05, 0.035, 0.26, 10), 0x2c1746), 0, 1.58, 0.62, g); m.rotation.x = 0.6; put(f(new THREE.SphereGeometry(0.085, 12, 10), 0xffd0ee), 0, 1.7, 0.7, g);
    put(box(1.9, 1.15, 0.12, 0x1c0f30), 0, 2.1, -1.1, g); put(box(0.12, 1.6, 0.12, 0xe9d2ff), 0, 0.8, -1.15, g); g.updateMatrixWorld(true); const p = this.letras(1.75, 1, 256, 'LA LA LA', '#5fe6ff', '#ffffff'); p.position.copy(new V3(0, 2.1, -1.02).applyMatrix4(g.matrixWorld)); p.rotation.y = r; S.add(p);
  },
  f_karaoke() {
    G.busy = true; Input.reset(); const e = document.createElement('div'), N = [72, 74, 76, 79, 76, 74, 72, 76, 79, 81, 84, 84]; let n = 0, fin = false; e.className = 'fiesta-capa'; e.id = 'fiesta-canta'; e.innerHTML = '<span>Tu canción favorita. Mal y fuerte.</span><i><b></b></i><button class="btn big">🎤 ¡CANTAR!</button>'; document.body.append(e);
    const U = G.player.group.userData, antes = U.encima; U.encima = po => { po.armB = 2.05; po.armB2 = 1.5; po.armBz = 0.1; po.armA = 1.2 + Math.sin(G.time * 9) * 0.7; po.armAz = 0.6; po.head = 0.22; };
    const canta = () => { if (fin) return; const f = mf(N[n] - 5) * rand(0.95, 1.06); n++; Sfx.tone(f, 0.34, 'sawtooth', 0.1, 0, null, f * rand(0.94, 1.08)); Sfx.tone(f * 2.01, 0.3, 'square', 0.03); G.puff('🎵', this.alPlayer(2), 2, 0.45); e.querySelector('b').style.width = n / 12 * 100 + '%'; if (n % 4 === 0) this.gatos.forEach(c => { c.salto = 0.7; G.puff('🙀', c.o.position.clone().add(new V3(0, 1.3, 0)), 1, 0.6); });
      if (n >= 12) { fin = true; Sfx.fanfare(); this.bailan.forEach(b => G.puff('👏', b.g.position.clone().add(new V3(0, 2.3, 0)), 2, 0.5)); e.innerHTML = '<span style="font-size:22px">Puntaje: 100</span><br>Afinación: no se preguntó.'; setTimeout(() => { e.remove(); U.encima = antes; if (G.mode === this) { G.busy = false; this.halla('karaoke'); } }, 2300); } };
    const b = e.querySelector('button'); b.addEventListener('pointerdown', ev => { ev.preventDefault(); canta(); }); b.addEventListener('click', ev => { if (!ev.detail) canta(); }); b.focus({ preventScroll: true });
  },

  /* -------------------------------------------------- 🎮 Terminal 09 */
  r_terminal(g, S, x, z, r) {
    put(box(1.5, 2.6, 1.1, 0x2a1320), 0, 1.3, -0.3, g); put(box(1.5, 0.5, 0.7, 0x3a1a28), 0, 1.05, 0.4, g); put(box(1.6, 0.5, 1.2, 0xc4342e), 0, 2.75, -0.25, g); put(new THREE.Mesh(new THREE.BoxGeometry(1.25, 0.95, 0.04), glow(0x140a16)), 0, 1.85, 0.27, g);[-0.78, 0.78].forEach(a => put(new THREE.Mesh(new THREE.BoxGeometry(0.05, 2.9, 0.05), glow(0xff5a3c)), a, 1.5, 0.28, g));
    put(new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.22, 8), mat(0xe9d2ff)), -0.35, 1.4, 0.45, g); put(sph(0.08, 0xff4fa3), -0.35, 1.53, 0.45, g);[0xffd54a, 0x5fe6ff, 0x7dffb8].forEach((c, i) => put(new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.05, 12), glow(c)), 0.1 + i * 0.2, 1.33, 0.48, g)); this.choca(x, z, 1.7, 1.8, 2.8);
    g.updateMatrixWorld(true); [['TERMINAL 09', 1.45, 0.42, 2.76, 0.37, '#ffb04e', '#fff4d8'], [String(this.base().total || 0), 1.1, 0.6, 1.86, 0.31, '#ff5a3c', '#ffd9a0']].forEach(([s, w, h, y, d, a, b]) => { const m = this.letras(w, h, 256, s, a, b); m.position.copy(new V3(0, y, d).applyMatrix4(g.matrixWorld)); m.rotation.y = r; S.add(m); });
  },
  f_terminal() {
    const B = Object.assign({ total: 0, partidas: 0, escapes: 0, sacrificios: 0, mejor: 0 }, this.base()), n = v => Number(v).toLocaleString('es-GT');
    this.carta(`<h2>Tu base de puntos</h2><dl><div><dt>Puntos</dt><dd>${n(B.total)}</dd></div><div><dt>Partidas</dt><dd>${n(B.partidas)}</dd></div><div><dt>Escapes</dt><dd>${n(B.escapes)}</dd></div><div><dt>Sacrificios</dt><dd>${n(B.sacrificios)}</dd></div></dl><p>Cada partida suma, juegues de lo que juegues. La fiesta te espera aquí.</p><button class="btn red" id="fc-j">Jugar una partida</button><button class="btn ghost" id="fc-x">Seguir en la fiesta</button>`);
    $('#fc-x').onclick = () => { this.cierra(); this.halla('terminal'); }; $('#fc-j').onclick = () => { this.cierra(); this.halla('terminal'); G.go('hunt', { fresh: this.pruebaDV }); };
  },

  /* ------------------------------------------------------ 🐶 perrita */
  poodle() {
    const g = new THREE.Group(), b = new THREE.Group(), c = 0xfffdfb, P = { patas: [] }, cu = new THREE.Group(); g.add(b); b.add(cu); const B = (x, y, z, r, p, col) => put(new THREE.Mesh(new THREE.SphereGeometry(r, 9, 7), mat(col || c, { emissive: col ? 0 : 0x2a2630 })), x, y, z, p || cu), rizos = (x, y, z, R, n, p, col) => { for (let i = 0; i < n; i++) { const u = 1 - 2 * (i + 0.5) / n, k = Math.sqrt(1 - u * u), w = i * 2.4; B(x + Math.cos(w) * k * R, y + u * R, z + Math.sin(w) * k * R, R * 0.36, p, i % 3 ? col : 0xfff3f0); } B(x, y, z, R, p, col); };
    // Pecho y copete colochos, lomo liso, patitas de pompón y orejas largas
    rizos(0, 0.5, 0.11, 0.135, 20); const lomo = B(0, 0.5, -0.1, 0.115); lomo.scale.set(1, 0.95, 1.5); B(0, 0.66, 0.2, 0.075);
    const cab = P.cab = new THREE.Group(); put(cab, 0, 0.8, 0.27, b); B(0, 0, 0.02, 0.125, cab); rizos(0, 0.13, -0.035, 0.105, 16, cab); const h = B(0, -0.035, 0.16, 0.06, cab); h.scale.set(0.9, 0.8, 1.5); B(0, -0.012, 0.25, 0.028, cab, 0x241820); const le = B(0, -0.078, 0.2, 0.024, cab, 0xff8fae); le.scale.set(1, 0.5, 1.3);
    [-1, 1].forEach(s => { B(s * 0.056, 0.03, 0.128, 0.026, cab, 0x1c1018); put(new THREE.Mesh(new THREE.SphereGeometry(0.009, 5, 4), glow(0xffffff)), s * 0.05, 0.041, 0.152, cab); B(s * 0.085, -0.015, 0.115, 0.022, cab, 0xffc4d6); [0.01, -0.06, -0.13].forEach((y, i) => rizos(s * (0.145 + i * 0.012), y, -0.01, 0.042 + i * 0.008, 6, cab, 0xfff0ea)); const l = B(s * 0.055, 0.27, 0.06, 0.05, cab, 0xff6fbf); l.scale.set(1.15, 0.8, 0.6); l.rotation.z = s * 0.35; }); B(0, 0.265, 0.085, 0.026, cab, 0xe23a93);
    const co = put(new THREE.Mesh(new THREE.TorusGeometry(0.085, 0.017, 6, 18), mat(0xff6fbf)), 0, 0.69, 0.21, cu); co.rotation.x = Math.PI / 2 - 0.45; B(0, 0.64, 0.29, 0.024, null, 0xffd54a);
    [[-0.075, 0.17], [0.075, 0.17], [-0.075, -0.2], [0.075, -0.2]].forEach(([x, z]) => { const p = new THREE.Group(); put(p, x, 0.43, z, b); put(new THREE.Mesh(new THREE.CylinderGeometry(0.034, 0.03, 0.3, 8), mat(c)), 0, -0.15, 0, p); rizos(0, -0.3, 0, 0.046, 8, p); const u = B(0, -0.385, 0.018, 0.04, p); u.scale.set(1, 0.75, 1.3); P.patas.push(p); }); const cola = P.cola = new THREE.Group(); put(cola, 0, 0.56, -0.25, b); B(0, 0.06, -0.01, 0.022, cola).scale.y = 2.6; rizos(0, 0.17, -0.03, 0.05, 9, cola); [cu, cab, cola, ...P.patas].forEach(q => this.junta(q)); g.userData = { P, b }; g.scale.setScalar(0.92); return g;
  },
  r_perrita(g, S, x, z, r) {
    put(new THREE.Mesh(new THREE.CylinderGeometry(1.3, 1.3, 0.06, 26), mat(0xffd1ec)), 0, 0.03, 0, g); for (let i = 0; i < 3; i++) { const c = [0xb98cff, 0xffd54a, 0xff8fc8][i], a = [-1.05, 1.1, -0.75][i], b = [-0.5, -0.45, 0.45][i], k = [0.7, 0.55, 0.4][i]; put(box(k, k, k, c), a, k / 2, b, g); put(box(k * 1.02, k * 1.02, 0.1, 0xffffff), a, k / 2, b, g); }
    const c = this.cajaP = new THREE.Group(), t = new THREE.Group(); c.position.set(x, 0.06, z); c.rotation.y = r; put(box(1, 0.78, 1, 0xffb3dd), 0, 0.39, 0, c);[0, Math.PI / 2].forEach(a => { const m = put(box(0.16, 0.8, 1.02, 0xffffff), 0, 0.39, 0, c); m.rotation.y = a; });[-0.26, 0.26].forEach(a => put(new THREE.Mesh(new THREE.CircleGeometry(0.08, 14), glow(0x4a2050)), a, 0.5, 0.515, c)); put(t, 0, 0.78, 0, c); put(box(1.1, 0.18, 1.1, 0xff8fc8), 0, 0.09, 0, t);[-1, 1].forEach(s => { const m = put(sph(0.2, 0xffffff), s * 0.18, 0.28, 0, t); m.scale.set(1.1, 0.7, 0.5); m.rotation.z = s * 0.5; }); c.userData.t = t; S.add(c); this.perra = null; if (this.est.perrita) { t.visible = false; }
    this.anima.push((dt, q, p) => { if (!this.est.perrita && !this.abreP) { const s = Math.max(0, Math.sin(q * 1.3)) > 0.7 ? 1 : 0; c.rotation.z = Math.sin(q * 28) * 0.05 * s; t.position.y = 0.78 + Math.abs(Math.sin(q * 14)) * 0.1 * s; } if (this.perra) this.perritaU(dt, q, p); });
  },
  sacaPerrita(nueva) {
    if (this.perra) return; const g = this.poodle(); g.position.set(this.SITIOS.perrita[0], 0, this.SITIOS.perrita[1]); this.S.add(g); this.perra = { g, w: 0, salto: nueva ? 1.4 : 0, rot: null }; this.cajaP.userData.t.visible = false; if (this.est.perrita) this.bautiza();
  },
  bautiza() { const P = this.perra; if (P.rot) P.g.remove(P.rot); P.rot = this.nombreSobre(this.est.perrita, P.g, 1.25, 0.3); },
  perritaU(dt, t, p) {
    const o = this.perra, g = o.g, P = g.userData.P; if (o.salto > 0) o.salto = Math.max(0, o.salto - dt); let v = 0;
    if (p && !G.busy) { const a = p.yaw, tx = p.pos.x - Math.sin(a) * 1.2 - Math.cos(a) * 1, tz = p.pos.z - Math.cos(a) * 1.2 + Math.sin(a) * 1, dx = tx - g.position.x, dz = tz - g.position.z, d = Math.hypot(dx, dz); if (d > 0.45) { v = Math.min(8.5, d * 2.6); g.position.x += dx / d * v * dt; g.position.z += dz / d * v * dt; const q = Math.atan2(dx, dz) - g.rotation.y; g.rotation.y += Math.atan2(Math.sin(q), Math.cos(q)) * Math.min(1, dt * 9); } else { const q = Math.atan2(p.pos.x - g.position.x, p.pos.z - g.position.z) - g.rotation.y; g.rotation.y += Math.atan2(Math.sin(q), Math.cos(q)) * Math.min(1, dt * 4); } }
    o.w += dt * (v > 0.2 ? 15 : 0); const k = v > 0.2 ? 1 : 0; P.patas.forEach((q, i) => { q.rotation.x = Math.sin(o.w + (i === 0 || i === 3 ? 0 : Math.PI)) * 0.7 * k; }); P.cola.rotation.z = Math.sin(t * 17) * 0.55; P.cab.rotation.z = Math.sin(t * 1.3) * 0.14 * (1 - k); g.position.y = (p ? lerp(g.position.y, p.pos.y, 0) : 0) + 0.06 + Math.abs(Math.sin(o.w)) * 0.09 * k + Math.abs(Math.sin(o.salto * 9)) * 0.45 * Math.min(1, o.salto);
  },
  f_perrita() {
    if (this.est.perrita) { this.perra.salto = 1; Sonido.fx && Sonido.fx('perro-ladra', { vol: 0.4, rate: 1.5 }); G.puff('💖', this.perra.g.position.clone().add(new V3(0, 0.9, 0)), 5, 0.45); return this.halla('perrita'); }
    if (this.abreP) return; this.abreP = true; G.busy = true; Input.reset(); const c = this.cajaP, q = c.position.clone().add(new V3(0, 1.2, 0)); G.puff('✨', q, 10, 0.6); Sfx.unlock(); Sonido.fx && Sonido.fx('perro-ladra', { vol: 0.45, rate: 1.5 }); this.sacaPerrita(true); const g = this.perra.g, d = new V3(Math.sin(c.rotation.y), 0, Math.cos(c.rotation.y)); g.position.addScaledVector(d, 0.9); g.rotation.y = Math.atan2(G.player.pos.x - g.position.x, G.player.pos.z - g.position.z);
    setTimeout(() => { if (G.mode !== this) return; this.carta(`<h2>Es blanquita, chiquita y colochita</h2><p>Ya sabía que venía contigo. Solo le falta el nombre.</p><input id="fc-n" maxlength="14" placeholder="Ponle nombre" autocomplete="off" aria-label="Nombre de la perrita"><button class="btn big" id="fc-ok">Así se llama</button>`); $('#fc-ok').onclick = () => { this.est.perrita = $('#fc-n').value.trim().slice(0, 14) || 'Perrita'; this.guarda(); this.bautiza(); this.cierra(); this.perra.salto = 1.2; Sfx.love(); G.puff('💖', this.perra.g.position.clone().add(new V3(0, 0.9, 0)), 7, 0.5); this.halla('perrita'); }; }, 1700);
  },

  /* ----------------------------------------------- 💌 cartas y dibujos */
  r_cartas(g, S, x, z, r) {
    put(box(5, 2.7, 0.14, 0x9a6a86), 0, 1.75, 0, g); put(box(4.8, 2.5, 0.1, 0xe8c4a0), 0, 1.75, 0.05, g);[-2.3, 2.3].forEach(a => put(box(0.14, 3.1, 0.14, 0xfff0fa), a, 1.55, -0.05, g)); g.updateMatrixWorld(true); const pon = (m, a, b, d, k) => { m.position.copy(new V3(a, b, d).applyMatrix4(g.matrixWorld)); m.rotation.set(0, r, 0); if (k) m.rotateZ(k); S.add(m); }, DR = Save.data.ep1.drawings || [];
    [0, 1, 2].forEach(i => { const a = -1.55 + i * 1.55; put(box(1.3, 1.3, 0.05, 0xffd54a), a, 2.05, 0.12, g); const d = DR[i] || (i === 2 ? Save.data.ep1.drawing : null); pon(new THREE.Mesh(new THREE.PlaneGeometry(1.15, 1.15), new THREE.MeshBasicMaterial({ map: d ? G.imageTex(d) : this.lienzo(128, 128, q => { q.fillStyle = '#fffaf2'; q.fillRect(0, 0, 128, 128); q.fillStyle = '#b06bff'; q.font = 'bold 15px sans-serif'; q.textAlign = 'center'; q.fillText('Aquí va tu dibujo', 64, 68); }) })), a, 2.05, 0.155); });
    for (let i = 0; i < 6; i++) { const a = -1.95 + i * 0.78, k = [0.1, -0.08, 0.05, -0.12, 0.08, -0.04][i]; pon(new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.42), new THREE.MeshBasicMaterial({ map: this.lienzo(96, 64, q => { q.fillStyle = ['#ffe3ee', '#efe4ff', '#fff6e0'][i % 3]; q.fillRect(0, 0, 96, 64); q.strokeStyle = '#d99ac0'; q.lineWidth = 2; q.strokeRect(1, 1, 94, 62); q.beginPath(); q.moveTo(0, 0); q.lineTo(48, 36); q.lineTo(96, 0); q.stroke(); Campamento.corazon(q, 48, 36, 7, '#e23a93'); }) })), a, 0.92, 0.13, k); } this.choca(x, z, 2.8, 2.8, 2.6);
  },
  f_cartas() {
    const C = this.T.cartas || [], i = (this.nc || 0) % C.length; this.nc = i + 1; Sfx.paper ? Sfx.paper() : Sfx.click();
    this.carta(`<h2>Tus cartas y dibujos</h2><div class="nota"><p id="nota-txt"></p><span>— ${esc(CONFIG.FIRMA || 'Douglas')}</span></div><button class="btn" id="fc-o">Leer otra</button><button class="btn ghost" id="fc-x">Guardarlas</button>`); $('#nota-txt').textContent = C[i]; $('#fc-o').onclick = () => this.f_cartas(); $('#fc-x').onclick = () => { this.cierra(); this.halla('cartas'); };
  },

  /* --------------------------------------------------------- 📸 la foto */
  r_foto(g, S, x, z) {
    const f = (a, b) => new THREE.Mesh(a, mat(b));[0, 2.094, 4.189].forEach(a => { const p = put(f(new THREE.CylinderGeometry(0.03, 0.03, 1.5, 6), 0x3a2352), Math.sin(a) * 0.26, 0.7, Math.cos(a) * 0.26, g); p.rotation.set(Math.cos(a) * -0.33, 0, Math.sin(a) * 0.33); }); put(box(0.62, 0.42, 0.34, 0xff8fc8), 0, 1.6, 0, g); const l = put(f(new THREE.CylinderGeometry(0.15, 0.17, 0.2, 16), 0x2a1838), 0, 1.6, 0.25, g); l.rotation.x = Math.PI / 2; put(new THREE.Mesh(new THREE.CircleGeometry(0.1, 14), glow(0x9fe8ff)), 0, 1.6, 0.355, g); put(new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.1, 0.1), glow(0xffffff)), 0.12, 1.86, 0.05, g);
    put(box(0.9, 0.05, 0.9, 0xffe6f5), 1.2, 0.03, 0.1, g);[0xff4fa3, 0xffd54a, 0xb98cff].forEach((c, i) => put(cone(0.13, 0.32, c, 10), 1 + i * 0.24, 0.2, 0.1, g)); this.choca(x, z, 0.8, 0.8, 1.8);
  },
  f_foto() {
    // Todos se acomodan frente a la tarima, se dibuja un solo cuadro y cada quien vuelve a su lugar
    const p = G.player, R = G.renderer, cam = G.camera, mueve = [], a = (o, x, y, z, ry) => { mueve.push([o, o.position.clone(), o.rotation.clone(), o.visible]); o.position.set(x, y, z); o.rotation.set(0, ry || 0, 0); o.visible = true; }, V = [];
    const no = o => { V.push([o, o.visible]); o.visible = false; }; a(p.group, 0, 0.09, -4.2, 0); a(this.follower.grp, 1.45, 0.09, -3.7, -0.3); if (this.perra) a(this.perra.g, -1.05, 0.09, -3.3, 0.3); [[-2.1, -3.7], [-0.45, -2.75], [0.6, -2.75]].forEach(([x, z], i) => a(this.gatos[[1, 0, 2][i]].o, x, 0.09, z, -x * 0.12)); this.bailan.forEach((b, i) => { a(b.g, [-2.3, 2.3, -1.15][i], 0.09, [-5.2, -5.1, -5.7][i], 0); const Q = b.g.userData.P; Q.bi.rotation.set(-2.6, 0, -0.3); Q.bd.rotation.set(-2.6, 0, 0.3); }); a(this.jacket, 1.15, 0.09, -5.8, 0); this.rugby.forEach((g, i) => a(g, [-3.3, 3.3, 2.5][i], 0.09, [-4, -4.1, -3.2][i], 0));
    Object.values(this.anillos).forEach(A => { no(A.a); no(A.ic); }); if (this.cofre) no(this.cofre.g); no(G.shadow); this.haces.forEach(no); this.S.traverse(o => { if (o.isSprite && o.parent !== this.S) no(o); });
    Avatar3D.pose(p.group.userData.model, { armA: 2.7, armB: 2.7, armAz: 0.35, armBz: -0.35, armA2: 0.2, armB2: 0.2 }); const an = CONFIG.FECHA_EP2.getFullYear() + 1, W = 1000, H = 760, cp = cam.position.clone(), cq = cam.quaternion.clone(), as = cam.aspect, fv = cam.fov, pr = R.getPixelRatio(), z = R.getSize(new THREE.Vector2()); cam.aspect = W / H; cam.fov = 46; cam.updateProjectionMatrix(); cam.position.set(0, 1.9, 5.2); cam.lookAt(0, 2.55, -6);
    const c = document.createElement('canvas'); c.width = 1080; c.height = 1000; const q = c.getContext('2d'); let ok = false;
    try { R.setPixelRatio(1); R.setSize(W, H, false); R.render(this.S, cam); q.fillStyle = '#fffafd'; q.fillRect(0, 0, 1080, 1000); q.drawImage(R.domElement, 40, 40, W, H); q.fillStyle = '#5a2470'; q.textAlign = 'center'; q.font = 'bold 58px "Segoe Script","Bradley Hand","Comic Sans MS",cursive'; q.fillText('Feliz ' + an, 540, 886); q.font = '30px system-ui,sans-serif'; q.fillStyle = '#a5629f'; q.fillText('Daniela y los suyos · ' + this.T.lugar, 540, 944); ok = true; } catch (e) { console.warn('foto', e); }
    R.setPixelRatio(pr); R.setSize(z.x, z.y, false); cam.aspect = as; cam.fov = fv; cam.updateProjectionMatrix(); cam.position.copy(cp); cam.quaternion.copy(cq); mueve.forEach(([o, b, r, v]) => { o.position.copy(b); o.rotation.copy(r); o.visible = v; }); V.forEach(([o, v]) => { o.visible = v; });
    const f = document.createElement('div'); f.className = 'fiesta-capa fiesta-flash'; document.body.append(f); setTimeout(() => f.remove(), 900); Sfx.click(); Sfx.noise(0.12, 0.2, 0, 3000, 'bandpass'); if (!ok) { UI.toast('No se pudo tomar la foto. Prueba otra vez.', 2600); return; }
    const src = c.toDataURL('image/jpeg', 0.92); this.foto = src; this.carta(`<h2>La foto del año</h2><img alt="Daniela con todos los invitados en la azotea" src="${src}"><a class="btn" style="text-align:center;text-decoration:none;box-sizing:border-box" download="fiesta-${an}.jpg" href="${src}">Guardar la foto</a><button class="btn ghost" id="fc-x">Volver a la fiesta</button>`); $('#fc-x').onclick = () => { this.cierra(); this.halla('foto'); };
  },

  /* -------------------------------------------------------- 🏮 el farol */
  farol(txt) { const g = new THREE.Group(); put(new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.25, 0.7, 10, 1, true), glow(0xffb866, { transparent: true, opacity: 0.93, side: THREE.DoubleSide })), 0, 0, 0, g); put(new THREE.Mesh(new THREE.SphereGeometry(0.12, 8, 6), glow(0xfff6d0)), 0, -0.2, 0, g); const b = GuatemalaWorldSync.brillo('rgba(255,170,90,0.5)', 2.6); g.add(b); if (txt) { const s = G.textSprite(txt, 0.42, '#fff2d0'); s.position.y = 0.85; g.add(s); } return g; },
  r_deseo(g, S, x, z) {
    put(box(2.3, 0.1, 1, 0xfff4fb), 0, 0.85, 0, g);[-0.95, 0.95].forEach(a => put(box(0.12, 0.85, 0.8, 0xb98cff), a, 0.42, 0, g)); [-0.7, 0, 0.7].forEach((a, i) => { put(new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.17, 0.44, 10), glow([0xffb866, 0xff9ad5, 0xffd98a][i])), a, 1.13, 0, g); }); this.choca(x, z, 2.3, 1.1, 1);
    this.faroles = []; for (let i = 0; i < 12; i++) { const f = this.farol(), w = i / 12 * 6.283; f.position.set(Math.cos(w) * rand(27, 44), rand(3, 34), Math.sin(w) * rand(27, 44)); S.add(f); this.faroles.push({ f, v: rand(0.5, 1), ph: i }); } this.anima.push((dt, t) => this.faroles.forEach(o => { o.f.position.y += o.v * dt; o.f.position.x += Math.sin(t * 0.5 + o.ph) * dt * 0.3; if (o.f.position.y > 46) { if (o.mio) { o.f.position.y = 46; o.v = 0; } else o.f.position.y = -8; } }));
  },
  f_deseo() {
    const r = (Save.data.ep1.answers || []).find(a => /dese/i.test(a.q)), v = r && String(r.a || '').trim(); this.carta(`<h2>Pide algo para este año</h2>${v ? `<p>El 24 dijiste: «${esc(v.slice(0, 90))}». Puedes repetirlo o cambiarlo.</p>` : '<p>Lo que quieras. Puede ser algo chiquito.</p>'}<textarea id="fc-d" rows="2" maxlength="44" placeholder="Que este año…" aria-label="Tu deseo"></textarea><button class="btn big" id="fc-ok">Soltar el farol</button><button class="btn ghost" id="fc-x">Todavía no</button>`); $('#fc-x').onclick = () => this.cierra();
    $('#fc-ok').onclick = () => { const s = $('#fc-d').value.trim().replace(/\s+/g, ' ').slice(0, 44), f = this.farol(s || '…'), p = this.SITIOS.deseo; f.position.set(p[0], 1.6, p[1]); f.scale.setScalar(1.2); this.S.add(f); this.faroles.push({ f, v: 1.1, ph: 0, mio: true }); this.cierra(); Sfx.love(); G.puff('✨', f.position, 6, 0.4); UI.toast(s ? 'Ahí va tu deseo 🏮' : 'Ahí va, en secreto 🏮', 2600); this.halla('deseo'); };
  }
});
