'use strict';
/* =====================================================================
   🎉 LA FIESTA DEL 31 · azotea en Zona 18
   Diez rincones hechos con cosas de ella. Cada uno sube el medidor
   "Te conocemos"; con 100 % suenan las doce y aparece el Cofre Dorado.
   Escenario, invitados, música y medianoche están aquí; lo que se hace en
   cada rincón, en js/fiesta31-rincones.js; los textos, en js/config.js.
   ===================================================================== */
const Fiesta31 = {
  HX: 20, HZ: 17,
  // Dónde va cada rincón y hacia dónde mira
  SITIOS: {
    gatos: [-14.5, 2.5, Math.PI / 2], antojos: [14.6, 2.5, -Math.PI / 2], labubu: [-15.6, -6, Math.PI / 2], tocador: [15.8, -6, -Math.PI / 2],
    karaoke: [-9.6, -9.2, 0.3], terminal: [9.6, -9.6, -0.3], perrita: [7.6, 9.4, -0.6], cartas: [-14.8, 10.6, 2.1], foto: [14.8, 10.4, -2.1], deseo: [-5.6, 13.4, 2.8]
  },

  enter(opts) {
    this.pruebaDV = !!opts.pruebaDV; this.T = CONFIG.FIESTA_31; const E = Save.data.ep2, S1 = Save.data.ep1;
    // En las pruebas nada se guarda en su aventura
    this.est = this.pruebaDV ? (this._temp || (this._temp = {})) : (E.fiesta31 || (E.fiesta31 = {}));
    if (!Array.isArray(this.est.d)) this.est.d = [];
    G.newScene(0x120726); const S = this.S = G.scene;
    S.fog = new THREE.Fog(0x2a0f45, 70, 330);
    S.add(new THREE.HemisphereLight(0xe6d2ff, 0x5a2a55, 0.82));
    const luna = new THREE.DirectionalLight(0xbfc8ff, 0.42); luna.position.set(-14, 26, 12); S.add(luna);
    this.L = [[0xff4fa8, -6, 5.5, -7, 1.15, 22], [0x8a6bff, 6, 5.5, -7, 1.15, 22], [0xffc98a, 12.5, 4, 3, 0.85, 14], [0xffb3dd, -12.5, 4, 0, 0.75, 14]].map(l => { const p = new THREE.PointLight(l[0], l[4], l[5]); p.position.set(l[1], l[2], l[3]); S.add(p); return p; });
    this.anima = []; this.bailan = []; this.formas = []; this.m = null; this.fw = 1; this.flash = 0; this.chispa = 0; this.nEstrella = 0;
    this.fijos = new THREE.Group();
    this.cielo(S); this.terraza(); this.escenario(S); this.pista(S); this.foquitos(S);
    this.rincones(S);
    // Todo lo que no se mueve se dibuja junto, para que el teléfono vaya ligero
    const c = Campamento.compacta(this.fijos); c.traverse(o => { if (o.isMesh) o.userData.suelo = true; }); S.add(c);
    this.fijos.traverse(o => { if (o.isMesh && !o.material.map) { o.geometry.dispose(); o.material.dispose(); } }); this.fijos = null;
    this.invitados(S);
    G.spawnPlayer('girl', 0, 0.2, 11); G.cam.yaw = 0; G.cam.pitch = 0.27; G.cam.dist = 8.5;
    // Su mascota del 24, ya crecida, corre hacia ella
    this.petType = S1.pet || 'gato'; const m = CONFIG.MASCOTAS[this.petType];
    this.follower = makeFollower(this.petType, true, 5, 0, 1); this.follower.k = 1.5; this.greet = 3;
    if (this.est.perrita) this.sacaPerrita(false);
    if (this.est.look) this.ponLook(this.est.look);
    if (this.est.doce || E.giftOpened && !this.pruebaDV) this.ponCofre();
    this.hud(); Sfx.setMusic('fiesta'); Sfx.fanfare();
    const saludo = this.T.saludo, aviso = (t, ms) => setTimeout(() => { if (G.mode === this && !this.m && !G.busy) UI.toast(t, 3200); }, ms);
    aviso('🎉 ' + saludo, 900); aviso(`${m.emoji} ¡${m.nombre} creció y vino a recibirte!`, 4600);
  },
  exit() { this.quitaCapas(); Lugares.close(); GatoRugby.limpiar(); this.m = null; },
  quitaCapas() { document.querySelectorAll('.fiesta-capa').forEach(e => e.remove()); },
  base() { return (this.pruebaDV ? (Hunt.estado || {}).dvBase : Save.data.ep2.dvBase) || {}; },
  guarda() { if (!this.pruebaDV) Save.commit(); },

  /* ------------------------------------------------------------ ayudas */
  lienzo(w, h, f) { return Campamento.lienzo(w, h, f); },
  letras(w, h, px, texto, c1, c2, o) {
    const t = this.lienzo(px, Math.round(px * h / w), x => {
      const W = px, H = Math.round(px * h / w); x.textAlign = 'center'; x.textBaseline = 'middle'; let s = H * 0.78; const f = n => `italic 900 ${n}px "Arial Rounded MT Bold","Trebuchet MS",system-ui,sans-serif`;
      x.font = f(s); while (x.measureText(texto).width > W * 0.9 && s > 8) { s *= 0.94; x.font = f(s); }
      x.shadowColor = c1; x.shadowBlur = H * 0.16; x.lineWidth = s * 0.075; x.strokeStyle = c1; x.lineJoin = 'round'; x.strokeText(texto, W / 2, H * 0.53); x.strokeText(texto, W / 2, H * 0.53);
      x.shadowBlur = 0; x.lineWidth = s * 0.022; x.strokeStyle = c2; x.strokeText(texto, W / 2, H * 0.53);
    });
    return new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial(Object.assign({ map: t, transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: false }, o || {})));
  },
  caja(x, y, z, w, h, d, c, p) { return put(box(w, h, d, c), x, y, z, p || this.fijos); },
  neon(x, y, z, w, h, d, c, p) { return put(new THREE.Mesh(new THREE.BoxGeometry(w, h, d), glow(c)), x, y, z, p || this.fijos); },
  cil(x, y, z, r1, r2, h, c, p, seg) { return put(new THREE.Mesh(new THREE.CylinderGeometry(r1, r2, h, seg || 12), mat(c)), x, y, z, p || this.fijos); },
  bola(x, y, z, r, c, p) { return put(new THREE.Mesh(new THREE.SphereGeometry(r, 9, 7), mat(c)), x, y, z, p || this.fijos); },
  choca(x, z, w, d, h) { Campamento.choca(x, (h || 2) / 2, z, w, h || 2, d); },
  // Une las bolitas de una pieza en una sola malla (menos trabajo para el teléfono)
  junta(g) {
    const pa = g.parent, p = g.position.clone(), r = g.rotation.clone(), s = g.scale.clone(); if (pa) pa.remove(g); g.position.set(0, 0, 0); g.rotation.set(0, 0, 0); g.scale.set(1, 1, 1);
    const c = Campamento.compacta(g); g.traverse(o => { if (o.isMesh && !o.material.map) { o.geometry.dispose(); o.material.dispose(); } }); g.clear(); c.children.slice().forEach(m => g.add(m)); g.position.copy(p); g.rotation.copy(r); g.scale.copy(s); if (pa) pa.add(g); return g;
  },
  gorrito(c, y, z, p, k) { const g = new THREE.Group(); g.position.set(0, y, z); p.add(g); put(cone(0.13, 0.32, c, 10), 0, 0.14, 0, g); put(sph(0.05, 0xffffff), 0, 0.32, 0, g); g.scale.setScalar(k || 1); return g; },

  /* --------------------------------------------------------- escenario */
  cielo(S) {
    const t = this.lienzo(16, 512, x => { const g = x.createLinearGradient(0, 0, 0, 512); [[0, '#070318'], [0.3, '#170a38'], [0.44, '#4a1a68'], [0.5, '#a83c86'], [0.525, '#f0788a'], [0.56, '#2a0f45'], [1, '#120726']].forEach(e => g.addColorStop(e[0], e[1])); x.fillStyle = g; x.fillRect(0, 0, 16, 512); });
    const d = new THREE.Mesh(new THREE.SphereGeometry(400, 24, 32), new THREE.MeshBasicMaterial({ map: t, side: THREE.BackSide, fog: false, depthWrite: false })); d.renderOrder = -5; d.userData.suelo = true; S.add(d);
    const n = 420, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) { const th = rand(0, 6.283), y = rand(0.12, 1), r = Math.sqrt(1 - y * y); a.set([380 * r * Math.cos(th), 380 * y, 380 * r * Math.sin(th)], i * 3); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(a, 3)); S.add(new THREE.Points(g, new THREE.PointsMaterial({ color: 0xfff1ff, size: 1.7, sizeAttenuation: false, fog: false, transparent: true, opacity: 0.85 })));
    const lu = put(new THREE.Mesh(new THREE.CircleGeometry(13, 32), glow(0xfff3dc, { fog: false })), 215, 190, -255, S); lu.lookAt(0, 0, 0); const br = GuatemalaWorldSync.brillo('rgba(255,214,230,0.5)', 90); br.position.copy(lu.position); S.add(br);
    // Los volcanes, con el de Fuego encendido
    const vt = this.lienzo(1024, 256, x => {
      const v = (cx, h, w, c) => { x.fillStyle = c; x.beginPath(); x.moveTo(cx - w, 256); x.quadraticCurveTo(cx - w * 0.22, 256 - h * 0.45, cx - 9, 256 - h); x.lineTo(cx + 9, 256 - h); x.quadraticCurveTo(cx + w * 0.22, 256 - h * 0.45, cx + w, 256); x.fill(); };
      const gl = x.createRadialGradient(640, 74, 2, 640, 74, 70); gl.addColorStop(0, 'rgba(255,140,70,.95)'); gl.addColorStop(1, 'rgba(255,80,60,0)'); x.fillStyle = gl; x.fillRect(560, 0, 160, 150);
      v(740, 196, 250, '#32164f'); v(640, 180, 230, '#2b1246'); v(300, 214, 300, '#241040');
      x.strokeStyle = '#ff8a45'; x.lineWidth = 4; x.beginPath(); x.moveTo(640, 78); x.quadraticCurveTo(652, 108, 646, 140); x.moveTo(638, 78); x.lineTo(628, 104); x.stroke();
    });
    put(new THREE.Mesh(new THREE.PlaneGeometry(420, 105), new THREE.MeshBasicMaterial({ map: vt, transparent: true, fog: false, depthWrite: false })), 0, 30, -330, S).renderOrder = -4;
    // La ciudad alrededor: ventanas prendidas porque nadie duerme esta noche
    const ven = this.lienzo(128, 256, x => { x.fillStyle = '#8d7fb8'; x.fillRect(0, 0, 128, 256); for (let i = 0; i < 6; i++) for (let j = 0; j < 14; j++) { const r = Math.random(); x.fillStyle = r < 0.42 ? ['#ffe0a0', '#ffd0ea', '#fff4d0', '#ffb87a'][Math.floor(r * 9.5) % 4] : '#594a86'; x.fillRect(8 + i * 20, 8 + j * 17.6, 12, 10); } });
    const N = 150, im = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial({ map: ven }), N), o = new THREE.Object3D(), c = new THREE.Color();
    for (let i = 0; i < N; i++) { const an = i / N * 6.283 + rand(-0.03, 0.03), r = i % 3 ? rand(75, 175) : rand(46, 72), h = i % 3 ? rand(24, 62) : rand(14, 25); o.position.set(Math.cos(an) * r, -34 + h / 2, Math.sin(an) * r); o.scale.set(rand(9, 17), h, rand(9, 17)); o.rotation.y = rand(-0.2, 0.2); o.updateMatrix(); im.setMatrixAt(i, o.matrix); im.setColorAt(i, c.setHSL(rand(0.72, 0.92), 0.45, rand(0.28, 0.5))); }
    im.frustumCulled = false; im.userData.suelo = true; S.add(im);
    const q = 600, b = new Float32Array(q * 3), bc = new Float32Array(q * 3); for (let i = 0; i < q; i++) { const an = rand(0, 6.283), r = rand(60, 300); b.set([Math.cos(an) * r, -33 + rand(0, 3), Math.sin(an) * r], i * 3); c.setHex([0xffc27a, 0xffe7b8, 0xff8ac4, 0x9fd8ff][i % 4]); bc.set([c.r, c.g, c.b], i * 3); }
    const bg = new THREE.BufferGeometry(); bg.setAttribute('position', new THREE.BufferAttribute(b, 3)); bg.setAttribute('color', new THREE.BufferAttribute(bc, 3)); S.add(new THREE.Points(bg, new THREE.PointsMaterial({ size: 1.6, vertexColors: true, fog: false })));
  },
  terraza() {
    const { HX, HZ } = this, F = this.fijos;
    const t = this.lienzo(256, 256, x => { for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) { x.fillStyle = (i + j) % 2 ? '#543768' : '#634178'; x.fillRect(i * 128, j * 128, 128, 128); x.fillStyle = 'rgba(255,190,230,.10)'; x.fillRect(i * 128 + 8, j * 128 + 8, 112, 112); } x.strokeStyle = '#a26fa8'; x.lineWidth = 2; x.strokeRect(0, 0, 128, 128); x.strokeRect(128, 128, 128, 128); });
    t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(10, 8.5);
    G.addBox(0, -0.5, 0, HX * 2, 1, HZ * 2, 0, { material: mat(0xffffff, { map: t }), checkpoint: new V3(0, 0, 11) }).mesh.userData.suelo = true;
    this.caja(0, -8, 0, HX * 2 + 0.6, 14, HZ * 2 + 0.6, 0x3a2352); Lugares.bordes(HX - 0.4, HZ - 0.4);
    // Baranda, filo de neón y jardineras rosadas y moradas
    [[0, -HZ, HX * 2, 0.16], [0, HZ, HX * 2, 0.16], [-HX, 0, 0.16, HZ * 2], [HX, 0, 0.16, HZ * 2]].forEach(([x, z, w, d], i) => { this.caja(x, 0.25, z, w + 0.3, 0.5, d + 0.3, 0x4a2c66); this.neon(x, 1.15, z, w, 0.07, d * 0.5, i % 2 ? 0xb98cff : 0xff7fc4); this.neon(x, 0.53, z, w, 0.04, d + 0.32, 0xff7fc4); });
    for (let i = 0; i <= 16; i++) { const u = -HX + i * HX / 8; [-HZ, HZ].forEach(z => this.caja(u, 0.8, z, 0.08, 0.75, 0.08, 0xe9d2ff)); }
    for (let i = 1; i < 14; i++) { const u = -HZ + i * HZ / 7; [-HX, HX].forEach(x => this.caja(x, 0.8, u, 0.08, 0.75, 0.08, 0xe9d2ff)); }
    const maceta = (x, z, w, d) => { this.caja(x, 0.32, z, w, 0.64, d, 0xf3dcee); const n = Math.round(Math.max(w, d) * 3.4); for (let i = 0; i < n; i++) { const a = rand(-0.44, 0.44) * w, b = rand(-0.44, 0.44) * d; this.bola(x + a, 0.72 + rand(0, 0.12), z + b, rand(0.13, 0.2), 0x3f8d63); this.bola(x + a + rand(-0.1, 0.1), 0.88 + rand(0, 0.2), z + b, rand(0.09, 0.15), [0xff7fbf, 0xc49bff, 0xffd1ec, 0xff5aa8][i % 4]); } this.choca(x, z, w, d, 0.9); };
    [[-18.9, 7, 1, 3.4], [-18.9, -1.6, 1, 2.6], [18.9, 7, 1, 2.6], [18.9, -1.6, 1, 2.6], [4.4, 16, 6, 1], [-11.4, 16, 4, 1], [12, 16, 4.6, 1], [-12.6, -15.7, 5, 1], [12.6, -15.7, 5, 1]].forEach(m => maceta(...m));
    // Globos amarrados en grupitos
    [[-7.9, -11.5], [7.9, -11.5], [-18.6, 13.2], [18.6, 14.6], [-18.7, -11.5], [18.7, -11.5]].forEach(([x, z], k) => { for (let i = 0; i < 7; i++) { const a = i * 2.4, r = 0.28 + (i % 3) * 0.28, y = 2.5 + (i % 4) * 0.42; const g = this.bola(x + Math.cos(a) * r, y, z + Math.sin(a) * r, 0.34, [0xff8fc8, 0xb98cff, 0xfff0f8, 0xffcf6a][(i + k) % 4]); g.scale.y = 1.18; this.caja(x + Math.cos(a) * r * 0.5, y / 2, z + Math.sin(a) * r * 0.5, 0.015, y, 0.015, 0xf5e6ff); } });
    // Camino de luz desde la entrada
    for (let i = 0; i < 7; i++) [-1.7, 1.7].forEach((x, k) => { this.cil(x, 0.14, 13.6 - i * 1.65, 0.1, 0.12, 0.28, 0xffffff); this.neon(x, 0.32, 13.6 - i * 1.65, 0.12, 0.1, 0.12, (i + k) % 2 ? 0xffb3dd : 0xffe0a0); });
  },
  escenario(S) {
    // Tarima, bocinas, pantalla gigante y su nombre en neón
    G.addBox(0, 0.3, -13.2, 14.4, 0.6, 5, 0x4b2a6b).mesh.userData.suelo = true; this.neon(0, 0.6, -10.68, 14.4, 0.08, 0.06, 0xff5fb0); this.neon(0, 0.12, -10.68, 14.4, 0.05, 0.06, 0xb98cff);
    this.caja(0, 4.35, -15.75, 12.4, 5.9, 0.4, 0x1c0f30); this.neon(0, 7.36, -15.6, 12.5, 0.09, 0.2, 0xff7fc4); this.neon(0, 1.36, -15.6, 12.5, 0.09, 0.2, 0xff7fc4); [-6.22, 6.22].forEach(x => this.neon(x, 4.36, -15.6, 0.09, 6, 0.2, 0xb98cff));
    this.pc = document.createElement('canvas'); this.pc.width = 768; this.pc.height = 360; this.pt = new THREE.CanvasTexture(this.pc); this.pt.minFilter = THREE.LinearFilter;
    put(new THREE.Mesh(new THREE.PlaneGeometry(12, 5.62), new THREE.MeshBasicMaterial({ map: this.pt, fog: false })), 0, 4.36, -15.52, S); this.pq = 0;
    this.dib = [0, 1, 2].map(i => { const d = (Save.data.ep1.drawings || [])[i] || (i === 2 ? Save.data.ep1.drawing : null); if (!d) return null; const im = new Image(); im.src = d; return im; }).filter(Boolean);
    const nom = this.nombre = this.letras(11, 2.4, 1024, this.T.letrero, '#ff3fa0', '#fff0fa'); put(nom, 0, 8.9, -15.5, S);
    [-6.6, 6.6].forEach(x => { for (let i = 0; i < 3; i++) { this.caja(x, 1.15 + i * 1.12, -13.6, 1.25, 1.05, 1, 0x241438); [0.26, -0.24].forEach((y, k) => { const c = this.cil(x, 1.15 + i * 1.12 + y, -13.09, k ? 0.3 : 0.15, k ? 0.3 : 0.15, 0.05, 0xd9a8ff); c.rotation.x = Math.PI / 2; const d = this.cil(x, 1.15 + i * 1.12 + y, -13.06, k ? 0.2 : 0.08, k ? 0.2 : 0.08, 0.05, 0x3a2352); d.rotation.x = Math.PI / 2; }); } });
    // Mesa del DJ
    this.caja(0, 1.15, -12.6, 3.6, 1.1, 1.1, 0x2c1746); this.neon(0, 1.71, -12.04, 3.6, 0.05, 0.05, 0x5fe6ff); this.caja(0, 1.73, -12.6, 3.7, 0.07, 1.2, 0x120a20);
    const dj = this.letras(2.6, 0.62, 512, 'DJ JACKET', '#ff5a3c', '#ffe9c4'); put(dj, 0, 1.2, -12.02, S);
    this.discos = [-0.95, 0.95].map(x => { const g = new THREE.Group(); put(new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.04, 24), mat(0x0c0812)), 0, 0, 0, g); put(new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.05, 16), glow(0xff5fb0)), 0, 0.005, 0, g); put(new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.05, 0.03), glow(0xffffff)), 0.2, 0.005, 0, g); return put(g, x, 1.79, -12.55, S); });
    for (let i = 0; i < 5; i++) this.neon(-0.3 + i * 0.15, 1.8, -12.5, 0.05, 0.05, 0.3, [0x5fe6ff, 0xff5fb0, 0xffd54a][i % 3]);
  },
  pista(S) {
    const n = 9, l = 1.16; this.lose = new THREE.InstancedMesh(new THREE.BoxGeometry(l * 0.94, 0.08, l * 0.94), new THREE.MeshBasicMaterial(), n * n); const o = new THREE.Object3D(), c = new THREE.Color();
    for (let i = 0; i < n * n; i++) { o.position.set((i % n - 4) * l, 0.05, -3.4 + (Math.floor(i / n) - 4) * l); o.updateMatrix(); this.lose.setMatrixAt(i, o.matrix); this.lose.setColorAt(i, c.setHex(0x8a4fd0)); }
    this.lose.frustumCulled = false; this.lose.userData.suelo = true; S.add(this.lose); this.caja(0, 0.03, -3.4, n * l + 0.3, 0.06, n * l + 0.3, 0xfff0fa); this.golpe = -1;
    // Bola de espejos y sus reflejos
    const b = this.disco = new THREE.Group(); put(new THREE.Mesh(new THREE.IcosahedronGeometry(0.95, 3), new THREE.MeshPhongMaterial({ color: 0xf0dcff, emissive: 0x5a3f7a, specular: 0xffffff, shininess: 90, flatShading: true })), 0, 0, 0, b); put(b, 0, 7.2, -3.4, S); this.hiloD = put(box(0.05, 3, 0.05, 0xd9c2ff), 0, 9.6, -3.4, S);
    [-8.4, 8.4].forEach(x => this.cil(x, 5.55, -3.4, 0.09, 0.12, 11.1, 0xe9d2ff)); this.caja(0, 11.05, -3.4, 16.9, 0.14, 0.14, 0xe9d2ff);
    this.haces = [0xff4fa8, 0x5fe6ff, 0xffd54a, 0xb06bff, 0xff7fc4, 0x7dffb8].map((c2, i) => { const g = new THREE.Group(), m = new THREE.Mesh(new THREE.ConeGeometry(0.75, 9, 14, 1, true), new THREE.MeshBasicMaterial({ color: c2, transparent: true, opacity: 0.085, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false })); m.position.y = -4.5; g.add(m); g.position.set(0, 7.2, -3.4); g.userData.a = i / 6 * 6.283; S.add(g); return g; });
    const z = this.motas = new THREE.InstancedMesh(new THREE.CircleGeometry(0.2, 8), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.34, blending: THREE.AdditiveBlending, depthWrite: false }), 64); for (let i = 0; i < 64; i++) z.setColorAt(i, c.setHex([0xff9ad5, 0xffffff, 0x9fe8ff, 0xffe08a][i % 4])); z.frustumCulled = false; z.userData.suelo = true; S.add(z);
  },
  foquitos(S) {
    const P = [[-19.4, -10], [-19.4, 0], [-19.4, 9], [-12, 16.4], [-4.6, 16.4], [4.6, 16.4], [12, 16.4], [19.4, 9], [19.4, 0], [19.4, -10]]; P.forEach(([x, z]) => this.cil(x, 2.5, z, 0.06, 0.08, 5, 0xf0dcff));
    const T = P.slice(1).map((b, i) => [P[i], b]).concat([[[-19.4, 0], [-8.4, -3.4, 7]], [[19.4, 0], [8.4, -3.4, 7]], [[-12, 16.4], [-8.4, -3.4, 8]], [[12, 16.4], [8.4, -3.4, 8]], [[-19.4, 9], [-4.6, 16.4]], [[19.4, 9], [4.6, 16.4]]]), L = [[], []];
    T.forEach(([a, b], k) => { const d = Math.hypot(a[0] - b[0], a[1] - b[1]), n = Math.round(d / 0.95); for (let i = 1; i < n; i++) { const u = i / n; L[(i + k) % 2].push([lerp(a[0], b[0], u), lerp(a[2] || 4.9, b[2] || 4.9, u) - Math.sin(u * Math.PI) * d * 0.075, lerp(a[1], b[1], u)]); } });
    const o = new THREE.Object3D(); this.focos = L.map((A, k) => { const m = new THREE.InstancedMesh(new THREE.SphereGeometry(0.1, 7, 5), new THREE.MeshBasicMaterial({ color: k ? 0xffd9a0 : 0xffa8dc, fog: false }), A.length); A.forEach((p, i) => { o.position.set(...p); o.updateMatrix(); m.setMatrixAt(i, o.matrix); }); m.frustumCulled = false; m.userData.suelo = true; S.add(m); return m; });
    const cn = 200, ca = new Float32Array(cn * 3), cc = new Float32Array(cn * 3), pal = [[1, 0.42, 0.72], [1, 0.84, 0.4], [0.75, 0.55, 1], [1, 0.9, 0.97]];
    for (let i = 0; i < cn; i++) { ca.set([rand(-19, 19), rand(0, 14), rand(-16, 16)], i * 3); cc.set(pal[i % 4], i * 3); }
    const cg = new THREE.BufferGeometry(); cg.setAttribute('position', new THREE.BufferAttribute(ca, 3)); cg.setAttribute('color', new THREE.BufferAttribute(cc, 3)); this.conf = new THREE.Points(cg, new THREE.PointsMaterial({ size: 0.13, vertexColors: true })); this.conf.frustumCulled = false; S.add(this.conf);
  },

  /* --------------------------------------------------------- invitados */
  // Cabeza de gallo de bolitas, para el DJ y para la máscara del tocador
  gallo() {
    const g = new THREE.Group(), B = (x, y, z, a, b, c, col) => { const m = sph(1, col); m.scale.set(a, b, c); return put(m, x, y, z, g); };
    B(0, 0, 0, 0.27, 0.3, 0.26, 0xfff3e2);
    [-1, 1].forEach(s => { B(s * 0.13, 0.05, 0.19, 0.1, 0.1, 0.07, 0x5a1a1c); B(s * 0.13, 0.05, 0.225, 0.075, 0.075, 0.05, 0xffb324); B(s * 0.125, 0.05, 0.27, 0.032, 0.038, 0.02, 0x140c10); const c = B(s * 0.13, 0.135, 0.2, 0.12, 0.035, 0.08, 0xfff3e2); c.rotation.z = -s * 0.3; B(s * 0.05, -0.18, 0.22, 0.05, 0.11, 0.045, 0xc81a24); });
    for (let i = 0; i < 5; i++) B(0, 0.29 + 0.05 * Math.sin(i * 0.87), 0.17 - i * 0.09, 0.045, 0.12, 0.07, 0xe02530);
    const p = put(cone(0.11, 0.27, 0xffad22, 6), 0, -0.05, 0.34, g); p.rotation.x = Math.PI / 2 + 0.12; return this.junta(g);
  },
  persona(piel, ropa, pelo, pant) {
    const g = new THREE.Group(), P = {}; put(box(0.7, 0.72, 0.38, ropa), 0, 1.02, 0, g); const cab = P.cab = new THREE.Group(); put(cab, 0, 1.4, 0, g);
    put(box(0.46, 0.48, 0.46, piel), 0, 0.27, 0, cab); if (pelo != null) { put(box(0.52, 0.2, 0.52, pelo), 0, 0.5, -0.01, cab); put(box(0.52, 0.42, 0.14, pelo), 0, 0.32, -0.22, cab); [-0.11, 0.11].forEach(x => put(new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.09, 0.02), glow(0x22131c)), x, 0.3, 0.235, cab)); put(new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.04, 0.02), glow(0x8a3040)), 0, 0.16, 0.235, cab); }
    const M = (n, x, y, l, c, c2) => { const h = P[n] = new THREE.Group(); put(h, x, y, 0, g); put(box(0.22, l, 0.24, c), 0, -l / 2, 0, h); put(box(0.21, 0.15, 0.23, c2), 0, -l - 0.05, 0, h); };
    M('bi', -0.48, 1.34, 0.52, ropa, piel); M('bd', 0.48, 1.34, 0.52, ropa, piel); M('pi', -0.19, 0.68, 0.54, pant, 0xfff4fa); M('pd', 0.19, 0.68, 0.54, pant, 0xfff4fa); g.userData.P = P; return g;
  },
  invitados(S) {
    // DJ: Jacket pidió la noche libre
    const j = this.jacket = this.persona(0xf0c9a8, 0xa81f33, null, 0x33476e), P = j.userData.P; P.cab.children[0].visible = false; const ga = this.gallo(); ga.position.y = 0.3; ga.scale.setScalar(1.12); P.cab.add(ga); [P.bi, P.bd].forEach(b => { b.children[0].material = mat(0xfff0dc); });
    put(new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.24, 0.01), new THREE.MeshBasicMaterial({ map: this.lienzo(64, 64, x => { x.fillStyle = '#a81f33'; x.fillRect(0, 0, 64, 64); x.fillStyle = '#ffd9a0'; x.font = 'bold 60px Impact,Arial'; x.textAlign = 'center'; x.fillText('B', 32, 54); }) })), -0.18, 1.12, 0.2, j); this.neon(0, 1.02, 0.2, 0.03, 0.7, 0.01, 0xffe9c4, j); this.gorrito(0xffd54a, 0.62, -0.16, P.cab, 0.9); j.position.set(0, 0.6, -13.6); S.add(j); this.nombreSobre('DJ Jacket', j, 2.5, 0.34);
    // El equipo de la Terminal también vino
    [['Leo', 0xe2b08c, 0xe8a23a, 0x2a1c18, 0x3a4a6a, -4.1, -5.6], ['Inés', 0xc98d68, 0x8a5fd6, 0x3a1a22, 0x2a2a40, 4.2, -5.4], ['Sol', 0xf2c9a4, 0x2fae9a, 0xe0a13c, 0x4a3a5a, 3.4, -0.6]].forEach(([n, a, b, c, d, x, z], i) => { const g = this.persona(a, b, c, d); this.gorrito([0xff4fa3, 0xffd54a, 0x22e0ff][i], 0.6, 0, g.userData.P.cab); g.position.set(x, 0.09, z); g.rotation.y = Math.atan2(-x, -3.4 - z) * 0.6; S.add(g); this.nombreSobre(n, g, 2.55, 0.34); this.bailan.push({ g, ph: i * 1.7, y: 0.09, r: g.rotation.y, x, z }); });
    // Los enanos con gorrito, al frente de la tarima
    (CONFIG.GATOS_ENANOS || []).filter(d => !['Apolo', 'Michi'].includes(d.nombre)).slice(0, 4).forEach((d, i, A) => { const g = Lugares.gatito(d), x = [-3.4, 3.3, -4.9, 4.8][i]; g.position.set(x, 0.6, -11.1); this.gorrito([0xff4fa3, 0x22e0ff, 0xffd54a][i % 3], 0.92, 0.3, g.userData.body); S.add(g); this.nombreSobre(d.nombre, g, 1.6, 0.32); this.anima.push((dt, t) => { g.position.y = 0.6 + Math.abs(Math.sin(this.pulso * Math.PI + i)) * 0.24; g.rotation.y = Math.sin(this.pulso * Math.PI / 2 + i) * 0.35; g.userData.tail.rotation.z = Math.sin(t * 5 + i) * 0.6; }); });
    // La cuadrilla del campamento llega cuando termina de cargar
    this.rugby = []; const esc = S;
    GatoRugby.cargar().then(() => { if (G.scene !== esc) return; [[-3.9, -1.1, 0xff7fc4], [0, -6.9, 0xffd54a], [-1.9, -5.3, 0xb98cff]].forEach(([x, z, c], i) => { const g = GatoRugby.crear('fiesta', c); if (!g) return; g.position.set(x, 0.09, z); g.rotation.y = i * 2.1; esc.add(g); this.rugby.push(g); }); }).catch(() => { });
  },
  nombreSobre(n, g, y, k) { const s = G.textSprite(n, k || 0.36, '#ffffff'); s.position.y = y; g.add(s); return s; },

  /* ----------------------------------------------------------- medidor */
  pct() { return this.est.d.length * 10; },
  hud() {
    const p = this.pct(), f = Object.keys(this.T.detalles).filter(k => !this.est.d.includes(k));
    UI.top(`<span class="fiesta-medidor">Te conocemos <i><b style="width:${p}%"></b></i> ${p} %</span>`);
    if (this.cofre) { UI.hint(Save.data.ep2.giftOpened || this.abierto ? 'La fiesta sigue. Quédate lo que quieras 🎆' : 'Abre el Cofre Dorado en la pista 🏆'); return; }
    const pl = G.player ? G.player.pos : { x: 0, z: 11 }, d = k => Math.hypot(this.SITIOS[k][0] - pl.x, this.SITIOS[k][1] - pl.z); f.sort((a, b) => d(a) - d(b));
    UI.hint(f.length ? 'Te falta: ' + f.slice(0, 2).map(k => this.T.detalles[k].icono + ' ' + this.T.detalles[k].n).join(' · ') + (f.length > 2 ? ` y ${f.length - 2} más` : '') : '¡Ya casi son las doce!');
  },
  // Un detalle suyo encontrado
  halla(id) {
    if (this.est.d.includes(id)) return; this.est.d.push(id); this.guarda(); this.hud(); const D = this.T.detalles[id], A = this.anillos[id]; if (A) A.listo = true;
    Sfx.unlock(); if (G.player) G.puff('💜', G.player.pos.clone().add(new V3(0, 1.9, 0)), 6, 0.45);
    document.querySelectorAll('.fiesta-dato').forEach(e => e.remove());
    const e = document.createElement('div'); e.className = 'fiesta-capa fiesta-dato'; e.setAttribute('role', 'status'); e.innerHTML = `<b>+10 %</b><span>${esc(D.dato)}</span>`; document.body.append(e); setTimeout(() => e.remove(), 5200); this.espera = 3.4;
  },

  /* ------------------------------------------------------------ música */
  // Marimba con bombo: suena a fiesta de aquí. Compuesta para el juego.
  musica(t, i, mus) {
    const d = 0.128, k = i % 16, c = Math.floor(i / 16) % 8, R = [45, 41, 48, 43, 45, 41, 50, 52][c], menor = [1, 0, 0, 0, 1, 0, 1, 0][c], A = [0, menor ? 3 : 4, 7, 12, menor ? 15 : 16, 12, 7, menor ? 3 : 4];
    if (!this.m) this.ref = { t, i };
    const bajo = [1, 0, 0, 1, 0, 0, 1, 0, 0, 0, 1, 0, 0, 1, 0, 0][k]; if (bajo) Sfx.tone(mf(R), d * 1.8, 'triangle', 0.2, t, mus);
    if (k % 4 === 0) Sfx.tone(125, 0.14, 'sine', 0.42, t, mus, 42); if (k % 8 === 4) { Sfx.noise(0.11, 0.11, t, 1700, 'bandpass', mus); } if (k % 4 === 2) Sfx.noise(0.045, 0.05, t, 8000, 'highpass', mus);
    const toca = (n, v) => { Sfx.tone(mf(n), 0.3, 'sine', v, t, mus); Sfx.tone(mf(n + 24), 0.07, 'sine', v * 0.35, t, mus); };
    if ([0, 3, 6, 8, 11, 14].includes(k)) toca(R + 24 + A[(k + c * 3) % 8], 0.085);
    const MEL = [[76, 0, 0, 74, 0, 0, 72, 0, 69, 0, 72, 0, 74, 0, 0, 0], [72, 0, 0, 74, 0, 0, 77, 0, 76, 0, 74, 0, 72, 0, 0, 0], [76, 0, 0, 79, 0, 0, 76, 0, 84, 0, 79, 0, 76, 0, 0, 0], [74, 0, 0, 71, 0, 0, 74, 0, 79, 0, 74, 0, 71, 0, 74, 0]], n = Math.floor(i / 16) % 16 > 3 ? MEL[c % 4][k] : 0;
    if (n) toca(n, 0.15); return d;
  },

  /* ------------------------------------------------------------ cuadro */
  update(dt) {
    const t = G.time, p = G.player; this.pulso = t / 0.512; const P = this.pulso;
    if (this.m) {
      // En las doce, su mascota mira el cielo a su lado sin tapar la vista
      const f = this.follower, k = Math.min(1, dt * 4); f.pos.x = lerp(f.pos.x, -2.3, k); f.pos.z = lerp(f.pos.z, -1, k); f.pos.y = 0.09; f.grp.position.set(f.pos.x, 0.09 + Math.abs(Math.sin(P * Math.PI)) * 0.18, f.pos.z); f.grp.rotation.y = Math.PI + 0.3;
    } else updateFollower(this.follower, dt);
    // La bola sube y deja libre el cielo cuando empiezan los fuegos
    { const arriba = this.m && this.m.t > 13.4; this.disco.position.y = lerp(this.disco.position.y, arriba ? 34 : 7.2, Math.min(1, dt * (arriba ? 1.6 : 3))); this.hiloD.visible = !arriba && this.disco.position.y < 8; this.haces.forEach(h => { h.visible = this.hiloD.visible; }); }
    if (this.greet > 0 && (this.greet -= dt) <= 0) { this.follower.k = 4; G.puff('💖', this.follower.grp.position.clone().add(new V3(0, 1.6, 0)), 6, 0.7); Sfx.love(); }
    if (p && this._av !== p.group) { this._av = p.group; if (this.est.look) this.ponLook(this.est.look); }
    this.bailan.forEach((b, i) => this.baila(b, P, t));
    { const Q = this.jacket.userData.P; this.jacket.position.y = 1.05 + Math.abs(Math.sin(P * Math.PI)) * 0.05; Q.cab.rotation.x = Math.sin(P * Math.PI * 2) * 0.16; Q.cab.rotation.y = Math.sin(P * 0.4) * 0.3; const arriba = Math.sin(P * Math.PI / 8) > 0.35; Q.bd.rotation.x = arriba ? -2.7 + Math.sin(P * Math.PI * 2) * 0.25 : -1.05 + Math.sin(t * 9) * 0.12; Q.bi.rotation.x = -1.05 + Math.sin(t * 7) * 0.12; }
    this.rugby.forEach((g, i) => { GatoRugby.animar(g, dt, 0, Math.floor(P / 8 + i) % 3 ? 'festeja' : 'saluda'); g.rotation.y += dt * (i % 2 ? 0.9 : -0.7); });
    this.discos.forEach(d => { d.rotation.y += dt * 3.4; }); this.disco.rotation.y += dt * 0.7;
    this.haces.forEach((h, i) => { const a = h.userData.a + t * 0.45; h.rotation.set(Math.sin(a) * 0.62, 0, Math.cos(a * 1.3 + i) * 0.62); });
    const c = this._c || (this._c = new THREE.Color()), o = this._o || (this._o = new THREE.Object3D()), g = Math.floor(P * 2);
    if (g !== this.golpe) { this.golpe = g; for (let i = 0; i < 81; i++) { const x = i % 9 - 4, z = Math.floor(i / 9) - 4, r = Math.floor(P / 8) % 3, v = r === 0 ? (Math.abs(x) + Math.abs(z) + g) % 4 : r === 1 ? (x + z + g + 80) % 4 : Math.floor(Math.hypot(x, z) + 80 - g) % 4; this.lose.setColorAt(i, c.setHex([0xff5fb0, 0x8a4fd0, 0xffc4e6, 0x5a2f9a][(v + 4) % 4])); } this.lose.instanceColor.needsUpdate = true; this.focos.forEach((f, k) => f.material.color.setHex((g + k) % 2 ? 0xffe2b0 : k ? 0xd98a50 : 0xff8fd0)); }
    for (let i = 0; i < 64; i++) { const a = i * 2.399 + t * 0.35, r = 1.5 + (i * 7.3 % 13); o.position.set(Math.cos(a) * r, 0.1, -3.4 + Math.sin(a) * r * 0.9); o.rotation.set(-Math.PI / 2, 0, 0); o.scale.setScalar(Math.abs(o.position.z) > 16.5 ? 0 : 0.7 + (i % 3) * 0.3); if (o.position.z < -10.6) o.position.y = 0.64; o.updateMatrix(); this.motas.setMatrixAt(i, o.matrix); } this.motas.instanceMatrix.needsUpdate = true;
    this.L[0].intensity = 1 + 0.35 * Math.sin(P * Math.PI); this.L[1].intensity = 1 + 0.35 * Math.cos(P * Math.PI); this.nombre.material.opacity = Math.sin(t * 31) > 0.985 ? 0.5 : 1;
    const ca = this.conf.geometry.attributes.position.array, cae = this.m && this.m.t > 15 ? 2.4 : 0.8; for (let i = 0; i < ca.length; i += 3) { ca[i + 1] -= dt * cae * (0.8 + (i % 7) * 0.12); ca[i] += Math.sin(t * 2 + i) * dt * 0.4; if (ca[i + 1] < 0.05) ca[i + 1] = 14; } this.conf.geometry.attributes.position.needsUpdate = true;
    if ((this.pq -= dt) <= 0) { this.pq = 0.16; this.pantalla(t, P); }
    this.anima.forEach(f => f(dt, t, p)); this.anillosU(dt, t); this.formasU(dt);
    if (this.cofre) { const K = this.cofre; K.tapa.rotation.x = lerp(K.tapa.rotation.x, K.abre ? -1.9 : 0, Math.min(1, dt * 4)); K.sube = Math.min(1, K.sube + dt * 0.7); K.g.position.y = 0.09 + (1 - K.sube) ** 2 * 7; K.rot.position.y = 3 + Math.sin(t * 2) * 0.12; }
    // Cohetes de los vecinos: poquitos antes de las doce, muchos después
    if ((this.fw -= dt) <= 0) { const m = this.m && this.m.t > 15, tras = this.est.doce; this.fw = m ? rand(0.16, 0.42) : tras ? rand(0.5, 1.5) : rand(1.6, 3.6); const a = rand(-1.15, 1.15) - (m ? 0 : G.cam.yaw), r = rand(60, 100); G.firework(new V3(Math.sin(a) * r, rand(16, 46), -Math.cos(a) * r), [0xff4fa3, 0xffd54a, 0x7fe8ff, 0xb98cff, 0xffa8dc, 0xff7043][Math.floor(rand(0, 6))]); if (Math.random() < (m ? 0.5 : 0.35)) Sfx.firework(); }
    if ((this._hudT = (this._hudT || 0) - dt) <= 0) { this._hudT = 0.7; if (!this.m) this.hud(); }
    // Con los diez detalles, suenan las doce
    if (this.pct() >= 100 && !this.est.doce && !this.m && !G.busy) { this.espera = (this.espera || 0) - dt; if (this.espera <= 0) this.medianoche(); }
    if (this.m) this.doce(dt);
  },
  baila(b, P, t) {
    const Q = b.g.userData.P, w = P * Math.PI + b.ph, paso = Math.floor(P / 8 + b.ph) % 3; b.g.position.y = b.y + Math.abs(Math.sin(w)) * 0.13; b.g.rotation.y = b.r + Math.sin(w / 2) * 0.35; b.g.rotation.z = Math.sin(w) * 0.05;
    Q.pi.rotation.x = Math.sin(w) * 0.45; Q.pd.rotation.x = -Math.sin(w) * 0.45; Q.cab.rotation.z = Math.sin(w) * 0.12;
    if (paso === 0) { Q.bi.rotation.set(-2.7 + Math.sin(w * 2) * 0.25, 0, -0.25); Q.bd.rotation.set(-2.7 - Math.sin(w * 2) * 0.25, 0, 0.25); }
    else if (paso === 1) { Q.bi.rotation.set(-1.4 + Math.sin(w) * 0.6, 0, 0); Q.bd.rotation.set(-1.4 - Math.sin(w) * 0.6, 0, 0); }
    else { Q.bi.rotation.set(0, 0, -1.3 - Math.sin(w) * 0.5); Q.bd.rotation.set(0, 0, 1.3 - Math.sin(w) * 0.5); }
  },
  // Pantalla gigante: sus dibujos, la hora y la música
  pantalla(t, P) {
    const x = this.pc.getContext('2d'), W = 768, H = 360, m = this.m, g = x.createLinearGradient(0, 0, W, H), u = 0.5 + 0.5 * Math.sin(t * 0.7); g.addColorStop(0, `hsl(${318 + u * 20},75%,38%)`); g.addColorStop(1, `hsl(${262 + u * 16},65%,32%)`); x.fillStyle = g; x.fillRect(0, 0, W, H); x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#fff';
    const T = (s, y, k, c) => { let z = k; const f = n => `900 ${n}px "Trebuchet MS",system-ui,sans-serif`; x.font = f(z); while (x.measureText(s).width > W * 0.92 && z > 14) { z *= 0.93; x.font = f(z); } x.fillStyle = c || '#fff'; x.fillText(s, W / 2, y); }, an = CONFIG.FECHA_EP2.getFullYear() + 1;
    for (let i = 0; i < 32; i++) { const h = (0.25 + 0.75 * Math.abs(Math.sin(P * Math.PI + i * 0.9) * Math.sin(i * 1.7 + t * 2.1))) * 92; x.fillStyle = i % 2 ? 'rgba(255,190,230,.5)' : 'rgba(200,160,255,.5)'; x.fillRect(i * 24 + 3, H - h, 18, h); }
    if (m && m.t < 15) { T(m.n ? String(m.n) : 'Ya casi', H * 0.5, m.n ? 270 : 130); this.pt.needsUpdate = true; return; }
    if (m || this.est.doce && Math.floor(t / 6) % 3 === 0) { T('¡Feliz ' + an + '!', H * 0.32, 120, '#fff2b8'); T(this.T.alFinal, H * 0.6, 46); this.pt.needsUpdate = true; return; }
    const n = this.dib.length, k = Math.floor(t / 6) % (n + 2), im = this.dib[k];
    if (k < n && im && im.naturalWidth) { x.fillStyle = '#ffd98a'; x.fillRect(W / 2 - 158, 12, 316, 316); x.drawImage(im, W / 2 - 150, 20, 300, 300); x.save(); x.translate(110, 180); x.rotate(-0.12); x.font = '900 34px "Trebuchet MS",sans-serif'; x.fillStyle = '#fff'; x.fillText('Arte de', 0, -20); x.fillText(this.T.letrero, 0, 20); x.restore(); }
    else if (k === n) { T(this.est.doce ? '00:0' + Math.min(9, 1 + Math.floor(t / 60)) : '23:' + (50 + Math.min(9, this.est.d.length)), H * 0.42, 170); T(this.T.lugar, H * 0.73, 38); }
    else { T('Te conocemos', H * 0.27, 56); T(this.pct() + ' %', H * 0.58, 170, '#fff2b8'); }
    this.pt.needsUpdate = true;
  },

  /* ------------------------------------------------------- las doce */
  medianoche() {
    this.m = { t: 0, n: 0, uvas: 0, hechas: 0, vio: 0 }; G.busy = true; Input.reset(); UI.hint(''); UI.top(''); G.teleport(0, 0.1, 0.4); G.player.yaw = Math.PI; G.player.vel.set(0, 0, 0); if (this.follower) this.follower.pos.set(1.4, 0, 1.2); Sfx.setMusic(null);
    const e = document.createElement('div'); e.className = 'fiesta-capa'; e.id = 'fiesta-doce'; e.innerHTML = '<div id="fd-n" aria-live="assertive"></div><p id="fd-t">Doce campanadas. Doce uvas. Doce deseos.</p><button id="fd-uva" class="btn" hidden>🍇 Comer una uva <b>0 / 12</b></button><button id="fd-salta">Saltar</button><i id="fd-luz"></i>'; document.body.append(e);
    $('#fd-uva').addEventListener('pointerdown', ev => { ev.preventDefault(); this.uva(); }); $('#fd-uva').addEventListener('click', ev => { if (!ev.detail) this.uva(); }); $('#fd-salta').onclick = () => this.finDoce();
    const C = new V3(), Q = new V3(), a = new V3(), b = new V3(); let ini = null;
    G.cam.override = cam => {
      const T = this.m ? this.m.t : 0, s = u => { u = clamp(u, 0, 1); return u * u * (3 - 2 * u); }; if (!ini) ini = { p: cam.position.clone(), l: cam.position.clone().add(cam.getWorldDirection(new V3()).multiplyScalar(12)) };
      // De la pista al cielo, sobre su hombro
      const k = s(T / 3), u = s((T - 14.6) / 1.8), f = s((T - 40) / 3.5); a.set(2.2 - T * 0.05, 2.5, 7.4 - T * 0.06); b.set(0, 3.2, -9); C.lerpVectors(ini.p, a, k); Q.lerpVectors(ini.l, b, k);
      a.set(Math.sin(T * 0.1) * 1.2, 1.25, 7.4); b.set(0, 19.5, -30); C.lerp(a, u); Q.lerp(b, u); a.set(0, 3.6, 8.6); b.set(0, 2, -4); C.lerp(a, f); Q.lerp(b, f); cam.position.copy(C); cam.lookAt(Q);
    };
  },
  uva() {
    const m = this.m; if (!m || m.uvas >= 12 || m.t < 3) return; m.uvas++; Sfx.nom(); $('#fd-uva b').textContent = m.uvas + ' / 12'; G.puff('🍇', G.player.pos.clone().add(new V3(0, 1.8, 0)), 1, 0.4); if (m.uvas === 12) { $('#fd-uva').disabled = true; $('#fd-uva').firstChild.textContent = '¡Doce deseos! '; }
  },
  SHOW: [[15.3, 'año'], [18.6, 'corazon'], [21.6, 'gato'], [25, 'nombre'], [28.6, 'pata'], [31.4, 'corazon2'], [34.4, 'cien']],
  doce(dt) {
    const m = this.m; m.t += dt; const n = m.t < 3 ? 0 : m.t < 15 ? 12 - Math.floor(m.t - 3) : 0; G.busy = true;
    if (n && n !== m.n) { const e = $('#fd-n'); e.textContent = n; e.classList.remove('pum'); void e.offsetWidth; e.classList.add('pum'); $('#fd-uva').hidden = false;[523, 1046, 1318, 1571].forEach((f, i) => Sfx.tone(f * 0.5, 1.6, 'sine', 0.16 / (i + 1))); Sfx.tone(110, 0.2, 'sine', 0.3, 0, null, 50); G.puff('✨', new V3(rand(-4, 4), 2, -4), 3, 0.5); }
    m.n = n;
    if (m.t >= 15 && !m.vio) { m.vio = 1; const an = CONFIG.FECHA_EP2.getFullYear() + 1; $('#fd-n').textContent = ''; $('#fd-uva').hidden = true; $('#fd-t').textContent = '¡Feliz ' + an + ', Daniela!'; $('#fiesta-doce').classList.add('ya'); this.est.doce = true; this.guarda(); Sfx.boom ? Sfx.boom() : Sfx.firework(); Sfx.fanfare(); Sfx.setMusic('fiesta'); }
    this.SHOW.forEach(([s, q], i) => { if (m.t >= s && m.hechas <= i) { m.hechas = i + 1; this.forma(q); Sfx.firework(); } });
    if (m.t > 34.6 && m.vio === 1) { m.vio = 2; $('#fd-t').textContent = this.T.alFinal + '.'; }
    if (m.t > 38.6 && !this.cofre) this.ponCofre(); if (m.t > 43.6) this.finDoce();
  },
  finDoce() {
    if (!this.m) return; this.m = null; document.getElementById('fiesta-doce')?.remove(); G.cam.override = null; G.cam.yaw = 0; G.cam.pitch = 0.3; G.busy = false; if (!this.est.doce) { this.est.doce = true; this.guarda(); } Sfx.setMusic('fiesta'); if (!this.cofre) this.ponCofre(); this.hud();
  },
  // Fuegos que dibujan: se leen los puntos de una figura y las chispas viajan hasta ahí
  puntos(que) {
    const C = this._pts || (this._pts = {}); if (C[que]) return C[que]; const W = 240, H = 110, c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d'); x.fillStyle = '#fff'; x.strokeStyle = '#fff'; x.lineWidth = 5; x.lineJoin = 'round'; x.textAlign = 'center'; x.textBaseline = 'middle';
    const T = s => { let k = 92; const f = () => { x.font = `900 ${k}px "Trebuchet MS",system-ui,sans-serif`; }; f(); while (x.measureText(s).width > W * 0.96) { k *= 0.95; f(); } x.fillText(s, W / 2, H / 2 + 3); }, e = (a, b, r, s) => { x.beginPath(); x.ellipse(a, b, r, s, 0, 0, 7); x.fill(); };
    if (que === 'año') T(String(CONFIG.FECHA_EP2.getFullYear() + 1)); else if (que === 'nombre') T(this.T.letrero); else if (que === 'cien') T('100 %');
    else if (que === 'gato') { x.beginPath(); x.moveTo(72, 44); x.lineTo(76, 8); x.lineTo(103, 25); x.quadraticCurveTo(120, 21, 137, 25); x.lineTo(164, 8); x.lineTo(168, 44); x.quadraticCurveTo(178, 100, 120, 102); x.quadraticCurveTo(62, 100, 72, 44); x.stroke(); e(100, 58, 5, 7); e(140, 58, 5, 7); e(120, 74, 5, 3.5); x.lineWidth = 3; x.beginPath(); x.moveTo(108, 84); x.quadraticCurveTo(114, 90, 120, 80); x.quadraticCurveTo(126, 90, 132, 84);[-1, 1].forEach(s => { x.moveTo(120 + s * 34, 74); x.lineTo(120 + s * 66, 68); x.moveTo(120 + s * 34, 80); x.lineTo(120 + s * 66, 84); }); x.stroke(); }
    else if (que === 'pata') { e(120, 74, 27, 23); e(84, 48, 10, 14); e(107, 29, 10, 15); e(133, 29, 10, 15); e(156, 48, 10, 14); }
    else Campamento.corazon(x, 120, 54, 46, '#fff');
    const d = x.getImageData(0, 0, W, H).data, A = []; for (let j = 0; j < H; j += 1) for (let i = 0; i < W; i += 1) if (d[(j * W + i) * 4 + 3] > 128) A.push([(i - W / 2) / W, (H / 2 - j) / W]);
    for (let i = A.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [A[i], A[j]] = [A[j], A[i]]; } return C[que] = A.slice(0, 760);
  },
  forma(que) {
    const A = this.puntos(que), n = A.length, ancho = Math.min(88, 88 * Math.max(0.42, G.camera.aspect / 1.3)), a = new Float32Array(n * 3), cc = new Float32Array(n * 3), c = new THREE.Color(), pal = { año: [0xffd54a, 0xfff2b8], corazon: [0xff4fa8, 0xffa8dc], corazon2: [0xb98cff, 0xffa8dc], gato: [0xffe9c4, 0xffb3dd], nombre: [0xff6fbf, 0xffffff], pata: [0xb98cff, 0xe9d2ff], cien: [0xffd54a, 0xff8fcf] }[que];
    for (let i = 0; i < n; i++) { c.setHex(pal[i % 3 ? 0 : 1]); cc.set([c.r, c.g, c.b], i * 3); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(a, 3)); g.setAttribute('color', new THREE.BufferAttribute(cc, 3));
    const br = this._bt || (this._bt = GuatemalaWorldSync.brillo('rgba(255,255,255,0.6)', 1).material.map); br._keep = true; const p = new THREE.Points(g, new THREE.PointsMaterial({ map: br, size: 1.5, vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })); p.frustumCulled = false; this.S.add(p); this.formas.push({ p, A, w: ancho, t: 0, r: A.map(() => [Math.random(), Math.random() - 0.5]) });
  },
  formasU(dt) {
    for (let j = this.formas.length - 1; j >= 0; j--) {
      const f = this.formas[j]; f.t += dt; const k = 1 - Math.pow(1 - clamp(f.t / 0.75, 0, 1), 3), c = Math.max(0, f.t - 2.3), a = f.p.geometry.attributes.position.array; f.A.forEach(([x, y], i) => { const r = f.r[i]; a[i * 3] = x * f.w * k + r[1] * c * 3; a[i * 3 + 1] = 47 + y * f.w * k - c * c * (1.5 + r[0] * 4); a[i * 3 + 2] = -62 + r[1]; });
      f.p.geometry.attributes.position.needsUpdate = true; f.p.material.opacity = clamp(1 - c / 1.3, 0, 1) * (0.82 + 0.18 * Math.sin(f.t * 34)); if (f.t > 3.7) { this.S.remove(f.p); f.p.geometry.dispose(); f.p.material.dispose(); this.formas.splice(j, 1); }
    }
  },

  /* ------------------------------------------------------------- cofre */
  ponCofre() {
    if (this.cofre) return; const g = new THREE.Group(), oro = { emissive: 0x6b4a00 }; put(box(2.4, 1.2, 1.6, 0xffc107, oro), 0, 0.6, 0, g);[-0.9, 0.9].forEach(x => put(box(0.22, 1.24, 1.66, 0xff7fbf), x, 0.6, 0, g)); const tapa = new THREE.Group(); tapa.position.set(0, 1.2, -0.8); g.add(tapa); put(box(2.4, 0.5, 1.6, 0xffd54a, oro), 0, 0.25, 0.8, tapa);[-0.9, 0.9].forEach(x => put(box(0.22, 0.54, 1.66, 0xff7fbf), x, 0.25, 0.8, tapa)); put(box(0.45, 0.5, 0.16, 0xff4fa3), 0, 1.05, 0.84, g);
    const rot = G.textSprite('🏆 Cofre Dorado', 0.8, '#ffe9a8'); rot.position.y = 3; g.add(rot); const br = GuatemalaWorldSync.brillo('rgba(255,213,74,0.55)', 6); br.position.y = 1.2; g.add(br); g.position.set(0, 7, -3.4); this.S.add(g); this.cofre = { g, tapa, rot, sube: 0, abre: false }; this.choca(0, -3.4, 2.4, 1.6, 1.5);
    G.addInteract({ x: 0, y: 0, z: -3.4, r: 4.6, icon: '🏆', label: 'Abrir Cofre Dorado', cls: 'gold', fn: () => this.openGift() });
    G.addInteract({ x: 0, y: 0, z: -9.6, r: 2.4, icon: '🕛', label: 'Repetir las doce', cond: () => !this.m, fn: () => this.medianoche() });
  },
  openGift() {
    const S1 = Save.data.ep1, S2 = Save.data.ep2, R = CONFIG.REGALO_31, m = CONFIG.MASCOTAS[this.petType], D = this.T.detalles; this.cofre.abre = this.abierto = true; Sfx.unlock(); G.puff('✨', new V3(0, 2.2, -3.4), 10, 0.9);
    const ans = (S1.answers || []).map(x => `<div class="final-ans"><b>${esc(x.q)}</b>${esc(x.a)}</div>`).join('') || '<p class="tiny">(Aquí aparecerán las respuestas que le diste al Oráculo el 24.)</p>', B = this.base();
    const datos = this.est.d.length ? `<h3>${esc(this.T.alFinal)}</h3><ul class="fiesta-datos">${Object.keys(D).filter(k => this.est.d.includes(k)).map(k => `<li><b>${D[k].icono}</b>${esc(D[k].dato)}</li>`).join('')}</ul>` : '';
    $('#final-card').innerHTML = `<h2>🏆 Cofre Dorado</h2><div class="final-msg" id="final-msg"></div>
      <div class="final-gift"><b>${esc(R.icono)}</b><strong>${esc(R.titulo)}</strong>${esc(R.detalle)}</div>${datos}
      <h3>🔮 Lo que le dijiste al Oráculo el 24</h3>${ans}
      <p class="tiny">${m.emoji} ${esc(m.nombre)} te acompañó hasta el final.${B && B.partidas ? ` Y en la Terminal 09 llevas ${Number(B.total).toLocaleString('es-GT')} puntos.` : ''}</p>
      <button class="btn gold big" id="final-close">Volver a la fiesta 🎆</button>`;
    const cancel = UI.typeText($('#final-msg'), CONFIG.MENSAJE_FINAL_31, 26); $('#final-msg').addEventListener('click', () => cancel(true)); $('#final-close').addEventListener('click', () => { cancel(false); UI.close('ov-final'); });
    G.busy = true; setTimeout(() => { if (G.mode === this) UI.open('ov-final'); }, 600);
    if (!this.pruebaDV) { S2.giftOpened = true; S2.completed = true; Save.commit(); Correo.ep2(); } this.hud();
  },

  actions() {
    if (this.m) return [];
    return Lugares.acciones([
      { id: 'terminal09', icon: '🚇', label: 'Terminal 09', key: 'KeyT', cls: 'dark', fn: () => G.go('hunt', { fresh: this.pruebaDV }) },
      { id: 'horaSalir', icon: '🌎', label: 'Volver al mundo', key: 'KeyV', cls: 'dark', fn: () => G.go('lobby', { at: 'portal31' }) }
    ]);
  }
};
G.modes.finale = Fiesta31;
