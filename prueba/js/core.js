'use strict';
/* =====================================================================
   NÚCLEO: utilidades, guardado, audio procedural, entrada, motor 3D.
   ===================================================================== */
const $ = s => document.querySelector(s);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;
const rand = (a, b) => a + Math.random() * (b - a);
const V3 = THREE.Vector3;
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

/* ---------------------------------------------------------------- SAVE */
const Save = {
  KEY: 'aventura_diciembre_v1',
  data: null,
  defaults() {
    return {
      ep1: { locks: [false, false, false], pet: null, drawing: null, drawings: [null, null, null], answers: [], chestOpened: false },
      ep2: { sacrifices: 0, completed: false, giftOpened: false }
    };
  },
  load() {
    const d = this.defaults();
    try {
      // Si el guardado principal falta o se dañó, se usa la copia de respaldo
      let p = null;
      try { p = JSON.parse(localStorage.getItem(this.KEY) || 'null'); } catch (e) { p = null; }
      if (!p) { try { p = JSON.parse(localStorage.getItem(this.KEY + '_respaldo') || 'null'); } catch (e) { p = null; } }
      if (p) { Object.assign(d.ep1, p.ep1 || {}); Object.assign(d.ep2, p.ep2 || {}); }
    } catch (e) { console.warn('No se pudo leer el guardado', e); }
    this.data = d;
  },
  commit() {
    // Primero el guardado principal. La copia de respaldo es opcional: si la memoria del teléfono
    // no alcanza para las dos (los dibujos pesan), se borra el respaldo y el avance igual se guarda.
    const j = JSON.stringify(this.data);
    try { localStorage.setItem(this.KEY, j); }
    catch (e) {
      try { localStorage.removeItem(this.KEY + '_respaldo'); localStorage.setItem(this.KEY, j); }
      catch (e2) { console.warn('No se pudo guardar', e2); return false; }
      return true;
    }
    try { localStorage.setItem(this.KEY + '_respaldo', j); } catch (e) { try { localStorage.removeItem(this.KEY + '_respaldo'); } catch (_) { } }
    return true;
  },
  reset() { try { localStorage.removeItem(this.KEY); localStorage.removeItem(this.KEY + '_respaldo'); } catch (e) { } this.load(); }
};

/* --------------------------------------------------------------- AUDIO */
const mf = m => 440 * Math.pow(2, (m - 69) / 12);
const Sfx = {
  ctx: null, master: null, mus: null, nbuf: null,
  mode: null, nextT: 0, step: 0, nextBeat: 0, terror: 0, chase: false,
  MEL: [72, 0, 76, 79, 76, 0, 72, 0, 74, 0, 77, 81, 77, 0, 74, 0, 76, 0, 79, 84, 79, 0, 76, 0, 77, 76, 74, 72, 74, 0, 67, 0],
  BASS: [48, 48, 50, 50, 48, 48, 53, 55],

  init() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    const c = this.ctx = new AC();
    this.master = c.createGain(); this.master.gain.value = 0.85; this.master.connect(c.destination);
    this.mus = c.createGain(); this.mus.gain.value = this.musOff() ? 0 : 0.55; this.mus.connect(this.master);
    const len = c.sampleRate; this.nbuf = c.createBuffer(1, len, c.sampleRate);
    const ch = this.nbuf.getChannelData(0); for (let i = 0; i < len; i++) ch[i] = Math.random() * 2 - 1;
    setInterval(() => this.tick(), 50);
  },
  now() { return this.ctx ? this.ctx.currentTime : 0; },
  // Música de fondo apagable (los efectos siguen sonando). Se recuerda en el teléfono.
  musOff() { try { return localStorage.getItem('aventura_musica_off') === '1'; } catch (e) { return false; } },
  toggleMusica() {
    const off = !this.musOff();
    try { localStorage.setItem('aventura_musica_off', off ? '1' : '0'); } catch (e) { }
    if (this.mus) this.mus.gain.setTargetAtTime(off ? 0 : 0.55, this.ctx.currentTime, 0.08);
    this.pintarBoton(); return off;
  },
  pintarBoton() {
    const b = $('#musica-btn'); if (!b) return;
    const S = typeof Sonido !== 'undefined' ? Sonido : null, off = S ? S.silencio() || (S.vol('musica') < 0.01 && S.vol('efectos') < 0.01) : this.musOff();
    b.textContent = off ? '🔇' : '🎵'; b.classList.toggle('off', off);
  },
  tone(f, d, type, vol, when, dest, slide) {
    if (!this.ctx) return;
    const c = this.ctx, t = when || c.currentTime;
    const o = c.createOscillator(), g = c.createGain();
    o.type = type || 'sine'; o.frequency.setValueAtTime(f, t);
    if (slide) o.frequency.exponentialRampToValueAtTime(slide, t + d);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(Math.max(vol, 0.0002), t + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t + d);
    o.connect(g); g.connect(dest || this.master); o.start(t); o.stop(t + d + 0.05);
  },
  noise(d, vol, when, freq, ftype, dest) {
    if (!this.ctx) return;
    const c = this.ctx, t = when || c.currentTime;
    const s = c.createBufferSource(); s.buffer = this.nbuf; s.loop = true;
    const fl = c.createBiquadFilter(); fl.type = ftype || 'highpass'; fl.frequency.value = freq || 4000;
    const g = c.createGain(); g.gain.setValueAtTime(Math.max(vol, 0.0002), t); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
    s.connect(fl); fl.connect(g); g.connect(dest || this.master);
    s.start(t, Math.random() * 0.5); s.stop(t + d + 0.03);
  },
  setMusic(m) { this.mode = m; this.step = 0; this.nextT = 0; this.nextBeat = 0; },
  tick() {
    if (!this.ctx || !this.mode || this.ctx.state !== 'running') return;
    const c = this.ctx;
    if (this.nextT < c.currentTime) this.nextT = c.currentTime + 0.05;
    while (this.nextT < c.currentTime + 0.25) this.nextT += this.schedule(this.nextT, this.step++);
  },
  schedule(t, i) {
    const m = this.mode, mus = this.mus;
    if (m === 'fiesta') return Fiesta31.musica(t, i, mus);
    if (m === 'happy' || m === 'finale') {
      const dur = m === 'happy' ? 0.2 : 0.26;
      const n = this.MEL[i % 32], b = this.BASS[(i >> 2) % 8];
      if (n) {
        if (m === 'happy') this.tone(mf(n), dur * 1.5, 'square', 0.06, t, mus);
        else { this.tone(mf(n), dur * 2.4, 'triangle', 0.13, t, mus); this.tone(mf(n + 12), dur * 1.2, 'sine', 0.05, t, mus); }
      }
      if (i % 4 === 0) this.tone(mf(b), dur * 1.8, 'triangle', 0.17, t, mus);
      if (i % 4 === 2) this.tone(mf(b + 12), dur, 'triangle', 0.1, t, mus);
      if (i % 2 === 1) this.noise(0.04, 0.045, t, 7000, 'highpass', mus);
      if (i % 8 === 0) this.tone(120, 0.12, 'sine', 0.25, t, mus, 45);
      if (i % 8 === 4) this.noise(0.1, 0.08, t, 1800, 'bandpass', mus);
      return dur;
    }
    // 'hunt' y 'heart': latido cuyo ritmo y volumen dependen del radio de terror
    if (t >= this.nextBeat) {
      const k = m === 'heart' ? 0.4 : this.terror;
      const v = lerp(0.1, 0.95, k);
      this.tone(62, 0.16, 'sine', v, t, this.master, 38); this.tone(124, 0.09, 'triangle', v * 0.5, t, this.master, 70);
      this.tone(54, 0.18, 'sine', v * 0.75, t + 0.17, this.master, 32); this.tone(108, 0.09, 'triangle', v * 0.35, t + 0.17, this.master, 60);
      this.nextBeat = t + lerp(1.25, 0.42, k);
    }
    if (m === 'hunt') {
      if (i % 40 === 0) { this.tone(55, 4.2, 'sawtooth', 0.03, t, mus); this.tone(82.4, 4.2, 'sine', 0.05, t, mus); }
      if (this.chase && i % 2 === 0) {
        this.tone(i % 4 ? 233 : 220, 0.06, 'square', 0.05, t, mus);
        if (i % 8 === 0) this.noise(0.09, 0.07, t, 320, 'lowpass', mus);
      }
    }
    return 0.1;
  },
  // Lluvia de fondo (ciudad Cyberpunk): ruido suave en bucle, k = 0..1
  lluviaAmb(k) {
    if (!this.ctx) return;
    if (!this.rain) {
      const c = this.ctx, s = c.createBufferSource(); s.buffer = this.nbuf; s.loop = true;
      const f = c.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 1800; f.Q.value = 0.5;
      const f2 = c.createBiquadFilter(); f2.type = 'highpass'; f2.frequency.value = 400;
      const g = c.createGain(); g.gain.value = 0; s.connect(f); f.connect(f2); f2.connect(g); g.connect(this.master); s.start();
      this.rain = g;
    }
    this.rain.gain.setTargetAtTime(clamp(k, 0, 1) * 0.085, this.ctx.currentTime, 0.3);
  },
  // Efectos
  jump() { this.tone(420, 0.16, 'square', 0.07, 0, null, 780); },
  boing() { this.tone(180, 0.35, 'sine', 0.3, 0, null, 640); },
  click() { this.tone(880, 0.05, 'square', 0.06); },
  pop() { this.tone(700, 0.08, 'sine', 0.15, 0, null, 1200); },
  love() { const t = this.now(); this.tone(880, 0.12, 'sine', 0.15, t); this.tone(1320, 0.2, 'sine', 0.12, t + 0.08); },
  nom() { const t = this.now(); this.tone(300, 0.07, 'square', 0.08, t); this.tone(240, 0.07, 'square', 0.08, t + 0.1); },
  unlock() { const t = this.now();[523, 659, 784, 1047].forEach((f, i) => this.tone(f, 0.22, 'triangle', 0.22, t + i * 0.11)); },
  fall() { this.tone(500, 0.5, 'sawtooth', 0.07, 0, null, 90); },
  error() { this.tone(200, 0.15, 'square', 0.08); },
  type() { this.tone(900 + Math.random() * 300, 0.025, 'square', 0.02); },
  whoosh() { this.noise(0.18, 0.16, 0, 1200, 'bandpass'); },
  hit() { this.noise(0.16, 0.45, 0, 900, 'lowpass'); this.tone(160, 0.22, 'sawtooth', 0.25, 0, null, 50); },
  yelp() { this.tone(650, 0.3, 'sawtooth', 0.09, 0, null, 1250); },
  down() { this.tone(320, 0.55, 'sawtooth', 0.12, 0, null, 70); },
  hook() {
    const t = this.now();
    this.tone(1200, 0.5, 'square', 0.07, t); this.tone(1790, 0.6, 'square', 0.05, t);
    this.noise(0.3, 0.2, t, 3000, 'highpass'); this.tone(90, 0.9, 'sine', 0.4, t, null, 40);
    this.tone(220, 2.2, 'sawtooth', 0.06, t + 0.5, null, 1400);
  },
  gen() { const t = this.now();[392, 523, 659].forEach((f, i) => this.tone(f, 0.18, 'square', 0.06, t + i * 0.09)); },
  fanfare() {
    const t = this.now(), seq = [[72, 0, .14], [72, .15, .14], [72, .3, .14], [76, .45, .3], [79, .78, .3], [84, 1.1, .9]];
    seq.forEach(([n, o, d]) => { this.tone(mf(n), d, 'square', 0.12, t + o); this.tone(mf(n - 12), d, 'triangle', 0.16, t + o); });
    [60, 64, 67].forEach(n => this.tone(mf(n), 1.0, 'triangle', 0.1, t + 1.1));
  },
  // Escaneo láser de 3 s. Devuelve una función para cortarlo si levanta el dedo.
  scanStart() {
    if (!this.ctx) return () => { };
    const c = this.ctx, t = c.currentTime, o = c.createOscillator(), g = c.createGain();
    o.type = 'sawtooth'; o.frequency.setValueAtTime(220, t); o.frequency.exponentialRampToValueAtTime(1500, t + 3);
    g.gain.value = 0.045; o.connect(g); g.connect(this.master); o.start(t); o.stop(t + 3.05);
    const iv = setInterval(() => this.tone(1800, 0.04, 'square', 0.05), 170);
    let done = false;
    const stop = () => { if (done) return; done = true; clearInterval(iv); try { g.gain.setTargetAtTime(0, c.currentTime, 0.02); o.stop(c.currentTime + 0.1); } catch (e) { } };
    setTimeout(stop, 3050); return stop;
  },
  // Gruñido gatuno: diente de sierra grave con trémolo
  growl() {
    if (!this.ctx) return;
    const c = this.ctx, t = c.currentTime, d = 1.6;
    const o = c.createOscillator(), l = c.createOscillator(), lg = c.createGain(), m = c.createGain(), g = c.createGain(), f = c.createBiquadFilter();
    o.type = 'sawtooth'; o.frequency.setValueAtTime(98, t); o.frequency.linearRampToValueAtTime(74, t + d);
    l.frequency.value = 27; lg.gain.value = 0.5; m.gain.value = 0.6; f.type = 'lowpass'; f.frequency.value = 750;
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.26, t + 0.15); g.gain.setValueAtTime(0.26, t + d - 0.35); g.gain.linearRampToValueAtTime(0.0001, t + d);
    l.connect(lg); lg.connect(m.gain); o.connect(f); f.connect(m); m.connect(g); g.connect(this.master);
    o.start(t); l.start(t); o.stop(t + d + 0.05); l.stop(t + d + 0.05);
    this.noise(d, 0.05, t, 900, 'bandpass');
  },
  meow() { const t = this.now(); this.tone(640, 0.3, 'triangle', 0.14, t, null, 990); this.tone(990, 0.32, 'triangle', 0.1, t + 0.28, null, 520); },
  firework() {
    const t = this.now();
    this.noise(0.5, 0.1, t, 500, 'lowpass'); this.noise(0.35, 0.04, t + 0.12, 5000, 'highpass');
  }
};

