'use strict';
/* =====================================================================
   CASA · PIEZAS: formas, materiales y catálogo del editor de la casita.
   · CasaGeo  : formas básicas (cubo, esfera, arco, escalera…) a su tamaño real.
   · CasaMat  : materiales con textura hecha por código. La textura mide siempre
                lo mismo aunque el objeto se estire (se proyecta en 3 ejes).
   · CasaCat  : el catálogo. Para agregar un mueble nuevo basta con una línea:
                pon('id', 'Nombre', 'categoría', {partes: [color, material]}, [piezas]).
   Medidas: 1 unidad ≈ 1 metro (ella mide 1.9). El origen de cada objeto es el centro de su base.
   ===================================================================== */

/* -------------------------------------------------------------- FORMAS */
const CasaGeo = {
  prisma(pts, d) {
    const s = pts instanceof THREE.Shape ? pts : new THREE.Shape(pts.map(p => new THREE.Vector2(p[0], p[1])));
    const g = new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false, curveSegments: 14 }); g.translate(0, 0, -d / 2); return g;
  },
  // Caja con orillas suaves. n = 3 (chaflán) o 5 (redonda)
  redonda(w, h, d, r, n) {
    const g = new THREE.BoxGeometry(w, h, d, n, n, n), p = g.attributes.position, N = g.attributes.normal, m = (n - 1) / 2, v = new THREE.Vector3(), H = [w / 2, h / 2, d / 2];
    r = Math.min(r, w / 2, h / 2, d / 2);
    for (let i = 0; i < p.count; i++) {
      const q = [p.getX(i) / w, p.getY(i) / h, p.getZ(i) / d].map(x => Math.round((x + 0.5) * n));
      const e = q.map(x => x <= m ? (x - m) / m : (x - m - 1) / m), s = q.map(x => x <= m ? -1 : 1);
      v.set(e[0], e[1], e[2]).normalize();
      p.setXYZ(i, s[0] * (H[0] - r) + v.x * r, s[1] * (H[1] - r) + v.y * r, s[2] * (H[2] - r) + v.z * r); N.setXYZ(i, v.x, v.y, v.z);
    }
    return g;
  },
  // Devuelve la forma centrada en el origen, sin índices, con posición y normales
  hacer(k, w, h, d, o) {
    let g; const T = THREE;
    switch (k) {
      case 'caja': g = new T.BoxGeometry(w, h, d); break;
      case 'suave': g = this.redonda(w, h, d, o || Math.min(w, h, d) * 0.22, 3); break;
      case 'cojin': g = this.redonda(w, h, d, o || Math.min(w, h, d) * 0.48, 5); break;
      case 'esf': g = new T.SphereGeometry(0.5, 20, 14); g.scale(w, h, d); break;
      case 'bola': g = new T.SphereGeometry(0.5, 10, 7); g.scale(w, h, d); break;
      case 'semi': { const a = new T.SphereGeometry(0.5, 20, 8, 0, Math.PI * 2, 0, Math.PI / 2), b = new T.CircleGeometry(0.5, 20); b.rotateX(Math.PI / 2); g = this.unir([a, b]); g.translate(0, -0.25, 0); g.scale(w, h * 2, d); break; }
      case 'cil': g = new T.CylinderGeometry(0.5 * (o == null ? 1 : o), 0.5, 1, 22); g.scale(w, h, d); break;
      case 'palo': g = new T.CylinderGeometry(0.5 * (o == null ? 1 : o), 0.5, 1, 8); g.scale(w, h, d); break;
      case 'cono': g = new T.ConeGeometry(0.5, 1, 22); g.scale(w, h, d); break;
      case 'pir': g = new T.ConeGeometry(Math.SQRT1_2, 1, 4, 1); g.rotateY(Math.PI / 4); g = g.toNonIndexed(); g.computeVertexNormals(); g.scale(w, h, d); break;
      case 'cuna': g = this.prisma([[-0.5, -0.5], [0.5, -0.5], [-0.5, 0.5]], 1); g.scale(w, h, d); break;
      case 'tri': g = this.prisma([[-0.5, -0.5], [0.5, -0.5], [0, 0.5]], 1); g.scale(w, h, d); break;
      case 'toro': g = new T.TorusGeometry(0.5 - (d / Math.max(w, 1e-6)) / 2, (d / Math.max(w, 1e-6)) / 2, 8, 24, o ? o * Math.PI / 180 : Math.PI * 2); g.scale(w, h, w); break;
      case 'torno': g = new T.LatheGeometry(o.map(p => new T.Vector2(p[0] * 0.5, p[1] - 0.5)), 22); g.computeVertexNormals(); g.scale(w, h, d); break;
      case 'tubo': g = new T.LatheGeometry([[1, 0], [1, 1], [o || 0.8, 1], [o || 0.8, 0], [1, 0]].map(p => new T.Vector2(p[0] * 0.5, p[1] - 0.5)), 24).toNonIndexed(); g.computeVertexNormals(); g.scale(w, h, d); break;
      case 'arco': {
        const b = (o || 0.18) * w, r = w / 2 - b, s = new T.Shape(), y0 = -h / 2, yc = Math.max(y0, h / 2 - b - r);
        s.moveTo(-w / 2, y0); s.lineTo(-w / 2, h / 2); s.lineTo(w / 2, h / 2); s.lineTo(w / 2, y0); s.lineTo(r, y0); s.lineTo(r, yc); s.absarc(0, yc, r, 0, Math.PI, false); s.lineTo(-r, y0);
        g = this.prisma(s, d); break;
      }
      case 'marco': {
        const b = o || 0.08, s = new T.Shape(), q = new T.Path();
        s.moveTo(-w / 2, -h / 2); s.lineTo(w / 2, -h / 2); s.lineTo(w / 2, h / 2); s.lineTo(-w / 2, h / 2); s.closePath();
        q.moveTo(-w / 2 + b, -h / 2 + b); q.lineTo(-w / 2 + b, h / 2 - b); q.lineTo(w / 2 - b, h / 2 - b); q.lineTo(w / 2 - b, -h / 2 + b); q.closePath(); s.holes.push(q);
        g = this.prisma(s, d); break;
      }
      case 'escalera': {
        const n = o || 6, L = []; for (let i = 0; i < n; i++) { const a = new T.BoxGeometry(w, h * (i + 1) / n, d / n); a.translate(0, h * (i + 1) / n / 2 - h / 2, d / 2 - d / n * (i + 0.5)); L.push(a); } g = this.unir(L); break;
      }
      case 'corazon': {
        const s = new T.Shape(); s.moveTo(0, -0.5); s.bezierCurveTo(-0.28, -0.26, -0.5, -0.05, -0.5, 0.2); s.bezierCurveTo(-0.5, 0.42, -0.34, 0.5, -0.24, 0.5); s.bezierCurveTo(-0.12, 0.5, -0.03, 0.42, 0, 0.3);
        s.bezierCurveTo(0.03, 0.42, 0.12, 0.5, 0.24, 0.5); s.bezierCurveTo(0.34, 0.5, 0.5, 0.42, 0.5, 0.2); s.bezierCurveTo(0.5, -0.05, 0.28, -0.26, 0, -0.5); g = this.prisma(s, 1); g.scale(w, h, d); break;
      }
      case 'estrella': { const P = []; for (let i = 0; i < 10; i++) { const r = i % 2 ? 0.22 : 0.5, a = Math.PI / 2 + i * Math.PI / 5; P.push([Math.cos(a) * r, Math.sin(a) * r]); } g = this.prisma(P, 1); g.scale(w, h, d); break; }
      case 'luna': { const s = new T.Shape(); s.absarc(0, 0, 0.5, 0.9, Math.PI * 2 - 0.9, false); s.absarc(0.26, 0, 0.395, Math.PI * 2 - 1.42, 1.42, true); g = this.prisma(s, 1); g.scale(w, h, d); break; }
      default: g = new T.BoxGeometry(w, h, d);
    }
    if (g.index) g = g.toNonIndexed();
    Object.keys(g.attributes).forEach(a => { if (a !== 'position' && a !== 'normal') g.deleteAttribute(a); });
    return g;
  },
  unir(L) {
    L = L.map(g => g.index ? g.toNonIndexed() : g);
    const n = L.reduce((a, g) => a + g.attributes.position.count, 0), out = new THREE.BufferGeometry(), noms = Object.keys(L[0].attributes).filter(k => k !== 'uv');
    noms.forEach(k => { const A = new Float32Array(n * 3); let i = 0; L.forEach(g => { A.set(g.attributes[k].array, i); i += g.attributes[k].array.length; }); out.setAttribute(k, new THREE.BufferAttribute(A, 3)); });
    return out;
  }
};

