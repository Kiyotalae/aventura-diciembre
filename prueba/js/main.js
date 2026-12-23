'use strict';
/* =====================================================================
   ARRANQUE, ENRUTADO, VISOR DE DIBUJOS Y PANEL ADMIN OCULTO.
   ===================================================================== */
const Admin = {
  taps: 0, last: 0,
  init() {
    // 5 toques seguidos en la esquina superior izquierda
    document.addEventListener('pointerdown', e => {
      const now = performance.now();
      if (e.clientX < 90 && e.clientY < 90) {
        this.taps = now - this.last < 900 ? this.taps + 1 : 1; this.last = now;
        if (this.taps >= 5) { this.taps = 0; this.open(); }
      } else this.taps = 0;
    }, true);
    document.querySelectorAll('[data-admin]').forEach(b => b.addEventListener('click', () => this.run(b.dataset.admin)));
    // Al pegar, se limpia el texto en el momento
    $('#admin-b64').addEventListener('paste', () => setTimeout(() => this.run('b64', true), 30));
  },
  open() { Sfx.init(); Input.reset(); $('#admin-preview').innerHTML = ''; $('#admin-codigo').value = ''; this.estado(); UI.show('ov-admin'); },
  estado() {
    $('#admin-esc').textContent = Ep1.escalerasBloqueadas() ? '🔒 Ahora: BLOQUEADAS (rotas, "Fuera de servicio")' : '🔓 Ahora: abiertas';
    const m = Nieve.modoAdmin();
    $('#admin-nieve').textContent = 'Modo: ' + (m === '1' ? 'SÍ nieva (forzado)' : m === '0' ? 'NO nieva (forzado)' : 'automático por fechas') + ' · ahora ' + (Nieve.activa() ? '❄️ nevando' : 'sin nieve');
  },
  // Al cambiar algo del lobby, se reconstruye si ella está ahí
  rehacerLobby() { if (G.modeName === 'lobby' || G.modeName === 'jardin') { const p = G.player; const at = G.modeName === 'jardin' ? null : { x: p.pos.x, y: p.pos.y, z: p.pos.z }; G.setMode(G.modeName, {}); if (at) G.teleport(at.x, at.y + 0.3, at.z); } },
  close() { UI.hide('ov-admin'); },
  jump(mode, opts) { this.close(); UI.hide('ov-start'); G.go(mode, opts); },
  // Muestra una o varias imágenes; al tocarlas se abren a pantalla completa
  show(list) {
    const box = $('#admin-preview'); box.innerHTML = '';
    list = (list || []).filter(Boolean);
    if (!list.length) { box.textContent = 'No hay ningún dibujo para mostrar.'; return; }
    list.forEach(src => {
      const im = new Image();
      im.onerror = () => { im.remove(); if (!box.querySelector('img')) box.textContent = '⚠️ No se pudo reconstruir la imagen. Copia el texto Base64 completo, de principio a fin.'; };
      im.addEventListener('click', () => Visor.open(src));
      im.src = src; box.appendChild(im);
    });
  },
  run(cmd, silent) {
    if (!silent) Sfx.click();
    if (cmd === 'p1') this.jump('lobby');
    else if (cmd === 'clock') this.jump('lobby', { countdown: true, force: true });
    else if (cmd === 'hunt') this.jump('intro31', { fresh: true });
    else if (cmd === 'final') this.jump('finale');
    else if (cmd === 'room') this.jump('room');
    else if (cmd === 'sky') this.jump('cielo', { admin: true });
    else if (cmd === 'stairs') this.jump('lobby', { at: 'stairs' });
    else if (cmd === 'cafe' || cmd === 'jardin') this.jump(cmd);
    else if (cmd === 'wall')this.jump('cielo', { admin: true, fase: 'muro' });
    else if (cmd.indexOf('h-') === 0 || cmd === 'lluvia') {
      // Hora y lluvia de prueba para el Lobby (no cambia nada guardado)
      const W = GuatemalaWorldSync, M = W.manual;
      if (cmd === 'lluvia') M.lluvia = M.lluvia == null ? true : M.lluvia === true ? false : null;
      else M.hora = cmd === 'h-auto' ? null : parseFloat(cmd.slice(2));
      W.chipT = 0;
      document.querySelector('[data-admin="lluvia"]').textContent = '🌧️ Lluvia: ' + (M.lluvia == null ? 'auto' : M.lluvia ? 'SÍ' : 'NO');
      $('#admin-gt').textContent = (M.hora == null ? 'Hora real de Zona 18' : 'Hora de prueba: ' + M.hora + ' h') + ' · ' + W.etiqueta();
    }
    else if (cmd === 'b64') {
      const src = limpiarBase64($('#admin-b64').value);
      if (!src) { $('#admin-preview').textContent = 'Pega primero el texto Base64 o el enlace del correo.'; return; }
      this.show([src]);
    }
    else if (cmd === 'local') { const S = Save.data.ep1; this.show((S.drawings || []).filter(Boolean).length ? S.drawings : [S.drawing]); }
    else if (cmd === 'reset') {
      // Dos toques para confirmar (los avisos del navegador a veces vienen bloqueados y por eso antes no borraba nada)
      const b = document.querySelector('[data-admin="reset"]');
      if (!this.sure) { this.sure = true; b.textContent = '⚠️ ¿Seguro? Toca otra vez para borrar TODO'; clearTimeout(this.sureT); this.sureT = setTimeout(() => { this.sure = false; b.textContent = '🗑️ Reiniciar todo el progreso'; }, 4000); return; }
      Save.reset(); Save.commit = () => true;            // nada vuelve a guardarse mientras recarga
      try { localStorage.removeItem(Save.KEY); } catch (e) { }
      b.textContent = '✅ Borrado. Recargando…'; setTimeout(() => location.reload(), 350);
    }
    else if (cmd === 'esc') {
      const cod = String((CONFIG.ESCALERAS || {}).codigo || '313131');
      if ($('#admin-codigo').value.trim() !== cod) { Sfx.error(); $('#admin-esc').textContent = '❌ Código incorrecto'; return; }
      const bloq = !Ep1.escalerasBloqueadas();
      if (Caida.prueba) Caida.mem.escaleras = bloq ? '1' : '0';
      else try { localStorage.setItem('aventura_escaleras', bloq ? '1' : '0'); } catch (e) { }
      $('#admin-codigo').value = ''; Sfx.unlock(); this.estado(); this.rehacerLobby();
      UI.toast(bloq ? '🔒 Escaleras bloqueadas' : '🔓 Escaleras abiertas', 1800);
    }
    else if (cmd === 'nieve') {
      const m = Nieve.modoAdmin(), sig = m === 'auto' ? '1' : m === '1' ? '0' : null;
      try { if (sig) localStorage.setItem('aventura_nieve', sig); else localStorage.removeItem('aventura_nieve'); } catch (e) { }
      this.estado(); this.rehacerLobby();
    }
    else if (cmd === 'nieve-borrar') { Nieve.S.munecos = []; Save.commit(); this.estado(); this.rehacerLobby(); UI.toast('🧹 Muñecos quitados', 1400); }
    else if (cmd === 'caida') { this.close(); UI.hide('ov-start'); Sfx.init(); Caida.desdeAdmin(); }
    else if (cmd === 'reencuentro') { this.close(); UI.hide('ov-start'); Sfx.init(); Reencuentro.desdeAdmin(); }
    else if (cmd === 'close') this.close();
  }
};