/* --------------------------------------------------------------- INPUT */
const Input = {
  mx: 0, my: 0, keys: {}, lx: 0, ly: 0,
  joyId: null, lookId: null, jx: 0, jy: 0, lastX: 0, lastY: 0,
  taps: {}, onTap: null, onDrag: null, dragId: null,

  init() {
    const L = $('#touch-layer'), joy = $('#joy'), knob = $('#joy-knob');
    const endJoy = this.endJoy = () => {
      this.joyId = null;
      this.mx = this.my = 0;
      joy.classList.remove('activo');
      joy.style.left = joy.style.top = knob.style.transform = '';
    };
    const stick = (x,y) => {
      const dx = x - this.jx, dy = y - this.jy, l = Math.hypot(dx,dy);
      // La base sigue al dedo si rebasa el aro. Así se puede invertir la marcha sin volver al inicio.
      if (l > this.radio * 1.35) {
        const k = 1-this.radio*1.35/l;
        this.jx += dx*k; this.jy += dy*k;
      }
      joy.style.left = this.jx+'px'; joy.style.top = this.jy+'px';
      const u = Math.min(1, this.radio/Math.max(l,1));
      knob.style.transform = 'translate('+dx*u+'px,'+dy*u+'px)';
      const fuerza = clamp((l-6)/(this.radio*.92-6),0,1)/Math.max(1,l);
      this.mx = dx*fuerza; this.my = -dy*fuerza;
    };
    document.addEventListener('pointerdown', e => {
      document.body.classList.toggle('tactil',e.pointerType !== 'mouse');
      if (!e.target.closest('.atajos')) UI.cerrarAtajos();
    },true);
    L.addEventListener('pointerdown', e => {
      e.preventDefault();
      try { L.setPointerCapture(e.pointerId); } catch (_) { }
      // Arrastre libre (por ejemplo, sobar a una mascota con el dedo): si el modo lo toma, no mueve la cámara
      if (this.onDrag && this.dragId == null && this.onDrag('down', e.clientX, e.clientY)) { this.dragId = e.pointerId; return; }
      this.taps[e.pointerId] = { x: e.clientX, y: e.clientY, t: performance.now() };
      const x=e.clientX,y=e.clientY, tactil=e.pointerType!=='mouse';
      if (tactil && this.joyId == null && !G.busy && x < innerWidth*.44 && y > innerHeight*.38) {
        const b = joy.getBoundingClientRect(), cx=b.x+b.width/2, cy=b.y+b.height/2;
        const fijo=b.width>0 && Math.hypot(x-cx,y-cy) <= b.width*.53;
        this.radio = clamp((b.width||116)*.335,32,46);
        this.joyId=e.pointerId;
        this.jx=fijo?cx:x; this.jy=fijo?cy:y;
        joy.classList.add('activo');
        if (fijo) this.taps[e.pointerId].movido=true;
        stick(x,y);
      } else if (this.lookId === null) {
        this.lookId = e.pointerId; this.lastX = e.clientX; this.lastY = e.clientY; this.dedo = e.pointerType !== 'mouse'; G.cam.vy = G.cam.vp = 0;
      } else if (this.pinchId == null) {
        // Segundo dedo en la zona de cámara: pellizco para acercar o alejar
        delete this.taps[this.lookId]; delete this.taps[e.pointerId];
        this.lx = this.ly = 0;
        this.pinchId = e.pointerId; this.px = e.clientX; this.py = e.clientY;
        this.pinch0 = Math.max(30, Math.hypot(this.px - this.lastX, this.py - this.lastY)); this.zoom0 = G.cam.zoom || 1;
      }
    });
    L.addEventListener('pointermove', e => {
      const inicio=this.taps[e.pointerId];
      if (inicio && !inicio.movido) {
        inicio.movido = Math.hypot(e.clientX-inicio.x,e.clientY-inicio.y) > (e.pointerType==='mouse'?3:6);
        if (!inicio.movido && this.lookId===e.pointerId) return;
      }
      if (e.pointerId === this.dragId) { if (this.onDrag) this.onDrag('move', e.clientX, e.clientY); return; }
      if (this.pinchId != null && (e.pointerId === this.pinchId || e.pointerId === this.lookId)) {
        if (e.pointerId === this.pinchId) { this.px = e.clientX; this.py = e.clientY; } else { this.lastX = e.clientX; this.lastY = e.clientY; }
        this.setZoom(this.zoom0 * this.pinch0 / Math.max(30, Math.hypot(this.px - this.lastX, this.py - this.lastY))); return;
      }
      if (e.pointerId === this.joyId) {
        stick(e.clientX,e.clientY);
      } else if (e.pointerId === this.lookId) {
        this.lx += e.clientX - this.lastX; this.ly += e.clientY - this.lastY;
        this.lastX = e.clientX; this.lastY = e.clientY;
      }
    });
    const up = e => {
      if (e.pointerId === this.dragId) { this.dragId = null; if (this.onDrag) this.onDrag('up', e.clientX, e.clientY); return; }
      const tp = this.taps[e.pointerId]; delete this.taps[e.pointerId];
      if (e.pointerId === this.joyId) endJoy();
      if (e.pointerId === this.pinchId) this.pinchId = null;
      if (e.pointerId === this.lookId) {
        this.lookId = this.pinchId ?? null;
        if (this.lookId != null) {this.lastX=this.px; this.lastY=this.py;}
        this.pinchId = null;
      }
      if (tp && !tp.movido && e.type === 'pointerup' && this.onTap && performance.now() - tp.t < 450 &&
        Math.hypot(e.clientX - tp.x, e.clientY - tp.y) < 14) this.onTap(e.clientX, e.clientY);
    };
    L.addEventListener('pointerup', up); L.addEventListener('pointercancel', up);
    L.addEventListener('lostpointercapture', up);
    document.addEventListener('visibilitychange',()=>{if(document.hidden)this.reset();});
    addEventListener('orientationchange',()=>this.reset());
    L.addEventListener('contextmenu', e => e.preventDefault());

    const typing = e => /^(TEXTAREA|INPUT)$/.test(e.target.tagName);
    addEventListener('keydown', e => {
      if (typing(e)) return;
      if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) e.preventDefault();
      if (e.code === 'Escape') UI.cerrarAtajos();
      if (!e.repeat && !this.keys[e.code]) UI.pressKey(e.code);
      this.keys[e.code] = true;
    });
    addEventListener('keyup', e => { this.keys[e.code] = false; });
    addEventListener('blur', () => this.reset());

    // Bloqueo de gestos del navegador (zoom, scroll, pull-to-refresh)
    ['gesturestart', 'gesturechange', 'gestureend'].forEach(n => document.addEventListener(n, e => e.preventDefault(), { passive: false }));
    document.addEventListener('touchmove', e => {
      if (!e.target.closest || !e.target.closest('.scroll,.scrollx,textarea')) e.preventDefault();
    }, { passive: false });
    let lastTouch = 0;
    document.addEventListener('touchend', e => {
      const n = Date.now();
      if (n - lastTouch < 320 && e.target.closest && !e.target.closest('.overlay,button,textarea,input')) e.preventDefault();
      lastTouch = n;
    }, { passive: false });
    addEventListener('wheel', e => {
      if (e.ctrlKey) { e.preventDefault(); return; }
      if (e.target === L || e.target.id === 'game') this.setZoom((G.cam.zoom || 1) * (e.deltaY > 0 ? 1.12 : 0.89));
    }, { passive: false });
    ['zoom-mas', 'zoom-menos'].forEach((id, i) => $('#' + id).addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); Sfx.click(); this.setZoom((G.cam.zoom || 1) * (i ? 1.25 : 0.8)); }));
  },
  // De muy cerquita (0.1 = sus propios ojos, primera persona) a un poco más lejos que lo normal
  distanciaMinima() { return Math.min(2.12, (G.cam.head || 1.5)*1.42); },
  setZoom(z) {
    G.cam.detalle=null;
    const a = G.cam.zoom || 1;
    const limite = G.cam.override ? .17 : Math.max(.17, this.distanciaMinima()/G.cam.dist);
    if (a <= .1 && z > a) z = Math.max(z, limite);
    else if (z < limite && z < a) z = .1;
    G.cam.zoom = clamp(z, 0.1, 1.7);
  },
  reset() {
    this.keys = {}; this.mx = this.my = 0; this.joyId = null; this.lookId = null; G.cam.py = G.cam.pp = G.cam.vy = G.cam.vp = 0; this.pinchId = null; this.lx = this.ly = 0;
    this.taps={}; this.dragId=null; this.endJoy?.(); UI.cerrarAtajos();
    if (G.player) G.player.jumpQ=0;
  },
  getMove() {
    let x = this.mx, y = this.my; const k = this.keys;
    if (k.KeyA || k.ArrowLeft) x -= 1; if (k.KeyD || k.ArrowRight) x += 1;
    if (k.KeyW || k.ArrowUp) y += 1; if (k.KeyS || k.ArrowDown) y -= 1;
    const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; }
    return { x, y };
  },
  takeLook() { const r = { x: this.lx, y: this.ly }; this.lx = this.ly = 0; return r; }
};

