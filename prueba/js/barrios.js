'use strict';
/* =====================================================================
   LOS OTROS DOS MUNDOS DEL LOBBY
   ☕ Barrio del Café: el café es un edificio de esquina de ladrillo (la
      esquina apunta a la plaza, así se ven las dos fachadas en perspectiva),
      con banquetas, calles, kiosko, casas vecinas y edificios modernos de
      vidrio. Al acercarse, los vecinos se levantan y la tarde se pone dorada.
   🌾 Pradera del Jardín: un césped enorme de hierba alta que se mueve con el
      viento, flores silvestres, un árbol grande con columpio, mariposas de
      día y luciérnagas de noche.
   ===================================================================== */
const Barrios = {
  kCafe: 0, kJardin: 0, vecinos: [], vientos: [], mariposas: [], swing: null, luci: null, polen: null, letrero: null,

  /* ------------------------------------------------------------ utilidades */
  tex(w, h, pintar) {
    const cv = document.createElement('canvas'); cv.width = w; cv.height = h; pintar(cv.getContext('2d'), w, h);
    const t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; return t;
  },
  // Caja cuyas caras repiten la textura según su tamaño real (tw × th metros por repetición)
  cajaUV(w, h, d, tw, th) {
    const g = new THREE.BoxGeometry(w, h, d), uv = g.attributes.uv, caras = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
    for (let f = 0; f < 6; f++) for (let v = 0; v < 4; v++) { const i = f * 4 + v; uv.setXY(i, uv.getX(i) * caras[f][0] / tw, uv.getY(i) * caras[f][1] / th); }
    return g;
  },
  rnd: null,
  inv() { return new THREE.MeshBasicMaterial({ visible: false }); },

  ladrillo() {
    return this.tex(512, 512, (c, W, H) => {
      let seed = 77; const r = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
      c.fillStyle = '#7b3f2c'; c.fillRect(0, 0, W, H);
      const rh = 32, rw = 64;
      for (let y = 0, f = 0; y < H; y += rh, f++) for (let x = -(f % 2) * rw / 2; x < W; x += rw) {
        const v = r(), col = v < 0.12 ? '#e59a68' : v < 0.5 ? '#c9633e' : v < 0.85 ? '#d2704a' : '#b9553a';
        c.fillStyle = col; c.fillRect(x + 3, y + 3, rw - 6, rh - 6);
        c.fillStyle = 'rgba(255,255,255,0.08)'; c.fillRect(x + 3, y + 3, rw - 6, 4);
        if (v < 0.12) { c.strokeStyle = '#3a1d12'; c.lineWidth = 3; c.strokeRect(x + 3, y + 3, rw - 6, rh - 6); }
        if (r() < 0.25) { c.strokeStyle = 'rgba(60,25,15,0.5)'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(x + 8 + r() * 20, y + 8); c.lineTo(x + 20 + r() * 30, y + rh - 8); c.stroke(); }
      }
      for (let i = 0; i < 2500; i++) { c.fillStyle = `rgba(0,0,0,${r() * 0.12})`; c.fillRect(r() * W, r() * H, 2, 2); }
    });
  },
  estuco() {
    return this.tex(256, 256, (c, W, H) => {
      let seed = 19; const r = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
      c.fillStyle = '#f3efe7'; c.fillRect(0, 0, W, H);
      for (let i = 0; i < 1800; i++) { c.fillStyle = `rgba(90,80,70,${r() * 0.07})`; c.fillRect(r() * W, r() * H, 3, 3); }
      const x0 = W * 0.27, x1 = W * 0.73, y0 = H * 0.2, y1 = H * 0.72;
      c.fillStyle = '#ffffff'; c.fillRect(x0 - 8, y0 - 8, x1 - x0 + 16, y1 - y0 + 16);
      const g = c.createLinearGradient(x0, y0, x1, y1); g.addColorStop(0, '#5e7fa6'); g.addColorStop(1, '#25374f'); c.fillStyle = g; c.fillRect(x0, y0, x1 - x0, y1 - y0);
      c.fillStyle = 'rgba(255,255,255,0.28)'; c.beginPath(); c.moveTo(x0 + 10, y1); c.lineTo(x0 + 40, y0); c.lineTo(x0 + 56, y0); c.lineTo(x0 + 26, y1); c.fill();
      c.fillStyle = '#ffffff'; c.fillRect((x0 + x1) / 2 - 3, y0, 6, y1 - y0); c.fillRect(x0, (y0 + y1) / 2 - 3, x1 - x0, 6);
      c.fillStyle = '#d9d2c4'; c.fillRect(x0 - 14, y1 + 8, x1 - x0 + 28, 10);
    });
  },
  vidrio() {
    return this.tex(256, 256, (c, W, H) => {
      const g = c.createLinearGradient(0, 0, W, H); g.addColorStop(0, '#9cc8ea'); g.addColorStop(0.5, '#4f86b8'); g.addColorStop(1, '#2d5c8c');
      c.fillStyle = g; c.fillRect(0, 0, W, H);
      c.fillStyle = 'rgba(255,255,255,0.22)'; for (let i = -2; i < 4; i++) { c.beginPath(); c.moveTo(i * 90, H); c.lineTo(i * 90 + 70, 0); c.lineTo(i * 90 + 95, 0); c.lineTo(i * 90 + 25, H); c.fill(); }
      c.fillStyle = '#dfe7ee'; c.fillRect(0, 0, W, 6); c.fillRect(0, H / 2 - 3, W, 6); c.fillRect(0, 0, 6, H); c.fillRect(W / 2 - 3, 0, 6, H);
    });
  },

  /* ================================================== ☕ BARRIO DEL CAFÉ */
  // Esquina del café: (44, -37). Fachada norte z = -37 (ve a la plaza) y fachada oeste x = 44.
  // interior = true: se arma para el modo Café (el café por dentro y la calle de afuera, que se ve por las ventanas)
  cafe(ep, interior) {
    const S = G.scene, W = GuatemalaWorldSync;
    let seed = 404; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647, R = (a, b) => a + rnd() * (b - a);
    this.vecinos = []; this.mariposas = []; this.vientos = []; this.luci = null; this.polen = null; this.swing = null; this.cruzando = false;
    const IN = { x0: 43.6, x1: 62.4, z0: -53.4, z1: -36.6 }, dentro = (x0, z0, x1, z1) => interior && x1 > IN.x0 && x0 < IN.x1 && z1 > IN.z0 && z0 < IN.z1;
    const X0 = 44, Z1 = -37, Hc = 9.6, cx = 50, cz = -43;

    /* ---- calles: asfalto pintado con banquetas, cebras y rayas ---- */
    Ciudad.lienzo(22, -90, 68, 70, 1024, 0.0, -2, (c, s, cw, ch) => {
      let sd = 9; const r = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
      const P = (x, z) => [(x - 22) * s, (z + 90) * s];
      const asf = (x0, z0, x1, z1) => { const [a, b] = P(x0, z0), [e, f] = P(x1, z1); c.fillRect(a, b, e - a, f - b); };
      c.fillStyle = '#3a3b42'; asf(32.5, -90, 90, -25.5);
      for (let i = 0; i < 14000; i++) { const v = 50 + Math.floor(r() * 30); c.fillStyle = `rgba(${v},${v},${v + 6},0.6)`; c.fillRect(r() * cw, r() * ch * 0.92, 2, 2); }
      c.fillStyle = '#5b5b60'; asf(40.5, -90, 90, -33.5);                       // patio interior de la manzana (bajo los edificios)
      const linea = (x0, z0, x1, z1, col, w, raya) => { c.strokeStyle = col; c.lineWidth = w * s; c.setLineDash(raya ? [raya * s, raya * s] : []); c.beginPath(); c.moveTo(...P(x0, z0)); c.lineTo(...P(x1, z1)); c.stroke(); c.setLineDash([]); };
      linea(22, -29.5, 90, -29.5, '#f2c94c', 0.14, 1.4); linea(36.5, -90, 36.5, -33.5, '#f2c94c', 0.14, 1.4);
      linea(22, -25.8, 90, -25.8, 'rgba(240,240,240,0.7)', 0.12); linea(32.8, -90, 32.8, -25.8, 'rgba(240,240,240,0.7)', 0.12);
      const cebra = (x, z, vertical) => { c.fillStyle = 'rgba(245,245,240,0.85)'; for (let i = -4; i <= 4; i++) { const [px, pz] = vertical ? P(x + i * 0.85, z) : P(x, z + i * 0.85); vertical ? c.fillRect(px - 0.25 * s, pz - 1.3 * s, 0.5 * s, 2.6 * s) : c.fillRect(px - 1.3 * s, pz - 0.25 * s, 2.6 * s, 0.5 * s); } };
      cebra(36.5, -35.6, true); cebra(42.6, -29.5, false); cebra(30.4, -29.5, false);
      c.fillStyle = '#f2c94c'; [[34, -40], [38.6, -60], [52, -27.6], [70, -31.4]].forEach(([x, z]) => { const [px, pz] = P(x, z); c.font = `bold ${0.9 * s}px system-ui`; c.textAlign = 'center'; c.fillText('ALTO', px, pz); });
      c.strokeStyle = 'rgba(20,20,24,0.7)'; c.lineWidth = 1.4;
      for (let i = 0; i < 30; i++) { let x = r() * cw, y = r() * ch; c.beginPath(); c.moveTo(x, y); for (let k = 0; k < 5; k++) { x += (r() - 0.5) * 1.6 * s; y += (r() - 0.5) * 1.6 * s; c.lineTo(x, y); } c.stroke(); }
      [[36.5, -45], [60, -29.5]].forEach(([x, z]) => { const [px, pz] = P(x, z); c.fillStyle = '#26262c'; c.beginPath(); c.arc(px, pz, 0.6 * s, 0, 7); c.fill(); c.strokeStyle = '#6a6a70'; c.lineWidth = 2; c.beginPath(); c.arc(px, pz, 0.45 * s, 0, 7); c.stroke(); });
      // La calle se deshace en pedacitos hacia el pasto (no hay corte recto)
      Ciudad.deshacer(c, s, cw, ch, 22, -90, (x, z) => clamp((x - 22) / 7, 0, 1) * clamp((-z - 20) / 4, 0, 1), 1.1);
    });
    // Banquetas de baldosa (rayadas como en el dibujo), con su bordillo
    const banq = this.tex(256, 256, (c, w, h) => {
      c.fillStyle = '#d8c48f'; c.fillRect(0, 0, w, h); c.strokeStyle = '#8c7a50'; c.lineWidth = 4; c.strokeRect(0, 0, w, h); c.beginPath(); c.moveTo(w / 2, 0); c.lineTo(w / 2, h); c.moveTo(0, h / 2); c.lineTo(w, h / 2); c.stroke();
      c.strokeStyle = 'rgba(90,70,40,0.55)'; c.lineWidth = 2; for (let i = 0; i < 14; i++) { const x = Math.random() * w, y = Math.random() * h; c.beginPath(); c.moveTo(x, y); c.lineTo(x + 30, y + 20); c.moveTo(x + 30, y); c.lineTo(x, y + 20); c.stroke(); }
    });
    const bm = new THREE.MeshLambertMaterial({ map: banq }), bord = mat(0x9a9a92);
    const banqueta = (x0, z0, x1, z1) => {
      const w = x1 - x0, d = z1 - z0, m = new THREE.Mesh(this.cajaUV(w, 0.18, d, 2, 2), bm); m.position.set((x0 + x1) / 2, 0.09, (z0 + z1) / 2); m.userData.suelo = true; S.add(m);
      G.addBox((x0 + x1) / 2, 0.09, (z0 + z1) / 2, w, 0.18, d, 0, { material: this.inv() });
    };
    banqueta(40.5, -37, 90, -33.5); banqueta(40.5, -90, 44, -37);
    put(box(49.6, 0.22, 0.25, 0x9a9a92), 65.25, 0.11, -33.5, S).userData.suelo = true;
    put(box(0.25, 0.22, 56.6, 0x9a9a92), 40.5, 0.11, -61.7, S).userData.suelo = true;

    /* ---- el café: ladrillo, esquina hacia la plaza ---- */
    const lad = new THREE.MeshLambertMaterial({ map: this.ladrillo() }), crema = mat(0xeedcbc), oscuro = mat(0x3a2a24);
    if (!interior) {
    const cuerpo = new THREE.Mesh(this.cajaUV(12, Hc, 12, 4, 4), [lad, lad, mat(0x5a4a44), lad, lad, lad]); cuerpo.position.set(cx, Hc / 2, cz); S.add(cuerpo);
    // Colisión del edificio con un hueco en la puerta (para poder meterse al marco y entrar caminando)
    G.addBox(cx, Hc / 2, cz - 0.3, 12, Hc, 11.4, 0, { material: this.inv() });
    [[44, 46], [48, 56]].forEach(([a, c]) => G.addBox((a + c) / 2, Hc / 2, -37.3, c - a, Hc, 0.6, 0, { material: this.inv() }));
    put(new THREE.Mesh(new THREE.BoxGeometry(12.25, 0.55, 12.25), mat(0x5a3d33)), cx, 0.28, cz, S);         // zócalo
    put(new THREE.Mesh(new THREE.BoxGeometry(12.35, 0.28, 12.35), crema), cx, 5, cz, S);                     // cornisa entre pisos
    put(new THREE.Mesh(new THREE.BoxGeometry(12.7, 0.5, 12.7), crema), cx, Hc + 0.25, cz, S);               // cornisa de arriba
    put(new THREE.Mesh(new THREE.BoxGeometry(12.2, 0.6, 12.2), lad), cx, Hc + 0.8, cz, S);                  // pretil
    // Por la puerta abierta se alcanza a ver el café por dentro
    const huecoT = this.tex(128, 256, (c, w, h) => { const gg = c.createLinearGradient(0, 0, 0, h); gg.addColorStop(0, '#ffe1b0'); gg.addColorStop(1, '#c98a5e'); c.fillStyle = gg; c.fillRect(0, 0, w, h); c.fillStyle = '#ffd1ec'; c.fillRect(0, h * 0.7, w, h * 0.3); c.fillStyle = '#fff6d8'; c.beginPath(); c.arc(w * 0.5, h * 0.18, 14, 0, 7); c.fill(); c.fillStyle = '#bfeee0'; c.fillRect(w * 0.15, h * 0.52, w * 0.7, h * 0.2); });
    put(new THREE.Mesh(new THREE.PlaneGeometry(1.8, 3.3), new THREE.MeshBasicMaterial({ map: huecoT })), 47, 1.82, Z1 - 0.58, S);
    }
    // Sillares en la esquina (como en el dibujo, ladrillos claros que sobresalen)
    if (!interior) for (let y = 0.85, i = 0; y < Hc; y += 0.62, i++) { const a = i % 2 ? 0.95 : 0.55, b = i % 2 ? 0.55 : 0.95; put(new THREE.Mesh(new THREE.BoxGeometry(a, 0.52, b), mat(0xe8a070)), X0 + a / 2 - 0.08, y, Z1 - b / 2 + 0.08, S); }
    // Vidriera de la fachada oeste, con el café adentro (brilla de noche)
    const vitT = this.tex(512, 256, (c, w, h) => {
      const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#ffd9a0'); g.addColorStop(1, '#a8613a'); c.fillStyle = g; c.fillRect(0, 0, w, h);
      c.fillStyle = '#5a3420'; c.fillRect(0, h * 0.62, w, h * 0.38); c.fillStyle = '#7a4a2c'; c.fillRect(0, h * 0.62, w, 10);
      [0.18, 0.5, 0.82].forEach(x => { c.strokeStyle = '#3a2418'; c.lineWidth = 3; c.beginPath(); c.moveTo(x * w, 0); c.lineTo(x * w, h * 0.22); c.stroke(); c.fillStyle = '#fff1c0'; c.beginPath(); c.arc(x * w, h * 0.26, 16, 0, 7); c.fill(); });
      [[0.3, 0.66], [0.68, 0.66]].forEach(([x, y]) => { c.fillStyle = '#4a2c1c'; c.fillRect(x * w - 40, y * h - 30, 80, 10); c.fillRect(x * w - 4, y * h - 20, 8, 40); });
      c.fillStyle = 'rgba(255,255,255,0.35)'; [[60, 160], [100, 150], [300, 320], [340, 310]].forEach(([a, b]) => { c.beginPath(); c.moveTo(a, h); c.lineTo(b, 0); c.lineTo(b + 14, 0); c.lineTo(a + 14, h); c.fill(); });
    });
    let vit;
    if (interior) vit = new THREE.MeshLambertMaterial({ color: 0xdff0ff, transparent: true, opacity: 0.14, side: THREE.DoubleSide, depthWrite: false });
    else { vit = new THREE.MeshLambertMaterial({ map: vitT, emissive: 0xffb070, emissiveMap: vitT, emissiveIntensity: 0.35 }); W.faro({ color: vit.emissive }, null, null, 0.35); }
    const ventana = (px, pz, ry, w, h, y, toldo) => {
      const g = new THREE.Group(); g.position.set(px, 0, pz); g.rotation.y = ry; S.add(g);
      put(new THREE.Mesh(new THREE.PlaneGeometry(w, h), vit), 0, y, 0.03, g);
      put(new THREE.Mesh(new THREE.BoxGeometry(w + 0.4, 0.22, 0.3), crema), 0, y - h / 2 - 0.1, 0.12, g);          // repisa
      [[0, y + h / 2 + 0.08, w + 0.3, 0.16], [0, y, w, 0.08]].forEach(([x, yy, ww, hh]) => put(new THREE.Mesh(new THREE.BoxGeometry(ww, hh, 0.12), oscuro), x, yy, 0.08, g));
      [-1, 1].forEach(sx => put(new THREE.Mesh(new THREE.BoxGeometry(0.14, h + 0.3, 0.12), oscuro), sx * (w / 2 + 0.07), y, 0.08, g));
      if (toldo) {                                                                       // toldo rojo a rayas, curvo
        const tt = this.tex(64, 256, (c, ww, hh) => { for (let i = 0; i < 8; i++) { c.fillStyle = i % 2 ? '#8e1f22' : '#c8362f'; c.fillRect(0, i * hh / 8, ww, hh / 8); } });
        const tm = new THREE.MeshLambertMaterial({ map: tt, side: THREE.DoubleSide });
        const ag = new THREE.CylinderGeometry(1, 1, w + 0.6, 16, 1, true, 0, Math.PI / 2); ag.rotateZ(Math.PI / 2);
        const cy = y + h / 2 - 0.45, aw = new THREE.Mesh(ag, tm); aw.position.set(0, cy, 0); g.add(aw);
        const nf = Math.round((w + 0.6) / 0.5);
        for (let i = 0; i < nf; i++) { const f = new THREE.Mesh(new THREE.CircleGeometry(0.25, 10, Math.PI, Math.PI), tm); f.position.set(-(w + 0.6) / 2 + 0.25 + i * (w + 0.1) / (nf - 1), cy, 1.0); g.add(f); }
      }
      return g;
    };
    ventana(X0 - 0.01, -42.5, -Math.PI / 2, 5.4, 2.7, 2.2, true);                     // gran vidriera con toldo
    ventana(53, Z1 + 0.01, 0, 3.4, 2.2, 2.3, true);                                    // ventana pequeña al lado de la puerta
    // Puerta roja de 4 tableros con manija dorada
    const puertaT = this.tex(128, 256, (c, w, h) => {
      c.fillStyle = '#8f1d24'; c.fillRect(0, 0, w, h);
      [[14, 18, 44, 100], [70, 18, 44, 100], [14, 136, 44, 100], [70, 136, 44, 100]].forEach(([x, y, ww, hh]) => { c.fillStyle = '#741319'; c.fillRect(x, y, ww, hh); c.strokeStyle = '#4a0b10'; c.lineWidth = 3; c.strokeRect(x, y, ww, hh); c.fillStyle = 'rgba(255,255,255,0.08)'; c.fillRect(x + 3, y + 3, ww - 6, 6); });
      c.strokeStyle = '#3a080c'; c.lineWidth = 4; c.strokeRect(2, 2, w - 4, h - 4);
    });
    // Marco y puerta con bisagra: se abre sola cuando ella se acerca (como en Adopt Me)
    [[45.95, 0.2], [48.05, 0.2]].forEach(([x, w]) => put(new THREE.Mesh(new THREE.BoxGeometry(w, 3.6, 0.16), crema), x, 1.8, Z1 + 0.04, S));
    put(new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.22, 0.16), crema), 47, 3.6, Z1 + 0.04, S);
    const piv = new THREE.Group(); piv.position.set(47.9, 0, Z1 + 0.08); S.add(piv);
    put(new THREE.Mesh(new THREE.BoxGeometry(1.8, 3.3, 0.12), new THREE.MeshLambertMaterial({ map: puertaT })), -0.9, 1.82, 0, piv);
    [0.1, -0.1].forEach(z => put(new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.06, 0.08), glow(0xe8c35a)), -1.5, 1.8, z, piv));
    this.puerta = piv; this.puertaK = interior ? 1 : 0; this.interior = !!interior;
    put(new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.22, 0.6), mat(0x8a857c)), 47, 0.2, Z1 + 0.35, S);           // escalón
    // Letrero "CAFÉ" sobre la puerta (madera con letras escritas a mano)
    const letT = this.tex(512, 160, (c, w, h) => {
      c.fillStyle = '#5a3a22'; c.fillRect(0, 0, w, h); c.fillStyle = '#f6cf7a'; c.fillRect(10, 10, w - 20, h - 20);
      c.strokeStyle = '#3a2414'; c.lineWidth = 4; c.strokeRect(10, 10, w - 20, h - 20);
      c.fillStyle = '#3a2414'; c.font = '600 104px "Segoe Print","Comic Sans MS",cursive'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('CAFÉ', w / 2, h / 2 + 6);
    });
    put(new THREE.Mesh(new THREE.BoxGeometry(3.6, 1.1, 0.14), new THREE.MeshLambertMaterial({ map: letT })), 47, 4.25, Z1 + 0.1, S);
    // Letrero colgante en la esquina, con una tacita (se mece con el viento)
    const colg = new THREE.Group(); colg.position.set(X0 - 0.2, 4.2, Z1 + 0.2); colg.rotation.y = -Math.PI / 4; S.add(colg);
    put(new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 1.7), mat(0x1e1e22)), 0, 0, 0.85, colg);
    const tabla = new THREE.Group(); tabla.position.set(0, -0.05, 1.3); colg.add(tabla);
    const tazaT = this.tex(256, 256, (c, w, h) => { c.fillStyle = '#f6cf7a'; c.beginPath(); c.arc(w / 2, h / 2, w / 2 - 6, 0, 7); c.fill(); c.strokeStyle = '#3a2414'; c.lineWidth = 10; c.stroke(); c.font = '130px "Segoe UI Emoji",sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('☕', w / 2, h / 2 + 8); });
    put(new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 0.06, 24), new THREE.MeshLambertMaterial({ map: tazaT })), 0, -0.62, 0, tabla).rotation.set(Math.PI / 2, Math.PI / 2, 0);
    [-0.25, 0.25].forEach(z => put(new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.1, 0.02), mat(0x1e1e22)), 0, -0.05, z, tabla));
    this.letrero = tabla;
    // Segundo piso: ventanas con contraventanas verdes y macetas con flores
    const flores = [0xff6fb5, 0xffe14d, 0xffffff, 0xb98bff, 0xff8a65];
    const ventSup = (px, pz, ry) => {
      const g = new THREE.Group(); g.position.set(px, 7.3, pz); g.rotation.y = ry; S.add(g);
      put(new THREE.Mesh(new THREE.BoxGeometry(1.6, 2.1, 0.06), mat(0x2c3e52)), 0, 0, 0.03, g);
      put(new THREE.Mesh(new THREE.BoxGeometry(1.9, 2.4, 0.08), crema), 0, 0, 0.0, g);
      put(new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.06, 0.1), crema), 0, 0.2, 0.08, g); put(new THREE.Mesh(new THREE.BoxGeometry(0.06, 2.1, 0.1), crema), 0, 0, 0.08, g);
      [-1, 1].forEach(sx => { const sh = put(new THREE.Mesh(new THREE.BoxGeometry(0.8, 2.2, 0.08), mat(0x3d7a52)), sx * 1.4, 0, 0.12, g); sh.rotation.y = sx * 0.25; });
      put(new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.32, 0.42), mat(0x7a4a2c)), 0, -1.25, 0.3, g);
      for (let i = 0; i < 6; i++) put(new THREE.Mesh(new THREE.SphereGeometry(0.15, 8, 6), mat(i % 2 ? 0x4c9a48 : flores[Math.floor(rnd() * 5)])), -0.7 + i * 0.28, -1.02, 0.3 + (i % 2) * 0.08, g);
    };
    [-39.8, -43.4, -47].forEach(z => ventSup(X0 - 0.01, z, -Math.PI / 2)); [48, 51.4, 54.6].forEach(x => ventSup(x, Z1 + 0.01, 0));
    // Lámparas de pared junto a la puerta
    [45.4, 48.6].forEach(x => { put(new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.5, 0.3), mat(0x1e1e22)), x, 3.1, Z1 + 0.18, S); const m = glow(0xffd28a); put(new THREE.Mesh(new THREE.SphereGeometry(0.17, 10, 8), m), x, 2.95, Z1 + 0.35, S); const h = W.brillo('rgba(255,200,120,0.9)', 2.6); h.position.set(x, 2.95, Z1 + 0.4); S.add(h); W.faro(m, h, null, 0.35); });
    const pl = new THREE.PointLight(0xffc48a, 1.1, 16); pl.position.set(46, 3, Z1 + 3); S.add(pl); W.faro(glow(0xffffff), null, pl, 0.45);
    // La taza gigante del techo (la marca del Café de los Enanos)
    const taza = put(new THREE.Mesh(new THREE.CylinderGeometry(1.5, 1.15, 2, 20), mat(0xffffff)), cx + 1, Hc + 2.1, cz - 1, S);
    put(new THREE.Mesh(new THREE.CylinderGeometry(1.33, 1.33, 0.1, 20), mat(0x6a3a1e)), cx + 1, Hc + 3.05, cz - 1, S);
    put(new THREE.Mesh(new THREE.TorusGeometry(0.6, 0.17, 8, 16), mat(0xffffff)), cx + 2.6, Hc + 2.2, cz - 1, S);
    put(new THREE.Mesh(new THREE.CylinderGeometry(2.1, 2.1, 0.12, 24), mat(0xffc4e1)), cx + 1, Hc + 1.1, cz - 1, S);
    this.vapor = [0, 1, 2].map(i => put(new THREE.Mesh(new THREE.SphereGeometry(0.32 - i * 0.05, 8, 6), glow(0xffffff, { transparent: true, opacity: 0.5 })), cx + 1, Hc + 3.6 + i * 0.7, cz - 1, S));

    /* ---- la banqueta del café: mesitas, pizarra, macetas, farol, hidrante ---- */
    [[42.2, -40.6], [42.2, -45.2]].forEach(([x, z], i) => {
      put(new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 0.05, 16), mat(0xffffff)), x, 0.95, z, S); put(new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.8, 6), mat(0x2a2a2e)), x, 0.55, z, S);
      put(new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 2.2, 6), mat(0xdddddd)), x, 1.25, z, S); put(cone(1.3, 0.55, i ? 0xff7fbf : 0x2f8a6a, 10), x, 2.5, z, S);
      [-0.75, 0.75].forEach(o => { put(box(0.42, 0.06, 0.42, 0x2a2a2e), x, 0.62, z + o, S); put(box(0.42, 0.5, 0.05, 0x2a2a2e), x, 0.88, z + o + Math.sign(o) * 0.2, S); });
      const tz = G.emojiSprite(i ? '🍰' : '☕', 0.4); tz.position.set(x, 1.15, z); S.add(tz);
      G.addBox(x, 0.5, z, 1, 1, 1, 0, { material: this.inv() });
    });
    const piz = new THREE.Group(); piz.position.set(45, 0.18, -35.4); piz.rotation.y = 0.5; S.add(piz);
    const pizT = this.tex(128, 192, (c, w, h) => { c.fillStyle = '#7a5230'; c.fillRect(0, 0, w, h); c.fillStyle = '#1f2a26'; c.fillRect(8, 8, w - 16, h - 16); c.fillStyle = '#fff'; c.font = 'bold 20px "Comic Sans MS",cursive'; c.textAlign = 'center'; c.fillText('Menú', w / 2, 36); c.font = '15px "Comic Sans MS",cursive'; ['☕ café', '🍰 pastel', '🍪 galletas', '♡ gatitos'].forEach((t, i) => c.fillText(t, w / 2, 66 + i * 28)); });
    [0.32, -0.32].forEach(rx => { const p = put(new THREE.Mesh(new THREE.BoxGeometry(0.7, 1.05, 0.04), new THREE.MeshLambertMaterial({ map: pizT })), 0, 0.5, rx * 0.5, piz); p.rotation.x = rx; });
    [[45.4, -36.4], [48.6, -36.4]].forEach(([x, z]) => { put(new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.24, 0.55, 12), mat(0xb5653a)), x, 0.45, z, S); put(new THREE.Mesh(new THREE.SphereGeometry(0.45, 10, 8), mat(0x3f8f3a)), x, 1.0, z, S); });
    const farol = (x, z) => {
      put(new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.14, 4.2, 8), mat(0x1e1e22)), x, 2.25, z, S); put(new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.28, 0.3, 8), mat(0x1e1e22)), x, 0.33, z, S);
      const m = glow(0xffe2a0); put(new THREE.Mesh(new THREE.SphereGeometry(0.34, 12, 10), m), x, 4.55, z, S); put(cone(0.38, 0.3, 0x1e1e22, 8), x, 4.98, z, S);
      const h = W.brillo('rgba(255,215,140,0.9)', 5); h.position.set(x, 4.55, z); S.add(h); W.faro(m, h, null, 0.22);
      G.addBox(x, 2, z, 0.3, 4, 0.3, 0, { material: this.inv() });
    };
    farol(41.1, -34.1); farol(41.1, -52); farol(60, -34.1); farol(41.1, -72); farol(78, -34.1);
    put(new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 0.6, 10), mat(0xd23a2a)), 41.2, 0.48, -38.4, S); put(new THREE.Mesh(new THREE.SphereGeometry(0.19, 10, 8), mat(0xd23a2a)), 41.2, 0.8, -38.4, S);
    const banca = new THREE.Group(); banca.position.set(41.2, 0.18, -48.5); S.add(banca);
    put(box(0.5, 0.08, 2, 0x8a5a34), 0, 0.45, 0, banca); put(box(0.08, 0.5, 2, 0x8a5a34), -0.25, 0.75, 0, banca); [-0.8, 0.8].forEach(z => put(box(0.5, 0.45, 0.08, 0x1e1e22), 0, 0.22, z, banca));

    /* ---- vecinos: casas, kiosko y edificios modernos (suben al acercarse) ---- */
    const est = this.estuco(), vid = this.vidrio();
    const vecino = (x0, z0, x1, z1, h, tipo, tinte, frente, letrero) => {
      if (dentro(x0, z0, x1, z1)) return null;
      const g = new THREE.Group(), w = x1 - x0, d = z1 - z0, mx = (x0 + x1) / 2, mz = (z0 + z1) / 2; g.position.set(mx, 0, mz); S.add(g);
      G.addBox(mx, h / 2, mz, w, h, d, 0, { material: this.inv() });
      if (tipo === 'moderno') {                         // como la foto: vidrio azul con marco naranja y techo verde limón
        put(new THREE.Mesh(this.cajaUV(w - 0.3, h, d - 0.3, 4, 4), new THREE.MeshLambertMaterial({ map: vid })), 0, h / 2, 0, g);
        const nar = mat(0xe8823a);
        [[-1, -1], [-1, 1], [1, -1], [1, 1]].forEach(([a, b]) => put(new THREE.Mesh(new THREE.BoxGeometry(0.9, h, 0.9), nar), a * (w / 2 - 0.4), h / 2, b * (d / 2 - 0.4), g));
        for (let y = 3.6; y < h; y += 3.6) put(new THREE.Mesh(new THREE.BoxGeometry(w + 0.1, 0.4, d + 0.1), nar), 0, y, 0, g);
        put(new THREE.Mesh(new THREE.BoxGeometry(w * 0.55, 2.2, d * 0.55), mat(0xd8ec6e)), w * 0.1, h + 1.1, -d * 0.1, g);
        [[-0.25, 0.3], [0.22, -0.2]].forEach(([a, b]) => put(box(0.9, 0.7, 0.9, 0x3a3a40), a * w, h + 0.35, b * d, g));
      } else if (tipo === 'vidrio') {
        put(new THREE.Mesh(this.cajaUV(w, h, d, 4, 4), new THREE.MeshLambertMaterial({ map: vid, color: tinte || 0xffffff })), 0, h / 2, 0, g);
        put(new THREE.Mesh(new THREE.BoxGeometry(w + 0.3, 0.5, d + 0.3), mat(0xe6e8ec)), 0, h + 0.25, 0, g);
        put(new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 5, 5), mat(0x9a9aa2)), w * 0.2, h + 2.5, 0, g); put(new THREE.Mesh(new THREE.SphereGeometry(0.15, 8, 6), glow(0xff3344)), w * 0.2, h + 5, 0, g);
      } else {
        const m = new THREE.MeshLambertMaterial({ map: est, color: tinte });
        put(new THREE.Mesh(this.cajaUV(w, h, d, 3, 3), [m, m, mat(0x6a5a52), m, m, m]), 0, h / 2, 0, g);
        put(new THREE.Mesh(new THREE.BoxGeometry(w + 0.35, 0.35, d + 0.35), mat(0xf6f1e6)), 0, h + 0.17, 0, g);
        if (h < 6) put(new THREE.Mesh(new THREE.BoxGeometry(w + 0.6, 0.3, d + 0.6), mat(0x8a5a3a)), 0, h + 0.45, 0, g);
        else { const tj = put(new THREE.Mesh(new THREE.ConeGeometry(Math.max(w, d) * 0.72, 2.4, 4), mat(0x9a4a3a)), 0, h + 1.5, 0, g); tj.rotation.y = Math.PI / 4; tj.scale.set(w / Math.max(w, d), 1, d / Math.max(w, d)); }
      }
      // Planta baja: puerta y (si tiene) letrero de la tienda en la fachada que da a la calle
      const ry = frente === 'n' ? 0 : -Math.PI / 2, fx = frente === 'n' ? 0 : -w / 2 - 0.02, fz = frente === 'n' ? d / 2 + 0.02 : 0;
      const fr = new THREE.Group(); fr.position.set(fx, 0, fz); fr.rotation.y = ry; g.add(fr);
      put(new THREE.Mesh(new THREE.BoxGeometry(1.3, 2.5, 0.1), mat(tipo === 'estuco' ? 0x5a3a2a : 0x2a3a4a)), (frente === 'n' ? -w : d) * 0.2, 1.25, 0.03, fr);
      if (letrero) {
        const lt = this.tex(256, 80, (c, ww, hh) => { c.fillStyle = '#6a4424'; c.fillRect(0, 0, ww, hh); c.fillStyle = '#f2d9a0'; c.fillRect(6, 6, ww - 12, hh - 12); c.fillStyle = '#3a2414'; c.font = 'bold 44px "Comic Sans MS",cursive'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(letrero, ww / 2, hh / 2 + 3); });
        put(new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.8, 0.1), new THREE.MeshLambertMaterial({ map: lt })), (frente === 'n' ? -w : d) * 0.2, 3.1, 0.06, fr);
      }
      this.vecinos.push({ g, d0: Math.hypot(mx - X0, mz - Z1) });
      return g;
    };
    // Calle norte (a la derecha del café, mirando desde la plaza)
    vecino(56, -49, 62.5, -37, 7.4, 'estuco', 0x6f9fc6, 'n', 'Panadería');
    vecino(62.5, -49, 72, -37, 24, 'vidrio', 0xffffff, 'n');
    vecino(72, -49, 78, -37, 10, 'estuco', 0xf6efe2, 'n', 'Flores');
    vecino(78, -49, 89, -37, 15, 'moderno', 0, 'n');
    // Calle oeste (a la izquierda del café)
    const kio = vecino(44, -54.5, 56, -49, 4.8, 'estuco', 0xf0d9a6, 'w', 'KIOSKO');
    vecino(44, -62, 56, -54.5, 8.4, 'estuco', 0xd0644c, 'w', 'Libros');
    vecino(44, -76, 56, -62, 18, 'moderno', 0, 'w');
    vecino(44, -89, 56, -76, 9, 'estuco', 0xa8c9a0, 'w');
    // Más atrás: torres blancas y edificios que se ven por encima
    vecino(60, -66, 72, -54, 30, 'vidrio', 0xdfe6ee, 'n'); vecino(76, -62, 88, -52, 20, 'estuco', 0xe8e2d6, 'n'); vecino(64, -88, 86, -74, 26, 'moderno', 0, 'n');
    // Árboles grandes y redondos detrás del café (como en el dibujo)
    const arbol = (x, z, h) => {
      if (dentro(x - 1, z - 1, x + 1, z + 1)) return;
      const g = new THREE.Group(); g.position.set(x, 0, z); S.add(g);
      put(new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.45, h * 0.45, 8), mat(0x6a4426)), 0, h * 0.22, 0, g);
      const c1 = mat(0x3f8f3a), c2 = mat(0x5aae4a);
      for (let i = 0; i < 7; i++) { const a = i * 1.1, rr = R(1.4, 2.2); put(new THREE.Mesh(new THREE.SphereGeometry(rr, 10, 8), i % 2 ? c1 : c2), Math.cos(a) * 1.2, h * 0.55 + (i % 3) * h * 0.13, Math.sin(a) * 1.2, g); }
      G.addBox(x, 2, z, 0.8, 4, 0.8, 0, { material: this.inv() });
      this.vecinos.push({ g, d0: Math.hypot(x - X0, z - Z1) });
    };
    if (interior) { arbol(34, -19, 9); arbol(47, -20, 10.5); arbol(60, -19, 9.5); arbol(20, -34, 10); arbol(18, -50, 9); }
    arbol(58.5, -52.5, 11); arbol(61, -56.5, 12.5); arbol(53, -57.5, 10); arbol(28, -40, 9); arbol(27, -54, 10); arbol(29, -68, 9.5);
    // Toldo y mostrador del kiosko
    if (kio) {
    const tk = this.tex(64, 128, (c, ww, hh) => { for (let i = 0; i < 6; i++) { c.fillStyle = i % 2 ? '#ffffff' : '#2f8a6a'; c.fillRect(0, i * hh / 6, ww, hh / 6); } });
    const tkm = put(new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.08, 4), new THREE.MeshLambertMaterial({ map: tk })), -6.6, 3.3, 1, kio); tkm.rotation.z = 0.35;
    put(box(0.6, 1.1, 3, 0xe8d2a0), -6.3, 0.55, 1, kio);
    const rev = G.emojiSprite('📰', 0.5); rev.position.set(-6.4, 1.35, 1.6); kio.add(rev);
    }

    this.aplicar(0, true);
  },
  aplicar(k, forzar) {
    this.vecinos.forEach(e => {
      const kb = clamp((k * 1.3 - Math.min(0.3, e.d0 / 200)) / 0.6, 0, 1), s = kb * kb * (3 - 2 * kb);
      if (!forzar && Math.abs(e.g.scale.y - s) < 0.002) return;
      e.g.visible = s > 0.01; e.g.scale.y = Math.max(0.01, s);
    });
  },

  /* ================================================ 🌾 PRADERA DEL JARDÍN */
  // Material que mueve con el viento todo lo que esté a más altura (hierba, flores)
  viento(opts) {
    const m = new THREE.MeshLambertMaterial(opts), u = { value: 0 }; this.vientos.push(u);
    m.onBeforeCompile = sh => {
      sh.uniforms.uT = u;
      sh.vertexShader = 'uniform float uT;\n' + sh.vertexShader.replace('#include <project_vertex>', `
        vec4 mvPosition = vec4( transformed, 1.0 );
        #ifdef USE_INSTANCING
          mvPosition = instanceMatrix * mvPosition;
        #endif
        float hb = clamp(mvPosition.y / 1.4, 0.0, 1.3); hb *= hb;
        float ola = sin(uT * 1.6 + mvPosition.x * 0.28 + mvPosition.z * 0.18) * 0.6 + sin(uT * 3.1 + mvPosition.x * 0.9 - mvPosition.z * 0.7) * 0.25;
        mvPosition.x += (ola + 0.35) * hb * 0.32; mvPosition.z += ola * hb * 0.14;
        mvPosition = modelViewMatrix * mvPosition;
        gl_Position = projectionMatrix * mvPosition;`);
    };
    return m;
  },
  pradera(ep) {
    const S = G.scene, W = GuatemalaWorldSync, J = Lugares.PUERTAS.jardin;
    let seed = 2468; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647, R = (a, b) => a + rnd() * (b - a);
    this.vientos = []; this.mariposas = [];
    const jz = J.z - 2;
    // Camino de tierra serpenteando desde la plaza hasta el arco de flores
    const camino = []; for (let i = 0; i <= 40; i++) { const t = i / 40; camino.push([lerp(-18, J.x, t) + Math.sin(t * 7) * 2.6 * (1 - t), lerp(-18, jz + 2.5, t)]); }
    const cerca = (x, z) => { let m = 1e9; for (const [a, b] of camino) m = Math.min(m, (x - a) * (x - a) + (z - b) * (z - b)); return Math.sqrt(m); };
    /* ---- piso: césped vivo, el camino y un claro alrededor del arco ---- */
    Ciudad.lienzo(-90, -90, 78, 78, 1024, 0.0, -2, (c, s, cw, ch) => {
      let sd = 31; const r = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
      const P = (x, z) => [(x + 90) * s, (z + 90) * s];
      c.fillStyle = '#4f9a3a'; c.fillRect(0, 0, cw, ch);
      for (let i = 0; i < 380; i++) { const [x, y] = [r() * cw, r() * ch], rr = (1 + r() * 4) * s, g = c.createRadialGradient(x, y, 0, x, y, rr); const v = r(); g.addColorStop(0, v < 0.4 ? 'rgba(110,170,60,0.5)' : v < 0.75 ? 'rgba(50,120,45,0.5)' : 'rgba(160,170,70,0.4)'); g.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g; c.beginPath(); c.arc(x, y, rr, 0, 7); c.fill(); }
      for (let i = 0; i < 20000; i++) { const v = r(); c.fillStyle = v < 0.5 ? 'rgba(40,100,35,0.6)' : 'rgba(130,190,80,0.5)'; c.fillRect(r() * cw, r() * ch, 2, 4); }
      c.lineCap = 'round'; c.lineJoin = 'round';
      [[2.6, '#8a6a44'], [2.0, '#a5845a'], [1.2, '#b8976a']].forEach(([w, col]) => { c.strokeStyle = col; c.lineWidth = w * s; c.beginPath(); camino.forEach(([x, z], i) => { const [px, pz] = P(x, z); i ? c.lineTo(px, pz) : c.moveTo(px, pz); }); c.stroke(); });
      for (let i = 0; i < 160; i++) { const [x, z] = camino[Math.floor(r() * camino.length)], [px, pz] = P(x + R(-1, 1), z + R(-1, 1)); c.fillStyle = r() < 0.5 ? '#cbb08a' : '#7a5a3a'; c.beginPath(); c.ellipse(px, pz, 0.12 * s, 0.08 * s, r() * 3, 0, 7); c.fill(); }
      const [ax, az] = P(J.x, jz + 1.5), g = c.createRadialGradient(ax, az, 0, ax, az, 6 * s); g.addColorStop(0, '#a5845a'); g.addColorStop(0.7, 'rgba(165,132,90,0.6)'); g.addColorStop(1, 'rgba(165,132,90,0)'); c.fillStyle = g; c.beginPath(); c.arc(ax, az, 6 * s, 0, 7); c.fill();
      Ciudad.deshacer(c, s, cw, ch, -90, -90, (x, z) => clamp((Math.min(-12 - x, -12 - z)) / 7, 0, 1), 1.4);
    });
    /* ---- hierba alta (miles de hojitas que se mueven con el viento) ---- */
    const hoja = new THREE.BufferGeometry();
    hoja.setAttribute('position', new THREE.Float32BufferAttribute([-0.05, 0, 0, 0.05, 0, 0, -0.035, 0.5, 0.04, 0.035, 0.5, 0.04, 0, 1, 0.13], 3));
    hoja.setAttribute('normal', new THREE.Float32BufferAttribute([0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0], 3));
    hoja.setAttribute('color', new THREE.Float32BufferAttribute([0.45, 0.45, 0.45, 0.45, 0.45, 0.45, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 1.15, 1.15, 1.1], 3));
    hoja.setIndex([0, 1, 2, 1, 3, 2, 2, 3, 4]);
    const tactil = matchMedia('(pointer: coarse)').matches, N = tactil ? 11000 : 18000;
    const hierba = new THREE.InstancedMesh(hoja, this.viento({ vertexColors: true, side: THREE.DoubleSide }), N);
    const o = new THREE.Object3D(), col = new THREE.Color(), verdes = [0x4c9a36, 0x5fae3e, 0x3f8a32, 0x79bf4a, 0x9fb84e, 0x6aa840];
    let n = 0, intentos = 0;
    while (n < N && intentos < N * 4) {
      intentos++;
      const cx = R(-89, -13), cz = R(-89, -13), rr = Math.hypot(cx, cz);
      if (rr < 29) continue;
      const dc = cerca(cx, cz); if (dc < 1.6) continue;
      if (Math.hypot(cx - J.x, cz - (jz + 1.5)) < 5.5) continue;
      if (Math.abs(cz - jz) < 0.8 && Math.abs(cx - J.x) < 10) continue;
      if (Math.min(-12 - cx, -12 - cz) < R(0, 4)) continue;
      const alto = clamp((rr - 29) / 12, 0.25, 1) * clamp((dc - 1.6) / 2.5, 0.35, 1) * R(0.75, 1.55);
      const k = 1 + Math.floor(rnd() * 6);
      for (let j = 0; j < k && n < N; j++) {
        o.position.set(cx + R(-0.35, 0.35), 0, cz + R(-0.35, 0.35)); o.rotation.set(R(-0.15, 0.15), R(0, 6.3), R(-0.15, 0.15));
        o.scale.set(R(0.8, 1.3), alto * R(0.8, 1.15), 1); o.updateMatrix(); hierba.setMatrixAt(n, o.matrix);
        col.setHex(verdes[Math.floor(rnd() * verdes.length)]); if (rnd() < 0.08) col.setHex(0xc8c060); hierba.setColorAt(n, col); n++;
      }
    }
    hierba.count = n; hierba.userData.sinSombra = true; hierba.frustumCulled = false; S.add(hierba);
    /* ---- flores silvestres rosadas y moradas, lavanda y dientes de león ---- */
    const NF = tactil ? 900 : 1400, flor = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.1, 0), this.viento({}), NF);
    const tonos = [0xff7fbf, 0xffb3da, 0xb98bff, 0x9a6bff, 0xffffff, 0xffe14d, 0xff8fa8];
    let nf = 0;
    for (let i = 0; i < 400 && nf < NF; i++) {
      const cx = R(-88, -15), cz = R(-88, -15); if (Math.hypot(cx, cz) < 33 || cerca(cx, cz) < 2 || Math.hypot(cx - J.x, cz - jz) < 5) continue;
      const t = tonos[Math.floor(rnd() * tonos.length)], k = 3 + Math.floor(rnd() * 6);
      for (let j = 0; j < k && nf < NF; j++) {
        o.position.set(cx + R(-1.4, 1.4), R(0.55, 1.25), cz + R(-1.4, 1.4)); o.rotation.set(R(0, 3), R(0, 3), 0); const sc = R(0.8, 1.5); o.scale.set(sc, sc * 0.6, sc); o.updateMatrix();
        flor.setMatrixAt(nf, o.matrix); flor.setColorAt(nf, col.setHex(t)); nf++;
      }
    }
    flor.count = nf; flor.userData.sinSombra = true; flor.frustumCulled = false; S.add(flor);
    const lav = new THREE.InstancedMesh(new THREE.ConeGeometry(0.06, 0.42, 5), this.viento({ color: 0x9a6bdc }), 360); let nl = 0;
    for (let i = 0; i < 40; i++) { const cx = R(-86, -40), cz = R(-86, -40); if (cerca(cx, cz) < 2.5) continue; for (let j = 0; j < 9 && nl < 360; j++) { o.position.set(cx + R(-1.2, 1.2), R(0.9, 1.25), cz + R(-1.2, 1.2)); o.rotation.set(R(-0.2, 0.2), 0, R(-0.2, 0.2)); o.scale.setScalar(1); o.updateMatrix(); lav.setMatrixAt(nl++, o.matrix); } }
    lav.count = nl; lav.userData.sinSombra = true; lav.frustumCulled = false; S.add(lav);
    /* ---- árbol grande con columpio ---- */
    const AX = -64, AZ = -60;
    put(new THREE.Mesh(new THREE.CylinderGeometry(0.9, 1.4, 8, 10), mat(0x6a4426)), AX, 4, AZ, S);
    const rama = put(new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.42, 6, 8), mat(0x6a4426)), AX + 2.6, 7.2, AZ, S); rama.rotation.z = -1.25;
    [[-2, 0, 1], [1, 0.5, 0], [3, -0.5, 1], [0, 1.6, 2], [-1.5, -1.6, 2], [2.5, 1.2, -1.4], [-0.5, 0.4, -2.5], [4.6, 0.2, 0.6]].forEach(([a, b, c2], i) => put(new THREE.Mesh(new THREE.SphereGeometry(R(2.6, 3.6), 12, 10), mat(i % 2 ? 0x3f8f3a : 0x5aae4a)), AX + a, 10 + b, AZ + c2, S));
    G.addBox(AX, 4, AZ, 2.2, 8, 2.2, 0, { material: this.inv() });
    const sw = new THREE.Group(); sw.position.set(AX + 4.4, 7.7, AZ); S.add(sw);
    [-0.55, 0.55].forEach(z => put(new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 6.6, 5), mat(0xd8c49a)), 0, -3.3, z, sw));
    put(box(0.6, 0.12, 1.5, 0x8a5a34), 0, -6.6, 0, sw); this.swing = sw;
    const ram = G.emojiSprite('🌸', 0.7); ram.position.set(AX + 4.4, 1.6, AZ - 0.5); S.add(ram);
    // Rocas con musgo, troncos caídos y un letrerito de madera
    for (let i = 0; i < 12; i++) { const x = R(-86, -30), z = R(-86, -30); if (cerca(x, z) < 3) continue; const ro = put(new THREE.Mesh(new THREE.DodecahedronGeometry(R(0.5, 1.4), 0), mat(0x9a9caa)), x, 0.25, z, S); ro.rotation.set(R(0, 3), R(0, 3), 0); put(new THREE.Mesh(new THREE.SphereGeometry(0.4, 8, 6), mat(0x5a8a3a)), x, 0.75, z, S).scale.set(1.4, 0.4, 1.2); }
    [[-52, -78, 0.4], [-80, -48, 1.9]].forEach(([x, z, ry]) => { const t = put(new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.55, 5, 10), mat(0x7a5232)), x, 0.5, z, S); t.rotation.set(0, ry, Math.PI / 2); G.addBox(x, 0.5, z, 1, 1, 1, 0, { material: this.inv() }); });
    const sg = new THREE.Group(); sg.position.set(-24, 0, -27); sg.rotation.y = -0.7; S.add(sg);
    put(box(0.14, 1.6, 0.14, 0x7a5232), 0, 0.8, 0, sg);
    const sgT = this.tex(256, 96, (c, w, h) => { c.fillStyle = '#9a6a3e'; c.fillRect(0, 0, w, h); c.strokeStyle = '#5a3a1e'; c.lineWidth = 6; c.strokeRect(3, 3, w - 6, h - 6); c.fillStyle = '#fff4dc'; c.font = 'bold 34px "Comic Sans MS",cursive'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('🌾 Pradera →', w / 2, h / 2 + 2); });
    put(new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.66, 0.08), new THREE.MeshLambertMaterial({ map: sgT })), 0, 1.4, 0.08, sg);
    /* ---- mariposas de día, luciérnagas de noche y polen dorado flotando ---- */
    for (let i = 0; i < 9; i++) { const b = G.emojiSprite('🦋', 0.55); b.position.set(R(-80, -25), 1.4, R(-80, -25)); S.add(b); this.mariposas.push({ o: b, c: b.position.clone(), r: R(2, 6), v: R(0.4, 0.9) * (rnd() < 0.5 ? 1 : -1), ph: R(0, 6) }); }
    const nlc = 160, pa = new Float32Array(nlc * 3), ca = new Float32Array(nlc * 3);
    for (let i = 0; i < nlc; i++) pa.set([R(-86, -22), R(0.3, 2.4), R(-86, -22)], i * 3);
    const lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.BufferAttribute(pa, 3)); lg.setAttribute('color', new THREE.BufferAttribute(ca, 3));
    this.luci = new THREE.Points(lg, new THREE.PointsMaterial({ size: 0.28, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
    this.luci.frustumCulled = false; this.luci.userData.base = pa.slice(); S.add(this.luci);
    const np = 140, pp = new Float32Array(np * 3); for (let i = 0; i < np; i++) pp.set([R(-80, -20), R(0.5, 4), R(-80, -20)], i * 3);
    const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.BufferAttribute(pp, 3));
    this.polen = new THREE.Points(pg, new THREE.PointsMaterial({ color: 0xfff0a0, size: 0.12, transparent: true, opacity: 0, depthWrite: false })); this.polen.frustumCulled = false; S.add(this.polen);
  },

  /* ================================== 🌷 JARDÍN POR DENTRO (modo Jardín) */
  // Hojitas de hierba instanciadas: elegir(rnd) devuelve [x, z, alto] o null
  hierba(S, N, elegir, verdes) {
    const hoja = new THREE.BufferGeometry();
    hoja.setAttribute('position', new THREE.Float32BufferAttribute([-0.05, 0, 0, 0.05, 0, 0, -0.035, 0.5, 0.04, 0.035, 0.5, 0.04, 0, 1, 0.13], 3));
    hoja.setAttribute('normal', new THREE.Float32BufferAttribute([0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0], 3));
    hoja.setAttribute('color', new THREE.Float32BufferAttribute([0.5, 0.5, 0.5, 0.5, 0.5, 0.5, 0.82, 0.82, 0.82, 0.82, 0.82, 0.82, 1.15, 1.15, 1.1], 3));
    hoja.setIndex([0, 1, 2, 1, 3, 2, 2, 3, 4]);
    const m = new THREE.InstancedMesh(hoja, this.viento({ vertexColors: true, side: THREE.DoubleSide }), N), o = new THREE.Object3D(), col = new THREE.Color();
    let seed = 777 + N; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    let n = 0, k = 0;
    while (n < N && k < N * 4) {
      k++; const e = elegir(rnd); if (!e) continue;
      const c = 1 + Math.floor(rnd() * 5);
      for (let j = 0; j < c && n < N; j++) {
        o.position.set(e[0] + (rnd() - 0.5) * 0.6, 0, e[1] + (rnd() - 0.5) * 0.6); o.rotation.set((rnd() - 0.5) * 0.3, rnd() * 6.3, (rnd() - 0.5) * 0.3);
        o.scale.set(0.8 + rnd() * 0.5, e[2] * (0.8 + rnd() * 0.4), 1); o.updateMatrix(); m.setMatrixAt(n, o.matrix);
        col.setHex(verdes[Math.floor(rnd() * verdes.length)]); m.setColorAt(n, col); n++;
      }
    }
    m.count = n; m.userData.sinSombra = true; m.frustumCulled = false; S.add(m); return m;
  },
  jardinVista(S) {
    const W = GuatemalaWorldSync, tactil = matchMedia('(pointer: coarse)').matches;
    this.vientos = []; this.mariposas = []; this.vecinos = []; this.puerta = null; this.arco = null; this.luci = null; this.polen = null; this.swing = null; this.letrero = null; this.vapor = null;
    let seed = 99; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647, R = (a, b) => a + rnd() * (b - a);
    // Césped menta recién cortado (con franjas) dentro de la cerca y pradera alrededor
    const cesped = this.tex(1024, 1024, (c, w, h) => {
      c.fillStyle = '#9fe0b0'; c.fillRect(0, 0, w, h);
      for (let i = 0; i < 14; i++) { c.fillStyle = i % 2 ? 'rgba(255,255,255,0.08)' : 'rgba(40,120,70,0.07)'; c.fillRect(i * w / 14, 0, w / 14, h); }
      for (let i = 0; i < 16000; i++) { const v = rnd(); c.fillStyle = v < 0.5 ? 'rgba(60,150,90,0.35)' : 'rgba(200,255,215,0.35)'; c.fillRect(rnd() * w, rnd() * h, 2, 4); }
      for (let i = 0; i < 260; i++) { c.fillStyle = ['#ffffff', '#ffd1ec', '#fff3a8', '#e6d4ff'][i % 4]; c.beginPath(); c.arc(rnd() * w, rnd() * h, 2.5, 0, 7); c.fill(); }
    });
    cesped.wrapS = cesped.wrapT = THREE.ClampToEdgeWrapping;
    const pc = new THREE.Mesh(new THREE.PlaneGeometry(42, 42), new THREE.MeshLambertMaterial({ map: cesped })); pc.rotation.x = -Math.PI / 2; pc.position.y = 0.0; pc.userData.suelo = true; S.add(pc);
    const prad = new THREE.Mesh(new THREE.PlaneGeometry(300, 300), new THREE.MeshLambertMaterial({ map: W.textura('pasto', 70), color: 0xd8f0c8 })); prad.rotation.x = -Math.PI / 2; prad.position.y = -0.04; prad.userData.suelo = true; S.add(prad);
    // Hierba bajita adentro y hierba alta afuera de la cerca
    this.hierba(S, tactil ? 4500 : 7500, r => { const x = (r() - 0.5) * 40, z = (r() - 0.5) * 40; if (Math.abs(x) < 1.3 && z > -1) return null; return [x, z, 0.16 + r() * 0.16]; }, [0x7fcf8f, 0x96dca2, 0x6cc27f, 0xa8e6b4]);
    this.hierba(S, tactil ? 6000 : 10000, r => { const a = r() * 6.283, d = 21.5 + Math.pow(r(), 0.8) * 52, x = Math.cos(a) * d, z = Math.sin(a) * d; if (Math.abs(x) < 21 && Math.abs(z) < 21) return null; return [x, z, clamp((d - 21) / 6, 0.4, 1) * (0.9 + r() * 0.6)]; }, [0x4c9a36, 0x5fae3e, 0x79bf4a, 0x9fb84e, 0x6aa840]);
    // Flores silvestres afuera y arriates de flores junto a la cerca
    const NF = tactil ? 700 : 1100, fl = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.1, 0), this.viento({}), NF), o = new THREE.Object3D(), col = new THREE.Color(), tonos = [0xff7fbf, 0xffb3da, 0xb98bff, 0xffffff, 0xffe14d, 0xff8fa8];
    let n = 0;
    for (let i = 0; i < 260 && n < NF; i++) {
      const lado = i % 4, f = R(-19, 19), dentro = i < 90;
      const [cx, cz] = dentro ? [[f, -19.2], [19.2, f], [f, 19.2], [-19.2, f]][lado] : (() => { const a = R(0, 6.283), d = R(23, 60); return [Math.cos(a) * d, Math.sin(a) * d]; })();
      if (dentro && lado === 2 && Math.abs(cx) < 3) continue;
      const t = tonos[Math.floor(rnd() * tonos.length)];
      for (let j = 0; j < 6 && n < NF; j++) { o.position.set(cx + R(-0.8, 0.8), dentro ? R(0.25, 0.5) : R(0.6, 1.2), cz + R(-0.8, 0.8)); o.rotation.set(R(0, 3), R(0, 3), 0); const s = R(0.8, 1.5); o.scale.set(s, s * 0.6, s); o.updateMatrix(); fl.setMatrixAt(n, o.matrix); fl.setColorAt(n, col.setHex(t)); n++; }
    }
    fl.count = n; fl.userData.sinSombra = true; fl.frustumCulled = false; S.add(fl);
    // Colinas suaves, árboles redondos y un molinito a lo lejos
    for (let i = 0; i < 14; i++) { const a = i / 14 * 6.283 + R(-0.2, 0.2), d = R(85, 120), h = put(new THREE.Mesh(new THREE.SphereGeometry(R(22, 38), 20, 12), mat([0x8fd38a, 0x7cc97a, 0xa3dc95][i % 3])), Math.cos(a) * d, -R(10, 16), Math.sin(a) * d, S); h.scale.y = 0.45; h.userData.sinSombra = true; }
    for (let i = 0; i < 22; i++) {
      const a = R(0, 6.283), d = R(30, 70), x = Math.cos(a) * d, z = Math.sin(a) * d, h = R(6, 10), g = new THREE.Group(); g.position.set(x, 0, z); S.add(g);
      put(new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.45, h * 0.45, 8), mat(0x7a5232)), 0, h * 0.22, 0, g);
      const flor = rnd() < 0.35; for (let k = 0; k < 6; k++) { const b = k * 1.1; put(new THREE.Mesh(new THREE.SphereGeometry(R(1.3, 2), 10, 8), mat(flor ? (k % 2 ? 0xffb6dd : 0xff9ad0) : (k % 2 ? 0x4c9a48 : 0x63b65a))), Math.cos(b) * 1.1, h * 0.58 + (k % 3) * h * 0.12, Math.sin(b) * 1.1, g); }
    }
    const mol = new THREE.Group(); mol.position.set(-48, 0, -70); S.add(mol);
    put(new THREE.Mesh(new THREE.CylinderGeometry(1.6, 2.4, 9, 10), mat(0xfff0f8)), 0, 4.5, 0, mol); put(new THREE.Mesh(new THREE.ConeGeometry(2.2, 2.4, 10), mat(0xb98cff)), 0, 10.2, 0, mol);
    const aspas = new THREE.Group(); aspas.position.set(0, 8.4, 2.2); mol.add(aspas); for (let i = 0; i < 4; i++) { const a = put(box(0.5, 5, 0.1, 0xffd1ec), 0, 2.5, 0, new THREE.Group()); const p = a.parent; p.rotation.z = i * Math.PI / 2; aspas.add(p); }
    this.aspas = aspas;
    // Mariposas de día, luciérnagas de noche y pétalos de cerezo cayendo del arbolito
    for (let i = 0; i < 8; i++) { const b = G.emojiSprite('🦋', 0.5); b.position.set(R(-16, 16), 1.3, R(-16, 16)); S.add(b); this.mariposas.push({ o: b, c: b.position.clone(), r: R(1.5, 4), v: R(0.4, 0.9) * (rnd() < 0.5 ? 1 : -1), ph: R(0, 6) }); }
    const np = 110, pa = new Float32Array(np * 3); for (let i = 0; i < np; i++) pa.set([R(-3, 3), R(0, 6), -8 + R(-3, 3)], i * 3);
    const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.BufferAttribute(pa, 3));
    this.petalos = new THREE.Points(pg, new THREE.PointsMaterial({ color: 0xffb6dd, size: 0.13, transparent: true, opacity: 0.95, depthWrite: false })); this.petalos.frustumCulled = false; S.add(this.petalos);
    // Estanque con nenúfares y dos pececitos
    const E = { x: -12, z: 9 };
    const agua = new THREE.Mesh(new THREE.CircleGeometry(2.4, 32), new THREE.MeshLambertMaterial({ color: 0x9fdcf0, transparent: true, opacity: 0.85, emissive: 0x1a3a4a })); agua.rotation.x = -Math.PI / 2; agua.position.set(E.x, 0.06, E.z); S.add(agua);
    for (let i = 0; i < 18; i++) { const a = i / 18 * 6.283, p = put(new THREE.Mesh(new THREE.DodecahedronGeometry(R(0.28, 0.42), 0), mat([0xe6e2f0, 0xd8d4e6, 0xf3eff8][i % 3])), E.x + Math.cos(a) * 2.6, 0.12, E.z + Math.sin(a) * 2.6, S); p.rotation.set(R(0, 3), R(0, 3), 0); }
    [[0.8, 0.6], [-1, -0.5], [0.2, -1.3]].forEach(([x, z], i) => { const n2 = put(new THREE.Mesh(new THREE.CircleGeometry(0.42, 14, 0.3, 5.9), mat(0x6cc27f, { side: THREE.DoubleSide })), E.x + x, 0.08, E.z + z, S); n2.rotation.x = -Math.PI / 2; if (i !== 2) put(new THREE.Mesh(new THREE.SphereGeometry(0.12, 8, 6), mat(0xffd1ec)), E.x + x, 0.16, E.z + z, S); });
    this.peces = [0, 1].map(i => { const f = put(new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 6), mat(i ? 0xff9a5a : 0xffffff)), E.x, 0.03, E.z, S); f.scale.set(0.6, 0.4, 1.4); return f; });
    this.estanque = E;
    G.addBox(E.x, 0.3, E.z, 4.6, 0.6, 4.6, 0, { material: this.inv() });
    // Farolitos junto al caminito (se prenden al anochecer)
    [[-1.7, 4], [1.7, 7.5], [-1.7, 11], [1.7, 14.5]].forEach(([x, z]) => {
      put(new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 1.1, 8), mat(0xffffff)), x, 0.55, z, S);
      const m = glow(0xffe8b0); put(new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.36, 0.32), m), x, 1.25, z, S); put(cone(0.28, 0.2, 0xb98cff, 4), x, 1.53, z, S).rotation.y = Math.PI / 4;
      const h = W.brillo('rgba(255,225,160,0.9)', 2.2); h.position.set(x, 1.25, z); S.add(h); W.faro(m, h, null, 0.3);
    });
  },
  // Arco de flores por el que se sale caminando del Jardín
  arcoFlores(S, x, z) {
    [-2.2, 2.2].forEach(o => G.addBox(x + o, 2, z, 0.5, 4, 0.5, 0xffffff));
    put(new THREE.Mesh(new THREE.TorusGeometry(2.2, 0.26, 8, 22, Math.PI), mat(0xffffff)), x, 4, z, S);
    for (let i = 0; i <= 12; i++) { const a = i / 12 * Math.PI; put(sph(0.36, [0xff8fc8, 0xb98cff, 0xffd1ec][i % 3]), x + Math.cos(a) * 2.2, 4 + Math.sin(a) * 2.2, z + (i % 2 ? 0.2 : -0.2), S); }
    const v = put(new THREE.Mesh(new THREE.PlaneGeometry(3.6, 4), glow(0xff9ad5, { transparent: true, opacity: 0.14, depthWrite: false, side: THREE.DoubleSide })), x, 2, z + 0.05, S);
    return v;
  },
  jardinUpdate(dt, t) {
    const W = GuatemalaWorldSync, noche = W.s ? clamp(W.s.faroles || 0, 0, 1) : 0;
    this.vientos.forEach(u => { u.value = t; });
    if (this.aspas) this.aspas.rotation.z = t * 0.6;
    this.mariposas.forEach(b => { const a = t * b.v + b.ph; b.o.position.set(b.c.x + Math.cos(a) * b.r, b.c.y + Math.sin(t * 2.3 + b.ph) * 0.4, b.c.z + Math.sin(a * 1.3) * b.r); b.o.scale.set(0.5 * (0.45 + Math.abs(Math.sin(t * 12 + b.ph)) * 0.55), 0.5, 1); b.o.visible = noche < 0.6; });
    if (this.petalos) {
      const a = this.petalos.geometry.attributes.position.array;
      for (let i = 0; i < a.length; i += 3) { a[i + 1] -= dt * 0.55; a[i] += Math.sin(t + i) * dt * 0.4 + dt * 0.25; a[i + 2] += Math.cos(t * 0.7 + i) * dt * 0.3; if (a[i + 1] < 0.02) { a[i] = (Math.random() - 0.5) * 6; a[i + 1] = 3.5 + Math.random() * 2.5; a[i + 2] = -8 + (Math.random() - 0.5) * 6; } }
      this.petalos.geometry.attributes.position.needsUpdate = true;
    }
    if (this.peces) this.peces.forEach((f, i) => { const a = t * (0.6 + i * 0.25) + i * 3; f.position.set(this.estanque.x + Math.cos(a) * 1.3, 0.03, this.estanque.z + Math.sin(a) * 1.1); f.rotation.y = -a + (i ? 0 : Math.PI); });
    return noche;
  },

  /* ----------------------------------------------------------------- bucle */
  factorCafe(x, z) { return clamp((Math.min(x, -z) - 16) / 12, 0, 1); },
  factorJardin(x, z) { return clamp((Math.min(-x, -z) - 16) / 12, 0, 1); },
  update(dt, t) {
    const p = G.player; if (!p) return;
    const W = GuatemalaWorldSync, e = Math.min(1, dt * 1.4), ss = k => k * k * (3 - 2 * k);
    this.kCafe = lerp(this.kCafe, this.factorCafe(p.pos.x, p.pos.z), e); this.kJardin = lerp(this.kJardin, this.factorJardin(p.pos.x, p.pos.z), e);
    W.cafe = ss(this.kCafe); W.jardin = ss(this.kJardin);
    this.aplicar(this.kCafe);
    const A = this.arco;
    if (A && G.modeName === 'lobby' && !this.cruzando && Math.abs(p.pos.x - A.x) < 1.7 && p.pos.z < A.z + 0.15 && p.pos.z > A.z - 0.8) { this.cruzando = true; if (!(typeof Sonido !== 'undefined' && Sonido.fx('porton-jardin', { vol: 0.6 }))) Sfx.pop && Sfx.pop(); G.go('jardin'); }
    if (this.puerta && this.puerta.parent) {
      const dp = Math.hypot(p.pos.x - 47, p.pos.z + 37), abre = dp < 3.4 ? 1 : 0;
      if (abre && this.puertaK < 0.05) {
        const pp = new V3(47, 1.2, -37), S = typeof Sonido !== 'undefined' ? Sonido : null;
        if (!(S && S.fx('puerta-madera-abre', { vol: 0.65, pos: pp, lejos: 14 }))) Sfx.pop && Sfx.pop(); else S.fx('campanita-tienda', { vol: 0.45, pos: pp, lejos: 14, retraso: 0.15 });
      }
      if (!abre && this.puertaK > 0.9 && typeof Sonido !== 'undefined') Sonido.fx('puerta-madera-cierra', { vol: 0.45, pos: new V3(47, 1.2, -37), lejos: 14 });
      this.puertaK = lerp(this.puertaK, abre, Math.min(1, dt * 4)); this.puerta.rotation.y = 1.45 * ss(this.puertaK);
      if (!this.cruzando && Math.abs(p.pos.x - 47) < 1.05 && this.puertaK > 0.45) {
        if (G.modeName === 'lobby' && p.pos.z < -36.92) { this.cruzando = true; G.go('cafe'); }
        else if (G.modeName === 'cafe' && p.pos.z > -37.55) { this.cruzando = true; G.go('lobby', { at: 'cafe' }); }
      }
    }
    this.vientos.forEach(u => { u.value = t; });
    if (this.letrero) this.letrero.rotation.z = Math.sin(t * 1.4) * 0.12;
    if (this.vapor) this.vapor.forEach((v, i) => { v.position.y = 9.6 + 3.6 + ((t * 0.5 + i / 3) % 1) * 2.2; v.material.opacity = 0.55 * (1 - ((t * 0.5 + i / 3) % 1)); });
    if (this.swing) this.swing.rotation.z = Math.sin(t * 1.3) * 0.22;
    const noche = W.s ? clamp(W.s.faroles || 0, 0, 1) : 0, kj = W.jardin;
    this.mariposas.forEach(b => { const a = t * b.v + b.ph; b.o.position.set(b.c.x + Math.cos(a) * b.r, b.c.y + Math.sin(t * 2.3 + b.ph) * 0.5, b.c.z + Math.sin(a * 1.3) * b.r); b.o.scale.set(0.55 * (0.45 + Math.abs(Math.sin(t * 12 + b.ph)) * 0.55), 0.55, 1); b.o.visible = kj > 0.15 && noche < 0.6; });
    if (this.luci) {
      this.luci.visible = kj > 0.05 && noche > 0.25;
      if (this.luci.visible) {
        const pa = this.luci.geometry.attributes.position.array, ca = this.luci.geometry.attributes.color.array, b = this.luci.userData.base;
        for (let i = 0; i < pa.length; i += 3) { const ph = i * 0.37; pa[i] = b[i] + Math.sin(t * 0.4 + ph) * 1.5; pa[i + 1] = b[i + 1] + Math.sin(t * 0.7 + ph * 2) * 0.5; pa[i + 2] = b[i + 2] + Math.cos(t * 0.3 + ph) * 1.5; const k = Math.max(0, Math.sin(t * 2 + ph * 3)) * noche * kj; ca[i] = 0.75 * k; ca[i + 1] = 1 * k; ca[i + 2] = 0.3 * k; }
        this.luci.geometry.attributes.position.needsUpdate = true; this.luci.geometry.attributes.color.needsUpdate = true;
      }
    }
    if (this.polen) { this.polen.material.opacity = kj * (1 - noche) * 0.8; this.polen.rotation.y = Math.sin(t * 0.05) * 0.05; this.polen.position.y = Math.sin(t * 0.3) * 0.4; }
  }
};
