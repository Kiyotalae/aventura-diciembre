'use strict';
/* =====================================================================
   PISOS DEL LOBBY Y CIUDAD CYBERPUNK DE LA CASA NEGRA
   · Cada zona tiene su propio piso pintado en un lienzo, y los bordes se
     deshacen en pedacitos (nada de dos pisos encimados ni cortes rectos).
   · En la plaza todo se ve normal. Al caminar hacia la Casa Negra la zona
     se transforma: los edificios suben del suelo, el cielo se vuelve
     morado, llueve y se prenden los neones.
   ===================================================================== */
const Ciudad = {
  X0: 8, Z0: 10, X1: 90, Z1: 90,          // rectángulo del barrio
  k: 0, edif: [], autos: [], parp: [], vapor: [], holos: [], balizas: [],

  /* ------------------------------------------------- utilidades de piso */
  // Plano horizontal con un lienzo pintado (con transparencia) que cubre x0..x0+w, z0..z0+d
  lienzo(x0, z0, w, d, res, y, orden, pintar, envolver) {
    const cw = res, ch = Math.round(res * d / w), cv = document.createElement('canvas'); cv.width = cw; cv.height = ch;
    const c = cv.getContext('2d'), s = cw / w;
    pintar(c, s, cw, ch);
    const tx = new THREE.CanvasTexture(cv); tx.anisotropy = G.renderer.capabilities.getMaxAnisotropy();
    let m = new THREE.MeshLambertMaterial({ map: tx, transparent: true, alphaTest: 0.02 });
    if (envolver) m = envolver(m);
    const o = new THREE.Mesh(new THREE.PlaneGeometry(w, d), m);
    o.rotation.x = -Math.PI / 2; o.position.set(x0 + w / 2, y, z0 + d / 2); o.renderOrder = orden; o.userData.suelo = true;
    G.scene.add(o); return o;
  },
  // Borra el lienzo en pedacitos irregulares según "cuanto(xMundo, zMundo)" (1 = se queda, 0 = se va)
  deshacer(c, s, cw, ch, x0, z0, cuanto, trozo) {
    const mk = document.createElement('canvas'); mk.width = cw; mk.height = ch; const m = mk.getContext('2d');
    let seed = 97; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const T = (trozo || 1.4) * s;
    for (let py = 0; py < ch; py += T) for (let px = 0; px < cw; px += T) {
      const k0 = cuanto(x0 + (px + T / 2) / s, z0 + (py + T / 2) / s), k = k0 >= 0.999 ? 1 : k0 + (rnd() - 0.5) * 0.5;
      if (k <= 0.05) continue;
      m.fillStyle = `rgba(0,0,0,${Math.min(1, k)})`;
      const j = T * 0.12; if (k0 >= 0.999) m.fillRect(px - 1, py - 1, T + 2, T + 2); else m.fillRect(px - j * rnd(), py - j * rnd(), T + j * 2 * rnd(), T + j * 2 * rnd());
    }
    c.globalCompositeOperation = 'destination-in'; c.drawImage(mk, 0, 0); c.globalCompositeOperation = 'source-over';
  },

  /* ----------------------------------------------------- plaza de piedra */
  plaza(piso) {
    const R = 33;
    return this.lienzo(-R, -R, R * 2, R * 2, 1024, 0.04, -1, (c, s, cw, ch) => {
      let seed = 5; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
      c.fillStyle = '#4c4e5e'; c.fillRect(0, 0, cw, ch);
      const L = 1.6 * s;
      for (let y = 0; y < ch; y += L) for (let x = 0; x < cw; x += L) {
        const v = 120 + Math.floor(rnd() * 40), b = v + 16;
        c.fillStyle = `rgb(${v},${v + 3},${b})`; c.fillRect(x + 1.5, y + 1.5, L - 3, L - 3);
        if (rnd() < 0.08) { c.strokeStyle = 'rgba(70,72,90,0.6)'; c.lineWidth = 1; c.beginPath(); c.moveTo(x + rnd() * L, y + 2); c.lineTo(x + rnd() * L, y + L / 2); c.lineTo(x + rnd() * L, y + L - 2); c.stroke(); }
      }
      // Rosetón central
      c.strokeStyle = 'rgba(150,210,255,0.55)'; c.lineWidth = 3;
      [6, 9.5, 13].forEach(r => { c.beginPath(); c.arc(cw / 2, ch / 2, r * s, 0, 7); c.stroke(); });
      for (let i = 0; i < 16; i++) { const a = i * Math.PI / 8; c.beginPath(); c.moveTo(cw / 2 + Math.cos(a) * 6 * s, ch / 2 + Math.sin(a) * 6 * s); c.lineTo(cw / 2 + Math.cos(a) * 13 * s, ch / 2 + Math.sin(a) * 13 * s); c.stroke(); }
      // El borde se va desmoronando poco a poco hacia el pasto y los otros mundos
      this.deshacer(c, s, cw, ch, -R, -R, (x, z) => { const q = clamp(Math.max(Math.min(x, z), Math.min(-x, z)) / 9, 0, 1); return clamp((31 - q * 12 - Math.hypot(x, z)) / (9 - q * 3), 0, 1); }, 1.6);
    }, piso);
  },

  /* ---------------------------------------------- asfalto de la ciudad */
  asfalto(piso) {
    const { X0, Z0, X1, Z1 } = this, w = X1 - X0, d = Z1 - Z0;
    return this.lienzo(X0, Z0, w, d, 1536, 0.0, -2, (c, s, cw, ch) => {
      let seed = 41; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
      const P = (x, z) => [(x - X0) * s, (z - Z0) * s];
      c.fillStyle = '#20212c'; c.fillRect(0, 0, cw, ch);
      for (let i = 0; i < 26000; i++) { const v = 22 + Math.floor(rnd() * 26); c.fillStyle = `rgb(${v},${v},${v + 9})`; c.fillRect(rnd() * cw, rnd() * ch, 2, 2); }
      // Parches y baches
      for (let i = 0; i < 40; i++) { const v = 26 + Math.floor(rnd() * 16); c.fillStyle = `rgba(${v},${v},${v + 10},0.9)`; c.fillRect(rnd() * cw, rnd() * ch, (2 + rnd() * 7) * s, (1.5 + rnd() * 5) * s); }
      // Avenidas: x = 38 (de sur a norte) y z = 52 (de este a oeste)
      const linea = (x0, z0, x1, z1, col, ancho, raya) => { c.strokeStyle = col; c.lineWidth = ancho * s; c.setLineDash(raya ? [raya * s, raya * s] : []); c.beginPath(); c.moveTo(...P(x0, z0)); c.lineTo(...P(x1, z1)); c.stroke(); c.setLineDash([]); };
      linea(38, Z0, 38, Z1, '#e8c24a', 0.16, 1.6); linea(X0, 52, X1, 52, '#e8c24a', 0.16, 1.6);
      [-3.4, 3.4].forEach(o => { linea(38 + o, Z0, 38 + o, Z1, 'rgba(230,230,240,0.55)', 0.1); linea(X0, 52 + o, X1, 52 + o, 'rgba(230,230,240,0.55)', 0.1); });
      // Pasos de cebra en el cruce y frente a la casa
      const cebra = (x, z, vertical) => { c.fillStyle = 'rgba(235,235,245,0.75)'; for (let i = -3; i <= 3; i++) { const [px, pz] = vertical ? P(x + i * 0.9, z) : P(x, z + i * 0.9); vertical ? c.fillRect(px - 0.25 * s, pz - 1.2 * s, 0.5 * s, 2.4 * s) : c.fillRect(px - 1.2 * s, pz - 0.25 * s, 2.4 * s, 0.5 * s); } };
      cebra(38, 46, true); cebra(38, 58, true); cebra(32, 52, false); cebra(44, 52, false); cebra(17, 13, true); cebra(38, 74, true);
      // Flechas pintadas
      c.fillStyle = 'rgba(235,235,245,0.6)'; [[36.4, 30], [39.6, 70], [60, 50.4], [20, 53.6]].forEach(([x, z], i) => { const [px, pz] = P(x, z); c.save(); c.translate(px, pz); c.rotate(i < 2 ? (i ? 0 : Math.PI) : (i === 2 ? Math.PI / 2 : -Math.PI / 2)); c.beginPath(); c.moveTo(0, -1.6 * s); c.lineTo(0.7 * s, -0.4 * s); c.lineTo(0.22 * s, -0.4 * s); c.lineTo(0.22 * s, 1.4 * s); c.lineTo(-0.22 * s, 1.4 * s); c.lineTo(-0.22 * s, -0.4 * s); c.lineTo(-0.7 * s, -0.4 * s); c.fill(); c.restore(); });
      // Grietas
      c.strokeStyle = 'rgba(8,8,14,0.85)'; c.lineWidth = 1.6;
      for (let i = 0; i < 70; i++) { let x = rnd() * cw, y = rnd() * ch; c.beginPath(); c.moveTo(x, y); for (let k = 0; k < 6; k++) { x += (rnd() - 0.5) * 2.2 * s; y += (rnd() - 0.5) * 2.2 * s; c.lineTo(x, y); } c.stroke(); }
      // Manchas de aceite tornasol y alcantarillas
      for (let i = 0; i < 18; i++) { const x = rnd() * cw, y = rnd() * ch, r = (0.6 + rnd() * 1.4) * s, g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, 'rgba(120,60,160,0.35)'); g.addColorStop(0.5, 'rgba(40,120,150,0.25)'); g.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); }
      [[38, 36], [38, 66], [26, 52], [58, 52], [22, 12]].forEach(([x, z]) => { const [px, pz] = P(x + 1.6, z + 1.6); c.fillStyle = '#121219'; c.beginPath(); c.arc(px, pz, 0.65 * s, 0, 7); c.fill(); c.strokeStyle = '#3a3a48'; c.lineWidth = 2; for (let k = -2; k <= 2; k++) { c.beginPath(); c.moveTo(px + k * 0.2 * s, pz - 0.55 * s); c.lineTo(px + k * 0.2 * s, pz + 0.55 * s); c.stroke(); } });
      // El asfalto se rompe en pedazos donde empieza la plaza y el pasto
      this.deshacer(c, s, cw, ch, X0, Z0, (x, z) => clamp(Math.min(x - X0, z - Z0) / 3, 0, 1), 1.2);
    }, piso);
  },

  /* ------------------------------------- piso del mundo de las nubes */
  nubes(mat) {
    const x0 = -90, z0 = -4, w = 84, d = 94;
    return this.lienzo(x0, z0, w, d, 512, 0.0, -2, (c, s, cw, ch) => {
      c.fillStyle = '#ffffff'; c.fillRect(0, 0, cw, ch);
      let seed = 13; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
      for (let i = 0; i < 260; i++) { const x = rnd() * cw, y = rnd() * ch, r = (1 + rnd() * 3) * s, g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, 'rgba(225,235,255,0.6)'); g.addColorStop(1, 'rgba(225,235,255,0)'); c.fillStyle = g; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); }
      this.deshacer(c, s, cw, ch, x0, z0, (x, z) => clamp(Math.min(-6 - x, z - z0) / 10, 0, 1), 1.8);
    }, m => { mat.map = m.map; mat.transparent = true; mat.alphaTest = 0.02; return mat; });
  },

  /* ------------------------------------------------ texturas de edificio */
  ventanas(pal, semilla) {
    const W = 512, H = 768, cv = document.createElement('canvas'), em = document.createElement('canvas');
    cv.width = em.width = W; cv.height = em.height = H;
    const c = cv.getContext('2d'), e = em.getContext('2d');
    let seed = semilla; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    c.fillStyle = pal.muro; c.fillRect(0, 0, W, H); e.fillStyle = '#000'; e.fillRect(0, 0, W, H);
    for (let i = 0; i < 900; i++) { c.fillStyle = `rgba(255,255,255,${rnd() * 0.04})`; c.fillRect(rnd() * W, rnd() * H, 3, 3); }
    // 8 columnas × 8 pisos (cada piso 3 m, cada columna 2 m)
    const cw = W / 8, fh = H / 8;
    for (let f = 0; f < 8; f++) {
      c.fillStyle = 'rgba(0,0,0,0.35)'; c.fillRect(0, f * fh + fh - 6, W, 6);
      for (let k = 0; k < 8; k++) {
        const x = k * cw + cw * 0.18, y = f * fh + fh * 0.2, w = cw * 0.64, h = fh * 0.55, r = rnd();
        if (r < 0.42) {           // ventana encendida
          const col = pal.luces[Math.floor(rnd() * pal.luces.length)];
          c.fillStyle = col; c.fillRect(x, y, w, h); e.fillStyle = col; e.fillRect(x, y, w, h);
          c.fillStyle = 'rgba(0,0,0,0.25)'; c.fillRect(x + w * 0.48, y, w * 0.04, h);       // marco
          if (rnd() < 0.3) { c.fillStyle = 'rgba(20,10,30,0.55)'; c.fillRect(x, y + h * 0.5, w, h * 0.5); e.fillStyle = '#000'; e.fillRect(x, y + h * 0.5, w, h * 0.5); }   // persiana
        } else if (r < 0.9) {     // apagada
          c.fillStyle = '#0c0d16'; c.fillRect(x, y, w, h); c.fillStyle = 'rgba(120,140,200,0.12)'; c.fillRect(x, y, w * 0.4, h);
        } else {                  // rota o tapada con tablas
          c.fillStyle = '#07070c'; c.fillRect(x, y, w, h);
          if (rnd() < 0.5) { c.strokeStyle = 'rgba(200,210,230,0.6)'; c.lineWidth = 1.5; const cx = x + w * rnd(), cy = y + h * rnd(); for (let a = 0; a < 6; a++) { c.beginPath(); c.moveTo(cx, cy); c.lineTo(cx + Math.cos(a) * w * 0.6, cy + Math.sin(a * 1.3) * h * 0.6); c.stroke(); } }
          else { c.fillStyle = '#5a3d22'; c.save(); c.translate(x + w / 2, y + h / 2); c.rotate(0.4); c.fillRect(-w * 0.6, -5, w * 1.2, 10); c.rotate(-0.8); c.fillRect(-w * 0.6, -5, w * 1.2, 10); c.restore(); }
        }
      }
    }
    // Manchas de humedad y tubos
    for (let i = 0; i < 6; i++) { const x = rnd() * W, g = c.createLinearGradient(x, 0, x, H); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(0.5, 'rgba(0,0,0,0.25)'); g.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g; c.fillRect(x, 0, 10 + rnd() * 30, H); }
    const t1 = new THREE.CanvasTexture(cv), t2 = new THREE.CanvasTexture(em);
    [t1, t2].forEach(t => { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; });
    return new THREE.MeshLambertMaterial({ map: t1, emissiveMap: t2, emissive: 0xffffff, emissiveIntensity: 0.9 });
  },
  // Caja cuyas caras repiten la textura según su tamaño real (sin estirar ventanas)
  cajaUV(w, h, d, ou, ov) {
    const g = new THREE.BoxGeometry(w, h, d), uv = g.attributes.uv;
    const caras = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
    for (let f = 0; f < 6; f++) for (let v = 0; v < 4; v++) { const i = f * 4 + v; uv.setXY(i, uv.getX(i) * caras[f][0] / 16 + ou, uv.getY(i) * caras[f][1] / 24 + ov); }
    return g;
  },
  // Grafiti pintado a la altura de la calle en una cara del edificio
  grafiti(g, w, d, rnd) {
    const T = ['♡ D', 'NEÓN', '★', 'LO-FI', 'MIAU', '18', ':)', 'AMOR'], C = ['#ff6fd0', '#5ff0ff', '#ffd54a', '#b98bff', '#5dff9f'];
    const t = T[Math.floor(rnd() * T.length)], col = C[Math.floor(rnd() * C.length)];
    const cv = document.createElement('canvas'); cv.width = 256; cv.height = 128; const c = cv.getContext('2d');
    c.font = 'italic 900 78px system-ui,sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineWidth = 10; c.strokeStyle = '#111'; c.strokeText(t, 128, 62); c.fillStyle = col; c.fillText(t, 128, 62);
    for (let i = 0; i < 8; i++) { c.fillRect(40 + rnd() * 180, 90 + rnd() * 10, 3, 10 + rnd() * 22); }
    const m = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 1.6), new THREE.MeshLambertMaterial({ map: new THREE.CanvasTexture(cv), transparent: true, emissive: 0x2a2a2a }));
    const cara = Math.floor(rnd() * 4), o = [[0, d / 2 + 0.03, 0], [0, -d / 2 - 0.03, Math.PI], [w / 2 + 0.03, 0, Math.PI / 2], [-w / 2 - 0.03, 0, -Math.PI / 2]][cara];
    m.position.set(o[0], 1.7, o[1]); m.rotation.y = o[2]; m.userData.sinSombra = true; g.add(m);
  },
  // Letrero de neón pintado (texto, color); vertical = letras de arriba a abajo
  letrero(txt, col, vertical) {
    const cv = document.createElement('canvas'), c = cv.getContext('2d'), f = 'bold 88px system-ui,"Segoe UI Emoji",sans-serif';
    c.font = f; const chars = [...txt];
    if (vertical) { cv.width = 140; cv.height = chars.length * 100 + 40; } else { cv.width = Math.ceil(c.measureText(txt).width) + 80; cv.height = 150; }
    c.fillStyle = 'rgba(8,4,18,0.85)'; c.fillRect(0, 0, cv.width, cv.height);
    c.strokeStyle = col; c.lineWidth = 8; c.strokeRect(6, 6, cv.width - 12, cv.height - 12);
    c.font = f; c.textAlign = 'center'; c.textBaseline = 'middle'; c.shadowColor = col; c.shadowBlur = 24; c.fillStyle = '#ffffff';
    if (vertical) chars.forEach((ch, i) => { c.fillText(ch, 70, 70 + i * 100); c.fillStyle = col; c.fillText(ch, 70, 70 + i * 100); c.fillStyle = '#fff'; });
    else { c.fillText(txt, cv.width / 2, 78); c.globalAlpha = 0.6; c.fillStyle = col; c.fillText(txt, cv.width / 2, 78); }
    const m = new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(cv), transparent: true, side: THREE.DoubleSide });
    return { m, w: cv.width / 100, h: cv.height / 100 };
  },

  /* ------------------------------------------------------------ ciudad */
  construir(Ep, piso) {
    const S = G.scene, W = GuatemalaWorldSync, H = Ep.HOUSE;
    this.edif = []; this.autos = []; this.parp = []; this.vapor = []; this.holos = []; this.balizas = []; this.k = 0;
    let seed = 1801; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647, R = (a, b) => a + rnd() * (b - a);
    this.asfalto(piso);
    const pals = [
      { muro: '#1b1a2a', luces: ['#ffd59a', '#7df9ff', '#ff8fd8'] }, { muro: '#231a2b', luces: ['#ff7fd0', '#ffd59a', '#b48cff'] },
      { muro: '#141c26', luces: ['#7df9ff', '#9fffcf', '#ffd59a'] }, { muro: '#2a1f24', luces: ['#ffb46a', '#ffd59a', '#ff6f8f'] }
    ];
    const mats = pals.map((p, i) => this.ventanas(p, 300 + i * 77)), techo = mat(0x16161e), borde = mat(0x0c0c12);
    const neonCols = [0x22e0ff, 0xff3fd0, 0xb06bff, 0xffd54a, 0x5dff9f];
    const nombres = [['RAMEN', '#ff6fd0'], ['HOTEL', '#5ff0ff'], ['ARCADE', '#ffd54a'], ['LO-FI', '#b98bff'], ['BULDAK 🔥', '#ff5a5a'], ['24/7', '#5dff9f'], ['NEÓN 18', '#5ff0ff'], ['KARAOKE', '#ff6fd0'], ['SUSHI', '#ffd54a'], ['CAFÉ', '#ffb46a'], ['MERCADO', '#5dff9f'], ['♡ DANI', '#ff8fd8']];
    let nIdx = 0;
    const casa = { x0: H.x - 6, x1: H.x + 6, z0: H.z - 8, z1: H.z + 5 };
    const edificio = (cx, cz, w, d, h, fondo) => {
      const g = new THREE.Group(); g.position.set(cx, 0, cz); S.add(g);
      const mi = Math.floor(rnd() * mats.length), body = new THREE.Mesh(this.cajaUV(w, h, d, rnd(), rnd()), [mats[mi], mats[mi], techo, techo, mats[mi], mats[mi]]);
      body.position.y = fondo ? (h - 30) / 2 : h / 2; if (fondo) body.scale.y = (h + 30) / h; g.add(body);
      if (!fondo && rnd() < 0.45) this.grafiti(g, w, d, rnd);
      // Cornisa, bordes de neón y azotea
      put(box(w + 0.4, 0.4, d + 0.4, 0x0c0c12), 0, h + 0.2, 0, g);
      const nc = neonCols[Math.floor(rnd() * neonCols.length)], nm = glow(nc); W.neon(nm);
      [[0, d / 2 + 0.22, w + 0.5, 0.12], [0, -d / 2 - 0.22, w + 0.5, 0.12]].forEach(([x, z, ww]) => put(new THREE.Mesh(new THREE.BoxGeometry(ww, 0.12, 0.12), nm), x, h + 0.45, z, g));
      [[w / 2 + 0.22, 0], [-w / 2 - 0.22, 0]].forEach(([x, z]) => put(new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.12, d + 0.5), nm), x, h + 0.45, z, g));
      if (!fondo) {
        for (let i = 0; i < 2 + Math.floor(rnd() * 3); i++) put(box(R(1, 2), R(0.6, 1.2), R(1, 2), 0x3a3c48), R(-w / 3, w / 3), h + 0.7, R(-d / 3, d / 3), g);    // aires acondicionados
        if (rnd() < 0.6) { const ax = R(-w / 3, w / 3), az = R(-d / 3, d / 3), ah = R(3, 7); put(new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.1, ah, 5), mat(0x55566a)), ax, h + ah / 2, az, g); const bl = put(new THREE.Mesh(new THREE.SphereGeometry(0.18, 8, 6), glow(0xff2a3a)), ax, h + ah, az, g); this.balizas.push(bl); }
        if (rnd() < 0.4) { put(new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 1.8, 12), mat(0x4a3a30)), R(-w / 4, w / 4), h + 1.6, R(-d / 4, d / 4), g); }
        // Escalera de incendios en un costado
        if (rnd() < 0.5) {
          const lado = rnd() < 0.5 ? 1 : -1, fx = lado * (w / 2 + 0.6);
          for (let y = 3; y < h - 1; y += 3) { put(box(0.9, 0.08, 2.6, 0x2a2b33), fx, y, 0, g); put(box(0.05, 0.9, 2.6, 0x2a2b33), fx + lado * 0.45, y + 0.45, 0, g); const st = put(box(0.6, 0.06, 3.4, 0x2a2b33), fx, y + 1.5, 0, g); st.rotation.x = (y / 3) % 2 ? 0.75 : -0.75; }
        }
      }
      // Letreros de neón en las fachadas (algunos parpadean como si estuvieran dañados)
      const nL = fondo ? 1 : 1 + Math.floor(rnd() * 2);
      for (let i = 0; i < nL; i++) {
        const [txt, col] = nombres[nIdx++ % nombres.length], vert = rnd() < 0.55, L = this.letrero(txt, col, vert);
        const sg = new THREE.Mesh(new THREE.PlaneGeometry(L.w * (fondo ? 2.4 : 1), L.h * (fondo ? 2.4 : 1)), L.m);
        const cara = Math.floor(rnd() * 4), yy = vert ? R(4, Math.max(5, h * 0.6)) : R(3.5, Math.max(4, h - 3));
        const off = [[0, d / 2 + 0.6, 0], [0, -d / 2 - 0.6, Math.PI], [w / 2 + 0.6, 0, Math.PI / 2], [-w / 2 - 0.6, 0, -Math.PI / 2]][cara];
        sg.position.set(off[0] + (cara > 1 ? 0 : R(-w / 4, w / 4)), Math.min(yy, h - L.h / 2), off[1] + (cara > 1 ? R(-d / 4, d / 4) : 0)); sg.rotation.y = off[2];
        if (vert) { sg.position[cara > 1 ? 'z' : 'x'] = (cara > 1 ? d : w) / 2 * (rnd() < 0.5 ? 1 : -1) * 0.8; }
        g.add(sg);
        if (rnd() < 0.3) this.parp.push({ m: L.m, t: R(0, 5), roto: true });
      }
      this.edif.push({ g, d0: Math.hypot(cx - 8, cz - 8), fondo });
      return g;
    };
    // Manzanas con calles y callejones (se dejan libres la casa, la avenida x = 38 y la avenida z = 52)
    const xs = [14, 26, 50, 62, 74, 85], zs = [16, 28, 40, 64, 76, 86];
    xs.forEach(cx => zs.forEach(cz => {
      if (cx <= 26 && cz <= 16) return;                            // plazoleta de entrada a la ciudad
      if (rnd() < 0.12) return;                                    // estacionamiento / lote baldío
      const w = R(6.5, 8.4), d = R(6.5, 8.4), h = cx > 80 || cz > 80 ? R(22, 38) : R(9, 26);
      if (cx < casa.x1 + w / 2 && cx > casa.x0 - w / 2 && cz < casa.z1 + d / 2 && cz > casa.z0 - d / 2) return;
      edificio(cx, cz, w, d, h, false);
      G.addBox(cx, h / 2, cz, w, h, d, 0, { material: new THREE.MeshBasicMaterial({ visible: false }) });
      // Banqueta alrededor (se sube sola, no es plana)
      const bq = G.addBox(cx, 0.08, cz, w + 2.6, 0.16, d + 2.6, 0x34343f); bq.mesh.userData.suelo = true;
      put(new THREE.Mesh(new THREE.BoxGeometry(w + 2.7, 0.05, d + 2.7), glow(0x2a2a36)), cx, 0.015, cz, S);
    }));
    // Horizonte de rascacielos al fondo (fuera del área donde se camina)
    for (let i = 0; i < 16; i++) { const a = i / 15; edificio(lerp(8, 130, a), R(100, 128), R(8, 14), R(8, 14), R(35, 75), true); edificio(R(100, 128), lerp(8, 130, a), R(8, 14), R(8, 14), R(35, 75), true); }

    // Cables colgando entre edificios, por encima de las calles
    const cable = mat(0x101018), tubo = (a, b) => { const d = new V3().subVectors(b, a), o = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, d.length(), 4), cable); o.position.copy(a).addScaledVector(d, 0.5); o.quaternion.setFromUnitVectors(new V3(0, 1, 0), d.normalize()); o.userData.sinSombra = true; S.add(o); };
    for (let i = 0; i < 26; i++) { const a = new V3(R(12, 86), R(7, 14), R(14, 86)), b = a.clone().add(new V3(R(-12, 12), R(-2, 2), R(-12, 12))), m = a.clone().lerp(b, 0.5); m.y -= R(0.8, 2); tubo(a, m); tubo(m, b); }
    // Faroles cyberpunk (uno roto y torcido que parpadea), con las 4 luces de verdad cerca de la casa
    [[30, 12, 1], [34, 40, 1], [33, 74, 1], [43, 74, 1], [42, 30], [42, 60], [34, 64], [56, 48], [56, 56], [70, 48], [20, 22], [20, 48]].forEach(([x, z, luz], i) => {
      const roto = i === 6 || i === 9, col = i % 2 ? 0xff3fd0 : 0x22e0ff, g = new THREE.Group(); g.position.set(x, 0, z); S.add(g);
      put(box(0.22, 6, 0.22, 0x14141c), 0, 3, 0, g); put(box(1.8, 0.16, 0.16, 0x14141c), 0.8, 5.9, 0, g);
      const nm = glow(col); put(new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.14, 0.14), nm), 0.9, 5.72, 0, g); W.neon(nm);
      const h = W.brillo(i % 2 ? 'rgba(255,80,210,0.9)' : 'rgba(60,225,255,0.9)', 6); h.position.set(x + 0.9, 5.7, z); S.add(h);
      let L = null; if (luz) { L = new THREE.PointLight(col, 1.5, 20); L.position.set(x + 0.9, 5.4, z); S.add(L); }
      if (roto) { g.rotation.z = 0.32; g.rotation.y = 0.6; this.parp.push({ m: nm, h, t: 0, roto: true }); }
      else W.neon(glow(0xffffff), h, L);
    });
    // Basura, cajas, barriles con fuego, rejas rotas y un auto abandonado: la calle no es plana ni de un solo color
    const bolsa = mat(0x15151a), carton = mat(0x8a6a44), barril = mat(0x5a3a2a);
    for (let i = 0; i < 28; i++) {
      const x = R(10, 88), z = R(12, 88); if (x < casa.x1 && x > casa.x0 && z < casa.z1 && z > casa.z0) continue;
      if (Math.abs(x - 38) < 3.6 || Math.abs(z - 52) < 3.6) continue;
      if (i % 3 === 0) { const b = put(new THREE.Mesh(new THREE.SphereGeometry(R(0.35, 0.55), 8, 6), bolsa), x, 0.3, z, S); b.scale.y = 0.75; }
      else if (i % 3 === 1) { const b = put(new THREE.Mesh(new THREE.BoxGeometry(R(0.6, 1), R(0.5, 0.9), R(0.6, 1)), carton), x, 0.35, z, S); b.rotation.y = R(0, 3); }
      else { put(new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.4, 1, 10), barril), x, 0.5, z, S); const f = W.brillo('rgba(255,140,40,0.9)', 2.6); f.position.set(x, 1.3, z); S.add(f); this.parp.push({ h: f, t: R(0, 3), fuego: true }); }
    }
    // Auto abandonado sin una llanta, con las intermitentes prendidas
    const car = new THREE.Group(); car.position.set(42.2, 0, 23); car.rotation.set(0, 0.5, 0.08); S.add(car);
    put(box(4.2, 0.9, 2, 0x3a2a4a), 0, 0.75, 0, car); put(box(2.2, 0.7, 1.8, 0x2a2036), -0.3, 1.5, 0, car);
    put(box(2.1, 0.6, 1.82, 0x0d1220), -0.3, 1.5, 0, car).scale.set(1.01, 0.8, 1.01);
    [[-1.4, 0.95], [1.4, 0.95], [-1.4, -0.95]].forEach(([x, z]) => put(new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.4, 0.3, 12), mat(0x111111)), x, 0.4, z, car).rotation.x = Math.PI / 2);
    const inter = glow(0xffa020); [[-2.12, 0.7], [-2.12, -0.7], [2.12, 0.7], [2.12, -0.7]].forEach(([x, z]) => put(box(0.06, 0.18, 0.3, 0), x, 0.9, z, car).material = inter);
    this.parp.push({ m: inter, t: 0, inter: true });
    G.addBox(42.2, 1, 23, 4.4, 2, 3.2, 0, { material: new THREE.MeshBasicMaterial({ visible: false }) });
    // Reja de alambre rota en un callejón
    const reja = new THREE.Mesh(new THREE.PlaneGeometry(6, 2.6, 12, 5), new THREE.MeshBasicMaterial({ color: 0x9aa0b0, wireframe: true, transparent: true, opacity: 0.6 }));
    reja.position.set(56, 1.3, 70); reja.rotation.y = Math.PI / 2; S.add(reja);
    const pr = reja.geometry.attributes.position; for (let i = 0; i < pr.count; i++) if (Math.hypot(pr.getX(i) - 1, pr.getY(i) + 0.6) < 1) pr.setZ(i, 0.5);
    // Vapor que sale de las alcantarillas
    const vt = W.brillo('rgba(210,215,255,0.35)', 1).material.map;
    [[39.6, 37.6], [39.6, 67.6], [27.6, 53.6], [59.6, 53.6], [23.6, 13.6]].forEach(([x, z]) => {
      for (let i = 0; i < 6; i++) { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: vt, transparent: true, depthWrite: false, opacity: 0 })); sp.position.set(x, 0, z); S.add(sp); this.vapor.push({ sp, x, z, t: i / 6 }); }
    });
    // Autos voladores cruzando entre los edificios
    for (let i = 0; i < 7; i++) {
      const g = new THREE.Group(), col = neonCols[i % neonCols.length];
      put(box(1.8, 0.45, 0.8, 0x1a1a24), 0, 0, 0, g); put(box(0.9, 0.35, 0.7, 0x0d1220), -0.1, 0.35, 0, g);
      put(new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.08, 0.85), glow(col)), 0, -0.24, 0, g);
      put(new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.14, 0.6), glow(0xff2a3a)), -0.93, 0.05, 0, g);
      const hh = W.brillo(i % 2 ? 'rgba(255,80,210,0.8)' : 'rgba(60,225,255,0.8)', 3); g.add(hh);
      S.add(g); this.autos.push({ g, eje: i % 2, y: R(13, 26), c: R(14, 86), v: R(9, 16) * (rnd() < 0.5 ? 1 : -1), p: R(0, 100) });
    }
    // Hologramas grandes en dos azoteas
    [['♡', '#ff6fd0', 62, 34, 40], ['☾', '#5ff0ff', 26, 30, 76]].forEach(([t, col, x, y, z]) => {
      const L = this.letrero(t, col, false), m = new THREE.Mesh(new THREE.PlaneGeometry(6, 6), new THREE.MeshBasicMaterial({ map: L.m.map, transparent: true, opacity: 0.7, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
      m.position.set(x, y, z); S.add(m); this.holos.push(m);
    });
    // Chispas de datos flotando (ya existían) se quedan en Ep1.bits
    const nb = 170, ba = new Float32Array(nb * 3); for (let i = 0; i < nb; i++) ba.set([R(9, 64), R(0, 10), R(11, 64)], i * 3);
    const bg = new THREE.BufferGeometry(); bg.setAttribute('position', new THREE.BufferAttribute(ba, 3));
    Ep.bits = new THREE.Points(bg, new THREE.PointsMaterial({ color: 0x5ff0ff, size: 0.2, transparent: true, opacity: 0.8, depthWrite: false, blending: THREE.AdditiveBlending }));
    Ep.bits.frustumCulled = false; S.add(Ep.bits); W.neon(Ep.bits.material);
    this.aplicar(0, true);
  },

  // Cuánto "dentro de la ciudad" está un punto: 0 en la plaza, 1 ya entre los edificios
  factor(x, z) { const d = Math.min(x - this.X0, z - this.Z0); return clamp((d + 7) / 15, 0, 1); },
  // Los edificios suben del suelo en ola, con un pequeño parpadeo de holograma al aparecer
  aplicar(k, forzar) {
    this.edif.forEach(e => {
      const kb = clamp((k * 1.35 - Math.min(0.35, e.d0 / 260)) / 0.6, 0, 1), s = kb * kb * (3 - 2 * kb);
      if (!forzar && Math.abs(e.g.scale.y - s) < 0.002) return;
      e.g.visible = s > 0.01; e.g.scale.y = Math.max(0.01, s);
    });
    this.holos.forEach(h => { h.visible = k > 0.5; });
  },
  update(dt, t, Ep) {
    const p = G.player; if (!p) return;
    this.k = lerp(this.k, this.factor(p.pos.x, p.pos.z), Math.min(1, dt * 1.4));
    GuatemalaWorldSync.cyber = this.k * this.k * (3 - 2 * this.k);
    this.aplicar(this.k);
    Sfx.lluviaAmb(GuatemalaWorldSync.cyber);
    if (this.k < 0.02) return;
    this.autos.forEach(a => {
      a.p += a.v * dt; const s = ((a.p % 110) + 110) % 110 - 10;
      if (a.eje) a.g.position.set(s, a.y + Math.sin(t + a.c) * 0.3, a.c); else a.g.position.set(a.c, a.y + Math.sin(t + a.c) * 0.3, s);
      a.g.rotation.y = a.eje ? (a.v > 0 ? 0 : Math.PI) : (a.v > 0 ? -Math.PI / 2 : Math.PI / 2);
      a.g.visible = this.k > 0.3;
    });
    this.balizas.forEach((b, i) => { b.visible = Math.sin(t * 3 + i) > 0.3; });
    this.parp.forEach((f, i) => {
      if (f.inter) { const on = Math.sin(t * 6) > 0; f.m.color.setHex(on ? 0xffa020 : 0x221100); return; }
      if (f.fuego) { f.h.material.opacity = 0.55 + Math.random() * 0.35; f.h.scale.setScalar(2.2 + Math.random() * 0.6); return; }
      f.t -= dt; if (f.t <= 0) { f.t = Math.random() < 0.7 ? 0.05 + Math.random() * 0.12 : 0.6 + Math.random() * 2.5; f.off = !f.off && Math.random() < 0.6; }
      if (f.m) f.m.opacity = f.off ? 0.15 : 1, f.m.transparent = true;
      if (f.h) f.h.material.opacity = f.off ? 0 : 0.8;
    });
    this.vapor.forEach(v => { v.t = (v.t + dt * 0.35) % 1; v.sp.position.set(v.x + Math.sin(v.t * 5 + v.x) * 0.4, 0.2 + v.t * 3.5, v.z); v.sp.scale.setScalar(0.8 + v.t * 2.4); v.sp.material.opacity = Math.sin(v.t * Math.PI) * 0.55 * this.k; });
    this.holos.forEach((h, i) => { h.rotation.y = t * 0.5 + i; h.material.opacity = (0.55 + Math.sin(t * 7 + i) * 0.1) * (Math.random() < 0.03 ? 0.2 : 1); });
  }
};
