'use strict';
/* =====================================================================
   CASA NEGRA: DEPARTAMENTO CYBERPUNK 2D
   100 % tocar-y-listo: sin joystick ni botones. Ella toca un objeto y su
   avatar camina hasta ahí y hace la animación sola.
   ===================================================================== */
const Room = {
  W: 1200, H: 576, S: 176, FLOOR: 494, AH: 150,
  // Climas del ventanal (se cambian tocándolo)
  WEATHER: ['🌧️ Lluvia nocturna', '🌅 Amanecer / Día', '🌇 Atardecer cálido', '✨ Noche estrellada'],
  RAIN: 0, DAY: 1, SUNSET: 2, NIGHT: 3,
  PANES: [[398, 142, 104, 256], [508, 142, 266, 256], [780, 142, 112, 256]],
  // Lugares por donde anda la Michi
  SPOTS: {
    window: { x: 766, y: 399 }, vanity: { x: 478, y: 363 }, sofa: { x: 132, y: 372 },
    bed: { x: 940, y: 398, walkTo: 1004, loaf: true }, floorA: { x: 372, y: 494 }, floorB: { x: 846, y: 494 }
  },
  SOFA: { x: 186, hx: 258, sy: 418 }, BED: { x: 948, hx: 1118, sy: 404 }, VANITY: 408, JUKE: 621, MIRROR: { x: 431, y: 300 },
  cv: null, ctx: null, bg: null, city: [], weather: 0, t: 0, s: 1, ox: 0, oy: 0, cam: 0, maxCam: 0, manual: 0, ptr: null,
  av: null, cat: null, fx: [], glows: [], playing: false, hintT: 0, ready: false, zT: 0,

  /* ------------------------------------------------------------ ciclo */
  init() {
    this.ready = true;
    const cv = this.cv = $('#room-canvas'); this.ctx = cv.getContext('2d');
    cv.addEventListener('pointerdown', e => {
      e.preventDefault(); Sfx.init();
      try { cv.setPointerCapture(e.pointerId); } catch (_) { }
      this.ptr = { id: e.pointerId, x: e.clientX, x0: e.clientX, y0: e.clientY, drag: false };
    });
    cv.addEventListener('pointermove', e => {
      const p = this.ptr; if (!p || p.id !== e.pointerId) return;
      if (!p.drag && Math.hypot(e.clientX - p.x0, e.clientY - p.y0) > 12) p.drag = true;
      if (p.drag && this.maxCam > 0) { this.cam = clamp(this.cam - (e.clientX - p.x) / this.s, 0, this.maxCam); this.manual = 3.5; }
      p.x = e.clientX;
    });
    const up = e => {
      const p = this.ptr; if (!p || p.id !== e.pointerId) return; this.ptr = null;
      if (!p.drag && e.type === 'pointerup') this.tap((e.clientX - this.ox) / this.s, (e.clientY - this.oy) / this.s);
    };
    cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
    cv.addEventListener('contextmenu', e => e.preventDefault());
    $('#room-cancel').addEventListener('click', () => { Sfx.click(); $('#room-dialog').classList.remove('on'); });
    $('#room-spotify').addEventListener('click', () => {
      // El enlace se abre solo (es un <a target="_blank">): aquí solo se registra y se cierra el aviso
      this.playing = true; $('#room-dialog').classList.remove('on');
      Correo.casa('spotify', 'Tocó la consola verde y abrió Spotify 🎵', 30000);
      this.say('🎵 Sonando tu playlist…');
    });
    this.buildBg(); for (let w = 0; w < 4; w++) this.city[w] = this.buildCity(w);
  },
  enter() {
    G.newScene(0x05040c); G.busy = true;
    if (!this.ready) this.init();
    this.av = { x: 100, dir: 1, state: 'idle', target: 0, after: null, wt: 0, st: 0, pose: 'prone', cover: 0.3 };
    const sp = this.SPOTS.window;
    this.cat = { state: 'sit', spot: 'window', x: sp.x, y: sp.y, face: -1, t: 0, timer: rand(4, 7), segs: null, seg: 0, ph: 0, pose: 'sit', wag: 0, kind: 'walk', then: null };
    this.weather = 0; this.fx = []; this.t = 0; this.playing = false; this.cam = 0; this.manual = 0; this.ptr = null;
    $('#room-spotify').href = CONFIG.SPOTIFY_PLAYLIST_URL || 'https://open.spotify.com/';
    $('#room-dialog').classList.remove('on');
    UI.show('ov-room'); this.say('Toca cualquier cosa del cuarto ✨', 7);
    Sfx.setMusic('finale');
    Correo.casa('entrar', 'Entró a la Casa Cyberpunk 2D 🌆', 20000);
  },
  exit() { $('#room-dialog').classList.remove('on'); $('#room-msg').classList.remove('on'); this.noseT = 0; },
  say(txt, secs) { const h = $('#room-hint'); h.textContent = txt; h.style.opacity = 1; this.hintT = secs || 3; },
  update(dt) { this.t += dt; this.step(dt); this.layout(dt); this.draw(); },

  /* ----------------------------------------------------- toques y avatar */
  tap(x, y) {
    if ($('#room-dialog').classList.contains('on') || $('#room-msg').classList.contains('on')) return;
    const a = this.av, c = this.cat, F = this.FLOOR;
    if (a.state === 'hug') return;
    if (x < 0 || x > this.W || y < 0 || y > this.H) return;
    const inR = (x0, y0, x1, y1) => x > x0 && x < x1 && y > y0 && y < y1;
    // La Michi: se puede tocar sentada o mientras camina por el piso
    const catFree = c.state === 'sit' || (c.state === 'go' && c.kind === 'walk' && c.y > F - 3);
    if (catFree && Math.hypot(x - c.x, y - (c.y - 28)) < 52) {
      this.goTo(c.x + (a.x <= c.x ? -30 : 30), () => this.startHug());
      c.state = 'wait'; c.pose = 'sit'; c.segs = null; return;
    }
    if (inR(-1, 225, 48, 500)) return this.goTo(64, () => G.go('lobby', { at: 'house' }));
    if (inR(56, 366, 314, 462)) {
      if (a.state === 'sofa') { a.pose = a.pose === 'prone' ? 'side' : 'prone'; a.st = 0; Sfx.pop(); return this.say(a.pose === 'prone' ? '📱 Boca abajo con el teléfono' : '📱 De ladito con el teléfono'); }
      return this.goTo(this.SOFA.x, () => { this.av.state = 'sofa'; this.av.pose = 'prone'; this.av.st = 0; this.av.cover = this.weather === this.RAIN ? 0.3 : 0.2; this.say('📱 A ver el teléfono un rato'); });
    }
    if (inR(this.S + 348, 200, this.S + 540, 452)) return this.goTo(this.JUKE, () => { Sfx.pop(); $('#room-dialog').classList.add('on'); });
    if (inR(this.S + 700, 328, this.W + 1, 505)) {
      if (a.state === 'bed') { if (this.weather === this.SUNSET) { a.pose = a.pose === 'prone' ? 'side' : 'prone'; a.st = 0; Sfx.pop(); } return; }
      return this.goTo(this.BED.x, () => { this.av.state = 'bed'; this.av.pose = 'side'; this.av.st = 0; this.zT = 0.6; this.say(this.bedSay()); });
    }
    if (inR(this.S + 163, 240, this.S + 336, 462)) {
      if (a.state === 'makeup') return this.nariz();          // ya está frente al espejo: se toca la nariz
      return this.goTo(this.VANITY, () => { this.av.state = 'makeup'; this.av.st = 0; this.say('💄 Retocándose… toca el espejo otra vez 👃', 6); });
    }
    if (inR(this.S + 394, 138, this.S + 896, 402)) {
      this.weather = (this.weather + 1) % 4; Sfx.pop();
      return this.say(this.WEATHER[this.weather] + (a.state === 'bed' ? ' · ' + this.bedSay() : ''));
    }
    if (y > F - 70) this.goTo(x, null);
  },
  // Frente al espejo se toca la nariz y dice que no le gusta… y alguien le contesta
  nariz() {
    const N = CONFIG.CUARTO_NARIZ || {}, m = $('#room-msg'); this.noseT = 60; Sfx.pop();
    m.innerHTML = `<div id="room-ella">${esc(N.ella || 'Mi nariz es fea… me la voy a operar.')}</div>`; m.classList.add('on');
    Correo.casa('nariz', 'Se tocó la nariz frente al espejo y leyó tu mensaje 💄', 20000);
    setTimeout(() => {
      if (G.mode !== this || !m.classList.contains('on')) return;
      const w = document.createElement('div'); w.className = 'sys-win';
      w.innerHTML = `<div class="sys-voz">[ ${esc(CONFIG.VOZ || '?????')} ]</div><div class="sys-body" id="room-resp"></div><button class="sys-btn" id="room-ok">[ 💖 ]</button>`;
      m.appendChild(w); if (Sfx.sys) Sfx.sys();
      const cancel = UI.typeText($('#room-resp'), N.respuesta || '', 32);
      $('#room-resp').addEventListener('click', () => cancel(true));
      $('#room-ok').addEventListener('click', () => { cancel(false); Sfx.click(); m.classList.remove('on'); this.noseT = 0; this.say('💄 Sonrió… y siguió arreglándose'); });
    }, 2400);
  },
  bedSay() { return this.weather === this.SUNSET ? '📱 Despierta con el teléfono' : this.weather === this.NIGHT ? '😴 Dormida mirando la ciudad' : '😴 Dormidita'; },
  goTo(x, after) {
    const a = this.av, c = this.cat; if (a.state === 'hug') return;
    if (c.state === 'wait') { c.state = 'sit'; c.timer = rand(2, 4); }     // dejó plantada a la Michi
    if (a.state === 'bed') a.x = this.BED.x; if (a.state === 'makeup') a.x = this.VANITY; if (a.state === 'sofa') a.x = this.SOFA.x;
    a.state = 'walk'; a.target = clamp(x, 62, this.W - 72); a.after = after || null; this.manual = 0;
  },
  startHug() {
    const a = this.av, c = this.cat; if (c.state !== 'wait') return;
    a.state = 'hug'; a.st = 0; a.dir = c.x >= a.x ? 1 : -1; c.state = 'held'; c.t = 0;
    Sfx.growl(); this.say('😾 Grrrr…');
    Correo.casa('michi', 'Abrazó a la Michi 🐱 (y la Michi le gruñó)', 60000);
  },
  // Tras el abrazo la Michi se zafa y sale corriendo a OTRO punto del cuarto
  releaseCat() {
    const a = this.av, c = this.cat, names = Object.keys(this.SPOTS).filter(n => n !== c.spot);
    const dest = names[Math.floor(Math.random() * names.length)];
    a.state = 'idle'; a.st = 0; Sfx.meow();
    this.catGo(dest, 'run');
    this.say('🐱 ¡La Michi se escapó!');
  },

  /* --------------------------------------------- la Michi con vida propia */
  // Arma el recorrido: bajar de un salto, cruzar el piso caminando y subir de un salto
  catPath(tx, ty, speed, extra) {
    const c = this.cat, F = this.FLOOR, segs = [], d = tx >= c.x ? 1 : -1;
    let x = c.x, y = c.y;
    if (y < F - 2) { const nx = x + d * 38; segs.push({ x0: x, y0: y, x1: nx, y1: F, dur: 0.34, hop: 20, kind: 'jump' }); x = nx; y = F; }
    const up = ty < F - 2, fx = up ? tx - d * 38 : tx;
    if (Math.abs(fx - x) > 2) { segs.push({ x0: x, y0: F, x1: fx, y1: F, dur: Math.abs(fx - x) / speed, hop: 0, kind: 'walk' }); x = fx; }
    if (up) { segs.push({ x0: x, y0: F, x1: tx, y1: ty, dur: 0.5, hop: 46, kind: 'jump' }); x = tx; }
    if (extra != null && Math.abs(extra - x) > 2) segs.push({ x0: x, y0: ty, x1: extra, y1: ty - 2, dur: Math.abs(extra - x) / (speed * 0.6), hop: 0, kind: 'walk' });
    return segs;
  },
  catGo(name, gait) {
    const c = this.cat, sp = this.SPOTS[name];
    c.segs = this.catPath(sp.x, sp.y, gait === 'run' ? 430 : 118, sp.walkTo);
    c.seg = 0; c.t = 0; c.state = 'go'; c.gait = gait; c.spot = name; c.pose = 'sit'; c.then = null;
    if (!c.segs.length) { c.state = 'sit'; c.timer = rand(6, 10); }
  },
  // Sale por la puerta SALIR, desaparece unos segundos y vuelve maullando
  catLeave() {
    const c = this.cat;
    c.segs = this.catPath(24, this.FLOOR, 118); c.seg = 0; c.t = 0; c.state = 'go'; c.gait = 'walk'; c.spot = 'door'; c.pose = 'sit';
    c.then = () => { c.state = 'out'; c.timer = rand(4, 5); };
  },
  catThink() {
    const c = this.cat;
    if (Math.random() < 0.22 && c.spot !== 'door') return this.catLeave();
    const names = Object.keys(this.SPOTS).filter(n => n !== c.spot);
    this.catGo(names[Math.floor(Math.random() * names.length)], 'walk');
  },
  stepCat(dt) {
    const c = this.cat, a = this.av, F = this.FLOOR;
    c.t += dt; if (c.wag > 0) c.wag -= dt;
    if (c.state === 'held') { c.x = a.x + a.dir * 5; c.y = F - 60; c.face = -a.dir; return; }
    if (c.state === 'wait') return;
    if (c.state === 'out') {
      c.timer -= dt;
      if (c.timer <= 0) { c.x = 24; c.y = F; c.spot = 'door'; Sfx.meow(); c.wag = 4; this.say('🐱 ¡Miau! La Michi volvió'); this.catGo(Math.random() < 0.5 ? 'floorA' : 'sofa', 'walk'); }
      return;
    }
    if (c.state === 'sit') { c.timer -= dt; if (c.timer <= 0) this.catThink(); return; }
    // en movimiento
    let s = c.segs[c.seg];
    while (s && c.t >= s.dur) { c.t -= s.dur; s = c.segs[++c.seg]; }
    if (!s) {
      const last = c.segs[c.segs.length - 1]; if (last) { c.x = last.x1; c.y = last.y1; }
      const sp = this.SPOTS[c.spot];
      c.state = 'sit'; c.timer = rand(6, 10); c.pose = sp && sp.loaf ? 'loaf' : 'sit'; c.t = 0;
      if (c.spot === 'window') c.face = -1; else if (c.spot === 'vanity') c.face = 1;
      const f = c.then; c.then = null; if (f) f();
      return;
    }
    const u = c.t / s.dur, px = c.x;
    c.x = lerp(s.x0, s.x1, u); c.y = lerp(s.y0, s.y1, u) - Math.sin(u * Math.PI) * s.hop; c.kind = s.kind;
    if (Math.abs(s.x1 - s.x0) > 1) c.face = s.x1 > s.x0 ? 1 : -1;
    c.ph += Math.abs(c.x - px) * 0.16;
  },

  step(dt) {
    const a = this.av, F = this.FLOOR, w = this.weather;
    a.st += dt;
    if (a.state === 'walk') {
      const d = a.target - a.x, v = 245 * dt; a.wt += dt * 10; if (Math.abs(d) > 1) a.dir = d > 0 ? 1 : -1;
      if (Math.abs(d) <= v) { a.x = a.target; a.state = 'idle'; a.st = 0; const f = a.after; a.after = null; if (f) f(); }
      else a.x += Math.sign(d) * v;
    }
    if (a.state === 'hug') {
      if (Math.random() < dt * 3) this.puff('💗', a.x + rand(-24, 24), F - 130, 15);
      if (a.st > 2.8) this.releaseCat();
    }
    if (a.state === 'makeup' && Math.random() < dt * 8) this.puff(Math.random() < 0.5 ? '✨' : '✦', this.VANITY + rand(-34, 34), 322 + rand(-30, 18), rand(10, 17), '#ffd6f3');
    // Manta del sillón: con lluvia la tapa hasta los hombros; si no, solo piernas
    if (a.state === 'sofa') a.cover = lerp(a.cover, w === this.RAIN ? 1 : 0.2, Math.min(1, dt * 1.6));
    if (a.state === 'bed') {
      const awake = w === this.SUNSET;
      a.cover = lerp(a.cover, awake ? 0.55 : 1, Math.min(1, dt * 1.6));
      if (awake && a.st > 11) { a.pose = a.pose === 'prone' ? 'side' : 'prone'; a.st = 0; }   // cambia de postura sola
      if (!awake) { this.zT -= dt; if (this.zT <= 0) { this.zT = 1.3; this.puff('z', this.BED.hx - 8, 350, 17, '#cfe8ff'); } }
    }
    if (this.playing && Math.random() < dt * 2.5) this.puff(Math.random() < 0.5 ? '♪' : '♫', this.JUKE + rand(-50, 50), 215, 17, '#6dffab');
    this.stepCat(dt);
    for (let i = this.fx.length - 1; i >= 0; i--) { const p = this.fx[i]; p.life -= dt; p.x += p.vx * dt; p.y += p.vy * dt; if (p.life <= 0) this.fx.splice(i, 1); }
    if (this.hintT > 0) { this.hintT -= dt; if (this.hintT <= 0) $('#room-hint').style.opacity = 0; }
  },
  puff(ch, x, y, size, color) { if (this.fx.length < 60) this.fx.push({ ch, x, y, vx: rand(-10, 10), vy: rand(-34, -18), life: 1.3, size: size || 14, color: color || '#fff' }); },
  // Encaja el cuarto en la pantalla. En vertical se amplía y la cámara sigue al avatar (se puede arrastrar).
  layout(dt) {
    const cv = this.cv, vw = innerWidth, vh = innerHeight, dpr = Math.min(window.devicePixelRatio || 1, 2);
    const pw = Math.round(vw * dpr), ph = Math.round(vh * dpr);
    if (cv.width !== pw || cv.height !== ph) { cv.width = pw; cv.height = ph; }
    const sFit = vw / this.W, sFull = vh / this.H;
    this.s = vw / vh >= 1.3 ? Math.min(sFit, sFull) : Math.min(sFull, sFit * 3.2);
    const viewW = vw / this.s; this.maxCam = Math.max(0, this.W - viewW); this.dpr = dpr;
    if (this.maxCam <= 0) { this.cam = 0; this.ox = (vw - this.W * this.s) / 2; }
    else {
      if (this.manual > 0) this.manual -= dt;
      else {
        const a = this.av, f = a.state === 'bed' ? this.BED.hx - 70 : a.state === 'makeup' ? this.VANITY + 18 : a.state === 'sofa' ? this.SOFA.hx - 70 : a.x;
        this.cam = lerp(this.cam, clamp(f - viewW / 2, 0, this.maxCam), Math.min(1, dt * 4));
      }
      this.ox = -this.cam * this.s;
    }
    this.oy = (vh - this.H * this.s) * (vw < vh ? 0.42 : 0.5);
  },

  /* ----------------------------------------------------------- dibujo */
  draw() {
    const x = this.ctx, cv = this.cv, t = this.t, a = this.av, c = this.cat, w = this.weather, F = this.FLOOR, S = this.S;
    this.glows = [];
    x.setTransform(1, 0, 0, 1, 0, 0); x.fillStyle = '#05040c'; x.fillRect(0, 0, cv.width, cv.height);
    x.setTransform(this.s * this.dpr, 0, 0, this.s * this.dpr, this.ox * this.dpr, this.oy * this.dpr);
    x.save(); x.beginPath(); x.rect(0, 0, this.W, this.H); x.clip();

    x.save(); x.translate(S, 0); this.drawWindow(x, w, t); x.restore();
    x.drawImage(this.bg, 0, 0, this.W, this.H);
    x.fillStyle = `rgba(61,240,255,${0.07 + Math.sin(t * 3) * 0.05})`; x.fillRect(4, 236, 36, 250);   // pulso de la puerta

    if (a.state === 'makeup') {       // su reflejo en el espejo
      x.save(); x.beginPath(); x.arc(this.MIRROR.x, this.MIRROR.y, 36, 0, 7); x.clip(); x.globalAlpha = 0.85;
      if (Avatar3D.ready) { const hg = this.AH * 1.2; Avatar3D.blit(x, this.MIRROR.x, this.MIRROR.y + hg * 0.8, hg, 0, 0, this.makeupPose(t)); }
      else Roblox.drawHead(x, this.MIRROR.x, this.MIRROR.y + 2, 74, 0);
      x.restore();
    }
    const catFront = c.state === 'held' || c.state === 'wait' || (c.state === 'go') || (c.state === 'sit' && (c.y > F - 3 || c.spot === 'bed'));
    if (!catFront) this.drawMichi(x);

    if (a.state === 'sofa') this.lying(x, { hx: this.SOFA.hx, sy: this.SOFA.sy, pose: a.pose, t, cover: a.cover, phone: true, bc: '#cdbdf0', bc2: '#a892dc' });
    else if (a.state === 'bed') {
      const awake = w === this.SUNSET;
      this.lying(x, { hx: this.BED.hx, sy: this.BED.sy, pose: awake ? a.pose : w === this.NIGHT ? 'sleepBack' : 'sleepFront', t, cover: a.cover, phone: awake, bc: '#b7a3bb', bc2: '#7d3a55' });
    }
    else if (a.state === 'makeup') this.drawMakeup(x, t);
    else {
      this.drawFront(x, a, t);
      if (a.state === 'hug') {
        const sq = Math.sin(t * 9) * 1.5, L = Roblox.look;
        this.drawCat(x, c.x, c.y + 26, c.face, { t, grump: true, wig: Math.sin(t * 13) * 0.09 });
        x.lineCap = 'round';
        if (!Avatar3D.ready) [-1, 1].forEach(sd => {
          const sx = a.x + sd * 22, sy = F - this.AH * 0.66, hx = c.x - sd * 4 + sq * sd, hy = c.y - 4;
          x.strokeStyle = L.skin; x.lineWidth = 12; x.beginPath(); x.moveTo(sx, sy); x.quadraticCurveTo(a.x + sd * 36, F - 62, hx, hy); x.stroke();
          x.strokeStyle = 'rgba(0,0,0,0.12)'; x.lineWidth = 1; x.stroke();
          x.fillStyle = L.skin; x.beginPath(); x.arc(hx, hy, 7, 0, 7); x.fill();
        });
        this.bubble(x, a.x + a.dir * 50, F - this.AH - 16, 'Grrrr… 😾');
      }
    }
    if (catFront && c.state !== 'held') this.drawMichi(x);

    // Luz del cuarto según el clima
    if (w === this.DAY) { x.globalCompositeOperation = 'screen'; x.fillStyle = 'rgba(150,195,255,0.20)'; x.fillRect(0, 0, this.W, this.H); this.shaft(x, 'rgba(235,245,255,0.10)'); x.globalCompositeOperation = 'source-over'; }
    else if (w === this.SUNSET) { x.globalCompositeOperation = 'screen'; x.fillStyle = 'rgba(255,150,60,0.22)'; x.fillRect(0, 0, this.W, this.H); this.shaft(x, 'rgba(255,205,130,0.10)'); x.globalCompositeOperation = 'source-over'; }
    else if (w === this.NIGHT) { x.globalCompositeOperation = 'multiply'; x.fillStyle = 'rgb(118,118,172)'; x.fillRect(0, 0, this.W, this.H); x.globalCompositeOperation = 'source-over'; }

    // Resplandor de la pantalla del teléfono sobre su cara (por encima de la luz del cuarto)
    x.globalCompositeOperation = 'lighter';
    for (const g of this.glows) {
      const k = 0.85 + Math.sin(t * 11 + g.x) * 0.08, gr = x.createRadialGradient(g.x, g.y, 2, g.x, g.y, g.r);
      gr.addColorStop(0, `rgba(170,225,255,${0.16 * k})`); gr.addColorStop(1, 'rgba(170,225,255,0)'); x.fillStyle = gr; x.fillRect(g.x - g.r, g.y - g.r, g.r * 2, g.r * 2);
    }
    x.globalCompositeOperation = 'source-over';

    // Holograma de la consola
    x.save(); x.translate(S, 0);
    x.fillStyle = 'rgba(40,255,140,0.13)'; x.fillRect(380, 206, 126, 70);
    x.save(); x.shadowColor = '#39ff88'; x.shadowBlur = 12; x.strokeStyle = '#39ff88'; x.lineWidth = 2; x.strokeRect(380, 206, 126, 70); x.restore();
    x.fillStyle = '#6dffab';
    for (let i = 0; i < 13; i++) { const h = 6 + (this.playing ? 34 : 15) * Math.abs(Math.sin(t * (3 + i * 0.37) + i * 1.7)); x.fillRect(388 + i * 8.6, 268 - h, 5.5, h); }
    x.font = 'bold 15px sans-serif'; x.textAlign = 'center'; x.fillText('♪', 425, 224); x.fillText('♫', 462, 222);
    x.restore();

    for (const p of this.fx) { x.globalAlpha = clamp(p.life, 0, 1); x.fillStyle = p.color; x.font = `bold ${p.size}px sans-serif`; x.textAlign = 'center'; x.fillText(p.ch, p.x, p.y); }
    x.globalAlpha = 1;
    x.restore();
  },
  shaft(x, col) { const S = this.S; x.fillStyle = col; x.beginPath(); x.moveTo(S + 400, 400); x.lineTo(S + 890, 400); x.lineTo(S + 800, 576); x.lineTo(S + 250, 576); x.fill(); },
  drawWindow(x, w, t) {
    x.save(); x.beginPath(); x.rect(398, 142, 494, 256); x.clip();
    x.drawImage(this.city[w], 398, 142, 494, 256);
    if (w === this.RAIN || w === this.NIGHT) {
      for (let i = 0; i < 3; i++) {      // autos voladores
        const cx = 398 + ((t * (18 + i * 9) + i * 190) % 560) - 30, cy = 196 + i * 26; x.fillStyle = '#0a1018'; x.fillRect(cx, cy, 26, 6); x.fillRect(cx + 6, cy - 4, 12, 4);
        x.fillStyle = i % 2 ? '#ff5b8a' : '#7df9ff'; x.fillRect(cx + 24, cy + 1, 3, 3);
      }
    }
    if (w === this.RAIN) {
      x.strokeStyle = 'rgba(175,225,255,0.5)'; x.lineWidth = 1.2; x.beginPath();
      for (let i = 0; i < 70; i++) {
        const rx = 398 + (i * 53.7 + t * 60) % 494, ry = 142 + (i * 97.3 + t * 520 * (0.7 + (i % 5) * 0.09)) % 256;
        x.moveTo(rx, ry); x.lineTo(rx - 3, ry + 13);
      }
      x.stroke();
    } else if (w === this.NIGHT) {
      x.fillStyle = '#fff';
      for (let i = 0; i < 14; i++) { x.globalAlpha = 0.35 + 0.65 * Math.abs(Math.sin(t * 1.7 + i * 2.1)); x.fillRect(404 + (i * 71.3) % 480, 146 + (i * 37.9) % 46, 2, 2); }
      x.globalAlpha = 1;
    } else if (w === this.DAY) {
      x.fillStyle = 'rgba(40,50,80,0.75)';      // pajaritos
      for (let i = 0; i < 4; i++) { const bx = 398 + ((t * (14 + i * 4) + i * 140) % 540) - 20, by = 170 + i * 13 + Math.sin(t * 2 + i) * 4, f = Math.sin(t * 9 + i) * 3; x.fillRect(bx, by, 5, 1.5); x.fillRect(bx - 3, by - f, 3, 1.5); x.fillRect(bx + 5, by - f, 3, 1.5); }
    }
    x.restore();
  },
  // De pie / caminando: su avatar completo tal como sale en su perfil de Roblox
  drawFront(x, a, t) {
    const F = this.FLOOR, walk = a.state === 'walk', bob = walk ? Math.abs(Math.sin(a.wt)) * 6 : Math.sin(t * 2) * 1.2;
    x.fillStyle = 'rgba(0,0,0,0.35)'; x.beginPath(); x.ellipse(a.x, F + 2, 30, 7, 0, 0, 7); x.fill();
    if (Avatar3D.ready) {
      // Su modelo 3D real, renderizado en vivo: gira hacia donde camina y mueve brazos y piernas
      const s = walk ? Math.sin(a.wt) * 0.8 : 0, hug = a.state === 'hug', q = Math.sin(t * 9) * 0.05;
      const pose = hug ? Avatar3D.alcanza(Avatar3D.alcanza({ head: -0.18, headz: Math.sin(t * 3) * 0.05 }, 'armA', [-0.1, 0.98 + q * 0.5, 0.4], [-1, -0.8, 0]), 'armB', [0.1, 0.9 - q * 0.5, 0.4], [1, -0.8, 0])
        : walk ? { legA: s, legB: -s, legA2: -Math.max(0, -s) * 1.1, legB2: -Math.max(0, s) * 1.1, armA: -s * 0.8, armB: s * 0.8, armA2: 0.25, armB2: 0.25 }
          : { armA: Math.sin(t * 1.4) * 0.05, armB: -Math.sin(t * 1.4) * 0.05, headz: Math.sin(t * 0.9) * 0.04 };
      Avatar3D.blit(x, a.x, F - (walk ? Math.abs(s) * 3 : 0), this.AH, walk ? a.dir * 1.05 : hug ? a.dir * 0.45 : Math.sin(t * 0.5) * 0.15, 0, pose);
    }
    else if (Roblox.full) Roblox.drawFull(x, a.x, F - bob, this.AH, a.dir, walk ? Math.sin(a.wt) * 0.07 : Math.sin(t * 1.3) * 0.012);
    else {
      const sw = walk ? Math.sin(a.wt) * 0.7 : 0;
      this.rig(x, a.x, F - bob, { legL: sw, legR: -sw, armL: -sw, armR: sw, noArms: a.state === 'hug' });
    }
  },
  // Muñeco de respaldo (solo si Roblox no respondió) y cuerpo de espaldas para el tocador
  rig(x, px, py, o) {
    const L = Roblox.look, u = this.AH / 140;
    x.save(); x.translate(px, py); x.scale(u, u);
    const limb = (lx, ly, w, h, ang, col, hand) => { x.save(); x.translate(lx, ly); x.rotate(ang || 0); x.fillStyle = col; x.fillRect(-w / 2, 0, w, h); if (hand) { x.fillStyle = L.skin; x.fillRect(-w / 2, h - 9, w, 9); } x.restore(); };
    if (!o.noLegs) { limb(-9, -46, 16, 46, o.legL, L.pants); limb(9, -46, 16, 46, o.legR, L.pants); }
    if (!o.noArms) limb(-29, -90, 13, 42, o.armL, L.skin, true);
    x.fillStyle = L.shirt; x.fillRect(-22, -92, 44, 48);
    if (!o.noArms) limb(29, -90, 13, 42, o.armR, L.skin, true);
    x.restore();
    if (o.back) {
      Roblox.drawHeadBack(x, px, py - 110 * u, 58 * u, 0);
      x.fillStyle = L.hair; x.beginPath();        // melena larga cayendo por la espalda
      x.moveTo(px - 23 * u, py - 100 * u); x.quadraticCurveTo(px - 30 * u, py - 62 * u, px - 17 * u, py - 50 * u); x.lineTo(px + 17 * u, py - 50 * u); x.quadraticCurveTo(px + 30 * u, py - 62 * u, px + 23 * u, py - 100 * u); x.fill();
    } else Roblox.drawHead(x, px, py - 110 * u, 60 * u, 0);
  },
  // Sentada en el banquito DE ESPALDAS, con brazos y manos maquillándose frente al espejo
  makeupPose(t) {
    // Con el dedo en la nariz: una mano quieta al centro de la cara y la otra abajo
    const p = { legA: 1.5, legB: 1.5, legA2: -1.5, legB2: -1.5 };
    if (this.noseT > 0) {
      p.headz = -0.12 + Math.sin(t * 1.3) * 0.03; p.manoA = [-0.04, 1.47 + Math.sin(t * 3) * 0.008, 0.3]; p.manoB = [0.2, 0.86, 0.3];
    } else {
      p.headz = Math.sin(t * 1.3) * 0.05;
      p.manoA = [-0.24 + Math.cos(t * 7) * 0.035, 1.56 + Math.sin(t * 7) * 0.05, 0.27];                     // brocha en la mejilla
      p.manoB = [0.25, 1.46 + Math.abs(Math.sin(t * 2.3)) * 0.06, 0.28 + Math.sin(t * 2.3) * 0.03];         // polvo compacto a toquecitos
    }
    Avatar3D.alcanza(p, 'armA', p.manoA, [-1, -0.5, 0]); Avatar3D.alcanza(p, 'armB', p.manoB, [1, -0.5, 0]);
    return p;
  },
  drawMakeup(x, t) {
    const L = Roblox.look, u = this.AH / 140, px = this.VANITY, seat = 404, sy = seat - 44 * u, hy = seat - 66 * u;
    if (Avatar3D.ready) {
      // Modelo real de espaldas, sentado en el banquito, con las manos subiendo a la cara
      const hg = this.AH, pose = this.makeupPose(t), en = p => Avatar3D.punto(px, seat + hg * 0.42, hg, Math.PI, p), a = en(pose.manoA), b = en(pose.manoB);
      x.save(); x.beginPath(); x.rect(px - 110, 0, 220, seat + 8); x.clip();
      // La brocha y el polvo van justo en sus manos (por detrás de ella, del lado del espejo)
      if (!(this.noseT > 0)) {
        x.lineCap = 'round'; x.strokeStyle = '#e9e2ff'; x.lineWidth = 3;
        x.beginPath(); x.moveTo(a.x + 5, a.y + 5); x.lineTo(a.x - 4, a.y - 9); x.stroke();
        x.fillStyle = '#ff7fc4'; x.beginPath(); x.arc(a.x - 5, a.y - 11, 4, 0, 7); x.fill();
        x.fillStyle = '#ff9ccc'; x.beginPath(); x.arc(b.x, b.y - 3, 6, 0, 7); x.fill(); x.fillStyle = '#fff'; x.beginPath(); x.arc(b.x, b.y - 3, 3, 0, 7); x.fill();
      }
      Avatar3D.blit(x, px, seat + hg * 0.42, hg, Math.PI, 0, pose);
      x.restore();
      return;
    }
    this.rig(x, px, seat + 44 * u, { back: true, noLegs: true, noArms: true });
    x.lineCap = 'round';
    const arm = (sd, ex, ey, hx, hy2) => {
      x.strokeStyle = L.skin; x.lineWidth = 12; x.beginPath(); x.moveTo(px + sd * 26, sy); x.lineTo(ex, ey); x.lineTo(hx, hy2); x.stroke();
      x.fillStyle = L.skin; x.beginPath(); x.arc(hx, hy2, 6.5, 0, 7); x.fill();
    };
    const rx = px + 30 + Math.cos(t * 7) * 6, ry = hy + 6 + Math.sin(t * 7) * 8;       // brocha con pinceladas
    arm(1, px + 44, sy + 20 + Math.sin(t * 7) * 2, rx, ry);
    x.strokeStyle = '#e9e2ff'; x.lineWidth = 3; x.beginPath(); x.moveTo(rx, ry); x.lineTo(rx - 9, ry - 9); x.stroke();
    x.fillStyle = '#ff7fc4'; x.beginPath(); x.arc(rx - 11, ry - 11, 4, 0, 7); x.fill();
    const lx = px - 31 + Math.sin(t * 2.3) * 2, ly = hy + 12 + Math.sin(t * 4.6) * 4;   // polvo compacto a toquecitos
    arm(-1, px - 43, sy + 22, lx, ly);
    x.fillStyle = '#ff9ccc'; x.beginPath(); x.arc(lx - 2, ly - 8, 6, 0, 7); x.fill(); x.fillStyle = '#fff'; x.beginPath(); x.arc(lx - 2, ly - 8, 3, 0, 7); x.fill();
  },

  /* Figura acostada (sillón y cama). La cabeza queda en (hx,sy) y el cuerpo se extiende hacia la izquierda.
     pose: 'prone' boca abajo sobre los codos · 'side' de lado · 'sleepFront' dormida hacia nosotros ·
           'sleepBack' dormida de espaldas, mirando a la ventana.   cover: 0 = manta en los pies … 1 = hasta los hombros */
  lying(x, o) {
    const L = Roblox.look, t = o.t, c = o.cover, br = Math.sin(t * 1.7), slow = Math.sin(t * 0.37), sleep = o.pose === 'sleepFront' || o.pose === 'sleepBack';
    const shoe = '#2b2530';
    x.save(); x.translate(o.hx + (sleep ? slow * 2.5 : 0), o.sy); x.lineCap = 'round'; x.lineJoin = 'round';
    const seg = (x0, y0, x1, y1, w, col) => { x.strokeStyle = col; x.lineWidth = w; x.beginPath(); x.moveTo(x0, y0); x.lineTo(x1, y1); x.stroke(); };
    const dot = (cx, cy, r, col) => { x.fillStyle = col; x.beginPath(); x.arc(cx, cy, r, 0, 7); x.fill(); };
    const phone = (px, py, rot) => {
      x.save(); x.translate(px, py); x.rotate(rot); x.fillStyle = '#15151c'; x.fillRect(-6, -12, 12, 24); x.fillStyle = '#c8efff'; x.fillRect(-4.5, -10, 9, 20);
      x.fillStyle = '#7fd0ff'; x.fillRect(-4.5, -10 + ((t * 14) % 20), 9, 3); x.restore();
    };
    // Manta: una loma suave desde los pies hasta xe, con la respiración
    const blanket = (xe, topY, bump) => {
      x.fillStyle = o.bc; x.beginPath(); x.moveTo(-146, 3); x.quadraticCurveTo(-150, topY * 0.5, -134, topY + 4);
      if (bump) { x.quadraticCurveTo(-118, topY - bump, -98, topY - bump); x.quadraticCurveTo(-80, topY - bump, -70, topY); }
      x.quadraticCurveTo((xe - 134) / 2, topY - 5 - br * 1.6, xe - 8, topY + 2); x.quadraticCurveTo(xe + 6, topY + 6, xe + 6, 3); x.closePath(); x.fill();
      x.strokeStyle = o.bc2; x.lineWidth = 3; x.beginPath(); x.moveTo(xe - 2, topY + 6); x.quadraticCurveTo(xe + 5, topY + 10, xe + 5, 1); x.stroke();
      x.lineWidth = 1.5; x.globalAlpha = 0.5; x.beginPath(); x.moveTo(-120, topY + 12); x.quadraticCurveTo((xe - 120) / 2, topY + 4 - br, xe - 20, topY + 14); x.stroke(); x.globalAlpha = 1;
    };
    const xe = lerp(-76, -16, c);     // hasta dónde llega la manta

    if (Avatar3D.ready) {
      // Su modelo 3D real acostado: se renderiza de pie con la pose adecuada y se gira 90° sobre el mueble
      const hgt = this.AH * 0.96, k = Math.sin(t * 2.3);
      let yaw = 0, pose, half = 24, lift = 0;
      if (o.pose === 'prone') {          // boca abajo sobre los codos, pantorrillas arriba balanceándose
        yaw = Math.PI / 2; half = 17; lift = -0.13 + Math.sin(t * 0.8) * 0.015;
        // Codos en el colchón, el teléfono en la mano frente a la cara y el otro pulgar deslizando la pantalla
        const m = Math.sin(t * 0.9) * 0.012, d = Math.sin(t * 5.5) * 0.02;
        pose = { legA2: -1.25 - k * 0.5, legB2: -1.25 + k * 0.5, head: 0.62 + Math.sin(t * 0.6) * 0.05 };
        Avatar3D.alcanza(pose, 'armA', [-0.11, 1.72 + m, 0.31], [-0.4, 0.1, 1]); Avatar3D.alcanza(pose, 'armB', [0.09, 1.7 + m + d, 0.29], [0.4, 0.1, 1]);
        pose.tel = { en: [-0.02, 1.83 + m, 0.27], ve: [0, 1.55, 0.12], arriba: [0, 0, -1], t };
      } else if (o.pose === 'side') {    // de lado hacia nosotros, un brazo arriba con el teléfono, pies inquietos
        const m = Math.sin(t * 0.8) * 0.015;
        pose = { legA: 0.3, legA2: -0.6 + Math.sin(t * 3.1) * 0.14, legB2: -0.2 - Math.sin(t * 3.1) * 0.12, heady: -0.5, headz: Math.sin(t * 0.7) * 0.04 };
        Avatar3D.alcanza(pose, 'armA', [-0.42 + m, 1.45, 0.35], [-0.3, -1, 0.2]); Avatar3D.alcanza(pose, 'armB', [0.17, 1.4, 0.26], [0.1, -1, 0.6]);
        pose.tel = { en: [-0.45 + m, 1.6, 0.39], ve: [0, 1.6, 0.15], t };
      } else if (o.pose === 'sleepFront') {   // dormida hacia nosotros: se acurruca y mueve un brazo
        const arm = Math.max(0, Math.sin(t * 0.9 - 1));
        pose = { legA: 0.2, legA2: -0.5 - Math.max(0, Math.sin(t * 0.5)) * 0.35, legB2: -0.3, headz: slow * 0.07 }; lift = slow * 0.012;
        Avatar3D.alcanza(pose, 'armA', [-0.1 - arm * 0.06, 1.3 + arm * 0.05, 0.34], [-1, -0.6, 0]); Avatar3D.alcanza(pose, 'armB', [0.14, 1.4, 0.26], [0.1, -1, 0.6]);   // manos juntas bajo la mejilla
      } else {                           // dormida de espaldas, mirando a la ventana
        yaw = Math.PI; pose = { headz: slow * 0.06, legA2: -0.3 - Math.max(0, Math.sin(t * 0.6)) * 0.2 }; lift = slow * 0.012;
        Avatar3D.alcanza(pose, 'armB', [0.24, 0.86 + Math.max(0, Math.sin(t * 0.45)) * 0.06, 0.16], [1, 0, -0.5]); Avatar3D.alcanza(pose, 'armA', [-0.14, 1.36, 0.28], [0, -1, 0.6]);
      }
      x.save(); x.translate(-hgt * 0.9 + 24, -half); x.rotate(Math.PI / 2 + lift); x.scale(1 + br * 0.006, 1 + br * 0.014);
      Avatar3D.blit(x, 0, 0, hgt, yaw, 0, pose); x.restore();
      if (o.pose === 'prone') { if (c > 0.55) blanket(xe, -half * 2 - 12, 24 + Math.abs(k) * 8); else blanket(Math.min(xe, -52), -half * 2 - 2, 0); }
      else blanket(sleep ? Math.max(xe, -22) : xe, -half * 2 - 4 - (sleep ? br * 1.2 : 0), 0);
      if (o.phone) {
        // El teléfono ya va en su mano (en el modelo 3D); aquí solo el resplandor, entre la pantalla y su cara
        const q = Avatar3D.punto(0, 0, hgt, yaw, pose.tel.en);
        this.glows.push({ x: o.hx - hgt * 0.9 + 24 - q.y - 8, y: o.sy - half + q.x, r: 38 });
      }
      x.restore(); return;
    }

    if (o.pose === 'prone') {
      const high = c > 0.55, k1 = Math.sin(t * 2.3) * 0.55, k2 = Math.sin(t * 2.3 + 2.3) * 0.55;
      const calves = () => [[k2, -98, 0.82], [k1, -102, 1]].forEach(([k, kx, sh]) => {
        const fx = kx + Math.sin(k) * 36, fy = -10 - Math.cos(k) * 36;
        seg(kx, -10, fx, fy, 14, L.pants); x.globalAlpha = 1; dot(fx, fy - 2, 8.5, shoe);
      });
      seg(-62, -10, -100, -9, 16, L.pants);                    // muslos apoyados
      if (!high) { blanket(Math.min(xe, -52), -22, 0); calves(); } else calves();
      seg(-60, -13, -14, -27, 28, L.shirt);                    // torso levantado sobre los codos
      if (high) blanket(xe, -34, 30 + Math.abs(Math.sin(t * 2.3)) * 9);
      seg(-14, -24, 4, -5, 11, L.skin); seg(4, -5, 26, -15, 10, L.skin); dot(28, -16, 6.5, L.skin);   // brazo y mano
      if (o.phone) { phone(33, -27, 0.32); dot(30, -22 + Math.sin(t * 5.5) * 6, 3.4, L.skin); }       // pulgar deslizando
      Roblox.drawHead(x, -4, -58, 60, 0.1 + Math.sin(t * 0.8) * 0.04);
      if (o.phone) this.glows.push({ x: o.hx + 12, y: o.sy - 46, r: 46 });
    } else if (o.pose === 'side') {
      const wig = Math.sin(t * 3.1) * 4;
      seg(-62, -15, -98, -11, 16, L.pants); seg(-98, -11, -128, -13 + wig * 0.4, 14, L.pants); dot(-134, -14 + wig, 8.5, shoe);
      seg(-66, -9, -100, -6, 14, L.pants); dot(-128, -8 - wig * 0.6, 8, shoe);
      seg(-58, -15, -14, -16, 30, L.shirt);
      blanket(xe, -33, 0);
      seg(-8, -8, 12, -4, 10, L.skin);                                                                // brazo bajo la cabeza
      Roblox.drawHead(x, 10, -32, 60, 1.0 + Math.sin(t * 0.7) * 0.03);
      seg(-16, -25, 8, -44, 10, L.skin); seg(8, -44, 32, -50, 9.5, L.skin); dot(34, -51, 6.5, L.skin); // brazo que sostiene el teléfono
      if (o.phone) { phone(40, -60, -0.25); dot(37, -56 + Math.sin(t * 5.5) * 6, 3.4, L.skin); this.glows.push({ x: o.hx + 22, y: o.sy - 44, r: 46 }); }
    } else if (o.pose === 'sleepFront') {
      // Dormida hacia nosotros: respira, se acurruca, mueve un brazo de vez en cuando
      const curl = Math.max(0, Math.sin(t * 0.5)) * 5, armK = Math.max(0, Math.sin(t * 0.9 - 1)) * 7;
      seg(-58, -15, -14, -16, 30, L.shirt);
      seg(-8, -8, 12, -4, 10, L.skin);
      Roblox.drawHead(x, 10 - curl * 0.4, -31 + br * 0.6, 60, 1.05 + slow * 0.05);
      blanket(Math.max(xe, -22) + curl, -35 - br * 1.2, 0);
      seg(-14, -24, 2 + armK * 0.5, -12 - armK, 10, L.skin); dot(4 + armK * 0.5, -11 - armK, 6.5, L.skin);   // mano junto a la mejilla
    } else {
      // Dormida de espaldas a nosotros, mirando hacia la ventana
      const sh = Math.max(0, Math.sin(t * 0.6)) * 3;
      seg(-58, -15, -14, -16, 30, L.shirt);
      Roblox.drawHeadBack(x, 10, -31 + br * 0.6, 56, 1.0 + slow * 0.05);
      blanket(Math.max(xe, -20), -36 - br * 1.3 - sh, 0);
    }
    x.restore();
  },
  bubble(x, bx, by, txt) {
    x.font = 'bold 15px sans-serif'; x.textAlign = 'center';
    const w = x.measureText(txt).width + 20;
    x.fillStyle = '#fff'; x.beginPath();
    if (x.roundRect) x.roundRect(bx - w / 2, by - 15, w, 27, 10); else x.rect(bx - w / 2, by - 15, w, 27);
    x.fill(); x.beginPath(); x.moveTo(bx - 6, by + 11); x.lineTo(bx + 6, by + 11); x.lineTo(bx - 2, by + 21); x.fill();
    x.fillStyle = '#3a1d5c'; x.fillText(txt, bx, by + 4);
  },
  drawMichi(x) {
    const c = this.cat, t = this.t;
    if (c.state === 'out') return;
    if (c.state === 'go') this.drawCat(x, c.x, c.y, c.face, { t, move: c.kind === 'jump' ? 'jump' : c.gait, ph: c.ph });
    else this.drawCat(x, c.x, c.y, c.face, { t, loaf: c.pose === 'loaf' && c.state === 'sit', wag: c.wag > 0 });
  },
  // La Michi: blanca con manchas atigradas y naranjas, ojos verdes y nariz rosa
  drawCat(x, cx, cy, face, o) {
    const WH = '#f6f2ea', TAB = '#7b6a58', DK = '#3b3028', OR = '#d98b45', PK = '#f2a0a8', EY = '#a8d86a', t = o.t || 0;
    const el = (ex, ey, rx, ry, col) => { x.fillStyle = col; x.beginPath(); x.ellipse(ex, ey, rx, ry, 0, 0, 7); x.fill(); };
    const tri = (a, b, c2, col) => { x.fillStyle = col; x.beginPath(); x.moveTo(a[0], a[1]); x.lineTo(b[0], b[1]); x.lineTo(c2[0], c2[1]); x.fill(); };
    x.save(); x.translate(cx, cy); x.scale(face, 1); if (o.wig) x.rotate(o.wig); x.lineCap = 'round';
    if (o.move) {
      // Caminando / corriendo / saltando: patas con paso alterno y cola que acompaña
      const run = o.move === 'run', jump = o.move === 'jump', ph = o.ph || 0, amp = jump ? 10 : run ? 8 : 5, bob = jump ? 0 : Math.abs(Math.sin(ph)) * (run ? 2.5 : 1.2);
      const tw = Math.sin(t * (run ? 14 : 5)) * (run ? 3 : 6);
      x.translate(0, -bob);
      x.strokeStyle = TAB; x.lineWidth = 6; x.beginPath(); x.moveTo(-20, -17);
      if (run || jump) x.quadraticCurveTo(-36, -20 + tw, -44, -26 + tw); else x.quadraticCurveTo(-34, -26, -30 + tw, -44);
      x.stroke(); x.strokeStyle = OR; x.beginPath();
      if (run || jump) { x.moveTo(-41, -24 + tw); x.lineTo(-44, -26 + tw); } else { x.moveTo(-30.5 + tw * 0.8, -39); x.lineTo(-30 + tw, -44); }
      x.stroke();
      x.strokeStyle = WH; x.lineWidth = 5;
      [[-14, 0], [-8, Math.PI], [10, Math.PI], [16, 0]].forEach(([lx, off]) => {
        const s = jump ? (lx < 0 ? -1 : 1) : Math.sin(ph + off), lift = jump ? 3 : Math.max(0, Math.cos(ph + off)) * 4;
        x.beginPath(); x.moveTo(lx, -9); x.lineTo(lx + s * amp, -lift + bob); x.stroke();
      });
      el(0, -15, 23, 11, WH);
      x.save(); x.beginPath(); x.ellipse(0, -15, 23, 11, 0, 0, 7); x.clip(); el(-8, -22, 14, 9, TAB); el(8, -24, 8, 6, OR); x.strokeStyle = DK; x.lineWidth = 1.4; [-16, -10, -4].forEach(sx => { x.beginPath(); x.moveTo(sx, -26); x.lineTo(sx + 2, -19); x.stroke(); }); x.restore();
      el(22, -24, 11, 10, WH);
      x.save(); x.beginPath(); x.ellipse(22, -24, 11, 10, 0, 0, 7); x.clip(); x.fillStyle = TAB; x.fillRect(8, -36, 30, 9); el(28, -31, 6, 5, OR); x.restore();
      tri([14, -31], [16, -41], [21, -33], TAB); tri([24, -33], [30, -41], [31, -30], OR);
      el(26, -24, 2.2, 2.6, EY); el(26.5, -24, 0.9, 2.2, '#111'); tri([31.5, -21], [33.5, -21], [32.5, -19.5], PK);
      x.restore(); return;
    }
    if (o.loaf) {
      // Echada (en la cama): hecha bolita, ojos cerrados, respirando
      const b = Math.sin(t * 1.9) * 0.8;
      x.strokeStyle = TAB; x.lineWidth = 7; x.beginPath(); x.moveTo(-18, -6); x.quadraticCurveTo(-30, 0, -10, 1); x.stroke();
      el(0, -11, 24, 12 + b, WH);
      x.save(); x.beginPath(); x.ellipse(0, -11, 24, 12 + b, 0, 0, 7); x.clip(); el(-10, -18, 15, 10, TAB); el(8, -20, 9, 6, OR); x.restore();
      el(20, -14, 11, 10, WH);
      x.save(); x.beginPath(); x.ellipse(20, -14, 11, 10, 0, 0, 7); x.clip(); x.fillStyle = TAB; x.fillRect(6, -26, 30, 9); el(26, -21, 6, 5, OR); x.restore();
      tri([12, -21], [14, -31], [19, -23], TAB); tri([22, -23], [28, -31], [29, -20], OR);
      x.strokeStyle = DK; x.lineWidth = 1.4; x.beginPath(); x.moveTo(15, -14); x.quadraticCurveTo(17.5, -12.5, 20, -14); x.moveTo(23, -14); x.quadraticCurveTo(25.5, -12.5, 28, -14); x.stroke();
      tri([20.5, -10.5], [23.5, -10.5], [22, -8.6], PK);
      x.restore(); return;
    }
    const sway = Math.sin(t * (o.wag ? 9 : 2.2)) * (o.wag ? 6 : 3);
    x.strokeStyle = TAB; x.lineWidth = 7; x.beginPath(); x.moveTo(-10, -6); x.quadraticCurveTo(-34, -2 + sway, -30, -22 + sway); x.stroke();
    x.strokeStyle = DK; x.lineWidth = 7; x.beginPath(); x.moveTo(-26, -8 + sway * 0.6); x.lineTo(-27, -9 + sway * 0.6); x.stroke();
    x.strokeStyle = OR; x.beginPath(); x.moveTo(-30.5, -17 + sway); x.lineTo(-30, -22 + sway); x.stroke();
    el(0, -20, 16, 21, WH);
    x.save(); x.beginPath(); x.ellipse(0, -20, 16, 21, 0, 0, 7); x.clip(); el(-12, -28, 12, 17, TAB); el(-11, -10, 8, 8, OR); x.strokeStyle = DK; x.lineWidth = 1.6; [-34, -28, -22].forEach(sy => { x.beginPath(); x.moveTo(-16, sy); x.lineTo(-7, sy + 2); x.stroke(); }); x.restore();
    x.fillStyle = WH; x.fillRect(1, -15, 6, 15); x.fillRect(9, -15, 6, 15); el(4, -1, 4, 2.5, WH); el(12, -1, 4, 2.5, WH);
    const g = o.grump;
    if (g) { tri([-7, -53], [-12, -60], [1, -58], TAB); tri([12, -58], [24, -60], [19, -52], OR); }
    else { tri([-6, -55], [-4, -69], [4, -60], TAB); tri([9, -60], [17, -69], [19, -54], OR); tri([-4, -58], [-3, -65], [1, -60], PK); tri([11, -60], [16, -65], [17, -57], PK); }
    el(6, -47, 14.5, 13.5, WH);
    x.save(); x.beginPath(); x.ellipse(6, -47, 14.5, 13.5, 0, 0, 7); x.clip();
    x.fillStyle = TAB; x.fillRect(-10, -62, 34, 12); el(-5, -49, 6, 7, TAB); el(16, -53, 8, 7, OR);
    tri([6, -60], [1, -47], [11, -47], WH);
    x.strokeStyle = DK; x.lineWidth = 1.4; [[-2, -59, -1, -54], [2, -60, 2.5, -56], [10, -60, 9.5, -56]].forEach(l => { x.beginPath(); x.moveTo(l[0], l[1]); x.lineTo(l[2], l[3]); x.stroke(); });
    x.restore();
    const blink = !g && (t % 3.7) < 0.12;
    if (blink) { x.strokeStyle = DK; x.lineWidth = 1.5; [1, 11].forEach(ex => { x.beginPath(); x.moveTo(ex - 3, -48); x.lineTo(ex + 3, -48); x.stroke(); }); }
    else {
      [1, 11].forEach(ex => { el(ex, -48, 3.3, g ? 2.3 : 3.6, EY); el(ex, -48, 1.1, g ? 2 : 3, '#111'); });
      if (g) { x.strokeStyle = DK; x.lineWidth = 2; x.beginPath(); x.moveTo(-3.5, -52.5); x.lineTo(4, -50); x.moveTo(15.5, -52.5); x.lineTo(8, -50); x.stroke(); }
    }
    tri([4.3, -43.8], [7.7, -43.8], [6, -41.6], PK);
    x.strokeStyle = DK; x.lineWidth = 1; x.beginPath();
    if (g) { x.moveTo(3, -38.4); x.quadraticCurveTo(6, -40.6, 9, -38.4); } else { x.moveTo(3, -40); x.quadraticCurveTo(4.5, -38.4, 6, -40.6); x.quadraticCurveTo(7.5, -38.4, 9, -40); }
    x.stroke();
    x.strokeStyle = 'rgba(255,255,255,0.85)'; x.lineWidth = 0.8; x.beginPath();
    [[0, -42, -10, -44], [0, -41, -10, -39.5], [12, -42, 22, -44], [12, -41, 22, -39.5]].forEach(l => { x.moveTo(l[0], l[1]); x.lineTo(l[2], l[3]); });
    x.stroke();
    x.restore();
  },

  /* ------------------------------------- fondo estático (se pinta una vez) */
  buildBg() {
    const W = this.W, c = this.bg = document.createElement('canvas'); c.width = W * 2; c.height = this.H * 2;
    const x = c.getContext('2d'); x.scale(2, 2);
    const R = (col, a, b, w, h) => { x.fillStyle = col; x.fillRect(a, b, w, h); };
    const neon = (col, blur, fn) => { x.save(); x.shadowColor = col; x.shadowBlur = blur; x.strokeStyle = col; x.fillStyle = col; x.lineCap = 'round'; fn(); x.restore(); };
    const line = (x0, y0, x1, y1, w) => { x.lineWidth = w; x.beginPath(); x.moveTo(x0, y0); x.lineTo(x1, y1); x.stroke(); };
    const circ = (cx, cy, r, col) => { x.fillStyle = col; x.beginPath(); x.arc(cx, cy, r, 0, 7); x.fill(); };
    const poly = (pts, col) => { x.fillStyle = col; x.beginPath(); pts.forEach((p, i) => i ? x.lineTo(p[0], p[1]) : x.moveTo(p[0], p[1])); x.closePath(); x.fill(); };
    const rr = (col, a, b, w, h, r) => { x.fillStyle = col; x.beginPath(); if (x.roundRect) x.roundRect(a, b, w, h, r); else x.rect(a, b, w, h); x.fill(); };
    const K = W / 1024;

    // Pared, techo y suelo
    let g = x.createLinearGradient(0, 0, 0, 440); g.addColorStop(0, '#0b0920'); g.addColorStop(0.28, '#16113a'); g.addColorStop(1, '#1e1648');
    x.fillStyle = g; x.fillRect(0, 0, W, 440);
    x.strokeStyle = 'rgba(130,120,220,0.10)'; x.lineWidth = 1;
    for (let i = 0; i <= 9; i++) { x.beginPath(); x.moveTo(i * W / 9, 0); x.lineTo(W / 2 + (i * W / 9 - W / 2) * 0.86, 112); x.stroke(); }
    R('rgba(8,7,26,0.55)', 0, 0, W, 112);
    g = x.createLinearGradient(0, 440, 0, 576); g.addColorStop(0, '#1c1844'); g.addColorStop(1, '#0d0b24'); x.fillStyle = g; x.fillRect(0, 440, W, 136);
    x.strokeStyle = 'rgba(150,130,255,0.13)';
    [470, 504].forEach(yy => line(0, yy, W, yy, 1));
    for (let i = -3; i <= 15; i++) { const x0 = i * 96 + 32; line(x0, 440, x0 + (x0 - W / 2) * 0.55, 576, 1); }
    R('#0b0a1e', 0, 435, W, 6);

    // Neones del techo (estirados al ancho del cuarto)
    x.save(); x.scale(K, 1);
    neon('#c04cff', 14, () => { line(218, 2, 322, 96, 5); line(770, 2, 690, 96, 5); line(0, 52, 108, 104, 5); });
    neon('#28e0e0', 12, () => { line(126, 104, 314, 104, 4); line(362, 104, 656, 104, 4); line(698, 104, 930, 104, 4); line(942, 104, 1024, 62, 4); });
    x.restore();

    // Puerta lateral (salida al lobby)
    poly([[4, 232], [40, 246], [40, 470], [4, 490]], '#0d2a3a');
    neon('#3df0ff', 14, () => { x.lineWidth = 3; x.beginPath(); x.moveTo(4, 232); x.lineTo(40, 246); x.lineTo(40, 470); x.lineTo(4, 490); x.stroke(); });
    circ(33, 366, 3, '#eaffff');
    neon('#3df0ff', 8, () => { x.font = 'bold 12px sans-serif'; x.fillText('SALIR', 5, 222); });

    // Repisas, plantas, cables y póster sobre el sillón
    x.strokeStyle = '#090818'; x.lineWidth = 3; x.beginPath(); x.moveTo(0, 96); x.bezierCurveTo(70, 140, 40, 210, 130, 232); x.moveTo(190, 112); x.bezierCurveTo(230, 180, 180, 240, 250, 280); x.stroke();
    [[70, 200, 78], [176, 246, 70], [74, 296, 64]].forEach(([sx, sy, w], i) => {
      R('#2c2760', sx, sy, w, 5);
      rr('#4a3f7a', sx + 6, sy - 13, 14, 13, 2); circ(sx + 13, sy - 19, 9, '#2f9e62'); circ(sx + 7, sy - 15, 6, '#37b872'); circ(sx + 19, sy - 14, 6, '#268a54');
      R(i % 2 ? '#59e8ff' : '#ff6fb5', sx + 34, sy - 10, 8, 10); R('#6a62a0', sx + 46, sy - 15, 10, 15);
    });
    R('#231a52', 262, 216, 36, 82); neon('#b04cff', 6, () => { x.lineWidth = 2; x.beginPath(); x.moveTo(271, 288); x.quadraticCurveTo(278, 246, 290, 228); x.stroke(); }); circ(281, 240, 6, '#7a3cff');
    x.strokeStyle = '#111024'; line(326, 470, 322, 336, 4); line(322, 336, 304, 322, 4); neon('#c04cff', 22, () => { x.beginPath(); x.arc(300, 322, 8, 0, 7); x.fill(); });

    // Sillón largo (couch): cabe acostada a lo largo
    R('#15122c', 70, 452, 8, 14); R('#15122c', 290, 452, 8, 14);
    rr('#2c2749', 62, 368, 244, 66, 12);
    for (let i = 0; i < 3; i++) rr('#353060', 72 + i * 76, 378, 70, 44, 7);
    rr('#3a3463', 74, 418, 220, 36, 7); x.strokeStyle = '#2a2550'; line(148, 422, 148, 450, 2); line(222, 422, 222, 450, 2);
    rr('#262140', 54, 394, 28, 64, 9); rr('#262140', 286, 394, 28, 64, 9);
    rr('#d9d0e2', 248, 398, 36, 22, 8); rr('#ff8fc7', 86, 400, 24, 18, 6);

    // ---- Todo lo demás conserva sus medidas originales, desplazado a la derecha ----
    x.save(); x.translate(this.S, 0);
    // Ventanal: marco y huecos transparentes (la ciudad se dibuja detrás en vivo)
    R('#07071a', 388, 132, 514, 278); this.PANES.forEach(p => x.clearRect(p[0], p[1], p[2], p[3]));
    R('#2a2456', 382, 398, 526, 10); R('#443c80', 382, 398, 526, 2);
    neon('#c04cff', 10, () => line(182, 131, 306, 131, 4));

    // Ventanita con persiana detrás del tocador
    R('#0a0920', 188, 163, 140, 180);
    g = x.createLinearGradient(0, 169, 0, 337); g.addColorStop(0, '#16324e'); g.addColorStop(1, '#0f2238'); x.fillStyle = g; x.fillRect(194, 169, 128, 168);
    R('#0b1a2a', 204, 250, 22, 87); R('#0b1a2a', 292, 232, 24, 105); neon('#ff5b8a', 6, () => x.fillRect(208, 262, 6, 20)); neon('#59e8ff', 6, () => x.fillRect(298, 246, 10, 14));
    for (let yy = 169; yy < 230; yy += 7) R('#2b2a4e', 194, yy, 128, 5);

    // Espejo iluminado
    R('#2c2760', 250, 338, 10, 26);
    g = x.createRadialGradient(245, 288, 4, 255, 300, 40); g.addColorStop(0, '#3a5d94'); g.addColorStop(1, '#101a38'); x.fillStyle = g; x.beginPath(); x.arc(255, 300, 39, 0, 7); x.fill();
    x.strokeStyle = 'rgba(255,255,255,0.22)'; line(236, 290, 252, 274, 3); line(246, 300, 266, 280, 2);
    neon('#e8fbff', 16, () => { x.lineWidth = 7; x.beginPath(); x.arc(255, 300, 41, 0, 7); x.stroke(); });
    neon('#59e8ff', 10, () => { x.lineWidth = 2; x.beginPath(); x.arc(255, 300, 47, 0, 7); x.stroke(); });

    // Tocador con brochas y maquillaje
    R('#3d3770', 163, 362, 170, 9); R('#4b4488', 163, 362, 170, 2); R('#2a2553', 168, 371, 58, 68); R('#211d45', 226, 371, 94, 18); R('#2a2553', 320, 371, 9, 68);
    [384, 404, 424].forEach(yy => { R('#1c193c', 172, yy, 50, 2); neon('#59e8ff', 5, () => x.fillRect(193, yy - 8, 8, 2)); });
    rr('#5a5490', 196, 344, 15, 18, 2);
    [['#ff8fc7', 199, 326], ['#ffffff', 203, 322], ['#ffd54a', 207, 328]].forEach(([col, bx, by]) => { x.strokeStyle = '#d8d0ff'; line(bx, 346, bx, by + 6, 1.6); circ(bx, by + 4, 2.6, col); });
    rr('#ff6fb5', 286, 346, 7, 16, 2); rr('#8fe9ff', 318, 341, 8, 21, 2); R('#ff3b6b', 271, 351, 4, 11); R('#d8d0ff', 271, 357, 4, 5);
    circ(238, 357, 5.5, '#ff9ccc'); circ(238, 357, 2.6, '#fff'); R('#b04cff', 250, 357, 14, 5);
    neon('#3df0ff', 8, () => { x.lineWidth = 2; x.strokeRect(333, 278, 17, 40); x.beginPath(); x.arc(341.5, 292, 4, 0, 7); x.stroke(); });
    rr('#aeb6e8', 200, 404, 62, 46, 6); rr('#dfe5ff', 200, 404, 62, 11, 6); neon('#59e8ff', 10, () => line(206, 440, 256, 440, 3));   // banquito
    neon('#c04cff', 16, () => line(342, 150, 342, 430, 5));                                                                          // pilar de neón

    // Bocinas y consola verde de música
    [350, 492].forEach(sx => {
      R('#11111f', sx, 348, 44, 98); x.strokeStyle = '#2c2c48'; x.lineWidth = 2; x.strokeRect(sx, 348, 44, 98);
      [[sx + 22, 372, 10], [sx + 22, 416, 15]].forEach(([cx, cy, r]) => { circ(cx, cy, r, '#1c1c30'); x.strokeStyle = '#3a3a5a'; x.lineWidth = 2; x.beginPath(); x.arc(cx, cy, r, 0, 7); x.stroke(); circ(cx, cy, r * 0.35, '#0a0a14'); });
    });
    x.fillStyle = '#0b2416'; x.beginPath(); x.moveTo(396, 446); x.lineTo(396, 335); x.arc(443, 335, 47, Math.PI, 0); x.lineTo(490, 446); x.closePath(); x.fill();
    neon('#39ff88', 18, () => { x.lineWidth = 6; x.beginPath(); x.moveTo(396, 446); x.lineTo(396, 335); x.arc(443, 335, 47, Math.PI, 0); x.lineTo(490, 446); x.stroke(); });
    neon('#39ff88', 8, () => { x.lineWidth = 3; x.beginPath(); x.moveTo(410, 440); x.lineTo(410, 338); x.arc(443, 338, 33, Math.PI, 0); x.lineTo(476, 440); x.stroke(); });
    R('#123a22', 416, 326, 54, 24); neon('#6dffab', 5, () => { for (let i = 0; i < 6; i++) x.fillRect(420 + i * 8, 331, 5, 14); });
    neon('#39ff88', 6, () => { for (let i = 0; i < 6; i++) line(420 + i * 9.2, 368, 420 + i * 9.2, 430, 2.5); x.lineWidth = 2.5; x.beginPath(); x.ellipse(443, 399, 16, 24, 0, 0, 7); x.stroke(); });
    R('#0b2416', 390, 440, 106, 8);
    [356, 498].forEach(nx => neon('#39ff88', 10, () => { x.lineWidth = 2; x.strokeRect(nx, 310, 30, 30); x.font = 'bold 20px sans-serif'; x.textAlign = 'center'; x.fillText('♪', nx + 15, 333); }));

    // Cama pegada a la pared derecha
    R('#120f2c', 960, 112, 64, 330); R('#1a163a', 968, 128, 40, 30); [136, 144, 152].forEach(yy => R('#0d0b24', 972, yy, 32, 2));
    rr('#4b3b5e', 968, 328, 60, 122, 6);
    R('#2d2742', 708, 438, 316, 32); rr('#d9d0e2', 704, 404, 322, 36, 8);
    rr('#2d2a48', 928, 350, 90, 52, 10); rr('#3a3658', 952, 380, 76, 34, 9);
    poly([[700, 400], [770, 382], [926, 378], [938, 440], [902, 470], [720, 476], [696, 452]], '#b7a3bb');
    x.strokeStyle = '#9a86a0'; x.lineWidth = 2; x.beginPath(); x.moveTo(716, 420); x.quadraticCurveTo(800, 400, 880, 430); x.moveTo(760, 460); x.quadraticCurveTo(840, 440, 920, 452); x.stroke();
    poly([[736, 393], [802, 384], [838, 472], [770, 476]], '#7d3a55'); poly([[852, 384], [906, 380], [916, 442], [872, 452]], '#6f6a80');
    R('#5a4630', 978, 452, 46, 46); R('#6d5740', 978, 452, 46, 5); R('#59e8ff', 986, 446, 6, 8); R('#ff6fb5', 1000, 444, 8, 10);
    x.fillStyle = '#b7a3bb'; x.beginPath(); x.ellipse(896, 500, 30, 8, 0, 0, 7); x.fill();
    x.restore();

    // Borde frontal con tira de neón
    R('#090818', 0, 532, W, 44);
    x.save(); x.scale(K, 1); neon('#c04cff', 12, () => [[0, 226], [252, 772], [796, 1024]].forEach(([a, b]) => line(a + 4, 541, b - 4, 541, 4))); x.restore();
  },
  // Ciudad tras el ventanal, pre-dibujada para cada clima: 0 lluvia, 1 amanecer/día, 2 atardecer, 3 noche estrellada
  buildCity(w) {
    const c = document.createElement('canvas'); c.width = 988; c.height = 512;
    const x = c.getContext('2d'); x.scale(2, 2);
    let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const P = [
      { sky: ['#15232c', '#22363f', '#2d4850'], far: '#1e3542', mid: '#142732', near: '#0b1820', win: ['#7df9ff', '#bff', '#ffd9a0'], lit: 0.34, sign: 1 },
      { sky: ['#6fb6ee', '#bfe0f5', '#ffe2c2'], far: '#9fb8d4', mid: '#7590b4', near: '#4f668c', win: ['#eaf6ff', '#fff6d8'], lit: 0.1, sign: 0.2 },
      { sky: ['#5a3a8e', '#ff7a6b', '#ffd27a'], far: '#b85a7c', mid: '#7c3b6c', near: '#3c2148', win: ['#ffe9a8', '#fff3c9'], lit: 0.14, sign: 0.35 },
      { sky: ['#02020a', '#070818', '#0c0e2a'], far: '#0c1026', mid: '#080a18', near: '#04050d', win: ['#ffe9a8', '#7df9ff'], lit: 0.2, sign: 0.8 }
    ][w];
    const g = x.createLinearGradient(0, 0, 0, 256); g.addColorStop(0, P.sky[0]); g.addColorStop(0.6, P.sky[1]); g.addColorStop(1, P.sky[2]); x.fillStyle = g; x.fillRect(0, 0, 494, 256);
    const sun = (sx, sy, r, c0, c1) => { const sg = x.createRadialGradient(sx, sy, 6, sx, sy, r); sg.addColorStop(0, c0); sg.addColorStop(0.25, c1); sg.addColorStop(1, 'rgba(255,220,160,0)'); x.fillStyle = sg; x.fillRect(0, 0, 494, 256); };
    const clouds = (col, list) => { x.fillStyle = col; list.forEach(([cx, cy, cw]) => { x.beginPath(); x.ellipse(cx, cy, cw / 2, 7, 0, 0, 7); x.fill(); x.beginPath(); x.ellipse(cx + cw * 0.15, cy - 5, cw / 3.4, 6, 0, 0, 7); x.fill(); }); };
    if (w === 1) { sun(120, 70, 120, 'rgba(255,255,235,1)', 'rgba(255,240,190,0.7)'); clouds('rgba(255,255,255,0.75)', [[70, 120, 70], [250, 50, 110], [410, 90, 80]]); }
    if (w === 2) { sun(330, 150, 110, 'rgba(255,245,200,1)', 'rgba(255,220,140,0.75)'); clouds('rgba(255,255,255,0.25)', [[60, 50, 80], [210, 34, 110], [400, 70, 70]]); }
    if (w === 3) {
      for (let i = 0; i < 150; i++) { x.fillStyle = `rgba(255,255,255,${0.3 + rnd() * 0.7})`; const s = rnd() < 0.12 ? 2 : 1; x.fillRect(rnd() * 494, rnd() * 190, s, s); }
      x.fillStyle = '#f4f1dc'; x.beginPath(); x.arc(410, 46, 17, 0, 7); x.fill(); x.fillStyle = P.sky[0]; x.beginPath(); x.arc(403, 41, 15, 0, 7); x.fill();
    }
    seed = 7;
    const layer = (n, wMin, wMax, hMin, hMax, col, detail) => {
      let bx = -10;
      for (let i = 0; i < n; i++) {
        const bw = wMin + rnd() * (wMax - wMin), bh = hMin + rnd() * (hMax - hMin), by = 256 - bh;
        x.fillStyle = col; x.fillRect(bx, by, bw, bh);
        if (rnd() < 0.4) x.fillRect(bx + bw * 0.4, by - 14 - rnd() * 16, 3, 30);
        for (let wy = by + 6; wy < 250; wy += detail + 3) for (let wx = bx + 4; wx < bx + bw - 4; wx += detail + 3) {
          if (rnd() < P.lit) { x.fillStyle = P.win[Math.floor(rnd() * P.win.length)]; x.globalAlpha = 0.35 + rnd() * 0.5; x.fillRect(wx, wy, detail, detail); x.globalAlpha = 1; }
        }
        if (rnd() < 0.5 * P.sign) {
          const sc = ['#ff5b8a', '#59e8ff', '#c04cff', '#ffd54a'][Math.floor(rnd() * 4)], sw = 8 + rnd() * 10, sh = 14 + rnd() * 22, sx = bx + rnd() * Math.max(1, bw - sw), sy = by + 14 + rnd() * Math.max(1, bh * 0.5);
          x.save(); x.shadowColor = sc; x.shadowBlur = 8; x.globalAlpha = 0.5 + 0.5 * P.sign; x.strokeStyle = sc; x.lineWidth = 1.5; x.strokeRect(sx, sy, sw, sh);
          x.fillStyle = sc; for (let k = 0; k < 3; k++) x.fillRect(sx + 3, sy + 4 + k * (sh / 3.6), sw - 6, 2); x.restore();
        }
        bx += bw + rnd() * 6;
      }
    };
    layer(18, 20, 38, 90, 200, P.far, 2); layer(12, 30, 54, 70, 160, P.mid, 3); layer(8, 46, 84, 36, 100, P.near, 3);
    // Avenida con luces de autos, como en la referencia
    x.fillStyle = w === 1 ? '#3d4f70' : w === 2 ? '#2a1838' : '#060a10'; x.beginPath(); x.moveTo(205, 256); x.lineTo(238, 176); x.lineTo(262, 176); x.lineTo(330, 256); x.fill();
    for (let i = 0; i < 46; i++) { const u = rnd(), yy = 180 + u * 74, half = 6 + u * 46, xx = 250 + (rnd() - 0.5) * 2 * half + u * 14; x.fillStyle = rnd() < 0.5 ? '#ff4d5e' : '#fff3c9'; x.globalAlpha = w === 1 ? 0.45 : 0.7; x.fillRect(xx, yy, 2 + u * 2, 1.5 + u); }
    x.globalAlpha = 1;
    if (w === 0) { x.fillStyle = 'rgba(160,200,215,0.10)'; x.fillRect(0, 0, 494, 256); }
    return c;
  }
};
G.modes.room = Room;