/* ---------------------------------------------------------- MATERIALES */
const CasaMat = {
  // n: nombre, tx: textura, m: metros que mide la textura, b: brillo, o: opacidad, env: refleja, neon: brilla sola
  LISTA: {
    liso: { n: 'Mate' }, plastico: { n: 'Plástico', b: 55 }, madera: { n: 'Madera', tx: 'madera', m: 1 }, parquet: { n: 'Parquet', tx: 'parquet', m: 1.6, b: 12 }, tablas: { n: 'Tablas', tx: 'tablas', m: 1.4 },
    metal: { n: 'Metal', b: 85, env: 0.55 }, dorado: { n: 'Metal cepillado', tx: 'cepillo', m: 0.5, b: 70, env: 0.35 }, vidrio: { n: 'Vidrio', b: 95, o: 0.32, env: 0.35 }, ventana: { n: 'Cristal de ventana', b: 95, o: 0.24, env: 0.35 }, transparente: { n: 'Transparente', b: 20, o: 0.45 },
    tela: { n: 'Tela', tx: 'tela', m: 0.25 }, peluche: { n: 'Peluche', tx: 'peluche', m: 0.45 }, marmol: { n: 'Mármol', tx: 'marmol', m: 1.8, b: 60, env: 0.08 }, ladrillo: { n: 'Ladrillo', tx: 'ladrillo', m: 1.2 },
    cemento: { n: 'Cemento', tx: 'cemento', m: 1.5 }, piedra: { n: 'Piedra', tx: 'piedra', m: 1.6 }, ceramica: { n: 'Cerámica', b: 80, env: 0.16 }, azulejo: { n: 'Azulejo', tx: 'azulejo', m: 0.8, b: 60, env: 0.06 }, ajedrez: { n: 'Cuadros', tx: 'ajedrez', m: 1, b: 40 },
    neon: { n: 'Neón', neon: true }, pasto: { n: 'Pasto', tx: 'pasto', m: 0.9 },
    rayas: { n: 'Tapiz rayas', tx: 'rayas', m: 0.8 }, lunares: { n: 'Tapiz lunares', tx: 'lunares', m: 0.8 }, corazones: { n: 'Tapiz corazones', tx: 'corazones', m: 1 }, flores: { n: 'Tapiz flores', tx: 'flores', m: 1.2 }, estrellas: { n: 'Tapiz estrellas', tx: 'estrellas', m: 1.2 }, nubes: { n: 'Tapiz nubes', tx: 'nubes', m: 1.8 }
  },
  tex: {}, cache: new Map(), _env: null, ventanas: [], _br: 0,
  // De noche y vistas desde afuera, las ventanas de las casas se ven con la luz prendida
  brillan(k, dt) { const a = this._br, b = this._br = Math.abs(k - a) < 0.01 ? k : lerp(a, k, 1 - Math.exp(-dt * 5)); if (a === b && this._nv === this.ventanas.length) return; this._nv = this.ventanas.length; this.ventanas.forEach(m => { m.emissive.setHex(0xffb75c).multiplyScalar(b * 0.92); m.color.copy(m._c || (m._c = m.color.clone())).lerp(this._ma || (this._ma = new THREE.Color(0x3a2a1c)), b); m.opacity = lerp(m._o, 0.86, b); m.reflectivity = m._env * (1 - b); }); },
  // Texturas en gris claro: el color elegido las tiñe
  textura(t) {
    if (this.tex[t]) return this.tex[t];
    const N = 256, c = document.createElement('canvas'); c.width = c.height = N; const x = c.getContext('2d'); let sem = 7 + t.length * 131 + t.charCodeAt(0) * 17;
    const R = () => (sem = (sem * 16807) % 2147483647) / 2147483647, G1 = v => `rgb(${v | 0},${v | 0},${v | 0})`, F = (v, a, b, w, h) => { x.fillStyle = typeof v === 'number' ? G1(v) : v; x.fillRect(a, b, w, h); };
    const veta = (x0, y0, w, h, base, hor) => { F(base, x0, y0, w, h); x.save(); x.beginPath(); x.rect(x0, y0, w, h); x.clip(); for (let i = 0; i < (hor ? h : w) / 3.2; i++) { const p = R() * (hor ? h : w), a = R() * 6; x.strokeStyle = `rgba(70,45,25,${0.05 + R() * 0.13})`; x.lineWidth = 0.6 + R() * 1.6; x.beginPath(); for (let k = 0; k <= 16; k++) { const q = k / 16, e = Math.sin(q * 6.283 + a) * 2.4; if (hor) x[k ? 'lineTo' : 'moveTo'](x0 + q * w, y0 + p + e); else x[k ? 'lineTo' : 'moveTo'](x0 + p + e, y0 + q * h); } x.stroke(); } x.restore(); };
    const ruido = (n, a, tam) => { for (let i = 0; i < n; i++) { x.fillStyle = R() < 0.5 ? `rgba(0,0,0,${a})` : `rgba(255,255,255,${a})`; const s = 1 + R() * tam; x.fillRect(R() * N, R() * N, s, s); } };
    const sello = (dib, L) => L.forEach(p => [-N, 0, N].forEach(a => [-N, 0, N].forEach(b => { x.save(); x.translate(p[0] + a, p[1] + b); x.rotate(p[2] || 0); dib(p); x.restore(); })));
    F(255, 0, 0, N, N);
    if (t === 'madera') { veta(0, 0, N, N, 238, true); }
    else if (t === 'tablas') { for (let i = 0; i < 4; i++) { veta(0, i * 64, N, 64, 224 + R() * 28, true); F('rgba(40,25,15,.55)', 0, i * 64, N, 2); const j = Math.floor(R() * 200); F('rgba(40,25,15,.45)', j, i * 64, 2, 64); } }
    else if (t === 'parquet') { for (let r = 0; r < 2; r++) for (let q = 0; q < 2; q++) for (let k = 0; k < 4; k++) { const h = (r + q) % 2; if (h) { veta(q * 128, r * 128 + k * 32, 128, 32, 212 + R() * 40, true); F('rgba(40,25,15,.4)', q * 128, r * 128 + k * 32, 128, 1.5); } else { veta(q * 128 + k * 32, r * 128, 32, 128, 212 + R() * 40, false); F('rgba(40,25,15,.4)', q * 128 + k * 32, r * 128, 1.5, 128); } } }
    else if (t === 'tela') { for (let i = 0; i < N; i += 8) for (let j = 0; j < N; j += 8) { const v = (i + j) / 8 % 2; F(v ? 250 : 232, i, j, 8, 8); F(v ? 238 : 246, i, j + 3, 8, 2); } ruido(900, 0.03, 2); }
    else if (t === 'peluche') { F(240, 0, 0, N, N); for (let i = 0; i < 2600; i++) { const a = R() * N, b = R() * N, g = R() * 6.28; x.strokeStyle = `rgba(${R() < 0.5 ? '0,0,0' : '255,255,255'},.13)`; x.lineWidth = 1.4; x.beginPath(); x.moveTo(a, b); x.lineTo(a + Math.cos(g) * 7, b + Math.sin(g) * 7); x.stroke(); } }
    else if (t === 'marmol') { F(250, 0, 0, N, N); for (let i = 0; i < 9; i++) { let y = R() * N; const f = 1 + Math.floor(R() * 2), a = 14 + R() * 26, ph = R() * 6; x.strokeStyle = `rgba(90,90,110,${0.08 + R() * 0.2})`; x.lineWidth = 0.7 + R() * 2.6; for (let q = -1; q < 2; q++) { x.beginPath(); for (let k = 0; k <= 64; k++) { const u = k / 64 * 6.283; x[k ? 'lineTo' : 'moveTo'](k * 4, y + q * N + Math.sin(u * f + ph) * a + Math.sin(u * 5 + ph * 2) * 5); } x.stroke(); } } }
    else if (t === 'ladrillo') { F(214, 0, 0, N, N); for (let r = 0; r < 8; r++) for (let q = -1; q < 4; q++) { const v = 205 + R() * 45; F(q === 3 && r % 2 ? 228 : v, q * 64 + (r % 2 ? 32 : 0) + 3, r * 32 + 3, 58, 26); } F(228, 0, 0, 0, 0); ruido(1500, 0.05, 2); }
    else if (t === 'cemento') { F(236, 0, 0, N, N); ruido(5000, 0.035, 3); for (let i = 0; i < 40; i++) { x.fillStyle = `rgba(0,0,0,${0.02 + R() * 0.03})`; x.beginPath(); x.arc(R() * N, R() * N, 8 + R() * 26, 0, 7); x.fill(); } }
    else if (t === 'piedra') { F(150, 0, 0, N, N); const L = []; for (let r = 0; r < 4; r++) for (let q = 0; q < 4; q++) L.push([q * 64 + 32 + (r % 2 ? 24 : 0) + R() * 8, r * 64 + 32 + R() * 6, 0, 196 + R() * 56, 26 + R() * 5, 25 + R() * 5]); sello(p => { x.fillStyle = G1(p[3]); x.beginPath(); for (let k = 0; k < 8; k++) { const a = k / 8 * 6.283, e = 1 + Math.sin(k * 7 + p[3]) * 0.09; x.lineTo(Math.cos(a) * p[4] * e * 1.08, Math.sin(a) * p[5] * e * 1.08); } x.closePath(); x.fill(); }, L); ruido(1800, 0.05, 2); }
    else if (t === 'azulejo') { F(208, 0, 0, N, N); for (let r = 0; r < 4; r++) for (let q = 0; q < 4; q++) { F(246 + R() * 9, q * 64 + 2, r * 64 + 2, 60, 60); F('rgba(255,255,255,.7)', q * 64 + 5, r * 64 + 5, 54, 2); } }
    else if (t === 'ajedrez') { F(255, 0, 0, N, N); F(150, 0, 0, 128, 128); F(150, 128, 128, 128, 128); }
    else if (t === 'cepillo') { F(236, 0, 0, N, N); for (let i = 0; i < 500; i++) F(`rgba(${R() < 0.5 ? '0,0,0' : '255,255,255'},.08)`, 0, R() * N, N, 1); }
    else if (t === 'pasto') { F(225, 0, 0, N, N); for (let i = 0; i < 2400; i++) { const a = R() * N, b = R() * N; x.strokeStyle = `rgba(${R() < 0.55 ? '0,40,0' : '255,255,180'},.2)`; x.lineWidth = 1.6; x.beginPath(); x.moveTo(a, b); x.lineTo(a + R() * 6 - 3, b - 6 - R() * 6); x.stroke(); } }
    else if (t === 'rayas') { for (let i = 0; i < 4; i++) F(222, i * 64, 0, 32, N); }
    else if (t === 'lunares') { x.fillStyle = G1(212); sello(() => { x.beginPath(); x.arc(0, 0, 17, 0, 7); x.fill(); }, [[32, 32], [96, 96], [160, 32], [224, 96], [32, 160], [96, 224], [160, 160], [224, 224]]); }
    else if (t === 'corazones') { x.fillStyle = G1(208); sello(p => { const s = p[3] || 22; x.beginPath(); x.moveTo(0, s); x.bezierCurveTo(-s * 1.7, 0, -s, -s * 1.1, 0, -s * 0.35); x.bezierCurveTo(s, -s * 1.1, s * 1.7, 0, 0, s); x.fill(); }, [[64, 64, -0.2], [192, 64, 0.2, 14], [64, 192, 0.2, 14], [192, 192, -0.2]]); }
    else if (t === 'flores') { sello(p => { x.fillStyle = G1(206); for (let k = 0; k < 5; k++) { x.beginPath(); x.arc(Math.cos(k * 1.257) * p[3], Math.sin(k * 1.257) * p[3], p[3] * 0.72, 0, 7); x.fill(); } x.fillStyle = G1(240); x.beginPath(); x.arc(0, 0, p[3] * 0.55, 0, 7); x.fill(); }, [[60, 60, 0, 15], [190, 50, 0.4, 10], [130, 140, 0.8, 13], [40, 200, 0.3, 10], [210, 200, 0.6, 15]]); }
    else if (t === 'estrellas') { x.fillStyle = G1(204); sello(p => { x.beginPath(); for (let k = 0; k < 10; k++) { const r = k % 2 ? p[3] * 0.45 : p[3], a = k * Math.PI / 5; x.lineTo(Math.sin(a) * r, -Math.cos(a) * r); } x.closePath(); x.fill(); }, [[60, 60, 0.2, 22], [190, 50, 0.5, 12], [130, 150, 0, 16], [40, 200, 0.4, 11], [215, 195, 0.1, 21]]); }
    else if (t === 'nubes') { x.fillStyle = '#fff'; F(226, 0, 0, N, N); x.fillStyle = '#fff'; sello(p => { [[-20, 0, 15], [0, -9, 20], [21, 0, 15], [0, 6, 16]].forEach(q => { x.beginPath(); x.arc(q[0] * p[3], q[1] * p[3], q[2] * p[3], 0, 7); x.fill(); }); }, [[64, 70, 0, 1.1], [196, 150, 0, 1.3], [60, 210, 0, 0.7]]); }
    const q = new THREE.CanvasTexture(c); q.wrapS = q.wrapT = THREE.RepeatWrapping; q.anisotropy = 4; q._keep = true; return this.tex[t] = q;
  },
  env() {
    if (this._env) return this._env;
    const cara = (a, b, foco) => { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), g = x.createLinearGradient(0, 0, 0, 64); g.addColorStop(0, a); g.addColorStop(1, b); x.fillStyle = g; x.fillRect(0, 0, 64, 64); if (foco) { x.fillStyle = 'rgba(255,255,255,.9)'; x.fillRect(12, 10, 16, 26); x.fillRect(34, 10, 10, 26); } return c; };
    const t = new THREE.CubeTexture([cara('#f4f0ff', '#8d7fa8', 1), cara('#f4f0ff', '#8d7fa8'), cara('#ffffff', '#f2ecff'), cara('#6f6385', '#54496a'), cara('#fdf6ff', '#9184ab', 1), cara('#efe9fb', '#857798')]);
    t.needsUpdate = true; return this._env = t;
  },
  // Ranura completa: lo que eligió ella encima de lo que trae el objeto
  ranura(d, c) { const m = (c && c.m) || d[1] || 'liso', M = this.LISTA[m] || {}, propio = !(c && c.m) || c.m === d[1]; return { c: (c && c.c) || d[0], m, o: c && c.o != null ? c.o : propio && d[2] != null ? d[2] : M.o != null ? M.o : 1, b: c && c.b != null ? c.b : propio && d[3] != null ? d[3] : M.b || 0, k: (c && c.k) || 1 }; },
  clave(r, junto) { return [r.c, r.m, +r.o.toFixed(3), Math.round(r.b), +r.k.toFixed(3), junto ? 1 : 0].join('|'); },
  dar(r, junto) {
    const K = this.clave(r, junto); let m = this.cache.get(K); if (m) return m;
    const M = this.LISTA[r.m] || this.LISTA.liso, color = new THREE.Color(r.c), base = { color };
    if (r.o < 0.995) { base.transparent = true; base.opacity = Math.max(0.03, r.o); base.depthWrite = r.o > 0.7; }
    if (M.neon) m = new THREE.MeshBasicMaterial(base);
    else if (r.b > 0.5 || M.env) {
      const s = r.b / 100; Object.assign(base, { shininess: 6 + s * s * 140, specular: new THREE.Color(1, 1, 1).multiplyScalar(0.08 + s * 0.5) });
      if (M.env) { base.envMap = this.env(); base.combine = THREE.MixOperation; base.reflectivity = M.env * (0.4 + 0.6 * s); }
      m = new THREE.MeshPhongMaterial(base); if (r.m === 'ventana') { m._o = m.opacity; m._env = m.reflectivity; this.ventanas.push(m); }
    } else m = new THREE.MeshLambertMaterial(base);
    if (junto) m.defines = Object.assign({}, m.defines, { JUNTO: '' });
    if (M.tx && !M.neon) this.triplanar(m, this.textura(M.tx), 1 / (M.m * r.k));
    m.userData.casa = K; this.cache.set(K, m); return m;
  },
  triplanar(m, tx, k) {
    m.onBeforeCompile = sh => {
      sh.uniforms.uTx = { value: tx }; sh.uniforms.uTk = { value: k };
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vTp; varying vec3 vTn;\n#ifdef JUNTO\nattribute vec3 tp; attribute vec3 tn;\n#endif')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\n#ifdef JUNTO\nvTp = tp; vTn = tn;\n#else\nvec3 eK = vec3(length(modelMatrix[0].xyz), length(modelMatrix[1].xyz), length(modelMatrix[2].xyz)); vTp = position * eK; vTn = normal / eK;\n#endif');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vTp; varying vec3 vTn; uniform sampler2D uTx; uniform float uTk;')
        .replace('#include <map_fragment>', 'vec3 tW = pow(abs(normalize(vTn)), vec3(8.0)); tW /= tW.x + tW.y + tW.z; vec3 tQ = vTp * uTk;\ndiffuseColor.rgb *= texture2D(uTx, tQ.zy).rgb * tW.x + texture2D(uTx, tQ.xz).rgb * tW.y + texture2D(uTx, tQ.xy).rgb * tW.z;');
    };
    const de = m.clone; m.clone = function () { const q = de.call(this); q.onBeforeCompile = this.onBeforeCompile; return q; };   // para cuando la cámara la vuelve transparente
  },
  // Suelta los materiales que ya nadie usa (probar 200 colores no debe llenar la memoria)
  limpiar(usados) { if (this.cache.size < 80) return; this.cache.forEach((m, k) => { if (!usados.has(m)) { m.dispose(); this.cache.delete(k); } }); }
};

/* ------------------------------------------------------------ CATÁLOGO */
const CasaCat = {
  CATS: [['sala', '🛋️', 'Sala'], ['cocina', '🍳', 'Cocina'], ['dormitorio', '🛏️', 'Dormitorio'], ['comedor', '🍽️', 'Comedor'], ['bano', '🛁', 'Baño'], ['jardin', '🌷', 'Jardín'], ['electro', '📺', 'Electrodomésticos'],
  ['deco', '🖼️', 'Decoraciones'], ['luz', '💡', 'Iluminación'], ['plantas', '🪴', 'Plantas'], ['mini', '🐜', 'Objetos en miniatura'], ['figuras', '🔷', 'Figuras geométricas'], ['basica', '🧱', 'Construcción básica'], ['fav', '⭐', 'Favoritos'], ['mias', '🧰', 'Objetos personalizados']],
  T: {}, orden: [],
  // op: { donde: 'pared'|'techo', col: 0 (se atraviesa), huecos: 1 (choca pieza por pieza), luz: {...}, hoja: {...}, extra(g), oculto, tam }
  // hojas: partes que se abren. Una pieza pertenece a la hoja n si su parte se escribe «puertas@n»; cada hoja trae su bisagra (eje) y su giro (r), deslizamiento (d) o estirón (s).
  FUNCIONES: { asiento: { n: 'Asiento', i: '🪑' }, cama: { n: 'Cama', i: '🛏️' }, superficie: { n: 'Superficie para platos', i: '🍽️' }, guardar: { n: 'Guardar cosas', i: '🧺' } },
  pon(id, n, cat, sl, p, op) { const T = this.T[id] = Object.assign({ id, n, cat: cat.split(' '), sl, p }, op || {}); if (T.hoja) { const h = T.hoja; T.hojas = [{ eje: h.eje, r: [0, -1.75, 0] }]; T.p = p.map(q => h.sl.includes(q[1]) ? [q[0], q[1] + '@0'].concat(q.slice(2)) : q); } if (!(op && op.oculto)) this.orden.push({ id, t: id, s: op && op.sIni }); },
  // Cambia un mueble que ya existe (mismas partes pintables, para que lo ya guardado se siga viendo con sus colores)
  mejorar(id, p, sl, op) { const T = this.T[id]; if (p) T.p = typeof p === 'function' ? p(T.p) : p; Object.assign(T.sl, sl || {}); Object.assign(T, op || {}); },
  // Versión miniatura de un mueble que ya existe
  mini(t, e) { this.orden.push({ id: t + '~mini', t, s: e, n: this.T[t].n + ' mini', cat: ['mini'] }); },
  // Geometría de un tipo, unida por parte pintable. Se arma una sola vez y la comparten todas las copias.
  armar(id) {
    const T = this.T[id]; if (T._g) return T;
    if (T.objeto) this.deObjeto(T);
    else {
      const por = {}; T._partes = [];
      T.p.forEach(q => {
        const [k, sl, m, pos, rot, o] = q, g = CasaGeo.hacer(k, m[0], m[1], m[2], o), M = new THREE.Matrix4(), e = rot || [0, 0, 0];
        M.makeRotationFromEuler(new THREE.Euler(e[0] * Math.PI / 180, e[1] * Math.PI / 180, e[2] * Math.PI / 180)); M.setPosition(pos[0], pos[1], pos[2]); g.applyMatrix4(M); g.computeBoundingBox();
        T._partes.push({ b: g.boundingBox.clone(), hoja: sl.includes('@') }); (por[sl] || (por[sl] = [])).push(g);
      });
      T._g = {}; Object.keys(por).forEach(s => { T._g[s] = CasaGeo.unir(por[s]); });
    }
    T._sl = Array.from(new Set(Object.keys(T._g).map(s => s.split("@")[0]))); T._bb = new THREE.Box3(); Object.keys(T._g).forEach(s => { const g = T._g[s]; g.computeBoundingBox(); g.computeBoundingSphere(); T._bb.union(g.boundingBox); });
    if (T.caja) T._bb.union(new THREE.Box3(new THREE.Vector3(...T.caja[0]), new THREE.Vector3(...T.caja[1])));
    if (!T._partes || !T._partes.length) T._partes = [{ b: T._bb.clone() }];
    return T;
  },
  // Convierte un objeto del juego (p. ej. el peluche) en piezas pintables
  deObjeto(T) {
    const o = T.objeto(), por = {}, sl = {}; o.updateMatrixWorld(true);
    o.traverse(m => { if (!m.isMesh) return; const h = m.material.color.getHex(), basico = m.material.isMeshBasicMaterial, s = h === 0x123456 ? 'pelaje' : 'c' + h.toString(16) + (basico ? 'n' : ''); let g = m.geometry.clone(); if (g.index) g = g.toNonIndexed(); if (!g.attributes.normal) g.computeVertexNormals(); Object.keys(g.attributes).forEach(a => { if (a !== 'position' && a !== 'normal') g.deleteAttribute(a); }); g.applyMatrix4(m.matrixWorld); (por[s] || (por[s] = [])).push(g); sl[s] = s === 'pelaje' ? T.sl.pelaje : ['#' + ('00000' + h.toString(16)).slice(-6), basico ? 'neon' : 'liso']; });
    T.sl = sl; T._g = {}; Object.keys(por).forEach(s => { T._g[s] = CasaGeo.unir(por[s]); });
  },
  // Los peluches se vuelven a armar al entrar por si su modelo terminó de cargar después
  refrescar() { Object.values(this.T).forEach(T => { if (T.objeto) { const p = T.sl.pelaje; T._g = T._partes = null; T.sl = { pelaje: p }; } }); },
  // Normales suavizadas para el contorno de selección (se calculan solo si se ocupa)
  contorno(g) {
    if (g.attributes.sn) return g; const p = g.attributes.position, n = g.attributes.normal, H = new Map(), K = []; g.computeBoundingSphere(); const e = 3000 / Math.max(1e-6, g.boundingSphere.radius);
    for (let i = 0; i < p.count; i++) { const k = Math.round(p.getX(i) * e) + ',' + Math.round(p.getY(i) * e) + ',' + Math.round(p.getZ(i) * e); K.push(k); let v = H.get(k); if (!v) H.set(k, v = { s: new THREE.Vector3(), l: [] }); const q = new THREE.Vector3(n.getX(i), n.getY(i), n.getZ(i)); if (!v.l.some(z => z.dot(q) > 0.98)) { v.l.push(q); v.s.add(q); } }
    const a = new Float32Array(p.count * 3); K.forEach((k, i) => { const v = H.get(k).s; const l = v.length() || 1; a[i * 3] = v.x / l; a[i * 3 + 1] = v.y / l; a[i * 3 + 2] = v.z / l; });
    g.setAttribute('sn', new THREE.BufferAttribute(a, 3)); return g;
  }
};

