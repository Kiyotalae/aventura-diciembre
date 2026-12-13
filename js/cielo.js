'use strict';
/* =====================================================================
   SEGUNDO LUGAR (arriba de la nube)
   Fase 1 · Lluvia de cartas en 1ª persona: sus manos 3D atrapan la carta.
   Fase 2 · El Vacío en 3ª persona: su avatar flota en gravedad cero y
            [ ????? ] le habla y reacciona a lo que escribe.
   Fase 3 · El Muro: las páginas vuelan y forman una muralla infinita con
            rayos azules; pregunta final con dos caminos.
   Fase 4 · El Muro se abre, avanza hacia la figura… y cae de vuelta al Lobby.
   Todo el contenido se edita en js/config.js.
   ===================================================================== */

Sfx.boom = function () {
  if (!this.ctx) return; const t = this.now();
  this.tone(58, 3.2, 'sine', 0.55, t, null, 24); this.tone(116, 1.6, 'triangle', 0.18, t, null, 40);
  this.noise(2.6, 0.22, t, 180, 'lowpass'); this.tone(1800, 1.4, 'sine', 0.035, t + 0.1, null, 220);
};
Sfx.sys = function () { const t = this.now(); this.tone(1320, 0.16, 'sine', 0.1, t); this.tone(1760, 0.3, 'sine', 0.08, t + 0.09); };
Sfx.paper = function () { this.noise(0.14, 0.12, 0, 2600, 'bandpass'); };
Sfx.thud = function (big) { const t = this.now(); this.tone(big ? 70 : 90, 0.5, 'sine', 0.7, t, null, 30); this.noise(big ? 0.5 : 0.22, big ? 0.5 : 0.3, t, big ? 900 : 400, 'lowpass'); };
Sfx.zap = function () { this.noise(0.25, 0.16, 0, 3800, 'highpass'); this.tone(1900, 0.2, 'sawtooth', 0.04, 0, null, 300); };

