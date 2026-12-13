'use strict';
/* =====================================================================
   LOS DOS LUGARES NUEVOS DEL LOBBY
   ☕ Café de los Enanos   : atiende a los gatitos con sus comidas favoritas;
                             cada plato servido trae una notita.
   🌷 Jardín de lo Pequeño : un jardín miniatura rosado y morado que ella decora,
                             con Apolo, Kitty y Mila (la bebé que se deja cargar),
                             cartitas colgadas y un buzón.
   Todo el contenido se edita en js/config.js.
   ===================================================================== */
const Lugares = {
  PUERTAS: { cafe: { x: 47, z: -37, sx: 47, sz: -35.2 }, jardin: { x: -44, z: -37, sx: -44, sz: -35.6 } },

  // Gatito enano hecho de bolitas, con el pelaje y las manchas que diga la configuración
  gatito(d) {
    const g = new THREE.Group(), b = new THREE.Group(); g.add(b);
    const c = new THREE.Color(d.color || '#ffc9de').getHex(), m = d.mancha ? new THREE.Color(d.mancha).getHex() : null;
    // Modelado con Sculta (_sculta/enano.sculta): se pinta con el pelaje y las manchas de cada gatito
    const M = Modelos.listos.enano;
    if (M) {
      const m2 = d.mancha2 ? new THREE.Color(d.mancha2).getHex() : null;
      Modelos.armarMascota(b, M, n => /^pelaje/.test(n) ? c : /^mancha2/.test(n) ? m2 : /^mancha/.test(n) ? m : /^(patas|cola)/.test(n) ? (m != null ? m : c) : undefined);
      g.userData = { body: b, tail: b.userData.art.cola }; return g;
    }
    const body = put(sph(0.3, c), 0, 0.3, 0, b); body.scale.set(1, 0.88, 1.25);
    put(sph(0.27, c), 0, 0.62, 0.3, b);
    [-0.15, 0.15].forEach(x => { put(cone(0.1, 0.2, c, 4), x, 0.88, 0.3, b).rotation.y = Math.PI / 4; put(cone(0.05, 0.11, 0xff9fc2, 4), x, 0.86, 0.34, b).rotation.y = Math.PI / 4; });
    const tail = new THREE.Group(); tail.position.set(0, 0.36, -0.34); put(box(0.07, 0.42, 0.07, m != null ? m : c), 0, 0.2, 0, tail); tail.rotation.x = -0.5; b.add(tail);
    [-0.1, 0.1].forEach(x => { put(new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 6), glow(0x1a1a1a)), x, 0.66, 0.54, b); put(new THREE.Mesh(new THREE.SphereGeometry(0.017, 6, 4), glow(0xffffff)), x + 0.015, 0.68, 0.585, b); put(sph(0.045, 0xff9fc2), x * 1.8, 0.57, 0.5, b); });
    put(sph(0.03, 0xff6f9f), 0, 0.6, 0.565, b);
    [[-0.17, 0.25], [0.17, 0.25], [-0.17, -0.2], [0.17, -0.2]].forEach(([x, z]) => put(sph(0.09, m != null ? m : c), x, 0.08, z, b));
    if (m != null) { put(sph(0.16, m), 0.13, 0.42, -0.08, b); put(sph(0.12, m), -0.11, 0.76, 0.26, b); }
    if (d.mancha2) { const m2 = new THREE.Color(d.mancha2).getHex(); put(sph(0.14, m2), -0.14, 0.44, 0.08, b); put(sph(0.1, m2), 0.13, 0.78, 0.24, b); put(sph(0.09, m2), 0, 0.5, -0.3, b); }
    g.userData = { body: b, tail }; return g;
  },
  // Peluche original (osito o conejito) sentado, con moño
  peluche(conejo, color) {
    const g = new THREE.Group(), c = color;
    // Modelado con Sculta (_sculta/peluche.sculta): un solo modelo, con orejas de osito o de conejito
    const M = Modelos.listos.peluche;
    if (M) {
      const otro = conejo ? /_oso$/ : /_conejo$/;
      Modelos.armarMascota(g, M, n => otro.test(n) ? null : /^(pelaje|orejas)/.test(n) ? c : undefined);
      return g;
    }
    put(sph(0.32, c), 0, 0.3, 0, g).scale.set(1, 1.05, 0.9); put(sph(0.26, c), 0, 0.76, 0.02, g);
    [-0.17, 0.17].forEach(x => { const e = put(sph(0.1, c), x, conejo ? 1.14 : 1.0, 0, g); if (conejo) e.scale.set(0.8, 2.4, 0.6); });
    [-0.26, 0.26].forEach(x => { put(sph(0.12, c), x, 0.4, 0.14, g); put(sph(0.13, c), x * 0.8, 0.1, 0.24, g); });
    put(sph(0.1, 0xffffff), 0, 0.7, 0.2, g); put(sph(0.035, 0x3a2a33), 0, 0.73, 0.29, g);
    [-0.09, 0.09].forEach(x => put(new THREE.Mesh(new THREE.SphereGeometry(0.03, 6, 5), glow(0x1a1a1a)), x, 0.82, 0.23, g));
    [-0.08, 0.08].forEach(x => put(sph(0.07, 0xff4fa3), x, 0.55, 0.22, g).scale.set(1.2, 0.8, 0.6));
    return g;
  },
  // Rótulo doble: qué es (grande) y qué se hace ahí (pequeño, dorado)
  rotulo(que, hacer, x, y, z, esc1) {
    const a = G.textSprite(que, esc1 || 0.8, '#ffffff'); a.position.set(x, y, z); G.scene.add(a);
    if (hacer) { const b = G.textSprite(hacer, (esc1 || 0.8) * 0.6, '#ffe9a8'); b.position.set(x, y - (esc1 || 0.8) * 0.85, z); G.scene.add(b); }
    return a;
  },
  // Tarjeta sobre la escena (notitas, cartas, buzón). Mientras está abierta ella no se mueve.
  card(html) { G.busy = true; Input.reset(); $('#lugar-card').innerHTML = html; $('#lugar-card').scrollTop = 0; UI.show('ov-lugar'); },
  close() { UI.hide('ov-lugar'); G.busy = false; },
  nota(titulo, texto, then, boton) {
    this.card(`<h2>${esc(titulo)}</h2><div class="nota"><p id="nota-txt"></p><span>— ${esc(CONFIG.FIRMA || 'Douglas')}</span></div><button class="btn big" id="lugar-ok">${boton || '💖 Guardarla'}</button>`);
    $('#nota-txt').textContent = texto;
    $('#lugar-ok').addEventListener('click', () => { Sfx.click(); this.close(); if (then) then(); });
  },
  acciones(extra) {
    const a = [{ id: 'jump', icon: '🦘', label: 'Saltar', key: 'Space', cls: 'blue', fn: () => { G.player.jumpQ = 0.16; } }];
    const it = G.near; if (it) a.push({ id: 'int' + it.id + it.label, icon: it.icon, label: it.label, key: 'KeyE', cls: it.cls, fn: it.fn });
    return a.concat(extra || []);
  },
  // Paredes invisibles alrededor de un piso rectangular
  bordes(hx, hz) { const inv = () => new THREE.MeshBasicMaterial({ visible: false }); [[0, -hz - 0.5, hx * 2 + 2, 1], [0, hz + 0.5, hx * 2 + 2, 1], [-hx - 0.5, 0, 1, hz * 2 + 2], [hx + 0.5, 0, 1, hz * 2 + 2]].forEach(w => G.addBox(w[0], 6, w[1], w[2], 14, w[3], 0, { material: inv() })); },

  /* ---------- Las dos entradas en el Lobby, al final de los senderos dorados ---------- */
  entradas(ep) {
    const S = G.scene, C = this.PUERTAS.cafe, J = this.PUERTAS.jardin, tira = (w, h, d, c, x, y, z) => put(new THREE.Mesh(new THREE.BoxGeometry(w, h, d), glow(c)), x, y, z, S);
    // ☕ Café de esquina de ladrillo con su barrio (ver js/barrios.js)
    Barrios.cafe(ep);
    ep.sign('☕ Café de los Enanos', 44, 14.6, -36, 1.25); ep.sub('Entra y atiende a los gatitos', 44, 13.5, -36);
    // Sin botón: la puerta se abre sola al acercarse y se entra caminando (ver Barrios.update)
    // 🌷 Arco de flores con cerquita blanca: la entrada al jardín miniatura
    const jz = J.z - 2;
    [-2.2, 2.2].forEach(o => G.addBox(J.x + o, 2, jz, 0.5, 4, 0.5, 0xffffff));
    const arco = new THREE.Mesh(new THREE.TorusGeometry(2.2, 0.26, 8, 22, Math.PI), mat(0xffffff)); put(arco, J.x, 4, jz, S);
    for (let i = 0; i <= 12; i++) { const a = i / 12 * Math.PI; put(sph(0.36, [0xff8fc8, 0xb98cff, 0xffd1ec][i % 3]), J.x + Math.cos(a) * 2.2, 4 + Math.sin(a) * 2.2, jz + (i % 2 ? 0.2 : -0.2), S); }
    for (let i = 0; i < 9; i++) [-1, 1].forEach(s => { put(box(0.2, 1.1, 0.12, 0xffffff), J.x + s * (2.9 + i * 0.75), 0.55, jz, S); });
    [-1, 1].forEach(s => put(box(6.6, 0.12, 0.08, 0xffffff), J.x + s * 5.9, 0.75, jz, S));
    tira(3.6, 4, 0.1, 0xffd9f2, J.x, 2, jz - 0.3).material = glow(0xff9ad5, { transparent: true, opacity: 0.35, depthWrite: false });
    put(new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.26, 1.6, 8), mat(0x8a5a3c)), J.x, 0.8, jz - 5, S);
    [[0, 2.5, 0, 1.3], [0.9, 2.1, 0.3, 0.9], [-0.9, 2.2, -0.2, 0.95], [0.1, 3.3, 0.2, 0.85]].forEach(p => put(sph(p[3], 0xffa8d8), J.x + p[0], p[1], jz - 5 + p[2], S));
    const pj = new THREE.PointLight(0xff9ad5, 1, 14); pj.position.set(J.x, 2.6, jz + 2); S.add(pj);
    ep.sign('🌷 Jardín de lo Pequeño', J.x, 7.6, jz, 1.25); ep.sub('Entra: planta, decora y hazte pequeña', J.x, 6.5, jz);
    // Sin botón: se entra caminando por debajo del arco (ver Barrios.update)
    Barrios.arco = { x: J.x, z: jz };
    // 🌾 La pradera de hierba alta alrededor del arco (ver js/barrios.js)
    Barrios.pradera(ep);
  }
};