/* ------------------------------------------------------------------ UI */
const UI = {
  actions: [], sig: null, toastT: null,
  cerrarAtajos() {
    if (!this.atajos) return;
    this.atajos = false;
    $('#actions').classList.remove('abierto');
    $('#actions .desplegar')?.setAttribute('aria-expanded','false');
  },
  iconoAccion(a) {
    const trazo = d => '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="'+d+'"/></svg>';
    const rutas = {
      jump:'M5 12 12 5l7 7M12 6v11M7 20h10',
      misCasas:'M3 11 12 3l9 8M5 10v10h5v-6h4v6h5V10',
      editarCasa:'M4 20l4-1L20 7l-3-3L5 16zM14 7l3 3M4 20h16',
      hora:'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0M12 7v5l4 2',
      accNo:'M6 6l12 12M18 6 6 18',
      mas:'M5 12h.1M12 12h.1M19 12h.1',
      accsuelta:'M4 16v4h16v-4M12 3v12m-5-5 5 5 5-5'
    };
    const id = String(a.id), d = rutas[id] || (id.startsWith('hora') ? rutas.hora : id.startsWith('accmas') ? rutas.mas : null);
    return d ? trazo(d) : a.icon || '✦';
  },
  setActions(list) {
    this.actions = list;
    const sig = list.map(a => [a.id,a.label,a.key,a.icon,a.cls].join('|')).join(';');
    if (sig === this.sig) return;
    this.sig = sig;
    const box = $('#actions'), salto = list.find(a => a.id === 'jump');
    const grupo = nombre => { const g=document.createElement('div'); g.className=nombre; return g; };
    const auxiliar = a => ['misCasas','editarCasa','mcVistas'].includes(a.id) || String(a.id).startsWith('hora');
    const opciones = list.filter(auxiliar);
    const activas = list.filter(a => a!==salto && !auxiliar(a));
    // Mantener el salto en la misma coordenada incluso cuando cambia el objeto más cercano.
    activas.sort((a,b) => Number(b.key==='KeyE') - Number(a.key==='KeyE'));
    opciones.unshift(...activas.splice(3));
    const boton = (a,clase='') => {
      const b=document.createElement('button'), tecla=a.key?.replace(/^Key/,'');
      b.className='act '+(a.cls||'')+' '+clase;
      b.dataset.accion=a.id;
      b.setAttribute('aria-label',a.label);
      b.title=a.label+(tecla?' ('+tecla+')':'');
      b.innerHTML='<b aria-hidden="true">'+this.iconoAccion(a)+'</b><span>'+esc(a.label)+'</span>'+
        (tecla?'<kbd>'+esc(tecla==='Space'?'Espacio':tecla)+'</kbd>':'');
      const activar = () => {
        const cur=this.actions.find(x=>x.id===a.id);
        this.cerrarAtajos();
        if (cur && !G.busy) cur.fn();
      };
      // Si la acción abre otro menú bajo el dedo, esperar al clic evita tocar también el botón de atrás.
      b.addEventListener('pointerdown',e=>{
        e.stopPropagation();
        if (a.alSoltar || b.closest('.lista-atajos')) return;
        e.preventDefault();
        if (e.button===0) activar();
      });
      b.addEventListener('click',e=>{if (!e.detail || a.alSoltar || b.closest('.lista-atajos')) activar();});
      b.addEventListener('contextmenu',e=>e.preventDefault());
      return b;
    };
    const grupoAccion=grupo('contexto');
    activas.forEach((a,i)=>grupoAccion.append(boton(a,i?'alternativa':'principal')));
    box.replaceChildren(grupoAccion);
    if (salto) box.append(boton(salto,'salto'));
    if (!opciones.length) {this.cerrarAtajos(); return;}
    const menu=grupo('atajos'), panel=grupo('lista-atajos scroll'), tapa=document.createElement('button');
    const casa=opciones.some(a=>a.id==='misCasas');
    tapa.className='desplegar';
    tapa.innerHTML=this.iconoAccion({id:casa?'misCasas':'mas'})+'<span>'+(casa?'Casa':'Menú')+'</span><i></i>';
    tapa.setAttribute('aria-expanded',String(!!this.atajos));
    tapa.addEventListener('click',()=>{
      this.atajos=!this.atajos;
      box.classList.toggle('abierto',this.atajos);
      tapa.setAttribute('aria-expanded',String(this.atajos)); Sfx.click();
    });
    for (const a of opciones) panel.append(boton(a));
    menu.append(tapa,panel); box.append(menu);
  },
  pressKey(code) { if (G.busy) return; const a = this.actions.find(a => a.key === code); if (a) {this.cerrarAtajos(); a.fn();} },
  toast(msg, ms) {
    const t = $('#toast'); t.textContent = msg; t.classList.add('on');
    clearTimeout(this.toastT); this.toastT = setTimeout(() => t.classList.remove('on'), ms || 2400);
  },
  top(html) { const e = $('#hud-top'); if (e._h !== html) { e._h = html; e.innerHTML = html; } },
  hint(txt) { const e = $('#hud-hint'); if (e._h !== txt) { e._h = txt; e.textContent = txt; } },
  show(id) { $('#' + id).classList.add('on'); },
  hide(id) { $('#' + id).classList.remove('on'); },
  open(id) { G.busy = true; Input.reset(); this.show(id); },
  close(id) { this.hide(id); G.busy = false; },
  hideAll() {
    document.querySelectorAll('.overlay.on').forEach(o => { if (o.id !== 'ov-admin') o.classList.remove('on'); });
    $('#guide').style.display = 'none';
  },
  fade(cb) {
    const f = $('#fade'); f.classList.add('on');
    setTimeout(() => { cb(); setTimeout(() => f.classList.remove('on'), 120); }, 380);
  },
  // Escribe texto letra por letra. Devuelve una función para cancelar.
  typeText(el, text, speed, done) {
    let i = 0, stop = false; el.textContent = '';
    const step = () => {
      if (stop) return;
      i++; el.textContent = text.slice(0, i);
      if (text[i - 1] && text[i - 1] !== ' ' && i % 2 === 0) Sfx.type();
      if (i < text.length) setTimeout(step, /[.,:!?\n]/.test(text[i - 1]) ? speed * 5 : speed);
      else if (done) done();
    };
    step();
    return (finish) => { stop = true; if (finish) { el.textContent = text; if (done) done(); } };
  }
};

/* --------------------------------------------------------- CONSTRUCTORES */
function mat(color, o) { return new THREE.MeshLambertMaterial(Object.assign({ color }, o || {})); }
function box(w, h, d, color, o) { return new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat(color, o)); }
function sph(r, color, o) { return new THREE.Mesh(new THREE.SphereGeometry(r, 14, 10), mat(color, o)); }
function cone(r, h, color, seg, o) { return new THREE.Mesh(new THREE.ConeGeometry(r, h, seg || 12), mat(color, o)); }
function glow(color, o) { return new THREE.MeshBasicMaterial(Object.assign({ color }, o || {})); }
function put(m, x, y, z, parent) { m.position.set(x, y, z); if (parent) parent.add(m); return m; }

// Avatar de la jugadora: su MODELO 3D REAL de Roblox (OBJ + texturas). Se usa en el lobby, la sala final
// y también como cazadora (con su arma brillante). Mientras el modelo carga se ve una silueta luminosa.
function makeGirl(style) {
  const g = new THREE.Group(), parts = { armL: new THREE.Group(), armR: new THREE.Group(), legL: new THREE.Group(), legR: new THREE.Group() };
  if (Avatar3D.ready) { const m = Avatar3D.make(); g.add(m); g.userData.model = m; }
  else {
    const gm = glow(0xff9bd6, { transparent: true, opacity: 0.45 }), m = new THREE.Group();
    put(new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.2, 1.2, 12), gm), 0, 0.75, 0, m);
    put(new THREE.Mesh(new THREE.SphereGeometry(0.3, 14, 10), gm), 0, 1.62, 0, m);
    g.add(m); g.userData.model = m;
  }
  parts.armR.position.set(0.5, 1.3, 0); parts.armL.position.set(-0.5, 1.3, 0); g.add(parts.armR); g.add(parts.armL);
  if (style === 'hunter') {
    put(box(0.1, 0.1, 0.36, 0x222222), 0, -0.6, 0.12, parts.armR);
    put(new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.2, 1.25), glow(0xff3b6b)), 0, -0.6, 0.9, parts.armR);
    put(new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.3, 1.3), glow(0xff3b6b, { transparent: true, opacity: 0.25 })), 0, -0.6, 0.9, parts.armR);
  }
  g.userData.parts = parts; g.userData.wt = 0;
  return g;
}

