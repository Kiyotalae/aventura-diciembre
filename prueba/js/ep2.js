'use strict';
/* =====================================================================
   EPISODIO 2 (31 DIC): Intro sorpresa → Cacería (cazadora vs bots) → Final.
   ===================================================================== */

/* El episodio y sus guardados pertenecen a DANN+. DV conserva su motor y sus controles. */
const Intro31 = {
  externo: true,
  enter(opts) {
    G.newScene(0x0b090f);
    G.busy = true;
    Sfx.setMusic('heart');
    this.prueba = !!opts.fresh;
    this.enViaje = false;
    const s = Save.data.ep2;
    $('#ticket-progress').textContent = this.prueba ? 'PRUEBA' : s.completed ? 'COMPLETADO' : s.dvEscapo || s.sacrifices ? (s.sacrifices || 0) + ' / 3' : 'ESCAPA PRIMERO';
    const texto = $('#intro-text'), go = $('#intro-go');
    go.textContent = CONFIG.BOTON_INTRO_31;
    go.disabled = false;
    UI.show('ov-intro31');
    this.cancel = UI.typeText(texto, CONFIG.INTRO_31, 24);
    texto.onclick = () => this.cancel?.(true);
    go.onclick = () => {
      if (this.enViaje) return;
      go.disabled = this.enViaje = true;
      Sfx.hit();
      G.go('hunt', { fresh: this.prueba });
    };
    $('#ticket-back').onclick = () => {
      if (!this.enViaje) {
        this.enViaje = true;
        G.go('lobby', { at: 'portal31' });
      }
    };
  },
  exit() {
    this.cancel?.(false);
    $('#intro-text').onclick = $('#intro-go').onclick = $('#ticket-back').onclick = null;
  }
};
G.modes.intro31 = Intro31;

const Hunt = {
  externo: true,
  enter(opts) {
    G.newScene(0x0c0a11);
    G.busy = true;
    Sfx.setMusic(null);
    if (Sfx.ctx) Sfx.ctx.suspend().catch(() => {});
    this.prueba = !!opts.fresh;
    this.saliendo = false;
    // Las partidas de prueba del panel no modifican el avance de la historia.
    this.estado = this.prueba ? {} : Save.data.ep2;
    const s = this.estado;
    this.marcas = new Set((Array.isArray(s.dv31) ? s.dv31 : []).filter(this.valida));
    // Mantener los puntos de la cacería anterior aunque no tuvieran identificador.
    this.credito = Math.max(0, (s.completed ? 3 : clamp(Number(s.sacrifices) || 0, 0, 3)) - this.marcas.size);
    this.guardado = true;
    this.escuchar = e => this.mensaje(e);
    window.addEventListener('message', this.escuchar);
    document.body.classList.add('en-distrito');
    $('#sonido-panel')?.classList.remove('on');
    $('#dv-back').onclick = () => this.salir(false);
    $('#dv-retry').onclick = () => this.cargar();
    this.cargar();
  },
  valida(id) { return Number.isInteger(id) && id >= 0 && id < 4; },
  puntos() { return Math.min(3, this.credito + this.marcas.size); },
  cargar() {
    clearTimeout(this.espera);
    this.frame?.remove();
    const f = this.frame = document.createElement('iframe');
    f.title = 'Distrito de Violencia · Terminal 09';
    f.allow = 'autoplay; fullscreen';
    f.src = 'dv/index.html?v=55&portal=31';
    $('#dv-status').textContent = 'Llegando a Terminal 09…';
    $('#dv-retry').hidden = true;
    $('#dv-load').hidden = false;
    $('#dv-stage').classList.remove('fallo');
    $('#dv-stage').hidden = false;
    $('#dv-stage').prepend(f);
    this.espera = setTimeout(() => this.error('El tren está tardando. Puedes esperar o reintentar.'), 24000);
  },
  error(texto) {
    clearTimeout(this.espera);
    $('#dv-load').hidden = false;
    $('#dv-stage').classList.add('fallo');
    $('#dv-status').textContent = texto;
    $('#dv-retry').hidden = false;
  },
  informar() {
    this.frame.contentWindow.postMessage({
      canal: 'dann.31', tipo: 'estado', marcas: [...this.marcas], puntos: this.puntos(),
      mudo: Sonido.silencio() || (Sonido.vol('efectos')===0 && Sonido.vol('musica')===0),
      guardado: this.guardado, prueba: this.prueba, escapo: !!this.estado.dvEscapo || this.puntos() > 0, base: this.estado.dvBase || null
    }, location.origin === 'null' ? '*' : location.origin);
  },
  mensaje(e) {
    if (this.saliendo || !this.frame || e.source !== this.frame.contentWindow ||
        e.origin !== location.origin || e.data?.canal !== 'dann.31') return;
    const { tipo, id } = e.data;
    if (tipo === 'listo') {
      clearTimeout(this.espera);
      this.informar();
      $('#dv-load').hidden = true;
      this.frame.focus();
    } else if (tipo === 'partida' && e.data.base && typeof e.data.base === 'object') {
      // Base de puntos: cada partida terminada suma, juegue de quien juegue.
      const b = {};
      for (const k of ['total', 'partidas', 'escapes', 'sacrificios', 'mejor']) b[k] = Math.max(0, Math.floor(Number(e.data.base[k]) || 0));
      this.estado.dvBase = b;
      if (!this.prueba) this.guardado = Save.commit();
    } else if (tipo === 'escapo') {
      // Ganó como superviviente: queda abierta la parte de Jacket.
      this.estado.dvEscapo = true;
      if (!this.prueba) this.guardado = Save.commit();
      this.informar();
    } else if (tipo === 'colgado' && this.valida(id)) {
      if (!this.marcas.has(id) && this.puntos() < 3) {
        this.marcas.add(id);
        const s = this.estado;
        s.dv31 = [...this.marcas];
        s.sacrifices = this.puntos();
        if (s.sacrifices === 3) s.completed = true;
        if (!this.prueba) this.guardado = Save.commit();
      }
      this.informar();
    } else if (tipo === 'santuario' && this.puntos() === 3) this.salir(true);
    else if (tipo === 'salir') this.salir(false);
    else if (tipo === 'error') this.error('No se pudo iniciar la terminal. Reintenta o vuelve al portal.');
  },
  salir(final) {
    if (this.saliendo) return;
    this.saliendo = true;
    if (!this.guardado && !this.prueba) this.guardado = Save.commit();
    if (final) G.go('finale', { fromHunt: true, pruebaDV: this.prueba });
    else G.go('lobby', { at: 'portal31' });
  },
  exit() {
    clearTimeout(this.espera);
    window.removeEventListener('message', this.escuchar);
    this.frame?.remove();
    this.frame = null;
    $('#dv-stage').hidden = true;
    $('#dv-back').onclick = $('#dv-retry').onclick = null;
    document.body.classList.remove('en-distrito');
    Input.reset();
    window.focus();
    if (Sfx.ctx && !document.hidden) Sfx.ctx.resume().catch(() => {});
  }
};
G.modes.hunt = Hunt;