// Visor a pantalla completa. Se abre solo si la página llega con  #verdibujo=<base64>  (enlace del correo).
const Visor = {
  init() {
    $('#view-close').addEventListener('click', () => this.close());
    addEventListener('hashchange', () => this.fromHash());
    this.fromHash();
  },
  fromHash() {
    if (location.hash.indexOf('#verdibujo=') !== 0) return false;
    this.open(limpiarBase64(location.hash)); return true;
  },
  open(src) {
    const im = $('#view-img'), msg = $('#view-msg');
    msg.textContent = ''; im.style.display = 'block';
    im.onerror = () => { im.style.display = 'none'; msg.textContent = '⚠️ El enlace llegó incompleto. Copia el texto Base64 del correo y pégalo en el Panel Admin (5 toques arriba a la izquierda).'; };
    if (!src) im.onerror(); else im.src = src;
    UI.show('ov-view');
  },
  close() {
    UI.hide('ov-view');
    if (location.hash.indexOf('#verdibujo=') === 0) history.replaceState(null, '', location.pathname + location.search);
  }
};

const Main = {
  // PRUEBA_31 solo existe en la copia de prueba (carpeta /prueba del sitio)
  pruebaDV: !!window.PRUEBA_31 || ['localhost','127.0.0.1','[::1]',''].includes(location.hostname) &&
    new URLSearchParams(location.search).get('prueba') === 'dv',
  boot() {
    if (!window.THREE) return;
    Save.load();
    $('#start-title').textContent = CONFIG.TITULO; $('#start-sub').textContent = CONFIG.SUBTITULO; document.title = '🎁 ' + CONFIG.TITULO;
    if (Caida.esPrueba()) Caida.prepararPrueba();          // index.html?prueba=caida
    if (Casa.prueba()) Casa.prepararPrueba();              // index.html?prueba=casa
    if (this.pruebaDV) {
      // Igual que en la prueba de casa, se trabaja con una partida temporal y sin envíos.
      Casa.prepararPrueba();
      Save.data.ep1.chestOpened = true;
      Save.data.ep1.locks = [true,true,true];
      $('#start-title').textContent = 'Portal del 31';
      $('#start-sub').textContent = 'Prueba de Terminal 09 · Tu partida se conserva';
      $('#btn-start').textContent = 'Todo el recorrido';
      // Atajos de revisión: la fiesta desde cero y directo a las doce
      const atajo = (texto, est) => {
        const b = document.createElement('button'); b.className = 'btn ghost'; b.textContent = texto;
        b.onclick = () => { Sfx.init(); Sonido.iniciar(); UI.hide('ov-start'); Fiesta31._temp = est; G.go('finale', { pruebaDV: true }); };
        $('#btn-start').parentNode.append(b);
      };
      atajo('Ir directo a la fiesta', {});
      atajo('Ver las doce', { d: Object.keys(CONFIG.FIESTA_31.detalles), look: 'corona', perrita: 'Perrita' });
    }
    G.init(); Input.init(); Paint.init(); Admin.init(); Visor.init();
    // Pide al navegador que no borre su progreso aunque le falte espacio
    try { if (navigator.storage && navigator.storage.persist) navigator.storage.persist(); } catch (e) { }
    // Botón para apagar o prender la música (se recuerda)
    Sfx.pintarBoton();
    $('#musica-btn').addEventListener('click', e => { e.stopPropagation(); Sonido.abrirPanel(); });
    G.newScene(0x120a26);
    G.frame();
    // Avatar de Roblox: se consulta en vivo en cada apertura y repinta al personaje cuando llega
    Roblox.onChange(() => { if (!Avatar3D.ready) G.refreshAvatar(); });
    Roblox.init();
    // Modelo 3D real de su avatar: cuando termina de cargar sustituye a la silueta de espera
    Avatar3D.onReady(() => G.refreshAvatar());
    Avatar3D.load();
    // Mila (modelada con Sculta): se descarga desde ya para que esté lista al llegar al jardín
    if (CONFIG.MILA && CONFIG.MILA.glb) Apolo.precargar(CONFIG.MILA.glb);
    Modelos.precargar();                                     // mascotas del Santuario hechas con Sculta

    $('#btn-start').addEventListener('click', () => {
      Sfx.init(); Sfx.unlock(); Sonido.iniciar(); UI.hide('ov-start');
      if (this.pruebaDV) { G.go('lobby', { countdown:true, force:true }); return; }
      if (Caida.prueba) { G.go('lobby'); return; }          // prueba de La caída: directo al lobby, sin intro ni avisos
      if (Casa.prueba()) { G.go("jardin"); Casa.entrarPrueba(); return; }   // prueba de la casita: directo adentro
      Despertar.preparar(); this.route();
    });
    // Mascotas
    const setTool = t => { Ep1.tool = t; $('#tool-caress').classList.toggle('on', t === 'caress'); $('#tool-feed').classList.toggle('on', t === 'feed'); Sfx.click(); };
    $('#tool-caress').addEventListener('click', () => setTool('caress'));
    $('#tool-feed').addEventListener('click', () => setTool('feed'));
    $('#pets-exit').addEventListener('click', () => Ep1.exitPets());
    // Cuenta regresiva
    $('#cd-back').addEventListener('click', () => { Sfx.click(); Ep1.hideCountdown(); });
    $('#cd-enter').addEventListener('click', () => {
      if (G.modeName !== 'lobby' || !$('#ov-countdown').classList.contains('on') ||
          (!Ep1.cdForce && Date.now() < CONFIG.FECHA_EP2.getTime())) return;
      Sfx.click();
      const fresh = Ep1.cdForce && !this.pruebaDV;
      Ep1.hideCountdown();
      G.go('intro31', { fresh });
    });

    document.addEventListener('visibilitychange', () => {
      if (!Sfx.ctx) return;
      if (document.hidden || G.modeName === 'hunt') Sfx.ctx.suspend(); else Sfx.ctx.resume();
    });
  },
  // Decide dónde continúa según el progreso guardado
  route() {
    const d = Save.data;
    if (d.ep2.completed) G.go('finale');
    else if (d.ep1.chestOpened) G.go('lobby', { countdown: true });
    else G.go('lobby');
  }
};
Main.boot();