// La jugadora ('girl') y la cazadora ('hunter') usan su modelo real de Roblox. Los intrusos ('bot') son de bloques.
function makeAvatar(style, tint) {
  if (style === 'girl' || style === 'hunter') return makeGirl(style);
  const g = new THREE.Group(), parts = {};
  put(box(0.8, 0.8, 0.42, tint), 0, 1.0, 0, g);
  const head = put(box(0.56, 0.56, 0.56, 0xffd9bf), 0, 1.7, 0, g);
  [-0.13, 0.13].forEach(x => put(new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.11, 0.03), glow(0x2a1a1a)), x, 0.04, 0.285, head));
  put(new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.04, 0.03), glow(0x553333)), 0, -0.13, 0.285, head);
  put(box(0.6, 0.16, 0.6, tint), 0, 0.33, 0, head);
  put(box(0.6, 0.06, 0.3, tint), 0, 0.26, 0.4, head);
  put(new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 6), glow(0xfff2a0)), 0, 0.36, 0.3, head);
  put(box(0.5, 0.6, 0.22, 0x8d6e63), 0, 1.02, -0.32, g);
  const limb = (x, y, color, len) => {
    const p = new THREE.Group(); p.position.set(x, y, 0);
    put(box(0.26, len, 0.26, color), 0, -len / 2, 0, p); g.add(p); return p;
  };
  parts.armL = limb(-0.54, 1.38, tint, 0.74);
  parts.armR = limb(0.54, 1.38, tint, 0.74);
  parts.legL = limb(-0.2, 0.62, 0x2d3a55, 0.62);
  parts.legR = limb(0.2, 0.62, 0x2d3a55, 0.62);
  g.userData.parts = parts; g.userData.wt = 0;
  return g;
}
// Pone la pose; cuando cambia de estado (caminar → saltar → caer → quieta) la mezcla unos instantes para que no dé tirones
function posar(U, m, pose, id, dt) {
  if (U.estado !== id) { U.mezcla = U.estado == null ? 0 : 0.2; U.estado = id; }
  if (U.mezcla > 0) { const k = clamp(dt / U.mezcla, 0, 1); U.mezcla -= dt; Avatar3D.pose(m, pose, k); } else Avatar3D.pose(m, pose);
}
function animAvatar(g, dt, moving, air, rate) {
  const U = g.userData, P = U.parts, m = U.model;
  U.wt += dt * (moving ? (rate || 11) : 0);
  const s = moving ? Math.sin(U.wt) * 0.9 : 0;
  // Pasos: suenan cada vez que un pie toca el piso en la animación (sin(wt) cruza cero)
  if (typeof Sonido !== 'undefined' && G.player && G.player.group === g && !U.forzar) {
    const pie = Math.floor(U.wt / Math.PI);
    if (moving && !air && pie !== U.pie && U.pie != null) Sonido.paso(G.player.rapido);
    U.pie = pie;
  }
  if (m && U.forzar) {
    // Una cinemática le pone la pose (cayendo, colgada, tirada…): U.forzar = { id, pose(t) }
    U.it = (U.it || 0) + dt; U.wasAir = false; U.land = 0; U.py = g.position.y;
    if (U.ms) m.scale.copy(U.ms); m.position.y = 0; m.rotation.set(0, m.rotation.y, 0);
    posar(U, m, U.forzar.pose(U.it), U.forzar.id, dt); return;
  }
  if (m) {
    // Su modelo real, articulado. Estados: quieta (respira, mira a los lados y a veces saluda),
    // caminando (se inclina en las curvas, cabecea), subiendo (brazos arriba, rodilla recogida),
    // cayendo (brazos que se agitan) y aterrizaje (se aplasta un poquito y dobla las rodillas).
    const k = Math.min(1, dt * 10), y = g.position.y;
    const vy = dt > 0 && U.py != null ? (y - U.py) / dt : 0; U.py = y;
    U.it = (U.it || 0) + dt; U.mv = lerp(U.mv || 0, moving ? 1 : 0, k);
    if (air) U.minVy = Math.min(U.minVy || 0, vy);
    if (U.wasAir && !air) {
      U.land = clamp(-(U.minVy || 0) / 15, 0.3, 1); U.minVy = 0;
      if (typeof Sonido !== 'undefined' && G.player && G.player.group === g) Sonido.aterriza(U.land);
      if (U.land > 0.55 && G.scene && G.player && G.player.group === g) G.puff('💨', new V3(g.position.x, g.position.y + 0.15, g.position.z), 3, 0.45);
    }
    if (!U.wasAir && !air && moving && !U.wasMoving && G.player && G.player.group === g) U.arranque = 1;
    U.wasAir = air; U.wasMoving = moving;
    U.land = Math.max(0, (U.land || 0) - dt * 3.5); U.arranque = Math.max(0, (U.arranque || 0) - dt * 3);
    // Inclinación al girar
    const yaw = g.rotation.y; let dy = yaw - (U.pyaw != null ? U.pyaw : yaw); U.pyaw = yaw;
    while (dy > Math.PI) dy -= 2 * Math.PI; while (dy < -Math.PI) dy += 2 * Math.PI;
    U.lean = lerp(U.lean || 0, moving && dt > 0 ? clamp(-dy / dt * 0.05, -0.22, 0.22) : 0, k);
    if (!U.ms) U.ms = m.scale.clone();
    const L = U.land, sq = Math.sin(L * Math.PI) * L;
    m.scale.set(U.ms.x * (1 + sq * 0.1), U.ms.y * (1 - sq * 0.16), U.ms.z * (1 + sq * 0.1));
    let pose;
    if (air) {
      const sube = clamp(vy / 8, -1, 1), ag = Math.sin(U.it * 16) * 0.35 * Math.max(0, -sube);
      m.position.y = 0; m.rotation.x = lerp(m.rotation.x, sube > 0 ? -0.12 : 0.08, k); m.rotation.z = lerp(m.rotation.z, 0, k);
      pose = sube > 0
        ? { armA: 2.5, armB: 2.1, armAz: 0.3, armBz: -0.3, armA2: 0.35, armB2: 0.5, legA: 0.95, legA2: -1.35, legB: -0.25, legB2: -0.35, head: -0.15 }
        : { armA: 0.35 + ag, armB: 0.35 - ag, armAz: 1.35 + ag, armBz: -1.35 + ag, armA2: 0.4, armB2: 0.4, legA: 0.35 + ag * 0.6, legA2: -0.6, legB: -0.2 - ag * 0.6, legB2: -0.5, head: 0.12 };
    } else if (U.mv > 0.05) {
      const b = U.mv, ar = U.arranque;
      m.position.y = Math.abs(s) * 0.05 * b - sq * 0.08;
      m.rotation.x = lerp(m.rotation.x, 0.09 * b + ar * 0.12, k); m.rotation.z = lerp(m.rotation.z, U.lean, k);
      pose = {
        legA: s * b - L * 0.4, legB: -s * b - L * 0.4, legA2: -Math.max(0, -s) * 1.2 * b - L * 0.8, legB2: -Math.max(0, s) * 1.2 * b - L * 0.8,
        armA: -s * 0.85 * b + L * 0.4, armB: s * 0.85 * b + L * 0.4, armAz: 0.03, armBz: -0.03,
        armA2: 0.25 + Math.max(0, -s) * 0.55, armB2: 0.25 + Math.max(0, s) * 0.55,
        head: Math.sin(U.wt * 2) * 0.05 - 0.04, heady: -U.lean * 0.8
      };
    } else {
      // Quieta: respira, mira alrededor, y cada tanto saluda o se estira
      const t = U.it, ciclo = t % 11, resp = Math.sin(t * 2.2);
      m.position.y = resp * 0.012 - sq * 0.08; m.rotation.x = lerp(m.rotation.x, 0, k); m.rotation.z = lerp(m.rotation.z, Math.sin(t * 0.7) * 0.025, k);
      const mira = Math.sin(t * 0.45) * 0.45 * clamp(Math.sin(t * 0.21) * 2, 0, 1);
      pose = { armAz: 0.02 + resp * 0.025, armBz: -0.02 - resp * 0.025, armA2: 0.12, armB2: 0.12, legA2: -L * 0.9, legB2: -L * 0.9, legA: L * 0.45, legB: L * 0.45, armA: L * 0.5, armB: L * 0.5, heady: mira, head: resp * 0.02 };
      if (ciclo > 6.5 && ciclo < 8.3) {                 // saludito
        const w = Math.sin((ciclo - 6.5) / 1.8 * Math.PI);
        pose.armB = 2.7 * w; pose.armBz = -0.45 * w + Math.sin(t * 13) * 0.28 * w; pose.armB2 = 0.35 * w; pose.heady = 0.15 * w;
      } else if (ciclo > 9.2 && ciclo < 10.8) {         // estirarse
        const w = Math.sin((ciclo - 9.2) / 1.6 * Math.PI);
        pose.armA = pose.armB = 2.85 * w; pose.armAz = 0.28 * w; pose.armBz = -0.28 * w; pose.head = 0.22 * w; m.position.y += w * 0.04;
      }
    }
    // Agachada armando un muñeco de nieve: rodillas dobladas y manos que palmean la nieve
    if (U.agacha > 0) {
      U.agacha = Math.max(0, U.agacha - dt); const w = Math.min(1, U.agacha * 3, (2.4 - U.agacha) * 4), pal = Math.sin(U.it * 9) * 0.35;
      m.position.y -= 0.42 * w; m.rotation.x = lerp(m.rotation.x, 0.35 * w, k);
      Object.assign(pose, { legA: 1.3 * w, legB: 1.3 * w, legA2: -2.2 * w, legB2: -2.2 * w, armA: (1.1 + pal) * w, armB: (1.1 - pal) * w, armAz: -0.1, armBz: 0.1, armA2: 0.5 * w, armB2: 0.5 * w, head: 0.35 * w });
    }
    // Lanzar una bola de nieve: sube el brazo atrás y lo baja con fuerza
    if (U.tiro > 0) {
      U.tiro = Math.max(0, U.tiro - dt * 3.2); const a = 1 - U.tiro, base = pose.armB || 0;
      pose.armB = a < 0.3 ? lerp(base, 3.1, a / 0.3) : a < 0.55 ? lerp(3.1, 0.4, (a - 0.3) / 0.25) : lerp(0.4, base, (a - 0.55) / 0.45);
      pose.armBz = -0.12; pose.armB2 = a < 0.3 ? 1.2 : 0.2; pose.heady = (pose.heady || 0) - 0.15;
      m.rotation.x = lerp(m.rotation.x, a < 0.3 ? -0.08 : a < 0.6 ? 0.22 : 0.05, k * 1.5);
    }
    if (U.encima) U.encima(pose, m, dt);                 // p. ej. lo que lleva en las manos (js/casa-acciones.js)
    posar(U, m, pose, air ? (U.py != null && vy > 0 ? 'sube' : 'baja') : moving ? 'anda' : 'quieta', dt);
    return;
  }
  if (air) { P.armL.rotation.x = P.armR.rotation.x = -2.7; P.legL.rotation.x = 0.45; P.legR.rotation.x = -0.35; }
  else { P.armL.rotation.x = s; P.armR.rotation.x = -s; P.legL.rotation.x = -s; P.legR.rotation.x = s; }
}

/* Modelos hechos con Sculta (recetas en _sculta/*.sculta, archivos en assets/modelos/).
   Se precargan al abrir el juego. Si un archivo todavía no llega o falla, se usa la versión de bolitas.
   Nombres de las piezas: cab_* = cabeza (voltea), ojo_i + brillo_i = cada ojito (parpadea),
   cola* = colita (se menea desde su base); todo lo demás es el cuerpo. */
