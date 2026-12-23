'use strict';
/* =====================================================================
   🐱 APOLO
   El gatito blanco cremita, hecho con más detalle (cachetes esponjosos,
   ojos con pupila, bigotes, patitas con almohadillas y cola articulada).
   · Camina, trota, se sienta, se lame la patita, parpadea, mueve las
     orejas y la cola, y salta cuando ella salta.
   · Cuando ella lo acaricia en el Jardín, ya no se separa de ella: la
     sigue a todos lados (lobby, ciudad, café, pradera, jardín).
   · Tiene una variante por lugar: lentes de neón en la ciudad, boina en el
     café, corona de flores en el jardín, aureola y alitas en las
     escaleras y bufanda cuando nieva.
   ===================================================================== */
const Apolo = {
  f: null,

  activo() { return !!(Save.data.ep2 && Save.data.ep2.apolo); },
  conf() { return CONFIG.APOLO || {}; },

  /* ------------------------------------------------------------- modelo */
  // Sin opciones es Apolo; con { pelaje, puntas, ojos, manchas, rayas, bebe } sirve para Kitty y Mila
  modelo(op) {
    const C = op || this.conf(), g = new THREE.Group(), b = new THREE.Group(); g.add(b);
    const os = !!C.rayas;   // el pelaje gris no lleva el brillito cremita (si no, se ve blanco)
    const piel = mat(new THREE.Color(C.pelaje || '#f3e8dc').getHex(), { emissive: os ? 0x0c0c10 : 0x3a332c }), sombra = mat(new THREE.Color(C.puntas || '#e6d2bf').getHex(), { emissive: os ? 0x060608 : 0x2e2620 });
    const blanco = mat(0xfffaf4, { emissive: 0x3a3836 }), rosa = mat(0xf2a3b3, { emissive: 0x2a1418 }), S = (r, m, x, y, z, p) => put(new THREE.Mesh(new THREE.SphereGeometry(r, 14, 10), m), x, y, z, p || b);
    // Cuerpo: pecho, panza y cadera, con el lomo un poquito más oscuro
    S(0.2, piel, 0, 0.42, 0.2).scale.set(1, 1, 1.1);
    S(0.21, piel, 0, 0.4, -0.02).scale.set(1, 0.95, 1.35);
    S(0.205, piel, 0, 0.42, -0.26).scale.set(1.02, 1, 1);
    S(0.16, sombra, 0, 0.5, -0.06).scale.set(1.05, 0.55, 1.7);
    S(0.13, blanco, 0, 0.36, 0.3).scale.set(1, 1.1, 0.8);                  // pechera esponjosa
    // Cabeza
    const cab = new THREE.Group(); cab.position.set(0, 0.62, 0.36); b.add(cab);
    S(0.17, piel, 0, 0, 0, cab).scale.set(1.08, 0.95, 1);
    [-1, 1].forEach(s => S(0.09, piel, s * 0.095, -0.045, 0.06, cab).scale.set(1, 0.9, 0.9));      // cachetes
    [-1, 1].forEach(s => S(0.055, blanco, s * 0.036, -0.062, 0.135, cab));                         // hocico
    S(0.05, blanco, 0, -0.105, 0.1, cab);
    const nariz = put(new THREE.Mesh(new THREE.ConeGeometry(0.024, 0.03, 3), rosa), 0, -0.03, 0.172, cab); nariz.rotation.set(Math.PI / 2 + 0.3, 0, Math.PI);
    S(0.05, sombra, 0, 0.08, 0.1, cab).scale.set(0.6, 0.4, 1);                                      // manchita de la frente
    // Ojos con iris, pupila rasgada y brillito (parpadean)
    const ojos = [], iris = glow(new THREE.Color(C.ojos || '#8fc4e6').getHex());
    [-1, 1].forEach(s => {
      const o = new THREE.Group(); o.position.set(s * 0.068, 0.018, 0.138); o.rotation.y = s * 0.35; cab.add(o);
      S(0.043, iris, 0, 0, 0, o).scale.set(1, 0.82, 0.5);
      S(0.043, glow(0x111111), 0, 0, 0.006, o).scale.set(0.28, 0.78, 0.5);
      S(0.011, glow(0xffffff), 0.014, 0.016, 0.022, o);
      ojos.push(o);
    });
    // Orejas (se mueven)
    const orejas = [-1, 1].map(s => {
      const o = new THREE.Group(); o.position.set(s * 0.095, 0.115, -0.005); o.rotation.z = -s * 0.28; cab.add(o);
      const e = put(new THREE.Mesh(new THREE.ConeGeometry(0.075, 0.15, 4), piel), 0, 0.07, 0, o); e.rotation.y = Math.PI / 4; e.scale.z = 0.55;
      const i = put(new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.11, 4), rosa), 0, 0.06, 0.018, o); i.rotation.y = Math.PI / 4; i.scale.z = 0.35;
      put(new THREE.Mesh(new THREE.ConeGeometry(0.03, 0.05, 4), sombra), 0, 0.14, 0, o).rotation.y = Math.PI / 4;
      return o;
    });
    // Bigotes
    const bm = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.85 });
    [-1, 1].forEach(s => [-0.12, 0, 0.12].forEach(a => { const w = put(new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.004, 0.004), bm), s * 0.14, -0.06, 0.13, cab); w.rotation.set(0, -s * 0.25, s * a); }));
    // Patitas: hombro/cadera → pata → patita con almohadilla
    const patas = [[-0.1, 0.24, 0], [0.1, 0.24, 1], [-0.11, -0.26, 1], [0.11, -0.26, 0]].map(([x, z, fase], i) => {
      const p = new THREE.Group(); p.position.set(x, 0.38, z); b.add(p);
      if (i > 1) S(0.095, piel, 0, -0.02, -0.02, p).scale.set(0.9, 1.2, 1.2);                     // muslo
      put(new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.045, 0.22, 10), piel), 0, -0.13, 0, p);
      const lo = new THREE.Group(); lo.position.y = -0.22; p.add(lo);
      put(new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.042, 0.14, 10), piel), 0, -0.06, 0, lo);
      S(0.056, blanco, 0, -0.14, 0.02, lo).scale.set(1, 0.6, 1.3);
      S(0.02, rosa, 0, -0.165, 0.035, lo).scale.set(1.3, 0.4, 1);
      return { p, lo, fase };
    });
    // Cola articulada en 7 partes (la punta más oscurita)
    const cola = new THREE.Group(); cola.position.set(0, 0.5, -0.42); b.add(cola);
    let padre = cola; const juntas = [];
    for (let i = 0; i < 7; i++) {
      const j = new THREE.Group(); j.position.y = i ? 0.085 : 0; padre.add(j); juntas.push(j);
      const r = 0.05 - i * 0.004;
      put(new THREE.Mesh(new THREE.CylinderGeometry(r * 0.92, r, 0.1, 9), i > 4 ? sombra : piel), 0, 0.045, 0, j);
      S(r, i > 4 ? sombra : piel, 0, 0.09, 0, j);
      padre = j;
    }
    cola.rotation.x = -0.9;
    // Manchas de calicó (Kitty): parches naranja y negro en el lomo y la cabeza
    if (C.manchas && C.manchas.length) {
      const M = C.manchas.map(c => mat(new THREE.Color(c).getHex(), { emissive: 0x1a1410 }));
      [[0.1, 0.5, -0.22, 0.14, 0], [-0.12, 0.47, 0.02, 0.12, 1], [0.02, 0.53, -0.36, 0.1, 1], [-0.07, 0.44, -0.3, 0.11, 0], [0.13, 0.44, 0.14, 0.09, 1]].forEach(([x, y, z, r, k]) => S(r, M[k % M.length], x, y, z).scale.set(0.9, 0.55, 1.2));
      S(0.075, M[0], -0.075, 0.06, 0.03, cab).scale.set(1, 0.9, 1.1); S(0.06, M[1 % M.length], 0.085, 0.07, 0.0, cab).scale.set(1, 0.8, 1.1);
      orejas[0].children[0].material = M[0]; orejas[1].children[0].material = M[1 % M.length];
      juntas.forEach((j, i) => { if (i > 3) j.children.forEach(o => { o.material = M[1 % M.length]; }); });
    }
    // Rayitas atigradas (Mila): franjas en el lomo, la cola y la "M" de la frente
    if (C.rayas) {
      for (let i = 0; i < 6; i++) S(0.2, sombra, 0, 0.47, 0.18 - i * 0.1).scale.set(1.08, 0.42, 0.16);
      [-1, 0, 1].forEach(s => S(0.04, sombra, s * 0.04, 0.1, 0.1, cab).scale.set(0.35, 1.1, 0.6));
      [-1, 1].forEach(s => S(0.05, sombra, s * 0.12, 0.03, 0.05, cab).scale.set(0.25, 0.9, 0.7));
      juntas.forEach((j, i) => { if (i % 2) S(0.052 - i * 0.004, sombra, 0, 0.05, 0, j).scale.set(1.05, 0.35, 1.05); });
    }
    // Bebé de un mes: cabezota, orejas grandes, cola cortita y ojos enormes
    if (C.bebe) {
      cab.scale.setScalar(1.32); cab.position.set(0, 0.6, 0.33); orejas.forEach(o => o.scale.setScalar(1.15));
      ojos.forEach(o => o.children.forEach(m => m.scale.multiplyScalar(1.18))); cola.scale.setScalar(0.72); b.scale.z = 0.9;
    }
    // Accesorios por lugar
    const acc = {};
    const grupo = (n, parent) => { const a = new THREE.Group(); a.visible = false; (parent || b).add(a); acc[n] = a; return a; };
    const collar = grupo('collar');
    const cm = new THREE.Mesh(new THREE.TorusGeometry(0.115, 0.018, 8, 22), mat(C.collar != null ? C.collar : 0xff7fbf)); cm.rotation.x = Math.PI / 2 - 0.5; put(cm, 0, 0.52, 0.33, collar);
    put(new THREE.Mesh(new THREE.SphereGeometry(0.028, 10, 8), mat(0xffd54a, { emissive: 0x554400 })), 0, 0.46, 0.43, collar);
    const cyb = grupo('cyber');
    put(new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.05, 0.03), glow(0x22e0ff, { transparent: true, opacity: 0.8 })), 0, 0.64, 0.52, cyb);
    put(new THREE.Mesh(new THREE.BoxGeometry(0.27, 0.012, 0.035), glow(0xff3fd0)), 0, 0.668, 0.52, cyb);
    const cn = new THREE.Mesh(new THREE.TorusGeometry(0.115, 0.02, 8, 22), glow(0x22e0ff)); cn.rotation.x = Math.PI / 2 - 0.5; put(cn, 0, 0.52, 0.33, cyb);
    const caf = grupo('cafe', cab);
    const boina = S(0.13, mat(0xc98fa8), 0.02, 0.13, -0.01, caf); boina.scale.set(1.1, 0.35, 1.05); boina.rotation.z = -0.25;
    put(new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.04, 6), mat(0xc98fa8)), 0.03, 0.18, -0.01, caf);
    const del = grupo('mandil'); const mo = new THREE.Mesh(new THREE.TorusGeometry(0.115, 0.02, 8, 22), mat(0xffd1ec)); mo.rotation.x = Math.PI / 2 - 0.5; put(mo, 0, 0.52, 0.33, del);
    [-1, 1].forEach(s => { const l = S(0.04, mat(0xff8fc8), s * 0.045, 0.47, 0.44, del); l.scale.set(1, 0.7, 0.5); }); S(0.022, mat(0xff8fc8), 0, 0.47, 0.45, del);
    const flo = grupo('flores', cab), fc = [0xff7fbf, 0xb98bff, 0xffe14d, 0xffffff, 0xffb3da];
    for (let i = 0; i < 9; i++) { const a = -0.3 + i / 8 * (Math.PI + 0.6); S(0.03, mat(fc[i % 5]), Math.cos(a) * 0.15, 0.1 + Math.sin(a) * 0.03, Math.sin(a) * 0.08 - 0.02, flo); if (i % 2) S(0.022, mat(0x5aae4a), Math.cos(a + 0.15) * 0.15, 0.09, Math.sin(a + 0.15) * 0.08 - 0.03, flo); }
    const cie = grupo('cielo');
    const hal = new THREE.Mesh(new THREE.TorusGeometry(0.1, 0.014, 8, 22), glow(0xffe9a0)); hal.rotation.x = Math.PI / 2; put(hal, 0, 0.9, 0.34, cie);
    const halo = W_brillo('rgba(255,235,160,0.8)', 0.5); if (halo) { halo.position.set(0, 0.9, 0.34); cie.add(halo); }
    [-1, 1].forEach(s => { const w = S(0.12, mat(0xffffff, { emissive: 0x333344 }), s * 0.17, 0.58, -0.05, cie); w.scale.set(0.2, 0.9, 1.1); w.rotation.z = -s * 0.6; });
    const nie = grupo('nieve');
    const buf = new THREE.Mesh(new THREE.TorusGeometry(0.12, 0.035, 8, 20), mat(0xff4f6a)); buf.rotation.x = Math.PI / 2 - 0.5; put(buf, 0, 0.51, 0.33, nie);
    put(new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.16, 0.03), mat(0xffffff)), 0.07, 0.4, 0.42, nie).rotation.z = 0.2;
    put(new THREE.Mesh(new THREE.SphereGeometry(0.7, 8, 6), new THREE.MeshBasicMaterial({ visible: false })), 0, 0.45, 0, g);     // zona táctil
    g.userData = { body: b, tail: cola, cab, ojos, orejas, patas, juntas, acc, w: 0, idle: 0, parp: 2, var: null, salto: 0, lame: 0, oreja: 3, apolo: true };
    if (C.glb) this.ponerGLB(g, C.glb);
    return g;
  },

  /* ------------------------------------------- modelos hechos en Sculta */
  // Mila viene de un .glb modelado con Sculta (_sculta/mila.sculta). Sus piezas se cuelgan del mismo
  // "esqueleto" de modelo() (cuerpo, cabeza, ojos, orejas y patas), así que camina, parpadea, voltea
  // la carita y se sube al hombro igual que antes. Si el archivo no carga, se queda la versión de bolitas.
  glbs: {},
  precargar(url) {
    if (!url || this.glbs[url]) return this.glbs[url];
    const e = this.glbs[url] = { escena: null, falta: [], error: false };
    if (!THREE.GLTFLoader) { e.error = true; return e; }
    new THREE.GLTFLoader().load(url, gl => {
      gl.scene.traverse(m => {
        if (!m.isMesh) return;
        const c = m.material.color.clone().convertLinearToSRGB().getHex();   // el .glb guarda colores lineales
        m.material = /^(ojo|pupila|brillo)/.test(m.name) ? glow(c) : mat(c, { emissive: 0x0c0c10 });
      });
      e.escena = gl.scene; e.falta.splice(0).forEach(g => this.ponerGLB(g, url));
    }, undefined, err => { e.error = true; e.falta.length = 0; console.warn('No cargó ' + url, err); });
    return e;
  },
  ponerGLB(g, url) {
    const e = this.precargar(url);
    if (!e || e.error) return;
    if (!e.escena) { e.falta.push(g); return; }
    const U = g.userData, b = U.body;
    // Pose de descanso mientras se cuelgan las piezas (por si ya se estaba moviendo cuando terminó de cargar)
    const nodos = [b, U.cab, ...U.ojos, ...U.orejas, ...U.patas.map(P => P.p), ...U.patas.map(P => P.lo)];
    const antes = nodos.map(o => [o.position.clone(), o.quaternion.clone(), o.scale.clone()]);
    U.patas.forEach(P => { P.p.rotation.set(0, 0, 0); P.lo.rotation.set(0, 0, 0); });
    U.ojos.forEach(o => { o.scale.y = 1; }); b.rotation.set(0, 0, 0); b.position.set(0, 0, 0); b.scale.y = 1; U.cab.rotation.set(0, 0, 0);
    // Se esconden las bolitas (menos la colita articulada y los accesorios por lugar)
    const deja = new Set([U.tail, ...Object.values(U.acc)]);
    const esconder = o => { if (deja.has(o)) return; if (o.isMesh) o.visible = false; o.children.forEach(esconder); };
    esconder(b);
    U.acc.collar.children.slice().forEach(o => U.acc.collar.remove(o));   // ya trae su collar morado
    const m = e.escena.clone(true); g.add(m); g.updateMatrixWorld(true);
    const piezas = []; m.traverse(o => { if (o.isMesh) piezas.push(o); });
    // Los ojitos parpadean desde su centro: se mueve el punto de giro al centro de cada ojo nuevo
    U.ojos.forEach((oj, i) => {
      const iris = piezas.find(o => (o.name || o.parent.name) === 'ojo_' + i); if (!iris) return;
      const c = new THREE.Box3().setFromObject(iris).getCenter(new V3());
      oj.position.copy(U.cab.worldToLocal(c)); antes[nodos.indexOf(oj)][0].copy(oj.position);
    });
    g.updateMatrixWorld(true);
    piezas.forEach(o => {
      const n = o.name || (o.parent && o.parent.name) || '', i = +(n.match(/_(\d)$/) || [0, 0])[1];
      const destino = /^cab_/.test(n) ? U.cab
        : /^(ojo|pupila|brillo)_/.test(n) ? U.ojos[i]
        : /^(oreja|dentro)_/.test(n) ? U.orejas[i]
        : /^pata_/.test(n) ? U.patas[i].p
        : /^(pie|calcetin)_/.test(n) ? U.patas[i].lo
        : b;
      destino.attach(o);
    });
    g.remove(m);
    nodos.forEach((o, k) => { o.position.copy(antes[k][0]); o.quaternion.copy(antes[k][1]); o.scale.copy(antes[k][2]); });
    U.glb = url;
  },

  // Viste a Apolo según el lugar (con un pequeño destello al cambiar)
  vestir(g, v, nieve) {
    const U = g.userData, A = U.acc;
    if (U.var === v && U.nieve === nieve) return;
    const antes = U.var; U.var = v; U.nieve = nieve;
    A.collar.visible = v !== 'cyber' && !nieve; A.cyber.visible = v === 'cyber'; A.cafe.visible = A.mandil.visible = v === 'cafe';
    A.flores.visible = v === 'flores'; A.cielo.visible = v === 'cielo'; A.nieve.visible = !!nieve;
    if (antes != null && g.parent) G.puff('✨', g.position.clone().add(new V3(0, 0.8, 0)), 4, 0.4);
  },

  /* -------------------------------------------------------- animaciones */
  // mv: velocidad (m/s) · mirar: punto al que voltea la cabeza · sentado: forzar sentado
  animar(g, dt, mv, mirar, sentado) {
    const U = g.userData, t = G.time, b = U.body;
    U.idle = mv > 0.3 ? 0 : U.idle + dt;
    const sit = sentado || U.idle > 1.4, ks = Math.min(1, dt * 6);
    U.sitK = lerp(U.sitK || 0, sit ? 1 : 0, ks);
    const corre = clamp((mv - 3.5) / 3, 0, 1), amp = 0.55 + corre * 0.35;
    if (mv > 0.3) U.w += dt * (5 + mv * 1.6);
    const andar = clamp(mv / 1.2, 0, 1) * (1 - U.sitK);
    U.patas.forEach((P, i) => {
      const s = Math.sin(U.w + (P.fase ? Math.PI : 0) + (corre && i > 1 ? 0.6 : 0)) * amp * andar;
      let a = s, a2 = Math.max(0, -s) * 0.9;
      if (i > 1) { a = lerp(a, -1.25, U.sitK); a2 = lerp(a2, 2.3, U.sitK); }          // patas de atrás dobladas al sentarse
      else a = lerp(a, 0.55, U.sitK);
      P.p.rotation.x = a; P.lo.rotation.x = i > 1 ? -a2 * 0.6 : a2 * 0.5;
    });
    // Se lame la patita cuando lleva rato sentado
    if (U.sitK > 0.9) { U.lame -= dt; if (U.lame < -9) U.lame = 2.6; } else U.lame = Math.min(U.lame, 0);
    const lame = U.lame > 0 ? Math.sin(Math.min(1, U.lame / 2.6) * Math.PI) : 0;
    U.patas[0].p.rotation.x -= lame * 2.1; U.patas[0].lo.rotation.x = lame * 1.6;
    b.rotation.x = lerp(0, -0.5, U.sitK) + (mv > 0.3 ? Math.sin(U.w * 2) * 0.03 : 0);
    b.position.y = -0.1 * U.sitK + (mv > 0.3 ? Math.abs(Math.sin(U.w)) * 0.03 * (1 + corre) : Math.sin(t * 2.2) * 0.006);
    b.position.z = -0.08 * U.sitK;
    b.scale.y = 1 + Math.sin(t * 2.4) * 0.012;
    // Cabeza: mira hacia ella (o lame la patita)
    let hy = 0, hx = 0;
    if (mirar) { const dx = mirar.x - g.position.x, dz = mirar.z - g.position.z; hy = clamp(Math.atan2(dx, dz) - g.rotation.y, -3, 3); hy = Math.atan2(Math.sin(hy), Math.cos(hy)); hy = clamp(hy, -0.9, 0.9); }
    hx = lerp(0, 0.35, U.sitK) + lame * 0.55;
    U.cab.rotation.y = lerp(U.cab.rotation.y, hy * (1 - lame), Math.min(1, dt * 4)); U.cab.rotation.x = lerp(U.cab.rotation.x, hx, Math.min(1, dt * 5));
    U.cab.rotation.z = Math.sin(t * 0.7) * 0.05 * U.sitK;
    // Parpadea
    U.parp -= dt; if (U.parp < 0) U.parp = 2.5 + Math.random() * 3; const oj = U.parp < 0.13 ? 0.12 : 1;
    U.ojos.forEach(o => { o.scale.y = lerp(o.scale.y, oj, 0.6); });
    // Orejas que se mueven de vez en cuando
    U.oreja -= dt; if (U.oreja < 0) U.oreja = 2 + Math.random() * 5; const tw = U.oreja < 0.25 ? Math.sin(U.oreja / 0.25 * Math.PI) * 0.5 : 0;
    U.orejas[0].rotation.z = 0.28 + tw; U.orejas[1].rotation.z = -0.28;
    // Cola: en curva que ondula; sentado la enrosca a un lado
    U.juntas.forEach((j, i) => {
      j.rotation.x = (i ? 0.16 : 0) + Math.sin(t * 2.2 - i * 0.6) * 0.08 * (1 - U.sitK) + U.sitK * (i ? 0.25 : 0.9);
      j.rotation.z = Math.sin(t * (mv > 0.3 ? 4 : 1.6) - i * 0.5) * (mv > 0.3 ? 0.12 : 0.18) + U.sitK * (i ? 0.22 : 0.4);
    });
    U.tail.rotation.x = lerp(-0.9, 0.3, U.sitK);
  },

  /* ------------------------------------------------ compañero de ella */
  variante() {
    const m = G.modeName, W = GuatemalaWorldSync;
    if (m === 'jardin') return 'flores';
    if (m === 'cafe') return 'cafe';
    if (m === 'lobby') {
      if ((W.cyber || 0) > 0.5) return 'cyber'; if ((W.cafe || 0) > 0.5) return 'cafe';
      if ((W.jardin || 0) > 0.5) return 'flores'; if ((W.cielo || 0) > 0.5) return 'cielo';
    }
    return 'normal';
  },
  // Se llama cada vez que cambia de lugar
  montar(modo, desde) {
    this.f = null;
    if (!this.activo() || !G.player || !['lobby', 'jardin'].includes(modo)) return;
    const p = G.player, g = this.modelo(), o = desde || p.pos.clone().add(new V3(-1.2, 0, 1));
    g.position.set(o.x, p.pos.y, o.z); G.scene.add(g);
    this.f = { g, scene: G.scene, vel: new V3(), miau: 12 + Math.random() * 10, salto: 0, y: p.pos.y };
    this.vestir(g, this.variante(), typeof Nieve !== 'undefined' && Nieve.on);
    G.addInteract({ get x() { return g.position.x; }, get y() { return g.position.y; }, get z() { return g.position.z; }, r: 1.7, icon: '🤚', label: 'Acariciar a ' + (this.conf().nombre || 'Apolo'), cls: 'gold', fn: () => this.mimar() });
    if (GuatemalaWorldSync.sombras) GuatemalaWorldSync.marcarSombras(g);
  },
  mimar() {
    if (!this.f) return; const g = this.f.g;
    g.userData.idle = 3; this.f.salto = 0.5; Sfx.love(); if (Sfx.meow) Sfx.meow();
    G.puff('💕', g.position.clone().add(new V3(0, 0.9, 0)), 6, 0.45);
    UI.toast((this.conf().nombre || 'Apolo') + ' ronronea 💕', 1600);
  },
  update(dt) {
    const f = this.f, p = G.player; if (!f || !p || f.scene !== G.scene) return;
    const g = f.g, fw = new V3(Math.sin(p.yaw), 0, Math.cos(p.yaw)), rt = new V3(Math.cos(p.yaw), 0, -Math.sin(p.yaw));
    // En la casa puede ir a su plato o a su camita (js/casa-usos.js)
    const pd = this.pedido && typeof Casa !== 'undefined' && Casa.est && Casa.est.items[this.pedido.it]; if (this.pedido && (!pd || !Jardin.dentro)) this.pedido = null;
    const tx = pd ? pd.p[0] + Jardin.X0 + (this.pedido.modo === 'come' ? 0.45 : 0) : p.pos.x - fw.x * 1.3 - rt.x * 0.95, tz = pd ? pd.p[2] : p.pos.z - fw.z * 1.3 - rt.z * 0.95;
    let dx = tx - g.position.x, dz = tz - g.position.z; const d = Math.hypot(dx, dz);
    if (d > 28 && !pd) { g.position.set(tx, p.pos.y, tz); f.y = p.pos.y; G.puff('✨', g.position.clone().add(new V3(0, 0.5, 0)), 4, 0.4); return; }
    const vObj = d > 0.35 ? Math.min(9.5, d * 2.6) : 0, k = Math.min(1, dt * 5);
    f.vel.x = lerp(f.vel.x, d > 0.001 ? dx / d * vObj : 0, k); f.vel.z = lerp(f.vel.z, d > 0.001 ? dz / d * vObj : 0, k);
    g.position.x += f.vel.x * dt; g.position.z += f.vel.z * dt;
    const sp = Math.hypot(f.vel.x, f.vel.z);
    if (sp > 0.3) { const ang = Math.atan2(f.vel.x, f.vel.z), dif = Math.atan2(Math.sin(ang - g.rotation.y), Math.cos(ang - g.rotation.y)); g.rotation.y += dif * Math.min(1, dt * 8); }
    // Brinca con ella
    if (p.vel.y > 4 && f.salto <= 0 && d < 4) f.salto = 0.55;
    if (p.onGround) f.y = lerp(f.y, p.pos.y, Math.min(1, dt * 6));
    let sy = 0; if (f.salto > 0) { f.salto = Math.max(0, f.salto - dt); const a = 1 - f.salto / 0.55; sy = Math.sin(a * Math.PI) * 0.9; }
    g.position.y = f.y + sy;
    this.animar(g, dt, sp, pd ? null : p.pos, !!pd && this.pedido.modo === 'duerme' && this.pedido.en); if (pd && this.pedido.en && this.pedido.modo === 'come') { g.rotation.y = -Math.PI / 2; g.userData.cab.rotation.x = 0.7 + Math.sin(G.time * 9) * 0.12; }
    if (sy > 0.05) { const P = g.userData.patas; P.forEach((q, i) => { q.p.rotation.x = i > 1 ? 0.7 : -0.8; }); }
    this.vestir(g, this.variante(), typeof Nieve !== 'undefined' && Nieve.on);
    // Maúlla de vez en cuando
    f.miau -= dt; if (f.miau < 0) { f.miau = 18 + Math.random() * 22; G.puff('💬', g.position.clone().add(new V3(0, 1, 0)), 1, 0.5); if (Sfx.meow) Sfx.meow(); }
  },

  // En el Jardín: al acariciarlo por primera vez, se queda con ella para siempre
  adoptar(desde) {
    if (this.activo()) return;
    Save.data.ep2.apolo = true; Save.commit();
    Sfx.unlock ? Sfx.unlock() : Sfx.love();
    UI.toast('💕 ' + (this.conf().nombre || 'Apolo') + ' ya no se separa de ti: te va a acompañar a todos lados', 4200);
    notificarPorCorreo('🐱 Apolo ya la acompaña a todos lados', { mensaje: 'Lo acarició en el Jardín y ahora Apolo la sigue por todo el juego.', fecha: new Date().toLocaleString() });
    this.montar(G.modeName, desde);
    if (this.f) G.puff('💖', this.f.g.position.clone().add(new V3(0, 1, 0)), 10, 0.6);
  }
};
// Brillo suave (usa el de mundo.js si existe)
function W_brillo(col, s) { return (typeof GuatemalaWorldSync !== 'undefined' && GuatemalaWorldSync.brillo) ? GuatemalaWorldSync.brillo(col, s) : null; }
