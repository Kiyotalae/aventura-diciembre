'use strict';
/* =====================================================================
   🏗️ CAMPAMENTO: el resto de la cuadrilla de gatos, junto a las escaleras
     · oficina  : la caseta donde los arquitectos ven planos y su maqueta
     · cartas   : de las escaleras caen cartas; unos las leen y otro las caza
     · comedor  : asador, mesa con comida y uno que siempre está dormido
     · andamio  : dos arreglando un costado de las escaleras
   Usa las ayudas de Cuadrilla (ir, hace, voltea, globo, son…), pero lleva
   sus propias escenas, que pueden pasar al mismo tiempo que las de la obra:
     · maqueta  : presumen la maqueta nueva… y se desarma
     · viento   : el aire se lleva los planos y el arquitecto los persigue
     · cartota  : cae del cielo una carta gigante
     · pescado  : le roban el pescado a uno y lo corretean por la mesa
   ===================================================================== */
const Campamento = Object.assign(Object.create(Cuadrilla), {
  on: false, acto: null, tl: null, gatos: [],
  CENTRO: { x: -27.5, z: 10.5 },
  OFI: { x0: -33.8, x1: -27.2, z0: 12.6, z1: 16.2, h: 2.9 },
  MESA: { x: -26.4, z: 5 },
  PILA: { x: -24.1, z: 12.4 },
  // Donde cae cada escena, para elegir la que ella tiene más cerca
  ZONAS: { maqueta: [-31, 13], viento: [-28, 11.5], cartota: [-24.5, 12.5], pescado: [-26.5, 5] },

  /* ------------------------------------------------------- montaje */
  // La luz se crea junto con el lobby (agregarla después trabaría el juego un instante)
  luces(P) { this.foco = new THREE.PointLight(0xffd9a0, 0, 13); this.foco.position.set(-29.6, 2.3, 13.2); P.add(this.foco); },
  desmontar() {
    Reencuentro.desmontar(); this.on = false; this.acto = null; if (this.tl) this.tl.kill(); this.tl = null; this.gatos = []; this.sueltas = [];
    if (this.paseo) this.paseo.kill(); this.paseo = null;
  },
  armar(P) {
    this.desmontar(); this.escena = G.scene; const R = this.raiz = new THREE.Group(); P.add(R);
    // La columna caída que había ahí se recorre para dejarle lugar a la oficina
    G.scene.children.forEach(m => { if (m.isMesh && m.geometry.type === 'CylinderGeometry' && Math.hypot(m.position.x + 33.6, m.position.z - 17.2) < 0.3) { m.position.x -= 4.6; m.position.z += 2.4; } });
    this.materiales(); this.oficina(R); this.rincon(R); this.comedor(R); this.andamio(R); this.foquitos(R); this.carretilla(R); this.elenco(R); this.tocar();
    this.espera = 3; this.bolsa = []; this._n = null; this.on = true; Reencuentro.armar(R);
  },

  /* ----------------------------------------------- piezas y texturas */
  // Junta las piezas de colores en una sola malla (15 cajitas = 1 dibujo). Lo que tiene textura se queda suelto.
  compacta(g) {
    const out = new THREE.Group(), v = new V3(), n = new V3(), N = new THREE.Matrix3(), por = [[], []];
    g.updateMatrixWorld(true);
    g.traverse(m => { if (!m.isMesh) return; if (m.material.map) { const c = new THREE.Mesh(m.geometry, m.material); m.matrixWorld.decompose(c.position, c.quaternion, c.scale); out.add(c); } else por[m.material.isMeshBasicMaterial ? 1 : 0].push(m); });
    por.forEach((L, b) => {
      if (!L.length) return; const p = [], q = [], c = [];
      L.forEach(m => {
        const e = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry, a = e.attributes.position, d = e.attributes.normal, k = m.material.color; N.getNormalMatrix(m.matrixWorld);
        for (let i = 0; i < a.count; i++) { v.fromBufferAttribute(a, i).applyMatrix4(m.matrixWorld); n.fromBufferAttribute(d, i).applyMatrix3(N).normalize(); p.push(v.x, v.y, v.z); q.push(n.x, n.y, n.z); c.push(k.r, k.g, k.b); }
      });
      const e = new THREE.BufferGeometry(); [['position', p], ['normal', q], ['color', c]].forEach(([k, a]) => e.setAttribute(k, new THREE.Float32BufferAttribute(a, 3)));
      out.add(new THREE.Mesh(e, b ? new THREE.MeshBasicMaterial({ vertexColors: true }) : new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide })));
    });
    return out;
  },
  // Junta y agrega lo que no se mueve. La cámara lo ignora, menos las paredes
  fijo(g, R, pared) { const c = this.compacta(g); c.traverse(m => { if (m.isMesh) { m.userData.suelo = !pared; m.castShadow = GuatemalaWorldSync.sombras && !m.material.map; m.receiveShadow = GuatemalaWorldSync.sombras; } }); R.add(c); return c; },
  cil(r1, r2, h, c, seg) { return new THREE.Mesh(new THREE.CylinderGeometry(r1, r2, h, seg || 12), mat(c)); },
  choca(x, y, z, w, h, d) { G.addBox(x, y, z, w, h, d, 0, { material: new THREE.MeshBasicMaterial({ visible: false }) }); },
  lienzo(w, h, f) { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d')); const t = new THREE.CanvasTexture(c); t.anisotropy = 4; return t; },
  corazon(x, cx, cy, s, c) { x.fillStyle = c; x.beginPath(); x.moveTo(cx, cy + s * 0.9); x.bezierCurveTo(cx - s * 1.5, cy - s * 0.1, cx - s * 0.75, cy - s, cx, cy - s * 0.25); x.bezierCurveTo(cx + s * 0.75, cy - s, cx + s * 1.5, cy - s * 0.1, cx, cy + s * 0.9); x.fill(); },
  materiales() {
    const hoja = (t, o) => new THREE.MeshLambertMaterial(Object.assign({ map: t, side: THREE.DoubleSide }, o || {}));
    this.mSobre = hoja(this.lienzo(128, 88, x => {
      x.fillStyle = '#ffe3ec'; x.fillRect(0, 0, 128, 88); x.strokeStyle = '#f08fb0'; x.lineWidth = 3; x.strokeRect(1.5, 1.5, 125, 85);
      x.beginPath(); x.moveTo(2, 2); x.lineTo(64, 50); x.lineTo(126, 2); x.stroke(); this.corazon(x, 64, 48, 13, '#e8436f');
    }), { emissive: 0x3a2028 });
    this.mCarta = hoja(this.lienzo(128, 96, x => {
      x.fillStyle = '#fff6e6'; x.fillRect(0, 0, 128, 96); x.strokeStyle = '#b99a86'; x.lineWidth = 2.5;
      for (let i = 0; i < 6; i++) { x.beginPath(); x.moveTo(14, 18 + i * 11); x.lineTo(i === 5 ? 60 : 114 - (i % 3) * 9, 18 + i * 11); x.stroke(); }
      this.corazon(x, 102, 78, 9, '#e8436f');
    }), { emissive: 0x2a2620 });
    const plano = (w, h, f) => this.lienzo(w, h, x => {
      x.fillStyle = '#2458ad'; x.fillRect(0, 0, w, h); x.strokeStyle = 'rgba(255,255,255,.16)'; x.lineWidth = 1;
      for (let i = 16; i < w; i += 16) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i, h); x.stroke(); } for (let i = 16; i < h; i += 16) { x.beginPath(); x.moveTo(0, i); x.lineTo(w, i); x.stroke(); }
      x.strokeStyle = '#eaf3ff'; x.fillStyle = '#eaf3ff'; x.lineWidth = 3; x.strokeRect(8, 8, w - 16, h - 16); f(x);
    });
    // Plano grande de la pared: las escaleras que suben a la nube de las cartas
    this.mPizarron = hoja(plano(512, 256, x => {
      x.beginPath(); x.moveTo(40, 216); for (let i = 0; i < 11; i++) { x.lineTo(40 + i * 28, 216 - (i + 1) * 12); x.lineTo(68 + i * 28, 216 - (i + 1) * 12); } x.stroke();
      x.beginPath(); [[372, 74, 26], [404, 58, 32], [438, 74, 26]].forEach(([a, b, r]) => { x.moveTo(a + r, b); x.arc(a, b, r, 0, 7); }); x.stroke();
      [[366, 128], [404, 142], [444, 124]].forEach(([a, b]) => { x.strokeRect(a - 12, b - 8, 24, 16); x.beginPath(); x.moveTo(a - 12, b - 8); x.lineTo(a, b + 2); x.lineTo(a + 12, b - 8); x.stroke(); });
      x.font = 'bold 24px system-ui,sans-serif'; x.fillText('ESCALERAS 2.0', 28, 44); x.font = '17px system-ui,sans-serif'; x.fillText('lluvia de cartas', 350, 186); x.fillText('70 m · 35 m de alto', 210, 212); x.fillText('ahora sí aguanta (creo)', 28, 70);
      x.strokeStyle = '#ff8a8a'; x.beginPath(); x.ellipse(196, 146, 34, 22, 0, 0, 7); x.stroke(); x.fillStyle = '#ffb0b0'; x.fillText('¿tornillos?', 230, 178);
    }), { emissive: 0x18243c });
    this.mPlanito = hoja(plano(128, 96, x => { x.beginPath(); x.moveTo(18, 78); for (let i = 0; i < 5; i++) { x.lineTo(18 + i * 18, 66 - i * 11); x.lineTo(36 + i * 18, 66 - i * 11); } x.stroke(); }), { emissive: 0x101c34 });
    this.mLetrero = hoja(this.lienzo(512, 96, x => {
      x.fillStyle = '#ff8f1f'; x.fillRect(0, 0, 512, 96); x.fillStyle = '#fff'; x.fillRect(6, 6, 500, 84); x.fillStyle = '#2b2d3a'; x.font = 'bold 42px system-ui,sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('OFICINA DE PLANOS', 256, 50);
    }), { emissive: 0x33302a });
  },

  /* ------------------------------------------- caseta de los planos */
  oficina(R) {
    const O = this.OFI, g = new THREE.Group(), cx = (O.x0 + O.x1) / 2, cz = (O.z0 + O.z1) / 2, w = O.x1 - O.x0, d = O.z1 - O.z0, c = 0xf3f1ea, na = 0xff8f1f, gr = 0x3a3d46;
    const b = (x0, x1, y0, y1, z0, z1, col) => put(box(x1 - x0, y1 - y0, z1 - z0, col), (x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2, g);
    // Paredes: ventanal al frente (donde se ve trabajar a los arquitectos), puerta abierta y ventana hacia las cartas
    b(O.x0, O.x1, 0, O.h, O.z1 - 0.1, O.z1, c); b(O.x0, O.x0 + 0.1, 0, O.h, O.z0, O.z1, c);
    b(O.x0, -29.2, 0, 0.62, O.z0, O.z0 + 0.1, c); b(O.x0, O.x1, 2.35, O.h, O.z0, O.z0 + 0.1, c); b(O.x0, O.x0 + 0.35, 0.62, 2.35, O.z0, O.z0 + 0.1, c); b(-29.2, -29.0, 0, 2.35, O.z0, O.z0 + 0.1, na); b(-27.5, O.x1, 0, 2.35, O.z0, O.z0 + 0.1, na);
    b(O.x1 - 0.1, O.x1, 0, 0.8, O.z0, O.z1, c); b(O.x1 - 0.1, O.x1, 2.2, O.h, O.z0, O.z1, c); b(O.x1 - 0.1, O.x1, 0.8, 2.2, O.z0, 13.2, c); b(O.x1 - 0.1, O.x1, 0.8, 2.2, 15.5, O.z1, c);
    // Franja naranja, piso, techo y repisa de la ventana
    b(O.x0 - 0.02, -29.2, 0.2, 0.36, O.z0 - 0.03, O.z0, na); b(O.x1, O.x1 + 0.03, 0.2, 0.36, O.z0, O.z1, na);
    b(O.x0, O.x1, 0, 0.05, O.z0, O.z1, 0xc79a68); b(O.x0 - 0.15, O.x1 + 0.15, O.h, O.h + 0.14, O.z0 - 0.15, O.z1 + 0.15, gr); b(O.x0 + 0.3, -29.2, 0.62, 0.68, O.z0 - 0.12, O.z0 + 0.16, gr);
    // Toldo levantado con sus dos varillas
    const to = put(box(4.2, 0.06, 1.05, na), -31.35, 2.62, O.z0 - 0.5, g); to.rotation.x = -0.32;
    [-33.2, -29.5].forEach(x => { const v = put(this.cil(0.02, 0.02, 1.15, gr, 6), x, 2.35, O.z0 - 0.45, g); v.rotation.x = -0.95; });
    // Aire acondicionado y antena en el techo
    b(-33.3, -32.3, O.h + 0.14, O.h + 0.7, 14.9, 15.7, 0xd5d8dd); put(this.cil(0.03, 0.03, 1.3, gr, 6), -27.7, O.h + 0.75, 15.7, g); [0.95, 1.2].forEach(y => put(box(0.6, 0.03, 0.03, gr), -27.7, O.h + y, 15.7, g));
    const le = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 0.64), this.mLetrero); le.rotation.y = Math.PI; put(le, -30.5, O.h + 0.48, O.z0 - 0.05, g); b(-32.2, -28.8, O.h + 0.14, O.h + 0.82, O.z0 - 0.02, O.z0 + 0.04, na);
    this.fijo(g, R, true);
    // Que no se atraviesen las paredes (la puerta queda libre: ella puede entrar)
    this.choca(cx, 1.5, O.z1 - 0.05, w, 3, 0.1); this.choca(O.x0 + 0.05, 1.5, cz, 0.1, 3, d); this.choca(O.x1 - 0.05, 1.5, cz, 0.1, 3, d);
    this.choca((O.x0 - 29.0) / 2, 1.5, O.z0 + 0.05, -29.0 - O.x0, 3, 0.1); this.choca(-27.35, 1.5, O.z0 + 0.05, 0.3, 3, 0.1);

    // Muebles
    const f = new THREE.Group(), M = this.ESC = { x: -31.4, z: 13.85, y: 0.56 };
    put(box(2.7, 0.06, 0.95, 0xb98a55), M.x, M.y - 0.03, M.z, f); [-1, 1].forEach(a => [-1, 1].forEach(e => put(box(0.07, 0.5, 0.07, gr), M.x + a * 1.25, 0.28, M.z + e * 0.38, f)));
    [[-32.2, 0.1], [-31.55, -0.15]].forEach(([x, r], i) => { const p = new THREE.Mesh(new THREE.PlaneGeometry(0.72, 0.54), this.mPlanito); p.rotation.set(-Math.PI / 2, 0, Math.PI + r); put(p, x, M.y + 0.01 + i * 0.004, M.z - 0.1, f); });
    [[-32.55, 0xff8fab], [-31.9, 0x8fd3ff]].forEach(([x, k]) => put(this.cil(0.055, 0.045, 0.11, k), x, M.y + 0.055, M.z + 0.3, f));
    put(this.cil(0.02, 0.02, 0.34, 0xffd23f, 6), -31.7, M.y + 0.03, M.z + 0.22, f).rotation.z = 1.5; const rg = put(box(0.5, 0.015, 0.06, 0xfff3b0), -32.1, M.y + 0.02, M.z + 0.36, f); rg.rotation.y = 0.3;
    put(box(1.0, 0.05, 0.7, 0x7fbf6a), -30.65, M.y + 0.025, M.z, f);                                             // base de la maqueta
    // Pizarrón con el plano grande y recados
    put(box(2.9, 1.5, 0.05, gr), -31.2, 1.62, O.z1 - 0.14, f); const pz = new THREE.Mesh(new THREE.PlaneGeometry(2.76, 1.38), this.mPizarron); pz.rotation.y = Math.PI; put(pz, -31.2, 1.62, O.z1 - 0.175, f);
    [[-29.3, 1.9, 0xfff08a], [-29.0, 1.7, 0xffb3c8], [-29.25, 1.45, 0xb6f0c0], [-28.9, 1.98, 0xaadcff]].forEach(([x, y, k], i) => put(box(0.22, 0.22, 0.01, k), x, y, O.z1 - 0.11, f).rotation.z = (i % 2 ? -1 : 1) * 0.12);
    // Archivero con cafetera, bote de planos enrollados y silla
    put(box(0.75, 0.95, 0.5, 0x7d8794), -28.0, 0.52, 15.8, f);[0.3, 0.6].forEach(y => put(box(0.62, 0.02, 0.02, 0x30333b), -28.0, y + 0.1, 15.54, f));
    put(box(0.34, 0.42, 0.3, 0x2b2b30), -28.1, 1.2, 15.8, f); put(this.cil(0.09, 0.09, 0.14, 0x6b4226), -28.1, 1.09, 15.68, f);
    put(this.cil(0.2, 0.16, 0.42, 0x9a6a3a), -33.35, 0.26, 15.75, f);[[-33.42, 15.7, 0.1], [-33.3, 15.8, -0.12], [-33.33, 15.66, 0.02]].forEach(([x, z, r]) => put(this.cil(0.045, 0.045, 0.85, 0xdfeaff, 8), x, 0.62, z, f).rotation.z = r);
    // Tira de luz del techo
    put(new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.06, 0.16), glow(0xfff3d0)), -30.8, O.h - 0.06, 14.2, f);
    // De noche la oficina se prende por dentro (forro que brilla) y se iluminan plano, muebles y letrero
    const li = new THREE.Group(), pared = (w2, h2, x, y, z, ry, rx) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w2, h2), mat(0xf6efdf)); m.rotation.set(rx || 0, ry || 0, 0); put(m, x, y, z, li); };
    pared(w - 0.2, O.h, cx, O.h / 2, O.z1 - 0.105, Math.PI); pared(d - 0.2, O.h, O.x0 + 0.105, O.h / 2, cz, Math.PI / 2); pared(w - 0.2, d - 0.2, cx, O.h - 0.01, cz, 0, Math.PI / 2);
    this.nocturnos = [[this.fijo(li, R), 0xffc983, 0.62], [this.fijo(f, R), 0x8a5a30, 0.7]].map(([g2, c2, k]) => ({ L: g2.children.map(m => m.material).filter(m => m.isMeshLambertMaterial && !m.map), c: new THREE.Color(c2).multiplyScalar(k) }));
    [this.mPizarron, this.mPlanito, this.mLetrero].forEach(m => { m.emissiveMap = m.map; });
    this.nocturnos.push({ L: [this.mPizarron, this.mPlanito, this.mLetrero], c: new THREE.Color(0x9a9080), b: new THREE.Color(0x282828) });
    // Maqueta: escaloncitos sueltos que se pueden caer, con su nubecita de cartas
    const q = this.maq = new THREE.Group(); q.position.set(-30.65, M.y + 0.05, M.z); R.add(q); this.escalones = [];
    for (let i = 0; i < 7; i++) { const e = box(0.13, 0.05, 0.3, i % 2 ? 0xffffff : 0xe0cfff); e.position.set(-0.4 + i * 0.11, 0.03 + i * 0.055, 0); q.add(e); this.escalones.push({ m: e, p: e.position.clone() }); }
    const nb = new THREE.Group(); [[0, 0, 0.1], [0.1, -0.02, 0.08], [-0.1, -0.02, 0.08]].forEach(([x, y, r]) => put(sph(r, 0xffffff), x, y, 0, nb)); this.nubecita = this.compacta(nb); this.nubecita.position.set(0.36, 0.52, 0); q.add(this.nubecita);
    this.suelo = M;
  },

  /* ----------------------------------------------- rincón de cartas */
  rincon(R) {
    const g = new THREE.Group(), P = this.PILA; let s = 7; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
    // Se sientan en un escalón caído; al lado, un buzón repleto
    const e = put(box(2.5, 0.34, 0.75, 0x8d8b98), -25.6, 0.17, 14.35, g); e.rotation.y = 0.06; put(box(1.1, 0.3, 0.7, 0x777584), -26.6, 0.15, 13.1, g).rotation.y = 0.9;
    put(box(0.1, 0.9, 0.1, 0x7a4a21), -23.9, 0.45, 14.6, g); put(box(0.42, 0.32, 0.62, 0xe8436f), -23.9, 1.02, 14.55, g); const tb = put(this.cil(0.21, 0.21, 0.62, 0xe8436f), -23.9, 1.18, 14.55, g); tb.rotation.x = Math.PI / 2; put(box(0.03, 0.26, 0.1, 0xffd23f), -23.66, 1.3, 14.7, g);
    this.fijo(g, R);
    // Montón de cartas en el piso (una sola malla)
    const n = 74, im = this.monton = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.4, 0.28), this.mSobre, n), o = new THREE.Object3D();
    for (let i = 0; i < n; i++) { const a = rnd() * 6.3, r = Math.sqrt(rnd()) * 0.95, al = Math.max(0.02, 0.5 * (1 - r) * rnd() + 0.02); o.position.set(P.x + Math.cos(a) * r, al, P.z + Math.sin(a) * r * 0.8); o.rotation.set(-Math.PI / 2 + (rnd() - 0.5) * 0.7, (rnd() - 0.5) * 0.7, rnd() * 6.3, 'YXZ'); o.updateMatrix(); im.setMatrixAt(i, o.matrix); }
    im.frustumCulled = false; im.userData.suelo = true; R.add(im);
    // Las que vienen cayendo de la nube
    const m = 34; this.lluvia = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.4, 0.28), this.mSobre, m); this.lluvia.frustumCulled = false; this.lluvia.userData.suelo = true; R.add(this.lluvia);
    this.gotas = []; for (let i = 0; i < m; i++) this.gotas.push({ x: rand(-27.4, -22.4), z: rand(10.9, 15.2), y: rand(0, 10), v: rand(0.55, 1), f: Math.random() * 6.3, r: Math.random() * 6.3 });
    this.obj = new THREE.Object3D();
    // La carta gigante (escondida hasta su escena)
    const c = this.cartota = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.1, 1.65), [mat(0xffd0de), mat(0xffd0de), this.mSobre, this.mSobre, mat(0xffd0de), mat(0xffd0de)]); c.visible = false; R.add(c);
    this.sombrota = new THREE.Mesh(new THREE.CircleGeometry(1.2, 24), new THREE.MeshBasicMaterial({ color: 0, transparent: true, opacity: 0, depthWrite: false })); this.sombrota.rotation.x = -Math.PI / 2; put(this.sombrota, -25.2, 0.05, 11.7, R);
  },

  /* ------------------------------------------------------- comedor */
  pescado(c) { const g = new THREE.Group(), b = put(sph(0.12, c || 0xf08a4b), 0, 0, 0, g); b.scale.set(0.55, 0.75, 1.5); const k = put(cone(0.09, 0.14, c || 0xf08a4b, 4), 0, 0, -0.22, g); k.rotation.x = Math.PI / 2; k.scale.x = 0.4; [-1, 1].forEach(s => put(sph(0.016, 0x222222), s * 0.055, 0.03, 0.12, g)); return this.compacta(g); },
  comedor(R) {
    const M = this.MESA, g = new THREE.Group(), mad = 0xc08a52, osc = 0x7a4a21;
    put(box(1.9, 0.07, 0.8, mad), M.x, 0.5, M.z, g); [-1, 1].forEach(s => { put(box(0.09, 0.5, 0.6, osc), M.x + s * 0.75, 0.25, M.z, g); put(box(1.9, 0.06, 0.34, mad), M.x, 0.25, M.z + s * 0.82, g); [-1, 1].forEach(a => put(box(0.07, 0.24, 0.26, osc), M.x + a * 0.75, 0.12, M.z + s * 0.82, g)); });
    // Sombrilla de rayas
    put(this.cil(0.03, 0.03, 2.1, 0xf4f1ea, 8), M.x, 1.3, M.z, g); for (let i = 0; i < 8; i++) { const t = new THREE.Mesh(new THREE.ConeGeometry(1.45, 0.55, 3, 1, true, i * Math.PI / 4, Math.PI / 4), mat(i % 2 ? 0xffffff : 0xff6f91)); put(t, M.x, 2.4, M.z, g); }
    // Comida: taquitos, pizza, sopa y donas
    const plato = (x, z) => put(this.cil(0.17, 0.13, 0.03, 0xffffff, 16), M.x + x, 0.55, M.z + z, g);
    plato(-0.55, 0.2); plato(0.5, -0.2); plato(0.05, 0.12);
    [-0.09, 0, 0.09].forEach(a => { const t = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.05, 10, 1, false, 0, Math.PI), mat(0xf2c14e)); t.rotation.set(0, 0, Math.PI / 2); put(t, M.x + 0.05 + a, 0.57, M.z + 0.12, g); put(box(0.03, 0.03, 0.12, 0x57b85e), M.x + 0.05 + a, 0.64, M.z + 0.12, g); });
    put(this.cil(0.22, 0.22, 0.025, 0xe8b25a, 18), M.x - 0.1, 0.55, M.z - 0.2, g); put(this.cil(0.185, 0.185, 0.03, 0xffd45e, 18), M.x - 0.1, 0.553, M.z - 0.2, g); for (let i = 0; i < 5; i++) put(this.cil(0.035, 0.035, 0.036, 0xc83a2b, 8), M.x - 0.1 + Math.cos(i * 1.26) * 0.11, 0.556, M.z - 0.2 + Math.sin(i * 1.26) * 0.11, g);
    [[0.75, 0.2, 0xff8fd8], [0.8, 0.05, 0x8b5a2b], [0.68, 0.08, 0xffffff]].forEach(([x, z, k]) => { const t = new THREE.Mesh(new THREE.TorusGeometry(0.055, 0.03, 8, 14), mat(k)); t.rotation.x = Math.PI / 2; put(t, M.x + x, 0.565, M.z + z, g); });
    [[-0.82, -0.15, 0x8fd3ff], [0.3, 0.27, 0xffd23f]].forEach(([x, z, k]) => put(this.cil(0.045, 0.038, 0.12, k), M.x + x, 0.59, M.z + z, g));
    // Asador, hielera y costales donde duerme el flojo
    put(box(0.6, 0.3, 1.0, 0x33363e), -28.7, 0.42, 5, g); [-1, 1].forEach(a => [-1, 1].forEach(e => put(box(0.05, 0.3, 0.05, 0x22242a), -28.7 + a * 0.24, 0.14, 5 + e * 0.42, g)));
    put(new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.02, 0.9), glow(0xff6a2a)), -28.7, 0.565, 5, g); for (let i = 0; i < 8; i++) put(box(0.54, 0.015, 0.02, 0x9aa3ad), -28.7, 0.59, 4.6 + i * 0.115, g);
    put(box(0.7, 0.4, 0.45, 0x3aa0d8), -28.6, 0.2, 6.35, g); put(box(0.74, 0.08, 0.49, 0xffffff), -28.6, 0.43, 6.35, g);
    [[-23.4, 0.13, 4.6, 0.1], [-23.45, 0.13, 5.2, -0.1], [-23.1, 0.38, 4.9, 0.2], [-22.95, 0.13, 4.9, 1.2]].forEach(([x, y, z, r]) => { const c = put(box(0.75, 0.25, 0.5, 0xcdbf9e), x, y, z, g); c.rotation.y = r; });
    this.fijo(g, R); this.choca(M.x, 0.4, M.z, 1.9, 0.8, 1.9); this.choca(-28.7, 0.4, 5, 0.6, 0.8, 1); this.choca(-23.25, 0.3, 4.9, 0.9, 0.6, 1);
    // Pescados que se asan y el que se roban
    this.asados = [4.72, 5.25].map(z => { const p = this.pescado(); p.position.set(-28.7, 0.66, z); p.rotation.y = 1.2; R.add(p); return p; });
    this.platillo = this.pescado(0xffa25e); this.platillo.position.set(M.x - 0.55, 0.62, M.z + 0.2); this.platillo.rotation.y = 0.7; R.add(this.platillo);
    this.humos = [0, 1, 2, 3].map(i => { const h = new THREE.Sprite(new THREE.SpriteMaterial({ map: Caida.texPolvo(), color: 0xe6e2e6, transparent: true, depthWrite: false, opacity: 0 })); R.add(h); return { s: h, t: i / 4 }; });
  },

  // Foquitos colgados de la oficina a la sombrilla (se prenden al anochecer)
  foquitos(R) {
    const a = new V3(-27.3, 3.05, 12.5), b = new V3(this.MESA.x, 2.72, this.MESA.z), n = 11, g = new THREE.Group(), pt = k => new V3().lerpVectors(a, b, k).add(new V3(0, -Math.sin(k * Math.PI) * 0.45, 0)), col = [0xffd27a, 0xff9ac0, 0x9fe0ff, 0xc9b0ff];
    R.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints([...Array(25)].map((_, i) => pt(i / 24))), new THREE.LineBasicMaterial({ color: 0x33343c })));
    this.luces2 = []; for (let i = 0; i < n; i++) { const p = pt((i + 0.5) / n); p.y -= 0.09; put(new THREE.Mesh(new THREE.SphereGeometry(0.07, 8, 6), glow(col[i % 4])), p.x, p.y, p.z, g); const s = this.brillo(col[i % 4], 0.8); s.position.copy(p); R.add(s); this.luces2.push(s.material); }
    this.fijo(g, R);
  },

  /* ------------------------------------------- andamio y carretilla */
  andamio(R) {
    const g = new THREE.Group(), x0 = -25.3, x1 = -23.6, z0 = 16.9, z1 = 20, Y = 2.15, am = 0xffc21a;
    [x0, x1].forEach(x => [z0, z1].forEach(z => put(this.cil(0.045, 0.045, Y + 0.95, am, 8), x, (Y + 0.95) / 2, z, g)));
    const barra = (a, b, r) => { const d = new V3().subVectors(b, a), m = this.cil(r, r, d.length(), am, 6); m.position.copy(a).addScaledVector(d, 0.5); m.quaternion.setFromUnitVectors(new V3(0, 1, 0), d.normalize()); g.add(m); };
    [x0, x1].forEach(x => { barra(new V3(x, 0.1, z0), new V3(x, Y, z1), 0.03); barra(new V3(x, 0.1, z1), new V3(x, Y, z0), 0.03); }); barra(new V3(x0, 0.1, z0), new V3(x1, Y, z0), 0.03);
    [Y + 0.5, Y + 0.92].forEach(y => { barra(new V3(x0, y, z0), new V3(x0, y, z1), 0.03); barra(new V3(x0, y, z0), new V3(x1, y, z0), 0.03); });
    for (let i = 0; i < 4; i++) put(box(0.42, 0.07, z1 - z0 + 0.3, i % 2 ? 0xb98a55 : 0xa8784a), x0 + 0.2 + i * 0.44, Y - 0.035, (z0 + z1) / 2, g);
    for (let i = 0; i < 6; i++) barra(new V3(x0 - 0.06, 0.3 + i * 0.33, 18.1), new V3(x0 - 0.06, 0.3 + i * 0.33, 18.6), 0.022);      // escalerita
    put(this.cil(0.14, 0.11, 0.24, 0xff6fb5), -25.0, Y + 0.12, 17.3, g); put(this.cil(0.12, 0.12, 0.02, 0xffc4e2), -25.0, Y + 0.245, 17.3, g);
    // Escalones recién pintados de colores, junto a los grises
    [[17.6, 0xffb3d1], [18.6, 0xc8b0ff], [19.6, 0xa9dcff]].forEach(([z, c]) => put(box(0.7, 0.14, 0.9, c), -22.75, (z - 14) / 2 + 0.03, z, g));
    this.fijo(g, R); [[x0, z0], [x1, z0], [x0, z1], [x1, z1]].forEach(([x, z]) => this.choca(x, 1, z, 0.16, 2, 0.16));
  },
  carretilla(R) {
    const g = new THREE.Group(), v = 0x3fae6a, gr = 0x3a3d46; const c = put(box(0.62, 0.26, 0.75, v), 0, 0.42, 0.75, g); c.rotation.x = 0.08; put(box(0.5, 0.02, 0.62, 0x2c7d4b), 0, 0.56, 0.75, g);
    const r = put(this.cil(0.16, 0.16, 0.09, gr, 14), 0, 0.16, 1.2, g); r.rotation.z = Math.PI / 2; [-1, 1].forEach(s => { const m = put(box(0.045, 0.045, 1.35, 0xb98a55), s * 0.24, 0.36, 0.5, g); m.rotation.x = 0.06; put(box(0.04, 0.26, 0.04, gr), s * 0.22, 0.16, 0.45, g); });
    this.carro = this.compacta(g); this.cargaC = new THREE.Group(); for (let i = 0; i < 9; i++) { const s = new THREE.Mesh(new THREE.PlaneGeometry(0.36, 0.25), this.mSobre); s.position.set(rand(-0.14, 0.14), 0.6 + i * 0.018, 0.75 + rand(-0.2, 0.2)); s.rotation.set(-Math.PI / 2 + rand(-0.3, 0.3), rand(-0.3, 0.3), rand(0, 6)); this.cargaC.add(s); } this.carro.add(this.cargaC);
  },

  /* --------------------------------------------------------- gatos */
  casquito(col) { const c = GatoRugby.casco(col); return this.compacta(c); },
  ponle(q, que) {
    const H = q.g.userData.h, A = GatoRugby.ART, en = (h, m, x, y, z) => { m.position.set(x - A[h][0], y - A[h][1], z - A[h][2]); H[h].add(m); return m; }, g = new THREE.Group();
    if (que === 'lentes') { [-1, 1].forEach(s => { const t = new THREE.Mesh(new THREE.TorusGeometry(0.13, 0.025, 6, 16), mat(0x1c1c22)); put(t, s * 0.17, 0, 0, g); }); put(box(0.1, 0.025, 0.03, 0x1c1c22), 0, 0.02, 0, g); en('cabeza', this.compacta(g), 0.05, 3.18, -0.66); }
    if (que === 'corbata') { const c = mat(0xd8344e); const p = put(new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.5, 0.04), c), 0, -0.3, 0, g); p.rotation.x = 0.12; put(new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.1, 0.07), c), 0, 0, 0, g); en('torso', this.compacta(g), 0, 2.5, -0.44); }
    if (que === 'chef') { put(this.cil(0.42, 0.4, 0.3, 0xffffff, 18), 0, 0.12, 0, g); [[0, 0], [0.25, 0.1], [-0.25, 0.1], [0.05, -0.25], [0, 0.28]].forEach(([x, z]) => put(sph(0.27, 0xffffff), x, 0.42, z, g)); en('cabeza', this.compacta(g), 0.05, 3.3, 0); const m = new THREE.Group(); put(box(0.8, 0.95, 0.03, 0xffffff), 0, 0, 0, m); put(box(0.3, 0.2, 0.04, 0xff6f91), 0, -0.15, -0.01, m); en('torso', this.compacta(m), 0, 1.75, -0.56); }
    if (que === 'cartero') { put(this.cil(0.5, 0.53, 0.24, 0x3f6fd8, 20), 0, 0.12, 0, g); const v = put(this.cil(0.42, 0.42, 0.04, 0x274a9a, 18), 0, 0.02, -0.34, g); v.scale.z = 0.8; put(box(0.2, 0.14, 0.03, 0xffd23f), 0, 0.15, -0.52, g); en('cabeza', this.compacta(g), 0.05, 3.28, 0); }
    if (que === 'gorro') { const c = new THREE.Mesh(new THREE.ConeGeometry(0.5, 0.95, 16), mat(0x7a86e0)); put(c, 0, 0.42, 0, g).rotation.x = 0.25; put(this.cil(0.52, 0.54, 0.16, 0xffffff, 18), 0, 0, 0, g); put(sph(0.13, 0xffffff), 0, 0.88, 0.14, g); en('cabeza', this.compacta(g), 0.05, 3.28, 0.02); }
    if (que === 'papel') return q.papel = en('torso', new THREE.Mesh(new THREE.PlaneGeometry(0.95, 0.7), this.mCarta), 0, 2.05, -0.98);
    return null;
  },
  mano(q, m, x, y, z) { m.position.set(x || 0, y == null ? -0.12 : y, z == null ? -0.06 : z); q.g.userData.h.manoD.add(m); return m; },
  elenco(R) {
    const PI = Math.PI, mk = (id, x, y, z, ry, mañas, o) => {
      o = o || {}; const g = GatoRugby.crear(o.tipo || 'nada', o.casco === undefined ? 0xffffff : o.casco, this); g.position.set(x, y, z); g.rotation.y = ry; R.add(g); g.userData.sentado = !!o.sentado; g.traverse(m => { m.userData.suelo = true; });
      const q = this[id] = { id, g, casa: { x, z, ry }, y, ry, acc: mañas[0], mañas, t: 1 + Math.random() * 4, vel: 0, libre: true, px: x, pz: z, sal: 0, sentado: !!o.sentado, alto: 1.4 }; this.gatos.push(q); (o.pon || []).forEach(k => this.ponle(q, k)); return q;
    };
    // Oficina: el arquitecto, la ingeniera y el jefe en el techo con su megáfono
    mk('regla', -32.0, 0.05, 14.8, PI, ['dibuja', 'dibuja', 'piensa', 'habla'], { pon: ['lentes', 'corbata'] }); mk('nivel', -30.5, 0.05, 14.8, PI, ['habla', 'apunta', 'piensa', 'cafe'], { casco: 0x8fd3ff, pon: ['corbata'] });
    const je = mk('jefe', -28.6, 3.04, 13.3, PI - 0.6, ['megafono', 'mira', 'megafono', 'puno'], { casco: 0xe8436f }), me = new THREE.Group(); const bo = put(cone(0.3, 0.75, 0xffffff, 16), 0, 0.3, 0, me); bo.rotation.x = PI; put(this.cil(0.31, 0.31, 0.06, 0xe8436f, 16), 0, 0.68, 0, me); me.rotation.x = PI; this.mano(je, this.compacta(me));
    // Cartas: el cartero que lee en voz alta, la que llora con todas y el que las caza con red
    mk('pluma', -26.1, 0.24, 14.3, PI + 0.2, ['lee', 'lee', 'rie', 'amor'], { sentado: 1, casco: null, pon: ['cartero', 'papel'] }); mk('lagrima', -25.1, 0.24, 14.25, PI - 0.25, ['lee', 'llora', 'amor', 'llora'], { sentado: 1, pon: ['papel'], casco: 0xffb3d1 });
    const re = mk('red', -26.0, 0, 11.5, 2.2, ['caza', 'caza', 'mira'], { casco: 0xb6f0c0 }), rd = new THREE.Group(); put(this.cil(0.045, 0.045, 1.9, 0xb98a55, 6), 0, 0.7, 0, rd); const ar = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.035, 6, 20), mat(0xe8436f)); put(ar, 0, 2.05, 0, rd); const ma = new THREE.Mesh(new THREE.ConeGeometry(0.41, 0.8, 14, 3, true), new THREE.MeshLambertMaterial({ color: 0xffffff, transparent: true, opacity: 0.45, side: THREE.DoubleSide, depthWrite: false })); const cj = this.compacta(rd); ma.rotation.x = PI / 2; ma.position.set(0, 2.05, 0.4); cj.add(ma); cj.rotation.x = -PI * 0.55; this.mano(re, cj);
    // Comedor: el chef, dos que comen y el dormilón
    const M = this.MESA, ch = mk('chef', -29.35, 0, 5, PI / 2, ['asa', 'asa', 'prueba', 'habla'], { casco: null, pon: ['chef'] }), pa = new THREE.Group(); put(this.cil(0.035, 0.035, 0.9, 0x3a3d46, 6), 0, 0.35, 0, pa); put(box(0.3, 0.32, 0.03, 0xb9c0c9), 0, 0.92, 0, pa); const pl = this.compacta(pa); pl.rotation.x = -PI / 2; this.mano(ch, pl);
    const co = (q, m) => { m.scale.multiplyScalar(1 / q.g.userData.escala * 0.8); q.bocado = this.mano(q, m, 0, -0.25, -0.1); };
    co(mk('panza', M.x - 0.5, 0.16, M.z + 0.86, PI, ['come', 'come', 'habla', 'rie'], { sentado: 1 }), this.pescado(0x8fd3ff)); const dn = new THREE.Mesh(new THREE.TorusGeometry(0.07, 0.035, 8, 14), mat(0xff8fd8)); co(mk('bigotes', M.x + 0.45, 0.16, M.z - 0.86, 0, ['come', 'habla', 'come', 'cafe'], { sentado: 1, casco: 0x8fd3ff }), dn);
    mk('siesta', -23.75, 0.16, 5.05, -PI / 2 - 0.2, ['duerme'], { sentado: 1, casco: null, pon: ['gorro'] });
    // Andamio y carretilla
    mk('clavo', -24.2, 2.15, 19.1, PI / 2, ['martilla', 'martilla', 'rasca', 'mira'], { tipo: 'martillo' }); const br = mk('brocha', -24.2, 2.15, 17.6, PI / 2, ['pinta', 'pinta', 'piensa'], { casco: 0xffb3d1 }), bh = new THREE.Group(); put(this.cil(0.05, 0.05, 0.5, 0xb98a55, 8), 0, 0.2, 0, bh); put(box(0.3, 0.12, 0.1, 0x9aa3ad), 0, 0.5, 0, bh); put(box(0.3, 0.22, 0.09, 0xff6fb5), 0, 0.66, 0, bh); const bb = this.compacta(bh); bb.rotation.x = -PI / 2; this.mano(br, bb);
    const ca = mk('carreta', -24.2, 0, 10.0, -PI / 2, ['empuja'], { casco: 0xff8f1f }); ca.g.add(this.carro); this.viaje = 0;
    this.zz = 0;
  },

  /* ------------------------------------------- posturas (GatoRugby.animar) */
  // a = brazos/antebrazos (I y D) y mano D; regresa cabeza (x, y), torso, baja, salto y golpe
  POSES: {
    lee(a) { a.BI.set(0.95, 0, 0.18); a.AI.set(0.75, 0, 0); a.BD.set(0.95, 0, -0.18); a.AD.set(0.75, 0, 0); return { x: 0.28, y: Math.sin(a.t * 1.7) * 0.2 }; },
    llora(a) { a.BI.set(1.75, 0, 0.35); a.AI.set(1.35 + Math.sin(a.t * 9) * 0.08, 0, 0); a.BD.set(0.95, 0, -0.18); a.AD.set(0.75, 0, 0); return { x: 0.22 + Math.abs(Math.sin(a.t * 5)) * 0.12, y: 0, tor: 0.14 + Math.abs(Math.sin(a.t * 5)) * 0.05 }; },
    rie(a) { const b = Math.abs(Math.sin(a.t * 8)); a.BI.set(0.8, 0, 0.45); a.AI.set(0.9, 0, 0); a.BD.set(0.95, 0, -0.18); a.AD.set(0.75, 0, 0); return { x: -0.35 + b * 0.12, y: 0, tor: -0.12 + b * 0.08, salto: b * 0.08 }; },
    amor(a) { a.BI.set(0.85, 0, 0.6); a.AI.set(1.5, 0, 0); a.BD.set(0.85, 0, -0.6); a.AD.set(1.5, 0, 0); return { x: -0.28, y: Math.sin(a.t * 1.6) * 0.3, tor: Math.sin(a.t * 1.6) * 0.05 }; },
    come(a) { const k = Math.pow(Math.max(0, Math.sin(a.t * 2.1)), 0.6); a.BD.set(0.9 + k * 0.95, 0, -0.25 * k); a.AD.set(0.6 + k * 0.95, 0, 0); a.BI.set(0.8, 0, 0.1); a.AI.set(0.6, 0, 0); return { x: 0.12 + (k > 0.85 ? Math.sin(a.t * 20) * 0.07 : 0), y: 0, tor: 0.08 }; },
    prueba(a) { return GatoCampo.come(a); },
    duerme(a) { const r = Math.sin(a.t * 1.3); a.BI.set(0.35, 0, 0.35); a.AI.set(0.7, 0, 0); a.BD.set(0.35, 0, -0.35); a.AD.set(0.7, 0, 0); return { x: 0.45 + r * 0.06, y: 0.2, tor: -0.2 + r * 0.05 }; },
    dibuja(a) { a.BI.set(1.0, 0, -0.1); a.AI.set(0.3, 0, 0); a.BD.set(1.0 + Math.sin(a.t * 6) * 0.08, 0, -0.1 + Math.sin(a.t * 3.7) * 0.22); a.AD.set(0.35, 0, 0); return { x: 0.32, y: Math.sin(a.t * 1.2) * 0.12, tor: 0.24 }; },
    piensa(a) { a.BD.set(1.35, 0, -0.3); a.AD.set(1.7, 0, 0); a.BI.set(0.7, 0, 0.5); a.AI.set(0.9, 0, 0); return { x: -0.12, y: Math.sin(a.t * 0.8) * 0.3 }; },
    apunta(a) { a.BI.set(1.45 + Math.sin(a.t * 3) * 0.08, 0, 0.1); a.AI.set(0.1, 0, 0); a.BD.set(0.3, 0, 0.2); a.AD.set(0.9, 0, 0); return { x: 0.12, y: 0.15, tor: 0.12 }; },
    megafono(a) { a.BD.set(1.5, 0, -0.3); a.AD.set(0.2, 0, 0); a.BI.set(1.6 + Math.sin(a.t * 7) * 0.4, 0, -0.35); a.AI.set(0.3, 0, 0); return { x: -0.05 + Math.sin(a.t * 11) * 0.05, y: Math.sin(a.t * 0.7) * 0.3, tor: 0.12 }; },
    caza(a) { const c = (a.t * 0.55) % 1, s = c > 0.55 && c < 0.8 ? Math.sin((c - 0.55) / 0.25 * Math.PI) : 0, g = 2.5 - s * 1.5; a.BD.set(g, 0, 0.1); a.AD.set(0.2, 0, 0); a.BI.set(g - 0.2, 0, 0.25); a.AI.set(0.4, 0, 0); return { x: -0.45 + s * 0.4, y: Math.sin(a.t * 1.2) * 0.25, salto: s * 0.8 }; },
    asa(a) { const v = Math.pow(Math.max(0, Math.sin(a.t * 1.6)), 6); a.BD.set(0.95 + v * 0.6, 0, 0); a.AD.set(0.35 + Math.sin(a.t * 5) * 0.08, 0, 0); a.BI.set(0.25, 0, -0.35); a.AI.set(1.1, 0, 0); return { x: 0.2 - v * 0.4, y: Math.sin(a.t) * 0.12 }; },
    pinta(a) { a.BD.set(1.35 + Math.sin(a.t * 4) * 0.4, 0, 0.05); a.AD.set(0.2, 0, 0); a.BI.set(0.1, 0, -0.1); return { x: Math.sin(a.t * 4) * -0.12, y: 0 }; },
    empuja(a) { a.BI.set(0.62, 0, -0.05); a.AI.set(0.12, 0, 0); a.BD.set(0.62, 0, 0.05); a.AD.set(0.12, 0, 0); return { x: -0.05, y: 0, tor: 0.16 }; },
    corre(a) { a.BI.set(2.3 + Math.sin(a.t * 16) * 0.3, 0, -0.2); a.AI.set(0.3, 0, 0); a.BD.set(2.3 - Math.sin(a.t * 16) * 0.3, 0, 0.2); a.AD.set(0.3, 0, 0); return { x: -0.15, y: 0, tor: 0.2 }; }
  },

  /* -------------------------------------------------- tocar cosas */
  tocar() {
    const di = (L, q, e) => () => { const i = this._d = ((this._d == null ? -1 : this._d) + 1) % L.length; UI.toast(L[i], 3000); if (q()) { this.saluda(q(), e); this.son('miau', q().g.position); } };
    G.addInteract({ x: -30.2, y: 0, z: 11.9, r: 2, icon: '📐', label: 'Ver los planos', fn: di(['📐 «Ya casi queda. Llevamos diciendo eso desde el lunes»', '📐 «El plano está perfecto. El problema es la gravedad»', '📐 «¿Los tornillos eran para poner? Yo pensé que sobraban»', '📐 «Cuando terminemos, va a llegar directito a las cartas»'], () => this.regla, '📐') });
    G.addInteract({ x: this.PILA.x, y: 0, z: this.PILA.z - 0.6, r: 1.9, icon: '💌', label: 'Leer con los gatos', fn: di(['💌 «Querida nube: gracias por las cartas. Manda atún»', '💌 «Esta sí me hizo llorar… y eso que no sé leer»', '💌 «Dice que la persona que lea esto es muy linda. ¡Eres tú!»', '💌 «Miau miau. Miau. Con cariño: miau»'], () => this.lagrima, '💖') });
    G.addInteract({ x: -28.7, y: 0, z: 3.9, r: 1.8, icon: '🐟', label: 'Pedir un pescadito', fn: () => { if (this.acto === 'pescado') return UI.toast('🐟 «¡Ahorita no, se están robando el pescado!»', 2200); this.saluda(this.chef, '🐟'); this.fx('nom', G.player.pos, 0.8); G.puff('🐟', G.player.pos.clone().add(new V3(0, 1.6, 0)), 3, 0.5); UI.toast('🐟 «Para usted, recién salidito» Ñam', 2400); } });
  },
  fx(n, p, vol) { if (typeof Sonido !== 'undefined') Sonido.fx(n, { vol, pos: p, lejos: 26, varia: 0.1 }); },
  saluda(q, e) { if (!q.libre || q.id === 'carreta') { this.globo(q, e, 1.8); return; } this.mirar(q, G.player.pos.x, G.player.pos.z); q.acc = q.sentado && q.papel ? 'amor' : 'saluda'; q.t = 2.6; q.sal = 25; this.globo(q, e, 2); },

  /* ----------------------------------------------------- escenas */
  empezar(n) {
    this.acto = n; this.ultimo = n; const Q = this['acto_' + n + '_q'].map(k => this[k]);
    Q.forEach(q => { q.libre = false; q.vel = 0; q.px = q.g.position.x; q.pz = q.g.position.z; });
    const tl = this.tl = gsap.timeline({ onComplete: () => { this.acto = null; this.tl = null; this.espera = 4 + Math.random() * 5; Q.forEach(q => { q.libre = true; q.vel = 0; q.ry = q.casa.ry; q.t = 1 + Math.random() * 2; }); } });
    this['acto_' + n](tl);
  },
  elegir() {
    if (!this.bolsa.length) this.bolsa = Object.keys(this.ZONAS).filter(n => n !== this.ultimo); const p = G.player.pos, d = n => Math.hypot(p.x - this.ZONAS[n][0], p.z - this.ZONAS[n][1]);
    this.bolsa.sort((a, b) => d(a) - d(b)); return this.bolsa.shift();
  },
  // Regresa a su puesto por varios puntos (para no atravesar paredes ni la mesa)
  ruta(tl, t, q, puntos, vel, acc) { puntos.forEach(([x, z]) => { t = this.ir(tl, t, q, x, z, vel, acc); }); return t; },

  // La maqueta quedó perfecta. Hasta que la tocan
  acto_maqueta_q: ['regla', 'nivel', 'jefe'],
  acto_maqueta(tl) {
    const { regla: A, nivel: B, jefe: J } = this, m = this.maq.position, E = this.escalones;
    this.voltea(tl, 0, B, m.x, m.z); this.hace(tl, 0.1, B, 'apunta', '✨', 1.8); this.voltea(tl, 0.4, A, m.x, m.z); this.hace(tl, 0.4, A, 'piensa', '🧐', 1.8);
    this.hace(tl, 2.4, A, 'habla', '👏', 1.6); this.hace(tl, 2.6, B, 'festeja', '😸', 1.6); tl.call(() => this.son('miau', B.g.position), null, 2.6);
    this.hace(tl, 4.4, A, 'apunta', '👉', 1.2);
    const c = 5.4; tl.call(() => this.son('cruje', B.g.position), null, c - 0.2);
    // Se van cayendo de uno en uno, como fichas
    E.forEach((e, i) => { const t = c + i * 0.13, k = e.m; tl.to(k.position, { y: 0.02 + (i % 3) * 0.03, x: e.p.x + (i % 2 ? 0.05 : -0.04), z: (i % 2 ? 1 : -1) * (0.1 + (i % 3) * 0.06), duration: 0.28, ease: 'bounce.out' }, t); tl.to(k.rotation, { x: (i % 2 ? 1 : -1) * 0.8, z: 0.5 - i * 0.2, duration: 0.25 }, t); tl.call(() => { if (i % 2) this.son('tabla', B.g.position); }, null, t + 0.12); });
    tl.to(this.nubecita.position, { y: 0.09, x: 0.3, duration: 0.5, ease: 'bounce.out' }, c + 1);
    this.hace(tl, c + 0.3, B, 'grita', '🙀', 1.8); this.hace(tl, c + 0.6, A, 'grita', '😿', 1.6); tl.call(() => this.son('maullon', B.g.position), null, c + 0.5);
    this.hace(tl, c + 2.6, J, 'puno', '💢', 2); this.voltea(tl, c + 2.8, A, B.casa.x, B.casa.z); this.voltea(tl, c + 2.8, B, A.casa.x, A.casa.z); this.hace(tl, c + 2.9, A, 'habla', '👈', 1.6); this.hace(tl, c + 3.3, B, 'puno', '👈', 1.6);
    // Y la vuelven a armar
    const r = c + 5.6; this.voltea(tl, r, A, m.x, m.z); this.voltea(tl, r, B, m.x, m.z); this.hace(tl, r, A, 'dibuja'); this.hace(tl, r, B, 'dibuja', '🔧', 1.6);
    E.forEach((e, i) => { const t = r + 0.4 + i * 0.3; tl.to(e.m.position, { x: e.p.x, y: e.p.y, z: e.p.z, duration: 0.3, ease: 'back.out(2)' }, t); tl.to(e.m.rotation, { x: 0, z: 0, duration: 0.25 }, t); });
    tl.to(this.nubecita.position, { x: 0.36, y: 0.52, duration: 0.5, ease: 'back.out(2)' }, r + 2.6); this.hace(tl, r + 3.2, A, 'piensa', '🤞', 1.6); tl.to({}, { duration: 0.1 }, r + 4.8);
  },

  // El viento se lleva los planos por la ventana y él sale corriendo por la puerta
  acto_viento_q: ['regla', 'nivel', 'red'],
  acto_viento(tl) {
    const { regla: A, nivel: B, red: C } = this, S = this.suelo;
    tl.call(() => { this.fx('whoosh-grande', A.g.position, 0.5); this.rafaga = 3.2; }, null, 0.2);
    // Cada plano sale dando vueltas; el último es el que atrapa
    const L = [0, 1, 2, 3].map(i => { const m = new THREE.Mesh(new THREE.PlaneGeometry(0.72, 0.54), this.mPlanito); m.visible = false; m.position.set(S.x - 0.7 + i * 0.3, S.y + 0.1, S.z); this.raiz.add(m); return m; });
    const fin = [[-30.8, 11.2], [-24.7, 10.9], [-29.3, 10.8], [-26.8, 10.7]];
    L.forEach((m, i) => {
      const o = 0.5 + i * 0.35, k = { v: 0 }, a = m.position.clone(), [x, z] = fin[i]; tl.call(() => { m.visible = true; this.fx('papel', m.position, 0.5); }, null, o);
      tl.to(k, { v: 1, duration: 3.6 + i * 0.5, ease: 'sine.inOut', onUpdate: () => { const v = k.v, s = Math.sin(v * Math.PI), sal = clamp(v / 0.16, 0, 1); m.position.set(lerp(a.x, x, v) + Math.sin(v * 13 + i) * 0.5 * s, lerp(a.y, v < 0.5 ? 1.5 : 0.05, v < 0.5 ? sal : clamp((v - 0.5) * 2, 0, 1)) + s * 1.1 * (v > 0.16 ? 1 : 0) * clamp((v - 0.16) * 6, 0, 1), lerp(a.z, z, Math.min(1, v * 1.15))); m.rotation.set(-1.57 + Math.sin(v * 17 + i) * 0.9 * s, v * 9 * s, Math.sin(v * 11) * s); } }, o);
    });
    this.hace(tl, 0.7, A, 'grita', '🙀', 1.5); this.hace(tl, 1, B, 'grita', '💨', 1.5); tl.call(() => this.son('maullon', A.g.position), null, 0.9);
    const e = this.ruta(tl, 1.5, A, [[-29.2, 15.0], [-28.25, 13.6], [-28.25, 11.7], [-27.1, 11.0]], 3.1, 'corre'); this.voltea(tl, 3, C, -27, 10.8); this.hace(tl, 3, C, 'mira', '❓', 1.4); this.hace(tl, 2.8, B, 'habla', '🏃', 1.6);
    const s = Math.max(e, 5.4); this.hace(tl, e, A, 'mira', '❗', 0.8);
    // Se avienta… y el plano le cae en la cara
    tl.to(A.g.position, { y: 0.75, duration: 0.28, ease: 'power2.out', yoyo: true, repeat: 1 }, s); this.hace(tl, s, A, 'festeja'); const m = L[3];
    tl.call(() => { gsap.killTweensOf(m); m.visible = false; if (!A.cara) { const H = A.g.userData.h; A.cara = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 1.1), this.mPlanito); A.cara.position.set(0.05, 0.4, -0.78); H.cabeza.add(A.cara); } A.cara.visible = true; this.fx('papel', A.g.position, 0.9); }, null, s + 0.4);
    this.hace(tl, s + 0.6, A, 'soba', '😵', 1.6); this.hace(tl, s + 1.2, C, 'rie', '😹', 2); this.voltea(tl, s + 1.2, C, -27.1, 11.0); tl.call(() => this.son('miau', C.g.position), null, s + 1.3);
    tl.call(() => { A.cara.visible = false; }, null, s + 2.6); this.hace(tl, s + 2.6, A, 'planos', '😾', 1.6);
    let t = s + 3.8; [[0, 1], [2, 2]].forEach(([i]) => { t = this.ir(tl, t, A, fin[i][0], fin[i][1] + 0.3, 2.4); this.hace(tl, t, A, 'agacha'); tl.call(() => { L[i].visible = false; this.fx('papel', A.g.position, 0.6); }, null, t + 0.4); t += 0.7; }); tl.call(() => { L[1].visible = false; this.globo(C, '📐', 1.2); }, null, s + 4.2);
    t = this.ruta(tl, t, A, [[-28.25, 11.7], [-28.25, 13.6], [-29.2, 15.0], [A.casa.x, A.casa.z]], 2.3, 'planos'); this.hace(tl, t, A, 'dibuja', '😮‍💨', 1.5); tl.call(() => { A.ry = A.casa.ry; L.forEach(m => { this.raiz.remove(m); m.geometry.dispose(); }); }, null, t + 0.1);
  },

  // Llega una carta tan grande que casi los aplasta
  acto_cartota_q: ['red', 'pluma', 'lagrima', 'brocha'],
  acto_cartota(tl) {
    const { red: C, pluma: P, lagrima: L, brocha: B } = this, c = this.cartota, X = -25.2, Z = 11.7, s = this.sombrota.material;
    this.voltea(tl, 0, C, X, Z + 1); this.hace(tl, 0, C, 'mira', '❓', 1.2); tl.to(s, { opacity: 0.35, duration: 3 }, 0.3);
    tl.call(() => { c.visible = true; c.position.set(X, 13, Z); }, null, 0.6); tl.fromTo(c.position, { y: 13 }, { y: 2.6, duration: 3.6, ease: 'sine.out' }, 0.6);
    tl.fromTo(c.rotation, { x: 0.35, z: -0.35, y: 0 }, { x: -0.3, z: 0.35, y: 1.4, duration: 1.8, ease: 'sine.inOut' }, 0.6); tl.to(c.rotation, { x: 0, z: 0, y: Math.PI * 0.95, duration: 1.8, ease: 'sine.inOut' }, 2.4);
    this.hace(tl, 1.4, P, 'mira', '🙀', 1.4); this.hace(tl, 1.7, L, 'mira', '❗', 1.2); this.hace(tl, 2, B, 'mira', '😮', 1.4);
    this.ir(tl, 2.5, C, -27.0, 11.7, 3, 'corre'); this.voltea(tl, 3.4, C, X, Z);
    const p = 4.55; tl.to(c.position, { y: 0.14, duration: 0.35, ease: 'power2.in' }, 4.2);
    tl.call(() => { s.opacity = 0; this.son('golpe', c.position); this.fx('papel', c.position, 1); this.polvo(X, 0.1, Z, 9, 1.5); G.puff('💖', new V3(X, 0.8, Z), 7, 0.55); this.estalla(X, Z); const d = G.player.pos.distanceTo(c.position); if (d < 16 && !G.cam.override) G.cam.sacude = 0.1 * (1 - d / 16); }, null, p);
    tl.to(c.scale, { x: 1.15, z: 1.15, duration: 0.09, yoyo: true, repeat: 1 }, p);
    // Todos a leerla
    this.ir(tl, p + 1, C, -26.75, 11.9, 1.9); this.voltea(tl, p + 2.2, C, X, Z); this.hace(tl, p + 2.2, C, 'agacha', '👀', 1.6);
    this.hace(tl, p + 1.2, P, 'apunta', '📖', 1.6); this.hace(tl, p + 1.5, L, 'mira', '👀', 1.6); this.hace(tl, p + 4, C, 'habla', '💬', 2); this.hace(tl, p + 5.2, L, 'llora', '😭', 2.2); this.hace(tl, p + 5.6, P, 'amor', '🥹', 2.2); this.hace(tl, p + 6.2, B, 'llora', '🥲', 2); tl.call(() => this.son('miau', L.g.position), null, p + 5.3);
    this.hace(tl, p + 7.4, C, 'festeja', '💖', 2); this.hace(tl, p + 7.6, P, 'saluda', '💕', 2); tl.call(() => { G.puff('💌', new V3(X, 0.7, Z), 6, 0.5); this.son('miau', C.g.position); }, null, p + 7.5);
    tl.to(c.scale, { x: 0.01, y: 0.01, z: 0.01, duration: 0.5, ease: 'back.in(2)' }, p + 9.4); tl.call(() => { c.visible = false; c.scale.setScalar(1); }, null, p + 10); this.ir(tl, p + 9.6, C, C.casa.x, C.casa.z, 1.8);
  },
  // Sobres que saltan al caer la carta grande
  estalla(x, z) { for (let i = 0; i < 14; i++) { const m = new THREE.Mesh(this.lluvia.geometry, this.mSobre), a = i / 14 * 6.3; m.position.set(x, 0.4, z); this.raiz.add(m); this.sueltas.push({ m, v: new V3(Math.cos(a) * rand(1.5, 3), rand(3, 5.5), Math.sin(a) * rand(1.5, 3)), w: rand(-6, 6), t: 5 }); } },

  // Bigotes le baja el pescado a Panza y se arma la correteada alrededor de la mesa
  acto_pescado_q: ['panza', 'bigotes', 'chef'],
  acto_pescado(tl) {
    const { panza: P, bigotes: B, chef: C, siesta: S } = this, M = this.MESA, f = this.platillo, k = [M.x - 0.55, 0.62, M.z + 0.2], ab = q => tl => { q.g.userData.sentado = false; q.g.position.y = 0; };
    this.hace(tl, 0, P, 'habla', '🐟', 1.6); this.hace(tl, 1.2, P, 'mira', '🎵', 1.4); this.hace(tl, 1.3, B, 'mira', '👀', 1.3); this.hace(tl, 2.2, B, 'apunta');
    // Manotazo
    tl.to(f.position, { x: B.casa.x, y: 1.0, z: B.casa.z + 0.35, duration: 0.45, ease: 'power2.out' }, 2.5); tl.call(() => { this.fx('papel', B.g.position, 0.3); f.visible = false; this.lleva(B, true); }, null, 2.95);
    this.hace(tl, 3, B, 'come', '😼', 1.2); this.hace(tl, 3.2, P, 'mira', '❓', 0.9); this.hace(tl, 4, P, 'grita', '😾', 1.4); tl.call(() => this.son('maullon', P.g.position), null, 4);
    const x0 = M.x - 1.45, x1 = M.x + 1.35, z0 = M.z - 1.55, z1 = M.z + 1.55, v = 3.3;
    tl.call(() => { [P, B].forEach(q => { q.g.userData.sentado = false; }); this.globo(B, '💨', 1.2); }, null, 4.5); tl.to([P.g.position, B.g.position], { y: 0, duration: 0.15 }, 4.5);
    // Dos vueltas; Panza siempre medio metro atrás
    const vuelta = [[x1, z0], [x1, z1], [x0, z1], [x0, z0]]; let b = this.ir(tl, 4.65, B, B.casa.x, z0, v, 'corre'); b = this.ruta(tl, b, B, vuelta.concat(vuelta), v, 'corre');
    let a = this.ir(tl, 4.65, P, P.casa.x, z1, v, 'corre'); a = this.ruta(tl, a, P, [[x0, z1], [x0, z0]].concat(vuelta, [[x1, z0]]), v, 'corre'); this.voltea(tl, 5.4, C, M.x, M.z); this.hace(tl, 5.4, C, 'puno', '💢', 2); tl.call(() => this.son('miau', C.g.position), null, 5.5);
    // Se tropieza, el pescado sale volando y le cae… al dormilón
    const t = Math.max(a, b); tl.call(() => { this.lleva(B, false); f.visible = true; f.position.copy(B.g.position); f.position.y = 1; this.son('golpe', B.g.position); this.polvo(B.g.position.x, 0.1, B.g.position.z, 5, 0.7); }, null, b); this.hace(tl, b, B, 'soba', '😵', 1.8);
    const s = S.g.position; tl.to(f.position, { x: s.x - 0.32, duration: 1, ease: 'none' }, b + 0.02); tl.to(f.position, { z: s.z, duration: 1, ease: 'none' }, b + 0.02); tl.to(f.position, { y: 2.6, duration: 0.5, ease: 'power2.out' }, b + 0.02); tl.to(f.position, { y: 0.62, duration: 0.5, ease: 'power2.in' }, b + 0.52); tl.to(f.rotation, { x: Math.PI * 4, duration: 1 }, b + 0.02);
    tl.call(() => { S.acc = 'come'; S.libre = false; this.globo(S, '😋', 2); this.fx('nom', s, 0.8); }, null, b + 1.15); tl.to(f.scale, { x: 0.01, y: 0.01, z: 0.01, duration: 0.5 }, b + 1.3);
    this.voltea(tl, t + 0.3, P, s.x, s.z); this.hace(tl, t + 0.4, P, 'grita', '🙀', 1.6); this.voltea(tl, t + 1.6, B, s.x, s.z); this.hace(tl, t + 1.7, B, 'rie', '😹', 1.8); tl.call(() => { S.acc = 'duerme'; S.libre = true; }, null, t + 3.4);
    // El chef les lleva otro
    this.hace(tl, t + 3, C, 'habla', '🐟', 1.6); const w = t + 3.2; tl.call(() => { f.scale.setScalar(1); f.rotation.set(0, 0.7, 0); f.position.set(-28.7, 0.7, 5); }, null, w); tl.to(f.position, { x: k[0], z: k[2], duration: 0.9, ease: 'none' }, w + 0.1); tl.to(f.position, { y: 2, duration: 0.45, ease: 'power2.out' }, w + 0.1); tl.to(f.position, { y: k[1], duration: 0.45, ease: 'power2.in' }, w + 0.55);
    const vP = this.ruta(tl, t + 2.4, P, [[x1, z1], [P.casa.x, z1], [P.casa.x, P.casa.z]], 2), vB = this.ruta(tl, t + 3.6, B, [[x0, z0], [B.casa.x, z0], [B.casa.x, B.casa.z]], 2);
    [[P, vP], [B, vB]].forEach(([q, h]) => { tl.call(() => { q.g.userData.sentado = true; q.ry = q.casa.ry; q.acc = 'come'; this.globo(q, q === P ? '😻' : '😇', 1.6); }, null, h); tl.to(q.g.position, { y: q.y, duration: 0.2 }, h); }); tl.to({}, { duration: 0.1 }, Math.max(vP, vB) + 1);
  },
  lleva(q, si) { if (!q.robo) { q.robo = this.pescado(0xffa25e); q.robo.scale.setScalar(1 / q.g.userData.escala); q.robo.position.set(0, 1.9, -0.1); q.g.userData.h.torso.add(q.robo); } q.robo.visible = si; if (q.bocado) q.bocado.visible = !si; },

  /* ------------------------------------------------- cada cuadro */
  update(dt, noche) {
    if (!this.on) return; if (G.scene !== this.escena || Caida.activa) { [this.tl, this.paseo].forEach(t => { if (t) t.pause(); }); return; }
    Reencuentro.update(dt);
    const p = G.player.pos, C = this.CENTRO, d = Math.hypot(p.x - C.x, p.z - C.z), t = G.time; this.foco.intensity = 0.2 + noche * 1.1;
    if (this._n !== noche) { this._n = noche; this.nocturnos.forEach(({ L, c, b }) => L.forEach(m => { m.emissive.copy(c).multiplyScalar(noche); if (b) m.emissive.add(b); })); this.luces2.forEach(m => { m.opacity = 0.12 + noche * 0.6; }); }
    const cerca = d < 32; this.raiz.visible = d < 75; if (this.tl && this.tl.paused()) this.tl.resume();
    if (!cerca) { this.gatos.forEach(q => { q.g.visible = d < 48; }); if (this.acto) this.tl.time(this.tl.duration()); return; }
    if (!this.cargoSon) { this.cargoSon = true; if (typeof Sonido !== 'undefined' && Sonido.ctx) Sonido.cargar('whoosh-grande'); }
    if (!this.acto && !G.busy) { this.espera -= dt; if (d < 21 && this.espera <= 0 && !Reencuentro.pendiente()) this.empezar(this.elegir()); }
    this.gatos.forEach(q => this.vive(q, dt, t, p)); this.carrito(dt); this.ambiente(dt, t);
  },
  EMO: { lee: '📖', llora: '😭', rie: '😹', amor: '🥹', come: '😋', dibuja: '✏️', piensa: '💭', apunta: '👉', megafono: '📢', caza: '💌', asa: '🔥', prueba: '👨‍🍳', pinta: '🎨', martilla: '🔨', habla: '💬', cafe: '☕', mira: '👀', puno: '💢', rasca: '❓' },
  vive(q, dt, t, p) {
    const g = q.g; g.visible = true; q.sal -= dt;
    if (q.libre && q.id !== 'carreta') {
      q.t -= dt; const h = Math.hypot(p.x - g.position.x, p.z - g.position.z);
      if (h < 2.9 && q.sal <= 0 && q.id !== 'siesta' && !G.busy) { this.saluda(q, ['👋', '💖', '😺'][Math.floor(Math.random() * 3)]); if (Math.random() < 0.6) this.son('miau', g.position); }
      else if (q.t <= 0) { let n = q.acc; for (let i = 0; i < 6 && n === q.acc; i++) n = q.mañas[Math.floor(Math.random() * q.mañas.length)]; q.acc = n; q.t = rand(3, 6.5); q.ry = q.casa.ry; if (Math.random() < 0.4 && this.EMO[n]) this.globo(q, this.EMO[n], 1.5); }
    }
    let d = q.ry - g.rotation.y; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; g.rotation.y += d * Math.min(1, dt * 9);
    if (q.papel) q.papel.visible = q.acc === 'lee' || q.acc === 'llora' || q.acc === 'rie'; if (q.bocado && !(q.robo && q.robo.visible)) q.bocado.visible = q.acc === 'come';
    if (GatoRugby.animar(g, dt, q.vel, q.acc)) { this.son('martillo', g.position); G.sparks(GatoRugby.puntaHerr(g), 0xffd25a, 4, 2.2); }
    if (q.id === 'siesta' && q.acc === 'duerme') { this.zz -= dt; if (this.zz <= 0) { this.zz = 2.6; this.globo(q, '💤', 2.2); } }
  },
  // Va y viene entre el montón de cartas y la puerta de la oficina (se espera si anda la pickup)
  carrito(dt) {
    const q = this.carreta; if (this.paseo) { this.paseo.paused(Cuadrilla.acto === 'camion' || this.acto === 'viento' || this.acto === 'cartota'); q.vel = this.paseo.paused() || this.quieto ? 0 : 1.1; q.acc = 'empuja'; return; }
    const ida = this.viaje++ % 2 === 0, tl = this.paseo = gsap.timeline({ onComplete: () => { this.paseo = null; } }), L = ida ? [[-28.4, 9.95], [-30.4, 10.1]] : [[-28.4, 9.95], [-24.2, 10.0]];
    this.quieto = false; q.px = q.g.position.x; q.pz = q.g.position.z; let t = 0; L.forEach(([x, z]) => { const s = Math.hypot(x - q.px, z - q.pz) / 1.05; tl.call(() => this.mirar(q, x, z), null, t); tl.to(q.g.position, { x, z, duration: s, ease: 'none' }, t); q.px = x; q.pz = z; t += s; });
    tl.call(() => { this.quieto = true; this.cargaC.visible = !ida; this.fx('papel', q.g.position, 0.6); this.globo(q, ida ? '😮‍💨' : '💌', 1.4); }, null, t); tl.to({}, { duration: 1.6 }, t);
  },
  ambiente(dt, t) {
    // Cartas que bajan meciéndose; al tocar el piso vuelven a salir de la nube
    const o = this.obj, r = this.rafaga = Math.max(0, (this.rafaga || 0) - dt);
    this.gotas.forEach((c, i) => {
      c.y -= c.v * dt; c.x += r > 0 ? dt * 1.4 : 0; if (c.y < 0.03) { c.y = rand(8.5, 11); c.x = rand(-27.4, -22.4); c.z = rand(10.9, 15.2); } const s = clamp(c.y / 0.5, 0, 1), k = clamp((10.8 - c.y) * 1.5, 0.01, 1);
      o.position.set(c.x + Math.sin(t * 1.3 + c.f) * 0.45 * s, c.y, c.z + Math.cos(t * 1.1 + c.f) * 0.3 * s); o.rotation.set(-1.57 + Math.sin(t * 1.9 + c.f) * 0.75 * s, Math.cos(t * 1.3 + c.f) * 0.5 * s, c.r + t * 0.35); o.scale.setScalar(k * (0.4 + 0.6 * s)); o.updateMatrix(); this.lluvia.setMatrixAt(i, o.matrix);
    }); this.lluvia.instanceMatrix.needsUpdate = true;
    for (let i = this.sueltas.length - 1; i >= 0; i--) { const q = this.sueltas[i]; q.t -= dt; if (q.m.position.y > 0.05 || q.v.y > 0) { q.v.y -= 7 * dt; q.v.multiplyScalar(Math.pow(0.45, dt)); q.m.position.addScaledVector(q.v, dt); q.m.rotation.x += q.w * dt; q.m.rotation.z += q.w * 0.6 * dt; } else { q.m.position.y = 0.04; q.m.rotation.x = -1.57; q.m.rotation.y = 0; } if (q.t < 0.5) q.m.scale.setScalar(Math.max(0.01, q.t * 2)); if (q.t <= 0) { this.raiz.remove(q.m); this.sueltas.splice(i, 1); } }
    // Humito del asador, pescados que se voltean y la nubecita de la maqueta
    this.humos.forEach(h => { h.t = (h.t + dt * 0.4) % 1; h.s.position.set(-28.7 + Math.sin(h.t * 5 + t) * 0.1, 0.75 + h.t * 1.4, 5); h.s.scale.setScalar(0.3 + h.t * 0.8); h.s.material.opacity = Math.sin(h.t * Math.PI) * 0.35; });
    this.asados.forEach((f, i) => { const v = Math.pow(Math.max(0, Math.sin(t * 0.8 + i * 2.2)), 14); f.position.y = 0.66 + v * 0.45; f.rotation.x = v * 3.1; });
  }
});
const GatoCampo = Campamento.POSES;