const Modelos = {
  ARCHIVOS: { gato: '../assets/modelos/mascotas/mochi.glb', perro: '../assets/modelos/mascotas/nube.glb', zorro: '../assets/modelos/mascotas/canela.glb',
    enano: '../assets/modelos/enano.glb', peluche: '../assets/modelos/peluche.glb' },
  listos: {},
  precargar() {
    if (!THREE.GLTFLoader) return;
    Object.keys(this.ARCHIVOS).forEach(k => new THREE.GLTFLoader().load(this.ARCHIVOS[k], gl => { this.listos[k] = this.piezas(gl.scene); },
      undefined, e => console.warn('No cargó el modelo de ' + k, e)));
  },
  // Cada pieza queda con su geometría centrada y su color en sRGB (el .glb los guarda lineales)
  piezas(esc) {
    esc.updateMatrixWorld(true); const out = [];
    esc.traverse(m => {
      if (!m.isMesh) return;
      const n = m.name || (m.parent && m.parent.name) || '', geo = m.geometry.clone().applyMatrix4(m.matrixWorld);
      geo.computeBoundingBox(); const bb = geo.boundingBox;
      out.push({ n, geo, bb, col: m.material.color.clone().convertLinearToSRGB().getHex(), luz: /^(ojo|brillo)_/.test(n) });
    });
    return out;
  },
  // Arma el animalito dentro de b con sus articulaciones (las mismas que usa el Santuario).
  // tinte(nombre) puede devolver otro color para esa pieza, o null para no ponerla.
  armarMascota(b, P, tinte) {
    const cab = new THREE.Group(); cab.position.set(0, 0.85, 0.38); b.add(cab);
    const colaP = P.find(p => p.n === 'cola'), cola = new THREE.Group(); b.add(cola);
    if (colaP) cola.position.set((colaP.bb.min.x + colaP.bb.max.x) / 2, colaP.bb.min.y, colaP.bb.max.z);   // base de la colita
    const ojos = [0, 1].map(i => {
      const o = new THREE.Group(), iris = P.find(p => p.n === 'ojo_' + i);
      if (iris) o.position.copy(iris.bb.getCenter(new V3())).sub(cab.position);
      cab.add(o); return o;
    });
    P.forEach(p => {
      const t = tinte ? tinte(p.n) : undefined; if (t === null) return;
      const col = t === undefined ? p.col : t, m = new THREE.Mesh(p.geo, p.luz ? glow(col) : mat(col)), i = +(p.n.match(/_(\d)$/) || [0, 0])[1];
      const padre = /^(ojo|brillo)_/.test(p.n) ? ojos[i] : /^cab_/.test(p.n) ? cab : /^cola/.test(p.n) ? cola : b;
      // La geometría está en coordenadas del cuerpo: se resta dónde queda el padre
      const w = padre === b ? new V3() : padre.position.clone(); if (padre.parent === cab) w.add(cab.position);
      m.position.set(-w.x, -w.y, -w.z); padre.add(m);
    });
    b.userData.art = { cab, cola, ojos, cola0: cola.rotation.clone() };
  }
};

// Mascotas. festive = versión evolucionada de Año Nuevo.
function makePet(type, festive) {
  const g = new THREE.Group(), b = new THREE.Group(); g.add(b);
  const M = Modelos.listos[type];
  const eye = (x, y, z) => { put(new THREE.Mesh(new THREE.SphereGeometry(0.065, 8, 6), glow(0x1a1a1a)), x, y, z, b); put(new THREE.Mesh(new THREE.SphereGeometry(0.022, 6, 4), glow(0xffffff)), x + 0.02, y + 0.03, z + 0.05, b); };
  const legs = (c) => [[-0.2, 0.3], [0.2, 0.3], [-0.2, -0.3], [0.2, -0.3]].forEach(([x, z]) => put(sph(0.13, c), x, 0.12, z, b));
  let headY = 0.85, headZ = 0.42;
  if (M) Modelos.armarMascota(b, M);
  else if (type === 'gato') {
    const c = 0xffc9de, c2 = 0xff8fbf;
    const body = put(sph(0.42, c), 0, 0.48, 0, b); body.scale.set(1, 0.9, 1.25);
    put(sph(0.36, c), 0, headY, headZ, b);
    [-0.2, 0.2].forEach(x => { const e = put(cone(0.13, 0.28, c, 4), x, 1.2, headZ, b); e.rotation.y = Math.PI / 4; put(cone(0.07, 0.16, c2, 4), x, 1.17, headZ + 0.05, b); });
    const tail = put(box(0.1, 0.62, 0.1, c2), 0, 0.85, -0.55, b); tail.rotation.x = -0.5;
    eye(-0.14, 0.9, 0.73); eye(0.14, 0.9, 0.73);
    put(sph(0.045, 0xff6f9f), 0, 0.82, 0.78, b);
    [-0.24, 0.24].forEach(x => put(sph(0.06, 0xff9fc2), x, 0.78, 0.68, b));
    legs(c);
  } else if (type === 'perro') {
    const c = 0xffffff, c2 = 0xa8d8ff;
    put(sph(0.44, c), 0, 0.5, 0, b);
    [[0.3, 0.6, 0.1], [-0.3, 0.6, 0.1], [0.25, 0.55, -0.3], [-0.25, 0.55, -0.3], [0, 0.78, -0.1]].forEach(p => put(sph(0.27, c), p[0], p[1], p[2], b));
    put(sph(0.36, c), 0, headY + 0.05, headZ, b); put(sph(0.2, c), 0, 1.22, headZ - 0.05, b);
    [-0.36, 0.36].forEach(x => { const e = put(sph(0.17, c2), x, 0.84, headZ, b); e.scale.set(0.6, 1.4, 0.7); });
    put(sph(0.2, c), 0, 0.72, -0.5, b);
    eye(-0.14, 0.95, 0.74); eye(0.14, 0.95, 0.74);
    put(sph(0.16, c), 0, 0.82, 0.7, b); put(sph(0.06, 0x222222), 0, 0.87, 0.84, b);
    put(box(0.08, 0.02, 0.12, 0xff7f9f), 0, 0.74, 0.82, b);
    legs(c2);
  } else {
    const c = 0xff8a3d, w = 0xffffff, dk = 0x4a2a1a;
    const body = put(sph(0.4, c), 0, 0.48, 0, b); body.scale.set(1, 0.9, 1.25);
    put(sph(0.2, w), 0, 0.42, 0.34, b);
    put(sph(0.35, c), 0, headY, headZ, b);
    const sn = put(cone(0.16, 0.34, w, 10), 0, 0.8, 0.78, b); sn.rotation.x = Math.PI / 2;
    put(sph(0.05, 0x222222), 0, 0.8, 0.96, b);
    [-0.22, 0.22].forEach(x => { put(cone(0.15, 0.4, c, 4), x, 1.26, headZ - 0.03, b).rotation.y = Math.PI / 4; put(cone(0.07, 0.16, dk, 4), x, 1.4, headZ - 0.03, b).rotation.y = Math.PI / 4; });
    const tail = put(sph(0.26, c), 0, 0.62, -0.68, b); tail.scale.set(0.8, 0.8, 1.6);
    put(sph(0.17, w), 0, 0.7, -1.02, b);
    eye(-0.14, 0.92, 0.7); eye(0.14, 0.92, 0.7);
    legs(dk);
  }
  if (festive) {
    // Evolución de Año Nuevo: más grande, gorro de fiesta, bufanda dorada, alitas y estrella
    if (M && type === 'perro') headY += 0.15;   // el gorrito va encima del copete de nube
    put(cone(0.2, 0.5, 0xffd54a, 12), 0, headY + 0.58, headZ - 0.02, b);
    put(sph(0.08, 0xff4fa3), 0, headY + 0.86, headZ - 0.02, b);
    [0.12, 0.3].forEach((h, i) => { const r = new THREE.Mesh(new THREE.TorusGeometry(0.2 - h * 0.35, 0.03, 6, 14), glow(i ? 0x22e0ff : 0xff4fa3)); r.rotation.x = Math.PI / 2; put(r, 0, headY + 0.36 + h, headZ - 0.02, b); });
    const sc = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.08, 8, 16), mat(0xffc107)); sc.rotation.x = Math.PI / 2 - 0.5; put(sc, 0, 0.66, 0.26, b);
    put(box(0.12, 0.34, 0.06, 0xffc107), 0.16, 0.48, 0.5, b);
    [-1, 1].forEach(s => { const wg = put(sph(0.24, 0xfff6c9, { emissive: 0x665500 }), s * 0.42, 0.82, -0.08, b); wg.scale.set(0.25, 1, 0.8); wg.rotation.z = -s * 0.7; });
    g.scale.setScalar(1.35);
  }
  put(new THREE.Mesh(new THREE.SphereGeometry(1.0, 8, 6), new THREE.MeshBasicMaterial({ visible: false })), 0, 0.7, 0.1, g); // zona táctil generosa
  g.userData = { type, body: b };
  return g;
}
function makeFollower(type, festive, x, y, z) {
  const grp = makePet(type, festive); grp.position.set(x, y, z); G.scene.add(grp);
  return { grp, pos: new V3(x, y, z), hop: 0, k: 4, sparkT: 0, festive };
}
function updateFollower(f, dt) {
  const p = G.player; if (!p) return;
  const tx = p.pos.x - Math.sin(p.yaw) * 1.5 + Math.cos(p.yaw) * 0.9, tz = p.pos.z - Math.cos(p.yaw) * 1.5 - Math.sin(p.yaw) * 0.9;
  let dx = tx - f.pos.x, dz = tz - f.pos.z; const d = Math.hypot(dx, dz);
  if (d > 40) { f.pos.set(tx, p.pos.y, tz); dx = dz = 0; }
  const k = Math.min(1, dt * f.k); f.pos.x += dx * k; f.pos.z += dz * k;
  f.pos.y = lerp(f.pos.y, p.pos.y, Math.min(1, dt * 6));
  const mv = d > 0.4; f.hop = mv ? f.hop + dt * 10 : 0;
  f.grp.position.set(f.pos.x, f.pos.y + (mv ? Math.abs(Math.sin(f.hop)) * 0.45 : 0.04 + Math.sin(G.time * 3) * 0.04), f.pos.z);
  if (mv) f.grp.rotation.y = Math.atan2(dx, dz);
  if (f.festive) { f.sparkT -= dt; if (f.sparkT <= 0) { f.sparkT = 0.5; G.puff('✨', f.grp.position.clone().add(new V3(0, 1, 0)), 1, 0.5); } }
}

