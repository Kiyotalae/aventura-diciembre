'use strict';
/* =====================================================================
   🔊 SONIDO: sonidos reales (archivos .mp3 de assets/sonidos/, ver
   LICENCIAS.md) que trabajan JUNTO a Sfx, sin quitarlo.
   · Comparte el AudioContext de Sfx. Dos volúmenes que se recuerdan:
     música (las melodías de Sfx) y efectos (todo lo demás).
   · Se carga por grupos: lo básico al tocar "Jugar"; la cinemática, la
     cuadrilla y cada ambiente, hasta que se necesitan.
   · Si un archivo todavía no llega (o falla), suena el Sfx de siempre.
   · Sonido 3D: el volumen baja con la distancia y se oye del lado
     correcto (izquierda/derecha según la cámara).
   · Bucles (ambientes, motor, hélices) que entran y salen suave.
   · Cada paso, martillazo o maullido cambia un poquito de tono y volumen.
   ===================================================================== */
const Sonido = {
  RUTA: '../assets/sonidos/',
  // nombre → cuántas variantes hay (nombre-0, nombre-1…)
  VARIAS: { 'pasos-cesped': 5, 'pasos-piedra': 5, 'pasos-madera': 5, 'pasos-nieve': 5, 'pasos-nube': 5, 'pasos-cyber': 5,
    miau: 4, martillo: 3, tabla: 3, escombros: 3, llave: 2 },
  GRUPOS: {
    base: ['pasos-cesped', 'pasos-piedra', 'pasos-madera', 'pasos-nieve', 'pasos-nube', 'pasos-cyber', 'salto', 'aterriza-suave', 'aterriza-fuerte',
      'trampolin', 'ui-clic', 'ui-abre', 'ui-cierra', 'ui-error', 'cofre-abre', 'candado', 'recompensa', 'brillo-flecha', 'nom', 'papel',
      'miau', 'ronroneo', 'perro-gemido', 'perro-ladra', 'bola-lanza', 'bola-golpe', 'puerta-madera-abre', 'puerta-madera-cierra',
      'campanita-tienda', 'porton-jardin', 'puerta-cyber', 'puerta-cyber-cierra'],
    caida: ['heli-loop', 'pickup-motor-loop', 'pickup-freno', 'pickup-puerta', 'temblor-loop', 'grietas', 'piso-rompe', 'viento-caida-loop',
      'impacto-fuerte', 'escombros', 'respira', 'niebla-ambiente', 'whoosh-grande', 'cable-gancho', 'martillo', 'llave', 'letrero', 'miau'],
    cuadrilla: ['martillo', 'tabla', 'llave', 'miau', 'miau-dolor', 'letrero', 'crujido', 'heli-loop', 'pickup-motor-loop', 'pickup-claxon',
      'pickup-freno', 'impacto-fuerte', 'escombros', 'cable-gancho']
  },
  buf: {}, cargando: {}, bucles: {}, listo: false,

  /* -------------------------------------------------------- arranque */
  // Se llama al tocar "Jugar" (en el teléfono el audio solo puede arrancar después de un toque)
  iniciar() {
    Sfx.init(); const c = Sfx.ctx; if (!c) return;
    if (!this.listo) {
      this.listo = true; this.ctx = c;
      // Dos canales: música y efectos, cada uno con su volumen
      this.musica = c.createGain(); this.efectos = c.createGain();
      this.musica.connect(c.destination); this.efectos.connect(c.destination);
      try { Sfx.mus.disconnect(); } catch (e) { } Sfx.mus.connect(this.musica);
      try { Sfx.master.disconnect(); } catch (e) { } Sfx.master.connect(this.efectos);
      // El viejo "música apagada" pasa a ser la barra de música en cero
      if (Sfx.musOff()) { try { localStorage.setItem('aventura_vol_musica', '0'); localStorage.setItem('aventura_musica_off', '0'); } catch (e) { } }
      Sfx.mus.gain.value = 0.55;
      this.aplicarVolumen();
      this.envolverSfx();
    }
    this.cargar('base');
  },
  guardado(k, d) { try { const v = localStorage.getItem(k); return v == null ? d : v; } catch (e) { return d; } },
  vol(k) { const v = this.guardado('aventura_vol_' + k, null); return v == null ? (k === 'musica' ? 0.8 : 0.9) : clamp(+v, 0, 1); },
  silencio() { return this.guardado('aventura_silencio', '0') === '1'; },
  ponerVol(k, v) {
    try { localStorage.setItem('aventura_vol_' + k, String(v)); } catch (e) { }
    this.aplicarVolumen();
  },
  ponerSilencio(s) {
    try { localStorage.setItem('aventura_silencio', s ? '1' : '0'); } catch (e) { }
    this.aplicarVolumen();
  },
  aplicarVolumen() {
    Sfx.pintarBoton();
    if (!this.ctx) return; const t = this.ctx.currentTime, mudo = this.silencio() ? 0 : 1;
    this.musica.gain.setTargetAtTime(this.vol('musica') * mudo, t, 0.05);
    this.efectos.gain.setTargetAtTime(this.vol('efectos') * mudo, t, 0.05);
  },

  /* ------------------------------------------- panel de volumen 🎵 */
  // El botón 🎵 abre dos barras (música y efectos) y un botón para silenciar todo; todo se recuerda
  montarPanel() {
    const b = $('#musica-btn'); if (!b || $('#sonido-panel')) return;
    const p = document.createElement('div'); p.id = 'sonido-panel';
    p.innerHTML = '<div class="sp-fila"><span>🎵 Música</span><input type="range" id="sp-musica" min="0" max="100" step="1"></div>' +
      '<div class="sp-fila"><span>🔔 Efectos</span><input type="range" id="sp-efectos" min="0" max="100" step="1"></div>' +
      '<button id="sp-mudo"></button>';
    document.body.appendChild(p);
    const m = $('#sp-musica'), e = $('#sp-efectos'), mudo = $('#sp-mudo');
    const pintar = () => { m.value = Math.round(this.vol('musica') * 100); e.value = Math.round(this.vol('efectos') * 100); mudo.textContent = this.silencio() ? '🔈 Activar el sonido' : '🔇 Silenciar todo'; };
    m.addEventListener('input', () => { this.ponerVol('musica', m.value / 100); if (this.silencio()) this.ponerSilencio(false); pintar(); });
    e.addEventListener('input', () => { this.ponerVol('efectos', e.value / 100); if (this.silencio()) this.ponerSilencio(false); pintar(); });
    e.addEventListener('change', () => this.fx('ui-clic', { vol: 0.8, varia: 0 }));
    mudo.addEventListener('click', ev => { ev.stopPropagation(); this.ponerSilencio(!this.silencio()); pintar(); });
    ['pointerdown', 'touchstart', 'click'].forEach(t => p.addEventListener(t, ev => ev.stopPropagation()));
    // Se cierra al tocar fuera
    document.addEventListener('pointerdown', ev => { if (p.classList.contains('on') && !p.contains(ev.target) && ev.target !== b) p.classList.remove('on'); }, true);
    this.pintarPanel = pintar;
  },
  abrirPanel() {
    this.iniciar(); this.montarPanel(); const p = $('#sonido-panel'); if (!p) return;
    this.pintarPanel(); p.classList.toggle('on');
  },

  /* ---------------------------------------------------------- carga */
  archivos(n) { const k = this.VARIAS[n]; return k ? Array.from({ length: k }, (_, i) => n + '-' + i) : [n]; },
  cargar(grupo) { (this.GRUPOS[grupo] || [grupo]).forEach(n => this.archivos(n).forEach(f => this.uno(f))); },
  uno(f) {
    if (this.buf[f] || this.cargando[f] || !this.ctx) return this.cargando[f];
    return this.cargando[f] = fetch(this.RUTA + f + '.mp3').then(r => { if (!r.ok) throw new Error(f); return r.arrayBuffer(); })
      .then(a => new Promise((ok, mal) => this.ctx.decodeAudioData(a, ok, mal)))
      .then(b => { this.buf[f] = b; return b; })
      .catch(e => { console.warn('[sonido] no se pudo cargar', f); this.buf[f] = null; });
  },
  elegir(n) {
    const k = this.VARIAS[n]; if (!k) return n;
    let i = Math.floor(Math.random() * k); if (this['_ult' + n] === i) i = (i + 1) % k; this['_ult' + n] = i;
    return n + '-' + i;
  },

  /* ----------------------------------------------------- en el mundo */
  // Dónde "escucha" ella: entre su cabeza y la cámara
  oido() {
    const o = this._o || (this._o = new V3()), cam = G.camera;
    if (G.player && !G.cam.override) o.copy(G.player.pos).lerp(cam.position, 0.3); else o.copy(cam.position);
    return o;
  },
  // Volumen (0..1) y lado (-1 izquierda … 1 derecha) de algo que suena en pos
  espacial(pos, lejos) {
    const o = this.oido(), d = o.distanceTo(pos), v = Math.pow(clamp(1 - d / (lejos || 30), 0, 1), 1.6);
    const cam = G.camera, der = this._der || (this._der = new V3()), dir = this._dir || (this._dir = new V3());
    der.set(1, 0, 0).applyQuaternion(cam.quaternion); dir.subVectors(pos, cam.position).normalize();
    return { v, lado: clamp(der.dot(dir), -1, 1) * 0.75 };
  },

  /* --------------------------------------------------- efectos cortos */
  // Toca un efecto. o: { vol, rate, pos, lejos, varia (0.06 = ±6 %), retraso }. Devuelve true si sonó el archivo.
  fx(n, o) {
    o = o || {}; if (!this.ctx || this.ctx.state !== 'running') return false;
    const f = this.elegir(n), b = this.buf[f];
    if (!b) { this.uno(f); return false; }
    let vol = o.vol == null ? 1 : o.vol, lado = 0;
    if (o.pos) { const e = this.espacial(o.pos, o.lejos); vol *= e.v; lado = e.lado; if (vol < 0.01) return true; }
    const va = o.varia == null ? 0.06 : o.varia, rate = (o.rate || 1) * (1 + (Math.random() * 2 - 1) * va);
    vol *= 1 + (Math.random() * 2 - 1) * va * 1.5;
    const c = this.ctx, s = c.createBufferSource(), g = c.createGain(), t = c.currentTime + (o.retraso || 0);
    s.buffer = b; s.playbackRate.value = rate; g.gain.value = vol; s.connect(g);
    let fin = g;
    if (lado && c.createStereoPanner) { const p = c.createStereoPanner(); p.pan.value = lado; g.connect(p); fin = p; }
    fin.connect(Sfx.master); s.start(t);
    return true;
  },

  /* ---------------------------------------------------------- bucles */
  // Mantiene sonando un bucle. Llamarlo cada cuadro (o cuando cambie) con el volumen que se quiere; 0 lo apaga suave.
  // o: { pos, lejos, rate, suave (segundos de fundido) }
  bucle(id, n, vol, o) {
    o = o || {}; if (!this.ctx) return;
    let L = this.bucles[id];
    if (!L) {
      if (vol <= 0.001) return;
      const b = this.buf[n]; if (!b) { this.uno(n); return; }
      const c = this.ctx, s = c.createBufferSource(), g = c.createGain();
      s.buffer = b; s.loop = true; g.gain.value = 0; s.connect(g);
      let fin = g, p = null; if (c.createStereoPanner) { p = c.createStereoPanner(); g.connect(p); fin = p; }
      fin.connect(Sfx.master); s.start(c.currentTime, Math.random() * b.duration);
      L = this.bucles[id] = { s, g, p, n, apagando: 0 };
    }
    let v = vol, lado = 0;
    if (o.pos) { const e = this.espacial(o.pos, o.lejos); v *= e.v; lado = e.lado; }
    const t = this.ctx.currentTime, k = o.suave || 0.25;
    L.g.gain.setTargetAtTime(Math.max(0, v), t, k / 3);
    if (L.p) L.p.pan.setTargetAtTime(lado, t, 0.1);
    if (o.rate) L.s.playbackRate.setTargetAtTime(o.rate, t, 0.15);
    L.visto = performance.now() / 1000; L.vol = vol;
    if (vol <= 0.001) { if (!L.apagando) L.apagando = t + k * 2; } else L.apagando = 0;
  },
  // Quita los bucles que nadie ha pedido en un rato (p. ej. al cambiar de escena)
  limpiar() {
    if (!this.ctx) return; const t = this.ctx.currentTime;
    Object.keys(this.bucles).forEach(id => {
      const L = this.bucles[id];
      if (performance.now() / 1000 - (L.visto || 0) > 0.6 && !L.apagando) { L.g.gain.setTargetAtTime(0, t, 0.25); L.apagando = t + 1; }
      if (L.apagando && t > L.apagando) { try { L.s.stop(); } catch (e) { } delete this.bucles[id]; }
    });
  },

  /* -------------------------------------------------------- jugadora */
  // Tipo de suelo bajo ella
  suelo() {
    const p = G.player; if (!p) return 'piedra';
    const m = G.modeName, x = p.pos.x, y = p.pos.y, z = p.pos.z, W = GuatemalaWorldSync;
    if (m === 'cafe') return 'madera';
    if (m === 'jardin') return typeof Jardin !== 'undefined' && Jardin.dentro ? 'madera' : (typeof Nieve !== 'undefined' && Nieve.on ? 'nieve' : 'cesped');
    if (m !== 'lobby') return 'piedra';
    if (p.onRamp || (x < -8 && z > 10 && Ep1.safe)) return 'nube';                // escaleras al cielo y su mar de nubes
    if (y > 1.2) return 'nube';                                                    // islas de pastel
    if (W.cyber > 0.5) return 'cyber';
    if (typeof Nieve !== 'undefined' && Nieve.on) return 'nieve';
    if (W.jardin > 0.5) return 'cesped';
    if (W.cafe > 0.5) return 'piedra';
    if (Math.abs(x) < 11.2 && Math.abs(z) < 11.2) return 'piedra';                // plaza de baldosas
    return Math.hypot(x, z) < 19 ? 'piedra' : 'cesped';
  },
  paso(rapido) {
    const s = this.suelo(), v = { nube: 0.35, cesped: 0.5, piedra: 0.42, madera: 0.5, nieve: 0.55, cyber: 0.45 }[s] || 0.45;
    this.fx('pasos-' + s, { vol: v * (rapido ? 1.15 : 1), rate: rapido ? 1.08 : 1, varia: 0.08 });
  },
  aterriza(fuerza) {
    if (fuerza > 0.65) this.fx('aterriza-fuerte', { vol: 0.35 + fuerza * 0.3, rate: 1.15 });
    else this.fx('aterriza-suave', { vol: 0.35 + fuerza * 0.4 });
    this.paso(); this.fx('pasos-' + this.suelo(), { vol: 0.35, retraso: 0.06 });
  },
  mascota(tipo, pos, mimo) {
    const o = { pos, lejos: 22 };
    if (tipo === 'gato') return mimo ? this.fx('ronroneo', Object.assign({ vol: 0.6 }, o)) : this.fx('miau', Object.assign({ vol: 0.5, rate: 1.15 }, o));
    if (tipo === 'perro') return this.fx(Math.random() < 0.5 || mimo ? 'perro-gemido' : 'perro-ladra', Object.assign({ vol: 0.45, rate: 1.1 }, o));
    if (tipo === 'zorro') return this.fx('perro-gemido', Object.assign({ vol: 0.42, rate: 1.45 }, o));
    return false;
  },

  /* --------------------------------------- Sfx con sonido de verdad */
  // Si el archivo está listo suena el real; si no, el sintetizado de siempre
  envolverSfx() {
    const env = (nombre, fn) => { const viejo = Sfx[nombre]; if (!viejo) return; Sfx[nombre] = function () { if (!fn.apply(null, arguments)) return viejo.apply(Sfx, arguments); }; };
    env('click', () => this.fx('ui-clic', { vol: 0.55, varia: 0.03 }));
    env('error', () => this.fx('ui-error', { vol: 0.5 }));
    env('jump', () => this.fx('salto', { vol: 0.45 }));
    env('boing', () => this.fx('trampolin', { vol: 0.55 }));
    env('meow', () => this.fx('miau', { vol: 0.5 }));
    env('paper', () => this.fx('papel', { vol: 0.6 }));
    env('nom', () => this.fx('nom', { vol: 0.6 }));
    env('unlock', () => this.fx('recompensa', { vol: 0.55, varia: 0 }));
    env('fall', () => this.fx('whoosh-grande', { vol: 0.35, rate: 1.3 }));
    // La lluvia de la ciudad cyber ahora la lleva el ambiente
    const lluviaVieja = Sfx.lluviaAmb;
    Sfx.lluviaAmb = k => { this.lluviaCyber = k; if (!this.buf['lluvia-loop']) lluviaVieja.call(Sfx, k); else lluviaVieja.call(Sfx, 0); };
    // Abrir y cerrar ventanas
    const show = UI.show, hide = UI.hide, calla = { 'ov-start': 1, 'ov-countdown': 0 };
    UI.show = id => { const e = $('#' + id); if (e && !e.classList.contains('on') && !calla[id] && /^ov-/.test(id)) this.fx('ui-abre', { vol: 0.35 }); show.call(UI, id); };
    UI.hide = id => { const e = $('#' + id); if (e && e.classList.contains('on') && !calla[id] && /^ov-/.test(id)) this.fx('ui-cierra', { vol: 0.3 }); hide.call(UI, id); };
  },

  /* ------------------------------------------- ambiente de cada zona */
  update(dt) {
    if (!this.ctx || this.ctx.state !== 'running') return;
    const m = G.modeName, W = GuatemalaWorldSync, cine = typeof Caida !== 'undefined' && Caida.activa, a = {};
    if (!cine && G.player) {
      if (m === 'lobby') {
        const noche = W.s ? clamp(W.s.faroles, 0, 1) : 0, llueve = W.llueve && W.llueve() ? 1 : 0;
        const zonas = Math.max(W.cyber || 0, W.cafe || 0, W.jardin || 0, W.cielo || 0), libre = 1 - zonas;
        a['amb-lobby-dia'] = 0.32 * libre * (1 - noche);
        a['amb-lobby-noche'] = 0.26 * libre * noche;
        a['amb-cyber'] = 0.4 * (W.cyber || 0); a['neon-zumbido'] = 0.12 * (W.cyber || 0);
        a['amb-cafe'] = 0.16 * (W.cafe || 0);
        a['amb-jardin'] = 0.32 * (W.jardin || 0);
        a['amb-viento-alto'] = 0.34 * (W.cielo || 0);
        if (typeof Nieve !== 'undefined' && Nieve.on) a['amb-viento-frio'] = 0.22;
        a['lluvia-loop'] = Math.max(0.3 * llueve, 0.5 * (this.lluviaCyber || 0));
        // Zumbido mágico del Portal del 31
        if (Ep1.portalDisc) this.bucle('portal', 'portal-zumbido', 0.5, { pos: Ep1.portalDisc.position, lejos: 16 });
        // Mascota que la sigue: de vez en cuando hace su sonidito
        const f = Ep1.follower;
        if (f && f.grp.visible) { this.petT = (this.petT == null ? 8 : this.petT) - dt; if (this.petT <= 0) { this.petT = 18 + Math.random() * 25; this.mascota(Save.data.ep1.pet, f.grp.position, false); } }
      } else if (m === 'cafe') {
        a['amb-cafe'] = 0.4;
        this.cafT = (this.cafT == null ? 6 : this.cafT) - dt;
        if (this.cafT <= 0) { this.cafT = 25 + Math.random() * 20; this.uno('cafetera'); this.fx('cafetera', { vol: 0.25, varia: 0 }); }
      } else if (m === 'jardin') {
        a[typeof Nieve !== 'undefined' && Nieve.on ? 'amb-viento-frio' : 'amb-jardin'] = 0.4;
      } else if (m === 'room') {
        if (typeof Room !== 'undefined' && Room.weather === Room.RAIN) a['lluvia-ventana'] = 0.3;
      }
    }
    // Cada ambiente entra y sale suave al pasar de una zona a otra
    ['amb-lobby-dia', 'amb-lobby-noche', 'amb-cyber', 'neon-zumbido', 'amb-cafe', 'amb-jardin', 'amb-viento-alto', 'amb-viento-frio', 'lluvia-loop', 'lluvia-ventana'].forEach(n => {
      const v = a[n] || 0; if (v > 0.001 || this.bucles['amb:' + n]) this.bucle('amb:' + n, n, v, { suave: 1.5 });
    });
    this.limpiar();
  }
};