/* ======================================================================
   ☕ CAFÉ DE LOS ENANOS
   ====================================================================== */
const Cafe = {
  // El café por dentro está en el mismo lugar que el edificio de la esquina: por las ventanas y la puerta se ve la calle de verdad
  enter() {
    const M = this.M = CONFIG.CAFE_MENU || [], D = CONFIG.GATOS_ENANOS || [], W = GuatemalaWorldSync;
    G.newScene(0xffd9b0); const S = G.scene; S.fog = new THREE.Fog(0xffd9b0, 60, 200);
    const hemi = new THREE.HemisphereLight(0xffffff, 0xb08a70, 0.9); S.add(hemi);
    const sun = new THREE.DirectionalLight(0xffffff, 0.8); sun.position.set(30, 50, 20); S.add(sun);
    W.montar(S, hemi, sun); W.cafe = 1; W.jardin = 0; W.cyber = 0; W.cielo = 0;
    const pasto = new THREE.Mesh(new THREE.PlaneGeometry(320, 320), new THREE.MeshLambertMaterial({ map: W.textura('pasto', 80) }));
    pasto.rotation.x = -Math.PI / 2; pasto.position.y = -0.03; pasto.userData.suelo = true; S.add(pasto);
    Barrios.cafe(null, true); Barrios.kCafe = 1; Barrios.aplicar(1, true);
    this.salon(S);

    // Barra con los platos del menú
    G.addBox(53, 0.55, -50.4, 14.4, 1.1, 1.2, 0, { material: new THREE.MeshBasicMaterial({ visible: false }) });
    put(box(14.4, 1.0, 1.1, 0xbfeee0), 53, 0.5, -50.4, S);
    for (let i = 0; i < 24; i++) put(box(0.07, 0.78, 0.03, 0xa3dcc8), 46.2 + i * 0.59, 0.52, -49.84, S);
    put(box(14.8, 0.1, 1.45, 0xd8b088), 53, 1.15, -50.4, S);
    const riel = put(new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 14.2, 8), glow(0xe8c35a)), 53, 0.24, -49.62, S); riel.rotation.z = Math.PI / 2;
    Lugares.rotulo('🍽️ La barra', 'Acércate a un plato y tómalo', 53, 3.05, -49.4, 0.6);
    Lugares.rotulo('🐾 Las mesitas', 'La nube dice qué quiere cada gatito', 53, 3.55, -41.4, 0.55);
    this.foods = M.map((f, i) => {
      const x = 53 + (i - (M.length - 1) / 2) * 1.7;
      put(new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.42, 0.08, 20), mat(0xffffff)), x, 1.24, -50.4, S);
      put(new THREE.Mesh(new THREE.TorusGeometry(0.5, 0.025, 6, 24), mat(0xffb3da)), x, 1.29, -50.4, S).rotation.x = Math.PI / 2;
      const sp = G.emojiSprite(f.icono, 1.0); sp.position.set(x, 1.9, -50.4); S.add(sp);
      G.addInteract({ x, y: 0, z: -49.2, r: 1.55, icon: f.icono, label: 'Tomar ' + f.nombre, cond: () => !this.done && this.carry !== i, fn: () => this.tomar(i) });
      return { sp, x };
    });
    // Mesitas de mármol con su sillita, y un gatito enano en su cojín
    this.queue = M.map((_, i) => i).sort(() => Math.random() - 0.5); this.served = 0; this.carry = null; this.done = false;
    const pastel = [0xffc6e2, 0xcbb2ff, 0xbfeee0, 0xfff0b8, 0xffd9c2];
    this.cats = [[-6.3, 0.5], [-3.1, 3.2], [0, 0.5], [3.1, 3.2], [6.3, 0.5]].slice(0, Math.max(1, D.length)).map(([ox, oz], i) => {
      const def = D[i] || { nombre: 'Enano', color: '#ffc9de' }, x = 53 + ox, z = -45 + oz, col = pastel[i % 5];
      put(new THREE.Mesh(new THREE.CylinderGeometry(0.95, 0.95, 0.07, 28), mat(0xfdfbff)), x, 0.95, z, S);
      put(new THREE.Mesh(new THREE.TorusGeometry(0.95, 0.03, 6, 28), mat(col)), x, 0.95, z, S).rotation.x = Math.PI / 2;
      put(new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 0.9, 10), mat(0xe8c35a)), x, 0.46, z, S);
      put(new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.45, 0.05, 18), mat(0xe8c35a)), x, 0.03, z, S);
      put(new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.09, 0.22, 10), mat(0xffffff)), x + 0.45, 1.09, z + 0.2, S);
      put(new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 6), mat([0xff7fbf, 0xb98bff, 0xffe14d][i % 3])), x + 0.45, 1.25, z + 0.2, S);
      // sillita para ella (del lado de enfrente)
      const si = new THREE.Group(); si.position.set(x, 0, z + 1.25); S.add(si);
      put(box(0.55, 0.07, 0.5, col), 0, 0.55, 0, si); put(box(0.55, 0.62, 0.06, col), 0, 0.88, 0.25, si);
      [[-0.23, -0.2], [0.23, -0.2], [-0.23, 0.2], [0.23, 0.2]].forEach(([a, c]) => put(box(0.05, 0.55, 0.05, 0xe8c35a), a, 0.27, c, si));
      G.addBox(x, 0.5, z, 1.1, 1, 1.1, 0, { material: new THREE.MeshBasicMaterial({ visible: false }) });
      put(new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.36, 0.62, 16), mat(0xffffff)), x, 0.31, z - 1.35, S);
      const coj = put(new THREE.Mesh(new THREE.SphereGeometry(0.44, 16, 10), mat(col)), x, 0.66, z - 1.35, S); coj.scale.y = 0.28;
      const esApolo = def.nombre === 'Apolo';
      const g = esApolo ? Apolo.modelo() : Lugares.gatito(def); g.position.set(x, 0.72, z - 1.35); g.scale.setScalar(esApolo ? 1.05 : 0.85); S.add(g);
      if (esApolo) Apolo.vestir(g, 'cafe', Nieve.on);
      const nube = G.emojiSprite('💭', 1.6); nube.position.set(x + 0.5, 2.45, z - 1.35); S.add(nube);
      const ped = G.emojiSprite('💖', 0.68); ped.position.set(x + 0.56, 2.6, z - 1.3); ped.renderOrder = 2; S.add(ped);
      const nm = G.textSprite(def.nombre, 0.4, '#ffffff'); nm.position.set(x, 0.32, z + 2.0); S.add(nm);
      const c = { g, def, x, z, nube, ped, order: null, hop: 0, shake: 0, ph: i * 1.3, apolo: esApolo };
      G.addInteract({ x, y: 0, z: z + 0.2, r: 2.3, get icon() { return c.order != null ? M[c.order].icono : '💖'; }, get label() { return Cafe.carry != null ? 'Servir a ' + def.nombre : def.nombre + ' quiere ' + M[c.order].nombre; }, cond: () => c.order != null && !this.done, fn: () => this.servir(c) });
      this.pide(c); return c;
    });
    // Lo que lleva en las manos flota sobre su cabeza
    this.hold = G.emojiSprite('🍽️', 0.95); this.hold.visible = false; S.add(this.hold);
    G.spawnPlayer('girl', 47, 0.2, -38.9); G.cam.yaw = 0; G.cam.pitch = 0.34; G.cam.dist = 6.5; this._sh = null;
    W.marcarSombras();
    Sfx.setMusic('happy'); this.hud();
    UI.hint(Save.data.ep2.cafe ? 'Ya los atendiste una vez… pero siempre tienen hambre 🐾' : 'Mira qué pide cada gatito, tómalo de la barra y llévaselo 🍽️ (para salir, camina a la puerta)');
    Correo.enviar('cafe', 'Entró al Café de los Enanos ☕', { mensaje: 'Entró a la cafetería de los gatitos.' }, 30000);
  },
  // Paredes, piso, techo y todos los detalles del salón (las paredes son de un solo lado: la cámara ve a través desde afuera)
  salon(S) {
    const X0 = 44.3, X1 = 61.7, Z0 = -52.7, Z1 = -37.3, H = 5, inv = () => new THREE.MeshBasicMaterial({ visible: false });
    const papel = Barrios.tex(256, 640, (c, w, h) => {
      const Y = m => (1 - m / 5) * h;
      c.fillStyle = '#ffe6f1'; c.fillRect(0, 0, w, h);
      for (let x = 0; x < w; x += 64) { c.fillStyle = '#ffd6ea'; c.fillRect(x + 20, 0, 24, Y(1.15)); }
      c.fillStyle = 'rgba(185,139,255,0.45)'; for (let y = 40; y < Y(1.2); y += 64) for (let x = 0; x < w; x += 64) { const px = x + ((y / 64) % 2 ? 32 : 0) + 6, py = y; c.beginPath(); c.arc(px - 4, py, 4.5, 0, 7); c.arc(px + 4, py, 4.5, 0, 7); c.moveTo(px - 8.5, py + 1); c.lineTo(px, py + 10); c.lineTo(px + 8.5, py + 1); c.fill(); }
      c.fillStyle = '#ffffff'; c.fillRect(0, 0, w, 22); c.fillStyle = '#f1e4f7'; c.fillRect(0, 22, w, 6);
      c.fillStyle = '#ffffff'; c.fillRect(0, Y(1.2), w, Y(1.1) - Y(1.2));
      c.fillStyle = '#cdeee2'; c.fillRect(0, Y(1.1), w, h - Y(1.1));
      c.strokeStyle = '#b2e0cf'; c.lineWidth = 5; c.strokeRect(14, Y(0.95), w / 2 - 28, Y(0.25) - Y(0.95)); c.strokeRect(w / 2 + 14, Y(0.95), w / 2 - 28, Y(0.25) - Y(0.95));
      c.fillStyle = '#ffffff'; c.fillRect(0, Y(0.15), w, h - Y(0.15));
    });
    papel.wrapS = THREE.RepeatWrapping; papel.wrapT = THREE.ClampToEdgeWrapping;
    const pm = new THREE.MeshLambertMaterial({ map: papel }); pm.shadowSide = THREE.DoubleSide;
    const pared = (eje, fijo, a0, a1, y0, y1, nor) => {
      const w = a1 - a0, h = y1 - y0, g = new THREE.PlaneGeometry(w, h), uv = g.attributes.uv;
      const espejo = (eje === 'x' && nor < 0) || (eje === 'z' && nor < 0);
      for (let i = 0; i < uv.count; i++) { const ux = uv.getX(i), uy = uv.getY(i); uv.setXY(i, (espejo ? a1 - ux * w : a0 + ux * w) / 2, (y0 + uy * h) / 5); }
      const m = new THREE.Mesh(g, pm);
      if (eje === 'x') { m.position.set((a0 + a1) / 2, (y0 + y1) / 2, fijo); m.rotation.y = nor > 0 ? 0 : Math.PI; }
      else { m.position.set(fijo, (y0 + y1) / 2, (a0 + a1) / 2); m.rotation.y = nor > 0 ? Math.PI / 2 : -Math.PI / 2; }
      S.add(m); return m;
    };
    // Norte (puerta y ventanita), sur, oeste (vidriera) y este
    pared('x', Z1, X0, 46, 0, H, -1); pared('x', Z1, 46, 48, 3.5, H, -1); pared('x', Z1, 48, 51.3, 0, H, -1);
    pared('x', Z1, 51.3, 54.7, 0, 1.2, -1); pared('x', Z1, 51.3, 54.7, 3.4, H, -1); pared('x', Z1, 54.7, X1, 0, H, -1);
    pared('x', Z0, X0, X1, 0, H, 1);
    pared('z', X0, Z0, -45.2, 0, H, 1); pared('z', X0, -45.2, -39.8, 0, 0.85, 1); pared('z', X0, -45.2, -39.8, 3.55, H, 1); pared('z', X0, -39.8, Z1, 0, H, 1);
    pared('z', X1, Z0, Z1, 0, H, -1);
    // Colisiones (la ventana es de vidrio: no se puede salir por ahí)
    [[44.15, -45, 0.3, 16.6], [61.85, -45, 0.3, 16.6]].forEach(([x, z, w, d]) => G.addBox(x, 2.5, z, w, 5, d, 0, { material: inv() }));
    G.addBox(53, 2.5, -52.85, 18, 5, 0.3, 0, { material: inv() });
    [[44, 46], [48, 62]].forEach(([a, b]) => G.addBox((a + b) / 2, 2.5, -37.15, b - a, 5, 0.3, 0, { material: inv() }));
    G.addBox(47, 1.5, -36.3, 2.4, 3, 0.6, 0, { material: inv() });
    G.addBox(53, -0.5, -45, 18, 1, 16, 0, { material: inv() });
    // Marcos blancos por dentro
    const marco = (x, y, z, w, h, ry) => { const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; S.add(g); [[0, y + h / 2 + 0.07, w + 0.3, 0.14], [0, y - h / 2 - 0.07, w + 0.3, 0.14]].forEach(([a, b, ww, hh]) => put(box(ww, hh, 0.1, 0xffffff), a, b, 0, g)); [-1, 1].forEach(s => put(box(0.14, h, 0.1, 0xffffff), s * (w / 2 + 0.07), y, 0, g)); return g; };
    marco(44.35, 2.2, -42.5, 5.4, 2.7, Math.PI / 2); marco(53, 2.3, -37.35, 3.4, 2.2, 0); marco(47, 1.75, -37.35, 2, 3.5, 0);
    // Piso de madera clara en espiga
    const piso = Barrios.tex(512, 512, (c, w, h) => {
      let sd = 3; const r = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
      c.fillStyle = '#c9a27a'; c.fillRect(0, 0, w, h);
      const L = 128, A = 32;
      for (let y = -L; y < h + L; y += A) for (let x = -L; x < w + L; x += A * 2) {
        const v = 215 + Math.floor(r() * 25), col = `rgb(${v},${v - 32},${v - 72})`;
        c.save(); c.translate(x + (y / A % 2) * A, y); c.rotate(Math.PI / 4); c.fillStyle = col; c.fillRect(0, 0, L * 0.7, A * 0.7); c.strokeStyle = 'rgba(120,80,50,0.35)'; c.strokeRect(0, 0, L * 0.7, A * 0.7); c.restore();
      }
    });
    piso.repeat.set(4.5, 4);
    const fl = new THREE.Mesh(new THREE.PlaneGeometry(17.4, 15.4), new THREE.MeshLambertMaterial({ map: piso })); fl.rotation.x = -Math.PI / 2; fl.position.set(53, 0.03, -45); fl.userData.suelo = true; S.add(fl);
    // Tapete redondo al centro y alfombrita de bienvenida
    const tap = Barrios.tex(256, 256, (c, w, h) => { [['#ffd1ec', 128], ['#ffffff', 110], ['#cbb2ff', 96], ['#fff0f8', 80]].forEach(([col, r]) => { c.fillStyle = col; c.beginPath(); c.arc(128, 128, r - 2, 0, 7); c.fill(); }); c.fillStyle = '#ff9ad5'; for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283; c.beginPath(); c.arc(128 + Math.cos(a) * 103, 128 + Math.sin(a) * 103, 6, 0, 7); c.fill(); } });
    const tp = new THREE.Mesh(new THREE.CircleGeometry(3.4, 40), new THREE.MeshLambertMaterial({ map: tap, transparent: true })); tp.rotation.x = -Math.PI / 2; tp.position.set(53, 0.05, -43.2); tp.userData.suelo = true; S.add(tp);
    const bien = Barrios.tex(256, 128, (c, w, h) => { c.fillStyle = '#e8c39a'; c.fillRect(0, 0, w, h); c.strokeStyle = '#b98a5e'; c.lineWidth = 8; c.strokeRect(6, 6, w - 12, h - 12); c.fillStyle = '#7a4a2c'; c.font = 'bold 34px "Comic Sans MS",cursive'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('Bienvenida 🐾', w / 2, h / 2); });
    const alf = new THREE.Mesh(new THREE.PlaneGeometry(1.9, 0.95), new THREE.MeshLambertMaterial({ map: bien })); alf.rotation.x = -Math.PI / 2; alf.position.set(47, 0.05, -38.1); S.add(alf);
    // Techo con vigas de madera
    const te = new THREE.Mesh(new THREE.PlaneGeometry(17.4, 15.4), mat(0xfff6ee)); te.material.shadowSide = THREE.DoubleSide; te.rotation.x = Math.PI / 2; te.position.set(53, H, -45); S.add(te);
    for (let z = -51; z <= -38; z += 2.6) put(box(17.4, 0.28, 0.32, 0xd8b088), 53, H - 0.14, z, S);
    // Lámparas colgantes (3 luces de verdad) y guirnalda de foquitos
    const lampara = (x, z, col, luz) => {
      put(new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 1.3, 4), mat(0x333333)), x, H - 0.65, z, S);
      put(new THREE.Mesh(new THREE.ConeGeometry(0.38, 0.4, 18, 1, true), mat(col, { side: THREE.DoubleSide })), x, H - 1.45, z, S);
      put(new THREE.Mesh(new THREE.SphereGeometry(0.12, 10, 8), glow(0xfff1c8)), x, H - 1.6, z, S);
      const h = GuatemalaWorldSync.brillo('rgba(255,220,150,0.7)', 2.4); h.position.set(x, H - 1.6, z); S.add(h);
      if (luz) { const l = new THREE.PointLight(0xffd6a0, luz, 15); l.position.set(x, H - 1.8, z); S.add(l); }
    };
    [[48, -50.4, 0xffc6e2], [53, -50.4, 0xbfeee0, 0.9], [58, -50.4, 0xcbb2ff], [47.5, -43.4, 0xfff0b8], [53, -43.4, 0xffc6e2, 0.8], [58.5, -43.4, 0xbfeee0]].forEach(([x, z, c, l]) => lampara(x, z, c, l));
    this.luces = [];
    [-39, -47.6].forEach(z => { for (let i = 0; i < 17; i++) { const x = 44.8 + i * 1.03, b = put(new THREE.Mesh(new THREE.SphereGeometry(0.07, 8, 6), glow([0xff7fbf, 0xffe08a, 0xb98cff, 0x8fe9ff][i % 4])), x, H - 0.35 - Math.sin(i / 16 * Math.PI) * 0.45, z, S); this.luces.push(b); } });
    // Mueble de atrás: cafetera, molino, vitrina de pasteles, repisas con frascos y peluches, y el menú de gis
    put(box(16.6, 1.0, 0.7, 0xffd1e6), 53, 0.5, -52.3, S); put(box(16.8, 0.08, 0.8, 0xffffff), 53, 1.04, -52.3, S);
    put(box(1.3, 0.75, 0.55, 0xf4f4f7), 49.5, 1.45, -52.3, S); put(box(1.3, 0.12, 0.6, 0xffb3da), 49.5, 1.88, -52.3, S);
    [-0.35, 0.35].forEach(o => { put(new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.18, 10), glow(0xcfd4dc)), 49.5 + o, 1.18, -52.0, S); put(new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.06, 0.12, 10), mat(0xffffff)), 49.5 + o, 1.12, -51.95, S); });
    put(new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.2, 0.5, 12), mat(0x8a6a5a)), 51, 1.33, -52.3, S); put(new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.3, 12), glow(0xe8f0ff, { transparent: true, opacity: 0.6 })), 51, 1.73, -52.3, S);
    const vit = put(new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.8, 0.6), new THREE.MeshLambertMaterial({ color: 0xe8f6ff, transparent: true, opacity: 0.3 })), 57.5, 1.48, -52.3, S); vit.renderOrder = 2;
    [[56.8, 0xffd1ec], [57.5, 0xfff0b8], [58.2, 0xcbb2ff]].forEach(([x, c]) => { put(new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.26, 16), mat(c)), x, 1.23, -52.3, S); put(new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 6), mat(0xff3355)), x, 1.4, -52.3, S); });
    [2.2, 3.0].forEach(y => put(box(15, 0.07, 0.38, 0xffffff), 53, y, -52.5, S));
    let sd = 7; const r = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < 22; i++) { const x = 46 + i * 0.66, y = i % 2 ? 2.2 : 3.0; if (Math.abs(x - 53) < 1.6 && y === 3.0) continue; put(new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.3 + r() * 0.15, 10), new THREE.MeshLambertMaterial({ color: [0xffd1ec, 0xcbb2ff, 0xbfeee0, 0xfff0b8, 0xffffff][i % 5], transparent: true, opacity: 0.85 })), x, y + 0.2, -52.5, S); put(new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.05, 10), mat(0xd8b088)), x, y + 0.42, -52.5, S); }
    [[46.6, 0, 0xffd1ec], [47.6, 1, 0xcbb2ff], [58.4, 0, 0xfff0b8], [59.4, 1, 0xffffff]].forEach(([x, cj, c]) => { const o = Lugares.peluche(cj, c); o.position.set(x, 3.04, -52.45); o.scale.setScalar(0.55); S.add(o); });
    const menu = Barrios.tex(512, 160, (c, w, h) => {
      c.fillStyle = '#8a5a34'; c.fillRect(0, 0, w, h); c.fillStyle = '#2a3430'; c.fillRect(10, 10, w - 20, h - 20);
      c.fillStyle = '#fff6e8'; c.font = 'bold 30px "Comic Sans MS",cursive'; c.textAlign = 'center'; c.fillText('☕ Café de los Enanos ♡', w / 2, 48);
      c.font = '34px "Segoe UI Emoji",sans-serif'; c.fillText((CONFIG.CAFE_MENU || []).map(f => f.icono).join('  '), w / 2, 112);
    });
    put(new THREE.Mesh(new THREE.PlaneGeometry(4.6, 1.44), new THREE.MeshLambertMaterial({ map: menu })), 53, 4.0, -52.66, S);
    // Banca acolchada en la vidriera (con cojines)
    put(box(0.75, 0.5, 5.2, 0xffffff), 44.7, 0.25, -42.5, S); put(box(0.72, 0.14, 5.1, 0xffc6e2), 44.7, 0.57, -42.5, S);
    [[-41], [-42.6], [-44.2]].forEach(([z], i) => { const c = put(new THREE.Mesh(new THREE.SphereGeometry(0.3, 12, 8), mat([0xcbb2ff, 0xfff0b8, 0xbfeee0][i])), 44.55, 0.85, z, S); c.scale.set(0.45, 0.9, 1); });
    G.addBox(44.7, 0.32, -42.5, 0.75, 0.64, 5.2, 0, { material: inv() });
    // Rincón con sillón lila, mesita y lámpara de pie
    put(box(0.95, 0.45, 2.7, 0xcbb2ff), 61.1, 0.3, -39.7, S); put(box(0.28, 0.85, 2.7, 0xb79cf0), 61.55, 0.78, -39.7, S);
    [-41.15, -38.25].forEach(z => put(box(0.95, 0.65, 0.22, 0xb79cf0), 61.1, 0.45, z, S));
    [-40.3, -39.1].forEach((z, i) => { const c = put(new THREE.Mesh(new THREE.SphereGeometry(0.28, 12, 8), mat(i ? 0xffd1ec : 0xfff0b8)), 61.3, 0.85, z, S); c.scale.set(0.5, 0.9, 1); });
    G.addBox(61.1, 0.5, -39.7, 0.95, 1, 2.9, 0, { material: inv() });
    put(new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 0.06, 20), mat(0xffffff)), 59.6, 0.5, -39.7, S); put(new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.5, 8), mat(0xe8c35a)), 59.6, 0.25, -39.7, S);
    const lt = G.emojiSprite('📖', 0.35); lt.position.set(59.6, 0.62, -39.7); S.add(lt);
    put(new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 1.8, 6), mat(0xe8c35a)), 61.2, 0.9, -37.9, S); put(new THREE.Mesh(new THREE.ConeGeometry(0.3, 0.35, 14, 1, true), mat(0xffd1ec, { side: THREE.DoubleSide })), 61.2, 1.95, -37.9, S);
    const fl2 = new THREE.PointLight(0xffd6a0, 0.5, 8); fl2.position.set(61.1, 1.8, -38.2); S.add(fl2);
    // Librero con libros de colores
    put(box(0.45, 3, 3.2, 0xffffff), 61.45, 1.5, -46.2, S);
    for (let y = 0.4; y < 3; y += 0.65) { put(box(0.42, 0.05, 3.1, 0xf1e4f7), 61.4, y, -46.2, S); let z = -47.65; while (z < -44.8) { const w = 0.08 + r() * 0.07, hh = 0.32 + r() * 0.18; put(box(0.3, hh, w, [0xff9ad5, 0xb98bff, 0x8fe9ff, 0xffe08a, 0xa8e6c1, 0xffffff][Math.floor(r() * 6)]), 61.35, y + 0.03 + hh / 2, z, S); z += w + 0.01; } }
    G.addBox(61.45, 1.5, -46.2, 0.45, 3, 3.2, 0, { material: inv() });
    // Rascador para gatos con un gatito dormido arriba
    put(new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 2.2, 10), mat(0xd8c49a)), 60.9, 1.1, -49.2, S);
    [0.6, 1.4, 2.2].forEach((y, i) => put(new THREE.Mesh(new THREE.CylinderGeometry(0.5 - i * 0.06, 0.5 - i * 0.06, 0.1, 16), mat([0xffd1ec, 0xcbb2ff, 0xbfeee0][i])), 60.9, y, -49.2, S));
    const dor = Lugares.gatito({ color: '#ffe9f4', mancha: '#cbb2ff' }); dor.position.set(60.9, 2.25, -49.2); dor.scale.setScalar(0.6); dor.rotation.y = -1.2; S.add(dor); this.dormido = dor;
    G.addBox(60.9, 1.1, -49.2, 0.9, 2.2, 0.9, 0, { material: inv() });
    // Plantas grandes en las esquinas
    [[45, -52.1], [45, -37.9], [61.1, -52.1]].forEach(([x, z]) => {
      put(new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.26, 0.6, 14), mat(0xffffff)), x, 0.3, z, S);
      for (let i = 0; i < 7; i++) { const a = i * 0.9, h = 0.9 + (i % 3) * 0.35, hj = put(new THREE.Mesh(new THREE.SphereGeometry(0.28, 10, 8), mat(i % 2 ? 0x4c9a48 : 0x63b65a)), x + Math.cos(a) * 0.3, h, z + Math.sin(a) * 0.3, S); hj.scale.set(1, 0.45, 1.5); hj.rotation.y = a; }
      G.addBox(x, 0.5, z, 0.7, 1, 0.7, 0, { material: inv() });
    });
    // Cuadritos en las paredes
    const cuadro = (x, y, z, ry, e, fondo) => { const tx = Barrios.tex(128, 128, (c, w, h) => { c.fillStyle = '#d8b088'; c.fillRect(0, 0, w, h); c.fillStyle = fondo; c.fillRect(10, 10, w - 20, h - 20); c.font = '64px "Segoe UI Emoji",sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(e, w / 2, h / 2 + 4); }); const m = put(new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.9), new THREE.MeshLambertMaterial({ map: tx })), x, y, z, S); m.rotation.y = ry; };
    cuadro(44.33, 2.6, -48.2, Math.PI / 2, '🐱', '#ffe3f1'); cuadro(44.33, 2.6, -50.3, Math.PI / 2, '☕', '#e9f8f2'); cuadro(44.33, 3.7, -49.25, Math.PI / 2, '🐾', '#f1e9ff');
    cuadro(56.6, 2.7, -37.33, Math.PI, '🍰', '#fff6dc'); cuadro(58.2, 2.7, -37.33, Math.PI, '💖', '#ffe3f1'); cuadro(61.67, 2.8, -42.3, -Math.PI / 2, '🌷', '#e9f8f2');
  },
  hud() { UI.top(`☕ Café de los Enanos · 🍽️ ${this.served}/${this.M.length}`); },
  pide(c) { c.order = this.queue.length ? this.queue.shift() : null; c.ped.material.map = G.emojiTex(c.order != null ? this.M[c.order].icono : '💖'); c.ped.material.needsUpdate = true; },
  tomar(i) { this.carry = i; this.hold.material.map = G.emojiTex(this.M[i].icono); this.hold.material.needsUpdate = true; this.hold.visible = true; Sfx.pop(); UI.hint('Llévale ' + this.M[i].icono + ' al gatito que lo pidió'); },
  servir(c) {
    const M = this.M;
    if (this.carry == null) { Sfx.click(); UI.toast(`${c.def.nombre} quiere ${M[c.order].icono} ${M[c.order].nombre}. Tómalo de la barra.`, 2600); return; }
    if (this.carry !== c.order) { Sfx.error(); c.shake = 0.6; UI.toast(`🙀 ${c.def.nombre} no pidió eso… quiere ${M[c.order].icono}`, 2400); return; }
    const f = M[c.order]; this.carry = null; this.hold.visible = false; this.served++; c.hop = 1; this.hud();
    Sfx.love(); if (Sfx.meow) Sfx.meow(); G.puff('💖', c.g.position.clone().add(new V3(0, 1.2, 0)), 6, 0.6);
    this.pide(c);
    Lugares.nota(`${f.icono} ${c.def.nombre} dejó una notita`, f.nota, () => { if (this.served >= M.length) this.fin(); else UI.hint('¡Siguiente pedido! 🐾'); });
  },
  fin() {
    this.done = true; const V = CONFIG.CAFE_VALE || {}, ya = Save.data.ep2.cafe;
    Save.data.ep2.cafe = true; Save.commit(); Sfx.fanfare ? Sfx.fanfare() : Sfx.unlock();
    this.cats.forEach(c => { c.hop = 1; G.puff('✨', c.g.position.clone().add(new V3(0, 1.4, 0)), 5, 0.6); });
    notificarPorCorreo('Café de los Enanos: atendió a todos los gatitos ☕💖', { mensaje: 'Sirvió los ' + this.M.length + ' platos y leyó todas las notitas y la carta del café.', veces: ya ? 'ya lo había completado antes' : 'primera vez', fecha: new Date().toLocaleString() });
    Lugares.card(`<h2>☕ La especialidad de la casa</h2><div class="final-msg" id="cafe-msg"></div>
      <div class="final-gift"><b>${esc(V.icono || '🎟️')}</b><strong>${esc(V.titulo || '')}</strong>${esc(V.detalle || '')}</div>
      <button class="btn big" id="lugar-ok">Quedarme un ratito más 🐾</button>`);
    const cancel = UI.typeText($('#cafe-msg'), CONFIG.CAFE_CARTA || '', 26); $('#cafe-msg').addEventListener('click', () => cancel(true));
    $('#lugar-ok').addEventListener('click', () => { cancel(false); Sfx.click(); Lugares.close(); UI.hint('Los enanos quedaron felices 💖'); });
  },
  update(dt) {
    const t = G.time, p = G.player, W = GuatemalaWorldSync;
    if (p) { W.actualizar(dt, p.pos); if (W.sombras && p.group !== this._sh) { this._sh = p.group; W.marcarSombras(p.group); } }
    Barrios.update(dt, t);
    if (this.dormido) this.dormido.userData.body.scale.y = 1 + Math.sin(t * 1.6) * 0.05;
    this.foods.forEach((f, i) => { f.sp.position.y = 2.0 + Math.sin(t * 2 + i) * 0.08; f.sp.material.opacity = this.carry === i ? 0.35 : 1; });
    this.luces.forEach((b, i) => b.scale.setScalar(1 + Math.sin(t * 3 + i * 1.7) * 0.25));
    this.cats.forEach(c => {
      if (c.hop > 0) c.hop = Math.max(0, c.hop - dt * 1.4); if (c.shake > 0) c.shake = Math.max(0, c.shake - dt);
      c.g.position.y = 0.72 + Math.abs(Math.sin(c.hop * Math.PI * 3)) * 0.45 * c.hop;
      c.g.rotation.y = Math.sin(t * 28) * 0.35 * c.shake + (p ? clamp(Math.atan2(p.pos.x - c.x, p.pos.z - (c.z - 1.35)), -0.9, 0.9) : 0);
      if (c.apolo) Apolo.animar(c.g, dt, 0, p ? p.pos : null, true);
      else { c.g.userData.body.scale.y = 1 + Math.sin(t * 2.4 + c.ph) * 0.03; c.g.userData.tail.rotation.z = Math.sin(t * 3 + c.ph) * 0.5; }
      const v = c.order != null || this.done; c.nube.visible = c.ped.visible = v;
      c.nube.position.y = 2.45 + Math.sin(t * 1.8 + c.ph) * 0.06; c.ped.position.y = c.nube.position.y + 0.15;
    });
    if (p) { this.hold.position.set(p.pos.x, p.pos.y + 2.75 + Math.sin(t * 4) * 0.06, p.pos.z); }
  },
  actions() { return Lugares.acciones(); },
  exit() { Lugares.close(); GuatemalaWorldSync.desmontar(); }
};
G.modes.cafe = Cafe;

/* ======================================================================
   🌷 JARDÍN DE LO PEQUEÑO
   ====================================================================== */
const Jardin = {
  ITEMS: [['🌷', 'Flor rosada'], ['🪻', 'Flor morada'], ['🍄', 'Honguito'], ['🌳', 'Arbolito mini'], ['🏮', 'Farolito'], ['🏠', 'Casita mini'], ['💗', 'Corazón']],
  sel: 0,
  enter() {
    G.newScene(0xbfe6ff); const S = G.scene, E = Save.data.ep2, W = GuatemalaWorldSync;
    S.fog = new THREE.Fog(0xe2f6ff, 60, 200);
    const hemi = new THREE.HemisphereLight(0xffffff, 0x9adca8, 1.0); S.add(hemi);
    const sol = new THREE.DirectionalLight(0xffffff, 0.8); sol.position.set(-8, 16, 10); S.add(sol);
    // Cielo, sol, luna y hora reales (como afuera), con el cielo limpio de la pradera
    W.montar(S, hemi, sol); W.jardin = 1; W.cafe = 0; W.cyber = 0; W.cielo = 0;
    G.addBox(0, -0.5, 0, 42, 1, 42, 0, { material: new THREE.MeshBasicMaterial({ visible: false }) });
    Lugares.bordes(20, 20);
    Barrios.jardinVista(S);
    for (let i = 0; i < 11; i++) { const st = put(new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.62, 0.08, 10), mat(i % 2 ? 0xffc6e2 : 0xe2ccff)), Math.sin(i * 0.9) * 0.7, 0.04, 17 - i * 2.2, S); st.scale.z = 0.8; }
    for (let i = 0; i < 54; i++) { const k = i / 54 * 4, s = Math.floor(k), f = (k - s) * 40 - 20, x = s === 0 ? f : s === 1 ? 20 : s === 2 ? -f : -20, z = s === 0 ? -20 : s === 1 ? f : s === 2 ? 20 : -f; if (Math.abs(x) < 2 && z > 19) continue; put(box(0.22, 1.2, 0.22, 0xffffff), x, 0.6, z, S); put(cone(0.16, 0.22, 0xffffff, 4), x, 1.31, z, S).rotation.y = Math.PI / 4; }
    [[0, -20, 40, 0.1], [-11.1, 20, 17.8, 0.1], [11.1, 20, 17.8, 0.1], [-20, 0, 0.1, 40], [20, 0, 0.1, 40]].forEach(w => put(box(w[2], 0.12, w[3], 0xffffff), w[0], 0.85, w[1], S));
    // Arbolito de las cartas: copa rosada y cartitas colgando
    put(new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.6, 3, 10), mat(0x8a5a3c)), 0, 1.5, -8, S);
    G.addBox(0, 1, -8, 0.9, 2, 0.9, 0, { material: new THREE.MeshBasicMaterial({ visible: false }) });
    [[0, 4.6, 0, 2.3], [1.7, 4, 0.5, 1.6], [-1.7, 4.1, -0.3, 1.7], [0.2, 5.9, 0.2, 1.5], [0.4, 4, -1.5, 1.5], [-0.4, 3.9, 1.5, 1.5]].forEach((p, i) => put(sph(p[3], i % 2 ? 0xffb6dd : 0xff9ad0), p[0], p[1], -8 + p[2], S));
    const L = CONFIG.JARDIN_CARTAS || []; this.cartas = [];
    L.forEach((_, i) => {
      const an = i / L.length * 6.283 + 0.4, g = new THREE.Group(); g.position.set(Math.cos(an) * 2.3, 3.2, -8 + Math.sin(an) * 2.3);
      put(box(0.02, 0.9, 0.02, 0xffffff), 0, -0.45, 0, g);
      const cd = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.66), glow([0xfff6e0, 0xffe3ee, 0xefe4ff][i % 3], { side: THREE.DoubleSide })); cd.position.y = -1.2; g.add(cd);
      const h = G.emojiSprite('💌', 0.3); h.position.set(0, -1.2, 0.03); g.add(h); S.add(g); this.cartas.push(g);
    });
    this.cartaN = E.jardinCarta || 0;
    G.addInteract({ x: 0, y: 0, z: -8, r: 4.6, icon: '💌', label: 'Leer una cartita', fn: () => this.leer() });
    Lugares.rotulo('💌 Arbolito de cartas', 'Acércate y lee una cartita', 0, 8.2, -8, 0.9);
    this.small = false; this.dentro = false; this.vuelta = null; G.cam.head = 1.5;
    // Casita de jardín lila
    G.addBox(-11, 1.7, -10, 5.4, 3.4, 4.4, 0xe2ccff);
    const techo = put(cone(4.4, 2.4, 0x9a6cff, 4), -11, 4.6, -10, S); techo.rotation.y = Math.PI / 4; techo.scale.z = 0.85;
    put(box(1.2, 2.1, 0.12, 0xff8fc8), -11, 1.05, -7.76, S); put(new THREE.Mesh(new THREE.BoxGeometry(1, 0.9, 0.1), glow(0xfff3c4)), -9.3, 2.1, -7.76, S); put(new THREE.Mesh(new THREE.BoxGeometry(1, 0.9, 0.1), glow(0xfff3c4)), -12.7, 2.1, -7.76, S);
    [-9.3, -12.7].forEach(x => { put(box(1.3, 0.3, 0.4, 0xffffff), x, 1.45, -7.6, S); [-0.4, 0, 0.4].forEach((o, i) => put(sph(0.17, [0xff8fc8, 0xffe08a, 0xb98cff][i]), x + o, 1.72, -7.6, S)); });
    const lc = new THREE.PointLight(0xffe2a0, 0.9, 12); lc.position.set(-11, 2.4, -6.4); S.add(lc);
    Lugares.rotulo('🏠 Casita de jardín', 'Hazte pequeña para entrar', -11, 6.9, -9, 0.8);
    G.addInteract({ x: -11, y: 0, z: -7, r: 2.4, icon: '🏠', get label() { return Jardin.small ? 'Entrar a la casita' : 'Es muy chiquita para ti…'; }, cond: () => !this.dentro, fn: () => this.small ? this.entrar() : UI.toast('Toca «Hacerme pequeña» 🔽 y vuelve a intentarlo', 2600) });
    // Peluches sentados por el jardín, en una mantita de picnic
    put(box(4.2, 0.05, 3.2, 0xffd1ec), 7.5, 0.03, 3, S); for (let i = 0; i < 4; i++) put(box(0.5, 0.06, 3.2, 0xffffff), 6 + i * 1.05, 0.035, 3, S);
    [[6.3, 2.4, 0, 0xffd1ec, 0.6], [7.6, 3.6, 1, 0xcbb2ff, -0.3], [8.8, 2.5, 0, 0xfff0b8, -0.9], [7.5, 2.1, 1, 0xffffff, 0.1], [-6, -4.5, 1, 0xffb6dd, 0.5], [-14.5, -6.6, 0, 0xcbb2ff, 0.4], [2.4, -5.6, 0, 0xffe3ee, -0.5], [-2.4, -5.8, 1, 0xfff0b8, 0.5]].forEach(p => {
      const o = Lugares.peluche(p[2], p[3]); o.position.set(p[0], 0.05, p[1]); o.rotation.y = p[4]; o.scale.setScalar(1.25); S.add(o);
    });
    put(new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.24, 0.3, 12), mat(0xffffff)), 7.5, 0.2, 3, S); const te = G.emojiSprite('🍰', 0.6); te.position.set(7.5, 0.75, 3); S.add(te);
    Lugares.rotulo('🧸 Picnic de peluches', '', 7.5, 2.6, 3, 0.6);
    this.interior();
    // Buzón para dejarle una carta
    put(new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 1.3, 8), mat(0xffffff)), 9, 0.65, -6, S);
    put(box(0.8, 0.6, 1.1, 0xff7fbf), 9, 1.55, -6, S); this.band = new THREE.Group(); this.band.position.set(9.45, 1.5, -6.3); put(box(0.06, 0.6, 0.12, 0xffe08a), 0, 0.3, 0, this.band); S.add(this.band); this.bandUp = 0;
    Lugares.rotulo('📮 Buzón', 'Déjale una carta', 9, 3.2, -6, 0.7);
    G.addInteract({ x: 9, y: 0, z: -6, r: 2.6, icon: '✍️', label: 'Escribirle una carta', cls: 'gold', fn: () => this.escribir() });
    // Letrero y casita del perrito
    put(new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 1.6, 8), mat(0xffffff)), 4.5, 0.8, 15, S);
    const lt = G.textSprite(CONFIG.JARDIN_LETRERO || '🌷', 0.6, '#ffffff'); lt.position.set(4.5, 2.1, 15); S.add(lt);
    // Camita redonda de Mila (la bebé) con su cobijita
    put(new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.22, 10, 24), mat(0xffd1ec)), 13, 0.2, 7, S).rotation.x = Math.PI / 2;
    put(new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.62, 0.14, 24), mat(0xfff6fb)), 13, 0.09, 7, S);
    put(box(0.6, 0.04, 0.45, 0xcbb2ff), 13.15, 0.18, 7.1, S).rotation.y = 0.4;
    Lugares.rotulo('🛏️ Camita de Mila', 'Cárgala: se te sube al hombro', 13, 2.6, 7, 0.5);
    // Salida
    // Salida: un arco de flores igual al de afuera; se sale caminando por debajo
    Barrios.arcoFlores(S, 0, 19.9); this.saliendo = false;
    const sal = G.textSprite('🌷 Salida al lobby', 0.5, '#ffe3f4'); sal.position.set(0, 7, 19.9); S.add(sal);
    // En el jardín solo viven Apolo (hasta que se va con ella), Kitty y Mila, la bebé
    const defs = [];
    if (!Apolo.activo()) defs.push(Object.assign({ nombre: 'Apolo' }, CONFIG.APOLO || {}, { apolo: true }));
    defs.push(Object.assign({ nombre: 'Kitty' }, CONFIG.KITTY || {}, { collar: 0xffe14d }));
    defs.push(Object.assign({ nombre: 'Mila', bebe: true, rayas: true }, CONFIG.MILA || {}, { mila: true, collar: 0xb98cff }));
    this.cats = defs.map((def, i) => {
      const esc = def.apolo ? 1.15 : def.bebe ? 0.6 : 1.0, g = def.apolo ? Apolo.modelo() : Apolo.modelo(def); g.scale.setScalar(esc);
      Apolo.vestir(g, def.apolo ? 'flores' : 'normal', Nieve.on);
      if (def.mila) g.position.set(13, 0.12, 7); else g.position.set(rand(-12, 12), 0, rand(-2, 12)); S.add(g);
      const nm = G.textSprite(def.nombre, 0.38, '#ffffff'); nm.position.y = 1.05 * 1.15 / esc; g.add(nm); nm.scale.multiplyScalar(1.25 / esc);
      const c = { g, def, tx: g.position.x, tz: g.position.z, wait: rand(0, 3), hop: 0, joy: 0, ph: i, apolo: !!def.apolo, mila: !!def.mila, nm, carga: null, ct: 0 };
      if (def.mila) { c.wait = 6; c.dormida = true; }
      G.addInteract({ get x() { return g.position.x; }, y: 0, get z() { return g.position.z; }, r: 1.9, icon: def.mila ? '🤲' : '🤚', label: (def.mila ? 'Cargar a ' : 'Acariciar a ') + def.nombre, cond: () => !c.ido && !c.carga, fn: () => this.acariciar(c) });
      return c;
    });
    // Luciérnagas
    const fn = 70, fa = new Float32Array(fn * 3); this.luc = [];
    for (let i = 0; i < fn; i++) { const o = { x: rand(-19, 19), y: rand(0.5, 4.5), z: rand(-19, 19), ph: Math.random() * 6 }; this.luc.push(o); fa.set([o.x, o.y, o.z], i * 3); }
    const fg = new THREE.BufferGeometry(); fg.setAttribute('position', new THREE.BufferAttribute(fa, 3));
    this.lucP = new THREE.Points(fg, new THREE.PointsMaterial({ color: 0xfff2a0, size: 0.22, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false })); this.lucP.frustumCulled = false; S.add(this.lucP);
    // Lo que ella ya plantó en visitas anteriores
    this.plantas = []; (E.jardin || []).forEach(p => this.poner(p.t, p.x, p.z, true));
    G.spawnPlayer('girl', 0, 0.2, 16.5); G.cam.yaw = 0; G.cam.pitch = 0.4; G.cam.dist = 9; this._sh = null;
    W.marcarSombras();
    // Evento de nieve también aquí: bolas de nieve a los gatitos (no a Mila mientras la carga)
    Nieve.montar('jardin', () => this.cats.filter(c => !c.carga).map(c => ({ g: c.g, r: 0.55, alto: 0.4, nombre: c.def.nombre, golpe: () => { c.hop = 1; c.joy = 1.4; } })),
      { zona: 18, montones: 18, excluir: c => c.mesh.position.x > 150 });
    Sfx.setMusic('finale'); this.hud(); UI.hint(Nieve.on ? '❄️ Está nevando en tu jardín: haz un muñeco o tira bolas de nieve' : 'Es tuyo: planta lo que quieras donde quieras 🌷');
    Correo.enviar('jardin', 'Entró al Jardín de lo Pequeño 🌷', { mensaje: 'Entró al jardín miniatura.', cosas_plantadas: String((E.jardin || []).length) }, 30000);
  },
  hud() { UI.top(`🌷 Jardín de lo Pequeño · ${this.plantas.length} cositas plantadas`); },
  // Miniaturas que puede plantar
  mini(t) {
    const g = new THREE.Group(), flor = (c) => { put(new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.5, 6), mat(0x4fae62)), 0, 0.25, 0, g); for (let i = 0; i < 5; i++) put(sph(0.11, c), Math.cos(i * 1.257) * 0.14, 0.55, Math.sin(i * 1.257) * 0.14, g).scale.y = 0.6; put(sph(0.08, 0xffe08a), 0, 0.57, 0, g); };
    if (t === 0) flor(0xff7fbf);
    else if (t === 1) flor(0xa77bff);
    else if (t === 2) { put(new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.12, 0.3, 8), mat(0xfff6ea)), 0, 0.15, 0, g); const cap = put(sph(0.26, 0xff6fa8), 0, 0.3, 0, g); cap.scale.y = 0.6; [[0.12, 0.42, 0.08], [-0.1, 0.43, -0.06], [0, 0.46, 0.02]].forEach(p => put(sph(0.045, 0xffffff), p[0], p[1], p[2], g)); }
    else if (t === 3) { put(new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.09, 0.3, 6), mat(0x8a5a3c)), 0, 0.15, 0, g); [[0.36, 0.5, 0.45], [0.28, 0.42, 0.75], [0.19, 0.36, 1.0]].forEach(p => put(cone(p[0], p[1], 0x63c987, 8), 0, p[2], 0, g)); put(sph(0.07, 0xffe08a), 0, 1.22, 0, g); [[0.2, 0.55, 0.15], [-0.18, 0.7, -0.1], [0.05, 0.85, 0.16]].forEach(p => put(sph(0.05, 0xff8fc8), p[0], p[1], p[2], g)); }
    else if (t === 4) { put(new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.05, 0.8, 6), mat(0x4a3a5a)), 0, 0.4, 0, g); put(new THREE.Mesh(new THREE.SphereGeometry(0.15, 10, 8), glow(0xffe2a0)), 0, 0.9, 0, g); const h = G.emojiSprite('✨', 0.5, { blending: THREE.AdditiveBlending, opacity: 0.6 }); h.position.y = 0.9; g.add(h); }
    else if (t === 5) { put(box(0.6, 0.45, 0.5, 0xfff0f8), 0, 0.225, 0, g); const r = put(cone(0.52, 0.36, 0xb98cff, 4), 0, 0.63, 0, g); r.rotation.y = Math.PI / 4; put(box(0.14, 0.26, 0.02, 0xff7fbf), 0, 0.13, 0.26, g); put(new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.12, 0.02), glow(0xfff3c4)), 0.18, 0.28, 0.26, g); }
    else { const h = G.emojiSprite('💗', 0.55); h.position.y = 0.32; g.add(h); }
    return g;
  },
  poner(t, x, z, ya) {
    const g = this.mini(t); g.position.set(x, 0, z); g.rotation.y = t === 5 ? 0 : (x * 7 + z * 3) % 6.28; g.userData.k = ya ? 1 : 0; g.scale.setScalar(ya ? 1.3 : 0.01); G.scene.add(g); this.plantas.push(g);
    // A las casitas mini que ella puso también se puede entrar cuando está pequeña
    if (t === 5) G.addInteract({ x, y: 0, z: z + 0.5, r: 1.3, icon: '🏠', label: 'Entrar a mi casita mini', cond: () => this.small && !this.dentro && !!g.parent, fn: () => this.entrar() });
  },
  // Hacerse pequeña (como un juguete más del jardín) o volver a su tamaño
  talla(peq) {
    if (peq && (this.cats || []).some(c => c.carga)) this.bajar();
    const p = G.player; this.small = peq; const k = peq ? 0.28 : 1;
    p.group.scale.setScalar(k); p.r = 0.42 * k; p.h = 1.9 * k; p.speed = peq ? 3 : 7; p.jumpV = peq ? 6.5 : 11.5;
    G.cam.head = peq ? 0.45 : 1.5; G.cam.dist = peq ? 2.8 : 9; G.cam.zoom = 1;
    Sfx.pop(); G.puff('✨', p.pos.clone().add(new V3(0, 0.6, 0)), 6, peq ? 0.3 : 0.6);
    UI.hint(peq ? 'Ahora eres chiquita: entra a la casita o a tus casitas mini 🏠' : 'Es tuyo: planta lo que quieras donde quieras 🌷');
  },
  // El interior de la casita (está aparte, lejos del jardín): camita, peluches, su dibujo y lucecitas
  X0: 300,
  interior() {
    const S = G.scene, X = this.X0, inv = () => new THREE.MeshBasicMaterial({ visible: false });
    G.addBox(X, -0.5, 0, 14, 1, 11, 0xe7a6c6);
    for (let i = 0; i < 7; i++) put(box(0.06, 0.02, 11, 0xe9a9c8), X - 6 + i * 2, 0.01, 0, S);
    [[X, -6, 16, 1], [X, 6, 16, 1], [X - 7.5, 0, 1, 13], [X + 7.5, 0, 1, 13]].forEach(w => G.addBox(w[0], 5, w[1], w[2], 12, w[3], 0, { material: inv() }));
    put(box(14, 6, 0.4, 0xe8d6ff), X, 3, -5.7, S); put(box(0.4, 6, 11, 0xdcc6ff), X - 7.2, 3, 0, S); put(box(0.4, 6, 11, 0xdcc6ff), X + 7.2, 3, 0, S);
    put(box(14, 1, 0.1, 0xff9ad5), X, 0.5, -5.45, S);
    // Camita con cobija morada y almohada
    G.addBox(X - 4.4, 0.45, -3.6, 3.4, 0.9, 3.6, 0xffffff); put(box(3.5, 0.3, 2.4, 0xb98cff), X - 4.4, 1.0, -3.0, S); put(box(2.2, 0.35, 0.9, 0xffe3f4), X - 4.4, 1.05, -4.8, S);
    put(box(3.6, 1.8, 0.25, 0xff9ad5), X - 4.4, 1.2, -5.4, S);
    [[X - 5.3, 1.25, -4.6, 0, 0xffd1ec], [X - 3.6, 1.25, -4.6, 1, 0xfff0b8]].forEach(p => { const o = Lugares.peluche(p[3], p[4]); o.position.set(p[0], p[1], p[2]); o.scale.setScalar(0.9); S.add(o); });
    // Alfombra, montaña de peluches y mesita con té
    put(new THREE.Mesh(new THREE.CylinderGeometry(2.4, 2.4, 0.05, 28), mat(0xffffff)), X + 0.5, 0.03, 0.6, S); put(new THREE.Mesh(new THREE.CylinderGeometry(1.8, 1.8, 0.06, 28), mat(0xffc6e2)), X + 0.5, 0.04, 0.6, S);
    [[4.6, -3.8, 0, 0xcbb2ff, 1.7], [5.6, -2.9, 1, 0xffd1ec, 1.3], [3.6, -4.2, 1, 0xffffff, 1.2], [5.4, -4.4, 0, 0xfff0b8, 1.5], [4.4, -2.7, 0, 0xffb6dd, 1.0]].forEach((p, i) => { const o = Lugares.peluche(p[2], p[3]); o.position.set(X + p[0], 0.05, p[1]); o.scale.setScalar(p[4]); o.rotation.y = -0.5 + i * 0.2; S.add(o); });
    G.addBox(X + 5, 0.4, 2.6, 1.6, 0.8, 1.6, 0xffffff); const tz = G.emojiSprite('☕', 0.7); tz.position.set(X + 5, 1.3, 2.6); S.add(tz);
    // Ventana con luna, su dibujo enmarcado y guirnalda de luces
    put(new THREE.Mesh(new THREE.BoxGeometry(2.6, 2.2, 0.1), glow(0x3a2a6a)), X + 1.2, 3.6, -5.45, S); put(box(2.9, 0.16, 0.2, 0xffffff), X + 1.2, 2.45, -5.4, S); put(box(0.12, 2.2, 0.16, 0xffffff), X + 1.2, 3.6, -5.4, S);
    const lu = G.emojiSprite('🌙', 0.9); lu.position.set(X + 1.8, 4, -5.3); S.add(lu);
    const D = Save.data.ep1.drawings || [], dib = D[0] || D[2] || Save.data.ep1.drawing;
    put(box(2.3, 2.3, 0.14, 0xffd54a), X + 4.6, 3.7, -5.42, S);
    if (dib) { const pm = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.MeshBasicMaterial({ map: G.imageTex(dib) })); pm.position.set(X + 4.6, 3.7, -5.33); S.add(pm); }
    else { const ph = G.emojiSprite('🎨', 1.3); ph.position.set(X + 4.6, 3.7, -5.3); S.add(ph); }
    this.guir = []; for (let i = 0; i < 13; i++) this.guir.push(put(new THREE.Mesh(new THREE.SphereGeometry(0.13, 8, 6), glow([0xff7fbf, 0xffe08a, 0xb98cff, 0x8fe9ff][i % 4])), X - 6.4 + i * 1.07, 5.5 - Math.sin(i / 12 * Math.PI) * 0.6, -5.4, S));
    const pl = new THREE.PointLight(0xffc9e6, 0.25, 20); pl.position.set(X, 4, 1); S.add(pl);
    Lugares.rotulo('🏠 Tu casita por dentro', 'Todo aquí es de tu tamaño', X, 5.2, 2, 0.6);
    put(new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.06, 1.2), glow(0xffe08a)), X, 0.04, 4.9, S);
    G.addInteract({ x: X, y: 0, z: 4.6, r: 2, icon: '🚪', label: 'Salir de la casita', cls: 'blue', fn: () => this.salirCasa() });
  },
  entrar() {
    const p = G.player; this.vuelta = p.pos.clone();
    if (typeof Sonido !== 'undefined') Sonido.fx('puerta-madera-abre', { vol: 0.6, rate: 1.25 });
    UI.fade(() => { this.dentro = true; this.talla(false); G.teleport(this.X0, 0.3, 3.2); G.cam.yaw = 0; G.cam.pitch = 0.4; G.cam.dist = 7; UI.hint('Tu casita por dentro 🧸'); this.hud(); });
    Correo.enviar('jardin_casita', 'Se hizo pequeña y entró a la casita del Jardín 🏠', { mensaje: 'Entró al interior de la casita.' }, 60000);
  },
  salirCasa() {
    if (typeof Sonido !== 'undefined') Sonido.fx('puerta-madera-cierra', { vol: 0.55, rate: 1.25 });
    UI.fade(() => { const v = this.vuelta || new V3(-11, 0.3, -5); this.dentro = false; G.teleport(v.x, 0.3, v.z + 0.8); this.talla(true); this.hud(); });
  },
  plantar() {
    const p = G.player, E = Save.data.ep2, L = E.jardin || (E.jardin = []);
    const x = clamp(p.pos.x + Math.sin(p.yaw) * 1.1, -19, 19), z = clamp(p.pos.z + Math.cos(p.yaw) * 1.1, -19, 19);
    if (L.length >= 90) { const o = this.plantas.shift(); if (o) G.scene.remove(o); L.shift(); }
    L.push({ t: this.sel, x: Math.round(x * 10) / 10, z: Math.round(z * 10) / 10 }); Save.commit();
    this.poner(this.sel, x, z); Sfx.pop(); G.puff('✨', new V3(x, 0.6, z), 3, 0.45); this.hud();
    Correo.enviar('jardin_planta', 'Está decorando su Jardín 🌷', { mensaje: 'Va plantando miniaturas en el jardín.', cosas_plantadas: String(L.length), lo_ultimo: this.ITEMS[this.sel].join(' ') }, 120000);
  },
  leer() {
    const L = CONFIG.JARDIN_CARTAS || []; if (!L.length) return;
    const i = this.cartaN % L.length; this.cartaN++; Save.data.ep2.jardinCarta = this.cartaN; Save.commit(); Sfx.love();
    Lugares.nota(`💌 Cartita ${i + 1} de ${L.length}`, L[i], null, 'Volver a colgarla 🌸');
    if (this.cartaN === L.length) notificarPorCorreo('Jardín: leyó todas las cartitas del arbolito 💌', { mensaje: 'Ya leyó las ' + L.length + ' cartitas colgadas.', fecha: new Date().toLocaleString() });
  },
  escribir() {
    Lugares.card(`<h2>📮 Buzón</h2><p>${esc(CONFIG.JARDIN_BUZON || '')}</p>
      <textarea class="input" id="buzon-txt" rows="6" maxlength="1500" placeholder="Escribe aquí tu carta…"></textarea><p class="tiny" id="buzon-note"></p>
      <button class="btn big" id="buzon-send">📮 Enviar carta</button><button class="btn ghost" id="lugar-ok">Ahora no</button>`);
    $('#lugar-ok').addEventListener('click', () => { Sfx.click(); Lugares.close(); });
    $('#buzon-send').addEventListener('click', () => {
      const v = $('#buzon-txt').value.trim(); if (!v) { Sfx.error(); $('#buzon-note').textContent = 'La carta está en blanco 🥺'; return; }
      const E = Save.data.ep2, B = E.buzon || (E.buzon = []); B.push({ t: v.slice(0, 1500), f: new Date().toLocaleString() }); if (B.length > 8) B.shift(); Save.commit();
      notificarPorCorreo('💌 Te dejó una carta en el buzón del Jardín', { carta: v, fecha: new Date().toLocaleString() });
      Lugares.close(); this.bandUp = 1; Sfx.unlock(); G.puff('💌', new V3(9, 2.2, -6), 5, 0.6); UI.toast('📮 Tu carta ya va en camino 💖', 2800);
    });
  },
  acariciar(c) {
    // Apolo: al acariciarlo por primera vez se queda con ella para siempre
    if (c.apolo && !Apolo.activo()) { c.ido = true; G.scene.remove(c.g); this.cats = this.cats.filter(x => x !== c); Apolo.adoptar(c.g.position.clone()); return; }
    if (c.mila) return this.cargar(c);
    c.joy = 1.6; c.hop = 1; Sfx.love(); if (!(typeof Sonido !== 'undefined' && Sonido.fx('ronroneo', { vol: 0.6, pos: c.g.position, lejos: 20 })) && Sfx.meow) Sfx.meow(); G.puff('💕', c.g.position.clone().add(new V3(0, 1, 0)), 5, 0.5); UI.toast(`${c.def.nombre} ronronea 💕`, 1600); },
  // 🐾 Mila: ella la carga en el pecho; a los segundos Mila trepa y se le sienta en el hombro
  cargar(c) {
    if (this.small) { UI.toast('Estás muy chiquita para cargarla 🙈 Vuelve a tu tamaño', 2200); return; }
    c.carga = 'pecho'; c.ct = 0; c.dormida = false; c.nm.visible = false; Sfx.love(); if (Sfx.meow) Sfx.meow();
    G.puff('💕', c.g.position.clone().add(new V3(0, 0.6, 0)), 6, 0.4);
    UI.toast('🤍 Mila se acurruca en tu pecho…', 2200);
    Correo.enviar('jardin_mila', 'Cargó a Mila en el Jardín 🐾', { mensaje: 'Cargó a Mila, la gatita bebé, y se le subió al hombro.' }, 120000);
  },
  bajar() {
    const c = this.cats.find(x => x.carga), p = G.player; if (!c || !p) return;
    const fw = new V3(Math.sin(p.yaw), 0, Math.cos(p.yaw));
    c.carga = null; c.nm.visible = true; c.g.position.set(p.pos.x + fw.x * 1.1, p.pos.y, p.pos.z + fw.z * 1.1); c.g.rotation.set(0, p.yaw + Math.PI, 0);
    c.tx = c.g.position.x; c.tz = c.g.position.z; c.wait = 3; c.hop = 0.6; c.joy = 1.2; Sfx.pop();
    G.puff('🐾', c.g.position.clone().add(new V3(0, 0.4, 0)), 4, 0.35);
  },
  // Dónde va Mila mientras la carga: en el pecho, trepando o sentadita en el hombro
  milaCarga(c, dt) {
    const p = G.player, g = c.g; if (!p) return;
    c.ct += dt; if (c.carga === 'pecho' && c.ct > 2.6) { c.carga = 'sube'; c.ct = 0; }
    if (c.carga === 'sube' && c.ct > 1.1) { c.carga = 'hombro'; c.ct = 0; UI.toast('🐾 ¡Mila se te subió al hombro!', 2000); G.puff('💗', g.position.clone().add(new V3(0, 0.4, 0)), 4, 0.3); }
    const y = p.yaw, fw = new V3(Math.sin(y), 0, Math.cos(y)), rt = new V3(Math.cos(y), 0, -Math.sin(y)), H = this.alto || 1.9;
    const pecho = p.pos.clone().addScaledVector(fw, 0.34).add(new V3(0, H * 0.5, 0));
    const hombro = p.pos.clone().addScaledVector(rt, -0.24).addScaledVector(fw, -0.04).add(new V3(0, H * 0.74, 0));
    let k = c.carga === 'pecho' ? 0 : c.carga === 'hombro' ? 1 : Math.min(1, c.ct / 1.1); k = k * k * (3 - 2 * k);
    g.position.copy(pecho).lerp(hombro, k); g.position.y += Math.sin(k * Math.PI) * 0.25;
    g.rotation.set(c.carga === 'sube' ? -0.6 * Math.sin(k * Math.PI) : 0, y, 0);
    Apolo.animar(g, dt, c.carga === 'sube' ? 2.2 : 0, null, c.carga !== 'sube');
    // En el hombro le hace cariñito con la cabeza de vez en cuando
    if (c.carga === 'hombro') { const U = g.userData, n = Math.max(0, Math.sin(G.time * 0.9)); U.cab.rotation.y = 0.55 * n; U.cab.rotation.z = 0.25 * n; }
  },
  update(dt) {
    const t = G.time, p = G.player, W = GuatemalaWorldSync;
    if (p) { W.actualizar(dt, p.pos); if (W.sombras && p.group !== this._sh) { this._sh = p.group; W.marcarSombras(p.group); } }
    const noche = Barrios.jardinUpdate(dt, t);
    // Salir caminando por el arco de flores
    if (p && !this.saliendo && !this.dentro && p.pos.z > 19.25 && Math.abs(p.pos.x) < 1.7) { this.saliendo = true; G.go('lobby', { at: 'jardin' }); }
    this.cartas.forEach((g, i) => { g.rotation.z = Math.sin(t * 1.3 + i) * 0.16; g.rotation.x = Math.sin(t * 1.1 + i * 2) * 0.1; });
    this.guir.forEach((b, i) => b.scale.setScalar(1 + Math.sin(t * 3 + i * 1.7) * 0.25));
    this.band.rotation.z = lerp(this.band.rotation.z, this.bandUp ? 0 : -1.5, Math.min(1, dt * 5));
    this.cats.forEach(c => {
      if (c.carga) return this.milaCarga(c, dt);
      if (c.dormida) { Apolo.animar(c.g, dt, 0, p ? p.pos : null, true); if (p && Math.hypot(p.pos.x - c.g.position.x, p.pos.z - c.g.position.z) < 3.2) { c.dormida = false; c.joy = 1.5; } return; }
      const g = c.g; if (c.hop > 0) c.hop = Math.max(0, c.hop - dt * 1.5); if (c.joy > 0) c.joy -= dt;
      let dx = c.tx - g.position.x, dz = c.tz - g.position.z; const dist = Math.hypot(dx, dz);
      if (c.joy > 0 && p) { g.rotation.y = Math.atan2(p.pos.x - g.position.x, p.pos.z - g.position.z); dx = dz = 0; }
      else if (dist > 0.15) { g.position.x += dx / dist * 1.5 * dt; g.position.z += dz / dist * 1.5 * dt; g.rotation.y = Math.atan2(dx, dz); }
      else { c.wait -= dt; if (c.wait <= 0) { c.wait = rand(1.5, 5); c.tx = rand(-17, 17); c.tz = rand(-5, 17); } }
      const mv = dist > 0.15 && c.joy <= 0;
      g.position.y = Math.abs(Math.sin(c.hop * Math.PI * 3)) * 0.5 * c.hop * (c.mila ? 0.6 : 1); Apolo.animar(g, dt, mv ? (c.mila ? 1.1 : 1.5) : 0, p ? p.pos : null, false);
    });
    this.plantas.forEach(g => { if (g.userData.k < 1) { g.userData.k = Math.min(1, g.userData.k + dt * 3); const k = g.userData.k; g.scale.setScalar(1.3 * (k + Math.sin(k * Math.PI) * 0.35)); } });
    const a = this.lucP.geometry.attributes.position.array;
    this.luc.forEach((o, i) => { a[i * 3] = o.x + Math.sin(t * 0.5 + o.ph) * 1.2; a[i * 3 + 1] = o.y + Math.sin(t * 0.8 + o.ph * 2) * 0.5; a[i * 3 + 2] = o.z + Math.cos(t * 0.4 + o.ph) * 1.2; });
    this.lucP.geometry.attributes.position.needsUpdate = true; this.lucP.material.opacity = (0.65 + Math.sin(t * 2.2) * 0.25) * clamp(noche * 1.4, 0, 1); this.lucP.visible = noche > 0.15;
    Nieve.update(dt); if (Nieve.copos) Nieve.copos.visible = !this.dentro;
  },
  actions() {
    const I = this.ITEMS[this.sel];
    const mila = (this.cats || []).some(c => c.carga) ? [{ id: 'bajarMila', icon: '🐾', label: 'Bajar a Mila', key: 'KeyG', cls: 'blue', fn: () => this.bajar() }] : [];
    if (this.dentro) return Lugares.acciones(mila);
    return Lugares.acciones(mila.concat([
      { id: 'talla' + this.small, icon: this.small ? '🔼' : '🔽', label: this.small ? 'Tamaño normal' : 'Hacerme pequeña', key: 'KeyR', cls: 'gold', fn: () => this.talla(!this.small) },
      { id: 'plant' + this.sel, icon: I[0], label: 'Plantar', key: 'KeyF', cls: 'green', fn: () => this.plantar() },
      { id: 'sel' + this.sel, icon: '🔁', label: 'Cambiar', key: 'KeyQ', cls: 'dark', fn: () => { this.sel = (this.sel + 1) % this.ITEMS.length; Sfx.click(); UI.toast(this.ITEMS[this.sel].join(' '), 1100); } }
    ].concat(Nieve.acciones())));
  },
  exit() { Lugares.close(); G.cam.head = 1.5; G.cam.zoom = 1; GuatemalaWorldSync.desmontar(); }
};
G.modes.jardin = Jardin;
