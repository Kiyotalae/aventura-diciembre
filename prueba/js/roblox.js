'use strict';
/* =====================================================================
   AVATAR REAL DE ROBLOX — sin iniciar sesión.
   Cada vez que abre el juego se descargan sus miniaturas públicas
   (cuerpo completo y, si responde, retrato). Como Roblox no deja usarlas
   directo desde una web, pasan por dos proxies configurables en config.js:
     · ROBLOX_PROXY → las APIs (colores del cuerpo y direcciones de imagen)
     · IMG_PROXY    → las imágenes PNG, con permiso para leerlas y usarlas en 3D
   De la imagen se saca sola: dónde está la cabeza, el torso y los pies,
   y los colores reales de pelo, gorro, ropa y piernas.
   ===================================================================== */
const Roblox = {
  KEY: 'roblox_look_v2',
  look: { skin: '#ffd9bf', hair: '#5a2d0c', top: '#5a2d0c', shirt: '#ff6fb5', pants: '#7a6cff' },
  full: null, head: null, fullCors: false, headCors: false, fullUrl: '', headUrl: '', live: false, subs: [],
  // Recuadros (en fracciones de la imagen) por defecto; analyze() los ajusta a su pose real
  box: { x0: 0.2, y0: 0.05, x1: 0.8, y1: 0.97, cx: 0.5 },
  hbox: { x: 0.33, y: 0.05, w: 0.34, h: 0.3 },
  tbox: { x: 0.38, y: 0.36, w: 0.24, h: 0.24 },

  num(k) { const n = parseInt(String(this.look[k]).replace('#', ''), 16); return isNaN(n) ? 0xffffff : n; },
  onChange(fn) { this.subs.push(fn); },
  emit() { this.subs.forEach(f => { try { f(); } catch (e) { console.warn(e); } }); },
  wait(ms) { return new Promise(r => setTimeout(r, ms)); },

  init() {
    const R = CONFIG.AVATAR_RESPALDO || {};
    this.look = { skin: R.piel || '#ffd9bf', hair: R.pelo || '#5a2d0c', top: R.pelo || '#5a2d0c', shirt: R.camisa || '#ff6fb5', pants: R.pantalon || '#7a6cff' };
    try {
      const c = JSON.parse(localStorage.getItem(this.KEY) || 'null');
      if (c && c.id === String(CONFIG.ROBLOX_USER_ID)) { Object.assign(this.look, c.look); this.setImages(c.fullUrl, c.headUrl); }
    } catch (e) { }
    this.refresh();
  },
  async api(sub, path) {
    for (let i = 0; i < 4; i++) {
      try { const r = await fetch(`https://${sub}.${CONFIG.ROBLOX_PROXY}${path}`); if (r.ok) return await r.json(); } catch (e) { }
      await this.wait(900 * (i + 1));
    }
    return null;
  },
  async thumb(kind, size) {
    for (let i = 0; i < 3; i++) {
      const j = await this.api('thumbnails', `/v1/users/${kind}?userIds=${encodeURIComponent(CONFIG.ROBLOX_USER_ID)}&size=${size}&format=Png&isCircular=false`);
      const d = j && j.data && j.data[0];
      if (d && d.state === 'Completed' && d.imageUrl) return d.imageUrl;
      if (!j) return '';
      await this.wait(1500);
    }
    return '';
  },
  // Carga una imagen probando: proxy de imágenes (legible) → directa legible → directa solo para mostrar
  loadImg(url) {
    return new Promise(res => {
      if (!url) return res(null);
      const P = CONFIG.IMG_PROXY, tries = [];
      if (P) tries.push([P + encodeURIComponent(url), true]);
      tries.push([url, true], [url, false]);
      const next = () => {
        const t = tries.shift(); if (!t) return res(null);
        const im = new Image(); if (t[1]) im.crossOrigin = 'anonymous';
        im.onload = () => res({ img: im, cors: t[1], src: t[0] }); im.onerror = next; im.src = t[0];
      };
      next();
    });
  },
  async setImages(fullUrl, headUrl) {
    const [f, h] = await Promise.all([this.loadImg(fullUrl), this.loadImg(headUrl)]);
    if (f) { this.full = f.img; this.fullCors = f.cors; this.fullUrl = fullUrl; if (f.cors) this.analyze(f.img); }
    if (h) { this.head = h.img; this.headCors = h.cors; this.headUrl = headUrl; }
    if (f || h) {
      const chip = $('#avatar-chip');
      try {
        const c = document.createElement('canvas'); c.width = c.height = 96;
        this.drawHead(c.getContext('2d'), 48, 48, 92, 0); chip.src = c.toDataURL('image/png');
      } catch (e) { chip.src = h ? h.src : f.src; }
      chip.style.display = 'block';
    }
    this.emit();
    return !!(f || h);
  },
  // Localiza figura, cabeza, torso y pies en la miniatura, y lee sus colores reales
  analyze(img) {
    try {
      const N = 120, c = document.createElement('canvas'); c.width = c.height = N;
      const x = c.getContext('2d'); x.drawImage(img, 0, 0, N, N);
      const d = x.getImageData(0, 0, N, N).data, on = (px, py) => d[(py * N + px) * 4 + 3] > 120;
      const rows = [];
      let top = -1, bot = -1, left = N, right = 0;
      for (let y = 0; y < N; y++) {
        let a = -1, b = -1, n = 0, sx = 0;
        for (let px = 0; px < N; px++) if (on(px, y)) { if (a < 0) a = px; b = px; n++; sx += px; }
        rows.push({ a, b, n, sx });
        if (n > 1) { if (top < 0) top = y; bot = y; left = Math.min(left, a); right = Math.max(right, b); }
      }
      if (top < 0 || bot - top < 20) return false;
      const H = bot - top + 1, headH = Math.round(H * 0.31);
      const centroid = (y0, y1) => { let n = 0, s = 0; for (let y = Math.max(0, y0); y <= Math.min(N - 1, y1); y++) { n += rows[y].n; s += rows[y].sx; } return n ? s / n : N / 2; };
      const avg = (x0, y0, x1, y1) => {
        let r = 0, g = 0, b = 0, n = 0;
        for (let y = Math.max(0, Math.round(y0)); y <= Math.min(N - 1, Math.round(y1)); y++)
          for (let px = Math.max(0, Math.round(x0)); px <= Math.min(N - 1, Math.round(x1)); px++) {
            const i = (y * N + px) * 4; if (d[i + 3] > 200) { r += d[i]; g += d[i + 1]; b += d[i + 2]; n++; }
          }
        return n < 4 ? null : '#' + [r, g, b].map(v => Math.round(v / n).toString(16).padStart(2, '0')).join('');
      };
      const cxh = centroid(top + Math.round(headH * 0.35), top + headH);
      this.hbox = { x: clamp((cxh - headH * 0.58) / N, 0, 1), y: clamp((top - 1) / N, 0, 1), w: headH * 1.16 / N, h: headH * 1.12 / N };
      const ty0 = top + headH, th = Math.round(H * 0.27), cxt = centroid(ty0 + Math.round(th * 0.3), ty0 + th);
      this.tbox = { x: clamp((cxt - th * 0.3) / N, 0, 1), y: ty0 / N, w: th * 0.84 / N, h: th / N };
      this.box = { x0: left / N, y0: top / N, x1: (right + 1) / N, y1: (bot + 1) / N, cx: centroid(bot - Math.round(H * 0.1), bot) / N };
      // Colores: gorro/copete (arriba), pelo (lateral a la altura de la barbilla), ropa (torso) y piernas
      const cap = avg(cxh - headH * 0.2, top + 1, cxh + headH * 0.2, top + headH * 0.16);
      let hr = 0, hg = 0, hb = 0, hn = 0;
      for (let y = top + Math.round(headH * 0.8); y <= top + Math.round(headH * 1.05); y++) {
        const R = rows[y]; if (!R || R.n < 3) continue;
        for (let px = R.a; px <= R.a + Math.max(1, Math.round((R.b - R.a) * 0.2)); px++) { const i = (y * N + px) * 4; if (d[i + 3] > 200) { hr += d[i]; hg += d[i + 1]; hb += d[i + 2]; hn++; } }
      }
      const shirt = avg(cxt, ty0 + th * 0.35, cxt + th * 0.32, ty0 + th * 0.8), legs = avg(left, top + H * 0.84, right, top + H * 0.93);
      if (cap) this.look.top = cap;
      if (hn > 3) this.look.hair = '#' + [hr, hg, hb].map(v => Math.round(v / hn).toString(16).padStart(2, '0')).join('');
      if (shirt) this.look.shirt = shirt;
      if (legs) this.look.pants = legs;
      return true;
    } catch (e) { return false; }
  },
  async refresh() {
    const id = String(CONFIG.ROBLOX_USER_ID || '');
    if (!id || !CONFIG.ROBLOX_PROXY) return;
    const av = await this.api('avatar', `/v2/avatar/users/${encodeURIComponent(id)}/avatar`);
    if (av && av.bodyColor3s) { this.look.skin = '#' + av.bodyColor3s.headColor3; this.live = true; this.emit(); }
    const fullUrl = await this.thumb('avatar', '720x720'), headUrl = await this.thumb('avatar-headshot', '420x420');
    if (fullUrl || headUrl) await this.setImages(fullUrl || this.fullUrl, headUrl || this.headUrl);
    try { localStorage.setItem(this.KEY, JSON.stringify({ id, look: this.look, fullUrl: this.fullUrl, headUrl: this.headUrl })); } catch (e) { }
  },

  /* ---------------------------------------------------------- dibujo 2D */
  headSrc() {
    if (this.head) return { img: this.head, sx: 0, sy: 0, sw: this.head.naturalWidth || this.head.width, sh: this.head.naturalHeight || this.head.height };
    if (this.full) { const W = this.full.naturalWidth || this.full.width, Hh = this.full.naturalHeight || this.full.height, b = this.hbox; return { img: this.full, sx: b.x * W, sy: b.y * Hh, sw: b.w * W, sh: b.h * Hh }; }
    return null;
  },
  // Su cabeza real (con su pelo y accesorios), centrada en (cx,cy)
  drawHead(x, cx, cy, size, rot) {
    const s = this.headSrc(), L = this.look;
    x.save(); x.translate(cx, cy); if (rot) x.rotate(rot);
    if (s) {
      const h = size * s.sh / s.sw;
      x.beginPath(); x.ellipse(0, 0, size * 0.5, h * 0.5, 0, 0, 7); x.clip();
      x.drawImage(s.img, s.sx, s.sy, s.sw, s.sh, -size / 2, -h / 2, size, h);
    } else {
      const u = size / 56;
      x.fillStyle = L.hair; x.fillRect(-22 * u, -24 * u, 44 * u, 48 * u); x.fillStyle = L.skin; x.fillRect(-16 * u, -14 * u, 32 * u, 32 * u);
      x.fillStyle = '#2a1a1a'; x.fillRect(-9 * u, -2 * u, 5 * u, 7 * u); x.fillRect(4 * u, -2 * u, 5 * u, 7 * u); x.fillStyle = '#d94a6a'; x.fillRect(-5 * u, 10 * u, 10 * u, 2 * u);
    }
    x.restore();
  },
  // Su cabeza vista por detrás: melena de su color y copete/gorro
  drawHeadBack(x, cx, cy, size, rot) {
    const L = this.look;
    x.save(); x.translate(cx, cy); if (rot) x.rotate(rot);
    x.fillStyle = L.hair; x.beginPath(); x.ellipse(0, 2, size * 0.43, size * 0.47, 0, 0, 7); x.fill();
    x.fillStyle = L.top; x.beginPath(); x.ellipse(0, -size * 0.2, size * 0.45, size * 0.3, 0, Math.PI, Math.PI * 2); x.fill();
    x.strokeStyle = 'rgba(0,0,0,0.13)'; x.lineWidth = 1.5;
    [-0.2, 0, 0.2].forEach(k => { x.beginPath(); x.moveTo(size * k, -size * 0.05); x.quadraticCurveTo(size * k * 1.3, size * 0.2, size * k * 1.1, size * 0.45); x.stroke(); });
    x.restore();
  },
  // Su avatar completo tal como sale en su perfil, de pie sobre (px,py) con la altura indicada
  drawFull(x, px, py, hgt, flip, rot) {
    const im = this.full, b = this.box, D = hgt / (b.y1 - b.y0);
    x.save(); x.translate(px, py); if (rot) x.rotate(rot); x.scale(flip || 1, 1);
    x.drawImage(im, -b.cx * D, -b.y1 * D, D, D);
    x.restore();
  },

  /* -------------------------------------------------------- texturas 3D */
  tex(kind) {
    if (!this.full || !this.fullCors) return null;
    try {
      const c = document.createElement('canvas'); c.width = c.height = 256;
      const x = c.getContext('2d'), W = this.full.naturalWidth, Hh = this.full.naturalHeight;
      if (kind === 'head') {
        if (this.head && !this.headCors) { const b = this.hbox; x.beginPath(); x.ellipse(128, 128, 126, 126, 0, 0, 7); x.clip(); x.drawImage(this.full, b.x * W, b.y * Hh, b.w * W, b.h * Hh, 0, 0, 256, 256); }
        else this.drawHead(x, 128, 128, 252, 0);
      } else {
        const b = this.tbox; x.fillStyle = this.look.shirt; x.fillRect(0, 0, 256, 256);
        x.drawImage(this.full, b.x * W, b.y * Hh, b.w * W, b.h * Hh, 0, 0, 256, 256);
      }
      c.toDataURL();   // si la imagen no es legible esto lanza y se usa el color liso
      return new THREE.CanvasTexture(c);
    } catch (e) { return null; }
  }
};

