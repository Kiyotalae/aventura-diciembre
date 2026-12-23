'use strict';
/* =====================================================================
   🍬 LOBBY PASTEL — los juegos del principio, rehechos con más detalle:
   · Plaza de baldosas pastel con borde de festón y capas de pastel debajo.
   · Plataformas de parkour con "glaseado", gotitas y chispitas.
   · Trampolines de gelatina con resortes.
   · Islas flotantes como pasteles con rocas de cristal colgando.
   · Santuario de mascotas, estudio de pintura, oráculo y portal decorados.
   · Arbolitos de Navidad pastel, faroles que brillan de noche, globos,
     banderines y nubes de algodón de azúcar que flotan.
   Solo cambia cómo se ve: los saltos y los caminos son los mismos.
   ===================================================================== */
const Pastel = {
  C: { rosa: 0xffc8dd, rosa2: 0xffafcc, lila: 0xcdb4db, lila2: 0xe2d4f5, celeste: 0xa2d2ff, celeste2: 0xbde0fe, menta: 0xb9f3d0, menta2: 0x9fe6c0, amarillo: 0xfff1a8, durazno: 0xffd6a5, crema: 0xfff8f0, oro: 0xffe08a },
  geo: {},
  nubes: [], racimos: [], faroles: [], gelatinas: [], cristales: [],

  // Colores más clarito / mezcla
  claro(c, k) { return new THREE.Color(c).lerp(new THREE.Color(0xffffff), k).getHex(); },
  g(n, f) { return this.geo[n] || (this.geo[n] = f()); },
  reset() { this.nubes = []; this.racimos = []; this.faroles = []; this.gelatinas = []; this.cristales = []; },

  /* ---------------------------------------------------------- texturas */
  lienzo(n, f, rep) {
    const cv = document.createElement('canvas'); cv.width = cv.height = n; const x = cv.getContext('2d'); f(x, n);
    const t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; if (rep) t.repeat.set(rep, rep); t.anisotropy = 4; return t;
  },
  // Baldosas pastel con florecitas y junta dorada
  baldosas(rep) {
    return this.lienzo(256, (x, n) => {
      const P = ['#ffbcd6', '#efbde9', '#d0c2f7', '#b9d9ff', '#b8ecd0', '#ffe2a4'], s = n / 4;
      for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) {
        x.fillStyle = P[(i * 3 + j * 2 + ((i + j) % 2)) % P.length]; x.fillRect(i * s, j * s, s, s);
        const g = x.createRadialGradient(i * s + s / 2, j * s + s / 2, 2, i * s + s / 2, j * s + s / 2, s * 0.7); g.addColorStop(0, 'rgba(255,255,255,0.3)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(i * s, j * s, s, s);
      }
      x.strokeStyle = '#f3d79a'; x.lineWidth = 3; for (let k = 0; k <= 4; k++) { x.beginPath(); x.moveTo(k * s, 0); x.lineTo(k * s, n); x.stroke(); x.beginPath(); x.moveTo(0, k * s); x.lineTo(n, k * s); x.stroke(); }
      // Florecitas en las esquinas
      for (let i = 0; i <= 4; i++) for (let j = 0; j <= 4; j++) {
        const cx = i * s, cy = j * s, c = ['#ff9ec7', '#b99cff', '#8fd3ff', '#ffd36e'][(i + j) % 4];
        for (let p = 0; p < 4; p++) { x.fillStyle = c; x.beginPath(); x.arc(cx + Math.cos(p * 1.571) * 5, cy + Math.sin(p * 1.571) * 5, 4.2, 0, 7); x.fill(); }
        x.fillStyle = '#fff6c9'; x.beginPath(); x.arc(cx, cy, 2.8, 0, 7); x.fill();
      }
    }, rep);
  },
  // Césped pastel (menta con tréboles y florecitas)
  cesped(base, rep) {
    return this.lienzo(256, (x, n) => {
      x.fillStyle = base || '#c8f5d8'; x.fillRect(0, 0, n, n);
      for (let i = 0; i < 900; i++) { x.fillStyle = `hsla(${140 + Math.random() * 25},60%,${70 + Math.random() * 15}%,0.55)`; x.fillRect(Math.random() * n, Math.random() * n, 2, 5 + Math.random() * 4); }
      for (let i = 0; i < 26; i++) { const cx = Math.random() * n, cy = Math.random() * n, c = ['#ffb3d1', '#ffffff', '#d7c2ff', '#fff2a6'][i % 4]; x.fillStyle = c; for (let p = 0; p < 5; p++) { x.beginPath(); x.arc(cx + Math.cos(p * 1.256) * 3.4, cy + Math.sin(p * 1.256) * 3.4, 2.6, 0, 7); x.fill(); } x.fillStyle = '#ffd86e'; x.beginPath(); x.arc(cx, cy, 1.8, 0, 7); x.fill(); }
    }, rep);
  },
  // Manchas de pintura pastel (estudio)
  salpicado(rep) {
    return this.lienzo(256, (x, n) => {
      x.fillStyle = '#fffaf0'; x.fillRect(0, 0, n, n);
      x.strokeStyle = 'rgba(230,205,170,0.5)'; x.lineWidth = 2; for (let i = 0; i < 9; i++) { x.beginPath(); x.moveTo(0, i * 32); x.lineTo(n, i * 32); x.stroke(); }
      const C = ['#ff9ec7', '#8fd3ff', '#ffd36e', '#9fe6c0', '#c7a6ff', '#ffb38a'];
      for (let i = 0; i < 18; i++) {
        const cx = Math.random() * n, cy = Math.random() * n, r = 6 + Math.random() * 14; x.fillStyle = C[i % C.length]; x.globalAlpha = 0.75;
        x.beginPath(); x.arc(cx, cy, r, 0, 7); x.fill();
        for (let k = 0; k < 7; k++) { const a = Math.random() * 6.28, d = r * (1 + Math.random() * 1.2); x.beginPath(); x.arc(cx + Math.cos(a) * d, cy + Math.sin(a) * d, 1.5 + Math.random() * 3.5, 0, 7); x.fill(); }
      }
      x.globalAlpha = 1;
    }, rep);
  },
  // Cielo de noche lila con estrellitas (oráculo)
  estrellado(rep) {
    return this.lienzo(256, (x, n) => {
      const g = x.createLinearGradient(0, 0, n, n); g.addColorStop(0, '#d9c8ff'); g.addColorStop(1, '#c4d4ff'); x.fillStyle = g; x.fillRect(0, 0, n, n);
      for (let i = 0; i < 70; i++) { x.fillStyle = i % 5 ? 'rgba(255,255,255,0.85)' : '#fff1a8'; const s = i % 7 ? 1.4 : 3; x.beginPath(); x.arc(Math.random() * n, Math.random() * n, s, 0, 7); x.fill(); }
      x.strokeStyle = 'rgba(255,255,255,0.5)'; x.lineWidth = 2; x.beginPath(); x.arc(n / 2, n / 2, n * 0.42, 0, 7); x.stroke();
    }, rep);
  },

  /* ------------------------------------------------- piezas de parkour */
  // Le pone glaseado, gotitas y chispitas a un bloque (son hijos: si el bloque se mueve, se mueven con él)
  bloque(c, color, opts) {
    const o = opts || {}, m = c.mesh, w = c.hx * 2, h = c.hy * 2, d = c.hz * 2;
    m.material = mat(color, { emissive: new THREE.Color(color).multiplyScalar(0.04) });
    const top = this.claro(color, 0.3), tm = mat(top, { emissive: new THREE.Color(top).multiplyScalar(0.05) });
    const cap = put(new THREE.Mesh(new THREE.BoxGeometry(w + 0.18, 0.2, d + 0.18), tm), 0, h / 2 + 0.02, 0, m); cap.receiveShadow = true;
    // Gotitas de glaseado colgando por las orillas
    const gg = this.g('gota', () => new THREE.SphereGeometry(0.2, 10, 8));
    const per = Math.max(2, Math.round(w / 1.3));
    for (let i = 0; i < per; i++) for (const s of [-1, 1]) {
      const t = (i + 0.5) / per - 0.5, L = 0.6 + ((i * 7 + (s > 0 ? 3 : 0)) % 5) * 0.12;
      const a = put(new THREE.Mesh(gg, tm), t * w, h / 2 - 0.12, s * (d / 2 + 0.06), m); a.scale.set(1, L, 0.7);
      const b = put(new THREE.Mesh(gg, tm), s * (w / 2 + 0.06), h / 2 - 0.12, t * d, m); b.scale.set(0.7, L * 0.9, 1);
    }
    // Chispitas de colores encima
    if (!o.liso) {
      const cg = this.g('chispa', () => new THREE.BoxGeometry(0.22, 0.05, 0.07)), C = [0xff8fbf, 0x8fd3ff, 0xffd36e, 0x9fe6c0, 0xc7a6ff, 0xffffff];
      for (let i = 0; i < 7; i++) { const s = put(new THREE.Mesh(cg, glow(C[i % C.length])), ((i * 0.37) % 1 - 0.5) * (w - 0.6), h / 2 + 0.14, ((i * 0.61) % 1 - 0.5) * (d - 0.6), m); s.rotation.y = i * 1.3; }
    }
    return c;
  },
  // Trampolín de gelatina rosita con resortes dorados
  gelatina(c) {
    const m = c.mesh, w = c.hx * 2, h = c.hy * 2;
    m.material = mat(this.C.menta, { emissive: 0x153526 });
    m.children.slice().forEach(ch => m.remove(ch));
    const jel = put(new THREE.Mesh(new THREE.BoxGeometry(w - 0.5, 0.5, w - 0.5), new THREE.MeshPhongMaterial({ color: 0xff9ec7, emissive: 0x5a1834, shininess: 90, transparent: true, opacity: 0.85 })), 0, h / 2 + 0.25, 0, m);
    put(new THREE.Mesh(new THREE.BoxGeometry(w - 1.2, 0.06, 0.25), glow(0xffffff, { transparent: true, opacity: 0.6 })), -0.3, h / 2 + 0.51, -0.6, m);
    const rg = this.g('resorte', () => new THREE.TorusGeometry(0.22, 0.05, 6, 14));
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sz]) => { for (let k = 0; k < 3; k++) { const r = put(new THREE.Mesh(rg, mat(this.C.oro, { emissive: 0x403010 })), sx * (w / 2 - 0.25), -h / 2 + 0.1 - k * 0.14, sz * (w / 2 - 0.25), m); r.rotation.x = Math.PI / 2; } });
    for (let i = 0; i < 6; i++) put(sph(0.12, [0xffffff, 0xfff1a8, 0xcdb4db][i % 3]), (i / 5 - 0.5) * (w - 1), h / 2 + 0.55, ((i * 0.7) % 1 - 0.5) * (w - 1.2), m);
    this.gelatinas.push(jel);
  },

  /* ----------------------------------------------------------- islas */
  // Isla flotante en forma de pastel: piso texturizado, capas y rocas de cristal colgando
  isla(x, y, z, top, lado, tex) {
    const S = G.scene, g = new THREE.Group(); g.position.set(x, y, z); S.add(g);
    const piso = put(new THREE.Mesh(new THREE.BoxGeometry(14.2, 0.12, 14.2), new THREE.MeshLambertMaterial({ map: tex, color: 0xd8d0da })), 0, -0.05, 0, g); piso.receiveShadow = true;
    // Festón de crema alrededor del borde
    const fg = this.g('feston', () => new THREE.SphereGeometry(0.42, 10, 8)), fm = mat(0xfff0e6);
    for (let i = 0; i < 4; i++) for (let k = 0; k < 13; k++) {
      const t = (k + 0.5) / 13 * 14 - 7, a = i * Math.PI / 2, px = Math.cos(a) * 7.05 - Math.sin(a) * t, pz = Math.sin(a) * 7.05 + Math.cos(a) * t;
      put(new THREE.Mesh(fg, fm), px, -0.05, pz, g).scale.set(1, 0.55, 1);
    }
    // Capas del pastel (debajo de la isla)
    put(box(13.4, 1.0, 13.4, lado, { emissive: new THREE.Color(lado).multiplyScalar(0.1) }), 0, -2.45, 0, g);
    put(box(13.6, 0.16, 13.6, this.C.crema), 0, -1.95, 0, g);
    put(box(12.2, 1.2, 12.2, this.claro(lado, 0.3)), 0, -3.4, 0, g);
    // Rocas de cristal pastel colgando
    const cm = [0xe2d4f5, 0xffd6e8, 0xd4ecff, 0xd9f7e6];
    for (let i = 0; i < 9; i++) {
      const a = i * 2.4, r = (i % 3) * 2.2, h = 3 + (i * 7) % 5;
      const c = put(cone(1.6 - (i % 3) * 0.3, h, cm[i % 4], 6, { emissive: 0x1c1626 }), Math.cos(a) * r, -4 - h / 2, Math.sin(a) * r, g); c.rotation.x = Math.PI;
    }
    for (let i = 0; i < 5; i++) { const a = i * 1.3 + 0.4, cr = put(new THREE.Mesh(new THREE.OctahedronGeometry(0.5 + (i % 2) * 0.3, 0), glow([0xffc8dd, 0xcdb4db, 0xa2d2ff][i % 3], { transparent: true, opacity: 0.85 })), Math.cos(a) * 8.6, -2 - (i % 3), Math.sin(a) * 8.6, g); this.cristales.push({ o: cr, y: cr.position.y, ph: i }); }
    return g;
  },

  /* -------------------------------------------------------- adornos */
  // Arbolito de Navidad pastel con perlitas, moños y estrella
  arbol(x, y, z, k) {
    const S = G.scene, g = new THREE.Group(); g.position.set(x, y, z); g.scale.setScalar(k || 1); S.add(g);
    const tr = put(new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.28, 1, 10), mat(0xf6e3d0)), 0, 0.5, 0, g);
    for (let i = 0; i < 3; i++) put(new THREE.Mesh(new THREE.TorusGeometry(0.25, 0.04, 6, 14), mat(0xff9ec7)), 0, 0.2 + i * 0.3, 0, g).rotation.x = Math.PI / 2;
    const cols = [0xb9f3d0, 0xa8ecc4, 0x97e3b8];
    [[1.7, 1.5, 1.5], [1.35, 1.4, 2.45], [0.95, 1.3, 3.3], [0.55, 0.9, 3.95]].forEach(([r, h, yy], i) => {
      put(cone(r, h, cols[i % 3], 10, { emissive: 0x0e2a1c }), 0, yy, 0, g);
      put(new THREE.Mesh(new THREE.TorusGeometry(r * 0.78, 0.05, 6, 24), mat(0xffffff, { emissive: 0x404040 })), 0, yy - h * 0.35, 0, g).rotation.x = Math.PI / 2;    // nieve/glaseado
    });
    const C = [0xffafcc, 0xcdb4db, 0xa2d2ff, 0xfff1a8, 0xffd6a5];
    for (let i = 0; i < 16; i++) { const a = i * 1.1, yy = 1.1 + (i % 5) * 0.62, r = 1.45 - (i % 5) * 0.26; put(new THREE.Mesh(this.g('perla', () => new THREE.SphereGeometry(0.13, 10, 8)), glow(C[i % 5])), Math.cos(a) * r, yy, Math.sin(a) * r, g); }
    // Moñitos
    for (let i = 0; i < 3; i++) { const a = i * 2.1 + 0.5, b = new THREE.Group(); b.position.set(Math.cos(a) * 1.2, 1.7 + i * 0.5, Math.sin(a) * 1.2); b.lookAt(0, b.position.y, 0); g.add(b); [-1, 1].forEach(s => put(new THREE.Mesh(new THREE.TorusGeometry(0.12, 0.05, 6, 12), mat(0xff8fbf)), s * 0.12, 0, 0, b)); }
    const st = put(new THREE.Mesh(new THREE.OctahedronGeometry(0.32, 0), glow(0xffe9a0)), 0, 4.55, 0, g); st.scale.set(1, 1.2, 0.5);
    const h = W_brillo('rgba(255,236,170,0.7)', 2.2); if (h) { h.position.set(0, 4.55, 0); g.add(h); }
    // Regalitos debajo
    [[0.9, 0.6, 0xffc8dd], [-0.8, 0.9, 0xcdb4db], [0.2, -1.1, 0xa2d2ff]].forEach(([px, pz, c], i) => { const s = 0.45 + i * 0.08; put(box(s, s, s, c), px, s / 2, pz, g); put(box(s + 0.02, s + 0.02, 0.08, 0xffffff), px, s / 2, pz, g); put(box(0.08, s + 0.02, s + 0.02, 0xffffff), px, s / 2, pz, g); });
    this.faroles.push({ star: st, h });
    return g;
  },
  // Farolito pastel (se prende más de noche)
  farol(x, y, z, col) {
    const S = G.scene, g = new THREE.Group(); g.position.set(x, y, z); S.add(g);
    put(new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.1, 2.6, 8), mat(0xfff8f0)), 0, 1.3, 0, g);
    put(new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.28, 0.18, 10), mat(this.C.lila)), 0, 0.09, 0, g);
    const gl = put(new THREE.Mesh(new THREE.SphereGeometry(0.3, 14, 10), glow(col || 0xffe7f2)), 0, 2.8, 0, g);
    put(new THREE.Mesh(new THREE.ConeGeometry(0.36, 0.26, 10), mat(this.C.rosa2)), 0, 3.18, 0, g);
    const h = W_brillo('rgba(255,190,220,0.8)', 2); if (h) { h.position.set(0, 2.8, 0); g.add(h); }
    this.faroles.push({ gl, h });
    return g;
  },
  // Racimo de globos que se mecen
  globos(x, y, z, n) {
    const S = G.scene, g = new THREE.Group(); g.position.set(x, y, z); S.add(g);
    const C = [0xffafcc, 0xcdb4db, 0xa2d2ff, 0xfff1a8, 0xb9f3d0, 0xffd6a5];
    for (let i = 0; i < (n || 5); i++) {
      const a = i * 1.26, hx = Math.cos(a) * 0.45, hz = Math.sin(a) * 0.45, hy = 2.6 + (i % 3) * 0.35;
      const b = put(new THREE.Mesh(this.g('globo', () => new THREE.SphereGeometry(0.42, 14, 12)), new THREE.MeshPhongMaterial({ color: C[i % C.length], shininess: 80, emissive: new THREE.Color(C[i % C.length]).multiplyScalar(0.06) })), hx, hy, hz, g); b.scale.y = 1.18;
      put(new THREE.Mesh(this.g('nudo', () => new THREE.ConeGeometry(0.07, 0.1, 6)), mat(C[i % C.length])), hx, hy - 0.52, hz, g);
      const L = hy - 0.5, cu = put(new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, L, 3), glow(0xffffff)), hx / 2, L / 2, hz / 2, g); cu.rotation.z = -Math.atan2(hx, L); cu.rotation.x = Math.atan2(hz, L);
    }
    this.racimos.push({ g, ph: x * 0.3 + z });
    return g;
  },
  // Banderines entre dos puntos
  banderines(a, b, y) {
    const S = G.scene, n = Math.max(6, Math.round(Math.hypot(b.x - a.x, b.z - a.z) / 0.7)), C = [0xffafcc, 0xcdb4db, 0xa2d2ff, 0xfff1a8, 0xb9f3d0];
    const tri = this.g('bandera', () => { const s = new THREE.Shape(); s.moveTo(-0.22, 0); s.lineTo(0.22, 0); s.lineTo(0, -0.42); s.lineTo(-0.22, 0); return new THREE.ShapeGeometry(s); });
    const pts = [];
    for (let i = 0; i <= n; i++) { const t = i / n; pts.push(new THREE.Vector3(lerp(a.x, b.x, t), y - Math.sin(t * Math.PI) * 0.8, lerp(a.z, b.z, t))); }
    S.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineBasicMaterial({ color: 0xffffff })));
    const ang = Math.atan2(b.x - a.x, b.z - a.z) - Math.PI / 2;
    for (let i = 1; i < n; i++) { const f = put(new THREE.Mesh(tri, glow(C[i % C.length], { side: THREE.DoubleSide })), pts[i].x, pts[i].y, pts[i].z, S); f.rotation.y = ang; }
  },
  // Arco de globos sobre la entrada de cada camino
  arco(x, z, rotY, col) {
    const S = G.scene, g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = rotY; S.add(g);
    const C = [col, 0xffffff, this.claro(col, 0.45)], bg = this.g('bolaArco', () => new THREE.SphereGeometry(0.36, 12, 10));
    for (let i = 0; i <= 22; i++) { const a = i / 22 * Math.PI, m = new THREE.MeshPhongMaterial({ color: C[i % 3], shininess: 70, emissive: new THREE.Color(C[i % 3]).multiplyScalar(0.05) }); put(new THREE.Mesh(bg, m), Math.cos(a) * 2.2, Math.sin(a) * 3.4 + 0.2, 0, g); }
    return g;
  },
  // Nubes de algodón de azúcar alrededor del lobby (flotan despacito)
  nubesPastel(n) {
    const S = G.scene, C = [0xffffff, 0xffe6f1, 0xefe4ff, 0xe4f1ff], gg = this.g('nube', () => new THREE.SphereGeometry(1, 14, 10));
    for (let i = 0; i < n; i++) {
      const a = i * 2.4, r = 36 + (i * 13) % 55, x = Math.cos(a) * r, z = Math.sin(a) * r, y = -7 + (i * 7) % 22;
      const g = new THREE.Group(); g.position.set(x, y, z); S.add(g);
      const m = mat(C[i % 4], { emissive: new THREE.Color(C[i % 4]).multiplyScalar(0.25) });
      for (let k = 0; k < 6; k++) { const s = 1.6 + ((k * 5 + i) % 4) * 0.55; const b = put(new THREE.Mesh(gg, m), (k - 2.5) * 1.5, (k % 2) * 0.6 + Math.sin(k) * 0.3, ((k * 3) % 4 - 1.5) * 0.7, g); b.scale.set(s, s * 0.7, s); }
      this.nubes.push({ g, x, y, ph: i });
    }
  },

  /* --------------------------------------------------------- animación */
  update(dt, t) {
    const W = GuatemalaWorldSync, noche = W.s ? clamp(W.s.faroles || 0, 0, 1) : 0;
    this.nubes.forEach(c => { c.g.position.y = c.y + Math.sin(t * 0.4 + c.ph) * 0.6; c.g.position.x = c.x + Math.sin(t * 0.07 + c.ph) * 3; });
    this.racimos.forEach(b => { b.g.rotation.z = Math.sin(t * 1.1 + b.ph) * 0.06; b.g.rotation.x = Math.cos(t * 0.9 + b.ph) * 0.05; });
    this.gelatinas.forEach((j, i) => { const s = 1 + Math.sin(t * 5 + i) * 0.04; j.scale.set(1 / s, s, 1 / s); });
    this.cristales.forEach(c => { c.o.position.y = c.y + Math.sin(t * 1.3 + c.ph) * 0.3; c.o.rotation.y = t * 0.6 + c.ph; });
    this.faroles.forEach((f, i) => { if (f.h) { f.h.material.opacity = noche * (0.85 + Math.sin(t * 2 + i) * 0.1); f.h.visible = noche > 0.05; } if (f.star) f.star.rotation.y = t; });
  }
};