/* --------------------------------------------------------------- MOTOR */
const G = {
  renderer: null, scene: null, camera: null, clock: null, time: 0,
  modes: {}, mode: null, modeName: '',
  colliders: [], movers: [], interactables: [], particles: [], fireworks: [],
  player: null, shadow: null, near: null, busy: false,
  // yaw/pitch = hacia dónde se mira; py/pp = giro que falta por aplicar (suavizado); vy/vp = inercia al soltar
  cam: { yaw: 0, pitch: 0.38, dist: 9, ty: 1.5, minPitch: -1.3, override: null, zoom: 1, zs: 1, py: 0, pp: 0, vy: 0, vp: 0, fp: false, f: null, suelo: 0 },
  texCache: {}, sparkMats: {}, sparkGeo: null,

  init() {
    // Si el teléfono no deja abrir los gráficos 3D, se prueba con menos calidad y, si tampoco, se explica (el progreso no se toca)
    const cv = $('#game'); try { this.renderer = new THREE.WebGLRenderer({ canvas: cv, antialias: true, powerPreference: 'high-performance' }); }
    catch (e) { try { this.renderer = new THREE.WebGLRenderer({ canvas: cv }); } catch (e2) { this.sinGraficos(); throw e2; } }
    // Android a veces le quita los gráficos a la página al cambiar de app: se guarda todo y se ofrece volver
    cv.addEventListener('webglcontextlost', e => { e.preventDefault(); this.perdido = true; if (typeof Casa !== 'undefined' && Casa.est) Casa.guardar(); Save.commit(); this._tp = setTimeout(() => this.sinGraficos(), 1500); });
    cv.addEventListener('webglcontextrestored', () => { this.perdido = false; clearTimeout(this._tp); $('#gl-err').classList.remove('on'); });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.camera = new THREE.PerspectiveCamera(62, 1, 0.1, 500);
    this.clock = new THREE.Clock();
    this.scene = new THREE.Scene();
    this.resize();
    addEventListener('resize', () => this.resize());
    addEventListener('orientationchange', () => setTimeout(() => this.resize(), 250));
    if (window.visualViewport) visualViewport.addEventListener('resize', () => this.resize());
  },
  sinGraficos() { $('#gl-err').classList.add('on'); },
  resize() {
    const w = innerWidth, h = innerHeight;
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h; this.camera.fov = w < h ? 72 : 60; this.camera.updateProjectionMatrix();
  },
  setMode(name, opts) {
    if (this.mode && this.mode.exit) this.mode.exit();
    UI.hideAll(); UI.top(''); UI.hint(''); UI.sig = null; UI.setActions([]);
    Input.onTap = null; Input.onDrag = null; Input.dragId = null; Input.reset();
    this.cam.detalle=null;
    this.modeName = name; this.mode = this.modes[name];
    this.mode.enter(opts || {});
    if (this.alEntrar) { const f = this.alEntrar; this.alEntrar = null; f(name); }   // p. ej. la intro de despertar
    if (typeof Apolo !== 'undefined') Apolo.montar(name);        // Apolo la acompaña si ya lo adoptó
  },
  go(name, opts) { UI.fade(() => this.setMode(name, opts)); },

  newScene(bg) {
    this.scene.traverse(o => {
      if (o.geometry) o.geometry.dispose();
      const m = o.material;
      if (m) (Array.isArray(m) ? m : [m]).forEach(x => { if (x.map && !x.map._keep) x.map.dispose(); x.dispose(); });
    });
    this.scene = new THREE.Scene(); this.scene.background = new THREE.Color(bg);
    this.colliders = []; this.movers = []; this.interactables = []; this.particles = []; this.fireworks = []; this.ramps = [];
    this.player = null; this.near = null; this.busy = false; this.time = 0; this.cam.override = null; this.cam.minPitch = -1.3;
    Object.assign(this.cam, { py: 0, pp: 0, vy: 0, vp: 0, fp: false, f: null, libre: null });
    if (this._velados) this._velados.clear(); this._tapaS = null;
    this.sparkMats = {}; this.sparkGeo = new THREE.BoxGeometry(0.14, 0.14, 0.14);
    this.shadow = new THREE.Mesh(new THREE.CircleGeometry(0.5, 16), new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.3, depthWrite: false }));
    this.shadow.rotation.x = -Math.PI / 2; this.shadow.visible = false; this.scene.add(this.shadow);
  },
  // Caja con colisión. (x,y,z) = centro.
  addBox(x, y, z, w, h, d, color, o) {
    o = o || {};
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), o.material || mat(color, o.matOpts));
    m.position.set(x, y, z); this.scene.add(m);
    const c = { mesh: m, hx: w / 2, hy: h / 2, hz: d / 2, vel: new V3(), bounce: o.bounce || 0, tag: o.tag || '', checkpoint: o.checkpoint || null };
    if (!o.noCollide) this.colliders.push(c);
    return c;
  },
  addMover(c, a, b, period, phase) {
    this.movers.push({ c, a: new V3(a.x, a.y, a.z), b: new V3(b.x, b.y, b.z), period, phase: phase || 0, prev: new V3() });
  },
  // Rampa lisa que sube a lo largo de Z: de (z0,y0) a (z1,y1), entre x0 y x1. Se camina sin escalones.
  addRamp(r) { r.vel = new V3(); this.ramps.push(r); return r; },
  addInteract(it) { it.id = this.interactables.length; this.interactables.push(it); return it; },
  spawnPlayer(style, x, y, z) {
    const g = makeAvatar(style); this.scene.add(g);
    this.player = {
      group: g, style, pos: new V3(x, y, z), vel: new V3(), yaw: Math.PI, onGround: false, ground: null, moving: false,
      speed: 7, jumpV: 11.5, r: 0.42, h: 1.9, checkpoint: new V3(x, y, z), canJump: true, jumpQ: 0, coyote: 0, slowT: 0, slowK: 1
    };
    this.cam.ty = y + 1.5;
    return this.player;
  },
  // Reconstruye el avatar cuando llegan datos nuevos de Roblox
  refreshAvatar() {
    const p = this.player; if (!p || p.style === 'bot') return;
    const old = p.group, g = makeAvatar(p.style);
    g.position.copy(old.position); g.rotation.copy(old.rotation); g.visible = old.visible;
    old.children.filter(c => c.isLight).forEach(c => g.add(c));     // conserva la luz de la cazadora
    this.scene.remove(old);
    old.traverse(o => {
      if (o.geometry) o.geometry.dispose();
      const m = o.material; if (m) (Array.isArray(m) ? m : [m]).forEach(x => { if (x.map) x.map.dispose(); x.dispose(); });
    });
    this.scene.add(g); p.group = g;
  },
  teleport(x, y, z) { const p = this.player; p.pos.set(x, y, z); p.vel.set(0, 0, 0); this.cam.ty = y + 1.5; },

  hitH(p) {
    for (const c of this.colliders) {
      const m = c.mesh.position;
      if (m.y + c.hy <= p.pos.y + 0.4 || m.y - c.hy >= p.pos.y + p.h) continue;
      if (Math.abs(p.pos.x - m.x) < c.hx + p.r && Math.abs(p.pos.z - m.z) < c.hz + p.r) return true;
    }
    return false;
  },
  updatePlayer(dt) {
    const p = this.player; if (!p) return;
    if (p.guion) { p.guion(dt); return; }          // una cinemática la mueve (p. ej. La caída)
    const mv = this.busy ? { x: 0, y: 0 } : Input.getMove();
    const yaw = this.cam.yaw, fx = -Math.sin(yaw), fz = -Math.cos(yaw), rx = Math.cos(yaw), rz = -Math.sin(yaw);
    const wx = rx * mv.x + fx * mv.y, wz = rz * mv.x + fz * mv.y;
    let sp = p.speed; if (p.slowT > 0) { p.slowT -= dt; sp *= p.slowK; }
    p.vel.x = wx * sp; p.vel.z = wz * sp;
    p.moving = Math.hypot(wx, wz) > 0.08; p.rapido = Math.hypot(wx, wz) > 0.92;
    if (p.moving) {
      let d = Math.atan2(wx, wz) - p.yaw;
      while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI;
      p.yaw += d * (1-Math.exp(-dt*21));
    }
    p.vel.y = Math.max(-40, p.vel.y - 30 * dt);
    p.coyote = p.onGround ? 0.12 : p.coyote - dt;
    if (p.jumpQ > 0) p.jumpQ -= dt;
    if (p.jumpQ > 0 && p.coyote > 0 && p.canJump && !this.busy) { p.vel.y = p.jumpV; p.onGround = false; p.coyote = 0; p.jumpQ = 0; Sfx.jump(); }
    if (p.onGround && p.ground) p.pos.addScaledVector(p.ground.vel, dt);
    p.pos.x += p.vel.x * dt; if (this.hitH(p)) p.pos.x -= p.vel.x * dt;
    p.pos.z += p.vel.z * dt; if (this.hitH(p)) p.pos.z -= p.vel.z * dt;
    const prevY = p.pos.y; p.pos.y += p.vel.y * dt; p.onGround = false;
    const rr = p.r * 0.7;
    for (const c of this.colliders) {
      const m = c.mesh.position;
      if (Math.abs(p.pos.x - m.x) >= c.hx + rr || Math.abs(p.pos.z - m.z) >= c.hz + rr) continue;
      const top = m.y + c.hy, bot = m.y - c.hy;
      if (p.vel.y <= 0 && prevY >= top - 0.45 && p.pos.y <= top) {
        p.pos.y = top;
        if (c.bounce) { p.vel.y = c.bounce; c.squish = 1; Sfx.boing(); }
        else { p.vel.y = 0; p.onGround = true; p.ground = c; if (c.checkpoint) p.checkpoint.copy(c.checkpoint); }
      } else if (p.vel.y > 0 && prevY + p.h <= bot + 0.25 && p.pos.y + p.h > bot) { p.pos.y = bot - p.h; p.vel.y = 0; }
    }
    let onRamp = false;
    for (const r of this.ramps) {
      if (p.pos.x < r.x0 || p.pos.x > r.x1 || p.pos.z < r.z0 || p.pos.z > r.z1) continue;
      const top = r.y0 + (p.pos.z - r.z0) / (r.z1 - r.z0) * (r.y1 - r.y0);
      // Se pega a la rampa tanto al subir como al bajar (sin rebotes ni caídas a saltitos)
      if (p.vel.y <= 0 && prevY >= top - 0.8 && p.pos.y <= top + (p.onRamp ? 0.6 : 0)) { p.pos.y = top; p.vel.y = 0; p.onGround = true; p.ground = r; onRamp = true; }
    }
    p.onRamp = onRamp;
    if (p.pos.y < -30) { this.teleport(p.checkpoint.x, p.checkpoint.y + 0.5, p.checkpoint.z); Sfx.fall(); UI.toast('¡Ups! Otra vez 💪', 1200); }
    p.group.position.copy(p.pos); p.group.rotation.y = p.yaw;
    animAvatar(p.group, dt, p.moving, !p.onGround && Math.abs(p.vel.y) > 1.5);
    // Sombra bajo la jugadora (ayuda a calcular los saltos)
    let best = -1e9;
    for (const c of this.colliders) {
      const m = c.mesh.position, top = m.y + c.hy;
      if (top <= p.pos.y + 0.1 && top > best && Math.abs(p.pos.x - m.x) < c.hx && Math.abs(p.pos.z - m.z) < c.hz) best = top;
    }
    for (const r of this.ramps) {
      if (p.pos.x < r.x0 || p.pos.x > r.x1 || p.pos.z < r.z0 || p.pos.z > r.z1) continue;
      const top = r.y0 + (p.pos.z - r.z0) / (r.z1 - r.z0) * (r.y1 - r.y0);
      if (top <= p.pos.y + 0.1 && top > best) best = top;
    }
    if (best > -1e8) {
      const s = clamp(1 - (p.pos.y - best) / 14, 0.35, 1);
      this.shadow.visible = p.group.visible; this.shadow.position.set(p.pos.x, best + 0.04, p.pos.z); this.shadow.scale.setScalar(s);
    } else this.shadow.visible = false;
  },
  updateCamera(dt) {
    const c = this.cam, lk = c.lk = Input.takeLook();
    const p = this.player;
    if (c.override) {
      if (c.fp && p) { c.fp = false; p.group.visible = true; }
      if (this._velados && this._velados.size) { this._velados.forEach((v, o) => { o.material = v.orig; }); this._velados.clear(); }
      c.py = c.pp = c.vy = c.vp = 0; c.f = null; c.override(this.camera, dt); return;
    }
    if (!p) return;
    const ex = r => 1 - Math.exp(-dt * r);
    if (!this.busy) {
      // El desplazamiento decide el giro total, independientemente de los FPS.
      // Al levantar el dedo solo se aplica la pequeña fracción aún pendiente.
      const sx = Input.dedo ? clamp(10/innerWidth,.011,.015) : .007;
      const sy = Input.dedo ? clamp(2.35/innerHeight,.0048,.0072) : .0048;
      c.py -= lk.x*sx; c.pp += lk.y*sy;
      const k = ex(Input.lookId != null ? 54 : 72);
      c.yaw += c.py*k;
      c.pitch = clamp(c.pitch+c.pp*k, c.minPitch, 1.34);
      c.py *= 1-k; c.pp *= 1-k;
      if (c.pitch===c.minPitch || c.pitch===1.34) c.pp=0;
    } else c.py = c.pp = c.vy = c.vp = 0;
    const foco = c.detalle;
    if (foco) {
      if (lk.x || lk.y || this.busy || Math.hypot(p.pos.x-foco.x,p.pos.y-foco.y,p.pos.z-foco.z)>.34) c.detalle=null;
      else {
        const d=foco.yaw-c.yaw;
        c.yaw+=Math.atan2(Math.sin(d),Math.cos(d))*ex(7);
        c.pitch=lerp(c.pitch,foco.pitch,ex(7));
      }
    }
    // Zoom como en Roblox (rueda, pellizco o ➕ ➖): de sus propios ojos a un poco más lejos de lo normal
    const z = c.detalle && !c.fp ? clamp((c.zoom || 1)*c.dist,2.45,3.25)/c.dist : c.zoom || 1;
    c.zs = lerp(c.zs || 1, z, ex(11));
    const fp = (c.zoom || 1) <= 0.1 && c.zs < 0.2;
    if (fp !== c.fp) { c.fp = fp; p.group.visible = !fp; }
    if (fp) { p.group.visible = false; this.shadow.visible = false; }
    // La cámara la sigue con un poquito de suavidad (si la teletransportan, salta con ella)
    if (!c.f || Math.hypot(c.f.x - p.pos.x, c.f.z - p.pos.z) > 5) c.f = { x: p.pos.x, z: p.pos.z };
    const kf = fp ? 1 : ex(24); c.f.x = lerp(c.f.x, p.pos.x, kf); c.f.z = lerp(c.f.z, p.pos.z, kf);
    const altura = fp ? (c.head || 1.5)*1.07 : c.detalle?.altura ?? (c.head || 1.5)*.84;
    c.ty = lerp(c.ty,p.pos.y+altura,ex(fp?22:12));
    const P = this._cp || (this._cp = new V3()), M = this._cm || (this._cm = new V3());
    this.tercera(P, M, c.f.x, c.f.z, dt);
    this.camera.position.copy(P); this.camera.lookAt(M);
    if (c.sacude > 0.002) { const k = c.sacude; this.camera.position.x += rand(-k, k); this.camera.position.y += rand(-k, k); c.sacude *= Math.exp(-dt * 6); }
  },
  // Posición y mirada de la cámara de siempre (también la usan las cinemáticas para terminar justo ahí)
  tercera(pos, mira, x, z, dt) {
    const c = this.cam, p = this.player, cp = Math.cos(c.pitch), sp = Math.sin(c.pitch), dx = Math.sin(c.yaw) * cp, dz = Math.cos(c.yaw) * cp;
    const D = c.fp ? 0 : Math.max(Input.distanciaMinima(), c.dist * (dt ? c.zs : c.zoom || 1));
    if (x == null) { x = p.pos.x; z = p.pos.z; }
    pos.set(x + dx * D, c.ty + sp * D, z + dz * D);
    if (c.fp) { pos.x -= dx * 0.12; pos.z -= dz * 0.12; }
    else {
      // Al mirar hacia arriba la cámara se queda a ras del piso (no se mete abajo) y la vista sigue subiendo libre
      const s = this.sueloEn(pos.x, pos.z, p.pos.y) + 0.35 * (c.head || 1.5) / 1.5;
      c.suelo = dt ? lerp(c.suelo, s, 1 - Math.exp(-dt * 14)) : s;
      if (pos.y < Math.max(c.suelo, s - 0.2)) pos.y = Math.max(c.suelo, s - 0.2);
    }
    if (!c.fp && dt) this.choque(pos, D, dt);
    mira.set(pos.x - dx * 10, pos.y - sp * 10, pos.z - dz * 10);
  },
  // Si algo queda entre ella y la cámara: los adornos (árboles, postes, globos) se vuelven transparentes
  // y con lo grande (paredes, casas) la cámara se acerca, para no perderla nunca de vista
  choque(pos, D, dt) {
    const c = this.cam, p = this.player;
    if (!this._ray) { this._ray = new THREE.Raycaster(); this._tapa = []; this._tapaT = 0; }
    this._tapaT -= dt;
    if (this._tapaT <= 0 || this._tapaS !== this.scene) {
      this._tapaT = 1.2; this._tapaS = this.scene; const L = this._tapa = [];
      const ok = o => { while (o) { if (!o.visible) return false; o = o.parent; } return true; };
      this.scene.traverse(o => {
        if (!o.isMesh || o === this.shadow) return;
        const m = Array.isArray(o.material) ? o.material[0] : o.material;
        if (!m || m.visible === false || (m.transparent && m.opacity < 0.7) || m.blending === THREE.AdditiveBlending || o.userData.suelo) return;
        if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere();
        const r = o.geometry.boundingSphere.radius * Math.max(o.scale.x, o.scale.y, o.scale.z);
        if (r < 0.45 || r > 60) return;
        let q = o; while (q) { if (q === p.group) return; q = q.parent; }
        o.userData.radio = r;
        if (ok(o)) L.push(o);
      });
    }
    const now = this.time;
    const de = this._de || (this._de = new V3()), dir = this._dd || (this._dd = new V3());
    de.set(p.pos.x, c.ty, p.pos.z); dir.subVectors(pos, de); const L = dir.length(); if (L < 0.5) return;
    dir.divideScalar(L); this._ray.set(de, dir); this._ray.far = L; this._ray.near = 0.35;
    this._ray.far = L + 0.6;
    const hs = this._ray.intersectObjects(this._tapa, false);
    let meta = L;
    for (const h of hs) {
      // Al atravesar el arco de un columpio, atenuar solo el soporte que tapa la vista.
      if (h.object.parent?.userData.t==='columpio' || h.object.parent?.parent?.userData.t==='columpio') {
        if (h.object.userData.parte==='madera') this.velar(h.object,now);
        continue;
      }
      if (h.object.userData.radio < 7) {
        // Todo el adorno (por ejemplo, las capas de un arbolito) se vuelve transparente, no solo el pedazo que tapa
        const pa = h.object.parent;
        if (pa && pa !== this.scene && pa.children.length < 90) pa.traverse(o => { if (o.isMesh && !(o.material.blending === THREE.AdditiveBlending)) this.velar(o, now); });
        this.velar(h.object, now); continue;
      }
      if (h.distance < L) { meta = Math.max(1.2, h.distance - 0.35); break; }
    }
    c.libre = c.libre == null ? meta : meta < c.libre ? lerp(c.libre, meta, 1 - Math.exp(-dt * 25)) : lerp(c.libre, meta, 1 - Math.exp(-dt * 4));
    if (c.libre < L - 0.01) pos.copy(de).addScaledVector(dir, c.libre);
    // Lo que ya no estorba vuelve a ser sólido poco a poco
    const V = this._velados || (this._velados = new Map());
    V.forEach((v, o) => {
      const tapa = now - v.t < 0.25; v.k = lerp(v.k, tapa ? 1 : 0, 1 - Math.exp(-dt * (tapa ? 14 : 5)));
      v.mats.forEach((m, i) => { m.opacity = lerp(v.op[i], 0.22, v.k); });
      if (!tapa && v.k < 0.02) { o.material = v.orig; V.delete(o); }
    });
  },
  velar(o, now) {
    const V = this._velados || (this._velados = new Map());
    let v = V.get(o);
    if (!v) {
      const orig = o.material, arr = Array.isArray(orig) ? orig : [orig];
      const mats = arr.map(m => { const q = m.clone(); q.transparent = true; q.depthWrite = false; return q; });
      o.material = Array.isArray(orig) ? mats : mats[0];
      v = { orig, mats, op: arr.map(m => m.transparent ? m.opacity : 1), k: 0, t: now }; V.set(o, v);
    }
    v.t = now;
  },
  // Altura del piso (o rampa) en un punto, sin contar lo que quede por encima de ella
  sueloEn(x, z, y) {
    let best = y - 3;
    for (const c of this.colliders) {
      const m = c.mesh.position, top = m.y + c.hy;
      if (top > best && top <= y + 0.6 && c.hx > 1.4 && c.hz > 1.4 && Math.abs(x - m.x) < c.hx && Math.abs(z - m.z) < c.hz) best = top;
    }
    for (const r of this.ramps) {
      if (x < r.x0 || x > r.x1 || z < r.z0 || z > r.z1) continue;
      const top = r.y0 + (z - r.z0) / (r.z1 - r.z0) * (r.y1 - r.y0); if (top > best && top < y + 8) best = top;
    }
    return best;
  },

  // Texturas y sprites
  emojiTex(ch) {
    if (this.texCache[ch]) return this.texCache[ch];
    const c = document.createElement('canvas'); c.width = c.height = 128;
    const x = c.getContext('2d'); x.font = '96px serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(ch, 64, 72);
    const t = new THREE.CanvasTexture(c); t._keep = true; return this.texCache[ch] = t;
  },
  emojiSprite(ch, scale, o) {
    const s = new THREE.Sprite(new THREE.SpriteMaterial(Object.assign({ map: this.emojiTex(ch), transparent: true, depthWrite: false }, o || {})));
    s.scale.setScalar(scale || 1); return s;
  },
  textSprite(text, scale, color) {
    const c = document.createElement('canvas'), x = c.getContext('2d'), f = 'bold 64px system-ui,"Segoe UI Emoji",sans-serif';
    x.font = f; const w = Math.ceil(x.measureText(text).width) + 48; c.width = w; c.height = 100;
    x.font = f; x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineJoin = 'round';
    x.lineWidth = 12; x.strokeStyle = 'rgba(25,10,50,.9)'; x.strokeText(text, w / 2, 54);
    x.fillStyle = color || '#fff'; x.fillText(text, w / 2, 54);
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false }));
    scale = scale || 1; s.scale.set(w / 100 * scale, scale, 1); return s;
  },
  imageTex(url) {
    const t = new THREE.Texture(), im = new Image();
    im.onload = () => { t.image = im; t.needsUpdate = true; }; im.src = url; return t;
  },

  // Partículas
  puff(ch, pos, n, scale) {
    for (let i = 0; i < (n || 4); i++) {
      const s = this.emojiSprite(ch, scale || 0.6); s.position.copy(pos); s.position.x += rand(-0.4, 0.4); s.position.z += rand(-0.4, 0.4);
      this.scene.add(s);
      this.particles.push({ o: s, v: new V3(rand(-1, 1), rand(1.6, 3), rand(-1, 1)), g: 1.5, life: 1.1, max: 1.1, sprite: true });
    }
  },
  sparks(pos, color, n, speed) {
    const m = this.sparkMats[color] || (this.sparkMats[color] = new THREE.MeshBasicMaterial({ color }));
    for (let i = 0; i < n; i++) {
      const o = new THREE.Mesh(this.sparkGeo, m); o.position.copy(pos); this.scene.add(o);
      const s = speed || 5;
      this.particles.push({ o, v: new V3(rand(-s, s), rand(1, s * 1.3), rand(-s, s)), g: 14, life: rand(0.4, 0.8), max: 0.8 });
    }
  },
  firework(pos, color) {
    const n = 80, a = new Float32Array(n * 3), v = [];
    for (let i = 0; i < n; i++) {
      a[i * 3] = pos.x; a[i * 3 + 1] = pos.y; a[i * 3 + 2] = pos.z;
      const th = Math.random() * Math.PI * 2, ph = Math.acos(rand(-1, 1)), sp = rand(6, 11);
      v.push(Math.sin(ph) * Math.cos(th) * sp, Math.cos(ph) * sp, Math.sin(ph) * Math.sin(th) * sp);
    }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(a, 3));
    const pts = new THREE.Points(geo, new THREE.PointsMaterial({ color, size: 0.7, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
    pts.frustumCulled = false; this.scene.add(pts);
    this.fireworks.push({ pts, v, life: 1.7 });
  },
  updateFx(dt) {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i]; p.life -= dt;
      p.o.position.addScaledVector(p.v, dt); p.v.y -= p.g * dt;
      const k = clamp(p.life / p.max, 0, 1);
      if (p.sprite) p.o.material.opacity = k; else p.o.scale.setScalar(k + 0.1);
      if (p.life <= 0) { this.scene.remove(p.o); if (p.sprite) p.o.material.dispose(); this.particles.splice(i, 1); }
    }
    for (let i = this.fireworks.length - 1; i >= 0; i--) {
      const f = this.fireworks[i]; f.life -= dt;
      const a = f.pts.geometry.attributes.position.array, v = f.v, dr = Math.pow(0.25, dt);
      for (let j = 0; j < v.length; j += 3) {
        a[j] += v[j] * dt; a[j + 1] += v[j + 1] * dt; a[j + 2] += v[j + 2] * dt;
        v[j] *= dr; v[j + 1] = v[j + 1] * dr - 2.5 * dt; v[j + 2] *= dr;
      }
      f.pts.geometry.attributes.position.needsUpdate = true; f.pts.material.opacity = clamp(f.life / 1.2, 0, 1);
      if (f.life <= 0) { this.scene.remove(f.pts); f.pts.geometry.dispose(); f.pts.material.dispose(); this.fireworks.splice(i, 1); }
    }
  },

  frame() {
    requestAnimationFrame(() => this.frame());
    const transcurrido = this.clock.getDelta(), dt = Math.min(transcurrido, 0.05);
    this.dtAccion = Math.min(.32,transcurrido);
    if (this.perdido || this.mode?.externo) return;
    if (!this.mode) { this.renderer.render(this.scene, this.camera); return; }
    this.time += dt;
    for (const m of this.movers) {
      const k = 0.5 - 0.5 * Math.cos((this.time / m.period + m.phase) * Math.PI * 2), pos = m.c.mesh.position;
      m.prev.copy(pos); pos.lerpVectors(m.a, m.b, k); m.c.vel.copy(pos).sub(m.prev).divideScalar(dt || 0.016);
    }
    this.updatePlayer(dt);
    if (this.mode.update) this.mode.update(dt);
    if (typeof Apolo !== 'undefined') Apolo.update(dt);
    this.near = null;
    if (!this.busy && this.player) {
      const p = this.player.pos; let best = 1e9;
      for (const it of this.interactables) {
        if (it.cond && !it.cond()) continue;
        const d = Math.hypot(p.x - it.x, p.y - it.y, p.z - it.z);
        if (d < it.r && d < best) { best = d; this.near = it; }
      }
    }
    UI.setActions(this.busy || !this.mode.actions ? [] : this.mode.actions());
    this.updateFx(dt);
    this.updateCamera(dt);
    if (typeof Sonido !== 'undefined') Sonido.update(dt);
    this.renderer.render(this.scene, this.camera);
    if (typeof CalidadCasa === 'function') CalidadCasa(this.renderer);
    if (typeof MedidorCasa === 'function') MedidorCasa(this.renderer);
  }
};

