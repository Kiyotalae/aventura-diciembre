'use strict';
/* =====================================================================
   🚧 CUADRILLA: los gatos rugby que se quedan para siempre "arreglando"
   las escaleras después de La caída (y nunca terminan).
   No es una animación en bucle: cada gato trabaja por su cuenta y, cuando
   ella se acerca, van pasando escenas en orden distinto cada vez:
     · escalon : el helicóptero baja un escalón, se zafa y aplasta a un gato
     · camion  : llega la pickup con escalones y los descargan
     · casi    : por fin ponen un escalón, festejan… y se cae
     · platica : discuten los planos y echan café
     · saluda  : si ella está cerquita, la voltean a ver y la saludan
   Las escenas son líneas de tiempo de GSAP; si ella se va, se quedan
   trabajando tranquilos sin gastar de más.
   ===================================================================== */
const Cuadrilla = {
  on: false, acto: null, tl: null,
  OBRA: { x: -12.3, z: 15.2 },                 // la escalerita nueva que están armando
  CAE: { x: -12.3, z: 12.9 },                  // donde se zafa el escalón

  montar(T, padre) {
    this.desmontar(); GatoRugby.limpiar(); this.escena = G.scene; this.T = T;
    const P = this.padre = new THREE.Group(); padre.add(P);
    // Las luces se crean de una vez (agregarlas después trabaría el juego un instante)
    this.foco = new THREE.PointLight(0xffd9a0, 0, 13); this.foco.position.set(-11.6, 3.2, 11.8); P.add(this.foco);
    if (typeof Campamento !== 'undefined') { Campamento.desmontar(); Campamento.luces(P); }
    GatoRugby.cargar().then(() => { if (G.scene === this.escena && this.padre === P && G.modeName === 'lobby') this.armar(); }).catch(() => { });
  },
  desmontar() {
    this.on = false; this.acto = null; if (this.tl) this.tl.kill(); this.tl = null;
    this.gatos = []; this.trozos = []; this.humo = []; this.globos = [];
  },

  /* ----------------------------------------------------------- escena */
  armar() {
    const P = this.padre, O = this.OBRA;
    this.col = [0xb9b4c6, 0xd8d2e4];
    const esc = (x, y, z, i) => { const m = box(3.2, 0.5, 1, this.col[i % 2]); m.position.set(x, y, z); P.add(m); return m; };
    // Escalerita nueva: dos escalones puestos y el hueco donde iría el tercero
    this.puestos = [esc(O.x, 0.25, O.z, 0), esc(O.x, 0.5, O.z + 1, 1)]; this.puestos[1].scale.y = 2;
    this.nuevo = esc(O.x, 1.25, O.z + 2, 0); this.nuevo.visible = false;
    [-1, 1].forEach(s => put(box(0.12, 1.7, 0.12, 0x9a6a3a), O.x + s * 1.75, 0.85, O.z + 2, P));
    const tb = put(box(3.7, 0.12, 0.12, 0xb98a55), O.x, 0.75, O.z + 2, P); tb.rotation.z = 0.04;
    // Montón de escalones que trae la pickup, tablas, caja de herramientas y mesa con planos
    this.pila = []; for (let i = 0; i < 4; i++) { const m = box(1.5, 0.28, 0.6, this.col[i % 2]); m.position.set(-17.4 + (i % 2) * 0.12, 0.15 + i * 0.29, 10.4); m.rotation.y = 0.15 - (i % 2) * 0.2; m.visible = i < 2; P.add(m); this.pila.push(m); }
    this.enPila = 2;
    for (let i = 0; i < 5; i++) { const t = GatoRugby.tabla(); t.position.set(-8.6 + (i % 2) * 0.1, 0.07 + i * 0.12, 15.6); t.rotation.y = 0.2 + (i % 2) * 0.12; P.add(t); }
    const caja = GatoRugby.caja(); caja.scale.setScalar(0.275); caja.position.set(-14.6, 0.22, 14.2); caja.rotation.y = 0.6; P.add(caja);
    const mesa = new THREE.Group(); mesa.position.set(-8.4, 0, 12.6); mesa.rotation.y = 0.25; P.add(mesa);
    put(box(1.3, 0.06, 0.8, 0xa8784a), 0, 0.62, 0, mesa); [-1, 1].forEach(a => [-1, 1].forEach(b => put(box(0.06, 0.62, 0.06, 0x7a4a21), a * 0.55, 0.31, b * 0.32, mesa)));
    const pl = GatoRugby.plano(); pl.scale.setScalar(0.62); pl.rotation.x = -Math.PI / 2; pl.position.set(-0.1, 0.66, 0); mesa.add(pl);
    [[0.48, 0xff8fab], [0.42, 0x8fd3ff]].forEach(([x, c], i) => put(new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.05, 0.12, 10), mat(c)), x, 0.71, i ? -0.22 : 0.2, mesa));
    const l = GatoRugby.letrero(); l.position.set(-15.9, 0, 11.4); l.rotation.y = Math.PI + 0.3; l.scale.setScalar(0.8); P.add(l);
    // Reflectores de obra en tripié y foquitos de precaución que parpadean
    this.haces = []; this.focos = [];
    [[-16.2, 15.6, 1.1], [-8.2, 14.2, -1.0]].forEach(([x, z, a]) => {
      const t = new THREE.Group(); t.position.set(x, 0, z); t.rotation.y = a; P.add(t);
      [0, 2.1, 4.2].forEach(r => { const p = put(new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 2.3, 6), mat(0x3a3d46)), Math.sin(r) * 0.3, 1.1, Math.cos(r) * 0.3, t); p.rotation.set(-Math.cos(r) * 0.27, 0, Math.sin(r) * 0.27); });
      put(box(0.75, 0.5, 0.2, 0xffc21a), 0, 2.35, 0, t).rotation.x = 0.35;
      const cara = new THREE.MeshBasicMaterial({ color: 0xfff3cf }); const c = put(new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.38), cara), 0, 2.31, 0.115, t); c.rotation.x = 0.35;
      const b = this.brillo(0xffe2a6, 1.3); b.position.set(0, 2.3, 0.25); t.add(b);
      const h = this.haz(1.9, 5.2, 0xffe6b0); h.position.set(0, 2.3, 0.15); h.rotation.x = 0.38; t.add(h);
      this.focos.push({ cara, b, h });
    });
    this.conos = [];
    [[-16.6, 9.4], [-8.4, 10.9], [-13.9, 9.6], [-10.6, 9.7]].forEach(([x, z], i) => {
      put(box(0.5, 0.06, 0.5, 0xff6a00), x, 0.03, z, P); put(cone(0.2, 0.6, 0xff7a1a, 12), x, 0.34, z, P); put(new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.14, 0.1, 12), mat(0xffffff)), x, 0.4, z, P);
      const b = this.brillo(0xff9a3a, 1); b.position.set(x, 0.72, z); P.add(b); this.conos.push({ b, f: i * 1.7 });
    });

    // La cuadrilla: cada quien con su puesto y sus mañas
    const mk = (id, tipo, x, z, ry, mañas) => {
      const g = GatoRugby.crear(tipo); if (!g) return null;
      g.position.set(x, 0, z); g.rotation.y = ry; P.add(g);
      return this[id] = { id, g, casa: { x, z, ry }, ry, acc: mañas[0], mañas, t: 2 + Math.random() * 4, vel: 0, libre: true, px: x, pz: z };
    };
    this.gatos = [
      mk('martin', 'martillo', -14.5, 15.3, Math.PI / 2, ['martilla', 'martilla', 'rasca', 'mira', 'planos']),
      mk('tuerca', 'llave', -10.1, 16.0, -Math.PI / 2, ['llave', 'llave', 'rasca', 'mira']),
      mk('faro', 'lampara', -14.9, 12.0, 1.1, ['senala', 'mira', 'habla', 'senala']),
      mk('chispa', 'nada', -9.2, 14.2, -2.4, ['planos', 'rasca', 'cafe', 'mira'])
    ].filter(Boolean);
    if (this.gatos.length < 4) return;

    // Helicóptero con un escalón colgado, y la pickup (escondida hasta que llegue)
    const h = this.heli = GatoRugby.helicoptero(true); h.position.set(-8, 24, 34); P.add(h);
    this.bloque = box(3.2, 0.5, 1, this.col[0]); this.bloque.position.y = -0.72; h.userData.gancho.add(this.bloque);
    [-1, 1].forEach(s => { const c = put(new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.75, 5), mat(0x2a2a2e)), s * 0.5, 0.55, 0, this.bloque); c.rotation.z = s * 0.95; });
    this.H = { cab: 8, vuela: true, mec: 1 }; this.heliT = Math.random() * 9;
    // Haz de la linterna que sigue al escalón
    this.luz = this.haz(1.5, 1, 0xfff0c0); P.add(this.luz); this.luz.material.opacity = 0;
    this.troca = GatoRugby.camioneta(); this.troca.position.set(-80, 0, 8.4); this.troca.rotation.y = Math.PI / 2; this.troca.visible = false; P.add(this.troca); this.trocaV = 0;
    this.carga = []; for (let i = 0; i < 2; i++) { const m = box(1.5, 0.28, 0.6, this.col[i]); m.position.set(0, 1.4 + i * 0.3, -1.15); this.troca.add(m); this.carga.push(m); }
    this.espera = 2.5; this.primera = true; this.bolsa = []; this.saludoT = 6; this.rotT = 0;
    if (GuatemalaWorldSync.sombras) P.traverse(o => { if (o.isMesh && !o.material.transparent) o.castShadow = true; });
    this.on = true;
    if (typeof Campamento !== 'undefined') Campamento.armar(P);
  },
  brillo(color, s) { const b = new THREE.Sprite(new THREE.SpriteMaterial({ map: GatoRugby.texBrillo(), color, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); b.scale.setScalar(s); return b; },
  // Cono de luz: la punta en el origen, se abre hacia +Z
  haz(r, l, color) {
    const g = new THREE.ConeGeometry(r, l, 20, 1, true); g.translate(0, -l / 2, 0); g.rotateX(-Math.PI / 2);
    return new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.08, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending }));
  },

  /* ---------------------------------------------------------- sonidos */
  // Todo suena según qué tan cerca esté ella
  son(n, p) {
    if (!G.player) return; const d = G.player.pos.distanceTo(p), v = Math.pow(clamp(1 - d / 34, 0, 1), 1.5); if (v < 0.02) return;
    // Sonido de verdad (con volumen por distancia y de qué lado viene); si todavía no carga, el sintetizado
    const REAL = { martillo: ['martillo', 0.75], llave: ['llave', 0.6], golpe: ['impacto-fuerte', 0.75], cascajo: ['escombros', 0.55], miau: ['miau', 0.6],
      maullon: ['miau-dolor', 0.85], claxon: ['pickup-claxon', 0.6], cruje: ['crujido', 0.7], tabla: ['tabla', 0.6], zafa: ['cable-gancho', 0.6],
      freno: ['pickup-freno', 0.55], puerta: ['pickup-puerta', 0.6] }[n];
    if (REAL && typeof Sonido !== 'undefined' && Sonido.fx(REAL[0], { vol: REAL[1], pos: p, lejos: 40, varia: 0.1, rate: n === 'zafa' ? 1.4 : n === 'miau' ? 1.1 : 1 })) return;
    const r = 0.92 + Math.random() * 0.16;
    if (n === 'martillo') { Sfx.tone(900 * r, 0.05, 'square', 0.05 * v); Sfx.noise(0.06, 0.2 * v, 0, 1900 * r, 'bandpass'); }
    else if (n === 'llave') { Sfx.tone(1700 * r, 0.04, 'square', 0.03 * v); Sfx.tone(2300 * r, 0.05, 'triangle', 0.04 * v); }
    else if (n === 'golpe') { Sfx.tone(85 * r, 0.45, 'sine', 0.6 * v, 0, null, 32); Sfx.noise(0.5, 0.6 * v, 0, 420, 'lowpass'); }
    else if (n === 'cascajo') { for (let i = 0; i < 5; i++) Sfx.noise(0.12, 0.2 * v * Math.random(), Sfx.now() + i * 0.09, 900 + Math.random() * 900, 'bandpass'); }
    else if (n === 'miau') { const t = Sfx.now(); Sfx.tone(600 * r, 0.22, 'triangle', 0.14 * v, t, null, 930 * r); Sfx.tone(930 * r, 0.28, 'triangle', 0.1 * v, t + 0.2, null, 500 * r); }
    else if (n === 'maullon') { const t = Sfx.now(); Sfx.tone(980 * r, 0.16, 'sawtooth', 0.07 * v, t, null, 1500); Sfx.tone(1400, 0.6, 'triangle', 0.14 * v, t + 0.12, null, 380); }
    else if (n === 'bip') Sfx.tone(1250, 0.22, 'square', 0.035 * v);
    else if (n === 'claxon') { const t = Sfx.now();[0, 0.22].forEach(o => { Sfx.tone(415, 0.15, 'square', 0.07 * v, t + o); Sfx.tone(523, 0.15, 'square', 0.06 * v, t + o); }); }
    else if (n === 'cruje') Sfx.tone(130 * r, 0.6, 'sawtooth', 0.07 * v, 0, null, 72);
    else if (n === 'zafa') { Sfx.tone(1900, 0.12, 'sawtooth', 0.06 * v, 0, null, 500); Sfx.noise(0.1, 0.15 * v, 0, 3000, 'highpass'); }
    else if (n === 'tabla') Sfx.noise(0.08, 0.22 * v, 0, 700 * r, 'bandpass');
    else if (n === 'resorte') Sfx.tone(170, 0.4, 'sine', 0.22 * v, 0, null, 620);
  },

  /* -------------------------------------------------------- utilerías */
  globo(q, ch, secs) {
    const s = G.emojiSprite(ch, 0.01); this.padre.add(s);
    this.globos.push({ s, q, t: 0, d: secs || 1.6 });
  },
  polvo(x, y, z, n, r) {
    for (let i = 0; i < n; i++) {
      const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: Caida.texPolvo(), color: 0xd8cfc6, transparent: true, depthWrite: false, opacity: 0 }));
      s.position.set(x + rand(-0.5, 0.5) * r, y + rand(0, 0.3), z + rand(-0.5, 0.5) * r); this.padre.add(s);
      const m = rand(0.9, 1.7), a = Math.random() * 6.3; this.humo.push({ s, t: 0, m, r: r * rand(0.8, 1.5), v: new V3(Math.cos(a) * r, rand(0.3, 1.1), Math.sin(a) * r) });
    }
  },
  // El escalón se hace pedazos que rebotan en el piso
  romper(x, y, z, fuerza) {
    for (let i = 0; i < 9; i++) {
      const m = box(rand(0.3, 0.9), rand(0.2, 0.45), rand(0.3, 0.6), this.col[i % 2]); m.position.set(x + rand(-1.3, 1.3), y + rand(0, 0.3), z + rand(-0.3, 0.3)); m.castShadow = true; this.padre.add(m);
      const a = Math.random() * 6.3, f = fuerza * rand(0.4, 1);
      this.trozos.push({ m, v: new V3(Math.cos(a) * f, rand(1.5, 4.5), Math.sin(a) * f), w: new V3(rand(-8, 8), rand(-5, 5), rand(-8, 8)), h: 0.14, vida: 9 + Math.random() * 2 });
    }
    this.polvo(x, 0.15, z, 12, 1.6); G.sparks(new V3(x, y + 0.2, z), 0xfff0d0, 10, 4);
    const d = G.player.pos.distanceTo(new V3(x, 0, z)); if (d < 22 && !G.cam.override) G.cam.sacude = 0.16 * (1 - d / 22);
    this.son('golpe', new V3(x, 0, z)); this.son('cascajo', new V3(x, 0, z));
  },
  mirar(q, x, z) { q.ry = Math.atan2(x - q.g.position.x, z - q.g.position.z); },

  /* ------------------------------------------- armado de las escenas */
  // Cada ayudante agrega un pedacito a la línea de tiempo y regresa el segundo en que termina
  hace(tl, t, q, acc, emoji, secs) { tl.call(() => { q.acc = acc; if (emoji) this.globo(q, emoji, secs); }, null, t); return t; },
  voltea(tl, t, q, x, z) { tl.call(() => this.mirar(q, x, z), null, t); },
  ir(tl, t, q, x, z, vel, acc) {
    const d = Math.hypot(x - q.px, z - q.pz), s = Math.max(0.15, d / vel);
    tl.call(() => { this.mirar(q, x, z); q.vel = vel; q.acc = acc || 'herr'; }, null, t);
    tl.to(q.g.position, { x, z, duration: s, ease: 'none' }, t);
    tl.call(() => { q.vel = 0; }, null, t + s - 0.02);
    q.px = x; q.pz = z; return t + s;
  },
  volver(tl, t, q) {
    const c = q.casa, fin = this.ir(tl, t, q, c.x, c.z, 1.9);
    tl.call(() => { q.ry = c.ry; q.acc = q.mañas[0]; q.t = 3 + Math.random() * 4; }, null, fin); return fin;
  },
  heliA(tl, t, x, y, z, s, ease) { tl.to(this.heli.position, { x, y, z, duration: s, ease: ease || 'sine.inOut' }, t); return t + s; },
  empezar(n) {
    this.acto = n; this.ultimo = n;
    this.gatos.forEach(q => { q.libre = false; q.vel = 0; gsap.killTweensOf(q.g.position); q.px = q.g.position.x; q.pz = q.g.position.z; });
    const tl = this.tl = gsap.timeline({ onComplete: () => this.acabar() });
    this['acto_' + n](tl);
  },
  acabar() {
    this.acto = null; this.tl = null; this.H.vuela = true; this.espera = 5 + Math.random() * 5;
    this.heliT = null;
    this.gatos.forEach(q => { q.libre = true; q.vel = 0; q.t = 2 + Math.random() * 3; });
  },

  // 1) El escalón se zafa y le cae al que iba pasando
  acto_escalon(tl) {
    const { martin: M, tuerca: T, faro: F, chispa: C } = this, K = this.CAE, H = this.H;
    H.vuela = false;
    tl.call(() => { this.bloque.visible = true; }, null, 0);
    let t = this.heliA(tl, 0.2, K.x, 12.6, K.z, 4.6);
    tl.to(H, { cab: 4.5, duration: 4 }, 0.4);
    // Faro lo alumbra y le va haciendo señas; los demás voltean
    this.ir(tl, 0.2, F, -15.1, 11.6, 1.6); this.voltea(tl, 1.4, F, K.x, K.z); this.hace(tl, 1.5, F, 'senala', '🔦', 1.8);
    this.voltea(tl, 3.2, M, K.x, K.z); this.hace(tl, 3.2, M, 'mira');
    // Chispa va por una tabla y pasa justo por debajo, cantando
    this.ir(tl, 1.0, C, -8.2, 14.6, 1.5); this.hace(tl, 2.2, C, 'agacha');
    const antes = this.ir(tl, 3.0, C, -8.0, K.z, 1.2, 'tabla');
    tl.to(H, { cab: 8.1, duration: 4.4, ease: 'sine.inOut' }, t);                        // baja despacito
    this.hace(tl, t + 1.2, F, 'senala', '👇', 1.5);
    const llega = this.ir(tl, Math.max(antes, t + 0.6), C, K.x, K.z, 1.05, 'tabla'); tl.call(() => this.globo(C, '🎵', 1.6), null, t + 1.2); tl.call(() => this.globo(C, '🎶', 1.6), null, t + 3);
    // Truena el cable
    const z = Math.max(llega, t + 4.5);
    tl.call(() => { this.son('zafa', this.heli.position); H.mec = 3; }, null, z - 0.55);
    this.hace(tl, z - 0.4, F, 'grita', '❗', 1.3); this.hace(tl, z - 0.35, M, 'grita', '🙀', 1.5); this.voltea(tl, z - 0.4, T, K.x, K.z); this.hace(tl, z - 0.3, T, 'grita', '❗', 1.2);
    this.hace(tl, z, C, 'mira', '❓', 0.7);
    const b = { y: 0 }, caja = this.cayendo || (this.cayendo = box(3.2, 0.5, 1, this.col[0])); caja.visible = false; this.padre.add(caja);
    tl.call(() => { this.bloque.getWorldPosition(caja.position); caja.rotation.set(0, this.heli.rotation.y, 0.1); caja.visible = true; this.bloque.visible = false; b.y = caja.position.y; }, null, z + 0.25);
    tl.to(b, { y: 0.75, duration: 0.36, ease: 'power2.in', onStart: () => { b.y = caja.position.y; }, onUpdate: () => { caja.position.y = b.y; } }, z + 0.27);
    tl.to(H, { cab: 5, duration: 0.5, ease: 'elastic.out(1,0.35)' }, z + 0.27); this.heliA(tl, z + 0.3, K.x + 1.2, 14.8, K.z + 1.5, 1.3, 'power2.out');
    // ¡PUM! Queda aplastado
    const p = z + 0.64;
    tl.call(() => { caja.visible = false; this.romper(K.x, 0.5, K.z, 4); this.son('maullon', C.g.position); C.acc = 'herr'; G.puff('💥', new V3(K.x, 0.9, K.z), 1, 1.6); }, null, p);
    tl.to(C.g.scale, { y: 0.16, x: 1.45, z: 1.45, duration: 0.07, ease: 'power3.out' }, p - 0.02);
    // Todos corren a verlo
    this.ir(tl, p + 1.0, M, K.x - 1.5, K.z + 0.6, 2.4); this.ir(tl, p + 1.2, T, K.x + 1.5, K.z + 0.9, 2.4);
    this.voltea(tl, p + 2.8, M, K.x, K.z); this.hace(tl, p + 2.8, M, 'rasca', '😿', 1.8); this.voltea(tl, p + 3, T, K.x, K.z); this.hace(tl, p + 3.0, T, 'grita');
    // Se despega como resorte, mareado y sobándose el chipote
    tl.to(C.g.scale, { x: 1, y: 1, z: 1, duration: 1.1, ease: 'elastic.out(1.1,0.35)' }, p + 3.6);
    tl.call(() => { this.son('resorte', C.g.position); C.acc = 'soba'; this.estrellas = { q: C, t: 4.6 }; }, null, p + 3.6);
    tl.call(() => { this.son('miau', C.g.position); this.globo(C, '😵', 2); }, null, p + 4.5);
    this.hace(tl, p + 4.4, T, 'habla', '🩹', 1.8); this.hace(tl, p + 4.8, M, 'habla', '😹', 1.8); this.hace(tl, p + 5.2, F, 'rasca');
    // Y le reclama al piloto
    tl.call(() => { this.mirar(C, this.heli.position.x, this.heli.position.z); }, null, p + 8.2); this.hace(tl, p + 8.2, C, 'puno', '😾', 2); tl.call(() => this.son('miau', C.g.position), null, p + 8.3);
    tl.call(() => { H.mec = 2; this.globo({ g: this.heli, alto: 2.2 }, '🙏', 2); }, null, p + 9.2);
    const fin = p + 11;
    this.heliA(tl, fin, 6, 22, 40, 5, 'power1.in'); tl.to(H, { cab: 8, duration: 3 }, fin);
    [M, T, F, C].forEach((q, i) => this.volver(tl, fin + i * 0.35, q));
    tl.call(() => { this.bloque.visible = true; }, null, fin + 5);                      // trae otro, como si nada
  },

  // 2) Llega la pickup con escalones nuevos
  acto_camion(tl) {
    const { martin: M, faro: F, chispa: C } = this, tr = this.troca, X = -24;
    this.enPila = this.enPila >= 4 ? 0 : this.enPila; const base = this.enPila;
    tl.call(() => { this.pila.forEach((m, i) => { m.visible = i < base; }); tr.visible = true; tr.position.x = -80; this.carga.forEach(m => { m.visible = true; }); this.motor = 1; }, null, 0);
    tl.to(tr.position, { x: X, duration: 7, ease: 'power2.out' }, 0);
    tl.call(() => this.son('claxon', tr.position), null, 4.6);
    this.hace(tl, 4.9, M, 'saluda', '🛻', 1.6); this.voltea(tl, 4.9, M, X, 8.4);
    // Faro le dice dónde parar
    this.ir(tl, 2, F, -20.2, 10.2, 2.1); this.voltea(tl, 5, F, X - 8, 8.4); this.hace(tl, 5, F, 'senala', '✋', 1.6);
    tl.call(() => this.son('freno', tr.position), null, 6.3);
    tl.call(() => { this.motor = 0.35; this.son('tabla', tr.position); }, null, 7);
    tl.call(() => this.son('puerta', tr.position), null, 7.5);
    this.ir(tl, 5.4, C, -19.4, 10.9, 2.6); this.ir(tl, 5.9, M, -18.6, 11.5, 2.6);
    let t = 8.6, fin = t;
    [C, M].forEach((q, i) => {
      const x = X - 0.4 - i * 1.2, sal = t + i * 2.2, a = this.ir(tl, sal, q, x, 10.1, 2.2);
      this.voltea(tl, a, q, x, 8.4); this.hace(tl, a, q, 'agacha');
      const m = box(1.5, 0.28, 0.6, this.col[i]); m.visible = false; m.position.set(0, 1.28, 0.02); q.g.add(m);
      tl.call(() => { this.carga[1 - i].visible = false; m.visible = true; this.son('tabla', q.g.position); }, null, a + 0.6);
      const b = this.ir(tl, a + 0.7, q, -17.4, 11.3, 1.5, 'carga');
      if (i === 0) tl.call(() => this.globo(q, '💦', 1.5), null, a + 2);
      this.voltea(tl, b, q, -17.4, 10.4); this.hace(tl, b, q, 'agacha');
      tl.call(() => { q.g.remove(m); m.geometry.dispose(); const k = this.pila[base + i]; if (k) k.visible = true; this.enPila = base + i + 1; this.son('golpe', k ? k.position : q.g.position); this.polvo(-17.4, 0.2, 10.4, 4, 0.7); }, null, b + 0.4);
      fin = Math.max(fin, b + 0.9); this.ir(tl, b + 0.6, q, -16.4 + i * 1.3, 12.2, 1.8);
    });
    this.hace(tl, fin - 2, F, 'habla', '👍', 1.5);
    // La pickup se va en reversa: bip… bip… bip…
    const s = fin + 1; tl.call(() => { this.motor = 1; this.son('claxon', tr.position); }, null, s);
    for (let i = 0; i < 6; i++) tl.call(() => this.son('bip', tr.position), null, s + 0.8 + i * 0.75);
    this.hace(tl, s + 0.6, C, 'saluda', '👋', 1.6);
    tl.to(tr.position, { x: -80, duration: 7, ease: 'power2.in' }, s + 0.5); tl.call(() => { tr.visible = false; this.motor = 0; }, null, s + 7.5);
    [M, F, C].forEach((q, i) => this.volver(tl, s + 2.4 + i * 0.4, q));
  },

  // 3) ¡Por fin lo ponen! … casi
  acto_casi(tl) {
    const { martin: M, tuerca: T, faro: F, chispa: C } = this, O = this.OBRA, H = this.H, N = this.nuevo, z3 = O.z + 2;
    H.vuela = false;
    tl.call(() => { this.bloque.visible = true; N.visible = false; N.position.set(O.x, 1.25, z3); N.rotation.set(0, 0, 0); }, null, 0);
    const t = this.heliA(tl, 0.2, O.x, 12.6, z3 - 0.2, 4.6); tl.to(H, { cab: 5, duration: 4 }, 0.4);
    this.ir(tl, 0.4, F, -15.0, 13.2, 1.6); this.voltea(tl, 1.8, F, O.x, z3); this.hace(tl, 1.8, F, 'senala', '🔦', 1.6);
    this.hace(tl, t - 1, M, 'mira'); this.hace(tl, t - 0.6, T, 'mira'); this.ir(tl, 2, C, -10.6, 13.3, 1.6); this.voltea(tl, 4, C, O.x, z3); this.hace(tl, 4, C, 'senala', '👉', 1.4);
    tl.to(H, { cab: 9.93, duration: 4.6, ease: 'sine.inOut' }, t); tl.to(H, { mec: 0.15, duration: 3 }, t + 0.6); tl.to(this.heli.rotation, { y: 0, duration: 2 }, t);
    this.hace(tl, t + 2, F, 'senala', '👌', 1.4);
    const p = t + 4.7;
    tl.call(() => { N.visible = true; this.bloque.visible = false; this.son('golpe', N.position); this.polvo(O.x, 1.0, z3, 5, 0.9); H.mec = 1; }, null, p);
    tl.to(H, { cab: 5, duration: 2, ease: 'power1.inOut' }, p + 0.4); this.heliA(tl, p + 0.6, 4, 20, 36, 6, 'power1.in');
    // A clavarlo entre todos
    this.ir(tl, p + 0.5, M, -14.5, z3, 1.8); this.voltea(tl, p + 1.9, M, O.x, z3); this.hace(tl, p + 1.9, M, 'martilla');
    this.ir(tl, p + 0.4, T, -10.1, z3, 1.8); this.voltea(tl, p + 1.4, T, O.x, z3); this.hace(tl, p + 1.4, T, 'llave');
    this.hace(tl, p + 2, F, 'mira'); this.hace(tl, p + 2, C, 'cafe', '☕', 1.6);
    // ¡Listo! A festejar
    const f = p + 7; [M, T, F, C].forEach((q, i) => this.hace(tl, f + i * 0.12, q, 'festeja', ['🎉', '😺', '🥳', '🎊'][i], 2.2));
    tl.call(() => { this.son('miau', M.g.position); G.puff('🎉', new V3(O.x, 2, z3), 5, 0.6); }, null, f); tl.call(() => this.son('miau', C.g.position), null, f + 0.5);
    // Crac…
    const c = f + 3.2;
    tl.call(() => this.son('cruje', N.position), null, c); tl.to(N.rotation, { z: 0.1, duration: 0.5, ease: 'power1.in' }, c);
    [M, T, F, C].forEach((q, i) => { this.hace(tl, c + 0.4 + i * 0.1, q, 'mira', i % 2 ? '❓' : '…', 0.9); this.voltea(tl, c + 0.4, q, O.x, z3); });
    tl.call(() => this.son('cruje', N.position), null, c + 1); tl.to(N.rotation, { x: -0.5, z: -0.16, duration: 0.6, ease: 'power2.in' }, c + 1.1); tl.to(N.position, { z: z3 - 1.3, y: 1.45, duration: 0.6, ease: 'power1.in' }, c + 1.1);
    tl.to(N.position, { z: O.z - 1.2, y: 0.4, duration: 0.4, ease: 'power2.in' }, c + 1.7); tl.to(N.rotation, { x: -2.4, duration: 0.4 }, c + 1.7);
    tl.call(() => { N.visible = false; this.romper(O.x, 0.45, O.z - 1.3, 3); this.son('maullon', F.g.position); }, null, c + 2.1);
    [M, T, F, C].forEach((q, i) => this.hace(tl, c + 1.9 + i * 0.06, q, 'grita', i % 2 ? '🙀' : '😿', 2));
    this.hace(tl, c + 5, M, 'rasca', '💭', 2); this.hace(tl, c + 5.4, T, 'rasca'); this.hace(tl, c + 5, C, 'planos', '📐', 2); this.hace(tl, c + 5.2, F, 'habla', '🤷', 2);
    [M, T, F, C].forEach((q, i) => this.volver(tl, c + 8 + i * 0.4, q));
    tl.call(() => { this.bloque.visible = true; }, null, c + 9);
  },

  // 4) Junta de planos en la mesa, con café
  acto_platica(tl) {
    const { martin: M, tuerca: T, faro: F, chispa: C } = this, mx = -8.4, mz = 12.6;
    this.ir(tl, 0, C, mx - 1.0, mz + 0.5, 1.8); this.voltea(tl, 2, C, mx, mz); this.hace(tl, 2, C, 'planos', '📐', 1.8);
    const a = this.ir(tl, 0.5, M, mx - 0.4, mz - 1.0, 1.8); this.voltea(tl, a, M, mx, mz); this.hace(tl, a, M, 'habla', '🔨', 1.8);
    const b = this.ir(tl, 1, T, mx + 0.2, mz + 1.1, 1.8); this.voltea(tl, b, T, mx, mz); this.hace(tl, b, T, 'cafe', '☕', 1.8);
    const e = Math.max(a, b);
    this.hace(tl, e + 2, C, 'habla', '❓', 1.8); this.hace(tl, e + 4, M, 'rasca', '💭', 1.8); this.hace(tl, e + 6, T, 'habla', '🐟', 2); tl.call(() => this.son('miau', T.g.position), null, e + 6);
    this.hace(tl, e + 8.2, M, 'habla', '😹', 1.8); this.hace(tl, e + 8.5, C, 'puno', '😾', 1.8);
    this.hace(tl, e + 10.6, C, 'planos', '💡', 2); this.hace(tl, e + 11, M, 'festeja', '👍', 1.4); this.hace(tl, e + 11.1, T, 'festeja'); tl.call(() => this.son('miau', C.g.position), null, e + 11);
    this.hace(tl, e + 4, F, 'rasca', '🥱', 2);
    [M, T, C].forEach((q, i) => this.volver(tl, e + 13 + i * 0.4, q));
  },

  // 5) Ella está cerquita: la saludan
  acto_saluda(tl) {
    const p = G.player.pos, cerca = this.gatos.slice().sort((a, b) => a.g.position.distanceTo(p) - b.g.position.distanceTo(p));
    cerca.forEach((q, i) => {
      if (i > 2) return; const t = i * 0.45;
      tl.call(() => { this.mirar(q, G.player.pos.x, G.player.pos.z); q.acc = 'saluda'; this.globo(q, ['👋', '💖', '😺'][i], 2); this.son('miau', q.g.position); }, null, t);
      tl.call(() => { q.ry = q.casa.ry; q.acc = q.mañas[0]; }, null, t + 3);
    });
    tl.to({}, { duration: 0.2 }, 4.2);
  },

  elegir() {
    if (this.primera) { this.primera = false; return 'escalon'; }
    if (!this.bolsa.length) { this.bolsa = ['camion', 'casi', 'platica', 'escalon'].sort(() => Math.random() - 0.5); if (this.bolsa[0] === this.ultimo) this.bolsa.push(this.bolsa.shift()); }
    return this.bolsa.shift();
  },

  /* ------------------------------------------------------ cada cuadro */
  update(dt) {
    if (!this.on || G.scene !== this.escena || Caida.activa) { if (this.tl) this.tl.pause(); if (typeof Campamento !== 'undefined') Campamento.update(dt, 0); return; }
    if (this.tl && this.tl.paused()) this.tl.resume();
    const p = G.player.pos, O = this.OBRA, dist = Math.hypot(p.x - O.x, p.z - O.z), cerca = dist < 34, t = G.time, W = GuatemalaWorldSync;
    const noche = W.s ? clamp(W.s.faroles, 0, 1) : 0;

    // Escenas: solo si ella anda por ahí (y no está en una ventana)
    this.saludoT -= dt;
    if (!this.acto && !G.busy && !Reencuentro.pendiente()) {
      this.espera -= dt;
      if (dist < 7.5 && this.saludoT <= 0 && !this.primera) { this.saludoT = 55; this.espera = Math.max(this.espera, 2); this.empezar('saluda'); }
      else if (dist < 27 && this.espera <= 0) this.empezar(this.elegir());
    }

    // Helicóptero: vuela en ochos lentos o va a donde diga la escena; el cable se columpia con el vuelo
    const h = this.heli, H = this.H, hp = h.position, ax = hp.x, az = hp.z;
    if (H.vuela) {
      if (this.heliT == null) this.heliT = 0;
      this.heliT += dt; const a = this.heliT * 0.17, k = 1 - Math.exp(-dt * 0.7);
      hp.x = lerp(hp.x, -16 + Math.sin(a) * 13, k); hp.y = lerp(hp.y, 22 + Math.sin(a * 2.3) * 1.6, k); hp.z = lerp(hp.z, 36 + Math.sin(a * 2) * 11, k);
      H.cab = lerp(H.cab, 8 + Math.sin(this.heliT * 0.5) * 1.5, k); H.mec = lerp(H.mec, 1, k);
    }
    const vx = (hp.x - ax) / Math.max(dt, 1e-3), vz = (hp.z - az) / Math.max(dt, 1e-3), v = Math.hypot(vx, vz);
    if (v > 0.7) { let d = Math.atan2(vx, vz) - h.rotation.y; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; h.rotation.y += d * Math.min(1, dt * 1.6); h.rotation.z = lerp(h.rotation.z, clamp(-d * 0.35, -0.25, 0.25), dt * 2); }
    else h.rotation.z = lerp(h.rotation.z, Math.sin(t * 1.4) * 0.03, dt * 2);
    h.rotation.x = lerp(h.rotation.x, clamp(v * 0.03, 0, 0.2), dt * 2);
    H.mec = Math.max(0.1, H.mec); if (!H.vuela && H.mec > 1) H.mec = lerp(H.mec, 1, dt * 0.7);
    h.userData.cable(H.cab); const gan = h.userData.gancho; gan.rotation.x = Math.sin(t * 1.5) * 0.07 * H.mec - h.rotation.x; gan.rotation.z = Math.sin(t * 1.1) * 0.06 * H.mec - h.rotation.z;
    if (dist < 80) GatoRugby.girarHelices(h, dt);
    // Aspas: más fuertes mientras más cerca (solo si no hay una ventana abierta)
    this.rotT -= dt;
    const So = typeof Sonido !== 'undefined' && Sonido.ctx ? Sonido : null;
    if (So && !this.cargoSon && dist < 70) { this.cargoSon = true; So.cargar('cuadrilla'); }   // sus sonidos se bajan hasta que ella se acerca
    if (So) So.bucle('cq-heli', 'heli-loop', 0.55, { pos: hp, lejos: 50 });
    if (this.rotT <= 0) { this.rotT = 0.12; const d = hp.distanceTo(p); if (d < 45 && !(So && So.buf['heli-loop'])) Sfx.noise(0.07, 0.11 * Math.pow(1 - d / 45, 1.4), 0, 170, 'lowpass'); }

    // Pickup
    if (this.troca.visible) {
      const x = this.troca.position.x, vt = (x - (this._tx == null ? x : this._tx)) / Math.max(dt, 1e-3); this._tx = x;
      this.troca.userData.ruedas.forEach(w => { w.rotation.x += vt * dt / 0.42; });
      this.motT = (this.motT || 0) - dt;
      if (So) So.bucle('cq-motor', 'pickup-motor-loop', this.motor ? 0.6 * this.motor : 0, { pos: this.troca.position, lejos: 45, rate: 0.85 + Math.min(0.5, Math.abs(vt) * 0.03) });
      if (this.motT <= 0 && this.motor && !(So && So.buf['pickup-motor-loop'])) { this.motT = 0.15; const d = this.troca.position.distanceTo(p), q = clamp(1 - d / 45, 0, 1); if (q > 0.02) Sfx.tone(46 + Math.min(40, Math.abs(vt) * 3), 0.17, 'sawtooth', 0.045 * q * this.motor); }
      if (Math.abs(vt) > 2 && Math.random() < dt * 9) this.polvo(x - Math.sign(vt) * 2, 0.15, 8.4, 1, 0.6);
    } else this._tx = null;

    if (cerca || this.acto) this.gatos.forEach(q => this.gato(q, dt, t, cerca));
    if (cerca || this.acto || this.globos.length) this.efectos(dt, t);
    if (typeof Campamento !== 'undefined') Campamento.update(dt, noche);

    // Luces: reflectores de noche, foquitos que parpadean y la linterna siguiendo al escalón
    const pr = 0.25 + noche * 0.75;
    this.foco.intensity = noche * 0.75 * (0.96 + Math.sin(t * 13) * 0.02);
    this.focos.forEach(f => { f.b.material.opacity = pr * 0.5; f.h.material.opacity = 0.006 + noche * 0.022; });
    this.conos.forEach(c => { c.b.material.opacity = Math.pow(Math.max(0, Math.sin(t * 3.4 + c.f)), 3) * (0.45 + noche * 0.55); });
    const F = this.faro, sen = F.acc === 'senala' && F.vel === 0, L = this.luz, om = (0.07 + noche * 0.16) * (sen ? 1 : 0);
    L.material.opacity = lerp(L.material.opacity, om, Math.min(1, dt * 6)); L.visible = L.material.opacity > 0.004;
    if (L.visible) {
      const a = this._a || (this._a = new V3()), b = this._b || (this._b = new V3()); F.g.userData.luz.getWorldPosition(a); this.bloque.getWorldPosition(b);
      L.position.copy(a); L.lookAt(b); L.scale.set(1, 1, clamp(a.distanceTo(b), 1, 16));
      const ab = clamp(a.distanceTo(b) / 16, 0.1, 1); L.scale.x = L.scale.y = 0.35 + ab;
    }
  },

  gato(q, dt, t, cerca) {
    const g = q.g;
    // Por su cuenta: cambia de tarea cada tanto, sin orden fijo
    if (q.libre) {
      q.t -= dt;
      if (q.t <= 0) {
        let n = q.acc; for (let i = 0; i < 6 && n === q.acc; i++) n = q.mañas[Math.floor(Math.random() * q.mañas.length)];
        q.acc = n; q.t = n === 'martilla' || n === 'llave' ? rand(5, 9) : rand(2.5, 4.5);
        if (n === 'mira') this.mirar(q, this.heli.position.x, this.heli.position.z); else if (n === 'habla') this.mirar(q, this.martin.g.position.x, this.martin.g.position.z); else q.ry = q.casa.ry;
        if (cerca && Math.random() < 0.3) this.globo(q, { martilla: '🔨', llave: '🔧', rasca: '❓', planos: '📐', mira: '🚁', cafe: '☕', senala: '🔦', habla: '💬' }[n] || '💬', 1.5);
        if (cerca && Math.random() < 0.12) this.son('miau', g.position);
      }
    }
    let d = q.ry - g.rotation.y; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI;
    g.rotation.y += d * Math.min(1, dt * 9);                                            // voltea suave
    if (!cerca) return;
    const golpe = GatoRugby.animar(g, dt, q.vel, q.acc);
    if (golpe) { this.son(q.acc === 'martilla' ? 'martillo' : 'llave', g.position); G.sparks(GatoRugby.puntaHerr(g), 0xffd25a, q.acc === 'martilla' ? 6 : 3, 2.6); }
  },

  efectos(dt, t) {
    for (let i = this.globos.length - 1; i >= 0; i--) {
      const b = this.globos[i]; b.t += dt; const k = b.t / b.d, e = Math.min(1, b.t * 6), s = 0.62 * (e < 1 ? e * (2.2 - 1.2 * e) : 1) * (k > 0.85 ? Math.max(0, (1 - k) / 0.15) : 1);
      b.s.scale.setScalar(Math.max(0.001, s)); b.s.position.copy(b.q.g.position); b.s.position.y += (b.q.alto || 1.75) + Math.sin(t * 4) * 0.04;
      if (k >= 1) { this.padre.remove(b.s); b.s.material.dispose(); this.globos.splice(i, 1); }
    }
    for (let i = this.humo.length - 1; i >= 0; i--) {
      const h = this.humo[i]; h.t += dt; const k = h.t / h.m; h.s.position.addScaledVector(h.v, dt); h.v.multiplyScalar(Math.pow(0.12, dt));
      h.s.scale.setScalar(h.r * (0.5 + k)); h.s.material.opacity = 0.55 * Math.sin(Math.min(1, k * 1.3 + 0.1) * Math.PI) * (k < 1 ? 1 : 0);
      if (k >= 1) { this.padre.remove(h.s); h.s.material.dispose(); this.humo.splice(i, 1); }
    }
    for (let i = this.trozos.length - 1; i >= 0; i--) {
      const q = this.trozos[i]; q.vida -= dt;
      if (!q.quieto) {
        q.v.y -= 17 * dt; q.m.position.addScaledVector(q.v, dt); q.m.rotation.x += q.w.x * dt; q.m.rotation.y += q.w.y * dt; q.m.rotation.z += q.w.z * dt;
        if (q.m.position.y < q.h) { q.m.position.y = q.h; if (q.v.y < -2) this.son('tabla', q.m.position); q.v.y *= -0.3; q.v.x *= 0.5; q.v.z *= 0.5; q.w.multiplyScalar(0.4); if (Math.abs(q.v.y) < 0.5) q.quieto = true; }
      }
      if (q.vida < 1) q.m.scale.setScalar(Math.max(0.01, q.vida));
      if (q.vida <= 0) { this.padre.remove(q.m); q.m.geometry.dispose(); this.trozos.splice(i, 1); }
    }
    // Estrellitas dando vueltas sobre el que quedó mareado
    const E = this.estrellas;
    if (E) {
      if (!E.s) E.s = [0, 1, 2].map(() => { const s = G.emojiSprite('⭐', 0.3); this.padre.add(s); return s; });
      E.t -= dt; const c = E.q.g.position; E.s.forEach((s, i) => { const a = t * 4 + i * 2.1; s.position.set(c.x + Math.cos(a) * 0.5, 1.42 + Math.sin(a * 2) * 0.05, c.z + Math.sin(a) * 0.5); s.material.opacity = clamp(E.t * 2, 0, 1); });
      if (E.t <= 0) { E.s.forEach(s => { this.padre.remove(s); s.material.dispose(); }); this.estrellas = null; }
    }
  }
};