const Cielo = {
  PAPEL: { crema: ['#fff6e0', '#e8a23c'], rosa: ['#ffe3ee', '#ff6fa8'], kraft: ['#e9d3ab', '#9a6a3a'], cielo: ['#e3f1ff', '#4d9bf0'], lila: ['#efe4ff', '#9a6cff'] },
  cv: null, ctx: null, ready: false, timers: [], pageTex: null,
  phase: 'cards', t: 0, admin: false, seenVoid: false,
  // fase 1
  yaw: 0, pitch: 0.3, cards: [], art: [], tex: [], read: 0, held: null, hc: null, hands: [], zoom: 1, pan: { x: 0, y: 0 }, ptrs: {}, pinch: null,
  // fases 2-4
  av: null, avZ: 0, camP: null, camL: null, shake: 0, veil: 0, veilTo: 0, veilCol: '0,0,0', dust: [], wall: [], rise: [], step: 0, cancelType: null,
  pages: [], back: [], big: null, bigK: 0, wallT: -1, openT: -1, storm: 0, bolts: [], boltT: 0, ono: [], swirl: [], fails: 0, adv: false, fig: null, flash: 0, ended: false,

  /* ====================================================== ciclo general */
  init() {
    this.ready = true;
    const cv = this.cv = $('#fp-canvas'); this.ctx = cv.getContext('2d');
    cv.addEventListener('pointerdown', e => {
      e.preventDefault(); Sfx.init();
      try { cv.setPointerCapture(e.pointerId); } catch (_) { }
      this.ptrs[e.pointerId] = { x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY };
      const ids = Object.keys(this.ptrs);
      if (ids.length === 2 && this.held) { const a = this.ptrs[ids[0]], b = this.ptrs[ids[1]]; this.pinch = { d: Math.hypot(a.x - b.x, a.y - b.y), z: this.zoom }; }
    });
    cv.addEventListener('pointermove', e => {
      const p = this.ptrs[e.pointerId]; if (!p) return;
      const dx = e.clientX - p.x, dy = e.clientY - p.y; p.x = e.clientX; p.y = e.clientY;
      const ids = Object.keys(this.ptrs);
      if (this.pinch && ids.length >= 2) { const a = this.ptrs[ids[0]], b = this.ptrs[ids[1]]; this.setZoom(this.pinch.z * Math.hypot(a.x - b.x, a.y - b.y) / Math.max(20, this.pinch.d)); return; }
      if (this.phase !== 'cards') return;
      if (this.held) { if (this.zoom > 1.02) { const u = 2 * Math.tan(G.camera.fov * Math.PI / 360) / innerHeight; this.pan.x += dx * u; this.pan.y -= dy * u; this.clampPan(); } }
      else { const s = e.pointerType === 'mouse' ? 0.005 : 0.0075; this.yawT = clamp(this.yawT - dx * s, -2.6, 2.6); this.pitchT = clamp(this.pitchT + dy * s, -0.7, 1.4); }
    });
    const up = e => {
      const p = this.ptrs[e.pointerId]; if (!p) return; delete this.ptrs[e.pointerId];
      if (Object.keys(this.ptrs).length < 2) this.pinch = null;
      if (e.type === 'pointerup' && Math.hypot(e.clientX - p.x0, e.clientY - p.y0) < 12 && this.phase === 'cards' && !this.held) this.pick(e.clientX, e.clientY);
      if (e.type === 'pointerup' && Math.hypot(e.clientX - p.x0, e.clientY - p.y0) < 12 && this.phase === 'gal') this.verCarta(e.clientX, e.clientY);
    };
    cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
    cv.addEventListener('wheel', e => { if (this.held) { e.preventDefault(); this.setZoom(this.zoom * (e.deltaY < 0 ? 1.12 : 0.89)); } }, { passive: false });
    cv.addEventListener('contextmenu', e => e.preventDefault());
    $('#zoom-in').addEventListener('click', () => { Sfx.click(); this.setZoom(this.zoom * 1.3); });
    $('#zoom-out').addEventListener('click', () => { Sfx.click(); this.setZoom(this.zoom / 1.3); });
    $('#held-drop').addEventListener('click', () => this.drop());
    $('#sky-void').addEventListener('click', () => {
      if (this.phase !== 'cards') return;
      if (!this.finalShown && this.finIdx >= 0) return this.giveFinal();     // antes del Vacío siempre llega la carta del perdón
      if (this.held) this.drop(true); this.startVoid();
    });
    $('#sky-resume').addEventListener('click', () => { if (this.phase !== 'cards') return; Sfx.click(); if (this.held) this.drop(true); this.directoAlMuro = true; this.startVoid(); });
    $('#sky-down').addEventListener('click', () => { Sfx.click(); G.go('lobby', { at: 'stairs' }); });
  },
  enter(opts) {
    if (!this.ready) this.init();
    this.admin = !!opts.admin; this.seenVoid = !!opts.visto; this.later();
    G.newScene(0x86b8ff); G.busy = true;
    G.scene.fog = new THREE.Fog(0xffd9ea, 14, 70);
    G.scene.add(new THREE.HemisphereLight(0xffffff, 0xffc9e0, 1.1));
    let seed = 5; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < 80; i++) {
      const a = rnd() * Math.PI * 2, d = 3 + rnd() * 55, r = 3 + rnd() * 7, m = new THREE.Mesh(new THREE.SphereGeometry(r, 10, 8), mat(0xffffff, { emissive: 0xb9a9c9 }));
      m.position.set(Math.cos(a) * d, -r * 0.55 - rnd() * 1.5 + (d > 30 ? rnd() * 9 : 0), Math.sin(a) * d); m.scale.y = 0.6; G.scene.add(m);
    }
    const sun = G.emojiSprite('☀️', 9, { fog: false }); sun.position.set(-26, 30, -60); G.scene.add(sun);
    // La cámara entra a la escena para poder llevar "pegadas" las manos y la carta
    this.clearCam(); G.scene.add(G.camera); G.camera.rotation.set(0, 0, 0);
    G.cam.override = cam => this.camera(cam);
    Object.assign(this, { phase: 'cards', yaw: 0, pitch: 0.3, yawT: 0, pitchT: 0.3, read: 0, held: null, zoom: 1, pan: { x: 0, y: 0 }, ptrs: {}, pinch: null, t: 0, veil: 0, veilTo: 0, veilCol: '0,0,0', dust: [], rise: [], av: null, avZ: 0, shake: 0, camP: null, camL: null, luz: null, chispas: null, step: 0,
      pages: [], back: [], big: null, wallT: -1, openT: -1, storm: 0, bolts: [], ono: [], swirl: [], fails: 0, adv: false, fig: null, flash: 0, ended: false,
      finalShown: false, finIdx: -1, chatN: 0, rn: 0, avX: 0, camX: 0, face: Math.PI, walk: false, walkK: 0, moving: 0, caption: null, glows: [], flows: [], pound: 0, whyDone: false, door: null });
    this.wall = (Save.data.ep2.muro || []).slice(0, 40);
    // En vertical la figura y la puerta se acercan al centro para que quepan las dos en pantalla
    const lado = innerWidth < innerHeight ? 4.1 : 6.5; this.FIG = { x: -lado, z: -46 }; this.EXIT = { x: lado, z: -46 };
    this.buildCards(); this.buildHands();
    UI.show('ov-sky'); $('#sys').classList.remove('on', 'low'); $('#held-ui').classList.remove('on'); this.cv.classList.remove('shake');
    $('#sky-hud').style.display = 'flex'; $('#sky-count').style.display = ''; $('#sky-down').style.display = ''; this.hud();
    Sfx.setMusic('finale');
    Correo.enviar('cielo', 'Subió las escaleras: está en la Lluvia de Cartas 💌', { mensaje: 'Cruzó la nube y llegó a la lluvia de cartas.' }, 30000);
    if (opts.fase === 'muro') { this.directoAlMuro = true; this.startVoid(); } else this.directoAlMuro = false;
  },
  exit() {
    this.later(); if (this.cancelType) this.cancelType(false);
    $('#sys').classList.remove('on', 'low'); $('#held-ui').classList.remove('on'); this.cv.classList.remove('shake');
    this.clearCam(); if (G.camera.parent) G.camera.parent.remove(G.camera); G.camera.fov = innerWidth < innerHeight ? 72 : 60; G.camera.updateProjectionMatrix();
  },
  clearCam() { while (G.camera.children.length) G.camera.remove(G.camera.children[0]); this.hands = []; this.hc = null; },
  // Temporizadores que se cancelan solos al salir. Sin argumentos: cancela todos.
  later(fn, ms) { if (!fn) { this.timers.forEach(clearTimeout); this.timers = []; return; } this.timers.push(setTimeout(() => { if (G.mode === this) fn(); }, ms)); },
  hud() {
    const min = CONFIG.CARTAS_MINIMO || 3;
    $('#sky-count').textContent = this.read ? `💌 Cartas leídas: ${this.read}` + (this.read < min && !this.seenVoid ? ` de ${min}` : '') : '💌 Toca una carta para atraparla';
    $('#sky-void').style.display = (this.read > 0 || this.admin || this.seenVoid) && this.phase === 'cards' ? 'block' : 'none';
    // Si ya había llegado al Muro (o fue expulsada), puede volver directo sin repetir todo
    $('#sky-resume').style.display = Save.data.ep2.cieloCP && this.phase === 'cards' ? 'block' : 'none';
  },
  camera(cam) {
    if (this.phase === 'cards') {
      cam.position.set(0, 1.6, 0);
      this.yaw = lerp(this.yaw, this.yawT, 0.22); this.pitch = lerp(this.pitch, this.pitchT, 0.22);      // giro suave
      const cp = Math.cos(this.pitch); cam.lookAt(-Math.sin(this.yaw) * cp * 10, 1.6 + Math.sin(this.pitch) * 10, -Math.cos(this.yaw) * cp * 10);
      return;
    }
    if (!this.camP) return;
    // 3ª persona por encima del hombro: el avatar queda de espaldas, abajo a la izquierda
    const k = this.shake, t = this.t;
    cam.position.set(this.camX + this.camP.x + Math.sin(t * 0.3) * 0.12 + (Math.random() - 0.5) * k, this.camP.y + Math.sin(t * 0.4) * 0.08 + (Math.random() - 0.5) * k, this.camP.z + this.avZ);
    cam.lookAt(this.camX + this.camL.x, this.camL.y, this.camL.z + this.avZ);
  },

  /* ============================================= FASE 1: lluvia de cartas */
  photo(src, done) {
    if (!src) return;
    const url = this.img(src); if (!url) return;
    const im = new Image(); im.onload = () => done(im); im.src = url;
  },
  img(src) {
    const m = /^dibujo:(\d)$/.exec(src || ''), S = Save.data.ep1;
    return m ? ((S.drawings || [])[+m[1]] || (+m[1] === 2 ? S.drawing : '') || '') : (src || '');
  },
  buildCards() {
    const L = CONFIG.CARTAS_LLUVIA || []; this.art = []; this.tex = []; this.cards = [];
    L.forEach((d, i) => {
      const c = document.createElement('canvas'); c.width = 768; c.height = 1080; this.art[i] = c;
      this.paint(c, d, i, null);
      const t = new THREE.CanvasTexture(c); t.minFilter = THREE.LinearFilter; t.generateMipmaps = false; this.tex[i] = t;
      this.photo(d.foto, im => { this.paint(c, d, i, im); t.needsUpdate = true; });
    });
    if (!L.length) return;
    // La carta del perdón: no cae con las demás, es la última que le llega a las manos
    if (CONFIG.CARTA_ULTIMA && CONFIG.CARTA_ULTIMA.texto) {
      const c = document.createElement('canvas'); c.width = 768; c.height = 1080; this.finIdx = L.length; this.art[this.finIdx] = c;
      this.paint(c, CONFIG.CARTA_ULTIMA, 7, null);
      const t = new THREE.CanvasTexture(c); t.minFilter = THREE.LinearFilter; t.generateMipmaps = false; this.tex[this.finIdx] = t;
    }
    for (let k = 0; k < 16; k++) {
      const mesh = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 1.4), new THREE.MeshBasicMaterial({ map: this.tex[k % L.length], side: THREE.DoubleSide, fog: false }));
      const c = { mesh, idx: k % L.length, vy: 0, ph: Math.random() * 6 }; G.scene.add(mesh); this.cards.push(c); this.respawn(c, true);
    }
    // La carta que sostiene: va pegada a la cámara
    this.hc = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.872), new THREE.MeshBasicMaterial({ map: this.tex[0], fog: false })); this.hc.visible = false; G.camera.add(this.hc);
  },
  // Brazos en primera persona como en Roblox: bloques rectos, sin dedos, con su color de piel y la manga de su camisa
  buildHands() {
    const skin = mat(Roblox.num('skin')), sleeve = mat(Roblox.num('shirt'));
    this.hands = [-1, 1].map(side => {
      const g = new THREE.Group();
      const arm = new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.5, 0.17), skin); arm.position.y = -0.17; g.add(arm);          // antebrazo + mano en un solo bloque
      const sl = new THREE.Mesh(new THREE.BoxGeometry(0.182, 1.0, 0.182), sleeve); sl.position.y = -0.92; g.add(sl);        // manga
      g.userData.side = side; G.camera.add(g); return g;
    });
  },
  respawn(c, first) {
    // En vertical el campo de visión es estrecho: las cartas caen concentradas frente a ella
    const A = clamp(Math.atan(Math.tan(G.camera.fov * Math.PI / 360) * G.camera.aspect) * 1.7, 0.5, 1.25);
    const L = CONFIG.CARTAS_LLUVIA, a = rand(-A, A), d = rand(4.2, 9.5);
    if (!first) { c.idx = Math.floor(Math.random() * L.length); c.mesh.material.map = this.tex[c.idx]; }
    c.mesh.position.set(Math.sin(a) * d, first ? rand(2, 14) : rand(11, 15), -Math.cos(a) * d);
    c.vy = rand(0.8, 1.5); c.mesh.visible = true;
  },
  // Dibuja una carta: papel, borde decorado, cinta, foto tipo polaroid o garabatos, texto a mano y stickers
  paint(cv, d, i, img) {
    const x = cv.getContext('2d'), W = cv.width, H = cv.height, P = this.PAPEL[d.papel] || this.PAPEL.crema;
    let seed = 31 + i * 97; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, W, H);
    x.fillStyle = P[0]; x.fillRect(0, 0, W, H);
    x.strokeStyle = 'rgba(120,90,60,0.10)'; x.lineWidth = 2;
    for (let y = 150; y < H - 80; y += 56) { x.beginPath(); x.moveTo(60, y + rnd() * 3); x.lineTo(W - 60, y + rnd() * 3); x.stroke(); }
    x.strokeStyle = P[1]; x.lineWidth = 8; x.setLineDash([26, 16]); x.strokeRect(26, 26, W - 52, H - 52); x.setLineDash([]);
    x.lineWidth = 3; x.strokeRect(44, 44, W - 88, H - 88);
    x.fillStyle = P[1]; [[44, 44], [W - 44, 44], [44, H - 44], [W - 44, H - 44]].forEach(([cx, cy]) => { x.beginPath(); x.arc(cx, cy, 13, 0, 7); x.fill(); });
    x.save(); x.translate(W / 2, 40); x.rotate(-0.05 + rnd() * 0.1); x.fillStyle = P[1]; x.globalAlpha = 0.55; x.fillRect(-120, -22, 240, 46);
    x.globalAlpha = 0.5; x.fillStyle = '#fff'; for (let s = -110; s < 120; s += 26) x.fillRect(s, -22, 10, 46); x.restore();
    let top = 130;
    if (img) {
      const pw = 470, ph = 400, px = (W - pw) / 2, py = 100;
      x.save(); x.translate(W / 2, py + ph / 2); x.rotate(-0.04 + rnd() * 0.08); x.translate(-W / 2, -(py + ph / 2));
      x.shadowColor = 'rgba(0,0,0,0.3)'; x.shadowBlur = 18; x.shadowOffsetY = 6; x.fillStyle = '#fff'; x.fillRect(px - 18, py - 18, pw + 36, ph + 76); x.shadowColor = 'transparent';
      const k = Math.max(pw / img.width, ph / img.height), sw = pw / k, sh = ph / k;
      x.drawImage(img, (img.width - sw) / 2, (img.height - sh) / 2, sw, sh, px, py, pw, ph); x.restore();
      top = py + ph + 110;
    } else {
      const cols = ['#ff6fa8', '#ffb347', '#6cc5ff', '#9a6cff', '#5fcf8a'];
      const heart = (cx, cy, s, col) => { x.strokeStyle = col; x.lineWidth = 5; x.beginPath(); x.moveTo(cx, cy + s * 0.9); x.bezierCurveTo(cx - s * 1.5, cy - s * 0.2, cx - s * 0.6, cy - s * 1.2, cx, cy - s * 0.35); x.bezierCurveTo(cx + s * 0.6, cy - s * 1.2, cx + s * 1.5, cy - s * 0.2, cx, cy + s * 0.9); x.stroke(); };
      const star = (cx, cy, s, col) => { x.strokeStyle = col; x.lineWidth = 5; x.beginPath(); for (let k = 0; k < 6; k++) { const a = -Math.PI / 2 + k * Math.PI * 0.8; x.lineTo(cx + Math.cos(a) * s, cy + Math.sin(a) * s); } x.stroke(); };
      const flower = (cx, cy, s, col) => { x.strokeStyle = col; x.lineWidth = 5; for (let k = 0; k < 5; k++) { const a = k * 1.2566; x.beginPath(); x.arc(cx + Math.cos(a) * s * 0.7, cy + Math.sin(a) * s * 0.7, s * 0.5, 0, 7); x.stroke(); } x.fillStyle = '#ffd54a'; x.beginPath(); x.arc(cx, cy, s * 0.36, 0, 7); x.fill(); };
      const gato = (cx, cy, s, col) => { x.strokeStyle = col; x.lineWidth = 5; x.beginPath(); x.arc(cx, cy, s * 0.8, 0, 7); x.moveTo(cx - s * 0.75, cy - s * 0.3); x.lineTo(cx - s * 0.6, cy - s * 1.25); x.lineTo(cx - s * 0.15, cy - s * 0.78); x.moveTo(cx + s * 0.75, cy - s * 0.3); x.lineTo(cx + s * 0.6, cy - s * 1.25); x.lineTo(cx + s * 0.15, cy - s * 0.78); x.moveTo(cx - s * 0.2, cy + s * 0.25); x.quadraticCurveTo(cx, cy + s * 0.5, cx + s * 0.2, cy + s * 0.25); x.stroke(); x.fillStyle = col; x.beginPath(); x.arc(cx - s * 0.3, cy - s * 0.05, 3.5, 0, 7); x.arc(cx + s * 0.3, cy - s * 0.05, 3.5, 0, 7); x.fill(); };
      const sol = (cx, cy, s, col) => { x.strokeStyle = col; x.lineWidth = 5; x.beginPath(); x.arc(cx, cy, s * 0.5, 0, 7); for (let k = 0; k < 8; k++) { const a = k * 0.785; x.moveTo(cx + Math.cos(a) * s * 0.72, cy + Math.sin(a) * s * 0.72); x.lineTo(cx + Math.cos(a) * s * 1.05, cy + Math.sin(a) * s * 1.05); } x.stroke(); };
      const fns = [heart, star, flower, gato, sol];
      for (let k = 0; k < 5; k++) fns[(i + k) % 5](110 + k * 138 + rnd() * 20, 130 + rnd() * 40, 24 + rnd() * 10, cols[(i + k) % 5]);
      top = 250;
    }
    x.fillStyle = '#4a2b3a'; x.textAlign = 'left'; x.textBaseline = 'alphabetic';
    const fs = img ? 44 : 52; x.font = `${fs}px "Segoe Script","Bradley Hand","Comic Sans MS",cursive`;
    const maxW = W - 150, words = String(d.texto || '').split(/\s+/); let line = '', y = top;
    words.forEach(w => { const t = line ? line + ' ' + w : w; if (x.measureText(t).width > maxW && line) { x.fillText(line, 76, y); line = w; y += fs * 1.38; } else line = t; });
    if (line) { x.fillText(line, 76, y); y += fs * 1.38; }
    if (d.firma) { x.textAlign = 'right'; x.fillStyle = P[1]; x.fillText(d.firma, W - 80, Math.min(H - 110, y + 30)); }
    const st = d.stickers && d.stickers.length ? d.stickers : ['⭐', '💖'];
    x.textAlign = 'center'; x.font = '96px serif';
    st.slice(0, 3).forEach((s, k) => { x.save(); x.translate([120, W - 120, W / 2][k], H - 110 - (k === 2 ? 10 : 0)); x.rotate(-0.3 + rnd() * 0.6); x.fillText(s, 0, 30); x.restore(); });
  },
  pick(px, py) {
    const rc = new THREE.Raycaster(); rc.setFromCamera(new THREE.Vector2(px / innerWidth * 2 - 1, -(py / innerHeight) * 2 + 1), G.camera);
    const live = this.cards.filter(c => c.mesh.visible), hit = rc.intersectObjects(live.map(c => c.mesh))[0];
    let best = hit ? live.find(c => c.mesh === hit.object) : null;
    if (!best) {
      let bd = 70; const v = new V3();
      live.forEach(c => { v.copy(c.mesh.position).project(G.camera); if (v.z > 1) return; const d = Math.hypot((v.x + 1) / 2 * innerWidth - px, (1 - v.y) / 2 * innerHeight - py); if (d < bd) { bd = d; best = c; } });
    }
    if (best) this.take(best);
  },
  take(best, final) {
    G.camera.updateMatrixWorld();
    const from = G.camera.worldToLocal(best.mesh.position.clone());
    best.mesh.visible = false;
    // La carta que completa el mínimo (o la que llega al pedir el Vacío) siempre es la del perdón
    if (!this.finalShown && this.finIdx >= 0 && (final || this.read + 1 >= (CONFIG.CARTAS_MINIMO || 3))) { final = true; this.finalShown = true; } else final = false;
    const idx = final ? this.finIdx : best.idx;
    this.held = { idx, card: best, k: 0, out: false, from, rot: best.mesh.rotation.z, final };
    this.hc.material.map = this.tex[idx]; this.hc.visible = true;
    this.zoom = 1; this.pan = { x: 0, y: 0 }; this.read++; this.hud();
    Sfx.paper(); Sfx.pop(); $('#held-ui').classList.add('on'); $('#sky-down').style.display = 'none';
    if (final) UI.toast('💌 Una última carta cayó directo a tus manos…', 2600);
  },
  giveFinal() {
    if (this.held && !this.held.out) { this.finalShown = true; this.held.final = true; this.held.idx = this.finIdx; this.hc.material.map = this.tex[this.finIdx]; Sfx.paper(); UI.toast('💌 Una última carta cayó directo a tus manos…', 2600); return; }
    const c = this.cards.find(c => c.mesh.visible); if (!c) { this.finalShown = true; return this.startVoid(); }
    this.held = null; this.take(c, true);
  },
  setZoom(z) { this.zoom = clamp(z, 1, 3); if (this.zoom <= 1.02) this.pan = { x: 0, y: 0 }; this.clampPan(); },
  clampPan() { const m = (this.zoom - 1) * 0.36; this.pan.x = clamp(this.pan.x, -m, m); this.pan.y = clamp(this.pan.y, -m * 1.4, m * 1.4); },
  drop(silent) {
    const h = this.held; if (!h || h.out) return;
    h.out = true; $('#held-ui').classList.remove('on'); $('#sky-down').style.display = ''; if (!silent) Sfx.paper();
    // Al soltar la carta del perdón, todo se apaga y cae al Vacío
    if (!silent && h.final && this.phase === 'cards') this.later(() => { if (this.phase === 'cards' && !this.held) this.startVoid(); }, 900);
  },
  stepCards(dt) {
    const t = this.t, cam = G.camera;
    this.cards.forEach(c => {
      if (!c.mesh.visible) return; const m = c.mesh;
      m.position.y -= c.vy * dt; m.position.x += Math.sin(t * 0.9 + c.ph) * 0.35 * dt;
      m.rotation.z = Math.sin(t * 1.3 + c.ph) * 0.38; m.rotation.y = Math.sin(t * 0.8 + c.ph) * 0.7; m.rotation.x = Math.sin(t * 1.1 + c.ph) * 0.25;
      if (m.position.y < -1.5) this.respawn(c);
    });
    const h = this.held; let k = 0;
    if (h) {
      h.k = clamp(h.k + dt * (h.out ? -3.2 : 2.6), 0, 1); k = h.k * h.k * (3 - 2 * h.k);
      if (h.out && h.k <= 0) { this.respawn(h.card); this.held = null; this.hc.visible = false; k = 0; }
    }
    // La carta sube desde donde estaba hasta quedar frente a ella; las manos la sujetan por abajo
    const hh = Math.tan(cam.fov * Math.PI / 360), hw = hh * cam.aspect, z = lerp(1.6, this.zoom, k);
    if (this.held) { this.hc.position.set(lerp(this.held.from.x, this.pan.x, k), lerp(this.held.from.y, this.pan.y + 0.03, k), lerp(this.held.from.z, -1.0, k)); this.hc.scale.setScalar(z); this.hc.rotation.z = this.held.rot * (1 - k); }
    this.hands.forEach(g => {
      const s = g.userData.side, bob = Math.sin(t * 1.7 + s) * 0.012;
      const ix = s * Math.min(0.36, hw * 0.74), iy = -hh + 0.15 + bob;                                  // reposo: asoman abajo
      const gx = clamp(this.pan.x + s * (0.31 * this.zoom - 0.03), -hw + 0.07, hw - 0.07), gy = Math.max(-hh + 0.16, this.pan.y + 0.03 - 0.436 * this.zoom + 0.07);
      g.position.set(lerp(ix, gx, k), lerp(iy, gy, k), lerp(-0.86, -0.94, k));
      g.rotation.set(lerp(-0.5, -0.12, k), 0, s * lerp(-0.3, 0.12, k));
    });
  },

  /* ======================================================= FASE 2: el Vacío */
  startVoid() {
    if (this.phase !== 'cards') return;
    this.phase = 'void'; this.seenVoid = true; this.held = null; $('#held-ui').classList.remove('on'); $('#sky-hud').style.display = 'none';
    Sfx.setMusic(null); Sfx.boom();
    this.cards.forEach(c => { if (c.mesh.visible) G.firework(c.mesh.position.clone(), 0xffffff); c.mesh.visible = false; });
    if (this.hc) this.hc.visible = false;
    for (let i = 0; i < 70; i++) this.dust.push(this.mote(true));
    this.veilCol = '0,0,0'; this.veilTo = 1;
    this.later(() => { this.buildVoid(); this.veilTo = 0; }, 1800);
    this.later(() => { if (this.directoAlMuro) this.startGaleria(); else this.leer(); }, 3600);
  },
  // Escenario negro con su avatar real flotando, visto de espaldas por encima del hombro
  buildVoid() {
    const S = G.scene; this.clearCam();
    S.children.slice().forEach(o => { if (o !== G.camera) S.remove(o); });
    S.fog = null; S.background = new THREE.Color(0x000000);
    S.add(new THREE.HemisphereLight(0x9fc4ff, 0x10101c, 0.95));
    const pl = new THREE.PointLight(0x7fd8ff, 1.0, 26); pl.position.set(2.5, 4, 3.5); S.add(pl);
    this.av = makeAvatar('girl'); this.av.rotation.y = Math.PI; S.add(this.av);
    // En vertical la ventana ocupa la parte de abajo: se encuadra al avatar más arriba
    const port = innerWidth < innerHeight; this.cam0 = { py: port ? 1.5 : 2.0, ly: port ? -0.5 : 1.25, pz: port ? 4.4 : 3.7 };
    this.cam0.px = port ? 0.9 : 1.25; this.cam0.lx = port ? -0.4 : -0.7;
    this.camP = new V3(this.cam0.px, this.cam0.py, this.cam0.pz); this.camL = new V3(this.cam0.lx, this.cam0.ly, -8); this.avZ = 0;
    $('#sys').classList.add('low');
  },
  // Gravedad cero: todo el cuerpo se mece sin parar (brazos, piernas, torso y cabeza)
  float(dt) {
    const a = this.av; if (!a) return; const t = this.t, s = Math.sin;
    const near = this.phase === 'wall' ? clamp((this.wallT - 3.6) / 0.8, 0, 1) : 0, calm = 1 - 0.75 * Math.max(near, this.walkK);
    // Como nadando en agua: cada brazada la empuja un poco hacia arriba y luego se deja hundir despacio
    const br = t * 2.1, pulso = Math.max(0, s(br - 0.9));
    a.position.set(this.avX + s(t * 0.31) * 0.1 * calm, 0.28 + (s(t * 0.5) * 0.08 + pulso * 0.16) * calm, this.avZ);
    a.rotation.set((0.1 + s(br - 0.9) * 0.05) * calm + this.moving * 0.22, this.face + s(t * 0.21) * 0.14 * calm, s(t * 0.45) * 0.05 * calm);
    if (near > 0 && this.phase === 'wall') {
      // Frente al Muro: levanta las dos manos hacia las hojas; cuando falla, lo golpea
      const hit = this.pound > 0 ? Math.max(0, s(t * 15)) : 0, hit2 = this.pound > 0 ? Math.max(0, s(t * 15 + Math.PI)) : 0, U = this.ARM_UP * near;
      Avatar3D.pose(a.userData.model, {
        armA: U * (1 - hit * 0.35), armB: U * (1 - hit2 * 0.35), armAz: 0.3 * near, armBz: -0.3 * near, armA2: 0.15 + hit * 0.7, armB2: 0.15 + hit2 * 0.7,
        legA: 0.1 + s(t * 0.6) * 0.1, legB: -0.08 + s(t * 0.55 + 2) * 0.1, legA2: -0.25, legB2: -0.3, head: -0.22 * near, headz: s(t * 0.5) * 0.04
      });
      return;
    }
    if (this.moving > 0.05) {
      const w = t * 9, m = this.moving;
      Avatar3D.pose(a.userData.model, { armA: s(w) * 0.7 * m, armB: -s(w) * 0.7 * m, armAz: 0.12, armBz: -0.12, armA2: 0.3, armB2: 0.3, legA: -s(w) * 0.75 * m, legB: s(w) * 0.75 * m, legA2: -0.35 - s(w) * 0.25, legB2: -0.35 + s(w) * 0.25, head: 0, headz: 0 });
      return;
    }
    Avatar3D.pose(a.userData.model, {
      // Brazada de pecho: los brazos se juntan al frente, se abren a los lados y vuelven; las piernas patalean alternadas
      armA: 0.75 + Math.cos(br) * 0.55, armB: 0.75 + Math.cos(br) * 0.55, armAz: 0.7 - Math.cos(br) * 0.6, armBz: -0.7 + Math.cos(br) * 0.6, armA2: 0.35 + s(br) * 0.3, armB2: 0.35 + s(br) * 0.3,
      legA: s(t * 4.2) * 0.42, legB: -s(t * 4.2) * 0.42, legA2: -0.3 - Math.max(0, s(t * 4.2 + 1)) * 0.4, legB2: -0.3 - Math.max(0, -s(t * 4.2 + 1)) * 0.4, head: -0.12 + s(br) * 0.05, headz: s(t * 0.5) * 0.04
    });
  },
  mote(any) { const ch = 'abcdefghijklmnopqrstuvwxyz·✦⋆·ㅇㄱㅁ'; return { x: Math.random(), y: any ? Math.random() : 1.05, v: rand(0.006, 0.022), a: rand(0.06, 0.3), s: rand(9, 15), c: ch[Math.floor(Math.random() * ch.length)], ph: Math.random() * 6 }; },
  voz() { return CONFIG.VOZ || '?????'; },
  norm(s) { return String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').trim(); },
  tiene(n, claves) { const w = ' ' + n.replace(/[^a-z0-9ñ]+/g, ' ') + ' '; return claves.some(k => w.indexOf(' ' + this.norm(k) + ' ') >= 0); },
  // Lo que [ ????? ] contesta según lo que ella escribió
  respuesta(texto) {
    const n = this.norm(texto), has = (...k) => this.tiene(n, k), C = CONFIG.RESPUESTAS_VACIO || [];
    for (const r of C) if (r && r.claves && this.tiene(n, r.claves)) return r.respuesta;
    this.rn++;
    if (has('quien', 'quienes') || /como te llamas|tu nombre|eres tu/.test(n)) return 'Esa es la pregunta correcta. Pero no la voy a contestar yo: dilo tú. Di el nombre.';
    if (has('donde', 'lugar') || /que es esto|que es aqui|donde estoy/.test(n)) return 'Es el lugar donde se guarda todo lo que no te supe decir a tiempo.';
    if (has('salir', 'irme', 'sacame', 'vamonos', 'bajar', 'adios', 'bye')) return 'Puedes bajar cuando quieras. Pero todavía no has visto lo que hay detrás de la oscuridad.';
    if (/no entiendo|no comprendo|que hago|que tengo que hacer|ayuda/.test(n)) return 'No hay nada que entender. Solo tienes que decir un nombre. El mío.';
    if (has('feliz', 'bien', 'bonito', 'lindo', 'linda', 'hermoso', 'genial', 'gusta', 'encanta')) return 'Entonces valió la pena cada escalón. Guarda eso.';
    if (has('hola', 'hey', 'holi', 'ola', 'holaa', 'buenas', 'hello', 'hi')) return "¿'Hola'? ¿Subiste tantas escaleras solo para decir eso? No desperdicies el tiempo...";
    if (/^(ok|okay|oki|no se|nose|nada|mmm+|idk|si|no|aja|x|\.+|\?+)$/.test(n) || n.length <= 3) return '¿Te quedaste muda frente a la oscuridad? Dime lo que de verdad estás pensando.';
    if (has('gracias', 'thanks', 'agradezco')) return '¿Gracias? Guárdalas. Todavía no has visto lo que hay detrás.';
    if (has('te amo', 'te quiero', 'tqm', 'amor', 'amo')) return '…Eso sí lo esperaba. Aunque no pensé que lo dirías tan pronto.';
    if (has('miedo', 'asusta', 'susto', 'oscuro', 'oscuridad', 'terror')) return 'La oscuridad no muerde. Soy yo quien te mira desde ella.';
    if (/(ja){2,}|(je){2,}|xd+|lol|jsjs/.test(n)) return '¿Te ríes? Bien. Ríete mientras puedas, lectora.';
    if (has('triste', 'llorar', 'lloro', 'llore', 'sola', 'mal', 'cansada', 'duele')) return 'No estás sola aquí. Nunca lo estuviste, aunque no me vieras.';
    if (has('tonto', 'feo', 'odio', 'callate', 'idiota', 'menso', 'baboso')) return 'Qué carácter. Me gusta. Sigue.';
    if (has('hambre', 'comida', 'comer', 'sueno', 'dormir', 'pizza')) return '¿En serio piensas en eso frente al vacío? …Yo también, la verdad.';
    if (has('perdon', 'perdoname', 'lo siento', 'disculpa')) return 'No vine a cobrarte nada. Sigue.';
    if (has('michi', 'gata', 'gato', 'gatita')) return 'La gata no puede subir aquí. Lo intentó. Dos veces.';
    if (has('extrano', 'falta', 'siempre', 'nunca', 'prometo', 'promesa')) return 'Las promesas pesan más aquí arriba. Aun así, la anoté.';
    if (n.length > 90) return 'Leí cada palabra. Dos veces.';
    if (texto.indexOf('?') >= 0) return 'Preguntas mucho. Las respuestas no están aquí… están más adentro.';
    const d = ['Lo anoté. Todo lo que escribes aquí se queda.', 'Hm. No era lo que esperaba. Me gusta más así.', 'Sigue. Te estoy escuchando.', 'Eso también lo voy a guardar.', 'Curioso. Nadie había escrito eso aquí antes.',
      'Te leo. Cada letra.', 'No tienes que escribir bonito. Solo escribe.', 'Mm. Dime más.', 'Quedó grabado en la oscuridad. Míralo, ahí está flotando.', 'Entiendo más de lo que crees.', 'Eso suena a ti.', 'Aquí nada de lo que digas se pierde.'];
    return d[this.rn % d.length];
  },
  /* ---------- La carta del Vacío: se lee por partes, con dos preguntas de Sí / No ---------- */
  leer() { this.cola = (CONFIG.VACIO_CARTA || []).slice(); this.leidas = 0; this.totalCarta = this.cola.length; this.sigue(); },
  sigue() {
    const n = this.cola.shift();
    if (!n) return this.closeWin(() => this.later(() => this.startGaleria(), 700));
    this.leidas++;
    const w = $('#sys-win'), q = !!n.pregunta, txt = n.pregunta || n.texto || ''; w.className = 'sys-win mini';
    w.innerHTML = `<div class="sys-voz">[ ${esc(this.voz())} ]</div><div class="sys-body" id="sys-body"></div><div class="sys-ask" id="sys-ask">` +
      (q ? `<div style="display:flex;gap:8px"><button class="sys-btn" id="c-si">[ Sí ]</button><button class="sys-btn" id="c-no">[ No ]</button></div>` : `<button class="sys-btn" id="c-ok">[ seguir leyendo ]</button>`) + `</div>`;
    $('#sys').classList.add('on', 'low'); w.scrollTop = 0; Sfx.sys();
    this.cancelType = UI.typeText($('#sys-body'), txt, 32, () => $('#sys-ask').classList.add('on'));
    $('#sys-body').addEventListener('click', () => { if (this.cancelType) this.cancelType(true); });
    const next = () => this.closeWin(() => this.later(() => this.sigue(), 380));
    if (!q) return $('#c-ok').addEventListener('click', () => { if (this.cancelType) this.cancelType(false); Sfx.click(); next(); });
    const elige = (si) => {
      if (this.cancelType) this.cancelType(false); Sfx.click();
      this.cola = (si ? n.si : n.no || []).concat(this.cola);
      const manda = (porque) => notificarPorCorreo(`Carta del Vacío: contestó ${si ? 'SÍ' : 'NO'} a «${txt}»`, { pregunta: txt, respuesta: si ? 'Sí' : 'No', su_porque: porque || '(no se le pidió)', fecha: new Date().toLocaleString() });
      if (!si || !n.porqueSi) { manda(''); return next(); }
      // Dijo que sí: se le pide que escriba el porqué
      w.innerHTML = `<div class="sys-voz">[ ${esc(this.voz())} ]</div><div class="sys-body">${esc(n.porqueSi)}</div><div class="sys-ask on"><textarea class="sys-in" id="c-in" rows="2" maxlength="600" placeholder="Escribe aquí…"></textarea><div class="sys-note" id="c-note" style="min-height:0"></div><button class="sys-btn" id="c-send">[ Enviar ]</button></div>`;
      $('#c-send').addEventListener('click', () => {
        const v = $('#c-in').value.trim(); if (!v) { Sfx.error(); $('#c-note').textContent = 'Escribe aunque sea una palabra.'; return; }
        $('#c-in').blur(); this.engrave(v); Sfx.sys(); manda(v); next();
      });
    };
    $('#c-si').addEventListener('click', () => elige(true)); $('#c-no').addEventListener('click', () => elige(false));
  },
  /* ---------- La galería: las cartitas vuelan y forman una pared por la que ella camina ---------- */
  startGaleria() {
    if (this.phase === 'gal') return;
    this.phase = 'gal'; $('#sys').classList.remove('on'); this.dust = []; this.think(null);
    Save.data.ep2.cieloCP = 'galeria'; Save.commit();
    const S = G.scene, L = CONFIG.CARTAS_GALERIA && CONFIG.CARTAS_GALERIA.length ? CONFIG.CARTAS_GALERIA : (CONFIG.CARTAS_LLUVIA || []), COLS = 16, ROWS = 6;
    S.background = new THREE.Color(0x140a26); S.fog = new THREE.Fog(0x140a26, 22, 80);
    S.add(new THREE.HemisphereLight(0xffe3f4, 0x3a2460, 0.5));
    // Cada cartita se pinta a tamaño completo y se guarda reducida (para que el teléfono no sufra)
    const big = this.galBig = document.createElement('canvas'); big.width = 768; big.height = 1080; this.galL = L;
    const tex = L.map((d, i) => { this.paint(big, d, i + 3, null); const c = document.createElement('canvas'); c.width = 384; c.height = 540; c.getContext('2d').drawImage(big, 0, 0, 384, 540); const t = new THREE.CanvasTexture(c); t.minFilter = THREE.LinearFilter; t.generateMipmaps = false; return t; });
    for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
      const idx = (r * 5 + c * 3 + ((r * c) % 4)) % L.length, m = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 2.1), new THREE.MeshBasicMaterial({ map: tex[idx], side: THREE.DoubleSide, fog: false }));
      const slot = new V3((c - (COLS - 1) / 2) * 1.62, (r - (ROWS - 1) / 2) * 2.22 + 4.2, -16 + Math.random() * 0.12), from = new V3(rand(-9, 9), rand(-3, 9), rand(1, 11));
      m.position.copy(from); m.userData.idx = idx; S.add(m);
      this.pages.push({ m, slot, from, side: c < COLS / 2 ? -1 : 1, d: 0.15 + Math.random() * 1.8, rz: rand(-0.07, 0.07), spin: rand(-6, 6), off: 0 });
    }
    const tt = G.textSprite(CONFIG.GALERIA_TITULO || '💌', 1.7, '#ffe9a8'); tt.position.set(0, 11.9, -15.6); tt.material.fog = false; S.add(tt);
    // Chispitas doradas subiendo frente a la pared
    const n = 220, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) a.set([rand(-14, 14), rand(-2, 11), rand(-15.5, -2)], i * 3);
    const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.BufferAttribute(a, 3));
    this.brillos = new THREE.Points(pg, new THREE.PointsMaterial({ color: 0xffe2a0, size: 0.13, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })); S.add(this.brillos);
    this.wallT = 0; this.shake = 0.3; Sfx.boom(); Sfx.paper(); Sfx.setMusic('finale');
    Correo.enviar('galeria', 'Terminó de leer tu carta y llegó a la galería de cartitas 💌', { mensaje: 'Leyó toda la carta del Vacío y ahora está frente a la pared de cartas.' }, 30000);
    this.later(() => {
      this.walk = true; this.think('PUEDO ACERCARME… Y TOCAR CUALQUIER CARTA PARA LEERLA.'); this.later(() => this.think(null), 6000);
      $('#sky-hud').style.display = 'flex'; $('#sky-count').style.display = 'none'; $('#sky-void').style.display = 'none'; $('#sky-resume').style.display = 'none'; $('#sky-down').style.display = '';
    }, 3600);
  },
  // Toca una cartita de la pared: se abre grande para leerla
  verCarta(px, py) {
    if (!this.walk || $('#sys').classList.contains('on')) return;
    const rc = new THREE.Raycaster(); rc.setFromCamera(new THREE.Vector2(px / innerWidth * 2 - 1, -(py / innerHeight) * 2 + 1), G.camera);
    const hit = rc.intersectObjects(this.pages.map(p => p.m))[0]; if (!hit) return;
    const i = hit.object.userData.idx; this.paint(this.galBig, this.galL[i], i + 3, null); Sfx.paper(); Sfx.pop();
    const w = $('#sys-win'); w.className = 'sys-win';
    w.innerHTML = `<img class="sys-img" alt="" style="max-height:68vh;margin-top:0" src="${this.galBig.toDataURL('image/jpeg', 0.86)}"><button class="sys-btn" id="g-ok">[ volver a la pared ]</button>`;
    $('#sys').classList.remove('low'); $('#sys').classList.add('on'); this.walk = false; this.ptrs = {};
    $('#g-ok').addEventListener('click', () => { Sfx.click(); this.closeWin(() => { this.walk = true; }); });
  },
  // Cada cosa que escribe en el Vacío sale al correo en el momento, con lo que se le contestó
  mailVacio(donde, pregunta, v, r, secreto) {
    notificarPorCorreo(secreto ? 'Vacío - Escribió la palabra clave y fue al Muro ⚡' : 'Vacío Kim Dokja - Respuesta', {
      donde, pregunta, respuesta: v, lo_que_le_contesto: `[ ${this.voz()} ]: ${r}`, disparo_el_secreto: secreto ? 'SÍ: «' + v + '» la mandó al Muro' : 'no', fecha: new Date().toLocaleString()
    });
  },
  // Conversación libre: contesta a TODO lo que ponga, hasta que escriba una de las palabras clave
  chat(line) {
    const P = CONFIG.VACIO_PISTAS && CONFIG.VACIO_PISTAS.length ? CONFIG.VACIO_PISTAS : ['Escribe lo que quieras.'], pista = P[this.chatN % P.length];
    const txt = line ? line + '\n\n' + pista : pista, w = $('#sys-win'); w.className = 'sys-win mini';
    w.innerHTML = `<div class="sys-voz">[ ${esc(this.voz())} ]</div><div class="sys-body" id="sys-body"></div><div class="sys-ask" id="sys-ask">
      <textarea class="sys-in" id="sys-in" rows="1" maxlength="400" placeholder="Escribe aquí…"></textarea><div class="sys-note" id="sys-note" style="min-height:0"></div>
      <div style="display:flex;gap:8px"><button class="sys-btn ghost" id="sys-exit" style="flex:0 0 34%">[ Bajar ]</button><button class="sys-btn" id="sys-send">[ Enviar ]</button></div></div>`;
    $('#sys').classList.add('on', 'low'); w.scrollTop = 0; Sfx.sys();
    this.cancelType = UI.typeText($('#sys-body'), txt, 30, () => $('#sys-ask').classList.add('on'));
    $('#sys-body').addEventListener('click', () => { if (this.cancelType) this.cancelType(true); });
    $('#sys-exit').addEventListener('click', () => { Sfx.click(); G.go('lobby', { at: 'stairs' }); });
    $('#sys-send').addEventListener('click', () => {
      const v = $('#sys-in').value.trim();
      if (!v) { Sfx.error(); $('#sys-note').textContent = 'Escribe algo. Lo que sea.'; return; }
      if (this.cancelType) this.cancelType(false);
      $('#sys-in').blur(); this.engrave(v); Sfx.sys();
      const secreto = this.tiene(this.norm(v), CONFIG.CLAVES_SECRETO || []), r = secreto ? (CONFIG.VACIO_SECRETO || '…Ahí está. Lo dijiste.') : this.respuesta(v);
      this.mailVacio('Conversación libre en el Vacío', pista, v, r, secreto); this.chatN++;
      this.closeWin(() => this.later(() => { if (secreto) this.say(r, () => this.startWall()); else this.chat(r); }, 900));
    });
  },
  closeWin(then) { const w = $('#sys-win'); w.classList.add('out'); this.later(() => { $('#sys').classList.remove('on'); w.classList.remove('out'); if (then) then(); }, 320); },
  showStep(i) {
    const Q = CONFIG.SECUENCIA_DOKJA || []; this.step = i;
    if (i >= Q.length) return this.chat();          // el Muro ya solo aparece con una palabra clave
    const s = Q[i], w = $('#sys-win'), ask = s.preguntaInput !== false, src = this.img(s.imagenOpcional);
    w.className = 'sys-win';
    w.innerHTML = `<div class="sys-title">[ ${esc(s.tituloSistema || this.voz())} ]</div><div class="sys-body" id="sys-body"></div>` +
      (src ? `<img class="sys-img" id="sys-img" alt="">` : '') +
      `<div class="sys-ask" id="sys-ask">` + (ask
        ? `<div class="sys-q">[ ${esc(s.preguntaInput || '¿Algo que decir?')} ]</div>
           <textarea class="sys-in" id="sys-in" rows="2" maxlength="400" placeholder="Escribe aquí…"></textarea>
           <div class="sys-note" id="sys-note"></div>
           <button class="sys-btn" id="sys-send">[ Enviar al Muro ]</button>
           <button class="sys-btn ghost" id="sys-skip">[ Guardar silencio y continuar ]</button>`
        : `<button class="sys-btn" id="sys-skip">[ Continuar ]</button>`) + `</div>`;
    if (src) { const im = $('#sys-img'); im.onerror = () => im.remove(); im.src = src; }
    $('#sys').classList.add('on'); w.scrollTop = 0; Sfx.sys();
    const body = $('#sys-body');
    this.cancelType = UI.typeText(body, s.mensajeQueLeEnsena || '', 34, () => $('#sys-ask').classList.add('on'));
    body.addEventListener('click', () => { if (this.cancelType) this.cancelType(true); });
    $('#sys-skip').addEventListener('click', () => { if (this.cancelType) this.cancelType(false); Sfx.click(); this.closeWin(() => this.later(() => this.showStep(i + 1), 500)); });
    if (ask) $('#sys-send').addEventListener('click', () => {
      const v = $('#sys-in').value.trim();
      if (!v) { Sfx.error(); $('#sys-note').textContent = 'Escribe algo… o guarda silencio.'; return; }
      if (this.cancelType) this.cancelType(false);
      $('#sys-in').blur(); this.engrave(v); Sfx.sys();
      const secreto = this.tiene(this.norm(v), CONFIG.CLAVES_SECRETO || []), r = secreto ? (CONFIG.VACIO_SECRETO || '…Ahí está. Lo dijiste.') : this.respuesta(v);
      this.mailVacio(`Ventana ${i + 1} de ${Q.length}: ${s.tituloSistema || ''} — «${s.mensajeQueLeEnsena || ''}»`, s.preguntaInput || '¿Algo que decir?', v, r, secreto);
      this.closeWin(() => this.later(() => this.say(r, () => { if (secreto) this.startWall(); else this.showStep(i + 1); }), 1500));
    });
  },
  // Ventana corta donde habla [ ????? ]
  say(txt, then, btn) {
    const w = $('#sys-win'); w.className = 'sys-win mini';
    w.innerHTML = `<div class="sys-voz">[ ${esc(this.voz())} ]</div><div class="sys-body" id="sys-body"></div><div class="sys-ask" id="sys-ask"><button class="sys-btn" id="sys-skip">${btn || '[ … ]'}</button></div>`;
    $('#sys').classList.add('on'); Sfx.sys();
    this.cancelType = UI.typeText($('#sys-body'), txt, 30, () => $('#sys-ask').classList.add('on'));
    $('#sys-body').addEventListener('click', () => { if (this.cancelType) this.cancelType(true); });
    $('#sys-skip').addEventListener('click', () => { if (this.cancelType) this.cancelType(false); Sfx.click(); this.closeWin(() => this.later(then, 350)); });
  },
  engrave(text) {
    let x, y, n = 0;
    do { x = 0.06 + Math.random() * 0.88; y = 0.05 + Math.random() * 0.5; n++; } while (n < 30 && x > 0.25 && x < 0.75 && y > 0.2);
    const e = { t: text.length > 90 ? text.slice(0, 88) + '…' : text, x, y, r: rand(-0.16, 0.16), s: rand(13, 19) };
    this.rise.push({ e, k: 0 });
    const M = Save.data.ep2.muro || (Save.data.ep2.muro = []); M.push(e); if (M.length > 40) M.shift(); Save.commit();
  },

  /* ======================================================= FASE 3: el Muro */
  pageTextures() {
    if (this.pageTex) return this.pageTex;
    this.pageTex = [0, 1, 2, 3, 4].map(k => {
      const c = document.createElement('canvas'); c.width = 256; c.height = 360; const x = c.getContext('2d');
      let seed = 77 + k * 131; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
      x.fillStyle = ['#f4f2ea', '#eef0f4', '#f6f3e6', '#eceef5', '#f2f2f2'][k]; x.fillRect(0, 0, 256, 360);
      for (let y = 22; y < 344; y += 11) {
        if (rnd() < 0.08) continue; let px = 16 + (rnd() < 0.12 ? 18 : 0); const end = 240 - (rnd() < 0.2 ? rnd() * 110 : 0);
        while (px < end) { const w = 6 + rnd() * 26; x.fillStyle = rnd() < 0.05 ? 'rgba(40,110,255,0.85)' : `rgba(30,30,44,${0.55 + rnd() * 0.35})`; x.fillRect(px, y, Math.min(w, end - px), 5); px += w + 4; }
      }
      const t = new THREE.CanvasTexture(c); t._keep = true; return t;
    });
    return this.pageTex;
  },
  startWall() {
    if (this.phase === 'wall' || this.phase === 'open') return;
    this.phase = 'wall'; $('#sys').classList.remove('on'); this.dust = [];
    Save.data.ep2.cieloCP = 'muro'; Save.commit();      // punto de regreso: "Volver a donde te quedaste"
    const S = G.scene, P = this.pageTextures(), COLS = 18, ROWS = 11;
    S.fog = new THREE.Fog(0x000000, 15, 74);
    // Las cartas que le cayeron y cientos de hojas salen volando hacia el frente y se pegan en una muralla
    for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
      const carta = this.tex.length && Math.random() < 0.09, m = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 2.1), new THREE.MeshBasicMaterial({ map: carta ? this.tex[Math.floor(Math.random() * this.tex.length)] : P[Math.floor(Math.random() * 5)], color: 0xc9d3ea, side: THREE.DoubleSide }));
      const slot = new V3((c - (COLS - 1) / 2) * 1.55, (r - (ROWS - 1) / 2) * 2.15 + 2.4, -16 + Math.random() * 0.1);
      const from = new V3(rand(-9, 9), rand(-3, 9), rand(1, 11));
      m.position.copy(from); S.add(m);
      this.pages.push({ m, slot, from, side: c < COLS / 2 ? -1 : 1, d: 0.15 + Math.random() * 1.5, rz: rand(-0.05, 0.05), spin: rand(-6, 6), off: 8 + Math.random() * 4 });
    }
    // Detrás, la misma pared repetida hasta perderse en la oscuridad: una muralla infinita
    [-1, 1].forEach(sd => {
      const t = P[1].clone(); t.needsUpdate = true; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(100, 110);
      const b = new THREE.Mesh(new THREE.PlaneGeometry(160, 240), new THREE.MeshBasicMaterial({ map: t, color: 0x34508e })); b.position.set(sd * 80, 2.4, -16.4); S.add(b); this.back.push({ m: b, side: sd });
    });
    // Letra azul escrita a mano que brilla sobre las hojas: lo que ella escribió en el Vacío y frases sueltas
    const frases = this.wall.map(e => e.t).concat(this.rise.map(r => r.e.t)).slice(-8).concat(CONFIG.MURO_GARABATOS || ['una y otra vez', 'perdón', 'te amo']);
    for (let i = 0; i < 18; i++) {
      const c = document.createElement('canvas'); c.width = 512; c.height = 200; const x = c.getContext('2d'), fr = frases[i % frases.length];
      x.font = 'italic 46px "Segoe Script","Bradley Hand","Comic Sans MS",cursive'; x.textAlign = 'center'; x.shadowColor = '#3fb8ff'; x.shadowBlur = 18; x.fillStyle = '#b9f1ff';
      const ls = []; let ln = ''; fr.split(/\s+/).forEach(w => { const tt = ln ? ln + ' ' + w : w; if (x.measureText(tt).width > 470 && ln) { ls.push(ln); ln = w; } else ln = tt; }); if (ln) ls.push(ln);
      ls.slice(0, 3).forEach((l, k) => { for (let n = 0; n < 4; n++) x.fillText(l, 256, 62 + k * 56); });
      const m = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 1.4), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, opacity: 0 }));
      const sx = (i % 2 ? 1 : -1) * rand(1.2, 10); m.position.set(sx, rand(-1.5, 9.5), -15.7); m.rotation.z = rand(-0.3, 0.3); if (i % 3 === 0) m.scale.x = -1;   // algunas se leen al revés, como vistas desde el otro lado
      S.add(m); this.glows.push({ m, x0: sx, side: sx < 0 ? -1 : 1, ph: Math.random() * 6, d: 2 + Math.random() * 1.6 });
    }
    // Panel luminoso pegado sobre el Muro: ahí "habla" el Muro
    const c = document.createElement('canvas'); c.width = 1024; c.height = 440; this.bigCv = c;
    const port = innerWidth < innerHeight, bw = port ? 4.6 : 7.4;
    this.big = new THREE.Mesh(new THREE.PlaneGeometry(bw, bw * 0.43), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false, fog: false })); this.big.position.set(port ? -0.1 : -0.3, port ? 4.9 : 4.7, -15.3); this.big.visible = false; S.add(this.big);
    this.wallT = 0; this.shake = 0.5; Sfx.boom(); Sfx.zap();
    this.later(() => this.wallMsg(0), 5200);
  },
  // Dibuja el panel celeste con el texto en azul, como una ventana rota pegada entre las hojas
  setBig(txt) {
    const c = this.bigCv, x = c.getContext('2d'); x.clearRect(0, 0, 1024, 440);
    x.shadowColor = '#5fc8ff'; x.shadowBlur = 46; x.fillStyle = 'rgba(160,220,255,0.86)'; x.fillRect(96, 70, 832, 300);
    x.shadowBlur = 0; x.fillStyle = 'rgba(205,240,255,0.5)'; x.fillRect(52, 110, 250, 150); x.fillRect(740, 190, 236, 160); x.fillRect(300, 44, 360, 60);
    const g = x.createLinearGradient(0, 70, 0, 370); g.addColorStop(0, 'rgba(255,255,255,0.55)'); g.addColorStop(0.5, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(96, 70, 832, 300);
    x.strokeStyle = 'rgba(255,255,255,0.9)'; x.lineWidth = 3; x.strokeRect(96, 70, 832, 300);
    let fs = 140, lines;
    do { fs -= 6; x.font = `900 ${fs}px "Arial Black",Impact,sans-serif`; lines = []; let ln = ''; String(txt).split(/\s+/).forEach(w => { const t = ln ? ln + ' ' + w : w; if (x.measureText(t).width > 760 && ln) { lines.push(ln); ln = w; } else ln = t; }); if (ln) lines.push(ln); } while ((lines.length * fs * 1.1 > 270 || lines.some(l => x.measureText(l).width > 780)) && fs > 26);
    x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineJoin = 'round';
    lines.forEach((l, i) => {
      const y = 222 + (i - (lines.length - 1) / 2) * fs * 1.1;
      x.shadowColor = '#ffffff'; x.shadowBlur = 16; x.fillStyle = '#2f7fe6'; x.fillText(l, 512, y);
      x.shadowBlur = 0; x.strokeStyle = 'rgba(20,70,190,0.55)'; x.lineWidth = 2; x.strokeText(l, 512, y);
    });
    this.big.material.map.needsUpdate = true; this.big.visible = true; this.bigK = 0;
  },
  // Cuadro negro con lo que piensa ella (se dibuja sobre la escena)
  think(txt) { this.caption = txt ? { txt: String(txt), k: 0 } : null; },
  // Barra inferior mínima durante el Muro: un botón o un campo para responder
  bar(html) { const w = $('#sys-win'); w.className = 'sys-win mini'; w.innerHTML = html; $('#sys').classList.add('on', 'low'); },
  wallMsg(i) {
    const M = CONFIG.MURO_MENSAJES || [];
    if (i >= M.length) return this.ask();
    const m = typeof M[i] === 'string' ? { muro: M[i] } : M[i];
    this.setBig(m.muro || '…'); this.think(m.ella); Sfx.thud(false); this.shake = 0.25;
    this.bar(`<button class="sys-btn" id="w-next">[ continuar ]</button>`);
    $('#w-next').addEventListener('click', () => { Sfx.click(); $('#sys').classList.remove('on'); this.think(null); this.later(() => this.wallMsg(i + 1), 250); });
  },
  ask() {
    const F = CONFIG.MURO_FINAL || {}, max = F.intentos || 4, left = max + 1 - this.fails;
    this.setBig(F.pregunta || '¿QUIÉN?'); this.think(F.aviso || 'TENGO QUE DAR LA RESPUESTA CORRECTA… O ME VA A EXPULSAR.'); Sfx.thud(true); this.shake = 0.35;
    this.bar(`<div class="sys-voz">[ El Muro exige la respuesta correcta ]</div><div class="sys-note" style="color:#ffd27a">⚠ Si fallas más de ${max} veces serás expulsada · Te queda${left === 1 ? '' : 'n'} ${left} intento${left === 1 ? '' : 's'}</div>
      <textarea class="sys-in" id="w-in" rows="1" maxlength="200" placeholder="Tu respuesta…"></textarea><div class="sys-note" id="w-note"></div><button class="sys-btn" id="w-send">[ Responder al Muro ]</button>`);
    $('#w-send').addEventListener('click', () => {
      const v = $('#w-in').value.trim(); if (!v) { Sfx.error(); $('#w-note').textContent = 'El Muro espera una respuesta.'; return; }
      $('#w-in').blur(); $('#sys').classList.remove('on'); this.think(null);
      const ok = this.tiene(this.norm(v), F.correctas || []);
      notificarPorCorreo('Muro - Respuesta final', { pregunta: F.pregunta || '', respuesta: v, resultado: ok ? 'CORRECTA: el Muro se abrió' : `incorrecta (fallo ${this.fails + 1} de ${max + 1})`, fecha: new Date().toLocaleString() });
      if (ok) this.open(); else this.fail(v);
    });
  },
  // A veces el Muro le devuelve la pregunta. Conteste lo que conteste: "Entiendo."
  why() {
    const F = CONFIG.MURO_FINAL || {}, q = F.porque || '¿POR QUÉ HACES ESAS PREGUNTAS?'; this.whyDone = true;
    this.setBig(q); Sfx.sys(); this.shake = 0.2;
    this.bar(`<div class="sys-voz">[ ${esc(this.voz())} ]</div><textarea class="sys-in" id="w-in" rows="1" maxlength="300" placeholder="Contéstale…"></textarea><div class="sys-note" id="w-note"></div><button class="sys-btn" id="w-send">[ Contestar ]</button>`);
    $('#w-send').addEventListener('click', () => {
      const v = $('#w-in').value.trim(); if (!v) { Sfx.error(); $('#w-note').textContent = 'Escribe algo.'; return; }
      $('#w-in').blur(); $('#sys').classList.remove('on'); this.engrave(v);
      notificarPorCorreo('Muro - Le preguntó «' + q + '»', { pregunta: q, respuesta: v, lo_que_le_contesto: F.entiendo || 'ENTIENDO.', fecha: new Date().toLocaleString() });
      this.setBig(F.entiendo || 'ENTIENDO.'); Sfx.sys();
      this.later(() => this.ask(), 2200);
    });
  },
  // Camino 1: THUD THUD BANG — golpea el Muro, rayos, sacudida y ráfagas de hojas que la envuelven
  fail(v) {
    const F = CONFIG.MURO_FINAL || {}, O = F.onomatopeyas && F.onomatopeyas.length ? F.onomatopeyas : ['THUD', 'THUD', 'BANG'], fl = F.fallo && F.fallo.length ? F.fallo : ['NO.'], max = F.intentos || 4;
    this.fails++; const fuera = this.fails > max;
    this.setBig(fuera ? (F.expulsion || 'SE ACABARON LOS INTENTOS.') : fl[(this.fails - 1) % fl.length]); this.storm = 2.6; this.pound = 1.5;
    const SL = [[0.3, 0.13, -0.09], [0.72, 0.15, 0.07], [0.34, 0.8, -0.05]];
    O.forEach((txt, i) => this.later(() => {
      const big = i === O.length - 1, p = big ? SL[2] : SL[i % 2]; Sfx.thud(big); Sfx.zap(); this.shake = big ? 1.1 : 0.6; this.flash = big ? 0.5 : 0.22;
      this.ono.push({ txt, x: p[0], y: p[1], r: p[2], life: 1.9, max: 1.9, s: big ? 1.25 : 1 });
      this.cv.classList.add('shake'); this.later(() => this.cv.classList.remove('shake'), 380);
    }, i * 420));
    const P = this.pageTextures(), chip = (() => { const c = document.createElement('canvas'); c.width = 128; c.height = 32; const x = c.getContext('2d'); x.fillStyle = '#4fb8ff'; for (let px = 4; px < 124;) { const w = 6 + Math.random() * 18; x.fillRect(px, 10, w, 10); px += w + 5; } return new THREE.CanvasTexture(c); })();
    for (let i = 0; i < 40; i++) {
      const txt = i % 3 === 0, m = new THREE.Mesh(new THREE.PlaneGeometry(txt ? 0.8 : 0.42, txt ? 0.2 : 0.6), new THREE.MeshBasicMaterial({ map: txt ? chip : P[i % 5], side: THREE.DoubleSide, transparent: true, fog: false, color: txt ? 0xffffff : 0xdfe8ff }));
      G.scene.add(m); this.swirl.push({ m, a: Math.random() * 6.28, r: rand(0.8, 2.4), y: rand(-0.2, 2.6), v: rand(3, 7) * (i % 2 ? 1 : -1), life: 2.9, from: new V3(rand(-8, 8), rand(-2, 8), -15) });
    }
    if (fuera) {
      // Demasiados fallos: el Muro la expulsa y sale volando hasta el Lobby
      notificarPorCorreo('Muro - Fue EXPULSADA por fallar demasiado 💥', { fallos: String(this.fails), ultima_respuesta: v || '', nota: 'Arriba de las escaleras le aparece «Volver a donde te quedaste».', fecha: new Date().toLocaleString() });
      this.later(() => this.knock(), 2600); return;
    }
    const ask = String(v || '').indexOf('?') >= 0 || (this.fails === 2 && !this.whyDone) || Math.random() < 0.25;
    this.later(() => ask ? this.why() : this.ask(), 3300);
  },
  // Camino 2: el Muro se parte por la mitad con luz cian y al fondo espera la figura
  open() {
    const F = CONFIG.MURO_FINAL || {}; this.phase = 'open';
    this.setBig(F.acierto || '…'); Sfx.unlock(); this.flash = 0.5; this.storm = 1.2;
    this.later(() => {
      const S = G.scene; this.openT = 0; Sfx.boom(); Sfx.zap(); this.shake = 0.8; this.big.visible = false;
      S.fog = new THREE.Fog(0x01101e, 16, 90);
      const c = document.createElement('canvas'); c.width = 64; c.height = 256; const x = c.getContext('2d'), g = x.createLinearGradient(0, 0, 64, 0);
      g.addColorStop(0, 'rgba(60,200,255,0)'); g.addColorStop(0.5, 'rgba(210,250,255,1)'); g.addColorStop(1, 'rgba(60,200,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 256);
      this.luz = new THREE.Mesh(new THREE.PlaneGeometry(1, 80), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })); this.luz.position.set(0, 4, -18); S.add(this.luz);
      const pl = new THREE.PointLight(0x5fd8ff, 2.2, 60); pl.position.set(0, 4, -14); S.add(pl);
      const n = 260, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) a.set([rand(-6, 6), rand(-3, 10), rand(-60, -17)], i * 3);
      const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.BufferAttribute(a, 3));
      this.chispas = new THREE.Points(pg, new THREE.PointsMaterial({ color: 0x8fe6ff, size: 0.16, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })); S.add(this.chispas);
      this.buildFigure(); this.buildExit();
    }, 1500);
    // Ya no hay botón: ella camina sola y decide a cuál de los dos lados ir
    this.later(() => { this.walk = true; this.think(F.muevete || 'PUEDO MOVERME. TENGO QUE ELEGIR HACIA DÓNDE IR.'); Sfx.setMusic('finale'); this.later(() => this.think(null), 5200); }, 4600);
  },
  // Material con shader: energía que corre (senderos del suelo) o cortina de luz (puerta)
  energia(col, modo) {
    return new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, uniforms: { t: { value: 0 }, c: { value: new THREE.Color(col) }, a: { value: 0 } },
      vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: 'uniform float t; uniform float a; uniform vec3 c; varying vec2 vUv;' +
        'float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }' +
        'float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h(i), h(i + vec2(1.0, 0.0)), f.x), mix(h(i + vec2(0.0, 1.0)), h(i + vec2(1.0, 1.0)), f.x), f.y); }' +
        (modo === 'puerta'
          ? 'void main(){ float e = smoothstep(0.0, 0.5, vUv.x) * smoothstep(1.0, 0.5, vUv.x); float w = n(vec2(vUv.x * 5.0, vUv.y * 7.0 - t * 1.6)) * 0.6 + n(vec2(vUv.x * 11.0 + t, vUv.y * 16.0 - t * 2.4)) * 0.4; float rim = pow(1.0 - e, 3.0); gl_FragColor = vec4(c + vec3(w * 0.35), a * (0.3 + 0.7 * w) * (0.35 + 0.65 * e) + a * rim * 0.5); }'
          : 'void main(){ float e = smoothstep(0.0, 0.4, vUv.x) * smoothstep(1.0, 0.6, vUv.x); float s = pow(0.5 + 0.5 * sin(vUv.y * 46.0 - t * 5.0), 4.0); float w = n(vec2(vUv.x * 4.0, vUv.y * 22.0 - t * 2.0)); float f = smoothstep(0.0, 0.06, vUv.y) * smoothstep(1.0, 0.75, vUv.y); gl_FragColor = vec4(c, a * e * f * (0.18 + 0.6 * s + 0.35 * w)); }')
    });
  },
  FIG: { x: -6.5, z: -46 }, EXIT: { x: 6.5, z: -46 }, ARM_UP: 2.4,
  // La otra opción: una puerta de luz con el letrero LA SALIDA, y los dos senderos que salen del Muro
  buildExit() {
    const S = G.scene, E = this.EXIT, g = new THREE.Group(), fr = new THREE.MeshBasicMaterial({ color: 0xfff1c9, fog: false });
    [[-1.7, 3, 0.22, 6], [1.7, 3, 0.22, 6], [0, 6.1, 3.62, 0.22]].forEach(([x, y, w, h]) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.22), fr); b.position.set(x, y, 0); g.add(b); });
    const luz = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 6), this.energia(0xffe2a0, 'puerta')); luz.position.set(0, 3, 0); g.add(luz); this.flows.push(luz.material);
    const c = document.createElement('canvas'); c.width = 512; c.height = 128; const x = c.getContext('2d');
    x.font = '900 78px "Arial Black",Impact,sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.shadowColor = '#ffb347'; x.shadowBlur = 22; x.fillStyle = '#fff6dc'; x.fillText('LA SALIDA', 256, 66); x.fillText('LA SALIDA', 256, 66);
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(6.4, 1.6), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false, fog: false })); sign.position.set(0, 7.3, 0); g.add(sign);
    const pl = new THREE.PointLight(0xffd9a0, 1.4, 22); pl.position.set(0, 3, 2); g.add(pl);
    g.position.set(E.x, -0.6, E.z); g.rotation.y = -0.22; S.add(g); this.door = g;
    [[this.FIG, 0x4fd2ff], [E, 0xffd08a]].forEach(([T, col]) => {
      const z0 = -19, dx = T.x, dz = T.z + 3 - z0, L = Math.hypot(dx, dz), m = new THREE.Mesh(new THREE.PlaneGeometry(1.7, L), this.energia(col, 'camino'));
      m.rotation.x = -Math.PI / 2; m.rotation.z = -Math.atan2(dx, -dz); m.position.set(dx / 2, -0.55, z0 + dz / 2); S.add(m); this.flows.push(m.material);
    });
  },
  // La figura del fondo: abrigo blanco largo ondeando, pelo negro y chispas azules. De espaldas, casi de perfil.
  buildFigure() {
    const g = new THREE.Group(), W = 0xf5f7fc, K = 0x12121a, skin = 0xf0d6c2, tails = [];
    put(box(0.2, 1.15, 0.22, K), -0.14, 0.58, 0, g); put(box(0.2, 1.15, 0.22, K), 0.14, 0.58, 0, g);
    put(box(0.74, 1.0, 0.36, W), 0, 1.62, 0, g); put(box(0.84, 0.16, 0.44, W), 0, 2.14, 0, g);
    [-0.48, 0.48].forEach(x => { put(box(0.2, 0.98, 0.22, W), x, 1.6, 0, g); put(box(0.16, 0.14, 0.18, skin), x, 1.04, 0, g); });
    put(box(0.34, 0.4, 0.34, skin), 0, 2.42, 0, g);
    put(box(0.42, 0.2, 0.42, K), 0, 2.66, -0.02, g); put(box(0.42, 0.34, 0.14, K), 0, 2.46, -0.2, g);
    for (let i = 0; i < 9; i++) { const a = i / 9 * Math.PI * 2, s = put(cone(0.09, 0.3, K, 5), Math.cos(a) * 0.17, 2.74 + (i % 2) * 0.05, Math.sin(a) * 0.17 - 0.02, g); s.rotation.set(Math.sin(a) * 0.7, 0, -Math.cos(a) * 0.7); }
    [[-0.3, -0.19], [-0.1, -0.2], [0.1, -0.2], [0.3, -0.19], [-0.38, 0], [0.38, 0], [-0.26, 0.18], [0.26, 0.18]].forEach(([x, z], i) => {
      const p = new THREE.Group(); p.position.set(x, 1.14, z); put(box(0.22, 1.2, 0.05, W), 0, -0.6, 0, p); g.add(p); tails.push({ p, i, back: z < 0 });
    });
    const L = new THREE.PointLight(0x7fe0ff, 1.8, 16); L.position.set(0, 2, 1.5); g.add(L);
    g.scale.setScalar(1.18); g.position.set(this.FIG.x, 0.2, this.FIG.z); g.rotation.y = Math.PI * 0.86; G.scene.add(g);
    this.fig = { g, tails };
  },
  finale() {
    if (this.ended) return; this.ended = true; this.walk = false; this.think(null);
    const F = CONFIG.MURO_FINAL || {};
    this.flash = 1; this.shake = 1; Sfx.boom(); Sfx.zap(); Sfx.setMusic(null);
    $('#sys').classList.remove('low');
    this.later(() => this.say(F.mensajeFinal || 'Tú no pediste nada de esto.\n\nAlguien lo creó pensando en ti, y te lo dimos.', () => this.knock(), '[ … ]'), 700);
    notificarPorCorreo('Muro - Eligió caminar hacia la figura 🌌', { mensaje: 'Acertó la respuesta, el Muro se abrió y entre los dos lados eligió acercarse a la figura. Le dijo: ' + (F.mensajeFinal || ''), intentos_fallidos: String(this.fails), palabras_en_el_muro: (Save.data.ep2.muro || []).map(m => '· ' + m.t).join('\n') || '(ninguna)', fecha: new Date().toLocaleString() });
  },
  // Eligió la puerta: sale con calma, sin destello ni caída
  salir() {
    if (this.ended) return; this.ended = true; this.walk = false; this.think(null);
    const F = CONFIG.MURO_FINAL || {};
    Sfx.unlock(); this.veilCol = '255,244,220'; this.veilTo = 0.55; $('#sys').classList.remove('low');
    notificarPorCorreo('Muro - Eligió LA SALIDA 🚪', { mensaje: 'Acertó la respuesta, el Muro se abrió y entre los dos lados eligió la puerta de La Salida.', intentos_fallidos: String(this.fails), palabras_en_el_muro: (Save.data.ep2.muro || []).map(m => '· ' + m.t).join('\n') || '(ninguna)', fecha: new Date().toLocaleString() });
    this.later(() => this.say(F.salida || 'Elegiste la salida.', () => { this.veilTo = 1; this.later(() => G.go('lobby', { at: 'stairs' }), 900); }, '[ Salir ]'), 900);
  },
  // El destello la lanza hacia atrás, atraviesa las nubes y cae al Lobby
  knock() {
    this.phase = 'fall'; this.fallT = 0; this.flash = 1; this.walk = false; this.think(null); $('#sys').classList.remove('on'); Sfx.boom(); Sfx.thud(true);
    this.veilCol = '235,245,255'; this.later(() => { this.veilTo = 1; }, 900);
    this.later(() => G.setMode('lobby', { fall: true }), 2300);
  },

  /* ============================================================ por cuadro */
  update(dt) {
    this.t += dt; const t = this.t, ease = k => k * k * (3 - 2 * k);
    this.veil += clamp(this.veilTo - this.veil, -dt / 1.4, dt / 1.4);
    if (this.shake > 0) this.shake = Math.max(0, this.shake - dt * 1.3);
    if (this.flash > 0) this.flash = Math.max(0, this.flash - dt * 1.1);
    if (this.storm > 0) this.storm -= dt;
    if (this.phase === 'cards') { this.stepCards(dt); this.draw(); return; }
    this.float(dt);
    this.dust.forEach((p, i) => { p.y -= p.v * dt; if (p.y < -0.05) this.dust[i] = this.mote(); });
    for (let i = this.rise.length - 1; i >= 0; i--) { const r = this.rise[i]; r.k += dt / 3.2; if (r.k >= 1) { this.wall.push(r.e); if (this.wall.length > 40) this.wall.shift(); this.rise.splice(i, 1); } }
    // El Muro se forma: el vacío se contrae hacia atrás y las hojas vuelan a su sitio
    if (this.wallT >= 0) {
      this.wallT += dt; const back = ease(clamp(this.wallT / 0.55, 0, 1));
      // Luego flota hasta quedar pegada al Muro, con las manos sobre las hojas
      if (this.phase === 'wall') this.avZ = -14.5 * ease(clamp((this.wallT - 2.6) / 1.9, 0, 1));
      this.walkK = clamp(this.walkK + (this.walk || this.ended || (this.phase === 'gal' && this.wallT > 3) ? dt : -dt) / 1.2, 0, 1); const wk = ease(this.walkK), C0 = this.cam0;
      const cerca = this.phase === 'wall' ? ease(clamp((this.wallT - 2.6) / 1.9, 0, 1)) : this.phase === 'fall' ? 0 : 1;
      this.camP.z = lerp(C0.pz + back * 3.4 - cerca * 1.6, 6.2, wk); this.camP.y = lerp(C0.py + back * 0.7, 3.1, wk); this.camL.y = lerp(C0.ly + back * 1.6 - cerca * 1.3, 1.7, wk);
      this.camP.x = lerp(C0.px, 0, wk); this.camL.x = lerp(C0.lx, 0, wk);
      if (this.pound > 0) this.pound -= dt;
      if (this.caption) this.caption.k = Math.min(1, this.caption.k + dt * 4);
      const og = this.openT >= 0 ? ease(clamp(this.openT / 2.8, 0, 1)) : 0;
      this.glows.forEach(g => { const k = clamp((this.wallT - g.d) / 0.8, 0, 1); g.m.material.opacity = k * (1 - og) * (0.55 + 0.3 * Math.sin(t * 2.3 + g.ph) + (this.storm > 0 ? 0.3 : 0)); g.m.position.x = g.x0 + g.side * 10 * og; });
      G.camera.fov = (innerWidth < innerHeight ? 72 : 60) + Math.sin(Math.min(1, this.wallT / 0.5) * Math.PI) * 14; G.camera.updateProjectionMatrix();
      const op = this.openT >= 0 ? ease(clamp(this.openT / 2.8, 0, 1)) : 0;
      this.pages.forEach(p => {
        const k = ease(clamp((this.wallT - p.d) / 1.05, 0, 1));
        p.m.position.lerpVectors(p.from, p.slot, k); p.m.position.x += p.side * p.off * op;
        p.m.rotation.set((1 - k) * p.spin, (1 - k) * p.spin * 0.7, p.rz + (1 - k) * p.spin * 0.5);
        if (this.phase === 'gal') { p.m.rotation.z += Math.sin(t * 1.2 + p.d * 9) * 0.02 * k; return; }                           // la galería va a todo color
        const f = this.storm > 0 || Math.random() < 0.012 ? 1.3 : 1; p.m.material.color.setRGB(0.4 * f, 0.6 * f, 0.98 * f);     // hojas teñidas de azul, con destellos
      });
      this.back.forEach(b => { b.m.position.x = b.side * (80 + 9 * op); });
      if (this.big && this.big.visible) { this.bigK = Math.min(1, this.bigK + dt * 5); const s = 1.3 - 0.3 * ease(this.bigK); this.big.scale.set(s, s, 1); this.big.material.opacity = this.bigK * (0.9 + Math.sin(t * 22) * 0.1); }
    }
    if (this.openT >= 0) {
      this.openT += dt; const op = ease(clamp(this.openT / 2.8, 0, 1));
      if (this.luz) { this.luz.scale.x = 0.5 + op * 15; this.luz.material.opacity = (0.75 + Math.sin(t * 9) * 0.12) * (1 - 0.9 * this.walkK); }
      if (this.chispas) { const a = this.chispas.geometry.attributes.position.array; for (let i = 1; i < a.length; i += 3) { a[i] += dt * 1.2; if (a[i] > 10) a[i] = -3; } this.chispas.geometry.attributes.position.needsUpdate = true; }
      if (this.fig) this.fig.tails.forEach(o => { o.p.rotation.x = (o.back ? 0.32 : -0.1) + Math.sin(t * 2.6 + o.i) * 0.2; o.p.rotation.z = Math.sin(t * 2.1 + o.i * 1.7) * 0.14; });
      this.flows.forEach(m => { m.uniforms.t.value = t; m.uniforms.a.value = Math.min(1, m.uniforms.a.value + dt * 0.6); });
      if (this.door) this.door.children[4].position.y = 7.3 + Math.sin(t * 1.4) * 0.12;
      let jx = 0, jz = 0;
      if (this.walk) {
        // Camina sola: arrastrar el dedo en cualquier parte (joystick) o WASD / flechas
        const id = Object.keys(this.ptrs)[0], K = Input.keys;
        if (id) { const p = this.ptrs[id]; jx = (p.x - p.x0) / 60; jz = (p.y - p.y0) / 60; }
        if (K.KeyA || K.ArrowLeft) jx -= 1; if (K.KeyD || K.ArrowRight) jx += 1; if (K.KeyW || K.ArrowUp) jz -= 1; if (K.KeyS || K.ArrowDown) jz += 1;
        const l = Math.hypot(jx, jz); if (l > 1) { jx /= l; jz /= l; }
        if (l > 0.12) {
          // Antes de cruzar el hueco del Muro no puede abrirse hacia los lados
          const lim = this.avZ > -18.5 ? 2.2 : 11;
          this.avX = clamp(this.avX + jx * 6.4 * dt, -lim, lim); this.avZ = clamp(this.avZ + jz * 6.4 * dt, -43.6, -13);
          const d = ((Math.atan2(jx, jz) - this.face + Math.PI * 3) % (Math.PI * 2)) - Math.PI; this.face += d * Math.min(1, dt * 9);
        }
        if (Math.hypot(this.avX - this.FIG.x, this.avZ - this.FIG.z) < 4) this.finale();
        else if (Math.hypot(this.avX - this.EXIT.x, this.avZ - this.EXIT.z) < 3.6) this.salir();
      }
      this.moving = lerp(this.moving, Math.min(1, Math.hypot(jx, jz)) > 0.12 ? 1 : 0, Math.min(1, dt * 8));
      this.camX = lerp(this.camX, this.avX, Math.min(1, dt * 4));
    }
    if (this.phase === 'gal') {
      // Camina libre frente a la pared de cartas (dedo o WASD)
      let jx = 0, jz = 0;
      if (this.walk) {
        const id = Object.keys(this.ptrs)[0], K = Input.keys;
        if (id) { const p = this.ptrs[id]; jx = (p.x - p.x0) / 60; jz = (p.y - p.y0) / 60; }
        if (K.KeyA || K.ArrowLeft) jx -= 1; if (K.KeyD || K.ArrowRight) jx += 1; if (K.KeyW || K.ArrowUp) jz -= 1; if (K.KeyS || K.ArrowDown) jz += 1;
        const l = Math.hypot(jx, jz); if (l > 1) { jx /= l; jz /= l; }
        if (l > 0.2) {
          this.avX = clamp(this.avX + jx * 5.5 * dt, -12, 12); this.avZ = clamp(this.avZ + jz * 5.5 * dt, -13.4, 2);
          const d = ((Math.atan2(jx, jz) - this.face + Math.PI * 3) % (Math.PI * 2)) - Math.PI; this.face += d * Math.min(1, dt * 9);
        } else jx = jz = 0;
      }
      this.moving = lerp(this.moving, Math.hypot(jx, jz) > 0.2 ? 1 : 0, Math.min(1, dt * 8));
      this.camX = lerp(this.camX, this.avX, Math.min(1, dt * 4));
      if (this.brillos) { const a = this.brillos.geometry.attributes.position.array; for (let i = 1; i < a.length; i += 3) { a[i] += dt * (0.4 + (i % 5) * 0.12); if (a[i] > 11) a[i] = -2; } this.brillos.geometry.attributes.position.needsUpdate = true; this.brillos.material.opacity = 0.7 + Math.sin(t * 2) * 0.2; }
    }
    if (this.phase === 'fall') { this.fallT += dt; this.avZ += dt * (6 + this.fallT * 40); this.shake = 0.5; }
    for (let i = this.swirl.length - 1; i >= 0; i--) {
      const s = this.swirl[i]; s.life -= dt; s.a += s.v * dt; const k = clamp((2.9 - s.life) / 0.5, 0, 1), o = clamp(s.life / 0.6, 0, 1);
      const tx = Math.cos(s.a) * s.r, tz = Math.sin(s.a) * s.r + this.avZ;
      s.m.position.set(lerp(s.from.x, tx, k), lerp(s.from.y, s.y + Math.sin(s.a * 1.3) * 0.3, k), lerp(s.from.z, tz, k)); s.m.rotation.set(s.a, s.a * 1.7, s.a * 0.6); s.m.material.opacity = o;
      if (s.life <= 0) { G.scene.remove(s.m); s.m.geometry.dispose(); s.m.material.dispose(); this.swirl.splice(i, 1); }
    }
    for (let i = this.ono.length - 1; i >= 0; i--) { this.ono[i].life -= dt; if (this.ono[i].life <= 0) this.ono.splice(i, 1); }
    this.draw();
  },
  draw() {
    const cv = this.cv, x = this.ctx, vw = innerWidth, vh = innerHeight, dpr = Math.min(window.devicePixelRatio || 1, 2), t = this.t;
    const pw = Math.round(vw * dpr), ph = Math.round(vh * dpr);
    if (cv.width !== pw || cv.height !== ph) { cv.width = pw; cv.height = ph; }
    x.setTransform(dpr, 0, 0, dpr, 0, 0); x.clearRect(0, 0, vw, vh);
    const veil = () => { if (this.veil > 0.003) { x.globalAlpha = 1; x.fillStyle = `rgba(${this.veilCol},${this.veil})`; x.fillRect(0, 0, vw, vh); } };
    if (this.phase === 'cards') { veil(); return; }

    if (this.phase === 'void') {
      // Letras y chispas tenues flotando en la oscuridad + lo que ella ha escrito, grabado alrededor
      x.textAlign = 'center'; x.fillStyle = '#fff';
      this.dust.forEach(p => { x.globalAlpha = p.a * (0.6 + 0.4 * Math.sin(t * 1.4 + p.ph)); x.font = `${p.s}px Georgia,serif`; x.fillText(p.c, p.x * vw + Math.sin(t * 0.5 + p.ph) * 8, p.y * vh); });
      const word = (e, px, py, a, glowK) => {
        x.save(); x.translate(px, py); x.rotate(e.r); x.globalAlpha = a; x.font = `italic ${e.s}px Georgia,serif`; x.shadowColor = '#bfefff'; x.shadowBlur = 6 + glowK * 18; x.fillStyle = '#eafaff';
        const lines = []; let ln = ''; e.t.split(/\s+/).forEach(w => { const tt = ln ? ln + ' ' + w : w; if (x.measureText(tt).width > Math.min(240, vw * 0.44) && ln) { lines.push(ln); ln = w; } else ln = tt; }); if (ln) lines.push(ln);
        lines.slice(0, 4).forEach((l, i) => x.fillText(l, 0, i * e.s * 1.3)); x.restore();
      };
      this.wall.forEach((e, i) => word(e, e.x * vw, e.y * vh, 0.3 + 0.1 * Math.sin(t * 0.8 + i), 0));
      this.rise.forEach(r => { const k = r.k * r.k * (3 - 2 * r.k); word(r.e, lerp(vw / 2, r.e.x * vw, k), lerp(vh * 0.62, r.e.y * vh, k) - Math.sin(k * Math.PI) * 30, lerp(1, 0.42, k), 1 - k); });
      x.globalAlpha = 1;
    } else {
      // Rayos eléctricos azules recorriendo el muro
      this.boltT -= 1 / 60;
      if (this.boltT <= 0) {
        this.boltT = 0.07; this.bolts = []; const n = this.phase === 'gal' ? 0 : this.storm > 0 ? 6 : (Math.random() < 0.4 ? 2 : 0);
        for (let b = 0; b < n; b++) { const pts = []; let bx = rand(0, vw), by = rand(0, vh * 0.2); const dx = rand(-0.6, 0.6); for (let i = 0; i < 11; i++) { pts.push([bx, by]); bx += (dx + rand(-0.9, 0.9)) * vw * 0.07; by += rand(0.03, 0.1) * vh; } this.bolts.push(pts); }
        if (n && Math.random() < 0.3) Sfx.zap();
      }
      x.lineJoin = 'round'; x.lineCap = 'round'; x.shadowColor = '#2a9cff'; x.shadowBlur = 22;
      this.bolts.forEach(pts => { [[7, 'rgba(60,160,255,0.55)'], [2.5, '#eafaff']].forEach(([lw, col]) => { x.strokeStyle = col; x.lineWidth = lw; x.beginPath(); pts.forEach((p, i) => i ? x.lineTo(p[0], p[1]) : x.moveTo(p[0], p[1])); x.stroke(); }); });
      x.shadowBlur = 0;
      // Líneas de velocidad hacia el centro cuando todo tiembla
      if (this.shake > 0.3 && this.phase === 'wall') {
        x.strokeStyle = 'rgba(210,235,255,0.5)'; x.lineWidth = 1.5; x.globalAlpha = Math.min(1, this.shake);
        for (let i = 0; i < 46; i++) { const a = Math.random() * 6.283, r0 = Math.max(vw, vh) * rand(0.42, 0.6), r1 = r0 + Math.max(vw, vh) * rand(0.15, 0.4); x.beginPath(); x.moveTo(vw / 2 + Math.cos(a) * r0, vh / 2 + Math.sin(a) * r0); x.lineTo(vw / 2 + Math.cos(a) * r1, vh / 2 + Math.sin(a) * r1); x.stroke(); }
        x.globalAlpha = 1;
      }
      // Onomatopeyas de cómic: letras azul marino enormes con borde claro, arriba y abajo
      this.ono.forEach(o => {
        const a = clamp(o.life / 0.4, 0, 1), pop = 1 + Math.max(0, o.life - (o.max - 0.15)) * 4, fs = Math.min(vw * 0.21, 150) * o.s;
        x.save(); x.translate(o.x * vw + (Math.random() - 0.5) * 3, o.y * vh); x.rotate(o.r); x.scale(pop, pop * 1.12); x.globalAlpha = a; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = `italic 900 ${fs}px Impact,"Arial Black",sans-serif`;
        x.lineJoin = 'round'; x.shadowColor = 'rgba(0,0,0,0.85)'; x.shadowBlur = 18; x.strokeStyle = '#0a0f24'; x.lineWidth = fs * 0.2; x.strokeText(o.txt, 0, 0);
        x.shadowBlur = 0; x.strokeStyle = '#cfdcf5'; x.lineWidth = fs * 0.1; x.strokeText(o.txt, 0, 0);
        const g = x.createLinearGradient(0, -fs / 2, 0, fs / 2); g.addColorStop(0, '#07102e'); g.addColorStop(0.55, '#16306f'); g.addColorStop(1, '#2f66c4'); x.fillStyle = g; x.fillText(o.txt, 0, 0); x.restore();
      });
      x.globalAlpha = 1;
      // Cuadro negro: lo que piensa ella
      if (this.caption) {
        const c = this.caption, fs = clamp(vw * 0.042, 15, 22), maxW = Math.min(vw * 0.8, 460); x.font = `800 ${fs}px "Segoe UI",system-ui,sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle';
        const ls = []; let ln = ''; c.txt.split(/\s+/).forEach(w => { const tt = ln ? ln + ' ' + w : w; if (x.measureText(tt).width > maxW - 36 && ln) { ls.push(ln); ln = w; } else ln = tt; }); if (ln) ls.push(ln);
        const bw = Math.min(maxW, Math.max(...ls.map(l => x.measureText(l).width)) + 44), bh = ls.length * fs * 1.35 + 26, cy = this.walk ? vh * 0.2 : Math.max(bh / 2 + 8, vh - ($('#sys-win').offsetHeight || 90) - bh / 2 - 34);
        x.save(); x.translate(vw / 2, cy); x.scale(1, c.k); x.globalAlpha = c.k; x.fillStyle = 'rgba(0,0,0,0.92)'; x.fillRect(-bw / 2, -bh / 2, bw, bh); x.strokeStyle = '#e8eefc'; x.lineWidth = 2; x.strokeRect(-bw / 2 + 4, -bh / 2 + 4, bw - 8, bh - 8);
        x.fillStyle = '#fff'; ls.forEach((l, i) => x.fillText(l, 0, (i - (ls.length - 1) / 2) * fs * 1.35)); x.restore(); x.globalAlpha = 1;
      }
      // Mientras camina: aviso de cómo moverse y el joystick bajo su dedo
      if (this.walk) {
        x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = '800 15px "Segoe UI",system-ui,sans-serif'; x.shadowColor = '#000'; x.shadowBlur = 8; x.fillStyle = '#eafaff'; x.globalAlpha = 0.75 + 0.25 * Math.sin(t * 3);
        x.fillText(vw < 620 ? 'Arrastra el dedo para moverte' : 'Muévete: arrastra el dedo por la pantalla  ·  PC: W A S D', vw / 2, vh - 34); x.shadowBlur = 0; x.globalAlpha = 1;
        const id = Object.keys(this.ptrs)[0];
        if (id) { const p = this.ptrs[id], dx = p.x - p.x0, dy = p.y - p.y0, l = Math.max(1, Math.hypot(dx, dy)), m = Math.min(l, 60); x.strokeStyle = 'rgba(200,240,255,0.7)'; x.lineWidth = 3; x.beginPath(); x.arc(p.x0, p.y0, 60, 0, 7); x.stroke(); x.fillStyle = 'rgba(160,225,255,0.75)'; x.beginPath(); x.arc(p.x0 + dx / l * m, p.y0 + dy / l * m, 24, 0, 7); x.fill(); }
      }
    }
    if (this.flash > 0) { x.fillStyle = `rgba(190,235,255,${Math.min(1, this.flash)})`; x.fillRect(0, 0, vw, vh); }
    veil();
  }
};
G.modes.cielo = Cielo;