/* -------------------------------------------------------------- CORREO */
// Envía un correo silencioso a través de Web3Forms. Devuelve true si se envió.
async function notificarPorCorreo(evento, datos) {
  const key = CONFIG.WEB3FORMS_ACCESS_KEY;
  if (!key || key.indexOf('PEGA_AQUI') === 0) { console.info('[correo] Sin access key configurada; no se envía.', evento, datos); return false; }
  try {
    const r = await fetch('https://api.web3forms.com/submit', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify(Object.assign({ access_key: key, subject: '🎮 ' + evento, from_name: 'Aventura de Diciembre' }, datos))
    });
    const j = await r.json().catch(() => ({}));
    return !!(r.ok && j.success !== false);
  } catch (e) { console.warn('[correo] Falló el envío', e); return false; }
}
// Miniatura JPEG en Base64 (el plan gratis de Web3Forms no admite adjuntos, así que viaja como texto)
function miniatura(dataUrl, size) {
  return new Promise(res => {
    if (!dataUrl) return res('');
    const im = new Image();
    im.onload = () => {
      const c = document.createElement('canvas'); c.width = c.height = size;
      const x = c.getContext('2d'); x.fillStyle = '#fffaf2'; x.fillRect(0, 0, size, size); x.drawImage(im, 0, 0, size, size);
      res(c.toDataURL('image/jpeg', 0.55));
    };
    im.onerror = () => res(''); im.src = dataUrl;
  });
}
// Reconstruye una imagen a partir de lo que se pegue: Base64 con saltos de línea de Gmail,
// con o sin prefijo data:, o incluso el enlace completo "#verdibujo=...". Devuelve '' si no hay nada útil.
function limpiarBase64(texto) {
  let v = String(texto || '').replace(/\s+/g, '');
  const k = v.indexOf('#verdibujo=');
  if (k >= 0) { v = v.slice(k + 11); try { v = decodeURIComponent(v); } catch (e) { } v = v.replace(/\s+/g, ''); }
  let mime = 'image/jpeg';
  const p = v.match(/^data:(image\/[a-z0-9.+-]+);base64,/i);
  if (p) { mime = p[1]; v = v.slice(p[0].length); }
  v = v.replace(/[^A-Za-z0-9+/=]/g, '');
  if (v.length < 16) return '';
  if (v.indexOf('iVBOR') === 0) mime = 'image/png';
  return 'data:' + mime + ';base64,' + v;
}