/* =====================================================================
   MODELO 3D REAL DE SU AVATAR (OBJ + MTL + texturas de Roblox).
   El mismo modelo se usa en el mundo 3D (lobby, cacería, final) y se
   renderiza en vivo dentro del Cuarto 2D, girándolo según la pose.
   ===================================================================== */
const Avatar3D = {
  ready: false, failed: false, tpl: null, H: 1.95, subs: [], r2: null,
  onReady(fn) { this.subs.push(fn); },
  // Roblox reparte cada archivo en t0…t7.rbxcdn.com según su hash
  cdn(hash) { let s = 31; for (let i = 0; i < hash.length; i++) s ^= hash.charCodeAt(i); return `https://t${s % 8}.rbxcdn.com/${hash}`; },
  async text(url) { const r = await fetch(url); if (!r.ok) throw new Error(url + ' → ' + r.status); return r.text(); },
  img(url) { return new Promise(res => { const im = new Image(); im.crossOrigin = 'anonymous'; im.onload = () => res(im); im.onerror = () => res(null); im.src = url; }); },

  async load() {
    const M = CONFIG.AVATAR_MODELO;
    try {
      if (!M || !THREE.OBJLoader || !THREE.MTLLoader) throw new Error('faltan los cargadores OBJ/MTL');
      let mtl, obj, texUrl;
      try {            // 1) copia local
        mtl = await this.text(M.local + 'avatar.mtl'); if (mtl.indexOf('newmtl') < 0) throw new Error('mtl local inválido');
        obj = await this.text(M.local + 'avatar.obj'); texUrl = h => M.local + h + '.png';
      } catch (e) {    // 2) directo de rbxcdn
        mtl = await this.text(this.cdn(M.mtl)); obj = await this.text(this.cdn(M.obj)); texUrl = h => this.cdn(h);
      }
      // Cada hash de textura del .mtl se cambia por su dirección completa; fuera map_d y d (transparencias rotas)
      const hashes = [...new Set((mtl.match(/^\s*map_Kd\s+(\S+)/gim) || []).map(l => l.trim().split(/\s+/)[1]))];
      hashes.forEach(h => { mtl = mtl.split(h).join(texUrl(h)); });
      mtl = mtl.split('\n').filter(l => !/^\s*(map_d|d)\s/i.test(l)).join('\n');
      const loader = new THREE.MTLLoader(); loader.setCrossOrigin('anonymous');
      const mats = loader.parse(mtl, ''); mats.preload();
      const o = new THREE.OBJLoader().setMaterials(mats).parse(obj);

      // Materiales opacos, de doble cara y sin teñir. La textura de Roblox va "encima" del color del
      // cuerpo, así que se funde con ese color en un lienzo para que la piel no salga negra.
      const jobs = [];
      Object.keys(mats.materialsInfo).forEach(name => {
        const info = mats.materialsInfo[name], mt = mats.materials[name]; if (!mt) return;
        const kd = (info.kd || [1, 1, 1]).map(v => Math.round(clamp(v, 0, 1) * 255));
        mt.transparent = false; mt.opacity = 1; mt.depthWrite = true; mt.side = THREE.DoubleSide; mt.alphaTest = 0;
        mt.color.setHex(0xffffff); if (mt.specular) mt.specular.setHex(0x111111); mt.shininess = 6;
        if (info.map_kd) jobs.push(this.img(info.map_kd).then(im => {
          if (!im) { mt.color.setRGB(kd[0] / 255, kd[1] / 255, kd[2] / 255); mt.map = null; mt.needsUpdate = true; return; }
          const c = document.createElement('canvas'); c.width = im.naturalWidth; c.height = im.naturalHeight;
          const x = c.getContext('2d'); x.fillStyle = `rgb(${kd[0]},${kd[1]},${kd[2]})`; x.fillRect(0, 0, c.width, c.height); x.drawImage(im, 0, 0);
          const t = new THREE.CanvasTexture(c); t._keep = true; mt.map = t; mt.needsUpdate = true;
        }));
      });
      // Centrado: en el OBJ de Roblox la altura va de ~100 a ~105; se restan el centro en X/Z y el mínimo en Y
      // para que los pies pisen y = 0, y se gira media vuelta para que mire hacia adelante.
      const box = new THREE.Box3().setFromObject(o), c = box.getCenter(new V3()), h = box.max.y - box.min.y;
      this.rigged = this.rig(o, box);
      o.position.set(-c.x, -box.min.y, -c.z);
      const turn = new THREE.Group(); turn.add(o); turn.rotation.y = Math.PI;
      const root = new THREE.Group(); root.add(turn); root.scale.setScalar(this.H / h);
      await Promise.all(jobs);
      this.tpl = root; this.ready = true;
      this.subs.forEach(f => { try { f(); } catch (e) { console.warn(e); } });
    } catch (e) { this.failed = true; console.warn('[avatar 3D] No se pudo cargar el modelo:', e); }
  },
  make() { return this.tpl.clone(); },

  /* Articulación: el OBJ trae las 15 piezas del cuerpo por separado (Player1…15) en pose neutra.
     Se reconocen por su posición (brazos a los lados, piernas abajo, cabeza arriba) y se cuelgan de
     pivotes en hombros, codos, caderas, rodillas y cuello. Pelo y gorro siguen a la cabeza. */
  JOINTS: ['armA', 'armA2', 'armB', 'armB2', 'legA', 'legA2', 'legB', 'legB2', 'head'],
  rig(o, box) {
    try {
      const h = box.max.y - box.min.y, c = box.getCenter(new V3()), P = [];
      o.children.forEach(m => {
        if (!m.isMesh) return; m.geometry.computeBoundingBox(); const b = m.geometry.boundingBox;
        if (/^Player/i.test(m.name)) P.push({ m, b, cx: ((b.min.x + b.max.x) / 2 - c.x) / h, cy: ((b.min.y + b.max.y) / 2 - box.min.y) / h });
      });
      const legs = P.filter(p => p.cy < 0.33), arms = P.filter(p => p.cy >= 0.33 && Math.abs(p.cx) > 0.1);
      const mid = P.filter(p => p.cy >= 0.33 && Math.abs(p.cx) <= 0.1).sort((a, b) => a.cy - b.cy);
      const side = (arr, s) => arr.filter(p => (p.cx >= 0 ? 1 : -1) === s).sort((a, b) => b.cy - a.cy);   // de arriba abajo
      const sets = { armA: side(arms, 1), armB: side(arms, -1), legA: side(legs, 1), legB: side(legs, -1) };
      if (Object.keys(sets).some(k => sets[k].length !== 3) || mid.length < 2) return false;
      const zero = new V3(), mx = b => (b.min.x + b.max.x) / 2, mz = b => (b.min.z + b.max.z) / 2;
      const piv = (name, pos, parent, ppos) => { const g = new THREE.Group(); g.name = name; g.position.copy(pos).sub(ppos || zero); parent.add(g); return g; };
      this.huesos = {};
      const hang = (m, pos, g) => { m.position.copy(pos).multiplyScalar(-1); g.add(m); };
      Object.keys(sets).forEach(k => {
        const u = sets[k][0], l = sets[k][1], e = sets[k][2], arm = k[0] === 'a', s = u.cx >= 0 ? 1 : -1;
        const top = new V3(arm ? (s > 0 ? u.b.min.x : u.b.max.x) + s * 0.02 * h : mx(u.b), u.b.max.y - 0.02 * h, mz(u.b));
        const mid2 = new V3(arm ? ((s > 0 ? u.b.max.x : u.b.min.x) + (s > 0 ? l.b.min.x : l.b.max.x)) / 2 : mx(l.b), (u.b.min.y + l.b.max.y) / 2, mz(l.b));
        const g1 = piv(k, top, o), g2 = piv(k + '2', mid2, g1, top);
        if (arm) this.huesos[k] = { S: top, E: mid2, H: e.b.getCenter(new V3()) };      // hombro, codo y mano (para alcanzar un punto)
        hang(u.m, top, g1); hang(l.m, mid2, g2); hang(e.m, mid2, g2);
      });
      const hd = mid[mid.length - 1], neck = new V3(mx(hd.b), hd.b.min.y + 0.02 * h, mz(hd.b)), gh = piv('head', neck, o);
      hang(hd.m, neck, gh);
      o.children.slice().forEach(m => { if (m.isMesh && !/^Player/i.test(m.name)) hang(m, neck, gh); });
      // Flexión de cintura independiente de las piernas, neutra fuera de casa.
      const waist = piv('cintura', new V3(0, box.min.y + .43 * h, 0), o);
      this.cintura = waist.position.clone();
      o.children.slice().forEach(m => { if (m !== waist && !/^leg/.test(m.name)) { m.position.sub(waist.position); waist.add(m); } });
      return true;
    } catch (e) { console.warn('[avatar 3D] sin articulación:', e); return false; }
  },
  // Coloca las articulaciones. Cada valor es un giro en radianes: armA = hombro adelante/atrás, armAz = hacia
  // afuera/arriba, armA2 = codo… Lo que no se indique vuelve a su posición neutra.
  // suave < 1: en vez de brincar a la pose, se acerca a ella (para pasar de un estado a otro sin tirones).
  pose(model, p, suave) {
    if (!this.rigged || !model) return;
    let j = model.userData.j;
    if (!j) { j = model.userData.j = {}; this.JOINTS.forEach(n => { j[n] = model.getObjectByName(n); }); }
    p = p || {};
    if (!j.cintura) j.cintura = model.getObjectByName('cintura');
    if (j.cintura) j.cintura.rotation.x = -(p.inclina || 0);
    const e = this._e || (this._e = new THREE.Euler()), q = this._q || (this._q = new THREE.Quaternion());
    this.JOINTS.forEach(n => {
      const g = j[n]; if (!g) return;
      if (p[n + 'q']) q.copy(p[n + 'q']); else q.setFromEuler(e.set(p[n] || 0, p[n + 'y'] || 0, p[n + 'z'] || 0));
      if (suave != null && suave < 1) g.quaternion.slerp(q, suave); else g.quaternion.copy(q);
    });
  },
  // Lleva la mano de un brazo a un punto EXACTO, doblando el codo lo necesario (así la mano nunca queda lejos
  // de lo que agarra). Medidas en metros del modelo de pie mirando a +Z: x a los lados (armA = -x, armB = +x),
  // y altura, z al frente. polo = hacia dónde apunta el codo. Escribe el resultado en la pose p.
  alcanza(p, k, meta, polo) {
    const B = this.huesos && this.huesos[k]; if (!B || !this.tpl) return p;
    const s = this.tpl.scale.x, o = this.tpl.children[0].children[0].position;
    const T = new V3(-meta[0] / s - o.x, meta[1] / s - o.y, -meta[2] / s - o.z);
    if (p.inclina && this.cintura) T.sub(this.cintura).applyAxisAngle(new V3(1,0,0), p.inclina).add(this.cintura);
    const D = T.sub(B.S);
    const u = B.E.clone().sub(B.S), l = B.H.clone().sub(B.E), X = new V3(1, 0, 0), v = new V3();
    const en = a => v.copy(l).applyAxisAngle(X, a).add(u).length();
    let a0 = 0, a1 = 2.5; const d = D.length();
    if (d >= en(0)) a1 = 0; else for (let i = 0; i < 18; i++) { const m = (a0 + a1) / 2; if (en(m) > d) a0 = m; else a1 = m; }
    en(a1);
    const q2=new THREE.Quaternion().setFromAxisAngle(X,a1);
    if(p.inclina && d<v.length()-1e-5){
      // Al recoger la hoja el antebrazo se pliega también hacia dentro. La longitud
      // de cada hueso se conserva incluso en la esquina más cercana a la muñeca.
      const w=l.clone().applyQuaternion(q2),eje=w.clone().cross(u).negate().normalize();
      const ang=Math.acos(clamp((d*d-u.lengthSq()-l.lengthSq())/(2*u.length()*l.length()),-1,1));
      q2.premultiply(new THREE.Quaternion().setFromAxisAngle(eje,ang-w.angleTo(u)));
      v.copy(l).applyQuaternion(q2).add(u);
    }
    const dir = D.clone().normalize(), q1 = new THREE.Quaternion().setFromUnitVectors(v.clone().normalize(), dir);
    // Gira el brazo sobre la línea hombro-mano hasta que el codo apunte al polo
    const P = new V3(-(polo || [0, -1, 0])[0], (polo || [0, -1, 0])[1], -(polo || [0, -1, 0])[2]); P.addScaledVector(dir, -P.dot(dir));
    const c = u.clone().applyQuaternion(q1); c.addScaledVector(dir, -c.dot(dir));
    if (P.lengthSq() > 1e-4 && c.lengthSq() > 1e-6) {
      P.normalize(); c.normalize(); const ang = Math.atan2(new V3().crossVectors(c, P).dot(dir), c.dot(P));
      q1.premultiply(new THREE.Quaternion().setFromAxisAngle(dir, ang));
    }
    p[k + 'q'] = q1; p[k + '2q'] = q2;
    return p;
  },

  // Render en vivo para el Cuarto 2D: un mini-escenario propio con cámara ortográfica y fondo transparente
  setup2D() {
    const cv = this.cv = document.createElement('canvas'); cv.width = cv.height = 400;
    this.r2 = new THREE.WebGLRenderer({ canvas: cv, alpha: true, antialias: true }); this.r2.setClearColor(0x000000, 0);
    this.sc = new THREE.Scene();
    this.sc.add(new THREE.HemisphereLight(0xffffff, 0x9988bb, 1.0));
    const d = new THREE.DirectionalLight(0xffffff, 0.45); d.position.set(2, 5, 8); this.sc.add(d);
    this.m2 = this.make(); this.sc.add(this.m2);
    const V = this.H * 0.65;
    this.cam2 = new THREE.OrthographicCamera(-V, V, V, -V, 0.1, 50);
    this.cam2.position.set(0, this.H * 0.6, 12); this.cam2.lookAt(0, this.H * 0.6, 0);
    // Teléfono de verdad: va en la mano del modelo, no dibujado aparte
    const t = this.tel = new THREE.Group(), pant = this.telPant = new THREE.MeshBasicMaterial({ color: 0xc8efff });
    t.add(new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.3, 0.025), new THREE.MeshLambertMaterial({ color: 0xff8fc8 })));
    const sc = new THREE.Mesh(new THREE.PlaneGeometry(0.145, 0.265), pant); sc.position.z = 0.014; t.add(sc);
    const ln = this.telLinea = new THREE.Mesh(new THREE.PlaneGeometry(0.145, 0.05), new THREE.MeshBasicMaterial({ color: 0x6fc3ff })); ln.position.z = 0.016; t.add(ln);
    const cam = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.05, 0.012), new THREE.MeshLambertMaterial({ color: 0x55557a })); cam.position.set(-0.045, 0.105, -0.016); t.add(cam);
    t.scale.setScalar(1.25); t.visible = false; this.telG = new THREE.Group(); this.telG.add(t); this.sc.add(this.telG);
  },
  // Dónde cae en el lienzo un punto del modelo (para pegarle algo a la mano: brocha, brillo del teléfono…)
  punto(px, py, hgt, yaw, p) { const k = hgt / this.H; return { x: px + (p[0] * Math.cos(yaw) + p[2] * Math.sin(yaw)) * k, y: py - p[1] * k }; },
  // Dibuja el modelo en un lienzo 2D con los pies en (px,py) y la altura indicada. yaw 0 = de frente, π = de espaldas.
  blit(x, px, py, hgt, yaw, tilt, pose) {
    if (!this.r2) this.setup2D();
    this.pose(this.m2, pose);
    const tel = pose && pose.tel; this.tel.visible = !!tel; this.telG.rotation.y = yaw || 0;
    if (tel) {                       // tel: { en: [x,y,z], ve: [x,y,z] hacia dónde mira la pantalla, t }
      this.tel.position.fromArray(tel.en); this.tel.rotation.set(0, 0, 0);
      this.tel.quaternion.setFromRotationMatrix(new THREE.Matrix4().lookAt(new V3().fromArray(tel.ve), this.tel.position, new V3().fromArray(tel.arriba || [0, 1, 0])));
      this.telLinea.position.y = 0.1 - ((tel.t || 0) * 0.16 % 0.2);
    }
    this.m2.rotation.y = yaw || 0; this.r2.render(this.sc, this.cam2);
    const D = hgt * 1.3;
    x.save(); x.translate(px, py); if (tilt) x.rotate(tilt);
    x.drawImage(this.cv, -D / 2, -D * (1.25 / 1.3), D, D);
    x.restore();
  }
};