(() => {
  const C = CasaCat, pon = (...a) => C.pon(...a);
  // Cuatro patas: hueco w×d, altura h, grosor g
  const patas = (sl, w, h, d, g, k) => [[-1, -1], [1, -1], [-1, 1], [1, 1]].map(q => [k || 'caja', sl, [g, h, g], [q[0] * (w - g) / 2, h / 2, q[1] * (d - g) / 2]]);
  const rep = (n, f) => Array.from({ length: n }, (_, i) => f(i));
  const ROSA = '#ff9ad5', LILA = '#cbb2ff', CREMA = '#fff6ea', MAD = '#c98f5a', BL = '#ffffff', GRIS = '#c9ccd6';

  /* ---------- la casita original (así como estaba) ---------- */
  pon('o-cama', 'Camita original', 'dormitorio', { base: ['#ffffff', 'liso'], cobija: ['#b98cff', 'liso'], almohada: ['#ffe3f4', 'liso'], cabecera: ['#ff9ad5', 'liso'] }, [['caja', 'base', [3.4, 0.9, 3.6], [0, 0.45, 0]], ['caja', 'cobija', [3.5, 0.3, 2.4], [0, 1, 0.6]], ['caja', 'almohada', [2.2, 0.35, 0.9], [0, 1.05, -1.2]], ['caja', 'cabecera', [3.6, 1.8, 0.25], [0, 1.2, -1.8]]]);
  pon('o-alfombra', 'Alfombra redonda', 'sala deco', { orilla: ['#ffffff', 'liso'], centro: ['#ffc6e2', 'liso'] }, [['cil', 'orilla', [4.8, 0.05, 4.8], [0, 0.03, 0]], ['cil', 'centro', [3.6, 0.06, 3.6], [0, 0.04, 0]]], { col: 0 });
  pon('o-mesita', 'Mesita del té', 'sala comedor', { mesa: ['#ffffff', 'liso'] }, [['caja', 'mesa', [1.6, 0.8, 1.6], [0, 0.4, 0]]], { extra: g => { const s = G.emojiSprite('☕', 0.7); s.position.set(0, 1.3, 0); g.add(s); } });
  pon('o-ventana', 'Ventana con luna', 'deco basica', { cielo: ['#3a2a6a', 'neon'], marco: ['#ffffff', 'liso'] }, [['caja', 'cielo', [2.6, 2.2, 0.1], [0, 1.15, 0.05]], ['caja', 'marco', [2.9, 0.16, 0.2], [0, 0, 0.1]], ['caja', 'marco', [0.12, 2.2, 0.16], [0, 1.15, 0.1]]], { donde: 'pared', col: 0, extra: g => { const s = G.emojiSprite('🌙', 0.9); s.position.set(0.6, 1.55, 0.2); g.add(s); } });
  pon('o-cuadro', 'Su dibujo enmarcado', 'deco', { marco: ['#ffd54a', 'liso'] }, [['caja', 'marco', [2.3, 2.3, 0.14], [0, 1.15, 0.07]]], { donde: 'pared', col: 0, extra: (g, it) => CasaCat.dibujo(g, it.dib || 0, 2, 1.15, 0.155) });
  pon('o-guirnalda', 'Guirnalda de luces', 'luz deco', { cable: ['#ffffff', 'liso'] }, [], {
    donde: 'pared', col: 0, caja: [[-6.55, 0, 0], [6.55, 0.86, 0.26]], objeto2: 1,
    extra: g => { g.userData.guir = rep(13, i => { const m = new THREE.Mesh(CasaCat._bolita || (CasaCat._bolita = new THREE.SphereGeometry(0.13, 8, 6)), glow([0xff7fbf, 0xffe08a, 0xb98cff, 0x8fe9ff][i % 4])); m.position.set(-6.4 + i * 1.07, 0.73 - Math.sin(i / 12 * Math.PI) * 0.6, 0.13); g.add(m); return m; }); },
    anima: (g, t) => g.userData.guir && g.userData.guir.forEach((b, i) => b.scale.setScalar(1 + Math.sin(t * 3 + i * 1.7) * 0.25))
  });
  ['oso', 'conejo'].forEach((n, i) => pon('peluche-' + n, i ? 'Peluche conejito' : 'Peluche osito', 'dormitorio deco mini', { pelaje: [i ? '#ffd1ec' : '#cbb2ff', 'liso'] }, null, { col: 0, objeto: () => Lugares.peluche(i, 0x123456) }));

  /* ---------- sala ---------- */
  const sofa = (w, n) => [['suave', 'tela', [w, 0.34, 0.95], [0, 0.32, 0]], ['suave', 'tela', [w, 0.7, 0.24], [0, 0.72, -0.36]], ['suave', 'tela', [0.22, 0.52, 0.95], [-w / 2 + 0.05, 0.5, 0]], ['suave', 'tela', [0.22, 0.52, 0.95], [w / 2 - 0.05, 0.5, 0]]].concat(rep(n, i => ['cojin', 'cojines', [(w - 0.36) / n - 0.02, 0.22, 0.7], [-(w - 0.36) / 2 + (w - 0.36) / n * (i + 0.5), 0.56, 0.1], null, 0.09]), rep(n, i => ['cojin', 'cojines', [(w - 0.36) / n - 0.06, 0.44, 0.2], [-(w - 0.36) / 2 + (w - 0.36) / n * (i + 0.5), 0.84, -0.2], [-10, 0, 0], 0.09]), patas('patas', w - 0.1, 0.16, 0.85, 0.08, 'palo'));
  const SOFA = c => ({ tela: [c, 'tela'], cojines: [c, 'tela'], patas: [MAD, 'madera'] });
  pon('sofa', 'Sofá de tres', 'sala', SOFA('#ffb6dd'), sofa(2.3, 3)); pon('sofa2', 'Sofá de dos', 'sala', SOFA('#cbb2ff'), sofa(1.65, 2)); pon('sillon', 'Sillón', 'sala', SOFA('#a8d8ff'), sofa(1.05, 1));
  pon('puf', 'Puf', 'sala dormitorio', { tela: ['#ffe08a', 'peluche'] }, [['cojin', 'tela', [0.7, 0.42, 0.7], [0, 0.21, 0]]]);
  pon('mesa-centro', 'Mesa de centro', 'sala', { tabla: [MAD, 'madera'], patas: ['#8a5a3c', 'madera'] }, [['suave', 'tabla', [1.2, 0.07, 0.65], [0, 0.42, 0]], ['caja', 'tabla', [1, 0.04, 0.5], [0, 0.16, 0]]].concat(patas('patas', 1.12, 0.39, 0.57, 0.06)));
  pon('mesa-lado', 'Mesita redonda', 'sala dormitorio', { tabla: [BL, 'marmol'], pie: ['#e8c26a', 'metal'] }, [['cil', 'tabla', [0.55, 0.04, 0.55], [0, 0.56, 0]], ['palo', 'pie', [0.05, 0.54, 0.05], [0, 0.27, 0]], ['cil', 'pie', [0.34, 0.03, 0.34], [0, 0.015, 0]]]);
  pon('estante', 'Librero', 'sala dormitorio', { madera: [CREMA, 'madera'], fondo: ['#ead9c6', 'madera'] }, [['caja', 'madera', [0.05, 2, 0.34], [-0.475, 1, 0]], ['caja', 'madera', [0.05, 2, 0.34], [0.475, 1, 0]], ['caja', 'fondo', [0.9, 1.96, 0.02], [0, 1, -0.16]]].concat(rep(6, i => ['caja', 'madera', [0.9, 0.04, 0.33], [0, 0.04 + i * 0.384, 0]])));
  pon('repisa', 'Repisa', 'sala cocina deco', { tabla: [MAD, 'madera'], soporte: ['#4a4456', 'metal'] }, [['caja', 'tabla', [1, 0.04, 0.24], [0, 0.18, 0.12]], ['cuna', 'soporte', [0.16, 0.16, 0.02], [-0.35, 0.08, 0.08], [0, -90, 180]], ['cuna', 'soporte', [0.16, 0.16, 0.02], [0.35, 0.08, 0.08], [0, -90, 180]]], { donde: 'pared', col: 0 });
  pon('mueble-tv', 'Mueble para tele', 'sala', { madera: [CREMA, 'madera'], puertas: [ROSA, 'liso'], jaladeras: ['#e8c26a', 'metal'] }, [['suave', 'madera', [1.7, 0.42, 0.42], [0, 0.31, 0], null, 0.03]].concat(rep(3, i => ['caja', 'puertas', [0.52, 0.34, 0.02], [-0.55 + i * 0.55, 0.31, 0.215]]), rep(3, i => ['bola', 'jaladeras', [0.03, 0.03, 0.03], [-0.55 + i * 0.55, 0.42, 0.235]]), patas('jaladeras', 1.6, 0.1, 0.36, 0.05, 'palo')));
  pon('chimenea', 'Chimenea', 'sala', { piedra: ['#e6dccf', 'ladrillo'], repisa: [MAD, 'madera'], hueco: ['#2a2024', 'liso'], fuego: ['#ff9a3d', 'neon'], llama: ['#ffe08a', 'neon'] }, [['caja', 'piedra', [0.3, 1.1, 0.5], [-0.55, 0.55, 0]], ['caja', 'piedra', [0.3, 1.1, 0.5], [0.55, 0.55, 0]], ['caja', 'piedra', [1.4, 0.35, 0.5], [0, 1.1, 0]], ['caja', 'hueco', [0.8, 0.93, 0.06], [0, 0.46, -0.21]], ['caja', 'piedra', [1.5, 0.06, 0.6], [0, 0.03, 0.03]], ['suave', 'repisa', [1.6, 0.1, 0.62], [0, 1.32, 0.02]], ['palo', 'repisa', [0.1, 0.5, 0.1], [0, 0.14, 0.02], [0, 20, 90]], ['cono', 'fuego', [0.26, 0.42, 0.16], [0, 0.36, 0]], ['cono', 'fuego', [0.18, 0.28, 0.14], [-0.14, 0.28, 0]], ['cono', 'fuego', [0.18, 0.3, 0.14], [0.15, 0.28, 0]], ['cono', 'llama', [0.13, 0.24, 0.12], [0, 0.28, 0.05]]], { luz: { p: [0, 0.5, 0.5], c: '#ff9a4d', i: 0.9, d: 6 } });
  pon('alfombra-rect', 'Alfombra', 'sala dormitorio deco', { orilla: [BL, 'peluche'], centro: [LILA, 'peluche'] }, [['caja', 'orilla', [2.4, 0.03, 1.6], [0, 0.015, 0]], ['caja', 'centro', [2.1, 0.034, 1.3], [0, 0.019, 0]]], { col: 0 });
  pon('alfombra-corazon', 'Alfombra de corazón', 'dormitorio deco', { tela: ['#ff8fc8', 'peluche'] }, [['corazon', 'tela', [1.5, 1.4, 0.035], [0, 0.0175, 0], [-90, 0, 0]]], { col: 0 });
  pon('cojin', 'Cojín', 'sala dormitorio', { tela: ['#ff8fc8', 'tela'] }, [['cojin', 'tela', [0.42, 0.16, 0.42], [0, 0.08, 0]]], { col: 0 });
  pon('cojin-corazon', 'Cojín de corazón', 'sala dormitorio', { tela: ['#ff5f9e', 'peluche'] }, [['corazon', 'tela', [0.44, 0.42, 0.12], [0, 0.21, 0]]], { col: 0 });
  pon('perchero', 'Perchero', 'sala dormitorio', { madera: ['#8a5a3c', 'madera'] }, [['palo', 'madera', [0.05, 1.7, 0.05], [0, 0.87, 0]], ['cil', 'madera', [0.42, 0.04, 0.42], [0, 0.02, 0]]].concat(rep(5, i => ['palo', 'madera', [0.03, 0.24, 0.03], [Math.sin(i * 1.257) * 0.09, 1.6, Math.cos(i * 1.257) * 0.09], [Math.cos(i * 1.257) * 50, 0, -Math.sin(i * 1.257) * 50]])));
  pon('piano', 'Piano', 'sala', { madera: ['#3b2a4a', 'plastico'], teclas: [BL, 'plastico'], negras: ['#1c1622', 'plastico'] }, [['suave', 'madera', [1.5, 0.9, 0.35], [0, 0.65, -0.12], null, 0.03], ['caja', 'madera', [1.5, 0.12, 0.34], [0, 0.66, 0.2]], ['caja', 'teclas', [1.36, 0.03, 0.2], [0, 0.73, 0.24]], ['caja', 'madera', [0.08, 0.6, 0.08], [-0.68, 0.3, 0.3]], ['caja', 'madera', [0.08, 0.6, 0.08], [0.68, 0.3, 0.3]], ['caja', 'madera', [1.5, 0.2, 0.33], [0, 0.1, -0.12]]].concat(rep(20, i => ['caja', 'negras', [0.03, 0.025, 0.12], [-0.63 + i * 0.066, 0.755, 0.2]]).filter((_, i) => ![2, 6, 9, 13, 16].includes(i))));

  /* ---------- cocina ---------- */
  const gab = (n, extra) => [['caja', 'cuerpo', [0.6 * n, 0.76, 0.56], [0, 0.46, 0]], ['caja', 'zocalo', [0.6 * n - 0.04, 0.08, 0.5], [0, 0.04, -0.02]], ['caja', 'cubierta', [0.6 * n + 0.04, 0.05, 0.62], [0, 0.865, 0.01]]].concat(rep(n, i => ['suave', 'puertas', [0.55, 0.7, 0.03], [-0.3 * n + 0.3 + i * 0.6, 0.46, 0.29], null, 0.012]), rep(n, i => ['caja', 'jaladeras', [0.14, 0.018, 0.02], [-0.3 * n + 0.3 + i * 0.6, 0.72, 0.315]]), extra || []);
  const GAB = { cuerpo: [BL, 'liso'], zocalo: ['#6b6478', 'liso'], cubierta: ['#f4eef8', 'marmol'], puertas: ['#ffc6e2', 'liso'], jaladeras: ['#e8c26a', 'metal'] };
  pon('gabinete', 'Gabinete', 'cocina', Object.assign({}, GAB), gab(1)); pon('gabinete2', 'Gabinete doble', 'cocina', Object.assign({}, GAB), gab(2));
  pon('fregadero', 'Fregadero', 'cocina', Object.assign({ metal: ['#dfe3ea', 'metal'] }, GAB), gab(2, [['caja', 'metal', [0.6, 0.012, 0.4], [0, 0.894, 0.03]], ['caja', 'zocalo', [0.52, 0.006, 0.32], [0, 0.903, 0.03]], ['palo', 'metal', [0.03, 0.24, 0.03], [0, 1.01, -0.22]], ['toro', 'metal', [0.18, 0.18, 0.03], [0, 1.12, -0.13], [0, 90, 0], 180]]));
  pon('estufa', 'Estufa', 'cocina electro', { cuerpo: [BL, 'ceramica'], horno: ['#3a3444', 'vidrio', 0.9], metal: ['#4b4658', 'metal'], perillas: ['#ff7fbf', 'plastico'] }, [['suave', 'cuerpo', [0.7, 0.88, 0.62], [0, 0.44, 0], null, 0.02], ['caja', 'horno', [0.54, 0.38, 0.02], [0, 0.36, 0.312]], ['caja', 'metal', [0.5, 0.02, 0.03], [0, 0.6, 0.33]], ['caja', 'cuerpo', [0.7, 0.16, 0.05], [0, 0.95, -0.28]]].concat(rep(4, i => ['toro', 'metal', [0.22, 0.22, 0.022], [i % 2 ? 0.17 : -0.17, 0.89, i < 2 ? -0.13 : 0.15], [90, 0, 0]]), rep(4, i => ['cil', 'perillas', [0.05, 0.03, 0.05], [-0.21 + i * 0.14, 0.75, 0.325], [90, 0, 0]])));
  pon('refri', 'Refrigerador', 'cocina electro', { cuerpo: ['#ffd1ec', 'ceramica'], metal: ['#dfe3ea', 'metal'] }, [['suave', 'cuerpo', [0.75, 1.2, 0.66], [0, 0.62, 0], null, 0.05], ['suave', 'cuerpo', [0.75, 0.5, 0.66], [0, 1.48, 0], null, 0.05], ['caja', 'metal', [0.03, 0.4, 0.04], [-0.28, 0.95, 0.35]], ['caja', 'metal', [0.03, 0.24, 0.04], [-0.28, 1.46, 0.35]]]);
  pon('microondas', 'Microondas', 'cocina electro', { cuerpo: ['#f4eef8', 'plastico'], vidrio: ['#2f2a3c', 'plastico'], boton: ['#8fe9ff', 'neon'] }, [['suave', 'cuerpo', [0.5, 0.3, 0.34], [0, 0.15, 0], null, 0.02], ['caja', 'vidrio', [0.32, 0.2, 0.01], [-0.06, 0.15, 0.172]], ['caja', 'boton', [0.07, 0.035, 0.01], [0.17, 0.22, 0.172]], ['caja', 'vidrio', [0.07, 0.1, 0.01], [0.17, 0.12, 0.172]]], { col: 0 });
  pon('licuadora', 'Licuadora', 'cocina electro mini', { base: ['#ff7fbf', 'plastico'], vaso: ['#dff4ff', 'vidrio'], batido: ['#ffb6dd', 'liso'] }, [['cil', 'base', [0.16, 0.12, 0.16], [0, 0.06, 0], null, 0.75], ['cil', 'batido', [0.11, 0.12, 0.11], [0, 0.185, 0], null, 1.15], ['cil', 'vaso', [0.13, 0.22, 0.13], [0, 0.235, 0], null, 1.2], ['cil', 'base', [0.15, 0.03, 0.15], [0, 0.36, 0]]], { col: 0 });
  pon('cafetera', 'Cafetera', 'cocina electro mini', { cuerpo: ['#4b4658', 'plastico'], jarra: ['#dff4ff', 'vidrio'], cafe: ['#5a3420', 'liso'] }, [['suave', 'cuerpo', [0.2, 0.04, 0.24], [0, 0.02, 0]], ['suave', 'cuerpo', [0.2, 0.34, 0.09], [0, 0.17, -0.075]], ['suave', 'cuerpo', [0.2, 0.08, 0.24], [0, 0.32, 0]], ['cil', 'cafe', [0.11, 0.08, 0.11], [0, 0.085, 0.035]], ['cil', 'jarra', [0.13, 0.15, 0.13], [0, 0.12, 0.035], null, 0.8]], { col: 0 });
  pon('olla', 'Olla', 'cocina mini', { olla: ['#ff6f9f', 'ceramica'], asas: ['#4a4456', 'plastico'] }, [['torno', 'olla', [0.28, 0.16, 0.28], [0, 0.08, 0], null, [[0, 0], [0.9, 0], [1, 0.1], [1, 1], [0.92, 1], [0.92, 0.12], [0, 0.1]]], ['caja', 'asas', [0.05, 0.02, 0.08], [-0.16, 0.12, 0]], ['caja', 'asas', [0.05, 0.02, 0.08], [0.16, 0.12, 0]]], { col: 0 });
  pon('sarten', 'Sartén', 'cocina mini', { metal: ['#4b4658', 'metal'], mango: [MAD, 'madera'] }, [['torno', 'metal', [0.26, 0.05, 0.26], [0, 0.025, 0], null, [[0, 0], [0.85, 0], [1, 1], [0.94, 1], [0.8, 0.2], [0, 0.2]]], ['palo', 'mango', [0.028, 0.2, 0.02], [0, 0.04, 0.22], [82, 0, 0]]], { col: 0 });
  pon('alacena', 'Alacena de pared', 'cocina', { cuerpo: [BL, 'liso'], puertas: ['#ffc6e2', 'liso'], jaladeras: ['#e8c26a', 'metal'] }, [['caja', 'cuerpo', [1.2, 0.65, 0.32], [0, 0.325, 0.16]], ['suave', 'puertas', [0.57, 0.6, 0.03], [-0.295, 0.325, 0.33], null, 0.012], ['suave', 'puertas', [0.57, 0.6, 0.03], [0.295, 0.325, 0.33], null, 0.012], ['bola', 'jaladeras', [0.03, 0.03, 0.03], [-0.05, 0.12, 0.355]], ['bola', 'jaladeras', [0.03, 0.03, 0.03], [0.05, 0.12, 0.355]]], { donde: 'pared' });

  /* ---------- comedor ---------- */
  pon('mesa', 'Mesa', 'comedor cocina', { tabla: [MAD, 'madera'], patas: ['#a8714a', 'madera'] }, [['suave', 'tabla', [1.6, 0.07, 0.9], [0, 0.735, 0]]].concat(patas('patas', 1.5, 0.7, 0.8, 0.08)));
  pon('mesa-redonda', 'Mesa redonda', 'comedor', { tabla: [BL, 'madera'], pie: [BL, 'madera'] }, [['cil', 'tabla', [1.2, 0.06, 1.2], [0, 0.74, 0]], ['torno', 'pie', [0.5, 0.71, 0.5], [0, 0.355, 0], null, [[0, 0], [1, 0], [0.9, 0.06], [0.3, 0.16], [0.2, 0.5], [0.3, 0.9], [0.5, 1], [0, 1]]]]);
  pon('silla', 'Silla', 'comedor cocina dormitorio', { madera: [MAD, 'madera'], asiento: [ROSA, 'tela'] }, [['caja', 'madera', [0.44, 0.04, 0.42], [0, 0.44, 0]], ['cojin', 'asiento', [0.42, 0.07, 0.4], [0, 0.49, 0], null, 0.03], ['caja', 'madera', [0.045, 0.5, 0.045], [-0.2, 0.69, -0.19]], ['caja', 'madera', [0.045, 0.5, 0.045], [0.2, 0.69, -0.19]], ['caja', 'madera', [0.42, 0.12, 0.03], [0, 0.87, -0.19]], ['caja', 'madera', [0.42, 0.05, 0.03], [0, 0.68, -0.19]]].concat(patas('madera', 0.44, 0.42, 0.42, 0.045)));
  pon('banco', 'Banquito', 'comedor cocina', { asiento: [LILA, 'liso'], patas: [MAD, 'madera'] }, [['suave', 'asiento', [0.38, 0.06, 0.38], [0, 0.5, 0]]].concat(patas('patas', 0.34, 0.47, 0.34, 0.045, 'palo')));
  pon('banco-alto', 'Banco de barra', 'comedor cocina', { asiento: ['#ff8fc8', 'tela'], metal: ['#e8c26a', 'metal'] }, [['cojin', 'asiento', [0.38, 0.1, 0.38], [0, 0.78, 0]], ['palo', 'metal', [0.05, 0.72, 0.05], [0, 0.37, 0]], ['cil', 'metal', [0.38, 0.03, 0.38], [0, 0.015, 0]], ['toro', 'metal', [0.3, 0.3, 0.025], [0, 0.26, 0], [90, 0, 0]]]);
  pon('taza', 'Taza', 'comedor cocina mini', { taza: ['#ffb6dd', 'ceramica'], cafe: ['#6b3f26', 'liso'] }, [['torno', 'taza', [0.09, 0.09, 0.09], [0, 0.045, 0], null, [[0, 0], [0.74, 0], [0.86, 0.08], [1, 0.4], [1, 1], [0.9, 1], [0.88, 0.4], [0.7, 0.12], [0, 0.1]]], ['toro', 'taza', [0.05, 0.055, 0.011], [0.056, 0.048, 0]], ['cil', 'cafe', [0.078, 0.004, 0.078], [0, 0.074, 0]]], { col: 0 });
  pon('plato', 'Plato', 'comedor cocina mini', { plato: [BL, 'ceramica'], orilla: ['#ffc6e2', 'ceramica'] }, [['torno', 'plato', [0.24, 0.02, 0.24], [0, 0.01, 0], null, [[0, 0], [0.6, 0], [0.96, 0.8], [0.94, 1], [0.58, 0.3], [0, 0.3]]], ['toro', 'orilla', [0.24, 0.24, 0.008], [0, 0.018, 0], [90, 0, 0]]], { col: 0 });
  pon('tetera', 'Tetera', 'comedor cocina mini', { tetera: ['#cbb2ff', 'ceramica'], tapa: ['#ffe08a', 'ceramica'] }, [['esf', 'tetera', [0.17, 0.13, 0.17], [0, 0.068, 0]], ['palo', 'tetera', [0.035, 0.1, 0.035], [-0.1, 0.09, 0], [0, 0, 50], 0.6], ['toro', 'tetera', [0.09, 0.09, 0.013], [0.095, 0.075, 0]], ['semi', 'tapa', [0.09, 0.03, 0.09], [0, 0.138, 0]], ['bola', 'tapa', [0.022, 0.022, 0.022], [0, 0.162, 0]]], { col: 0 });
  pon('pastel', 'Pastel', 'comedor deco mini', { crema: ['#fff0f8', 'liso'], rosa: ['#ff8fc8', 'liso'], cereza: ['#ff2f5e', 'plastico'] }, [['cil', 'crema', [0.3, 0.1, 0.3], [0, 0.05, 0]], ['cil', 'rosa', [0.305, 0.03, 0.305], [0, 0.1, 0]], ['cil', 'crema', [0.2, 0.08, 0.2], [0, 0.155, 0]], ['cil', 'rosa', [0.205, 0.025, 0.205], [0, 0.198, 0]]].concat(rep(8, i => ['bola', 'cereza', [0.026, 0.026, 0.026], [Math.cos(i * 0.785) * 0.123, 0.127, Math.sin(i * 0.785) * 0.123]]), [['bola', 'cereza', [0.035, 0.035, 0.035], [0, 0.224, 0]]]), { col: 0 });
  pon('frutero', 'Frutero', 'comedor cocina mini', { plato: [MAD, 'madera'], manzana: ['#ff4b5c', 'plastico'], naranja: ['#ff9a3d', 'liso'], uva: ['#9a6cff', 'plastico'] }, [['torno', 'plato', [0.3, 0.08, 0.3], [0, 0.04, 0], null, [[0, 0], [0.5, 0], [1, 1], [0.92, 1], [0.45, 0.2], [0, 0.2]]], ['esf', 'manzana', [0.09, 0.085, 0.09], [-0.05, 0.085, 0.03]], ['esf', 'naranja', [0.09, 0.09, 0.09], [0.05, 0.085, 0.03]], ['esf', 'manzana', [0.085, 0.08, 0.085], [0, 0.09, -0.06]]].concat(rep(6, i => ['bola', 'uva', [0.035, 0.035, 0.035], [Math.cos(i * 2.4) * 0.03, 0.135 + (i % 3) * 0.02, Math.sin(i * 2.4) * 0.03]])), { col: 0 });

  /* ---------- dormitorio ---------- */
  const cama = w => [['caja', 'madera', [w + 0.1, 0.22, 2], [0, 0.2, 0]], ['suave', 'madera', [w + 0.14, 0.95, 0.09], [0, 0.55, -1], null, 0.04], ['suave', 'madera', [w + 0.14, 0.42, 0.07], [0, 0.29, 1], null, 0.03], ['suave', 'colchon', [w, 0.2, 1.9], [0, 0.4, 0], null, 0.06], ['suave', 'cobija', [w + 0.06, 0.2, 1.25], [0, 0.44, 0.33], null, 0.07]].concat(rep(w > 1.2 ? 2 : 1, i => ['cojin', 'almohadas', [0.56, 0.15, 0.36], [w > 1.2 ? (i ? 0.36 : -0.36) : 0, 0.55, -0.68]]), patas('madera', w + 0.1, 0.12, 1.96, 0.08));
  const CAMA = c => ({ madera: [CREMA, 'madera'], colchon: [BL, 'tela'], cobija: [c, 'tela'], almohadas: ['#ffe3f4', 'tela'] });
  pon('cama', 'Cama individual', 'dormitorio', CAMA('#ff9ad5'), cama(1)); pon('cama2', 'Cama matrimonial', 'dormitorio', CAMA('#b98cff'), cama(1.6));
  pon('buro', 'Buró', 'dormitorio', { madera: [CREMA, 'madera'], cajones: [ROSA, 'liso'], jaladeras: ['#e8c26a', 'metal'] }, [['suave', 'madera', [0.46, 0.44, 0.4], [0, 0.32, 0], null, 0.02], ['caja', 'cajones', [0.38, 0.17, 0.02], [0, 0.42, 0.2]], ['caja', 'cajones', [0.38, 0.17, 0.02], [0, 0.22, 0.2]], ['bola', 'jaladeras', [0.03, 0.03, 0.03], [0, 0.42, 0.22]], ['bola', 'jaladeras', [0.03, 0.03, 0.03], [0, 0.22, 0.22]]].concat(patas('madera', 0.42, 0.11, 0.36, 0.05)));
  pon('comoda', 'Cómoda', 'dormitorio', { madera: [CREMA, 'madera'], cajones: [LILA, 'liso'], jaladeras: ['#e8c26a', 'metal'] }, [['suave', 'madera', [1.1, 0.86, 0.46], [0, 0.51, 0], null, 0.02]].concat(rep(6, i => ['caja', 'cajones', [0.49, 0.24, 0.02], [i % 2 ? 0.26 : -0.26, 0.24 + Math.floor(i / 2) * 0.27, 0.23]]), rep(6, i => ['bola', 'jaladeras', [0.035, 0.035, 0.035], [i % 2 ? 0.26 : -0.26, 0.24 + Math.floor(i / 2) * 0.27, 0.255]]), patas('madera', 1.04, 0.1, 0.42, 0.06)));
  pon('ropero', 'Ropero', 'dormitorio', { madera: [CREMA, 'madera'], puertas: ['#ffd1ec', 'madera'], jaladeras: ['#e8c26a', 'metal'] }, [['suave', 'madera', [1.2, 2, 0.58], [0, 1.05, 0], null, 0.03], ['suave', 'puertas', [0.56, 1.84, 0.03], [-0.29, 1.05, 0.29], null, 0.012], ['suave', 'puertas', [0.56, 1.84, 0.03], [0.29, 1.05, 0.29], null, 0.012], ['caja', 'jaladeras', [0.02, 0.24, 0.03], [-0.05, 1.05, 0.32]], ['caja', 'jaladeras', [0.02, 0.24, 0.03], [0.05, 1.05, 0.32]], ['caja', 'madera', [1.28, 0.07, 0.64], [0, 2.08, 0]]].concat(patas('madera', 1.16, 0.08, 0.54, 0.07)));
  pon('tocador', 'Tocador', 'dormitorio', { madera: [BL, 'madera'], cajon: [ROSA, 'liso'], espejo: ['#dff0ff', 'metal'], marco: ['#e8c26a', 'metal'] }, [['suave', 'madera', [1, 0.05, 0.44], [0, 0.72, 0], null, 0.015], ['caja', 'madera', [0.96, 0.14, 0.4], [0, 0.63, 0]], ['caja', 'cajon', [0.8, 0.1, 0.02], [0, 0.63, 0.205]], ['cil', 'espejo', [0.62, 0.02, 0.72], [0, 1.16, -0.18], [90, 0, 0]], ['toro', 'marco', [0.68, 0.78, 0.04], [0, 1.16, -0.18]]].concat(patas('madera', 0.96, 0.57, 0.4, 0.05)));
  pon('escritorio', 'Escritorio', 'dormitorio sala', { tabla: [BL, 'madera'], cajones: [LILA, 'liso'], patas: [MAD, 'madera'] }, [['suave', 'tabla', [1.3, 0.05, 0.6], [0, 0.74, 0], null, 0.015], ['caja', 'cajones', [0.36, 0.42, 0.52], [0.42, 0.5, 0]], ['caja', 'patas', [0.06, 0.72, 0.06], [-0.58, 0.36, -0.23]], ['caja', 'patas', [0.06, 0.72, 0.06], [-0.58, 0.36, 0.23]], ['caja', 'patas', [0.06, 0.72, 0.06], [0.58, 0.36, -0.23]], ['caja', 'patas', [0.06, 0.72, 0.06], [0.58, 0.36, 0.23]]]);
  pon('almohada', 'Almohada', 'dormitorio', { tela: [BL, 'tela'] }, [['cojin', 'tela', [0.56, 0.15, 0.36], [0, 0.075, 0]]], { col: 0 });
  pon('cobija-doblada', 'Cobija doblada', 'dormitorio', { tela: ['#a8d8ff', 'peluche'] }, rep(3, i => ['cojin', 'tela', [0.5 - i * 0.01, 0.07, 0.36], [0, 0.035 + i * 0.062, 0], null, 0.033]), { col: 0 });
  pon('dosel', 'Dosel de princesa', 'dormitorio', { tela: ['#ffe3f4', 'transparente', 0.55], aro: ['#e8c26a', 'metal'] }, [['torno', 'tela', [2, 2.2, 2], [0, 1.1, 0], null, [[1, 0], [0.9, 0.35], [0.55, 0.8], [0.3, 1], [0.28, 1], [0.53, 0.8], [0.88, 0.35], [0.98, 0], [1, 0]]], ['toro', 'aro', [0.62, 0.62, 0.04], [0, 2.2, 0], [90, 0, 0]]], { col: 0 });

  /* ---------- baño ---------- */
  pon('tina', 'Tina', 'bano', { tina: [BL, 'ceramica'], agua: ['#a8e4ff', 'transparente', 0.75], metal: ['#e8c26a', 'metal'] }, [['cojin', 'tina', [1.6, 0.12, 0.76], [0, 0.14, 0], null, 0.06], ['suave', 'tina', [1.6, 0.46, 0.09], [0, 0.33, 0.335]], ['suave', 'tina', [1.6, 0.46, 0.09], [0, 0.33, -0.335]], ['suave', 'tina', [0.09, 0.46, 0.76], [-0.755, 0.33, 0]], ['suave', 'tina', [0.09, 0.46, 0.76], [0.755, 0.33, 0]], ['caja', 'agua', [1.44, 0.26, 0.6], [0, 0.32, 0]], ['palo', 'metal', [0.03, 0.2, 0.03], [0.76, 0.64, 0]], ['palo', 'metal', [0.03, 0.14, 0.03], [0.7, 0.73, 0], [0, 0, 90]]].concat(patas('metal', 1.2, 0.09, 0.56, 0.08, 'bola')));
  pon('excusado', 'Excusado', 'bano', { porcelana: [BL, 'ceramica'], tapa: [ROSA, 'plastico'], metal: ['#dfe3ea', 'metal'] }, [['torno', 'porcelana', [0.4, 0.38, 0.5], [0, 0.19, 0.06], null, [[0, 0], [0.62, 0], [0.55, 0.2], [0.6, 0.5], [1, 1], [0, 1]]], ['cil', 'tapa', [0.42, 0.04, 0.5], [0, 0.4, 0.06]], ['suave', 'porcelana', [0.44, 0.38, 0.18], [0, 0.57, -0.24], null, 0.03], ['caja', 'porcelana', [0.24, 0.4, 0.2], [0, 0.2, -0.2]], ['cil', 'metal', [0.05, 0.015, 0.05], [0, 0.765, -0.24]]]);
  pon('lavabo', 'Lavabo', 'bano', { porcelana: [BL, 'ceramica'], metal: ['#e8c26a', 'metal'] }, [['torno', 'porcelana', [0.56, 0.18, 0.46], [0, 0.78, 0], null, [[0, 0], [0.5, 0], [0.95, 0.7], [1, 1], [0.86, 1], [0.5, 0.3], [0, 0.25]]], ['torno', 'porcelana', [0.26, 0.7, 0.26], [0, 0.35, 0], null, [[0, 0], [1, 0], [0.7, 0.12], [0.55, 0.6], [0.8, 1], [0, 1]]], ['palo', 'metal', [0.03, 0.14, 0.03], [0, 0.93, -0.19]], ['palo', 'metal', [0.025, 0.12, 0.025], [0, 0.99, -0.14], [90, 0, 0]]]);
  pon('regadera', 'Regadera', 'bano', { piso: [BL, 'ceramica'], vidrio: ['#dff4ff', 'vidrio', 0.22], metal: ['#dfe3ea', 'metal'] }, [['suave', 'piso', [0.95, 0.09, 0.95], [0, 0.045, 0]], ['caja', 'vidrio', [0.02, 1.9, 0.92], [-0.45, 1.04, 0]], ['caja', 'vidrio', [0.92, 1.9, 0.02], [0, 1.04, -0.45]], ['palo', 'metal', [0.03, 1.9, 0.03], [-0.45, 1.04, -0.45]], ['palo', 'metal', [0.03, 0.3, 0.03], [-0.3, 1.92, -0.3], [55, 45, 0]], ['cil', 'metal', [0.18, 0.03, 0.18], [-0.2, 1.84, -0.2]]], { huecos: 1 });
  pon('espejo', 'Espejo', 'bano dormitorio deco', { espejo: ['#dff0ff', 'metal'], marco: [ROSA, 'plastico'] }, [['suave', 'marco', [0.66, 0.9, 0.05], [0, 0.45, 0.025], null, 0.03], ['caja', 'espejo', [0.56, 0.8, 0.01], [0, 0.45, 0.052]]], { donde: 'pared', col: 0 });
  pon('toallero', 'Toallas', 'bano', { barra: ['#e8c26a', 'metal'], toalla: ['#a8d8ff', 'peluche'] }, [['palo', 'barra', [0.025, 0.6, 0.025], [0, 0.55, 0.07], [0, 0, 90]], ['suave', 'toalla', [0.42, 0.52, 0.06], [0, 0.3, 0.07], null, 0.025], ['bola', 'barra', [0.05, 0.05, 0.05], [-0.3, 0.55, 0.05]], ['bola', 'barra', [0.05, 0.05, 0.05], [0.3, 0.55, 0.05]]], { donde: 'pared', col: 0 });
  pon('patito', 'Patito de hule', 'bano mini', { pato: ['#ffe14d', 'plastico'], pico: ['#ff9a3d', 'plastico'], ojos: ['#2a2024', 'liso'] }, [['esf', 'pato', [0.1, 0.07, 0.12], [0, 0.036, 0]], ['esf', 'pato', [0.066, 0.066, 0.066], [0, 0.09, 0.03]], ['cono', 'pato', [0.04, 0.05, 0.03], [0, 0.066, -0.058], [-50, 0, 0]], ['bola', 'pico', [0.03, 0.013, 0.03], [0, 0.085, 0.066]], ['bola', 'ojos', [0.009, 0.009, 0.009], [-0.018, 0.1, 0.058]], ['bola', 'ojos', [0.009, 0.009, 0.009], [0.018, 0.1, 0.058]]], { col: 0 });

  /* ---------- electrodomésticos ---------- */
  pon('tele', 'Televisión', 'electro sala', { marco: ['#2a2633', 'plastico'], pantalla: ['#5b8cff', 'neon'] }, [['suave', 'marco', [1.3, 0.76, 0.05], [0, 0.46, 0], null, 0.02], ['caja', 'pantalla', [1.22, 0.68, 0.006], [0, 0.46, 0.026]], ['caja', 'marco', [0.06, 0.08, 0.05], [0, 0.05, 0]], ['suave', 'marco', [0.5, 0.025, 0.24], [0, 0.0125, 0]]], { col: 0 });
  pon('compu', 'Laptop', 'electro mini', { cuerpo: ['#e8d6ff', 'metal'], pantalla: ['#8fe9ff', 'neon'], teclas: ['#4b4658', 'plastico'] }, [['suave', 'cuerpo', [0.34, 0.016, 0.24], [0, 0.008, 0]], ['caja', 'teclas', [0.29, 0.004, 0.11], [0, 0.018, -0.03]], ['suave', 'cuerpo', [0.34, 0.23, 0.012], [0, 0.125, -0.145], [-14, 0, 0]], ['caja', 'pantalla', [0.31, 0.2, 0.004], [0, 0.126, -0.137], [-14, 0, 0]]], { col: 0 });
  pon('lavadora', 'Lavadora', 'electro bano', { cuerpo: [BL, 'ceramica'], puerta: ['#dfe3ea', 'metal'], vidrio: ['#5a6a8a', 'plastico'], botones: ['#ff7fbf', 'plastico'] }, [['suave', 'cuerpo', [0.62, 0.86, 0.6], [0, 0.43, 0], null, 0.03], ['cil', 'puerta', [0.42, 0.03, 0.42], [0, 0.4, 0.3], [90, 0, 0]], ['semi', 'vidrio', [0.32, 0.05, 0.32], [0, 0.4, 0.335], [90, 0, 0]], ['cil', 'botones', [0.07, 0.03, 0.07], [0.2, 0.75, 0.305], [90, 0, 0]], ['caja', 'vidrio', [0.2, 0.06, 0.01], [-0.1, 0.75, 0.302]]]);
  pon('ventilador', 'Ventilador de pie', 'electro', { cuerpo: ['#f4eef8', 'plastico'], aspas: ['#a8d8ff', 'plastico'] }, [['cil', 'cuerpo', [0.36, 0.04, 0.36], [0, 0.02, 0]], ['palo', 'cuerpo', [0.04, 0.9, 0.04], [0, 0.48, 0]], ['toro', 'cuerpo', [0.44, 0.44, 0.02], [0, 1.08, 0.06]], ['toro', 'cuerpo', [0.28, 0.28, 0.012], [0, 1.08, 0.08]], ['cil', 'cuerpo', [0.12, 0.14, 0.12], [0, 1.08, -0.02], [90, 0, 0]]].concat(rep(3, i => ['caja', 'aspas', [0.09, 0.18, 0.012], [Math.sin(i * 2.094) * 0.1, 1.08 + Math.cos(i * 2.094) * 0.1, 0.055], [0, 18, -i * 120]])));
  pon('bocina', 'Bocina', 'electro sala', { caja: [LILA, 'plastico'], cono: ['#3a3444', 'liso'] }, [['suave', 'caja', [0.26, 0.44, 0.24], [0, 0.22, 0], null, 0.03], ['cil', 'cono', [0.19, 0.02, 0.19], [0, 0.15, 0.12], [90, 0, 0]], ['semi', 'caja', [0.08, 0.03, 0.08], [0, 0.15, 0.14], [90, 0, 0]], ['cil', 'cono', [0.1, 0.02, 0.1], [0, 0.33, 0.12], [90, 0, 0]]], { col: 0 });
  pon('consola', 'Videojuego', 'electro mini', { cuerpo: ['#ff7fbf', 'plastico'], pantalla: ['#8fffd0', 'neon'], botones: ['#ffe08a', 'plastico'] }, [['suave', 'cuerpo', [0.24, 0.022, 0.1], [0, 0.011, 0]], ['caja', 'pantalla', [0.12, 0.004, 0.075], [0, 0.0225, 0]], ['cil', 'botones', [0.02, 0.008, 0.02], [0.09, 0.024, -0.015]], ['cil', 'botones', [0.02, 0.008, 0.02], [0.09, 0.024, 0.02]], ['cil', 'botones', [0.026, 0.012, 0.026], [-0.09, 0.024, 0]]], { col: 0 });

  /* ---------- decoraciones ---------- */
  rep(3, i => pon('dibujo-' + (i + 1), 'Tu dibujo ' + (i + 1), 'deco', { marco: [['#ffd54a', '#ff9ad5', '#cbb2ff'][i], 'plastico'] }, [['suave', 'marco', [1.1, 1.1, 0.06], [0, 0.55, 0.03], null, 0.02]], { donde: 'pared', col: 0, extra: g => CasaCat.dibujo(g, i, 0.96, 0.55, 0.064) }));
  pon('cuadro', 'Cuadro abstracto', 'deco', { marco: [MAD, 'madera'], lienzo: [CREMA, 'liso'], a: ['#ff8fc8', 'liso'], b: ['#8fb8ff', 'liso'], c: ['#ffe08a', 'liso'] }, [['caja', 'marco', [0.8, 0.6, 0.03], [0, 0.3, 0.015]], ['caja', 'lienzo', [0.72, 0.52, 0.01], [0, 0.3, 0.032]], ['cil', 'a', [0.26, 0.006, 0.26], [-0.14, 0.34, 0.039], [90, 0, 0]], ['caja', 'b', [0.22, 0.3, 0.005], [0.14, 0.26, 0.04], [0, 0, 18]], ['tri', 'c', [0.2, 0.2, 0.005], [0.02, 0.18, 0.043]]], { donde: 'pared', col: 0 });
  pon('reloj', 'Reloj de pared', 'deco cocina', { aro: [ROSA, 'plastico'], cara: [BL, 'liso'], manos: ['#3a2a4a', 'liso'] }, [['cil', 'cara', [0.4, 0.03, 0.4], [0, 0.22, 0.02], [90, 0, 0]], ['toro', 'aro', [0.44, 0.44, 0.05], [0, 0.22, 0.03]], ['caja', 'manos', [0.02, 0.14, 0.008], [0, 0.28, 0.04]], ['caja', 'manos', [0.02, 0.1, 0.008], [0.04, 0.24, 0.042], [0, 0, -65]]].concat(rep(12, i => ['caja', 'manos', [0.012, 0.03, 0.006], [Math.sin(i * 0.5236) * 0.165, 0.22 + Math.cos(i * 0.5236) * 0.165, 0.038], [0, 0, -i * 30]])), { donde: 'pared', col: 0 });
  pon('florero', 'Florero', 'deco plantas mini', { vaso: ['#a8d8ff', 'ceramica'], tallos: ['#4fae62', 'liso'], flores: ['#ff7fbf', 'liso'], centro: ['#ffe08a', 'liso'] }, [['torno', 'vaso', [0.14, 0.2, 0.14], [0, 0.1, 0], null, [[0, 0], [0.7, 0], [1, 0.35], [0.5, 0.8], [0.7, 1], [0.6, 1], [0.4, 0.8], [0, 0.7]]]].concat(...rep(5, i => { const a = i * 1.257, r = i ? 0.07 : 0.01, x = Math.cos(a) * r, z = Math.sin(a) * r, y = 0.34 + (i % 2) * 0.03; return [['palo', 'tallos', [0.008, 0.2, 0.008], [x * 0.6, 0.25, z * 0.6], [Math.sin(a) * r * 200, 0, -Math.cos(a) * r * 200]], ['bola', 'flores', [0.075, 0.05, 0.075], [x, y, z]], ['bola', 'centro', [0.03, 0.03, 0.03], [x, y + 0.02, z]]]; })), { col: 0 });
  pon('libros', 'Libros apilados', 'deco sala mini', { a: ['#ff8fc8', 'liso'], b: ['#8fb8ff', 'liso'], c: ['#ffe08a', 'liso'], hojas: [CREMA, 'liso'] }, [['a', 0.24, 0.17, 0, 6], ['b', 0.22, 0.16, 1, -9], ['c', 0.2, 0.15, 2, 14]].reduce((L, q) => L.concat([['caja', q[0], [q[1], 0.006, q[2]], [0, 0.003 + q[3] * 0.036, 0], [0, q[4], 0]], ['caja', q[0], [q[1], 0.006, q[2]], [0, 0.033 + q[3] * 0.036, 0], [0, q[4], 0]], ['caja', 'hojas', [q[1] - 0.012, 0.026, q[2] - 0.012], [0, 0.018 + q[3] * 0.036, 0], [0, q[4], 0]]]), []), { col: 0 });
  pon('libros-fila', 'Libros en fila', 'deco sala mini', { a: ['#ff8fc8', 'liso'], b: ['#8fb8ff', 'liso'], c: ['#ffe08a', 'liso'], d: ['#9ee6b8', 'liso'] }, rep(9, i => ['caja', 'abcd'[i % 4], [0.034, 0.2 + ((i * 7) % 5) * 0.014, 0.16], [-0.152 + i * 0.038, (0.2 + ((i * 7) % 5) * 0.014) / 2, 0]]), { col: 0 });
  pon('globo', 'Globo de corazón', 'deco', { globo: ['#ff5f9e', 'plastico'], hilo: [BL, 'liso'] }, [['corazon', 'globo', [0.4, 0.38, 0.16], [0, 1.5, 0]], ['palo', 'hilo', [0.006, 1.32, 0.006], [0, 0.66, 0]]], { col: 0 });
  pon('trofeo', 'Trofeo', 'deco mini', { oro: ['#ffd54a', 'metal'], base: ['#4a3a5a', 'marmol'] }, [['caja', 'base', [0.1, 0.05, 0.1], [0, 0.025, 0]], ['torno', 'oro', [0.13, 0.17, 0.13], [0, 0.135, 0], null, [[0, 0], [0.5, 0], [0.15, 0.15], [0.15, 0.35], [0.8, 0.55], [1, 1], [0.9, 1], [0.7, 0.6], [0, 0.5]]], ['toro', 'oro', [0.05, 0.07, 0.01], [-0.07, 0.18, 0]], ['toro', 'oro', [0.05, 0.07, 0.01], [0.07, 0.18, 0]]], { col: 0 });
  pon('casita-munecas', 'Casita de muñecas', 'deco mini', { pared: ['#fff0f8', 'liso'], techo: ['#b98cff', 'liso'], puerta: ['#ff7fbf', 'liso'], luz: ['#fff3c4', 'neon'] }, [['caja', 'pared', [0.36, 0.28, 0.26], [0, 0.14, 0]], ['tri', 'techo', [0.44, 0.2, 0.32], [0, 0.38, 0]], ['caja', 'puerta', [0.08, 0.14, 0.01], [0, 0.07, 0.132]], ['caja', 'luz', [0.06, 0.06, 0.01], [-0.11, 0.17, 0.132]], ['caja', 'luz', [0.06, 0.06, 0.01], [0.11, 0.17, 0.132]]], { col: 0 });
  pon('regalo', 'Regalo', 'deco mini', { caja: ['#ff8fc8', 'liso'], mono: ['#ffe08a', 'plastico'] }, [['caja', 'caja', [0.3, 0.24, 0.3], [0, 0.12, 0]], ['caja', 'mono', [0.31, 0.245, 0.05], [0, 0.123, 0]], ['caja', 'mono', [0.05, 0.245, 0.31], [0, 0.123, 0]], ['toro', 'mono', [0.12, 0.09, 0.025], [-0.055, 0.28, 0], [0, 0, 20]], ['toro', 'mono', [0.12, 0.09, 0.025], [0.055, 0.28, 0], [0, 0, -20]]], { col: 0 });
  pon('arbol-navidad', 'Arbolito de Navidad', 'deco plantas', { hojas: ['#3f9c62', 'peluche'], tronco: ['#8a5a3c', 'madera'], estrella: ['#ffe14d', 'neon'], bolas: ['#ff5f7e', 'plastico'], bolas2: ['#ffd54a', 'plastico'] }, [['cil', 'tronco', [0.16, 0.3, 0.16], [0, 0.15, 0]], ['cono', 'hojas', [1.1, 0.8, 1.1], [0, 0.65, 0]], ['cono', 'hojas', [0.85, 0.7, 0.85], [0, 1.05, 0]], ['cono', 'hojas', [0.58, 0.6, 0.58], [0, 1.45, 0]], ['estrella', 'estrella', [0.24, 0.24, 0.05], [0, 1.83, 0]]].concat(rep(18, i => { const f = i / 18, r = 0.47 * (1 - f) + 0.09, a = i * 2.4; return ['bola', i % 2 ? 'bolas' : 'bolas2', [0.075, 0.075, 0.075], [Math.cos(a) * r, 0.36 + f * 1.15, Math.sin(a) * r]]; })), { luz: { p: [0, 1.9, 0.3], c: '#ffe9a8', i: 0.35, d: 5 } });
  pon('banderines', 'Banderines', 'deco', { hilo: [BL, 'liso'], a: ['#ff8fc8', 'liso'], b: ['#8fe9ff', 'liso'], c: ['#ffe08a', 'liso'] }, [['caja', 'hilo', [2, 0.012, 0.012], [0, 0.22, 0.01]]].concat(rep(9, i => ['tri', 'abc'[i % 3], [0.18, 0.2, 0.01], [-0.88 + i * 0.22, 0.115, 0.012], [0, 0, 180]])), { donde: 'pared', col: 0 });
  pon('letra-corazon', 'Corazón de pared', 'deco', { corazon: ['#ff5f9e', 'plastico'] }, [['corazon', 'corazon', [0.4, 0.38, 0.05], [0, 0.19, 0.025]]], { donde: 'pared', col: 0 });
  pon('cortinas', 'Cortinas', 'deco sala dormitorio', { tela: ['#ffd1ec', 'tela'], barra: ['#e8c26a', 'metal'] }, [['palo', 'barra', [0.04, 2.5, 0.04], [0, 2.25, 0.1], [0, 0, 90]], ['bola', 'barra', [0.09, 0.09, 0.09], [-1.27, 2.25, 0.1]], ['bola', 'barra', [0.09, 0.09, 0.09], [1.27, 2.25, 0.1]]].concat(rep(6, i => ['cil', 'tela', [0.13, 2.2, 0.09], [(i < 3 ? -1.12 : 0.88) + (i % 3) * 0.12, 1.12, 0.1]])), { donde: 'pared', col: 0 });

  /* ---------- iluminación ---------- */
  pon('lampara-mesa', 'Lámpara de mesa', 'luz dormitorio sala', { base: ['#ffb6dd', 'ceramica'], pantalla: ['#fff3d0', 'neon'] }, [['torno', 'base', [0.18, 0.24, 0.18], [0, 0.12, 0], null, [[0, 0], [0.8, 0], [0.7, 0.1], [1, 0.45], [0.3, 0.9], [0.2, 1], [0, 1]]], ['cil', 'pantalla', [0.3, 0.2, 0.3], [0, 0.34, 0], null, 0.65]], { col: 0, luz: { p: [0, 0.36, 0], c: '#ffe2a0', i: 0.7, d: 5 } });
  pon('lampara-pie', 'Lámpara de pie', 'luz sala', { base: ['#e8c26a', 'metal'], pantalla: ['#fff3d0', 'neon'] }, [['cil', 'base', [0.32, 0.03, 0.32], [0, 0.015, 0]], ['palo', 'base', [0.035, 1.45, 0.035], [0, 0.74, 0]], ['cil', 'pantalla', [0.44, 0.3, 0.44], [0, 1.55, 0], null, 0.7]], { luz: { p: [0, 1.55, 0], c: '#ffe2a0', i: 0.8, d: 7 } });
  pon('lampara-techo', 'Lámpara de techo', 'luz cocina comedor', { cable: ['#4a4456', 'liso'], campana: [ROSA, 'plastico'], foco: ['#fff3c4', 'neon'] }, [['palo', 'cable', [0.018, 0.75, 0.018], [0, 0.6, 0]], ['torno', 'campana', [0.46, 0.24, 0.46], [0, 0.14, 0], null, [[1, 0], [0.8, 0.5], [0.25, 0.95], [0, 1], [0, 0.94], [0.22, 0.88], [0.74, 0.46], [0.94, 0], [1, 0]]], ['bola', 'foco', [0.13, 0.13, 0.13], [0, 0.07, 0]]], { donde: 'techo', col: 0, luz: { p: [0, 0, 0], c: '#ffe9b8', i: 0.8, d: 8 } });
  pon('candelabro', 'Candelabro', 'luz sala comedor', { metal: ['#ffd54a', 'metal'], velas: ['#fff3c4', 'neon'] }, [['palo', 'metal', [0.025, 0.5, 0.025], [0, 0.55, 0]], ['esf', 'metal', [0.12, 0.16, 0.12], [0, 0.26, 0]], ['toro', 'metal', [0.8, 0.8, 0.035], [0, 0.24, 0], [90, 0, 0]]].concat(rep(3, i => ['palo', 'metal', [0.02, 0.78, 0.02], [0, 0.24, 0], [90, i * 60, 0]]), rep(6, i => ['palo', 'velas', [0.04, 0.12, 0.04], [Math.cos(i * 1.047) * 0.38, 0.31, Math.sin(i * 1.047) * 0.38]])), { donde: 'techo', col: 0, luz: { p: [0, 0.2, 0], c: '#fff0c0', i: 1, d: 9 } });
  pon('luz-nube', 'Lamparita de nube', 'luz dormitorio mini', { nube: ['#f4f8ff', 'neon'] }, [['bola', 'nube', [0.16, 0.14, 0.12], [0, 0.08, 0]], ['bola', 'nube', [0.12, 0.1, 0.1], [-0.09, 0.055, 0]], ['bola', 'nube', [0.12, 0.1, 0.1], [0.09, 0.055, 0]]], { col: 0, luz: { p: [0, 0.12, 0], c: '#dfe9ff', i: 0.4, d: 3.5 } });
  pon('luz-luna', 'Luna luminosa', 'luz dormitorio', { luna: ['#fff0a8', 'neon'] }, [['luna', 'luna', [0.34, 0.44, 0.06], [0, 0.22, 0.03]]], { donde: 'pared', col: 0, luz: { p: [0, 0.22, 0.25], c: '#ffe9a0', i: 0.5, d: 4 } });
  pon('neon-corazon', 'Neón de corazón', 'luz deco', { neon: ['#ff4fa3', 'neon'] }, (() => { const s = []; const f = a => [0.3 * Math.pow(Math.sin(a), 3), 0.29 + 0.0185 * (13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a))]; for (let i = 0; i < 26; i++) { const a = f(i / 26 * 6.283), b = f((i + 1) / 26 * 6.283), dx = b[0] - a[0], dy = b[1] - a[1]; s.push(['palo', 'neon', [0.03, Math.hypot(dx, dy) + 0.012, 0.03], [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, 0.03], [0, 0, -Math.atan2(dx, dy) * 180 / Math.PI]]); } return s; })(), { donde: 'pared', col: 0, luz: { p: [0, 0.3, 0.3], c: '#ff5fb0', i: 0.6, d: 4.5 } });
  pon('tubo-neon', 'Tubo de neón', 'luz basica', { neon: ['#8fe9ff', 'neon'] }, [['palo', 'neon', [0.04, 1.2, 0.04], [0, 0.03, 0.03], [0, 0, 90]]], { donde: 'pared', col: 0, luz: { p: [0, 0.03, 0.25], c: '#8fe9ff', i: 0.6, d: 4.5 } });
  pon('vela', 'Velita', 'luz deco mini', { cera: [CREMA, 'liso'], llama: ['#ffb347', 'neon'] }, [['cil', 'cera', [0.06, 0.1, 0.06], [0, 0.05, 0]], ['esf', 'llama', [0.018, 0.04, 0.018], [0, 0.122, 0]]], { col: 0, luz: { p: [0, 0.16, 0], c: '#ffb870', i: 0.35, d: 2.5 } });
  pon('foco', 'Luz sola (invisible al jugar)', 'luz', { foco: ['#fff3c4', 'neon'] }, [['bola', 'foco', [0.14, 0.14, 0.14], [0, 0.07, 0]]], { col: 0, soloEditor: 1, luz: { p: [0, 0.07, 0], c: '#ffffff', i: 0.8, d: 7 } });
  pon('bola-disco', 'Bola disco', 'luz deco', { bola: ['#e8ecff', 'metal'], cable: ['#4a4456', 'liso'] }, [['palo', 'cable', [0.012, 0.4, 0.012], [0, 0.55, 0]], ['bola', 'bola', [0.36, 0.36, 0.36], [0, 0.18, 0]]], { donde: 'techo', col: 0, luz: { p: [0, -0.1, 0], c: '#c79bff', i: 0.7, d: 8 } });

  /* ---------- plantas y jardín ---------- */
  const maceta = (w, h) => ['torno', 'maceta', [w, h, w], [0, h / 2, 0], null, [[0, 0], [0.7, 0], [0.92, 0.8], [1, 0.8], [1, 1], [0.86, 1], [0.82, 0.86], [0, 0.86]]];
  pon('planta-monstera', 'Monstera', 'plantas sala', { maceta: [BL, 'ceramica'], hojas: ['#3fa860', 'liso'] }, [maceta(0.36, 0.32)].concat(...rep(9, i => { const a = i * 2.4, r = 0.14 + (i % 3) * 0.08, y = 0.55 + (i % 4) * 0.13; return [['palo', 'hojas', [0.014, 0.42, 0.014], [Math.cos(a) * r * 0.45, y - 0.14, Math.sin(a) * r * 0.45], [Math.sin(a) * 26, 0, -Math.cos(a) * 26]], ['corazon', 'hojas', [0.24, 0.26, 0.012], [Math.cos(a) * r, y, Math.sin(a) * r], [-65, 90 - a * 57.3, 0]]]; })));
  pon('planta-cactus', 'Cactus', 'plantas', { maceta: ['#ff9a7a', 'ceramica'], cactus: ['#57b36a', 'peluche'], flor: ['#ff7fbf', 'liso'] }, [maceta(0.26, 0.2), ['cojin', 'cactus', [0.16, 0.42, 0.16], [0, 0.38, 0]], ['cojin', 'cactus', [0.08, 0.2, 0.08], [0.13, 0.44, 0]], ['cojin', 'cactus', [0.12, 0.07, 0.07], [0.09, 0.36, 0]], ['bola', 'flor', [0.07, 0.05, 0.07], [0, 0.6, 0]]], { col: 0 });
  pon('suculenta', 'Suculenta', 'plantas mini', { maceta: ['#cbb2ff', 'ceramica'], hojas: ['#8fd6a4', 'liso'] }, [maceta(0.12, 0.08)].concat(rep(14, i => { const a = i * 2.4, r = 0.012 + i * 0.0026; return ['bola', 'hojas', [0.022, 0.05, 0.034], [Math.cos(a) * r, 0.105 - i * 0.0016, Math.sin(a) * r], [Math.sin(a) * (12 + i * 4), 0, -Math.cos(a) * (12 + i * 4)]]; })), { col: 0 });
  pon('palma', 'Palmita', 'plantas sala', { maceta: ['#ffe3f4', 'ceramica'], tronco: ['#a8714a', 'madera'], hojas: ['#4fae62', 'liso'] }, [maceta(0.4, 0.34), ['palo', 'tronco', [0.08, 0.8, 0.08], [0, 0.7, 0], null, 0.7]].concat(...rep(8, i => { const a = i * 0.785; return [['esf', 'hojas', [0.4, 0.03, 0.12], [Math.cos(a) * 0.17, 1.17, Math.sin(a) * 0.17], [0, -a * 57.3, 20]], ['esf', 'hojas', [0.36, 0.025, 0.1], [Math.cos(a) * 0.44, 1.14, Math.sin(a) * 0.44], [0, -a * 57.3, -30]]]; })));
  pon('colgante', 'Planta colgante', 'plantas deco', { maceta: [BL, 'ceramica'], cuerda: ['#e8d6b8', 'liso'], hojas: ['#63c987', 'liso'] }, [['semi', 'maceta', [0.28, 0.16, 0.28], [0, 0.42, 0], [180, 0, 0]]].concat(rep(3, i => ['palo', 'cuerda', [0.008, 0.56, 0.008], [Math.cos(i * 2.094) * 0.065, 0.77, Math.sin(i * 2.094) * 0.065], [Math.sin(i * 2.094) * -14, 0, Math.cos(i * 2.094) * 14]]), rep(26, i => { const a = i * 2.4, k = i % 5; return ['bola', 'hojas', [0.07, 0.05, 0.05], [Math.cos(a) * (0.1 + k * 0.012), 0.5 - k * 0.1, Math.sin(a) * (0.1 + k * 0.012)], [0, a * 57, 30]]; })), { donde: 'techo', col: 0 });
  pon('flores-maceta', 'Flores en maceta', 'plantas jardin', { maceta: ['#ffb6dd', 'ceramica'], hojas: ['#4fae62', 'liso'], flores: ['#ff7fbf', 'liso'], centro: ['#ffe08a', 'liso'] }, [maceta(0.3, 0.22), ['esf', 'hojas', [0.3, 0.16, 0.3], [0, 0.26, 0]]].concat(...rep(7, i => { const a = i * 2.4, r = i ? 0.1 : 0, y = 0.39 - (i ? 0.03 : 0); return rep(5, k => ['bola', 'flores', [0.045, 0.026, 0.045], [Math.cos(a) * r + Math.cos(k * 1.257) * 0.028, y, Math.sin(a) * r + Math.sin(k * 1.257) * 0.028]]).concat([['bola', 'centro', [0.032, 0.03, 0.032], [Math.cos(a) * r, y + 0.006, Math.sin(a) * r]]]); })), { col: 0 });
  pon('arbolito', 'Arbolito', 'jardin plantas', { tronco: ['#8a5a3c', 'madera'], copa: ['#ff9ad0', 'peluche'] }, [['cil', 'tronco', [0.18, 1.1, 0.18], [0, 0.55, 0], null, 0.7], ['esf', 'copa', [1.1, 0.95, 1.1], [0, 1.5, 0]], ['esf', 'copa', [0.7, 0.6, 0.7], [0.36, 1.35, 0.14]], ['esf', 'copa', [0.7, 0.6, 0.7], [-0.36, 1.4, -0.1]], ['esf', 'copa', [0.6, 0.55, 0.6], [0.05, 1.95, 0]]]);
  pon('arbusto', 'Arbusto', 'jardin plantas', { hojas: ['#57b36a', 'peluche'] }, [['esf', 'hojas', [0.7, 0.6, 0.6], [0, 0.29, 0]], ['esf', 'hojas', [0.5, 0.42, 0.46], [0.32, 0.21, 0.04]], ['esf', 'hojas', [0.5, 0.42, 0.46], [-0.32, 0.21, 0.02]]]);
  pon('valla', 'Cerquita', 'jardin basica', { madera: [BL, 'madera'] }, [['caja', 'madera', [1.2, 0.07, 0.03], [0, 0.22, -0.03]], ['caja', 'madera', [1.2, 0.07, 0.03], [0, 0.48, -0.03]]].concat(rep(5, i => ['caja', 'madera', [0.12, 0.6, 0.03], [-0.48 + i * 0.24, 0.3, 0]]), rep(5, i => ['tri', 'madera', [0.12, 0.08, 0.03], [-0.48 + i * 0.24, 0.64, 0]])));
  pon('banca', 'Banca de jardín', 'jardin', { madera: [MAD, 'tablas'], metal: ['#4a4456', 'metal'] }, rep(3, i => ['caja', 'madera', [1.3, 0.035, 0.12], [0, 0.44, -0.13 + i * 0.13]]).concat(rep(2, i => ['caja', 'madera', [1.3, 0.12, 0.03], [0, 0.64 + i * 0.16, -0.22 - i * 0.03], [-10, 0, 0]]), [[-0.55, 0], [0.55, 0]].reduce((L, q) => L.concat([['caja', 'metal', [0.05, 0.43, 0.05], [q[0], 0.215, 0.13]], ['caja', 'metal', [0.05, 0.88, 0.05], [q[0], 0.44, -0.22], [-6, 0, 0]], ['caja', 'metal', [0.05, 0.04, 0.4], [q[0], 0.4, -0.02]]]), [])));
  pon('columpio', 'Columpio', 'jardin', { madera: [BL, 'madera'], cuerda: ['#e8d6b8', 'liso'], asiento: [ROSA, 'madera'] }, [['caja', 'madera', [1.6, 0.09, 0.09], [0, 1.95, 0]]].concat([-1, 1].reduce((L, s) => L.concat([['caja', 'madera', [0.08, 2.05, 0.08], [s * 0.74, 0.98, 0.3], [-16, 0, 0]], ['caja', 'madera', [0.08, 2.05, 0.08], [s * 0.74, 0.98, -0.3], [16, 0, 0]], ['palo', 'cuerda', [0.02, 1.5, 0.02], [s * 0.26, 1.2, 0]]]), []), [['suave', 'asiento', [0.62, 0.05, 0.26], [0, 0.44, 0]]]));
  pon('fuente', 'Fuentecita', 'jardin', { piedra: ['#e6e0ee', 'piedra'], agua: ['#8fdcff', 'transparente', 0.8] }, [['tubo', 'piedra', [1.1, 0.3, 1.1], [0, 0.15, 0], null, 0.84], ['cil', 'agua', [0.96, 0.22, 0.96], [0, 0.11, 0]], ['cil', 'piedra', [0.16, 0.7, 0.16], [0, 0.35, 0]], ['torno', 'piedra', [0.56, 0.16, 0.56], [0, 0.72, 0], null, [[0, 0], [0.3, 0], [1, 1], [0.86, 1], [0.3, 0.4], [0, 0.4]]], ['cil', 'agua', [0.46, 0.03, 0.46], [0, 0.77, 0]], ['bola', 'piedra', [0.12, 0.12, 0.12], [0, 0.84, 0]]]);
  pon('casa-perro', 'Casita de mascota', 'jardin', { pared: ['#ffe3f4', 'tablas'], techo: ['#b98cff', 'liso'], hueco: ['#3a2a4a', 'liso'] }, [['caja', 'pared', [0.7, 0.5, 0.8], [0, 0.25, 0]], ['tri', 'pared', [0.7, 0.3, 0.78], [0, 0.65, 0]], ['caja', 'techo', [0.56, 0.05, 0.94], [-0.2, 0.68, 0], [0, 0, 41]], ['caja', 'techo', [0.56, 0.05, 0.94], [0.2, 0.68, 0], [0, 0, -41]], ['caja', 'hueco', [0.3, 0.26, 0.01], [0, 0.13, 0.402]], ['cil', 'hueco', [0.3, 0.01, 0.3], [0, 0.26, 0.402], [90, 0, 0]]]);
  pon('cama-mascota', 'Camita de mascota', 'jardin deco', { orilla: ['#ffd1ec', 'peluche'], centro: ['#fff6fb', 'peluche'] }, [['toro', 'orilla', [0.8, 0.8, 0.18], [0, 0.09, 0], [90, 0, 0]], ['cil', 'centro', [0.62, 0.08, 0.62], [0, 0.04, 0]]], { col: 0 });
  pon('sombrilla', 'Sombrilla', 'jardin', { tela: ['#ff9ad5', 'tela'], tela2: [BL, 'tela'], palo: [BL, 'metal'] }, [['palo', 'palo', [0.05, 2.2, 0.05], [0, 1.1, 0]], ['cono', 'tela', [2, 0.45, 2], [0, 2.1, 0]], ['cono', 'tela2', [1.1, 0.27, 1.1], [0, 2.215, 0]], ['cil', 'palo', [0.5, 0.06, 0.5], [0, 0.03, 0]]], { huecos: 1 });

  /* ---------- más miniaturas ---------- */
  pon('dona', 'Dona', 'mini comedor', { masa: ['#e0a566', 'liso'], glaseado: ['#ff8fc8', 'plastico'], chispas: ['#fff3a0', 'liso'] }, [['toro', 'masa', [0.09, 0.09, 0.03], [0, 0.016, 0], [90, 0, 0]], ['toro', 'glaseado', [0.086, 0.086, 0.027], [0, 0.021, 0], [90, 0, 0]]].concat(rep(10, i => ['caja', 'chispas', [0.007, 0.003, 0.003], [Math.cos(i * 0.63) * 0.029, 0.0345, Math.sin(i * 0.63) * 0.029], [0, i * 70, 0]])), { col: 0 });
  pon('cupcake', 'Pastelito', 'mini comedor', { papel: ['#a8d8ff', 'rayas'], crema: ['#ffd1ec', 'liso'], cereza: ['#ff2f5e', 'plastico'] }, [['cil', 'papel', [0.05, 0.04, 0.05], [0, 0.02, 0], null, 1.3], ['esf', 'crema', [0.07, 0.03, 0.07], [0, 0.045, 0]], ['esf', 'crema', [0.052, 0.028, 0.052], [0, 0.06, 0]], ['cono', 'crema', [0.034, 0.028, 0.034], [0, 0.078, 0]], ['bola', 'cereza', [0.016, 0.016, 0.016], [0, 0.093, 0]]], { col: 0 });
  pon('galleta', 'Galleta', 'mini comedor', { masa: ['#d9a066', 'peluche'], chispas: ['#5a3420', 'liso'] }, [['cil', 'masa', [0.07, 0.012, 0.07], [0, 0.006, 0], null, 0.9]].concat(rep(7, i => ['bola', 'chispas', [0.009, 0.007, 0.009], [Math.cos(i * 2.4) * (0.006 + i * 0.003), 0.012, Math.sin(i * 2.4) * (0.006 + i * 0.003)]])), { col: 0 });
  pon('lapices', 'Vaso con lápices', 'mini deco', { vaso: ['#cbb2ff', 'ceramica'], a: ['#ff8fc8', 'liso'], b: ['#ffe08a', 'liso'], c: ['#8fb8ff', 'liso'], punta: ['#3a2a4a', 'liso'] }, [['tubo', 'vaso', [0.07, 0.09, 0.07], [0, 0.045, 0], null, 0.88]].concat(...rep(5, i => { const a = i * 1.257, x = Math.cos(a) * 0.016, z = Math.sin(a) * 0.016; return [['palo', 'abc'[i % 3], [0.007, 0.14, 0.007], [x, 0.08, z], [Math.sin(a) * 9, 0, -Math.cos(a) * 9]], ['cono', 'punta', [0.007, 0.014, 0.007], [x * 1.72, 0.156, z * 1.72], [Math.sin(a) * 9, 0, -Math.cos(a) * 9]]]; })), { col: 0 });
  pon('portarretrato', 'Portarretrato', 'mini deco', { marco: [MAD, 'madera'], foto: ['#a8d8ff', 'neon'], sol: ['#ffe08a', 'neon'] }, [['marco', 'marco', [0.16, 0.2, 0.015], [0, 0.1, 0], [-10, 0, 0], 0.018], ['caja', 'foto', [0.13, 0.17, 0.006], [0, 0.1, 0], [-10, 0, 0]], ['bola', 'sol', [0.04, 0.04, 0.006], [0.02, 0.12, 0.002], [-10, 0, 0]], ['caja', 'marco', [0.03, 0.12, 0.008], [0, 0.06, -0.04], [22, 0, 0]]], { col: 0 });
  pon('cajita-musical', 'Cajita musical', 'mini deco', { caja: ['#ff9ad5', 'plastico'], oro: ['#ffd54a', 'metal'], bailarina: [BL, 'liso'] }, [['suave', 'caja', [0.14, 0.06, 0.1], [0, 0.03, 0]], ['suave', 'caja', [0.14, 0.012, 0.1], [0, 0.1, -0.075], [-70, 0, 0]], ['cil', 'oro', [0.05, 0.006, 0.05], [0, 0.063, 0]], ['cono', 'bailarina', [0.04, 0.02, 0.04], [0, 0.092, 0]], ['palo', 'bailarina', [0.01, 0.05, 0.01], [0, 0.09, 0]], ['bola', 'bailarina', [0.018, 0.018, 0.018], [0, 0.122, 0]]], { col: 0 });
  pon('tapete-mini', 'Tapetito', 'mini deco', { tela: ['#ff9ad5', 'tela'], orilla: [CREMA, 'tela'] }, [['caja', 'orilla', [0.3, 0.004, 0.2], [0, 0.002, 0]], ['caja', 'tela', [0.26, 0.0045, 0.16], [0, 0.0028, 0]]], { col: 0 });

  /* ---------- figuras geométricas ---------- */
  const F = (id, n, k, m, c, o, op) => pon(id, n, 'figuras', { pieza: [c || '#ff9ad5', 'liso'] }, [[k, 'pieza', m, [0, m[1] / 2, 0], null, o]], op);
  F('cubo', 'Cubo', 'caja', [0.5, 0.5, 0.5]); F('rect', 'Rectángulo 3D', 'caja', [1, 0.3, 0.5], LILA); F('esfera', 'Esfera', 'esf', [0.5, 0.5, 0.5], '#8fb8ff'); F('cilindro', 'Cilindro', 'cil', [0.4, 0.6, 0.4], '#ffe08a'); F('cono', 'Cono', 'cono', [0.5, 0.6, 0.5], '#9ee6b8'); F('piramide', 'Pirámide', 'pir', [0.6, 0.6, 0.6], '#ffb38a');
  F('cuna', 'Cuña (rampa)', 'cuna', [0.6, 0.4, 0.5], '#ff8fc8', null, { huecos: 1 }); F('triangulo', 'Triángulo', 'tri', [0.6, 0.5, 0.2], '#b98cff'); F('arco', 'Arco', 'arco', [1.2, 1.2, 0.25], '#ffd1ec', 0.16, { huecosArco: 1 }); F('semiesfera', 'Semiesfera', 'semi', [0.6, 0.3, 0.6], '#8fe9ff'); F('disco', 'Disco', 'cil', [0.6, 0.05, 0.6], '#ffe08a');
  F('capsula', 'Cápsula', 'cojin', [0.3, 0.7, 0.3], '#ff9ad5'); F('cubo-suave', 'Cubo suave', 'suave', [0.5, 0.5, 0.5], '#cbb2ff', 0.08); F('tubo', 'Tubo hueco', 'tubo', [0.4, 0.5, 0.4], '#a8d8ff', 0.75); F('dona-figura', 'Aro', 'toro', [0.6, 0.6, 0.12], '#ffb6dd'); F('corazon', 'Corazón', 'corazon', [0.5, 0.48, 0.16], '#ff5f9e'); F('estrella', 'Estrella', 'estrella', [0.55, 0.55, 0.14], '#ffd54a'); F('luna', 'Luna', 'luna', [0.4, 0.5, 0.14], '#fff0a8');

  /* ---------- construcción básica ---------- */
  const B = (id, n, sl, p, op) => pon(id, n, 'basica', sl, p, op);
  B('tabla', 'Tabla de madera', { tabla: [MAD, 'madera'] }, [['caja', 'tabla', [1.2, 0.05, 0.5], [0, 0.025, 0]]]);
  B('viga', 'Viga', { viga: ['#a8714a', 'madera'] }, [['caja', 'viga', [0.12, 2, 0.12], [0, 1, 0]]]);
  B('panel', 'Panel', { panel: [CREMA, 'liso'] }, [['caja', 'panel', [1, 2, 0.06], [0, 1, 0]]]);
  B('cristal', 'Cristal', { cristal: ['#dff4ff', 'vidrio'] }, [['caja', 'cristal', [1, 1.4, 0.03], [0, 0.7, 0]]]);
  B('bloque-trans', 'Bloque transparente', { bloque: ['#ffc6e2', 'transparente'] }, [['caja', 'bloque', [0.5, 0.5, 0.5], [0, 0.25, 0]]]);
  B('bloque-luz', 'Bloque luminoso', { bloque: ['#fff3a0', 'neon'] }, [['suave', 'bloque', [0.4, 0.4, 0.4], [0, 0.2, 0], null, 0.03]], { luz: { p: [0, 0.2, 0], c: '#fff0a0', i: 0.6, d: 5 } });
  B('muro', 'Pared divisoria', { pared: ['#e8d6ff', 'liso'], zocalo: [ROSA, 'liso'] }, [['caja', 'pared', [2, 2.8, 0.14], [0, 1.4, 0]], ['caja', 'zocalo', [2.004, 0.24, 0.18], [0, 0.12, 0]]], { muro: 1 });
  B('medio-muro', 'Medio muro', { pared: ['#e8d6ff', 'liso'], borde: [BL, 'madera'] }, [['caja', 'pared', [2, 1, 0.14], [0, 0.5, 0]], ['caja', 'borde', [2.06, 0.05, 0.22], [0, 1.02, 0]]]);
  B('muro-puerta', 'Pared con hueco', { pared: ['#e8d6ff', 'liso'], marco: [BL, 'madera'] }, [['caja', 'pared', [0.45, 2.8, 0.14], [-0.775, 1.4, 0]], ['caja', 'pared', [0.45, 2.8, 0.14], [0.775, 1.4, 0]], ['caja', 'pared', [1.1, 0.6, 0.14], [0, 2.5, 0]], ['caja', 'marco', [0.08, 2.2, 0.2], [-0.55, 1.1, 0]], ['caja', 'marco', [0.08, 2.2, 0.2], [0.55, 1.1, 0]], ['caja', 'marco', [1.18, 0.08, 0.2], [0, 2.2, 0]]], { huecos: 1, muro: 1 });
  B('muro-ventana', 'Pared con ventana', { pared: ['#e8d6ff', 'liso'], marco: [BL, 'madera'], vidrio: ['#cfeeff', 'vidrio'] }, [['caja', 'pared', [0.4, 2.8, 0.14], [-0.8, 1.4, 0]], ['caja', 'pared', [0.4, 2.8, 0.14], [0.8, 1.4, 0]], ['caja', 'pared', [1.2, 0.9, 0.14], [0, 0.45, 0]], ['caja', 'pared', [1.2, 0.7, 0.14], [0, 2.45, 0]], ['marco', 'marco', [1.26, 1.26, 0.2], [0, 1.5, 0], null, 0.08], ['caja', 'marco', [0.05, 1.2, 0.08], [0, 1.5, 0]], ['caja', 'vidrio', [1.12, 1.12, 0.02], [0, 1.5, 0]]], { huecos: 1, muro: 1 });
  B('puerta', 'Puerta que se abre', { marco: [BL, 'madera'], hoja: ['#ff8fc8', 'madera'], pomo: ['#ffd54a', 'metal'] }, [['caja', 'marco', [0.09, 2.2, 0.18], [-0.52, 1.1, 0]], ['caja', 'marco', [0.09, 2.2, 0.18], [0.52, 1.1, 0]], ['caja', 'marco', [1.13, 0.09, 0.18], [0, 2.22, 0]], ['caja', 'hoja', [0.94, 2.15, 0.05], [0, 1.085, 0]], ['suave', 'hoja', [0.68, 0.76, 0.075], [0, 1.6, 0], null, 0.02], ['suave', 'hoja', [0.68, 0.76, 0.075], [0, 0.62, 0], null, 0.02], ['bola', 'pomo', [0.08, 0.08, 0.17], [0.37, 1.05, 0]]], { huecos: 1, hoja: { sl: ['hoja', 'pomo'], eje: [-0.47, 0, 0] } });
  B('ventana', 'Ventana de pared', { marco: [BL, 'madera'], cielo: ['#a8dcff', 'neon'] }, [['marco', 'marco', [1.2, 1.2, 0.09], [0, 0.6, 0.045], null, 0.09], ['caja', 'cielo', [1.06, 1.06, 0.02], [0, 0.6, 0.02]], ['caja', 'marco', [0.05, 1.1, 0.06], [0, 0.6, 0.04]], ['caja', 'marco', [1.1, 0.05, 0.06], [0, 0.6, 0.04]], ['suave', 'marco', [1.36, 0.07, 0.2], [0, 0.02, 0.1]]], { donde: 'pared', col: 0 });
  B('escalera', 'Escalera', { escalon: [MAD, 'madera'] }, [['escalera', 'escalon', [1, 1.5, 1.8], [0, 0.75, 0], null, 6]], { escalones: 6 });
  B('piso-pieza', 'Piso (losa)', { piso: ['#e7c6a0', 'parquet'] }, [['caja', 'piso', [2, 0.04, 2], [0, 0.02, 0]]], { col: 0 });
  B('techo', 'Techo', { techo: [BL, 'liso'] }, [['caja', 'techo', [3, 0.1, 3], [0, 0.05, 0]]], { muro: 1 });
  B('techo-inclinado', 'Techo inclinado', { teja: ['#b98cff', 'tablas'] }, [['caja', 'teja', [2, 0.1, 2], [0, 0.72, 0], [35, 0, 0]]], { muro: 1 });
  B('columna', 'Columna', { columna: [BL, 'marmol'] }, [['cil', 'columna', [0.26, 2.6, 0.26], [0, 1.4, 0], null, 0.85], ['suave', 'columna', [0.42, 0.12, 0.42], [0, 0.06, 0]], ['suave', 'columna', [0.42, 0.12, 0.42], [0, 2.74, 0]]]);

  // Muebles completos en tamaño de casa de muñecas
  ['mesa', 'silla', 'sofa', 'cama', 'estante', 'ropero', 'refri', 'estufa', 'tina', 'mesa-redonda', 'lampara-pie', 'planta-monstera', 'arbolito', 'piano'].forEach(t => C.mini(t, 0.12));

  // Uno de sus dibujos (los que hizo en el Estudio de Pintura) dentro de un marco
  C.dibujo = (g, i, tam, y, z) => {
    const D = Save.data.ep1.drawings || [], d = i === 0 ? D[0] || D[2] || Save.data.ep1.drawing : D[i];
    if (d) { const tx = C._dib && C._dib[d.length + ':' + i] || G.imageTex(d); tx._keep = true; (C._dib || (C._dib = {}))[d.length + ':' + i] = tx; const m = new THREE.Mesh(new THREE.PlaneGeometry(tam, tam), new THREE.MeshBasicMaterial({ map: tx })); m.position.set(0, y, z); g.add(m); }
    else { const s = G.emojiSprite('🎨', tam * 0.65); s.position.set(0, y, z + 0.03); g.add(s); }
  };
  C.entrada = id => C.orden.find(e => e.id === id);
})();