// Un correo por cada paso que ella da. No hay ningún bloqueo guardado: solo un freno en memoria
// para que un doble toque (o veinte abrazos seguidos a la Michi) no dispare veinte correos.
const Correo = {
  ultimo: {},
  respuestas() { return (Save.data.ep1.answers || []).map((a, i) => `${i + 1}. ${a.q}\n   → ${a.a}`).join('\n\n') || '(sin respuestas)'; },
  mascota() { const m = CONFIG.MASCOTAS[Save.data.ep1.pet]; return m ? `${m.emoji} ${m.nombre} (${m.desc})` : '(ninguna)'; },
  enlace(base64) { const limpio = String(base64).replace(/\s+/g, ''); return window.location.origin + window.location.pathname + '#verdibujo=' + encodeURIComponent(limpio); },
  enviar(clave, evento, datos, cadaMs) {
    const n = Date.now();
    if (this.ultimo[clave] && n - this.ultimo[clave] < (cadaMs || 6000)) return Promise.resolve(false);
    this.ultimo[clave] = n;
    return notificarPorCorreo(evento, Object.assign({ fecha: new Date().toLocaleString() }, datos));
  },
  async dibujos() {
    const S = Save.data.ep1, datos = { mensaje: '¡Terminó sus 3 dibujos en el Estudio de Pintura!' };
    for (let i = 0; i < 3; i++) {
      const mini = await miniatura((S.drawings || [])[i], 180), b64 = mini.split(',')[1] || '';
      datos[`dibujo_${i + 1}_tema`] = CONFIG.DIBUJOS[i] || '';
      datos[`dibujo_${i + 1}_enlace`] = b64 ? this.enlace(b64) : '(sin dibujo)';
      datos[`dibujo_${i + 1}_base64`] = b64 || '(sin dibujo)';
    }
    return this.enviar('dibujos', 'Completó los 3 dibujos 🎨', datos);
  },
  oraculo(predicciones) {
    return this.enviar('oraculo', 'Usó el escáner del Oráculo 🔮', {
      mensaje: 'Puso el dedo en el escáner y el Oráculo le leyó su futuro.',
      predicciones_que_vio: (predicciones || []).join('\n') || '(ninguna)'
    });
  },
  adopcion() { return this.enviar('mascota', 'Adoptó a su mascota 🐾', { mascota_elegida: this.mascota() }); },
  casa(clave, accion, cadaMs) { return this.enviar('casa_' + clave, 'Casa Cyberpunk: ' + accion, { mensaje: accion }, cadaMs); },
  cofre() {
    return this.enviar('cofre', 'Abrió el Cofre del 24 🎁', {
      mensaje: '¡Abrió los 3 candados y el Cofre del 24!', mascota_elegida: this.mascota(), respuestas: this.respuestas()
    });
  },
  ep2() {
    return this.enviar('ep2', 'Completó el Episodio 2 (31 de diciembre) 🎆', {
      mensaje: '¡Colgó a los 3 intrusos en el modo Distrito y abrió el regalo final del 31!',
      mascota: this.mascota(), respuestas_del_24: this.respuestas()
    });
  }
};
