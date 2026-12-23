'use strict';
/* =====================================================================
   🎬 LA CAÍDA: cinemática después del Cofre del 24
   Parte 1: la cámara le enseña el Portal del 31, ella camina sola hacia él
            y antes de llegar el suelo tiembla, se agrieta y se parte.
   Parte 2: cae (tercera persona, tomas de cine: de lado, desde abajo y en
            cámara lenta), revienta las Escaleras al cielo y una toma amplia
            enseña el desastre con ella tirada entre los escombros.
   Parte 3: despierta en primera persona entre la niebla; llega una pickup y
            dos gatos rugby se ponen a "arreglar" las escaleras.
   Parte 4: un helicóptero (piloteado por otro gato) la sube con un cable,
            la niebla se va, se ve todo el mundo y la deja junto al cofre.
   · Igual que el despertar: GSAP para la línea de tiempo y G.cam.override
     para la cámara. Mientras dura: G.busy, sin HUD y botón "Saltar".
   · Sale una sola vez (localStorage). Al final las escaleras quedan rotas
     y bloqueadas (aventura_escaleras = '1'), peor que antes.
   · Modo prueba: index.html?prueba=caida → entra con los 3 candados abiertos,
     sin guardar nada y sin mandar correos.
   ===================================================================== */
const Caida = {
  CLAVE: 'aventura_caida_vista',
  HUECO: [27, 55],              // tramo de las escaleras (en z) que ella destroza
  ACTIVA_EN_JUEGO: true,        // conectada al Cofre del 24 del juego real (aprobada el 12 de diciembre)
  activa: false, prueba: false,
  mem: { escaleras: '0', vista: false },

  vista() { if (this.prueba) return this.mem.vista; try { return localStorage.getItem(this.CLAVE) === '1'; } catch (e) { return false; } },
  // ¿Las escaleras ya quedaron como después de La caída? (También si abrió el cofre y por algo no alcanzó a verla)
  quedo() { return this.vista() || (!this.prueba && !this.activa && !!Save.data.ep1.chestOpened); },
  marcar() {
    if (this.prueba) { this.mem.vista = true; this.mem.escaleras = '1'; return; }
    try { localStorage.setItem(this.CLAVE, '1'); localStorage.setItem('aventura_escaleras', '1'); } catch (e) { }
  },

  /* ------------------------------------------------------ modo prueba */
  esPrueba() { return /[?&]prueba=caida\b/.test(location.search); },
  prepararPrueba() {
    this.prueba = true;
    // Nada sale de aquí: ni correos ni guardado (su progreso real no se toca)
    window.notificarPorCorreo = async () => false;
    Correo.enviar = async () => true; Correo.oraculo = async () => true; Correo.cofre = () => { };
    Save.data = Save.defaults(); Save.data.ep1.locks = [true, true, true];
    Save.commit = () => true;
    const t = $('#start-title'), s = $('#start-sub'), b = $('#btn-start');
    if (t) t.textContent = '🎬 Prueba: La caída'; if (s) s.textContent = 'Los 3 candados ya están abiertos: ve al cofre 🎁';
    if (b) b.textContent = '▶ Empezar prueba';
  },

  // Al cerrar el Cofre del 24 (dentro de un fundido a negro)
  despuesDelCofre() {
    if ((this.prueba || this.ACTIVA_EN_JUEGO) && !this.vista() && window.gsap) this.iniciar();
    else { Ep1.buildSafe(); G.teleport(0, 0.3, 11); Ep1.showCountdown(); }      // como siempre
  },
  // Botón del Panel Admin: se ve las veces que se quiera. Siempre empieza en el lobby flotante
  // (como antes de abrir el cofre, sin el mundo de abajo), que es de donde ella cae.
  desdeAdmin() {
    if (!window.gsap) { UI.toast('No cargó GSAP'); return; }
    if (this.activa) return;
    if (Ep1.cdTimer) Ep1.hideCountdown();
    UI.fade(() => {
      const S = Save.data.ep1, abierto = S.chestOpened;
      S.chestOpened = false; G.setMode('lobby', {}); S.chestOpened = abierto;
      this.iniciar();
    });
  },

  /* ------------------------------------------------------- arranque */
  iniciar() {
    const p = G.player;
    if (!p || this.activa || !window.gsap || G.modeName !== 'lobby') return;
    if (Ep1.cdTimer || G.cam.override) Ep1.hideCountdown();
    this.activa = true; G.busy = true; Input.reset();
    if (typeof Sonido !== 'undefined') Sonido.cargar('caida');   // sus sonidos se bajan hasta ahora (o desde que salió la flecha)
    UI.hideAll();
    document.body.classList.add('cinematica');
    const ov = $('#caida'); ov.classList.add('on'); requestAnimationFrame(() => ov.classList.add('cine'));
    Ep1.lidOpen = true;                             // el lobby sigue flotando: el mundo de abajo aparece al caer

    this.grp = new THREE.Group(); G.scene.add(this.grp);
    this.piezas = []; this.polvo = []; this.ts = 1; this.fase = 1; this.sonT = 0;
    this.pos = new V3(0, 0, 3.5); this.yaw = 0; this.anda = false; this.aire = false; this.tirada = 0;
    this.S = { shake: 0, grieta: 0, flash: 0, a: 0, ty: 0 };
    this.mira = new V3(); this.sigue = null; this.fp = false; this.colgada = false; this.niebla = 0; this.motor = 0; this.rotorVol = 0;
    this.cgatos = []; this.lejos = 12; this.troca = this.heli = this.brazo = this.cielo = null; this._tx = null; this.sinNiebla = [];
    GatoRugby.cargar().catch(() => { });           // los gatos rugby se descargan desde ya
    const T = Ep1.STAIRS; this.yAt = z => (z - T.z0) / (T.z1 - T.z0) * T.h;
    this.armarPiso();

    // Ella la mueve el guion (no la física) y la cámara la mueve cada toma
    p.guion = dt => this.paso(dt);
    this.toma = this.tomas.portal;
    G.cam.override = cam => this.camara(cam);
    this.linea();
    $('#caida-saltar').onclick = e => { e.stopPropagation(); Sfx.click(); this.saltar(); };
  },

  /* ----------------------------------------------- piezas de la escena */
  // Grietas y pedazos del piso del lobby, entre el cofre y el portal
  B: { x: 0, z: 8.6 },
  armarPiso() {
    const B = this.B, g = this.grp;
    let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    this.grietas = [];
    const gm = glow(0x2a1830);
    for (let i = 0; i < 14; i++) {
      const a = i / 14 * Math.PI * 2 + rnd() * 0.4, L = 1.4 + rnd() * 2.2, ramas = [];
      const c = new THREE.Group(); c.position.set(B.x, 0.075, B.z); c.rotation.y = a; g.add(c);
      const m = new THREE.Mesh(new THREE.BoxGeometry(0.07 + rnd() * 0.05, 0.02, L), gm); m.position.z = L / 2; c.add(m);
      // Ramitas que salen de cada grieta
      for (let k = 0; k < 2; k++) {
        const r = new THREE.Group(); r.position.z = L * (0.35 + rnd() * 0.5); r.rotation.y = (rnd() - 0.5) * 1.6; c.add(r);
        const l = 0.4 + rnd() * 0.8, rm = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.02, l), gm); rm.position.z = l / 2; r.add(rm); r.scale.z = 0.001; ramas.push(r);
      }
      c.scale.z = 0.001; this.grietas.push({ c, ramas, d: rnd() * 0.35 });
    }
    // Hoyo negro (se ve cuando caen los pedazos) y los pedazos de baldosa que se desprenden
    this.hoyo = new THREE.Mesh(new THREE.CircleGeometry(2.4, 28), glow(0x07040c)); this.hoyo.rotation.x = -Math.PI / 2;
    this.hoyo.position.set(B.x, 0.068, B.z); this.hoyo.visible = false; g.add(this.hoyo);
    this.trozos = [];
    const cols = [0xe9d6e6, 0xd6cad8, 0xf2dbe8, 0xdcd0e6];
    for (let i = -2; i <= 2; i++) for (let k = -2; k <= 2; k++) {
      const x = i * 0.95 + (rnd() - 0.5) * 0.2, z = k * 0.95 + (rnd() - 0.5) * 0.2;
      if (Math.hypot(x, z) > 2.35) continue;
      const m = box(0.92, 0.4, 0.92, cols[(i + k + 4) % 4]); m.position.set(B.x + x, -0.115, B.z + z);
      m.rotation.y = (rnd() - 0.5) * 0.3; m.visible = false; g.add(m); this.trozos.push(m);
    }
  },
  // Mete todo el lobby flotante (con su hoyo) en un grupo y lo sube al cielo, justo encima de donde
  // ella se estrella. El cielo, las luces y las partículas se quedan donde están.
  ALTO: 93,
  subirLobby() {
    const sc = G.scene, p = G.player, cielo = this.cielo = new THREE.Group();
    sc.children.slice().forEach(o => {
      if (o.isLight || o.isPoints || o === p.group || o === G.shadow || o === this.grp) return;
      const gp = o.geometry && o.geometry.parameters; if (gp && gp.radius > 150) return;      // cúpula del cielo
      cielo.add(o);
    });
    cielo.position.set(Ep1.STAIRS.x - this.B.x, this.ALTO, 41 - this.B.z);
    sc.add(cielo);
  },
  // Escaleras intactas propias (escalones sueltos que se pueden romper); las del lobby se esconden
  armarEscaleras() {
    const T = Ep1.STAIRS, len = T.z1 - T.z0, yAt = this.yAt = z => (z - T.z0) / len * T.h;
    if (Ep1.stairsGrp) Ep1.stairsGrp.visible = false;
    const g = this.esc = new THREE.Group(); this.grp.add(g);
    this.escalones = [];
    for (let i = 0; i < len; i++) {
      const z = T.z0 + i + 0.5, m = box(T.w, 0.5, 1, i % 2 ? 0xffffff : 0xe9dcff);
      m.position.set(T.x, yAt(z) - 0.3, z); g.add(m);
      const e = { m, z, extra: [] };
      if (i % 5 === 0) [-1, 1].forEach(s => {
        e.extra.push(put(box(0.16, 1.5, 0.16, 0xffffff), T.x + s * (T.w / 2 - 0.1), yAt(z) + 0.6, z, g));
        e.extra.push(put(new THREE.Mesh(new THREE.SphereGeometry(0.2, 10, 8), glow(i % 10 ? 0x22e0ff : 0xff8fd8)), T.x + s * (T.w / 2 - 0.1), yAt(z) + 1.5, z, g));
      });
      this.escalones.push(e);
    }
  },
  // Escombros que se quedan para siempre (los llama Ep1.buildStairsRotas cuando ya pasó La caída)
  escombros(S, T, yAt) {
    let seed = 91; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const H = this.HUECO, cols = [0x8d8b98, 0x777584, 0x6c6a78, 0x9a98a6];
    // Montón de escalones partidos en el pasto, debajo del hueco
    for (let i = 0; i < 46; i++) {
      const w = 0.8 + rnd() * 2.6, m = box(w, 0.45, 0.7 + rnd() * 0.5, cols[i % 4]);
      const z = H[0] + rnd() * (H[1] - H[0]), x = T.x + (rnd() - 0.5) * (6 + (rnd() < 0.3 ? 10 : 0));
      const parado = rnd() < 0.22;
      m.position.set(x, parado ? 0.45 + rnd() * 0.4 : 0.22 + (rnd() < 0.3 ? 0.42 : 0), z);
      m.rotation.set(parado ? 0.6 + rnd() * 0.7 : (rnd() - 0.5) * 0.5, rnd() * 3.2, (rnd() - 0.5) * 0.7); S.add(m);
    }
    // Postes tirados y focos rotos
    for (let i = 0; i < 9; i++) {
      const pz = H[0] + rnd() * (H[1] - H[0]), px = T.x + (rnd() - 0.5) * 9;
      const po = put(box(0.16, 1.5, 0.16, 0x5a5866), px, 0.1, pz, S); po.rotation.set(Math.PI / 2, rnd() * 3, 0);
      put(new THREE.Mesh(new THREE.SphereGeometry(0.2, 8, 6), mat(0x3c3b46)), px + (rnd() - 0.5) * 2, 0.18, pz + (rnd() - 0.5) * 2, S);
    }
    // Escalones que cuelgan rotos en las dos orillas del hueco
    [[H[0] - 0.5, -1], [H[1] + 0.5, 1]].forEach(([z, s]) => {
      for (let k = 0; k < 2; k++) {
        const m = box(T.w * (0.5 + rnd() * 0.3), 0.5, 1, 0x7d7b8a); m.position.set(T.x + (rnd() - 0.5) * 2, yAt(z) - 0.6 - k * 0.9, z + s * k * 0.5);
        m.rotation.set(s * (0.5 + rnd() * 0.5), (rnd() - 0.5) * 0.4, (rnd() - 0.5) * 0.6); S.add(m);
      }
    });
    // Marca de tierra donde cayó ella
    const marca = new THREE.Mesh(new THREE.CircleGeometry(4.5, 24), mat(0x6b5a48)); marca.rotation.x = -Math.PI / 2;
    marca.position.set(T.x, 0.012, (H[0] + H[1]) / 2); marca.scale.set(1, 1.5, 1); S.add(marca);
  },

  /* --------------------------------------------------- línea de tiempo */
  linea() {
    const S = this.S, B = this.B, T = Ep1.STAIRS, X = { y: 0 };
    const tl = this.tl = gsap.timeline({ onComplete: () => this.terminar() });
    const cae = { y: 85 }, zImp = 41, yImp = this.yAt(zImp) + 0.25;

    // ---------- PARTE 1: el portal y el piso que se rompe
    tl.call(() => { Sfx.gen(); }, null, 0.3);
    tl.to(S, { a: 1, duration: 3.2, ease: 'sine.inOut' }, 0);                       // toma del portal (se acerca)
    tl.call(() => { this.toma = this.tomas.lado; S.a = 0; this.anda = true; }, null, 3.2);
    tl.to(this.pos, { z: B.z, duration: 3.0, ease: 'none' }, 3.2);                 // camina sola hacia el portal
    tl.call(() => { this.anda = false; this.toma = this.tomas.temblor; this.temblando = true; this.son('grietas', { vol: 0.7 }); }, null, 6.2);
    tl.to(S, { shake: 0.12, duration: 0.8, ease: 'power1.in' }, 6.2);
    tl.to(S, { grieta: 1, duration: 1.9, ease: 'power2.out' }, 6.5);
    tl.to(S, { shake: 0.3, duration: 0.3 }, 8.2);
    tl.call(() => this.levantarTrozos(), null, 8.2);
    tl.call(() => { this.romperPiso(); this.toma = this.tomas.hoyo; }, null, 8.55);   // sin grito: solo el piso y luego el viento
    tl.to(this.pos, { y: -5, duration: 0.6, ease: 'power2.in' }, 8.6);
    tl.to(S, { flash: 1, duration: 0.25, ease: 'power1.in' }, 9.15);

    // ---------- PARTE 2: la caída
    const t0 = 9.4;
    tl.call(() => {
      this.temblando = false; S.shake = 0; this.fase = 2;
      // El lobby flotante se queda allá arriba (con el hoyo justo encima de las escaleras) y abajo aparece el mundo
      this.subirLobby(); Ep1.buildSafe(); this.armarEscaleras();
      this.grietas.forEach(g => g.c.visible = false); this.hoyo.visible = false; this.trozos.forEach(m => m.visible = false);
      this.pos.set(T.x, cae.y, zImp); this.yaw = Math.PI * 0.5; this.aire = true; this.toma = this.tomas.caidaLado; this.viento = true;
    }, null, t0);
    tl.to(S, { flash: 0, duration: 0.6, ease: 'power1.out' }, t0 + 0.05);
    tl.to(cae, { y: 48, duration: 2.4, ease: 'power1.in', onUpdate: () => { this.pos.y = cae.y; } }, t0);
    tl.call(() => { this.toma = this.tomas.desdeAbajo; this.son('whoosh-grande', { vol: 0.55, rate: 1.2 }, () => Sfx.whoosh()); }, null, t0 + 2.4);
    tl.to(cae, { y: 24, duration: 1.8, ease: 'none', onUpdate: () => { this.pos.y = cae.y; } }, t0 + 2.4);
    // Cámara lenta justo antes de chocar
    tl.call(() => { this.toma = this.tomas.lenta; S.a = 0; this.viento = false; this.lento(); }, null, t0 + 4.2);
    tl.to(S, { a: 1, duration: 2.8, ease: 'sine.inOut' }, t0 + 4.2);
    tl.to(cae, { y: yImp, duration: 2.8, ease: 'none', onUpdate: () => { this.pos.y = cae.y; } }, t0 + 4.2);
    // ¡Impacto! Revienta las escaleras y sigue de largo hasta el pasto
    tl.call(() => { this.impacto(zImp); this.toma = this.tomas.impacto; S.shake = 0.7; }, null, t0 + 7.0);
    tl.to(S, { shake: 0.08, duration: 2.6, ease: 'power2.out' }, t0 + 7.05);
    tl.to(cae, { y: 0.22, duration: 1.25, ease: 'power2.in', onUpdate: () => { this.pos.y = cae.y; } }, t0 + 7.0);
    tl.call(() => { this.aterriza(); S.shake = 0.45; }, null, t0 + 8.25);
    tl.to(S, { shake: 0, duration: 1.6, ease: 'power2.out' }, t0 + 8.3);
    // Toma amplia del desastre
    tl.call(() => { this.toma = this.tomas.amplia; S.a = 0; }, null, t0 + 9.2);
    tl.to(S, { a: 1, duration: 5.2, ease: 'sine.inOut' }, t0 + 9.2);
    this.linea34(tl, t0 + 14.6);
  },

  /* ------------------------------ PARTES 3 y 4: despierta y el rescate */
  L: { x: -20, z: 41 },                     // donde quedó tirada
  linea34(tl, t3) {
    const S = this.S, L = this.L, sube = { y: 0 };
    const pos = (x, y, z) => new V3(x, y, z);
    // ---------- PARTE 3: primera persona, como el despertar
    tl.call(() => {
      this.fase = 3; this.fp = true; this.niebla = 1; this.tirada = 0; this.aire = false;
      if (this.cielo) this.cielo.position.set(0, 0, 0);       // el lobby vuelve a su lugar (la niebla lo tapa)
      Object.assign(S, { abre: 0, blur: 8, alto: 0.32, roll: 0.5, brazo: 0, soba: 0, arriba: 0 });
      this.pos.set(L.x, 0, L.z); this.yaw = Math.PI / 2;
      this.mira.set(L.x + 0.8, 6, L.z + 0.3); this.sigue = null;
      this.toma = this.tomas.ojos; this.parpados(true);
      this.armarRescate();
    }, null, t3);
    // Abre los ojos: 20 %, cierra, 50 %, parpadea y abre del todo; la vista se aclara
    tl.to(S, { abre: 0.2, duration: 0.9, ease: 'power2.out' }, t3 + 0.5)
      .to(S, { abre: 0, duration: 0.45, ease: 'power2.in' })
      .to(S, { abre: 0.5, duration: 0.9, ease: 'power2.out' }, '+=0.35')
      .to(S, { abre: 0.08, duration: 0.11 }, '+=0.25')
      .to(S, { abre: 0.55, duration: 0.13 })
      .to(S, { abre: 0.05, duration: 0.1 })
      .to(S, { abre: 1, duration: 0.9, ease: 'power3.out' });
    tl.to(S, { blur: 0.6, duration: 4.4, ease: 'power1.in' }, t3 + 0.3);
    // Se levanta (con quejidito) mirando al frente
    tl.call(() => this.quejido(), null, t3 + 4.4);
    tl.to(S, { alto: 1.62, roll: 0, duration: 2.4, ease: 'power2.inOut' }, t3 + 4.4);
    tl.to(this.mira, { x: L.x + 8, y: 1.3, z: L.z - 0.4, duration: 2.4, ease: 'sine.inOut' }, t3 + 4.4);
    // Se soba la cabeza: su mano entra a la pantalla
    tl.to(S, { brazo: 1, duration: 0.6, ease: 'power2.out' }, t3 + 7.0);
    tl.to(S, { soba: 1, duration: 0.3 }, t3 + 7.5);
    tl.to(this.mira, { y: 0.9, duration: 0.8, ease: 'sine.inOut', yoyo: true, repeat: 1 }, t3 + 7.4);
    tl.to(S, { soba: 0, duration: 0.3 }, t3 + 9.0);
    tl.to(S, { brazo: 0, blur: 0, duration: 0.6, ease: 'power2.in' }, t3 + 9.2);
    // Todo nublado... y unos faros que se acercan
    const cam = { x: 46 };
    tl.call(() => { this.motor = 0.5; }, null, t3 + 10.2);
    tl.to(cam, { x: -9.5, duration: 5.6, ease: 'power2.out', onUpdate: () => { if (this.troca) this.troca.position.x = cam.x; this.motor = 0.35 + (cam.x - -9.5) / 55 * 0.65; } }, t3 + 10.2);
    tl.call(() => { this.motor = 0; this.son('pickup-freno', { vol: 0.7, pos: this.troca && this.troca.getWorldPosition(new V3()), lejos: 50 }, () => Sfx.noise(0.5, 0.12, 0, 1800, 'bandpass')); }, null, t3 + 15.9);
    // Se bajan los dos gatos y van directo a las escaleras; ella los sigue con la mirada
    tl.call(() => {
      const tp = this.troca && this.troca.getWorldPosition(new V3());
      this.son('pickup-puerta', { vol: 0.75, pos: tp, lejos: 45 }, () => Sfx.pop());
      setTimeout(() => this.activa && this.son('pickup-puerta', { vol: 0.65, pos: tp, lejos: 45, rate: 1.08 }, () => Sfx.pop()), 380);
      this.bajanGatos();
    }, null, t3 + 16.6);
    tl.call(() => { this.sigue = () => this.medioGatos(); this.caminanGatos(); }, null, t3 + 17.0);
    tl.call(() => this.trabajan(), null, t3 + 21.5);

    // ---------- PARTE 4: el rescate
    const t4 = t3 + 25.5, H = { x: 42, y: 26, z: L.z };
    tl.call(() => { this.rotorVol = 0; if (this.heli) { this.heli.visible = true; this.heli.position.set(H.x, H.y, H.z); } this.sigue = () => this.heli.position.clone().add(pos(0, -0.4, 0)); }, null, t4);
    tl.to(this, { rotorVol: 1, duration: 4, ease: 'power1.in' }, t4);
    tl.to(this, { lejos: 24, duration: 5, ease: 'power1.inOut' }, t4 + 2);                 // el aire de las hélices empieza a abrir la niebla
    tl.to(H, { x: L.x, y: 10.2, z: L.z + 0.2, duration: 5, ease: 'power2.out', onUpdate: () => this.heli && this.heli.position.set(H.x, H.y, H.z) }, t4);
    // Baja el cable hasta ella (solo se ve el cable)
    const cab = { L: 0.4 };
    tl.call(() => { this.sigue = () => this.ganchoMundo().add(pos(0, -0.3, 0)); }, null, t4 + 4.8);
    tl.to(cab, { L: 6.9, duration: 2.2, ease: 'power1.inOut', onUpdate: () => this.heli && this.heli.userData.cable(cab.L) }, t4 + 5.0);
    tl.to(S, { brazo: 1, arriba: 1, duration: 0.5, ease: 'power2.out' }, t4 + 7.1);
    tl.call(() => { this.son('cable-gancho', { vol: 0.8 }, () => Sfx.hit()); this.colgada = true; }, null, t4 + 7.6);
    // La levanta: el helicóptero sube y el cable se acorta
    tl.to(H, { y: 37, duration: 9, ease: 'power1.inOut', onUpdate: () => this.heli && this.heli.position.set(H.x, H.y, H.z) }, t4 + 7.8);
    tl.to(cab, { L: 3.4, duration: 4, ease: 'power1.inOut', onUpdate: () => this.heli && this.heli.userData.cable(cab.L) }, t4 + 7.8);
    tl.to(S, { brazo: 0, duration: 0.5 }, t4 + 9.6);
    // Mira hacia atrás: los gatos ponen el letrero y siguen trabajando
    tl.call(() => { this.sigue = () => this.medioGatos().add(pos(0, -0.3, 0)); }, null, t4 + 9.6);
    tl.call(() => this.ponenLetrero(), null, t4 + 10.2);
    // Las hélices se llevan la niebla
    tl.call(() => this.son('whoosh-grande', { vol: 1, rate: 0.75, varia: 0 }, () => Sfx.whoosh()), null, t4 + 12);
    tl.to(this, { niebla: 0, duration: 4.5, ease: 'power1.inOut' }, t4 + 12);
    // Toma bonita desde arriba con todo el mundo
    tl.call(() => { this.fp = false; this.parpados(false); this.toma = this.tomas.aerea; S.a = 0; }, null, t4 + 16.2);
    tl.to(S, { a: 1, duration: 6, ease: 'sine.inOut' }, t4 + 16.2);
    // Vuela al lobby y la deja junto al cofre
    const ang = { r: -Math.PI / 2 };
    tl.call(() => { this.toma = this.tomas.vuelo; }, null, t4 + 22.2);
    tl.to(ang, { r: Math.atan2(0 - L.x, 4.5 - L.z), duration: 1.5, ease: 'sine.inOut', onUpdate: () => this.heli && (this.heli.rotation.y = ang.r) }, t4 + 22.2);
    tl.to(H, { x: 0, y: 13.6, z: 4.5, duration: 6, ease: 'power2.inOut', onUpdate: () => this.heli && this.heli.position.set(H.x, H.y, H.z) }, t4 + 22.4);
    tl.call(() => { this.toma = this.tomas.bajada; }, null, t4 + 28.4);
    tl.to(cab, { L: 10.5, duration: 2.6, ease: 'power1.inOut', onUpdate: () => this.heli && this.heli.userData.cable(cab.L) }, t4 + 28.4);
    tl.call(() => { this.colgada = false; this.pos.set(0, 0.2, 4.5); this.yaw = Math.PI; Sfx.pop(); }, null, t4 + 31.0);
    tl.to(sube, { y: 1, duration: 0.01 }, t4 + 32.2);
  },
  // Camioneta, gatos y helicóptero (todo listo desde el principio de la Parte 3)
  armarRescate() {
    const g = this.grp;
    this.troca = GatoRugby.camioneta(); this.troca.position.set(46, 0, 38.4); this.troca.rotation.y = -Math.PI / 2; g.add(this.troca);
    this.troca.traverse(o => { if (o.material && o.material.fog === false) o.userData.caidaLuz = true; });
    this.heli = GatoRugby.helicoptero(true); this.heli.visible = false; this.heli.rotation.y = -Math.PI / 2; g.add(this.heli);
    this.cgatos = [];
    if (GatoRugby.plantilla) ['martillo', 'caja'].forEach(tipo => {
      const c = GatoRugby.crear(tipo); c.visible = false; g.add(c); this.cgatos.push({ g: c, acc: 'herr' });
    });
    // Sus brazos de verdad para la primera persona: una copia de su modelo donde solo se ven los brazos,
    // puesta con los ojos en la cámara. Así siempre salen de sus hombros.
    if (Avatar3D.ready && Avatar3D.rigged) {
      const b = this.brazo = new THREE.Group(), m = this.brazoM = Avatar3D.make(); b.add(m);
      m.traverse(o => { if (!o.isMesh) return; let q = o.parent, si = false; while (q && q !== m) { if (/^arm/.test(q.name)) si = true; q = q.parent; } o.visible = si; o.frustumCulled = false; });
      b.visible = false; g.add(b);
    }
    // Lo que no le hace caso a la niebla (cielo, sol, estrellas): se esconde mientras está nublado
    this.sinNiebla = [];
    G.scene.traverse(o => { if (o.material && o.material.fog === false && !o.userData.caidaLuz) this.sinNiebla.push([o, o.visible]); });
  },
  bajanGatos() {
    const t = this.troca.position;
    this.cgatos.forEach((q, i) => { q.g.visible = true; q.g.position.set(t.x - 0.4, 0, t.z + (i ? -1.4 : 1.4)); q.g.rotation.y = -Math.PI / 2; });
  },
  caminanGatos() {
    const dest = [new V3(-18.7, 0, 44.4), new V3(-21.4, 0, 44.9)];
    this.cgatos.forEach((q, i) => GatoRugby.caminar(q.g, dest[i], 2.3, () => { q.g.rotation.y = Math.atan2(-20.2 - dest[i].x, 47 - dest[i].z); }));
  },
  trabajan() {
    const [m, c] = this.cgatos; if (!m) return;
    m.acc = 'martilla';
    if (c) {
      c.acc = 'agacha';
      gsap.delayedCall(0.5, () => { if (this.activa) GatoRugby.soltarCaja(c.g, this.grp); });
      gsap.delayedCall(1.1, () => { if (this.activa) { GatoRugby.darLlave(c.g); c.acc = 'llave'; } });
    }
  },
  ponenLetrero() {
    const l = this.letrero = GatoRugby.letrero(); l.position.set(-17.4, 0, 42.6); l.rotation.set(-Math.PI / 2, Math.PI / 2 + 0.4, 0); this.grp.add(l);
    gsap.to(l.rotation, { x: 0, duration: 0.9, ease: 'back.out(2)' });
    this.nube(l.position.clone().add(new V3(0, 0.3, 0)), 0.8, 5);
    const m = this.cgatos[0]; if (m) { m.acc = 'agacha'; gsap.delayedCall(1.3, () => { if (this.activa) m.acc = 'martilla'; }); }
  },
  medioGatos() {
    const v = new V3(), n = this.cgatos.length;
    if (!n) return new V3(-20, 0.6, 45);
    this.cgatos.forEach(q => v.add(q.g.position)); return v.divideScalar(n).add(new V3(0, 0.6, 0));
  },
  ganchoMundo() { const h = this.heli.userData.gancho; h.updateMatrixWorld(true); return new V3().setFromMatrixPosition(h.matrixWorld); },
  // Al despertar: una respiración suave de verdad (si no ha cargado, silencio)
  quejido() { this.son('respira', { vol: 0.55, varia: 0 }); },
  // Toca un sonido de verdad; si todavía no ha llegado, el sintetizado de antes (o nada)
  son(n, o, viejo) { if (!(typeof Sonido !== 'undefined' && Sonido.fx(n, o)) && viejo) viejo(); },
  parpados(on) {
    ['#caida-pa', '#caida-pb'].forEach(id => { const e = $(id); if (e) e.style.display = on ? 'block' : 'none'; });
    if (!on) $('#game').style.filter = '';
  },
  pintaOjos() {
    const S = this.S, a = $('#caida-pa'), b = $('#caida-pb');
    if (!a || a.style.display !== 'block') return;
    const arco = S.abre * 32, sube = (S.abre * 0.9 + Math.pow(S.abre, 4) * 0.22) * 100;
    a.style.transform = `translateY(${-sube}%)`; b.style.transform = `translateY(${sube}%)`;
    a.style.background = `radial-gradient(ellipse 72% ${arco}% at 50% 100%, transparent 80%, #000 100%)`;
    b.style.background = `radial-gradient(ellipse 72% ${arco}% at 50% 0%, transparent 80%, #000 100%)`;
    $('#game').style.filter = S.blur > 0.05 ? `blur(${S.blur.toFixed(2)}px)` : '';
  },

  /* ----------------------------------------------------------- tomas */
  // Cada toma recibe la cámara, la posición de ella (pos) y el estado S
  tomas: {
    portal(cam, P, S) {
      // Detrás de ella, abajito, viendo el portal; se acerca despacio
      cam.position.set(lerp(-2.4, -1.1, S.a), lerp(1.5, 2.3, S.a), lerp(0.6, 2.0, S.a));
      cam.lookAt(0, lerp(2.8, 3.1, S.a), 17);
    },
    lado(cam, P) { cam.position.set(P.x + 5.6, P.y + 1.8, P.z - 1.2); cam.lookAt(P.x, P.y + 1.1, P.z + 0.6); },
    temblor(cam, P) { cam.position.set(P.x + 2.9, P.y + 1.15, P.z + 3.4); cam.lookAt(P.x, P.y + 0.55, P.z - 0.2); },
    hoyo(cam) { const B = Caida.B; cam.position.set(B.x + 1.8, 7.2, B.z - 2.6); cam.lookAt(B.x, -1, B.z); },
    caidaLado(cam, P) { cam.position.set(P.x + 6, P.y + 1, P.z + 2); cam.lookAt(P.x, P.y + 0.6, P.z); },
    desdeAbajo(cam, P) { cam.position.set(P.x + 7, P.y - 7, P.z + 3.5); cam.lookAt(P.x, P.y + 0.8, P.z); },
    lenta(cam, P, S) {
      // Gira alrededor de ella por fuera de las escaleras (nunca se mete entre los escalones)
      const a = lerp(-0.45, 0.85, S.a), r = 6.6, z = P.z + Math.sin(a) * r;
      cam.position.set(P.x + Math.cos(a) * r, Math.max(P.y - 0.4, Caida.yAt(z) + 1.4), z); cam.lookAt(P.x, P.y + 0.7, P.z);
    },
    impacto(cam, P) { cam.position.set(-6.5, 9.5, 32); cam.lookAt(-20, Math.max(3, P.y + 1), 41); },
    amplia(cam, P, S) {
      cam.position.set(lerp(-1, 2.5, S.a), lerp(19, 23, S.a), lerp(22, 19, S.a));
      cam.lookAt(-20, lerp(6, 4, S.a), 41);
    },
    // Primera persona: desde sus ojos hacia donde mira (Caida.mira)
    ojos(cam, P, S) {
      cam.position.set(P.x, P.y + S.alto, P.z); cam.lookAt(Caida.mira); cam.rotateZ(S.roll);
    },
    // Toma bonita desde arriba: se ve todo el mundo mientras el helicóptero sube
    aerea(cam, P, S) {
      const H = Caida.heli.position, a = lerp(0.2, 1.4, S.a), r = 24;
      cam.position.set(H.x + Math.cos(a) * r, H.y + 13, H.z + Math.sin(a) * r);
      cam.lookAt(lerp(H.x, -4, 0.55), lerp(H.y, 0, 0.55), lerp(H.z, 18, 0.55));
    },
    vuelo(cam, P) { cam.position.set(P.x + 8, P.y + 4.5, P.z + 9); cam.lookAt(P.x, P.y + 1.5, P.z); },
    bajada(cam, P) { cam.position.set(4.5, 5, 13.5); cam.lookAt(P.x, P.y + 1.2, P.z); },
    // Al final: de arriba del lobby baja a la tercera persona de siempre
    regreso(cam, P, S) {
      const c = G.cam, tp = new V3(), m2 = new V3(); c.ty = P.y + (c.head || 1.5); G.tercera(tp, m2);
      const alto = new V3(P.x + 3, 15, P.z - 12);
      cam.position.lerpVectors(alto, tp, S.a);
      const m1 = new V3(0, 1, 0); cam.lookAt(m1.lerp(m2, S.a));
    }
  },
  camara(cam) {
    const S = this.S;
    if (this.sigue && this.fp) this.mira.lerp(this.sigue(), 1 - Math.exp(-(this._dt || 0.016) * 4.2));     // la mirada sigue a algo (gatos, helicóptero, cable)
    this.toma(cam, this.pos, S);
    if (S.shake > 0.001) { const k = S.shake; cam.position.x += (Math.random() - 0.5) * k; cam.position.y += (Math.random() - 0.5) * k; cam.position.z += (Math.random() - 0.5) * k; }
    $('#caida-flash').style.opacity = S.flash.toFixed(3);
    if (this.fase >= 3) { this.pintaOjos(); this.ponerBrazo(cam); this.ponerNiebla(); }
  },
  // Niebla espesa (se pone después del clima de cada cuadro, para que mande ella)
  ponerNiebla() {
    const k = this.niebla || 0, sc = G.scene, gris = this._gris || (this._gris = new THREE.Color(0x9ea3ae));
    const lejos = this.lejos || 12;
    if (sc.fog) { sc.fog.color.lerp(gris, k); sc.fog.near = lerp(sc.fog.near, 1.2, k); sc.fog.far = lerp(sc.fog.far, lejos, k); }
    if (sc.background && sc.background.isColor) sc.background.lerp(gris, k);
    (this.sinNiebla || []).forEach(([o, v]) => { o.visible = k > 0.35 ? false : v; });
  },
  // Sus brazos en primera persona: una mano a la frente (sobarse) o las dos al gancho del cable
  ponerBrazo(cam) {
    const b = this.brazo, S = this.S; if (!b) return;
    b.visible = this.fp && S.brazo > 0.01; if (!b.visible) return;
    const t = G.time, k = S.brazo, A = S.arriba || 0, w = t * 9, mez = (p, q) => p.map((v, i) => lerp(v, q[i], k));
    const gira = this._gira || (this._gira = new THREE.Quaternion().setFromAxisAngle(new V3(0, 1, 0), Math.PI));
    b.quaternion.copy(cam.quaternion).multiply(gira);
    b.position.copy(cam.position).sub(new V3(0, 1.62, 0.06).applyQuaternion(b.quaternion));
    // La mano llega a la frente (casi al borde de arriba de la pantalla) y se soba en circulitos
    const soba = [0.07 + Math.sin(w) * 0.04 * S.soba, 1.745 + Math.cos(w) * 0.022 * S.soba, 0.31 + Math.sin(w * 0.5) * 0.012 * S.soba], p = {};
    Avatar3D.alcanza(p, 'armB', mez([0.4, 0.85, 0.12], A > 0.5 ? [0.16, 1.7, 0.52] : soba), [1, -0.7, 0]);
    Avatar3D.alcanza(p, 'armA', A > 0.5 ? mez([-0.4, 0.85, 0.12], [-0.16, 1.66, 0.52]) : [-0.4, 0.8, 0], [-1, -0.7, 0]);
    Avatar3D.pose(this.brazoM, p);
  },
  // Poses de su cuerpo en tercera persona (los brazos siempre salen de los hombros y hacia afuera)
  POSES: {
    equilibrio: { id: 'equilibrio', pose: t => ({ armA: 0.3 + Math.sin(t * 11) * 0.25, armB: 0.3 - Math.sin(t * 11) * 0.25, armAz: 1.15 + Math.sin(t * 8) * 0.25, armBz: -1.15 + Math.sin(t * 8) * 0.25, armA2: 0.35, armB2: 0.35, legA: 0.25, legA2: -0.45, legB: -0.1, legB2: -0.4, head: -0.25, heady: Math.sin(t * 5) * 0.4 }) },
    cae: { id: 'cae', pose: t => {
      const f = t * 8.5, s = Math.sin;
      return { armA: 0.5 + s(f) * 0.55, armAz: 1.5 + s(f * 1.25) * 0.4, armA2: 0.45 + s(f + 1) * 0.3, armB: 0.5 + s(f + 2.4) * 0.55, armBz: -1.5 + s(f * 1.15 + 1) * 0.4, armB2: 0.45 + s(f + 3) * 0.3,
        legA: 0.5 + s(f * 0.9) * 0.55, legA2: -0.85 + s(f * 0.9 + 1) * 0.4, legB: 0.2 - s(f * 0.9) * 0.55, legB2: -0.7 - s(f * 0.9 + 1) * 0.4, head: 0.1 + s(f * 0.6) * 0.15, headz: s(f * 0.5) * 0.12 };
    } },
    // En cámara lenta estira los brazos hacia arriba, hacia el lobby del que cayó
    lenta: { id: 'lenta', pose: t => {
      const s = Math.sin; return { armA: 1.7 + s(t * 1.7) * 0.15, armAz: 0.45 + s(t * 1.3) * 0.1, armA2: 0.25, armB: 2.0 + s(t * 1.5 + 1) * 0.15, armBz: -0.5 + s(t * 1.1) * 0.1, armB2: 0.15,
        legA: 0.7 + s(t * 1.2) * 0.12, legA2: -0.9, legB: 0.25 + s(t + 1) * 0.12, legB2: -0.5, head: 0.3, headz: s(t) * 0.08 };
    } },
    tirada: { id: 'tirada', pose: t => ({ armA: 0.15, armAz: 1.0, armA2: 0.55, armB: 0.1, armBz: -1.85, armB2: 0.4, legA: 0.35, legA2: -0.75, legBz: -0.16, headz: 0.12, heady: 0.45 + Math.sin(t * 1.5) * 0.03 }) },
    cuelga: { id: 'cuelga', pose: t => {
      const s = Math.sin, p = { legA: 0.2 + s(t * 2.1) * 0.22, legA2: -0.45 + s(t * 2.1 + 1) * 0.2, legB: -0.05 - s(t * 2.1) * 0.22, legB2: -0.35 - s(t * 2.1 + 1) * 0.2, head: 0.3, heady: s(t * 0.8) * 0.2 };
      Avatar3D.alcanza(p, 'armA', [-0.06, 1.86, 0.3], [-1, -0.2, 0.2]); return Avatar3D.alcanza(p, 'armB', [0.06, 1.8, 0.3], [1, -0.2, 0.2]);
    } }
  },
  posar(g, d, n) { g.userData.forzar = n ? this.POSES[n] : null; animAvatar(g, d, this.anda, false, 8); },

  /* ------------------------------------------------- cada cuadro (dt) */
  paso(dt) {
    const p = G.player, g = p.group, S = this.S, d = dt * this.ts, t = G.time; this._dt = dt;
    p.pos.copy(this.pos); p.vel.set(0, 0, 0); p.yaw = this.yaw;
    g.position.copy(this.pos); g.rotation.set(0, this.yaw, 0);
    G.shadow.visible = this.fase === 1 && this.pos.y > -0.2; if (G.shadow.visible) { G.shadow.position.set(this.pos.x, 0.04, this.pos.z); G.shadow.scale.setScalar(1); }
    g.visible = !this.fp;
    if (this.colgada && this.heli) {
      // Colgada del gancho con las dos manos (a 1.83 m de sus pies): se mece desde el gancho, no desde los pies
      const gm = this.ganchoMundo(), y = this.yaw = this.heli.rotation.y, mec = new THREE.Euler(Math.sin(t * 1.1) * 0.09, y, Math.sin(t * 0.8) * 0.07);
      gm.y -= 0.45; this.pos.copy(gm).sub(new V3(0, 1.83, 0.3).applyEuler(mec));
      p.pos.copy(this.pos); g.position.copy(this.pos);
      this.posar(g, d, 'cuelga'); g.rotation.copy(mec);
    } else if (this.tirada) {
      // Tirada boca arriba entre los escombros, con los brazos abiertos
      this.posar(g, d, 'tirada');
      g.rotation.set(-Math.PI / 2 * this.tirada, this.yaw, 0.15 * this.tirada); g.position.y += 0.25 * this.tirada;
    } else if (this.aire) {
      // Cayendo: patalea y agita los brazos; gira alrededor de la cadera (no de los pies)
      const len = this.toma === this.tomas.lenta; this.posar(g, d, len ? 'lenta' : 'cae');
      const q = len ? 0.5 : 1;
      g.rotation.set(Math.sin(t * 1.3) * 0.5 * q, this.yaw + Math.sin(t * 0.7) * 0.4, Math.sin(t * 1.1) * 0.4 * q);
      g.position.y += 0.95; g.position.sub(new V3(0, 0.95, 0).applyEuler(g.rotation));
    } else {
      this.posar(g, d, this.temblando ? 'equilibrio' : null);
      if (this.temblando) g.rotation.z = Math.sin(t * 19) * 0.05 * (1 + S.shake * 3);
    }
    // Las mascotas que la siguen se esconden mientras cae (si no, la seguirían por el aire)
    if (this.fase >= 2) {
      if (Ep1.follower) Ep1.follower.grp.visible = false;
      if (typeof Apolo !== 'undefined' && Apolo.f) Apolo.f.g.visible = false;
    }
    // Grietas que crecen
    if (S.grieta > 0 && this.grietas[0].c.visible) this.grietas.forEach(q => {
      const k = clamp((S.grieta - q.d) / (1 - q.d), 0, 1);
      q.c.scale.z = Math.max(0.001, k); q.ramas.forEach(r => { r.scale.z = Math.max(0.001, clamp(k * 1.6 - 0.6, 0, 1)); });
    });
    // Parte 3 y 4: gatos, camioneta y helicóptero
    if (this.fase >= 3) {
      (this.cgatos || []).forEach(q => {
        if (!q.g.visible) return;
        const golpe = GatoRugby.animar(q.g, dt, q.g.userData.vel || 0, q.g.userData.vel ? 'herr' : q.acc);
        if (golpe) {
          G.sparks(GatoRugby.puntaHerr(q.g), 0xffd25a, 9, 3.2);
          const dd = q.g.position.distanceTo(this.pos);
          this.son(q.acc === 'llave' ? 'llave' : 'martillo', { vol: 0.7, pos: q.g.getWorldPosition(new V3()), lejos: 40, varia: 0.1 }, () => {
            Sfx.tone(1400 + Math.random() * 500, 0.07, 'square', Math.max(0.015, 0.07 - dd * 0.002));
            if (q.acc === 'martilla') Sfx.noise(0.06, Math.max(0.03, 0.14 - dd * 0.003), 0, 2500, 'highpass');
          });
        }
      });
      if (this.troca) {
        const x = this.troca.position.x, v = this._tx == null ? 0 : (x - this._tx) / Math.max(dt, 1e-4); this._tx = x;
        this.troca.userData.ruedas.forEach(w => { w.rotation.x -= v * dt / 0.42; });
      }
      if (this.heli && this.heli.visible) GatoRugby.girarHelices(this.heli, dt);
    }
    // Sonidos que se repiten: retumbe del temblor, viento al caer, motor y hélices (bucles de verdad que entran y salen suave;
    // mientras no han cargado, los sintetizados de antes)
    this.sonT -= dt; this.rotT = (this.rotT || 0) - dt;
    const So = typeof Sonido !== 'undefined' && Sonido.ctx ? Sonido : null, hay = n => So && So.buf[n];
    if (So) {
      So.bucle('c-heli', 'heli-loop', this.heli && this.heli.visible ? Math.min(1, this.rotorVol * 1.2) : 0, { pos: this.heli && this.heli.getWorldPosition(new V3()), lejos: 75 });
      So.bucle('c-motor', 'pickup-motor-loop', this.motor * 0.9, { pos: this.troca && this.troca.getWorldPosition(new V3()), lejos: 55, rate: 0.85 + this.motor * 0.4 });
      So.bucle('c-temblor', 'temblor-loop', this.temblando ? Math.min(1, 0.55 + S.shake * 2) : 0, { suave: 0.4 });
      So.bucle('c-viento', 'viento-caida-loop', this.viento ? 0.8 : 0, { suave: 0.5 });
      So.bucle('c-niebla', 'niebla-ambiente', this.fase >= 3 ? clamp(this.niebla, 0, 1) * 0.5 : 0, { suave: 1.5 });
    }
    if (this.rotorVol > 0.01 && this.rotT <= 0 && this.heli && !hay('heli-loop')) {
      const dd = this.heli.position.distanceTo(this.pos);
      this.rotT = 0.11; Sfx.noise(0.07, this.rotorVol * Math.max(0.06, 0.32 - dd * 0.004), 0, 150, 'lowpass');
    }
    if (this.sonT <= 0) {
      if (this.motor > 0.01) { this.sonT = 0.16; if (!hay('pickup-motor-loop')) Sfx.tone(48 + this.motor * 30, 0.18, 'sawtooth', 0.025 + this.motor * 0.04); }
      else if (this.temblando) { this.sonT = 0.22; if (!hay('temblor-loop')) Sfx.noise(0.35, 0.18 + S.shake * 0.5, 0, 110, 'lowpass'); }
      else if (this.viento) { this.sonT = 0.3; if (!hay('viento-caida-loop')) Sfx.noise(0.45, 0.1, 0, 650, 'bandpass'); }
      else this.sonT = 0.1;
    }
    this.fisica(d);
  },
  // Pedazos con gravedad que rebotan en el pasto; el polvo crece y se desvanece
  fisica(d) {
    for (let i = this.piezas.length - 1; i >= 0; i--) {
      const q = this.piezas[i]; if (q.duerme) continue;
      if (q.espera > 0) { q.espera -= d; if (q.espera > 0) continue; if (q.alSoltar) q.alSoltar(); }
      q.v.y -= 24 * d; q.o.position.addScaledVector(q.v, d);
      q.o.rotation.x += q.w.x * d; q.o.rotation.y += q.w.y * d; q.o.rotation.z += q.w.z * d;
      if (q.libre) { if (q.o.position.y < -8) { q.o.visible = false; q.duerme = true; } continue; }
      if (q.o.position.y < q.h) {
        q.o.position.y = q.h;
        if (q.v.y < -6 && Math.random() < 0.5) this.nube(q.o.position, 0.7, 1);
        q.v.y *= -0.28; q.v.x *= 0.55; q.v.z *= 0.55; q.w.multiplyScalar(0.5);
        if (Math.abs(q.v.y) < 1.2) { q.v.y = 0; if (q.v.lengthSq() < 0.3) q.duerme = true; }
      }
    }
    for (let i = this.polvo.length - 1; i >= 0; i--) {
      const q = this.polvo[i]; q.vida -= d;
      q.o.position.addScaledVector(q.v, d); q.v.multiplyScalar(Math.pow(0.4, d));
      const k = 1 - q.vida / q.max; q.o.scale.setScalar(q.r * (0.5 + k * 1.6));
      q.o.material.opacity = q.alfa * Math.sin(Math.min(1, k * 1.4) * Math.PI) ;
      if (q.vida <= 0) { this.grp.remove(q.o); q.o.material.dispose(); this.polvo.splice(i, 1); }
    }
  },
  pieza(o, v, w, o2) {
    const q = Object.assign({ o, v, w, h: 0.25, espera: 0 }, o2 || {});
    this.piezas.push(q); return q;
  },
  texPolvo() {
    if (this._tp) return this._tp;
    const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d');
    const gr = x.createRadialGradient(32, 32, 2, 32, 32, 31); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
    x.fillStyle = gr; x.fillRect(0, 0, 64, 64); const t = new THREE.CanvasTexture(c); t._keep = true; return this._tp = t;
  },
  nube(pos, r, n, col) {
    for (let i = 0; i < (n || 4); i++) {
      const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.texPolvo(), color: col || 0xcfc6c0, transparent: true, depthWrite: false, opacity: 0 }));
      s.position.set(pos.x + rand(-0.6, 0.6) * r, pos.y + rand(0, 0.5) * r, pos.z + rand(-0.6, 0.6) * r); this.grp.add(s);
      const max = rand(1.4, 2.6);
      this.polvo.push({ o: s, v: new V3(rand(-1.5, 1.5) * r, rand(0.3, 1.4) * r, rand(-1.5, 1.5) * r), vida: max, max, r: r * rand(2, 3.4), alfa: rand(0.55, 0.85) });
    }
  },

  /* ------------------------------------------------------ momentos */
  levantarTrozos() {
    // Las baldosas se sueltan: brincan un poquito y se ladean
    this.son('escombros', { vol: 0.6, rate: 1.1 }, () => Sfx.hit());
    this.trozos.forEach((m, i) => {
      m.visible = true;
      gsap.to(m.position, { y: -0.115 + 0.12 + Math.random() * 0.12, duration: 0.18, ease: 'power2.out' });
      gsap.to(m.rotation, { x: (Math.random() - 0.5) * 0.4, z: (Math.random() - 0.5) * 0.4, duration: 0.25 });
    });
    this.nube(new V3(this.B.x, 0.1, this.B.z), 0.9, 6, 0xf0dde8);
  },
  romperPiso() {
    this.son('piso-rompe', { vol: 0.9, varia: 0 }, () => { Sfx.hit(); Sfx.noise(0.9, 0.5, 0, 180, 'lowpass'); });
    this.hoyo.visible = true;
    this.trozos.forEach(m => this.pieza(m, new V3(rand(-0.6, 0.6), rand(-1, 1.5), rand(-0.6, 0.6)), new V3(rand(-4, 4), rand(-2, 2), rand(-4, 4)), { libre: true, espera: Math.random() * 0.15 }));
    this.nube(new V3(this.B.x, 0.2, this.B.z), 1.1, 8, 0xf0dde8);
  },
  lento() {
    // Cámara lenta: un "whoosh" grave y estirado
    this.son('whoosh-grande', { vol: 0.7, rate: 0.55, varia: 0 }, () => { Sfx.tone(160, 2.6, 'sine', 0.14, 0, null, 60); Sfx.noise(2.6, 0.06, 0, 300, 'lowpass'); });
  },
  impacto(zImp) {
    const T = Ep1.STAIRS, H = this.HUECO;
    this.son('impacto-fuerte', { vol: 1, varia: 0.03 }, () => { Sfx.hit(); Sfx.noise(1.6, 0.75, 0, 160, 'lowpass'); Sfx.tone(70, 1, 'sawtooth', 0.3, 0, null, 28); });
    setTimeout(() => this.son('escombros', { vol: 0.85 }, () => { Sfx.hit(); Sfx.noise(1.2, 0.5, 0, 260, 'lowpass'); }), 260);
    setTimeout(() => this.activa && this.son('escombros', { vol: 0.55, rate: 0.9 }), 900);
    this.escalones.forEach(e => {
      if (e.z < H[0] || e.z > H[1]) return;
      const dz = e.z - zImp, cerca = Math.abs(dz) < 6, k = cerca ? 1 : 0.35;
      // Los de cerca salen volando; los demás se desmoronan en cadena hacia los lados
      const espera = cerca ? 0 : (Math.abs(dz) - 6) * 0.09 + Math.random() * 0.08;
      const lado = Math.sign(dz) || 1;
      const vol = (o, h) => this.pieza(o,
        new V3(rand(-7, 7) * k, (cerca ? rand(5, 13) : rand(0, 2)), lado * rand(1, 6) * k + (cerca ? rand(-3, 3) : 0)),
        new V3(rand(-6, 6), rand(-4, 4), rand(-6, 6)).multiplyScalar(cerca ? 1 : 0.5), { h, espera });
      // El escalón se parte en 2 o 3 pedazos
      const n = cerca ? 3 : 2, w = T.w / n, base = e.m;
      base.visible = false;
      for (let i = 0; i < n; i++) {
        const tr = box(w * rand(0.85, 1), 0.5, rand(0.7, 1), base.material.color.getHex());
        tr.position.set(T.x - T.w / 2 + w * (i + 0.5), base.position.y, e.z); this.esc.add(tr);
        const q = vol(tr, 0.25); if (i === 0 && !cerca) q.alSoltar = () => { if (Math.random() < 0.3) this.son('escombros', { vol: 0.25, rate: 1.2 }, () => Sfx.noise(0.3, 0.12, 0, 300, 'lowpass')); };
      }
      e.extra.forEach(o => vol(o, 0.12));
    });
    const P = new V3(T.x, this.yAt(zImp), zImp);
    this.nube(P, 2.2, 16, 0xe8e2ee);
    for (let i = 0; i < 4; i++) setTimeout(() => this.activa && this.nube(new V3(T.x + rand(-3, 3), 0.4, zImp + rand(-10, 10)), 1.6, 6), 500 + i * 350);
    G.sparks(P.clone(), 0xffffff, 30, 9);
  },
  aterriza() {
    this.aire = false; this.tirada = 1;
    this.son('aterriza-fuerte', { vol: 0.9, rate: 0.85 }, () => { Sfx.hit(); Sfx.noise(0.8, 0.5, 0, 140, 'lowpass'); });
    this.nube(new V3(this.pos.x, 0.2, this.pos.z), 1.6, 12);
  },

  /* ----------------------------------------------------------- final */
  saltar() {
    if (!this.activa || this.cerrando) return;
    if (this.tl) { this.tl.kill(); this.tl = null; }
    this.terminar();
  },
  terminar() {
    if (!this.activa || this.cerrando) return;
    this.cerrando = true; this.tl = null;
    UI.fade(() => {
      // Queda como al final para siempre: escaleras rotas (peor) y bloqueadas; ella en el lobby
      this.marcar();
      this.parpados(false); this.fp = false; this.colgada = false; this.niebla = 0; this.motor = 0; this.rotorVol = 0; this.sigue = null;
      const p0 = G.player; if (p0) { p0.guion = null; p0.group.userData.forzar = null; }
      G.setMode('lobby', {});
      const p = G.player;
      G.teleport(0, 0.2, 4.5); p.yaw = Math.PI; G.cam.yaw = 0; G.cam.pitch = 0.38;
      G.busy = true; Input.reset();
      $('#caida-flash').style.opacity = '0';
      // La cámara baja suave a la tercera persona y se devuelven los controles
      this.pos = p.pos; this.S = { a: 0, shake: 0, flash: 0 }; this.toma = this.tomas.regreso;
      G.cam.override = cam => this.toma(cam, p.pos, this.S);
      gsap.to(this.S, { a: 1, duration: 2.4, ease: 'power2.inOut', onComplete: () => this.soltar() });
    });
  },
  soltar() {
    const c = G.cam, p = G.player;
    c.override = null; if (p) c.ty = p.pos.y + (c.head || 1.5);
    const ov = $('#caida'); ov.classList.remove('cine'); setTimeout(() => ov.classList.remove('on'), 700);
    document.body.classList.remove('cinematica');
    this.activa = false; this.cerrando = false; this.piezas = []; this.polvo = [];
    Input.reset(); G.busy = false;
    if (this.prueba) UI.toast('🎬 Fin de La caída · Panel Admin para verla otra vez', 3600);
  }
};
