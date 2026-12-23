'use strict';
/* =====================================================================
   EPISODIO 1 (24 DIC): Lobby de parkour + 3 estaciones + cofre + reloj.
   ===================================================================== */
const DIRS = { pets: [1, 0], paint: [-1, 0], oracle: [0, -1], portal: [0, 1] };
// Punto a distancia d del centro en la dirección dada, con desplazamiento lateral s
function PT(dir, d, s) { const [dx, dz] = DIRS[dir]; s = s || 0; return { x: dx * d - dz * s, z: dz * d + dx * s }; }

const Ep1 = {
  pets: [], follower: null, petMode: false, tool: 'caress', lockMeshes: [], lid: null, lidOpen: false,
  easel: null, portalDisc: null, orb: null, rings: [], snow: null, spin: [], cdTimer: null, tramps: [],
  ISL: { pets: { d: 56.5, y: 4 }, paint: { d: 56, y: 6 }, oracle: { d: 58.5, y: 4 } },

  enter(opts) {
    const S = Save.data.ep1;
    G.newScene(0x8fd8ff);
    G.scene.fog = new THREE.Fog(0x8fd8ff, 70, 190);
    const hemi = new THREE.HemisphereLight(0xffffff, 0x88aadd, 0.95); G.scene.add(hemi);
    const sun = new THREE.DirectionalLight(0xffffff, 0.6); sun.position.set(30, 50, 20); G.scene.add(sun);
    // Cielo, luz, lluvia y faroles siguen la hora y el clima reales de Zona 18, Guatemala
    GuatemalaWorldSync.montar(G.scene, hemi, sun);
    this.puffs = []; this.bits = null; this.constel = []; this._sh = null; this.cartelRoto = null;
    this.pets = []; this.follower = null; this.petMode = false; this.lockMeshes = []; this.rings = []; this.spin = []; this.tramps = [];
    this.lidOpen = S.chestOpened; Pastel.reset(); this.mano = null; this.foco = null; this.focoT = 0; this.camK = 0;

    this.buildHub(); this.buildPaths(); this.buildPets(); this.buildPaint(); this.buildOracle(); this.buildPortal(); this.buildDecor();

    this.safe = false; this.houseRing = null;
    const home = opts.at === 'house', stairs = opts.at === 'stairs', lug = Lugares.PUERTAS[opts.at];
    if (S.chestOpened || home || stairs || lug || opts.fall) this.buildSafe();
    GuatemalaWorldSync.marcarSombras();
    if (opts.fall) {            // cae del cielo tras el Muro y aterriza en medio del lobby
      const p = G.spawnPlayer('girl', 0, 78, 5); p.vel.y = -6; this.landing = true;
    }
    else if (opts.at === 'portal31' && S.chestOpened) G.spawnPlayer('girl', 0, .2, 13).yaw = 0;
    else if (home) G.spawnPlayer('girl', this.HOUSE.x - 2.2, 0.2, this.HOUSE.z - 7.5);
    else if (stairs) G.spawnPlayer('girl', this.STAIRS.x, 0.2, this.STAIRS.z0 - 4);
    else if (lug) G.spawnPlayer('girl', lug.sx, 0.2, lug.sz).yaw = 0;   // sale del Café o del Jardín, de espaldas a la puerta
    else G.spawnPlayer('girl', 0, 0.2, 6);
    G.cam.yaw = home || stairs || lug || (opts.at === 'portal31' && S.chestOpened) ? Math.PI : 0; G.cam.pitch = 0.38; G.cam.dist = 9;
    if (S.pet) this.follower = makeFollower(S.pet, false, 2, 0, 7);
    // Evento de nieve: copos, nieve acumulada, muñecos y bolas de nieve a los animalitos
    const MN = CONFIG.MASCOTAS || {};
    Nieve.montar('lobby', () => {
      const l = this.pets.map(pt => ({ g: pt.grp, r: 0.7, alto: 0.6, nombre: (MN[pt.type] && MN[pt.type].nombre) || Nieve.NOMBRE_ANIMAL[pt.type], golpe: () => { pt.hop = 1; } }));
      if (this.follower) l.push({ g: this.follower.grp, r: 0.7, alto: 0.6, nombre: (MN[S.pet] && MN[S.pet].nombre) || 'tu mascota' });
      return l;
    }, { zona: this.safe ? 45 : 11, montones: this.safe ? 34 : 10 });
    if (Nieve.on) UI.toast('❄️ ¡Está nevando! Haz un muñeco o tira bolas de nieve', 3800);
    Sfx.setMusic('happy');
    this.refresh();
    if (opts.countdown) this.showCountdown(opts.force);
  },
  exit() { clearInterval(this.cdTimer); this.cdTimer = null; GuatemalaWorldSync.desmontar(); Sfx.lluviaAmb(0); },

  /* ---------- construcción del mundo ---------- */
  // Bloque de parkour pastel con glaseado, gotitas y chispitas (las medidas y los saltos son los mismos de siempre)
  piece(dir, d, y, size, color, s) { const p = PT(dir, d, s); return Pastel.bloque(G.addBox(p.x, y - 0.5, p.z, size, 1, size, color), Pastel.claro(color, 0.12)); },
  tramp(dir, d, y) {
    const p = PT(dir, d);
    const c = G.addBox(p.x, y - 0.3, p.z, 4.4, 0.6, 4.4, 0xffd54a, { bounce: 19 });
    Pastel.gelatina(c);
    const arrow = G.emojiSprite('⬆️', 1.2); arrow.position.set(p.x, y + 2.2, p.z); G.scene.add(arrow); this.spin.push({ o: arrow, bobY: y + 2.2 });
    this.tramps.push(c); return c;
  },
  // Isla flotante como pastel: lado = color del bizcocho, tex = piso
  island(dir, lado, tex) {
    const I = this.ISL[dir], p = PT(dir, I.d), cp = PT(dir, I.d - 4.5);
    G.addBox(p.x, I.y - 1, p.z, 14, 2, 14, 0, { checkpoint: new V3(cp.x, I.y, cp.z), material: new THREE.MeshBasicMaterial({ visible: false }) });
    const isla = Pastel.isla(p.x, I.y, p.z, null, lado, tex);
    put(box(14, 1.9, 14, lado, { emissive: new THREE.Color(lado).multiplyScalar(0.12) }), 0, -1.02, 0, isla);
    // Plataforma de regreso al lobby
    const r = PT(dir, I.d - 4, 5);
    const pad = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.1, 0.12, 20), glow(0xbde0fe)); pad.position.set(r.x, I.y + 0.06, r.z); G.scene.add(pad);
    const aro = new THREE.Mesh(new THREE.TorusGeometry(1.15, 0.08, 8, 28), mat(0xffe08a, { emissive: 0x403010 })); aro.rotation.x = Math.PI / 2; aro.position.set(r.x, I.y + 0.1, r.z); G.scene.add(aro);
    const sp = G.emojiSprite('🏝️', 1.1); sp.position.set(r.x, I.y + 1.6, r.z); G.scene.add(sp); this.spin.push({ o: sp, bobY: I.y + 1.6 });
    G.addInteract({ x: r.x, y: I.y, z: r.z, r: 2.2, icon: '🏝️', label: 'Volver al lobby', cls: 'blue', fn: () => UI.fade(() => { G.teleport(0, 0.3, 6); G.cam.yaw = 0; }) });
    return { x: p.x, y: I.y, z: p.z };
  },
  // Segundo renglón dorado bajo cada rótulo: qué se hace ahí
  sub(text, x, y, z) { const s = G.textSprite(text, 0.66, '#ffe9a8'); s.position.set(x, y, z); G.scene.add(s); return s; },
  sign(text, x, y, z, scale) { const s = G.textSprite(text, scale || 1.1); s.position.set(x, y, z); G.scene.add(s); return s; },

  buildHub() {
    // Plaza de baldosas pastel con florecitas
    const bt = Pastel.baldosas(5.5), hub = G.addBox(0, -1, 0, 22, 2, 22, 0, { checkpoint: new V3(0, 0, 6), material: [mat(0xffd6e8), mat(0xffd6e8), new THREE.MeshLambertMaterial({ map: bt, color: 0xd6cad8 }), mat(0xffd6e8), mat(0xffd6e8), mat(0xffd6e8)] });
    hub.mesh.userData.suelo = true; hub.mesh.receiveShadow = true;
    // Capas de pastel debajo de la plaza, con festón de crema en la orilla
    put(box(22.3, 0.2, 22.3, 0xfff8f0), 0, -1.95, 0, G.scene);
    G.addBox(0, -2.7, 0, 18, 1.4, 18, 0xcdb4db, { noCollide: true });
    put(box(18.3, 0.16, 18.3, 0xfff8f0), 0, -3.42, 0, G.scene);
    G.addBox(0, -4, 0, 12, 1.2, 12, 0xbde0fe, { noCollide: true });
    const fg = new THREE.SphereGeometry(0.4, 10, 8), fm = mat(0xfff0e6);
    for (let i = 0; i < 4; i++) for (let k = 0; k < 20; k++) {
      const t = (k + 0.5) / 20 * 22 - 11, a = i * Math.PI / 2, px = Math.cos(a) * 11.05 - Math.sin(a) * t, pz = Math.sin(a) * 11.05 + Math.cos(a) * t;
      put(new THREE.Mesh(fg, fm), px, -0.04, pz, G.scene).scale.set(1, 0.5, 1);
      if (k % 2) put(new THREE.Mesh(fg, mat(0xffc8dd)), px * 1.005, -0.65 - (k % 3) * 0.12, pz * 1.005, G.scene).scale.set(0.6, 1.3, 0.6);
    }
    
    // Alfombras de colores hacia cada camino, con arco de globos en cada salida
    [['pets', 0xffafcc], ['paint', 0xa2d2ff], ['oracle', 0xcdb4db], ['portal', 0xfff1a8]].forEach(([dir, col]) => {
      const p = PT(dir, 7.5), [dx] = DIRS[dir];
      const m = box(dx ? 7 : 3, 0.06, dx ? 3 : 7, col); m.position.set(p.x, 0.03, p.z); G.scene.add(m);
      const o = box(dx ? 7.2 : 3.2, 0.04, dx ? 3.2 : 7.2, 0xffffff); o.position.set(p.x, 0.015, p.z); G.scene.add(o);
      if (dir !== 'portal') { const e = PT(dir, 10.4); Pastel.arco(e.x, e.z, dx ? Math.PI / 2 : 0, col); }   // del lado del portal no: taparía la cámara al empezar
    });
    // Faroles, globos y banderines entre los arbolitos
    [[-10, -4.5], [-10, 4.5], [10, -4.5], [10, 4.5], [-4.5, -10], [4.5, -10], [-4.5, 10], [4.5, 10]].forEach(([x, z], i) => Pastel.farol(x, 0, z, [0xffe7f2, 0xeee4ff, 0xe4f3ff, 0xfff6d8][i % 4]));
    [[-6.5, -6.5], [6.5, 6.5], [6.5, -6.5], [-6.5, 6.5]].forEach(([x, z]) => Pastel.globos(x, 0, z, 5));
    [[[-9, -9], [9, -9]], [[9, -9], [9, 9]], [[9, 9], [-9, 9]], [[-9, 9], [-9, -9]]].forEach(([a, b]) => Pastel.banderines({ x: a[0], z: a[1] }, { x: b[0], z: b[1] }, 5.3));
    const a = PT('pets', 11), b = PT('paint', 11), c = PT('oracle', 11), d = PT('portal', 10);
    this.sign('🐾 Mascotas', a.x, 3.4, a.z); this.sign('🎨 Pintura', b.x, 3.4, b.z); this.sign('🔮 Oráculo', c.x, 3.4, c.z); this.sign('🌀 Portal del 31', d.x, 6.6, d.z + 7, 1.3);

    // Cofre del 24 con sus 3 candados
    // Cofre de regalo pastel: lila con tapa rosita, orillas doradas y moño
    const oro = mat(0xffe08a, { emissive: 0x4a3a10 });
    put(new THREE.Mesh(new THREE.CylinderGeometry(2.1, 2.3, 0.22, 28), mat(0xfff8f0)), 0, 0.11, 0, G.scene);
    put(new THREE.Mesh(new THREE.TorusGeometry(2.2, 0.09, 8, 36), oro), 0, 0.22, 0, G.scene).rotation.x = Math.PI / 2;
    G.addBox(0, 0.6, 0, 2.2, 1.2, 1.5, 0xcdb4db, { matOpts: { emissive: 0x241a30 } });
    [-1.12, 1.12].forEach(x => put(new THREE.Mesh(new THREE.BoxGeometry(0.12, 1.24, 1.54), oro), x, 0.6, 0, G.scene));
    put(new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.14, 1.56), oro), 0, 1.16, 0, G.scene);
    put(box(0.3, 1.22, 1.53, 0xffafcc), 0, 0.6, 0, G.scene);
    for (let i = 0; i < 10; i++) put(sph(0.06, [0xffffff, 0xffe08a, 0xa2d2ff][i % 3]), -0.95 + (i % 5) * 0.47, 0.25 + Math.floor(i / 5) * 0.5, 0.77, G.scene);
    this.lid = new THREE.Group(); this.lid.position.set(0, 1.2, -0.75); G.scene.add(this.lid);
    put(box(2.2, 0.5, 1.5, 0xffc8dd, { emissive: 0x301820 }), 0, 0.25, 0.75, this.lid);
    put(new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.12, 0.3), oro), 0, 0.52, 0.75, this.lid);
    put(box(0.3, 0.52, 1.53, 0xffafcc), 0, 0.26, 0.75, this.lid);
    [-1, 1].forEach(s => { const l = put(new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.1, 8, 16), mat(0xff8fbf, { emissive: 0x30101c })), s * 0.32, 0.78, 0.75, this.lid); l.rotation.y = s * 0.5; l.scale.y = 0.8; });
    put(sph(0.14, 0xff8fbf), 0, 0.6, 0.75, this.lid);
    for (let i = 0; i < 3; i++) {
      const m = put(box(0.4, 0.46, 0.14, 0xff3355), (i - 1) * 0.62, 0.72, 0.82, G.scene);
      const arc = new THREE.Mesh(new THREE.TorusGeometry(0.13, 0.04, 6, 12, Math.PI), mat(0xcccccc)); put(arc, 0, 0.23, 0, m);
      this.lockMeshes.push(m);
    }
    const gift = this.sign('🎁 Cofre del 24', 0, 3, 0, 1.1); this.spin.push({ o: gift, bobY: 3 });
    // Flecha flotante: aparece al abrir los 3 candados para que sepa a dónde ir
    this.flecha = G.emojiSprite('⬇️', 1.5); this.flecha.position.set(0, 4.8, 0); this.flecha.visible = false; G.scene.add(this.flecha);
    G.addInteract({
      x: 0, y: 0, z: 0, r: 3.4, icon: '🎁', cls: 'gold',
      get label() { return Save.data.ep1.chestOpened ? 'Ver mi regalo' : 'Abrir cofre'; },
      fn: () => this.tryChest()
    });
    [[-9, -9], [9, -9], [-9, 9], [9, 9]].forEach(([x, z]) => this.tree(x, 0, z));
  },
  // Arbolito de Navidad pastel (menta, perlitas, moños, estrella y regalitos)
  tree(x, y, z) { return Pastel.arbol(x, y, z); },
  buildPaths() {
    // Camino rosa → Mascotas
    // Bloques de 4 con huecos de 2: un salto a toda velocidad (~5,4) siempre cae dentro del siguiente bloque.
    this.piece('pets', 15, 0, 4, 0xff8fc7); this.piece('pets', 21, 0.6, 4, 0xffa8d4);
    const m1 = this.piece('pets', 27, 1.2, 4, 0xffe14d), a1 = PT('pets', 27), b1 = PT('pets', 33);
    G.addMover(m1, { x: a1.x, y: 0.7, z: a1.z }, { x: b1.x, y: 0.7, z: b1.z }, 6);
    this.piece('pets', 39, 1.2, 4, 0xffa8d4); this.tramp('pets', 45, 0.6);
    // Camino celeste → Pintura
    this.piece('paint', 15, 0, 4, 0x5fe3ff); this.piece('paint', 21, 1, 4, 0x8eeeff); this.piece('paint', 27, 2, 4, 0x5fe3ff);
    const m2 = this.piece('paint', 33, 2, 4.4, 0xffe14d), a2 = PT('paint', 33, -3), b2 = PT('paint', 33, 3);
    G.addMover(m2, { x: a2.x, y: 1.5, z: a2.z }, { x: b2.x, y: 1.5, z: b2.z }, 7);
    this.piece('paint', 39, 2, 4, 0x8eeeff);
    const m3 = this.piece('paint', 45, 2, 4.4, 0xffe14d), p3 = PT('paint', 45);
    G.addMover(m3, { x: p3.x, y: 1.5, z: p3.z }, { x: p3.x, y: 5.5, z: p3.z }, 7);
    // Camino morado → Oráculo
    this.piece('oracle', 15, 0, 4, 0xb98bff); this.tramp('oracle', 21, 0.4); this.piece('oracle', 28.5, 3.4, 6, 0xcfaeff);
    const m4 = this.piece('oracle', 35.5, 3.4, 4, 0xffe14d), a4 = PT('oracle', 35.5), b4 = PT('oracle', 41.5);
    G.addMover(m4, { x: a4.x, y: 2.9, z: a4.z }, { x: b4.x, y: 2.9, z: b4.z }, 6);
    this.piece('oracle', 47.5, 3.7, 4, 0xb98bff);
  },

  buildPets() {
    const I = this.island('pets', 0xffc8dd, Pastel.cesped('#c9f5da', 3)); this.petY = I.y;
    const S = Save.data.ep1, SC = G.scene;
    // Cerquita blanca con perlas pastel y riel rosita
    for (let i = 0; i < 14; i++) {
      const a = i / 14 * Math.PI * 2, x = I.x + Math.cos(a) * 6.3, z = I.z + Math.sin(a) * 6.3;
      put(box(0.2, 0.9, 0.2, 0xffffff), x, I.y + 0.45, z, SC);
      put(new THREE.Mesh(new THREE.SphereGeometry(0.2, 10, 8), glow([0xffafcc, 0xfff1a8, 0xcdb4db][i % 3])), x, I.y + 1, z, SC);
    }
    const riel = new THREE.Mesh(new THREE.TorusGeometry(6.3, 0.06, 6, 60), mat(0xffc8dd)); riel.rotation.x = Math.PI / 2; riel.position.set(I.x, I.y + 0.7, I.z); SC.add(riel);
    // Camitas redondas, platitos con comida y casita de mascotas
    [-2.7, 0, 2.7].forEach((s, i) => {
      const q = PT('pets', this.ISL.pets.d + 4.3, s), col = [0xffafcc, 0xa2d2ff, 0xfff1a8][i];
      put(new THREE.Mesh(new THREE.TorusGeometry(0.75, 0.25, 10, 24), mat(col, { emissive: new THREE.Color(col).multiplyScalar(0.12) })), q.x, I.y + 0.22, q.z, SC).rotation.x = Math.PI / 2;
      put(new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.75, 0.12, 24), mat(0xfff8f0)), q.x, I.y + 0.08, q.z, SC);
      const b = PT('pets', this.ISL.pets.d + 0.5, s + 1), bowl = put(new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.22, 0.18, 16), mat(col)), b.x, I.y + 0.09, b.z, SC);
      const fe = G.emojiSprite(['🐟', '🦴', '🍓'][i], 0.45); fe.position.set(b.x, I.y + 0.42, b.z); SC.add(fe);
    });
    const ch = PT('pets', this.ISL.pets.d + 3.6, -5), casa = new THREE.Group(); casa.position.set(ch.x, I.y, ch.z); casa.rotation.y = -Math.PI / 2; SC.add(casa);
    put(box(1.8, 1.4, 1.6, 0xfff1a8), 0, 0.7, 0, casa); const tc = put(cone(1.55, 0.9, 0xffafcc, 4), 0, 1.85, 0, casa); tc.rotation.y = Math.PI / 4;
    put(new THREE.Mesh(new THREE.CircleGeometry(0.42, 16), glow(0x6a4a5a)), 0, 0.6, 0.81, casa); put(sph(0.12, 0xff8fbf), 0, 1.25, 0.82, casa);
    // Florecitas y globos
    for (let i = 0; i < 22; i++) { const a = i * 2.39, r = 2.5 + (i * 37 % 30) / 10; if (Math.abs(Math.sin(a)) < 0.45 && Math.cos(a) > 0) continue; const f = put(sph(0.12, [0xffafcc, 0xffffff, 0xcdb4db, 0xfff1a8][i % 4]), I.x + Math.cos(a) * r, I.y + 0.1, I.z + Math.sin(a) * r, SC); f.scale.y = 0.6; }
    Pastel.globos(I.x - 4.5, I.y, I.z + 4.5, 4); Pastel.globos(I.x + 4.5, I.y, I.z - 4.8, 4);
    Pastel.farol(I.x - 5, I.y, I.z - 4.6, 0xffe7f2);
    ['gato', 'perro', 'zorro'].forEach((t, i) => {
      if (S.pet === t) return;
      const p = PT('pets', this.ISL.pets.d + 2, (i - 1) * 2.7), g = makePet(t, false);
      g.position.set(p.x, I.y, p.z); g.rotation.y = Math.atan2(-DIRS.pets[0], -DIRS.pets[1]); G.scene.add(g);
      this.pets.push(Object.assign({ type: t, grp: g, y: I.y, love: 0, hop: 0, ph: i * 2, mimo: 0, mk: 0, side: 1, feed: false }, this.articular(g)));
    });
    this.sign('🐾 Santuario de Mascotas', I.x, I.y + 4.6, I.z, 1.2); this.sub('Dales cariño y adopta una', I.x, I.y + 3.6, I.z);
    G.addInteract({ x: I.x, y: I.y, z: I.z, r: 5.5, icon: '🐾', label: 'Jugar con ellas', cond: () => !Save.data.ep1.locks[0], fn: () => this.enterPets() });
  },
  buildPaint() {
    const I = this.island('paint', 0x9fc9f5, Pastel.salpicado(3)), e = PT('paint', this.ISL.paint.d + 3), SC = G.scene;
    // Caballete de madera rosita con su dibujo
    put(box(0.2, 3.4, 0.2, 0xf3c6d6), e.x, I.y + 1.7, e.z - 1.3, SC); put(box(0.2, 3.4, 0.2, 0xf3c6d6), e.x, I.y + 1.7, e.z + 1.3, SC);
    put(box(0.18, 3.8, 0.18, 0xf3c6d6), e.x - 0.9, I.y + 1.8, e.z, SC).rotation.z = -0.25;
    put(box(0.3, 3.6, 3.6, 0xfff8f0), e.x, I.y + 2.6, e.z, SC); put(box(0.5, 0.14, 3.4, 0xf3c6d6), e.x + 0.1, I.y + 0.82, e.z, SC);
    this.easel = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 3.2), new THREE.MeshBasicMaterial({ color: 0xffffff }));
    this.easel.position.set(e.x + 0.17, I.y + 2.6, e.z); this.easel.rotation.y = Math.PI / 2; SC.add(this.easel);
    this.refreshEasel();
    // Botes de pintura pastel con gotas escurriendo
    [0xffafcc, 0xa2d2ff, 0xfff1a8, 0xb9f3d0, 0xcdb4db].forEach((c, i) => {
      const p = PT('paint', this.ISL.paint.d + 4, -5 + i * 2.5);
      const b = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.36, 0.6, 16), mat(0xfff8f0)); b.position.set(p.x, I.y + 0.3, p.z); SC.add(b);
      const t = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.06, 16), glow(c)); t.position.set(p.x, I.y + 0.6, p.z); SC.add(t);
      for (let k = 0; k < 3; k++) { const a = k * 2.1 + i, d = put(sph(0.08, c), p.x + Math.cos(a) * 0.39, I.y + 0.45 - k * 0.08, p.z + Math.sin(a) * 0.39, SC); d.scale.y = 2; }
      put(new THREE.Mesh(new THREE.CircleGeometry(0.5, 16), glow(c)), p.x + 0.5, I.y + 0.02, p.z + 0.3, SC).rotation.x = -Math.PI / 2;
    });
    // Paleta gigante y pinceles clavados
    const pl = PT('paint', this.ISL.paint.d - 2.5, 4.2), pal = new THREE.Group(); pal.position.set(pl.x, I.y + 0.12, pl.z); pal.rotation.set(-0.25, 0.6, 0); SC.add(pal);
    const pm = put(new THREE.Mesh(new THREE.CylinderGeometry(1.5, 1.5, 0.14, 28), mat(0xf6e0c8)), 0, 0, 0, pal); pm.scale.z = 0.75;
    [0xffafcc, 0xa2d2ff, 0xfff1a8, 0xb9f3d0, 0xcdb4db, 0xffd6a5].forEach((c, i) => { const a = i * 0.8 - 1.8; put(new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 8), glow(c)), Math.cos(a) * 1.05, 0.1, Math.sin(a) * 0.75, pal).scale.y = 0.4; });
    [[-3.5, -4.6, 0xffafcc], [-2.6, -5.2, 0xa2d2ff], [-1.8, -4.4, 0xcdb4db]].forEach(([d0, s, c], i) => {
      const q = PT('paint', this.ISL.paint.d + d0 * -1 - 4, s), br = new THREE.Group(); br.position.set(q.x, I.y, q.z); br.rotation.z = (i - 1) * 0.18; SC.add(br);
      put(new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.13, 2.6, 10), mat(0xf6e0c8)), 0, 1.3, 0, br); put(new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.35, 10), mat(0xdcdce6)), 0, 2.75, 0, br);
      put(cone(0.2, 0.6, c, 10), 0, 3.2, 0, br);
    });
    // Arcoíris pastel detrás del caballete
    [0xffafcc, 0xffd6a5, 0xfff1a8, 0xb9f3d0, 0xa2d2ff, 0xcdb4db].forEach((c, i) => {
      const r = new THREE.Mesh(new THREE.TorusGeometry(6.2 - i * 0.38, 0.19, 8, 40, Math.PI), mat(c, { emissive: new THREE.Color(c).multiplyScalar(0.25) }));
      r.position.set(e.x - 1.8, I.y - 0.4, e.z); r.rotation.y = Math.PI / 2; SC.add(r);
    });
    Pastel.globos(I.x + 4.6, I.y, I.z - 5, 4); Pastel.farol(I.x + 5, I.y, I.z + 5, 0xe4f3ff);
    this.sign('🎨 Estudio de Pintura', I.x, I.y + 5.4, I.z, 1.2); this.sub('Haz tus 3 dibujos', I.x, I.y + 4.4, I.z);
    G.addInteract({ x: I.x, y: I.y, z: I.z, r: 5.5, icon: '🎨', get label() { return Save.data.ep1.drawing ? 'Volver a pintar' : 'Pintar'; }, fn: () => Paint.open() });
  },
  refreshEasel() {
    const S = Save.data.ep1, d = (S.drawings || [])[2] || S.drawing; if (!this.easel || !d) return;
    if (this.easel.material.map) this.easel.material.map.dispose();
    this.easel.material.map = G.imageTex(d); this.easel.material.needsUpdate = true;
  },
  buildOracle() {
    const I = this.island('oracle', 0xbfa3e0, Pastel.estrellado(2)), SC = G.scene;
    // Pedestal pastel con columnas, bola de cristal lila y anillos
    const ped = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 1.2, 1.2, 18), mat(0xe2d4f5, { emissive: 0x201a2c })); ped.position.set(I.x, I.y + 0.6, I.z - 2); SC.add(ped);
    put(new THREE.Mesh(new THREE.TorusGeometry(1.0, 0.08, 8, 28), mat(0xffe08a, { emissive: 0x403010 })), I.x, I.y + 1.2, I.z - 2, SC).rotation.x = Math.PI / 2;
    put(new THREE.Mesh(new THREE.CylinderGeometry(1.5, 1.6, 0.18, 24), mat(0xfff8f0)), I.x, I.y + 0.09, I.z - 2, SC);
    this.orb = put(new THREE.Mesh(new THREE.SphereGeometry(0.95, 24, 16), new THREE.MeshPhongMaterial({ color: 0xe9d8ff, emissive: 0x7a4ad0, shininess: 120, transparent: true, opacity: 0.88 })), I.x, I.y + 2.3, I.z - 2, SC);
    const ob = W_brillo('rgba(205,170,255,0.8)', 5); if (ob) { ob.position.copy(this.orb.position); SC.add(ob); }
    [1.5, 1.9].forEach((r, i) => {
      const t = new THREE.Mesh(new THREE.TorusGeometry(r, 0.06, 8, 32), glow(i ? 0xa2d2ff : 0xffe08a));
      t.position.copy(this.orb.position); SC.add(t); this.rings.push(t);
    });
    // Cristales pastel alrededor y una luna
    for (let i = 0; i < 7; i++) {
      const a = i / 7 * Math.PI * 2 + 0.3, x = I.x + Math.cos(a) * 5.4, z = I.z + Math.sin(a) * 5.4, h = 1.4 + (i % 3) * 0.6, c = [0xffc8dd, 0xcdb4db, 0xa2d2ff, 0xb9f3d0][i % 4];
      const cr = put(new THREE.Mesh(new THREE.CylinderGeometry(0, 0.35, h, 6), new THREE.MeshPhongMaterial({ color: c, emissive: new THREE.Color(c).multiplyScalar(0.35), shininess: 100, transparent: true, opacity: 0.9 })), x, I.y + h / 2, z, SC);
      cr.rotation.z = Math.sin(a) * 0.15; put(new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0, 0.4, 6), cr.material), x, I.y + 0.0, z, SC);
    }
    const lu = G.emojiSprite('🌙', 2.2); lu.position.set(I.x + 4, I.y + 7.5, I.z - 4); SC.add(lu); this.spin.push({ o: lu, bobY: I.y + 7.5 });
    Pastel.farol(I.x - 5.2, I.y, I.z + 4.6, 0xeee4ff); Pastel.farol(I.x + 5.2, I.y, I.z + 4.6, 0xeee4ff);
    for (let i = 0; i < 6; i++) {
      const a = i / 6 * Math.PI * 2, s = G.emojiSprite(i % 2 ? '✨' : '⭐', 0.8);
      s.position.set(I.x + Math.cos(a) * 5, I.y + 2.5 + (i % 3), I.z + Math.sin(a) * 5); G.scene.add(s); this.spin.push({ o: s, bobY: s.position.y });
    }
    this.sign('🔮 Oráculo', I.x, I.y + 5, I.z, 1.2); this.sub('Pon tu huella y lee tu futuro', I.x, I.y + 4, I.z);
    G.addInteract({ x: I.x, y: I.y, z: I.z, r: 5.5, icon: '🔮', label: 'Consultar', cls: 'dark', cond: () => !Save.data.ep1.locks[2], fn: () => Quiz.open() });
  },
  buildPortal() {
    const p = PT('portal', 15); Pastel.bloque(G.addBox(p.x, -1, p.z, 9, 2, 8, 0xd8c4f0), 0xd8c4f0, { liso: true });
    const q = PT('portal', 17), SC = G.scene;
    const ring = new THREE.Mesh(new THREE.TorusGeometry(2.7, 0.38, 14, 40), new THREE.MeshPhongMaterial({ color: 0xffe08a, emissive: 0x5a4410, shininess: 90 })); ring.position.set(q.x, 3.1, q.z); SC.add(ring);
    for (let i = 0; i < 18; i++) { const a = i / 18 * Math.PI * 2; put(new THREE.Mesh(new THREE.SphereGeometry(0.17, 10, 8), glow([0xffffff, 0xffc8dd, 0xcdb4db][i % 3])), q.x + Math.cos(a) * 3.15, 3.1 + Math.sin(a) * 3.15, q.z, SC); }
    [-1, 1].forEach(s => { put(new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.45, 0.5, 14), mat(0xfff8f0)), q.x + s * 2.7, 0.25, q.z, SC); });
    const nb = new THREE.SphereGeometry(1, 12, 10), nm = mat(0xffffff, { emissive: 0x4a4450 });
    [[-3.6, 0.2, 1.2], [-2.8, 0.1, 0.9], [3.6, 0.2, 1.2], [2.8, 0.1, 0.9], [0, 0.1, 1.1]].forEach(([x, y, s]) => { put(new THREE.Mesh(nb, nm), q.x + x, y, q.z + 0.6, SC).scale.set(s, s * 0.6, s * 0.8); });
    this.portalDisc = new THREE.Mesh(new THREE.CircleGeometry(2.5, 30), new THREE.MeshBasicMaterial({ color: 0xd9c8ff, transparent: true, opacity: 0.85, side: THREE.DoubleSide }));
    this.portalDisc.position.set(q.x, 3.1, q.z); G.scene.add(this.portalDisc);
    this.portalNum = this.sign('31', q.x, 3.1, q.z - 0.2, 2.4);
    G.addInteract({ x: p.x, y: 0, z: p.z, r: 3.6, icon: '🌀', label: 'Portal del 31', alSoltar: true, cls: 'dark', fn: () => {
      if (Save.data.ep1.chestOpened) this.showCountdown(); else { Sfx.error(); UI.toast('🔒 Primero abre el Cofre del 24'); }
    } });
  },
  buildDecor() {
    // Nubes de algodón de azúcar que flotan alrededor
    Pastel.nubesPastel(16);
    const n = 260, a = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { a[i * 3] = rand(-22, 22); a[i * 3 + 1] = rand(0, 26); a[i * 3 + 2] = rand(-22, 22); }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(a, 3));
    this.snow = new THREE.Points(geo, new THREE.PointsMaterial({ color: 0xffffff, size: 0.22, transparent: true, opacity: 0.9, depthWrite: false }));
    this.snow.frustumCulled = false; G.scene.add(this.snow);
  },

  /* ---------- Suelo seguro + Casa Negra (al terminar las pruebas de la isla) ---------- */
  HOUSE: { x: 38, z: 84 },          // al fondo de la avenida principal de la ciudad Cyberpunk
  buildSafe() {
    if (this.safe) return; this.safe = true;
    // Suelo enorme justo bajo el lobby (césped): caerse de cualquier plataforma ya no lleva al vacío
    const W = GuatemalaWorldSync;
    const piso = (m) => { W.mojado.push({ mat: m, base: m.color.clone() }); return m; };
    const base = G.addBox(0, -0.52, 0, 184, 1, 184, 0, { material: piso(new THREE.MeshLambertMaterial({ map: W.textura('pasto', 46), color: 0xffffff })) });
    base.mesh.userData.suelo = true;
    this.buildBiomes(piso);
    // Barreras invisibles en los bordes
    [[0, -91, 184, 2], [0, 91, 184, 2], [-91, 0, 2, 184], [91, 0, 2, 184]].forEach(w =>
      G.addBox(w[0], 30, w[1], w[2], 62, w[3], 0, { material: new THREE.MeshBasicMaterial({ visible: false }) }));

    // Casa Negra moderna con entrada luminosa
    const H = this.HOUSE, fz = H.z - 4, dx = H.x - 2.2;
    G.addBox(H.x, 3, H.z, 10, 6, 8, 0x0c0c14);
    put(box(11, 0.4, 9, 0x181824), H.x, 6.2, H.z, G.scene);
    put(box(5, 2.4, 5, 0x0c0c14), H.x + 2, 7.6, H.z + 0.5, G.scene); put(box(5.6, 0.3, 5.6, 0x181824), H.x + 2, 8.9, H.z + 0.5, G.scene);
    const strip = (w, h, d, c, x, y, z) => put(new THREE.Mesh(new THREE.BoxGeometry(w, h, d), glow(c)), x, y, z, G.scene);
    strip(10.3, 0.14, 0.14, 0x22e0ff, H.x, 5.9, fz - 0.05); strip(10.3, 0.14, 0.14, 0xb06bff, H.x, 0.12, fz - 0.05);
    [-5.05, 5.05].forEach(o => { strip(0.14, 6, 0.14, 0xb06bff, H.x + o, 3, fz - 0.05); strip(0.14, 0.14, 8.2, 0x22e0ff, H.x + o, 5.9, H.z); });
    strip(3.2, 2, 0.1, 0xff4fd8, H.x + 2.6, 3.5, fz - 0.03); strip(0.1, 2, 0.14, 0x0c0c14, H.x + 2.6, 3.5, fz - 0.06); strip(3.2, 0.1, 0.14, 0x0c0c14, H.x + 2.6, 3.5, fz - 0.06);
    strip(2, 1.4, 0.1, 0x22e0ff, H.x + 2, 7.6, H.z - 2.03);
    // Puerta brillante estilo portal
    strip(2.4, 3.6, 0.1, 0xffffff, dx, 1.8, fz - 0.04); strip(2, 3.3, 0.12, 0x7df9ff, dx, 1.7, fz - 0.07);
    const arc = new THREE.Mesh(new THREE.TorusGeometry(1.5, 0.12, 8, 20, Math.PI), glow(0xff4fd8)); put(arc, dx, 3.5, fz - 0.1, G.scene);
    this.houseRing = new THREE.Mesh(new THREE.RingGeometry(1.3, 1.7, 30), glow(0x7df9ff, { transparent: true, opacity: 0.7, side: THREE.DoubleSide, depthWrite: false }));
    this.houseRing.rotation.x = -Math.PI / 2; put(this.houseRing, dx, 0.06, fz - 1.8, G.scene);
    const pl = new THREE.PointLight(0x7df9ff, 1, 12); pl.position.set(dx, 2.5, fz - 2); G.scene.add(pl);
    this.sign('🏠 Casa Cyberpunk', H.x, 10.4, fz, 1.2); this.sub('Entra: es tu cuarto, toca todo', H.x, 9.4, fz);
    G.addInteract({ x: dx, y: 0, z: fz - 1.6, r: 3.2, icon: '🚪', label: 'Entrar a la casa', cls: 'dark', fn: () => { if (typeof Sonido !== 'undefined') Sonido.fx('puerta-cyber', { vol: 0.7 }); G.go('room'); } });
    this.buildStairs();
    Lugares.entradas(this);
    GuatemalaWorldSync.marcarSombras();
  },

  /* ---------- Biomas al aire libre: cada esquina tiene su propio entorno ---------- */
  buildBiomes(piso) {
    const W = GuatemalaWorldSync, S = G.scene, H = this.HOUSE;
    let seed = 2026; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647, R = (a, b) => a + rnd() * (b - a);
    const losa = (x, z, w, d, m) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, 0.06, d), m); o.position.set(x, 0, z); o.userData.suelo = true; S.add(o); return o; };
    const tubo = (a, b, r, m) => { const d = new V3().subVectors(b, a), o = new THREE.Mesh(new THREE.CylinderGeometry(r, r, d.length(), 5), m); o.position.copy(a).addScaledVector(d, 0.5); o.quaternion.setFromUnitVectors(new V3(0, 1, 0), d.normalize()); o.userData.sinSombra = true; S.add(o); return o; };
    const halo = (x, y, z, col, s) => { const h = W.brillo(col, s); h.position.set(x, y, z); S.add(h); return h; };

    /* ===== Centro: plaza de piedra iluminada, faroles y senderos luminosos ===== */
    // Un solo piso por mundo: la plaza se desmorona en pedacitos hacia afuera (ya no se enciman dos pisos)
    Ciudad.plaza(piso);
    const inlay = glow(0x9fe8ff); W.faro(inlay, null, null, 0.35);
    const aro = new THREE.Mesh(new THREE.RingGeometry(18.8, 19.1, 64), inlay); aro.rotation.x = -Math.PI / 2; aro.position.y = 0.07; S.add(aro);
    const farol = (x, z, conLuz) => {
      put(new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.16, 3.2, 8), mat(0x2b2d3a)), x, 1.6, z, S);
      put(box(0.5, 0.12, 0.5, 0x2b2d3a), x, 3.72, z, S);
      const m = glow(0xffe2a0); put(new THREE.Mesh(new THREE.SphereGeometry(0.32, 12, 10), m), x, 3.4, z, S);
      let L = null; if (conLuz) { L = new THREE.PointLight(0xffd9a0, 1.25, 18); L.position.set(x, 3.3, z); S.add(L); }
      W.faro(m, halo(x, 3.4, z, 'rgba(255,215,140,0.9)', 5.5), L, 0.22);
    };
    [[14, -14, 1], [-14, -14, 1], [13, 8, 1], [-13, 8, 1], [30, -12], [-30, -12], [30, -40], [-30, -40], [8, -34], [-8, -34], [52, -24], [-52, -24]].forEach(f => farol(f[0], f[1], f[2]));
    const senda = (x0, z0, x1, z1, col) => {
      const m = glow(col), n = Math.ceil(Math.hypot(x1 - x0, z1 - z0) / 1.7); W.faro(m, null, null, 0.4);
      for (let i = 0; i <= n; i++) put(new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.05, 0.9), m), lerp(x0, x1, i / n), 0.07, lerp(z0, z1, i / n), S).rotation.y = 0.78;
    };
    senda(11, 11.5, H.x - 2.2, 14, 0xff7ae0); senda(H.x - 2.2, 15.7, H.x - 2.2, H.z - 6, 0xff7ae0);   // por toda la avenida hasta la casa
    senda(-11, 11.5, this.STAIRS.x, this.STAIRS.z0 - 1.5, 0x8fe9ff);
    senda(14, -14, 30, -24, 0xffe08a); senda(-14, -14, -18, -18, 0xffe08a);   // de ahí siguen la calle del café y el camino de tierra de la pradera
    // Césped vivo: arbustos, flores, rocas y árboles en la mitad norte
    const libre = (x, z) => !(x > 20 && z < -18) && !(x < -14 && z < -14) && !(Math.abs(x) < 23 && Math.abs(z) < 23) && !(Math.abs(z) < 5 && Math.abs(x) > 10) && !(Math.abs(x) < 5 && z < -10) && z < 6 && !(Math.abs(Math.abs(x) - 44) < 11 && z < -26 && z > -52);
    const bush = mat(0x3f9a4c), bush2 = mat(0x57b85e), roca = mat(0x8d90a0);
    for (let i = 0; i < 46; i++) {
      const x = R(-86, 86), z = R(-86, 4); if (!libre(x, z)) continue; const r = R(0.7, 1.6), o = new THREE.Mesh(new THREE.SphereGeometry(r, 9, 7), i % 2 ? bush : bush2);
      o.position.set(x, r * 0.45, z); o.scale.y = 0.7; S.add(o);
    }
    for (let i = 0; i < 14; i++) { const x = R(-84, 84), z = R(-84, 2); if (!libre(x, z)) continue; const o = new THREE.Mesh(new THREE.DodecahedronGeometry(R(0.5, 1.3), 0), roca); o.position.set(x, 0.3, z); o.rotation.set(R(0, 3), R(0, 3), 0); S.add(o); }
    const petal = [0xff6fb5, 0xffe14d, 0xffffff, 0xb98bff, 0xff8a65].map(c => mat(c)), tallo = mat(0x2f7d3a);
    for (let i = 0; i < 90; i++) {
      const x = R(-86, 86), z = R(-86, 5); if (!libre(x, z)) continue;
      put(new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.4, 4), tallo), x, 0.2, z, S).userData.sinSombra = true;
      put(new THREE.Mesh(new THREE.SphereGeometry(0.14, 6, 5), petal[i % 5]), x, 0.44, z, S).userData.sinSombra = true;
    }
    [[30, -12], [-34, -10], [14, -40], [70, -10], [-70, -10]].forEach(t => this.tree(t[0], 0, t[1]));
    for (let i = 0; i < 12; i++) {            // charcos que solo aparecen cuando llueve en Zona 18
      const a = i * 0.52, c = new THREE.Mesh(new THREE.CircleGeometry(R(1, 2.2), 18), glow(0xbfe4ff, { transparent: true, opacity: 0.4, depthWrite: false }));
      c.rotation.x = -Math.PI / 2; c.position.set(Math.cos(a) * R(13, 20), 0.07, Math.sin(a) * R(13, 20)); c.visible = false; S.add(c); W.charcos.push(c);
    }

    /* ===== Esquina 1: la ciudad Cyberpunk de la Casa Negra (ver js/ciudad.js) ===== */
    Ciudad.construir(this, piso);

    /* ===== Esquina 4: las escaleras flotan sobre un mar de nubes ===== */
    const T = this.STAIRS, nubeM = new THREE.MeshLambertMaterial({ color: 0xf2f5ff, emissive: 0x4a5270 }); nubeM.userData = { base: new THREE.Color(0xffffff), k: 0.3 }; W.tintes.push(nubeM);
    const sueloN = new THREE.MeshLambertMaterial({ color: 0xdfe8fb, emissive: 0x3a4262 }); sueloN.userData = { base: new THREE.Color(0xeaf1ff), k: 0.35 }; W.tintes.push(sueloN);
    Ciudad.nubes(sueloN);
    for (let i = 0; i < 96; i++) {
      const x = R(-89, -8), z = R(10, 89); if ((Math.abs(x - T.x) < 8 && z > 8) || (x > -15 && z < 19)) continue;
      const r = R(2.4, 6), o = new THREE.Mesh(new THREE.SphereGeometry(r, 9, 7), nubeM), y = -r * 0.5 + R(0.2, 0.85);
      o.position.set(x, y, z); o.scale.y = 0.5; o.userData.sinSombra = true; S.add(o); this.puffs.push({ o, x, y, ph: R(0, 6), a: R(0.6, 1.8) });
    }
    const marmol = mat(0xbfe6ff, { emissive: 0x24445e }), anillo = mat(0xe8f6ff, { emissive: 0x2a4a66 });
    [[-13, 20, 7, 0], [-27, 20, 9, 0], [-12, 34, 4, 1], [-28, 38, 8, 0], [-36, 16, 3, 1], [-44, 30, 6, 0], [-9.5, 50, 5, 1], [-31, 58, 9, 0], [-50, 50, 2.5, 1], [-60, 24, 7, 0], [-70, 44, 4, 1], [-42, 72, 8, 0]].forEach(([x, z, h, rota]) => {
      put(new THREE.Mesh(new THREE.CylinderGeometry(0.85, 0.95, h, 12), marmol), x, h / 2, z, S);
      put(new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.15, 0.4, 12), anillo), x, 0.2, z, S);
      G.addBox(x, h / 2, z, 1.5, h, 1.5, 0, { material: new THREE.MeshBasicMaterial({ visible: false }) });
      if (rota) { const d = put(new THREE.Mesh(new THREE.CylinderGeometry(0.85, 0.85, 3, 12), marmol), x + 2.4, 0.75, z + 1.2, S); d.rotation.z = Math.PI / 2; d.rotation.y = R(0, 3); const tp = put(new THREE.Mesh(new THREE.CylinderGeometry(0.8, 0.85, 0.8, 12), marmol), x, h + 0.25, z, S); tp.rotation.z = 0.35; }
      else put(new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.5, 2.3), anillo), x, h + 0.25, z, S);
    });
    for (let i = 0; i < 10; i++) {            // auras de luz flotante
      const m = glow(0xbfefff), x = R(-60, -9), z = R(13, 70), y = R(1.6, 6), o = put(new THREE.Mesh(new THREE.SphereGeometry(0.3, 10, 8), m), x, y, z, S), h = halo(x, y, z, 'rgba(150,225,255,0.9)', 4.5);
      m.userData = { base: new THREE.Color(0xbfefff), k: 0.45 }; W.tintes.push(m); this.spin.push({ o, bobY: y }); this.spin.push({ o: h, bobY: y }); W.neon(glow(0xffffff), h);
    }
    for (let k = 0; k < 5; k++) {             // constelaciones tenues alrededor de las escaleras
      const cx = T.x + (k % 2 ? 1 : -1) * R(9, 22), cy = R(10, 30), cz = T.z0 + 6 + k * 13, pts = [];
      for (let i = 0; i < 7; i++) pts.push(new V3(cx + R(-5, 5), cy + R(-3.5, 3.5), cz + R(-5, 5)));
      const g = new THREE.BufferGeometry().setFromPoints(pts), cm = new THREE.Color(0xdff4ff);
      const pm = new THREE.PointsMaterial({ color: 0xdff4ff, size: 4, sizeAttenuation: false, transparent: true, fog: false, depthWrite: false }), lm = new THREE.LineBasicMaterial({ color: 0xdff4ff, transparent: true, fog: false, depthWrite: false });
      [pm, lm].forEach(m => { m.userData = { base: cm.clone(), k: 0.5 }; W.tintes.push(m); });
      S.add(new THREE.Points(g, pm)); S.add(new THREE.Line(g, lm)); this.constel.push([pm, lm]);
    }
  },

  /* ---------- Segundo lugar: escaleras infinitas hacia la nube ---------- */
  STAIRS: { x: -20, z0: 14, z1: 84, h: 35, w: 6 },
  // ¿Escaleras cerradas? Lo que se haya puesto en el Panel Admin de este teléfono manda; si no, config.js
  escalerasBloqueadas() {
    if (typeof Caida !== "undefined" && Caida.prueba) return Caida.mem.escaleras === "1";   // prueba: nada en localStorage
    let o = null; try { o = localStorage.getItem('aventura_escaleras'); } catch (e) { }
    if (o === '1') return true; if (o === '0') return false;
    return !!(CONFIG.ESCALERAS && CONFIG.ESCALERAS.bloqueadas);
  },
  buildStairs() {
    if (this.escalerasBloqueadas()) return this.buildStairsRotas();
    const T = this.STAIRS, len = T.z1 - T.z0, yAt = z => (z - T.z0) / len * T.h;
    // Lo que se ve de las escaleras va en un grupo (la cinemática de La caída lo esconde y pone las suyas)
    const stG = this.stairsGrp = new THREE.Group(); G.scene.add(stG);
    // Colisión: una rampa lisa (se sube caminando fluido); los escalones son solo decoración
    G.addRamp({ x0: T.x - T.w / 2, x1: T.x + T.w / 2, z0: T.z0, z1: T.z1, y0: 0, y1: T.h });
    for (let i = 0; i < len; i++) {
      const z = T.z0 + i + 0.5, m = box(T.w, 0.5, 1, i % 2 ? 0xffffff : 0xe9dcff);
      m.position.set(T.x, yAt(z) - 0.3, z); stG.add(m);
      if (i % 5 === 0) [-1, 1].forEach(s => {
        put(box(0.16, 1.5, 0.16, 0xffffff), T.x + s * (T.w / 2 - 0.1), yAt(z) + 0.6, z, stG);
        put(new THREE.Mesh(new THREE.SphereGeometry(0.2, 10, 8), glow(i % 10 ? 0x22e0ff : 0xff8fd8)), T.x + s * (T.w / 2 - 0.1), yAt(z) + 1.5, z, stG);
      });
    }
    // Descansillo final (oculto dentro de la nube) y paredes invisibles para no caerse por los lados
    G.addBox(T.x, T.h - 0.5, T.z1 + 3, T.w, 1, 6, 0xffffff);
    const inv = () => new THREE.MeshBasicMaterial({ visible: false });
    [-1, 1].forEach(s => G.addBox(T.x + s * (T.w / 2 + 0.3), 30, (T.z0 + T.z1) / 2 + 3, 0.4, 64, len + 8, 0, { material: inv() }));
    G.addBox(T.x, 30, T.z1 + 6.3, T.w + 1, 64, 0.4, 0, { material: inv() });
    // Nube espesa que tapa el final
    let seed = 11; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < 64; i++) {
      const r = 3 + rnd() * 3.6, m = new THREE.Mesh(new THREE.SphereGeometry(r, 10, 8), mat(0xffffff, { emissive: 0x9aa4c8 }));
      m.position.set(T.x + (rnd() - 0.5) * 30, T.h - 6 + rnd() * 13, T.z1 - 15 + rnd() * 26); m.scale.y = 0.72; G.scene.add(m);
    }
    // Carteles flotantes a los lados
    const C = CONFIG.CARTELES_ESCALERA || [];
    C.forEach((txt, i) => {
      const z = T.z0 + (i + 1) * (len - 16) / (C.length + 0.2), s = this.sign(txt, T.x + (i % 2 ? 5.2 : -5.2), yAt(z) + 3.4, z, 1.05);
      stG.add(s); this.spin.push({ o: s, bobY: s.position.y });
    });
    stG.add(this.sign('🌌 Escaleras al cielo', T.x, 4.6, T.z0 - 1, 1.3), this.sub('Sube hasta cruzar la nube', T.x, 3.5, T.z0 - 1));
    [0, 1, 2].forEach(i => put(new THREE.Mesh(new THREE.BoxGeometry(1, 0.06, 1), glow(0x22e0ff)), -12.5 - i * 2.2, 0.03, 11.6 + i * 0.7, stG));
    this.skyGo = false;
  },

  // Escaleras cerradas: escalones grises, rotos y caídos, faroles apagados, tablas clavadas y "Fuera de servicio"
  buildStairsRotas() {
    const T = this.STAIRS, len = T.z1 - T.z0, yAt = z => (z - T.z0) / len * T.h, E = CONFIG.ESCALERAS || {};
    const S = this.stairsGrp = new THREE.Group(); G.scene.add(S);
    // Después de La caída quedan peor: un hueco enorme donde cayó ella y escombros abajo
    const peor = typeof Caida !== "undefined" && Caida.quedo(), H = peor ? Caida.HUECO : null;
    let seed = 31; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    // Nadie pasa: un bloque invisible ocupa todo el largo de las escaleras
    G.addBox(T.x, 30, (T.z0 + T.z1) / 2, T.w + 0.6, 64, len, 0, { material: new THREE.MeshBasicMaterial({ visible: false }) });
    for (let i = 0; i < len; i++) {
      const z = T.z0 + i + 0.5, r = rnd();
      if (r < 0.16 || (i > 8 && i % 9 === 4)) continue;                      // escalón que falta
      if (H && z > H[0] && z < H[1]) continue;                                 // el hueco de La caída
      const roto = r < 0.42, m = box(roto ? T.w * rand(0.45, 0.8) : T.w, 0.5, 1, i % 2 ? 0x8d8b98 : 0x777584);
      m.position.set(T.x + (roto ? (rnd() - 0.5) * 2.2 : 0), yAt(z) - 0.3 - (roto ? rnd() * 0.5 : 0), z);
      if (roto) { m.rotation.z = (rnd() - 0.5) * 0.5; m.rotation.x = (rnd() - 0.5) * 0.3; }
      S.add(m);
      if (i % 5 === 0) [-1, 1].forEach(s => {
        const poste = put(box(0.16, 1.5, 0.16, 0x5a5866), T.x + s * (T.w / 2 - 0.1), yAt(z) + 0.6, z, S);
        if (rnd() < 0.35) poste.rotation.z = s * rand(0.3, 0.7);
        put(new THREE.Mesh(new THREE.SphereGeometry(0.2, 10, 8), mat(0x3c3b46)), T.x + s * (T.w / 2 - 0.1), yAt(z) + 1.5, z, S);   // foco apagado
      });
    }
    // Pedazos caídos al pie de las escaleras
    for (let i = 0; i < 9; i++) {
      const m = box(rand(0.8, 2.4), 0.45, rand(0.6, 1), 0x7d7b8a); m.position.set(T.x + (rnd() - 0.5) * 9, 0.2, T.z0 - 1 + rnd() * 5);
      m.rotation.set((rnd() - 0.5) * 0.5, rnd() * 3, (rnd() - 0.5) * 0.6); S.add(m);
    }
    // Nube gris y apagada en lo alto
    const gris = mat(0x8c90a0, { emissive: 0x1e2030 });
    for (let i = 0; i < 40; i++) {
      const m = new THREE.Mesh(new THREE.SphereGeometry(3 + rnd() * 3.4, 10, 8), gris);
      m.position.set(T.x + (rnd() - 0.5) * 26, T.h - 6 + rnd() * 12, T.z1 - 14 + rnd() * 24); m.scale.y = 0.7; G.scene.add(m);
    }
    // Tablas clavadas en cruz en la entrada, entre dos postes
    const z0 = T.z0 - 0.4, mad = [0x9a6a3a, 0x8b5a2b, 0xa8784a, 0x7a4a21];
    [-1, 1].forEach(s => put(box(0.35, 3.2, 0.35, 0x6b4226), T.x + s * (T.w / 2 + 0.2), 1.6, z0, S));
    [[0, 0.75, 0, T.w + 1], [0, 2.5, 0, T.w + 1], [0, 1.65, 0.42, T.w + 1.6], [0, 1.65, -0.42, T.w + 1.6]].forEach(([x, y, rz, w], i) => {
      const tb = put(box(w, 0.42, 0.12, mad[i]), T.x + x, y, z0 - 0.12 - i * 0.03, S); tb.rotation.z = rz;
      [-1, 1].forEach(s => put(new THREE.Mesh(new THREE.SphereGeometry(0.05, 6, 4), mat(0x9aa0a8)), T.x + x + s * (w / 2 - 0.3) * Math.cos(rz), y + s * (w / 2 - 0.3) * Math.sin(rz), z0 - 0.2 - i * 0.03, S));
    });
    G.addBox(T.x, 1.6, z0, T.w + 1, 3.2, 0.5, 0, { material: new THREE.MeshBasicMaterial({ visible: false }) });
    // Conos naranjas a los lados
    [-1, 1].forEach(s => {
      const cx = T.x + s * (T.w / 2 + 1.4), cz = z0 - 1.2;
      put(box(0.8, 0.08, 0.8, 0xff6a00), cx, 0.04, cz, S); put(cone(0.32, 0.9, 0xff7a1a, 14), cx, 0.5, cz, S);
      put(new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.22, 0.14, 14), mat(0xffffff)), cx, 0.58, cz, S);
    });
    // Letrero de "Fuera de servicio" colgando torcido de las tablas, y el rótulo de arriba apagado
    const cv = document.createElement('canvas'); cv.width = 512; cv.height = 256; const x = cv.getContext('2d');
    x.fillStyle = '#ffd400'; x.fillRect(0, 0, 512, 256);
    x.fillStyle = '#1a1a1a'; for (let i = -4; i < 16; i++) { x.beginPath(); x.moveTo(i * 40, 0); x.lineTo(i * 40 + 20, 0); x.lineTo(i * 40 - 30, 50); x.lineTo(i * 40 - 50, 50); x.fill(); x.beginPath(); x.moveTo(i * 40, 206); x.lineTo(i * 40 + 20, 206); x.lineTo(i * 40 - 30, 256); x.lineTo(i * 40 - 50, 256); x.fill(); }
    x.fillStyle = '#c8102e'; x.font = 'bold 66px system-ui,sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
    x.fillText('FUERA DE', 256, 100); x.fillText('SERVICIO', 256, 162);
    const cartel = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 1.6), new THREE.MeshLambertMaterial({ map: new THREE.CanvasTexture(cv), side: THREE.DoubleSide }));
    cartel.position.set(T.x, 1.7, z0 - 0.35); cartel.rotation.set(0, Math.PI, -0.08); S.add(cartel); this.cartelRoto = cartel;
    S.add(this.sign(E.letrero || '🚧 FUERA DE SERVICIO', T.x, 4.6, T.z0 - 1, 1.3), this.sub(E.sub || 'Las escaleras están cerradas por ahora 🔒', T.x, 3.6, T.z0 - 1));
    if (peor) { Caida.escombros(S, T, yAt); Cuadrilla.montar(T, S); }    // y la cuadrilla de gatos trabajando
    put(new THREE.Mesh(new THREE.BoxGeometry(T.w, 0.04, 2.5), mat(0x3a3844)), T.x, 0.02, T.z0 - 2.2, S);
    G.addInteract({ x: T.x, y: 0, z: T.z0 - 2.2, r: 3, icon: '🚧', label: 'Fuera de servicio', cls: 'dark', fn: () => { Sfx.error(); UI.toast(E.aviso || '🚧 Las escaleras están en reparación', 2600); } });
    this.skyGo = true;      // nunca lleva al cielo mientras estén cerradas
  },

  /* ---------- bucle ---------- */
  update(dt) {
    const t = G.time, S = Save.data.ep1, p = G.player;
    this.spin.forEach((s, i) => { s.o.position.y = s.bobY + Math.sin(t * 2 + i) * 0.2; });
    Pastel.update(dt, t);
    this.tramps.forEach(c => { if (c.squish > 0) { c.squish = Math.max(0, c.squish - dt * 4); c.mesh.scale.y = 1 - Math.sin(c.squish * Math.PI) * 0.5; } });
    this.lid.rotation.x = lerp(this.lid.rotation.x, this.lidOpen ? -1.9 : 0, Math.min(1, dt * 4));
    if (this.flecha) {
      const ve = S.locks.every(Boolean) && !S.chestOpened && !this.lidOpen;
      // Cuando aparece la flecha: un brillito suave, y se van bajando los sonidos de La caída (los va a necesitar pronto)
      if (ve && !this.flecha.visible && typeof Sonido !== 'undefined') { Sonido.fx('brillo-flecha', { vol: 0.5, varia: 0 }); Sonido.cargar('caida'); }
      this.flecha.visible = ve; this.flecha.position.y = 4.6 + Math.abs(Math.sin(t * 3)) * 0.55;
    }
    this.rings.forEach((r, i) => { r.rotation.x = t * (0.7 + i * 0.4); r.rotation.y = t * (0.5 + i * 0.3); });
    this.orb.position.y = this.ISL.oracle.y + 2.3 + Math.sin(t * 1.5) * 0.15;
    if (S.chestOpened) this.portalDisc.material.color.setHSL((t * 0.15) % 1, 0.9, 0.6);
    this.portalDisc.rotation.z = t * 0.6;
    // Hora y clima reales de Zona 18: cielo, luz, lluvia, faroles y neones
    // Al acercarse a la Casa Negra la zona se vuelve ciudad Cyberpunk (antes de pintar el cielo)
    if (this.safe) Ciudad.update(dt, t, this); else GuatemalaWorldSync.cyber = 0;
    // El barrio del café y la pradera del jardín también tienen su propio mundo
    if (this.safe) Barrios.update(dt, t); else { GuatemalaWorldSync.cafe = 0; GuatemalaWorldSync.jardin = 0; }
    // Junto a las escaleras ya no hay nada alrededor: solo nubes, las escaleras y ella
    const enCine = typeof Caida !== "undefined" && Caida.activa;              // en La caída se ve todo el mundo
    const kcObj = this.safe && !enCine && !Cuadrilla.on ? clamp((Math.min(-8 - p.pos.x, p.pos.z - 10) + 9) / 12, 0, 1) : 0;
    if (enCine) this.kCielo = 0;
    this.kCielo = lerp(this.kCielo || 0, kcObj, Math.min(1, dt * 1.4));
    GuatemalaWorldSync.cielo = this.kCielo * this.kCielo * (3 - 2 * this.kCielo);
    const W = GuatemalaWorldSync; W.actualizar(dt, p.pos);
    if (W.sombras && p.group !== this._sh) { this._sh = p.group; W.marcarSombras(p.group); }
    this.puffs.forEach(c => { c.o.position.y = c.y + Math.sin(t * 0.6 + c.ph) * 0.35; c.o.position.x = c.x + Math.sin(t * 0.13 + c.ph) * c.a; });
    if (this.bits) { const b = this.bits.geometry.attributes.position.array; for (let i = 1; i < b.length; i += 3) { b[i] += dt * 1.4; if (b[i] > 10) b[i] = 0; } this.bits.geometry.attributes.position.needsUpdate = true; }
    if (W.s) this.constel.forEach((c, i) => { c[0].opacity = 0.3 + W.s.estrellas * 0.7; c[1].opacity = 0.12 + W.s.estrellas * 0.4 + Math.sin(t * 1.5 + i) * 0.06; });
    if (this.landing && p.onGround) { this.landing = false; Sfx.boing(); G.puff('☁️', p.pos.clone().add(new V3(0, 0.6, 0)), 7, 1.1); UI.toast('☁️ Aterrizaste. Bienvenida de vuelta.', 3000); }
    // Al cruzar la nube en lo alto de las escaleras → Lluvia de Cartas
    if (this.safe && !this.skyGo && p.pos.y > this.STAIRS.h - 1.5 && p.pos.z > this.STAIRS.z1 - 4 && Math.abs(p.pos.x - this.STAIRS.x) < 4) { this.skyGo = true; G.go('cielo'); }
    if (this.houseRing) { const k = 0.5 + Math.sin(t * 4) * 0.5; this.houseRing.scale.setScalar(1 + k * 0.25); this.houseRing.material.opacity = 0.35 + k * 0.5; }
    // Mascotas: respiran, miran alrededor, y al acariciarlas voltean la carita al lado contrario, cierran los ojitos y mueven la cola
    this.focoT = Math.max(0, (this.focoT || 0) - dt);
    this.camK = lerp(this.camK || 0, this.petMode && this.focoT > 0 ? 1 : 0, Math.min(1, dt * (this.focoT > 0 ? 3.5 : 2)));
    this.pets.forEach(pt => {
      pt.hop = Math.max(0, pt.hop - dt * 2.2); pt.mimo = Math.max(0, pt.mimo - dt);
      pt.mk = lerp(pt.mk, pt.mimo > 0 ? 1 : 0, Math.min(1, dt * 6)); const k = pt.mk, b = pt.grp.userData.body;
      pt.grp.position.y = pt.y + Math.abs(Math.sin(pt.hop * Math.PI * 2)) * 0.5 * (pt.hop > 0 ? 1 : 0) + Math.abs(Math.sin(t * 2.2 + pt.ph)) * 0.07 * (1 - k);
      b.rotation.z = Math.sin(t * 3 + pt.ph) * 0.06 * (1 - k) + (pt.hop > 0 ? Math.sin(pt.hop * 20) * 0.15 : 0) + (pt.feed ? 0 : -pt.side * 0.12 * k);
      b.scale.y = 1 + Math.sin(t * 2.4 + pt.ph) * 0.025 + (pt.feed ? 0 : Math.sin(t * 18) * 0.012 * k);   // ronroneo
      if (pt.cab) {
        const mira = Math.sin(t * 0.6 + pt.ph) * 0.35 + Math.sin(t * 1.7 + pt.ph * 3) * 0.08;
        const yObj = pt.feed ? 0 : -pt.side * 0.7 + Math.sin(t * 5) * 0.08, zObj = pt.feed ? 0 : pt.side * 0.38, xObj = pt.feed ? 0.5 + Math.abs(Math.sin(t * 12)) * 0.12 : -0.15;
        pt.cab.rotation.y = lerp(mira, yObj, k); pt.cab.rotation.z = lerp(Math.sin(t * 0.9 + pt.ph) * 0.06, zObj, k); pt.cab.rotation.x = lerp(0, xObj, k);
        pt.ojos.forEach(o => { o.scale.y = lerp(1, pt.feed ? 1 : 0.25, k); });
      }
      if (pt.cola) { pt.cola.rotation.z = pt.cola0.z + Math.sin(t * (3 + k * 12) + pt.ph) * (0.25 + k * 0.45); }
    });
    // Manita que soba a la mascota
    if (this.mano) {
      const f = this.foco, on = this.petMode && f && f.mimo > 0 && !f.feed, so = this.sobando; this.mano.visible = !!on;
      if (so && so.pos) { so.pt.mimo = Math.max(so.pt.mimo, 0.3); this.mano.visible = true; this.mano.position.copy(so.pos); so.pt.cab && (so.pt.cab.rotation.x += (so.hy || 0) * 0.3); }
      else if (on) { const d = DIRS.pets, q = f.grp.position, s = f.side, w = Math.sin(t * 9); this.mano.position.set(q.x - d[0] * 0.55 + d[1] * s * 0.45, f.y + 1.05 + w * 0.12, q.z - d[1] * 0.55 - d[0] * s * 0.45 * -1); }
    }
    if (this.follower) updateFollower(this.follower, dt);
    // Nieve alrededor de la jugadora
    const sp = this.snow.geometry.attributes.position.array;
    for (let i = 1; i < sp.length; i += 3) { sp[i] -= dt * 2.2; if (sp[i] < -2) sp[i] = 26; }
    this.snow.geometry.attributes.position.needsUpdate = true;
    this.snow.position.set(p.pos.x, Math.max(-4, p.pos.y - 6), p.pos.z);
    this.snow.visible = !Nieve.on && !!CONFIG.NIEVE_LOBBY && !(GuatemalaWorldSync.s && GuatemalaWorldSync.s.llueve);   // en Guatemala no nieva: la nieve queda opcional
    if (this.cartelRoto) this.cartelRoto.rotation.z = -0.08 + Math.sin(t * 1.3) * 0.05;
    Cuadrilla.update(dt);
    Nieve.update(dt);
  },
  actions() {
    const a = [{ id: 'jump', icon: '🦘', label: 'Saltar', key: 'Space', cls: 'blue', fn: () => { G.player.jumpQ = 0.16; } }];
    const it = G.near;
    if (it) a.push({ id: 'int' + it.id, icon: it.icon || '✨', label: it.label, alSoltar: it.alSoltar, key: 'KeyE', cls: it.cls || '', fn: it.fn });
    return a.concat(Nieve.acciones());
  },
  refresh() {
    const S = Save.data.ep1;
    this.lockMeshes.forEach((m, i) => { m.material.color.setHex(S.locks[i] ? 0x8fe3b0 : 0xff8fab); m.rotation.z = S.locks[i] ? 0.5 : 0; });
    const pet = S.pet ? ' · ' + CONFIG.MASCOTAS[S.pet].emoji : '';
    UI.top(S.locks.map(l => l ? '🔓' : '🔒').join(' ') + pet);
    const n = S.locks.filter(Boolean).length;
    UI.hint(S.chestOpened ? 'Explora: visita la Casa 🏠 o el Portal del 31 🌀' : n === 3 ? '¡Ve al cofre del centro! 🎁' : `Completa las estaciones (${n}/3) para abrir el cofre`);
    if (this.portalNum) this.portalNum.material.opacity = S.chestOpened ? 1 : 0.5;
  },
  unlock(i) {
    const S = Save.data.ep1; const first = !S.locks[i];
    S.locks[i] = true; Save.commit(); this.refresh();
    if (!first) return;
    if (typeof Sonido !== 'undefined') Sonido.fx('candado', { vol: 0.7 });
    Sfx.unlock(); G.puff('🔓', G.player.pos.clone().add(new V3(0, 2.2, 0)), 5, 0.8);
    UI.toast(S.locks.every(Boolean) ? '🔓 ¡Los 3 candados abiertos! Vuelve al cofre 🎁' : `🔓 ¡Candado ${i + 1} abierto!`, 3200);
  },

  /* ---------- Estación 1: mascotas ---------- */
  enterPets() {
    this.petMode = true; G.busy = true; Input.reset();
    G.player.group.visible = false; if (this.follower) this.follower.grp.visible = false;
    const y = this.petY;
    G.cam.override = cam => {
      G.player.group.visible = false;
      const hf = Math.atan(Math.tan(cam.fov * Math.PI / 360) * cam.aspect), dist = clamp(3.9 / Math.tan(hf), 6.5, 16);
      const row = this.ISL.pets.d + 2, c = PT('pets', row - dist), l = PT('pets', row), port = cam.aspect < 1;
      const cp = new V3(c.x, y + (port ? 4.2 : 2.2), c.z), lk = new V3(l.x, y + (port ? -1.4 : 0.5), l.z);
      // Primer plano de la mascota que está acariciando
      const f = this.foco, k = this.camK || 0;
      if (f && k > 0.001) {
        const q = f.grp.position, d = DIRS.pets;
        cp.lerp(new V3(q.x - d[0] * (port ? 3.6 : 2.7), y + (port ? 2.4 : 1.5), q.z - d[1] * (port ? 3.6 : 2.7)), k);
        lk.lerp(new V3(q.x, y + (port ? -0.35 : 0.75), q.z), k);
      }
      cam.position.copy(cp); cam.lookAt(lk);
    };
    if (!this.mano) { this.mano = G.emojiSprite('🤚', 0.5); this.mano.material.depthTest = false; this.mano.renderOrder = 999; this.mano.visible = false; G.scene.add(this.mano); }
    this.renderCards(); UI.show('ov-pets'); UI.top(''); UI.hint('');
    Input.onTap = (x, y2) => {
      const rc = new THREE.Raycaster();
      rc.setFromCamera(new THREE.Vector2(x / innerWidth * 2 - 1, -(y2 / innerHeight) * 2 + 1), G.camera);
      let best = null, bd = 1e9;
      let punto = null;
      this.pets.forEach(pt => { const h = rc.intersectObject(pt.grp, true)[0]; if (h && h.distance < bd) { bd = h.distance; best = pt; punto = h.point; } });
      // ¿De qué lado la tocó? (izquierda o derecha en la pantalla)
      if (best) { const der = new V3().setFromMatrixColumn(G.camera.matrixWorld, 0); this.giveLove(best, punto.clone().sub(best.grp.position).dot(der) >= 0 ? 1 : -1); }
    };
    // Sobar libre: pone el dedo sobre una mascota y la manita sigue su dedo; la mascota reacciona al mismo tiempo
    Input.onDrag = (fase, x, y2) => this.sobar(fase, x, y2);
  },
  sobar(fase, x, y2) {
    if (!this.petMode) return false;
    const rc = new THREE.Raycaster(), cam = G.camera;
    rc.setFromCamera(new THREE.Vector2(x / innerWidth * 2 - 1, -(y2 / innerHeight) * 2 + 1), cam);
    if (fase === 'down') {
      if (this.tool === 'feed') return false;                 // con comida se sigue tocando normal
      let best = null, bd = 1e9;
      this.pets.forEach(pt => { const h = rc.intersectObject(pt.grp, true)[0]; if (h && h.distance < bd) { bd = h.distance; best = pt; } });
      if (!best) return false;
      this.sobando = { pt: best, x, y: y2, mov: 0, ac: 0, last: null };
      this.foco = best; this.focoT = 2.4; best.feed = false;
    }
    const s = this.sobando; if (!s) return false;
    const pt = s.pt;
    if (fase === 'up') {
      // Si casi no movió el dedo, cuenta como un toque normal
      if (s.mov < 0.25) this.giveLove(pt, s.hx >= 0 ? 1 : -1); else pt.mimo = 0.7;
      this.sobando = null; return true;
    }
    // La mano va en un plano frente a la cabecita, mirando a la cámara
    const cabeza = pt.cab ? pt.cab.getWorldPosition(new V3()) : pt.grp.position.clone().add(new V3(0, 0.85, 0));
    const n = new V3().setFromMatrixColumn(cam.matrixWorld, 2), plano = new THREE.Plane().setFromNormalAndCoplanarPoint(n, cabeza.clone().addScaledVector(n, 0.45));
    const p = rc.ray.intersectPlane(plano, new V3()); if (!p) return true;
    const der = new V3().setFromMatrixColumn(cam.matrixWorld, 0), arr = new V3().setFromMatrixColumn(cam.matrixWorld, 1), off = p.clone().sub(cabeza);
    s.hx = clamp(off.dot(der) / 0.55, -1, 1); s.hy = clamp(off.dot(arr) / 0.55, -1, 1); s.pos = p;
    if (s.last) {
      const d = p.distanceTo(s.last); s.mov += d; s.ac += d;
      // Cada caricia (un tramo de sobada) le sube el cariño, con corazoncitos
      if (s.ac > 0.7) {
        s.ac = 0; pt.love = Math.min(100, pt.love + 5); Sfx.love(); G.puff('💖', cabeza.clone().add(new V3(0, 0.5, 0)), 1, 0.4);
        // Su sonidito (ronroneo, gemidito…) sin repetirse a cada rato
        if (typeof Sonido !== 'undefined' && G.time - (pt.sonT || -9) > 2.2) { pt.sonT = G.time; Sonido.mascota(pt.type, pt.grp.position, true); }
        pt.card.querySelector('.bar i').style.width = pt.love + '%';
        const b = pt.card.querySelector('button');
        if (pt.love >= 100 && b.disabled) { b.disabled = false; Sfx.unlock(); UI.toast(`${CONFIG.MASCOTAS[pt.type].emoji} ¡${CONFIG.MASCOTAS[pt.type].nombre} te adora! Ya puedes adoptarla`, 2600); }
      }
    }
    s.last = p; pt.mimo = 0.6; pt.side = s.hx; this.focoT = 2.4;
    return true;
  },
  exitPets() {
    this.petMode = false; G.busy = false; G.cam.override = null; Input.onTap = null; Input.onDrag = null; this.sobando = null; UI.hide('ov-pets');
    G.player.group.visible = true; if (this.follower) this.follower.grp.visible = true;
    this.refresh();
  },
  renderCards() {
    const box = $('#pet-cards'); box.innerHTML = '';
    this.pets.forEach(pt => {
      const m = CONFIG.MASCOTAS[pt.type], d = document.createElement('div'); d.className = 'pet-card';
      d.innerHTML = `<div class="pc-name">${m.emoji} ${esc(m.nombre)}</div><div class="pc-desc">${esc(m.desc)}</div><div class="bar"><i style="width:${pt.love}%"></i></div><button class="btn" ${pt.love >= 100 ? '' : 'disabled'}>💖 Adoptar</button>`;
      d.addEventListener('pointerdown', e => { if (e.target.tagName !== 'BUTTON') this.giveLove(pt); });
      d.querySelector('button').addEventListener('click', () => this.adopt(pt));
      pt.card = d; box.appendChild(d);
    });
  },
  // Separa la cabeza (orejas, ojos, hocico) en su propio grupo para que pueda voltear la carita, y ubica la cola
  articular(g) {
    if (g.userData.body.userData.art) return g.userData.body.userData.art;   // las de Sculta ya vienen articuladas
    const b = g.userData.body, cab = new THREE.Group(); cab.position.set(0, 0.85, 0.38); b.add(cab);
    let cola = null; const ojos = [];
    b.children.slice().forEach(m => {
      if (m === cab) return;
      const p = m.position;
      if (p.y >= 0.62 && p.z >= 0.1) { b.remove(m); p.sub(cab.position); cab.add(m); if (m.geometry && m.geometry.parameters && m.geometry.parameters.radius === 0.065) ojos.push(m); }
      else if (p.z < -0.45 && p.y > 0.5) cola = m;
    });
    return { cab, cola, ojos, cola0: cola ? cola.rotation.clone() : null };
  },
  giveLove(pt, side) {
    if (!this.petMode) return;
    const feed = this.tool === 'feed';
    // Al tocarla: la cámara se acerca a ella y voltea la carita hacia el lado contrario de donde la soban
    pt.mimo = feed ? 1.4 : 1.8; pt.feed = feed; pt.side = side || (Math.random() < 0.5 ? -1 : 1);
    this.foco = pt; this.focoT = 2.4;
    pt.love = Math.min(100, pt.love + (feed ? 14 : 9)); pt.hop = feed ? 0 : 0.6;
    const pos = pt.grp.position.clone().add(new V3(0, 1.3, 0));
    if (feed) { Sfx.nom(); G.puff(pt.type === 'gato' ? '🐟' : pt.type === 'perro' ? '🦴' : '🍓', pos, 2, 0.6); } else { Sfx.love(); G.puff('💖', pos, 3, 0.55); }
    if (typeof Sonido !== 'undefined' && G.time - (pt.sonT || -9) > 1.2) { pt.sonT = G.time; Sonido.mascota(pt.type, pt.grp.position, !feed && Math.random() < 0.5); }
    pt.card.querySelector('.bar i').style.width = pt.love + '%';
    const b = pt.card.querySelector('button');
    if (pt.love >= 100 && b.disabled) { b.disabled = false; Sfx.unlock(); UI.toast(`${CONFIG.MASCOTAS[pt.type].emoji} ¡${CONFIG.MASCOTAS[pt.type].nombre} te adora! Ya puedes adoptarla`, 2600); }
  },
  adopt(pt) {
    const S = Save.data.ep1; S.pet = pt.type; Save.commit(); Correo.adopcion();
    G.scene.remove(pt.grp); this.pets = this.pets.filter(x => x !== pt);
    this.exitPets();
    this.follower = makeFollower(pt.type, false, pt.grp.position.x, this.petY, pt.grp.position.z);
    if (typeof Sonido !== 'undefined') Sonido.mascota(pt.type, pt.grp.position, false);
    UI.toast(`${CONFIG.MASCOTAS[pt.type].emoji} ¡${CONFIG.MASCOTAS[pt.type].nombre} ahora te sigue a todas partes!`, 3000);
    setTimeout(() => this.unlock(0), 1400);
  },

  /* ---------- Cofre ---------- */
  tryChest() {
    const S = Save.data.ep1, n = S.locks.filter(Boolean).length;
    if (n < 3) { Sfx.error(); UI.toast(`🔒 Te faltan ${3 - n} candado${3 - n > 1 ? 's' : ''}`); return; }
    this.lidOpen = true; G.puff('✨', new V3(0, 2, 0), 8, 0.8);
    if (!(typeof Sonido !== 'undefined' && Sonido.fx('cofre-abre', { vol: 0.8, varia: 0 }))) Sfx.unlock(); else setTimeout(() => Sfx.unlock(), 350);
    G.busy = true; setTimeout(() => Chest.open(), 700);
  },

  /* ---------- Cuenta regresiva ---------- */
  showCountdown(force) {
    G.busy = true; Input.reset(); this.cdForce = !!force || Main.pruebaDV;
    G.cam.override = cam => { cam.position.set(Math.sin(G.time * 0.4) * 1.6, 3.4 + Math.sin(G.time * 0.6) * 0.3, cam.aspect < 1 ? 1 : 5); cam.lookAt(0, cam.aspect < 1 ? 1.2 : 2.6, 17); };
    UI.show('ov-countdown');
    const pad = n => String(n).padStart(2, '0');
    const tick = () => {
      const ms = CONFIG.FECHA_EP2.getTime() - Date.now(), left = Math.max(0, ms), s = Math.floor(left / 1000);
      $('#cd-d').textContent = pad(Math.floor(s / 86400)); $('#cd-h').textContent = pad(Math.floor(s / 3600) % 24);
      $('#cd-m').textContent = pad(Math.floor(s / 60) % 60); $('#cd-s').textContent = pad(s % 60);
      const ready = ms <= 0;
      $('#cd-msg').textContent = ready ? '¡Llegó el 31! El portal está abierto… 🎆'
        : this.cdForce ? '🛠️ Modo prueba: el portal está abierto para ti.'
          : 'Vuelve cuando el reloj llegue a cero: aquí continúa tu aventura. ✨';
      $('#cd-enter').style.display = ready || this.cdForce ? 'block' : 'none';
    };
    clearInterval(this.cdTimer); tick(); this.cdTimer = setInterval(tick, 250);
  },
  hideCountdown() { clearInterval(this.cdTimer); this.cdTimer = null; UI.hide('ov-countdown'); G.cam.override = null; G.busy = false; }
};
G.modes.lobby = Ep1;

/* ------------------------------------------------ Estación 2: PINTURA */
const Paint = {
  cv: null, ctx: null, color: '#ff4fa3', size: 6, mode: 'brush', sticker: '⭐', undo: [], id: null, last: null, BG: '#fffaf2', N: 768,
  step: 0, tmp: [], MIN: 25,
  COLORS: ['#ff4fa3', '#ff2d55', '#ff9f1c', '#ffe14d', '#3dff8f', '#22e0ff', '#4d7cff', '#b06bff', '#ffb3d9', '#bde0fe', '#caffbf', '#fdffb6', '#ffffff', '#2b2b3a'],
  STICKERS: ['⭐', '💖', '🎄', '🌸', '🦋', '✨', '🎁', '🐾', '🌈', '☃️'],

  init() {
    const cv = this.cv = $('#paint-canvas'); this.ctx = cv.getContext('2d');
    const cols = $('#paint-colors');
    this.COLORS.forEach((c, i) => {
      const b = document.createElement('button'); b.className = 'sw' + (i === 0 ? ' on' : ''); b.style.background = c; b.style.color = c;
      b.addEventListener('click', () => { this.color = c; this.mode = 'brush'; this.mark(b); Sfx.click(); });
      cols.appendChild(b);
    });
    const st = $('#paint-stickers');
    this.STICKERS.forEach(s => {
      const b = document.createElement('button'); b.className = 'tool stk'; b.textContent = s;
      b.addEventListener('click', () => { this.sticker = s; this.mode = 'sticker'; this.mark(b); Sfx.click(); });
      st.appendChild(b);
    });
    document.querySelectorAll('#paint-tools .sz').forEach(b => b.addEventListener('click', () => {
      this.size = +b.dataset.size; document.querySelectorAll('#paint-tools .sz').forEach(x => x.classList.toggle('on', x === b)); Sfx.click();
    }));
    $('#paint-eraser').addEventListener('click', e => { this.mode = 'eraser'; this.mark(e.currentTarget); Sfx.click(); });
    $('#paint-undo').addEventListener('click', () => { const u = this.undo.pop(); if (u) this.ctx.putImageData(u, 0, 0); this.check(); Sfx.click(); });
    $('#paint-clear').addEventListener('click', () => { this.snap(); this.clear(); this.check(); Sfx.click(); });
    $('#paint-close').addEventListener('click', () => this.close());
    $('#paint-save').addEventListener('click', () => this.save());

    cv.addEventListener('pointerdown', e => {
      e.preventDefault(); if (this.id !== null) return;
      try { cv.setPointerCapture(e.pointerId); } catch (_) { }
      this.snap(); const p = this.pos(e);
      if (this.mode === 'sticker') { this.stamp(p); this.check(); return; }
      this.id = e.pointerId; this.last = p; this.line(p, p);
    });
    cv.addEventListener('pointermove', e => {
      if (e.pointerId !== this.id) return; e.preventDefault();
      const evs = e.getCoalescedEvents ? e.getCoalescedEvents() : [e];
      (evs.length ? evs : [e]).forEach(ev => { const p = this.pos(ev); this.line(this.last, p); this.last = p; });
    });
    const up = e => { if (e.pointerId === this.id) { this.id = null; this.check(); } };
    cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
    addEventListener('resize', () => this.fit());
  },
  mark(b) { document.querySelectorAll('#paint-colors .sw,#paint-stickers .stk,#paint-eraser').forEach(x => x.classList.toggle('on', x === b)); },
  pos(e) { const r = this.cv.getBoundingClientRect(); return { x: (e.clientX - r.left) / r.width * this.N, y: (e.clientY - r.top) / r.height * this.N }; },
  snap() { try { this.undo.push(this.ctx.getImageData(0, 0, this.N, this.N)); if (this.undo.length > 6) this.undo.shift(); } catch (e) { } },
  clear() { this.ctx.fillStyle = this.BG; this.ctx.fillRect(0, 0, this.N, this.N); },
  line(a, b) {
    const x = this.ctx, er = this.mode === 'eraser';
    x.strokeStyle = er ? this.BG : this.color; x.lineWidth = (er ? this.size * 2.2 : this.size) * (this.N / 384);
    x.lineCap = x.lineJoin = 'round'; x.beginPath(); x.moveTo(a.x, a.y); x.lineTo(b.x + 0.01, b.y + 0.01); x.stroke();
  },
  stamp(p) {
    const x = this.ctx; x.font = `${60 + this.size * 4}px serif`; x.textAlign = 'center'; x.textBaseline = 'middle';
    x.fillText(this.sticker, p.x, p.y); Sfx.pop();
  },
  fit() {
    const w = $('#paint-wrap'); if (!w.clientWidth) return;
    const s = Math.max(120, Math.min(w.clientWidth, w.clientHeight) - 10);
    this.cv.style.width = this.cv.style.height = s + 'px';
  },
  // Son 3 dibujos seguidos (CONFIG.DIBUJOS). Cada uno se acepta tal cual quede, pero hay que haber pintado algo.
  open() {
    UI.open('ov-paint'); this.step = 0;
    this.tmp = (Save.data.ep1.drawings || []).slice(0, 3); while (this.tmp.length < 3) this.tmp.push(null);
    this.load(); requestAnimationFrame(() => this.fit());
  },
  load() {
    const D = CONFIG.DIBUJOS, i = this.step, last = i >= D.length - 1;
    this.undo = []; this.id = null; this.clear();
    $('#paint-title').textContent = `🎨 Dibujo ${i + 1} de ${D.length}`;
    $('#paint-prompt').textContent = D[i];
    $('#paint-save').textContent = last ? '💾 Guardar mis 3 dibujos' : 'Siguiente dibujo ➜';
    const d = this.tmp[i];
    if (d) { const im = new Image(); im.onload = () => { if (this.step === i) { this.ctx.drawImage(im, 0, 0, this.N, this.N); this.check(); } }; im.src = d; }
    this.check();
  },
  // Detector de trazos reales: cuenta los píxeles que ya no son papel en una copia reducida del lienzo.
  check() {
    const s = this.small || (this.small = document.createElement('canvas')); s.width = s.height = 96;
    const x = s.getContext('2d'); x.drawImage(this.cv, 0, 0, 96, 96);
    const d = x.getImageData(0, 0, 96, 96).data; let n = 0;
    for (let i = 0; i < d.length; i += 4) if (Math.abs(d[i] - 255) + Math.abs(d[i + 1] - 250) + Math.abs(d[i + 2] - 242) > 40) n++;
    $('#paint-save').disabled = n < this.MIN;
    return n;
  },
  close() { UI.close('ov-paint'); },
  save() {
    if (this.check() < this.MIN) { Sfx.error(); UI.toast('✏️ ¡Primero dibuja algo!'); return; }
    // JPEG liviano (unos 60–120 KB): con PNG los 3 dibujos llenaban la memoria del teléfono y ya no se guardaba nada
    let url = this.cv.toDataURL('image/jpeg', 0.85);
    if (url.length > 220000) url = this.cv.toDataURL('image/jpeg', 0.7);
    this.tmp[this.step] = url;
    if (this.step < CONFIG.DIBUJOS.length - 1) { this.step++; Sfx.unlock(); this.load(); UI.toast(`✅ ¡Guardado! Vamos con el dibujo ${this.step + 1}`, 1800); return; }
    const S = Save.data.ep1, prev = S.drawings, prevD = S.drawing;
    S.drawings = this.tmp.slice(); S.drawing = this.tmp[2];
    if (!Save.commit()) { S.drawings = prev; S.drawing = prevD; UI.toast('No se pudo guardar 😿 (memoria llena)'); return; }
    this.close(); Ep1.refreshEasel(); UI.toast('🖼️ ¡Tus 3 obras quedaron guardadas!', 2400);
    Correo.dibujos();
    setTimeout(() => Ep1.unlock(1), 900);
  }
};

/* ------------------------------------------------- Estación 3: ORÁCULO */
const Quiz = {
  i: 0, ans: [], preds: [], stopScan: null, raf: 0,
  open() { this.i = 0; this.ans = []; this.preds = []; UI.open('ov-quiz'); this.scan(); },
  quit() { if (this.stopScan) this.stopScan(); cancelAnimationFrame(this.raf); UI.close('ov-quiz'); },
  // Escáner biométrico de broma: hay que mantener el dedo 3 segundos
  scan() {
    const card = $('#quiz-card'), TXT = 'Pon tu dedo aquí y mantenlo presionado para escanear tu energía y leer tu futuro...';
    card.innerHTML = `<div class="q-prog">🔮 ESCÁNER BIOMÉTRICO DEL ORÁCULO</div>
      <div id="scan-pad"><div class="scan-laser"></div></div>
      <div class="scan-pct" id="scan-pct">0%</div>
      <div class="q-text" id="scan-txt">${TXT}</div>
      <button class="btn ghost" id="q-exit">Salir</button>`;
    const pad = $('#scan-pad'), pct = $('#scan-pct'), txt = $('#scan-txt');
    let t0 = 0, on = false, done = false;
    const loop = () => {
      if (!on) return;
      const k = Math.min(1, (performance.now() - t0) / 3000);
      pct.textContent = Math.round(k * 100) + '%';
      txt.textContent = k < 0.35 ? 'Escaneando tu huella… no la quites 👆' : k < 0.7 ? 'Midiendo tu energía… ⚡' : 'Consultando a los astros… ✨';
      if (k >= 1) { done = true; on = false; pad.classList.remove('on'); if (this.stopScan) this.stopScan(); Sfx.unlock(); setTimeout(() => this.predict(0), 350); return; }
      this.raf = requestAnimationFrame(loop);
    };
    const start = e => {
      e.preventDefault(); if (on || done) return;
      try { pad.setPointerCapture(e.pointerId); } catch (_) { }
      on = true; t0 = performance.now(); pad.classList.add('on'); this.stopScan = Sfx.scanStart(); loop();
    };
    const end = () => {
      if (!on || done) return;
      on = false; pad.classList.remove('on'); if (this.stopScan) this.stopScan(); cancelAnimationFrame(this.raf);
      pct.textContent = '0%'; txt.textContent = '¡No quites el dedo! Mantenlo presionado 3 segundos 👆'; Sfx.error();
    };
    pad.addEventListener('pointerdown', start); pad.addEventListener('touchstart', e => e.preventDefault(), { passive: false });
    pad.addEventListener('pointerup', end); pad.addEventListener('pointercancel', end); pad.addEventListener('contextmenu', e => e.preventDefault());
    $('#q-exit').addEventListener('click', () => this.quit());
  },
  predict(k) {
    const P = CONFIG.PREDICCIONES || [], card = $('#quiz-card'), last = k >= P.length - 1;
    if (!P.length) { this.fin(); return; }
    this.preds.push(P[k]);
    card.innerHTML = `<div class="q-prog">🔮 TU FUTURO (${k + 1} DE ${P.length})</div><div class="pred" id="pred-txt"></div>
      <button class="btn" id="pred-next">${last ? 'Listo ✨' : 'Otra predicción 🔮'}</button>
      ${last ? '' : '<button class="btn ghost" id="pred-skip">Ya estuvo ✨</button>'}`;
    const cancel = UI.typeText($('#pred-txt'), P[k], 32);
    $('#pred-txt').addEventListener('click', () => cancel(true));
    $('#pred-next').addEventListener('click', () => { cancel(false); Sfx.pop(); if (last) this.fin(); else this.predict(k + 1); });
    if (!last) $('#pred-skip').addEventListener('click', () => { cancel(false); this.fin(); });
  },
  // El Oráculo solo lee el dedo: después de las predicciones se abre el candado (ya no hay preguntas)
  fin() {
    UI.close('ov-quiz'); UI.toast('🔮 El Oráculo leyó tu huella…', 2200);
    Correo.oraculo(this.preds);
    setTimeout(() => Ep1.unlock(2), 900);
  },
  render() {
    const Q = CONFIG.PREGUNTAS, q = Q[this.i], card = $('#quiz-card');
    let h = `<div class="q-prog">🔮 PREGUNTA ${this.i + 1} DE ${Q.length}</div><div class="q-text">${esc(q.q)}</div>`;
    if (q.tipo === 'opcion') h += q.opciones.map((o, k) => `<button class="btn q-opt" data-k="${k}">${esc(o)}</button>`).join('');
    else h += `<textarea class="input" id="q-in" rows="4" maxlength="500" placeholder="${esc(q.placeholder || '')}"></textarea><button class="btn" id="q-next">Siguiente ➜</button>`;
    h += `<div class="q-msg" id="q-msg"></div><button class="btn ghost" id="q-exit">Salir (se pierde el avance)</button>`;
    card.innerHTML = h; card.scrollTop = 0;
    $('#q-exit').addEventListener('click', () => this.quit());
    if (q.tipo === 'opcion') {
      card.querySelectorAll('.q-opt').forEach(b => b.addEventListener('click', () => {
        const k = +b.dataset.k;
        if (q.correcta != null && k !== q.correcta) { Sfx.error(); b.classList.remove('shake'); void b.offsetWidth; b.classList.add('shake'); $('#q-msg').textContent = '¡Casi! Intenta otra vez 💕'; return; }
        b.classList.add('ok'); Sfx.pop(); card.querySelectorAll('.q-opt').forEach(x => x.disabled = true);
        setTimeout(() => this.next(q, q.opciones[k]), 450);
      }));
    } else {
      $('#q-next').addEventListener('click', () => {
        const v = $('#q-in').value.trim();
        if (!v) { Sfx.error(); $('#q-msg').textContent = 'Escribe algo, aunque sea cortito 🥺'; return; }
        Sfx.pop(); this.next(q, v);
      });
    }
  },
  next(q, a) {
    this.ans.push({ q: q.q, a });
    if (++this.i < CONFIG.PREGUNTAS.length) { this.render(); return; }
    Save.data.ep1.answers = this.ans; Save.commit();
    UI.close('ov-quiz'); UI.toast('🔮 El Oráculo guardó tus deseos…', 2200);
    Correo.oraculo(this.preds);
    setTimeout(() => Ep1.unlock(2), 900);
  }
};

/* ------------------------------------------------------ COFRE DEL 24 */
const Chest = {
  cancel: null,
  open() { UI.open('ov-chest'); this.envelope(); },
  envelope() {
    const c = $('#chest-card');
    c.innerHTML = `<h2>🎁 Cofre del 24</h2><div class="envelope" id="ch-env">💌</div><p><b>Toca la carta para abrirla</b></p>`;
    $('#ch-env').addEventListener('click', () => { Sfx.pop(); this.letter(); });
  },
  letter() {
    const c = $('#chest-card');
    c.innerHTML = `<h2>💌 Para ti</h2><div class="letter" id="ch-letter"></div><button class="btn" id="ch-next">Ver mi recompensa 🎁</button>`;
    this.cancel = UI.typeText($('#ch-letter'), CONFIG.CARTA_24, 28);
    $('#ch-letter').addEventListener('click', () => { if (this.cancel) this.cancel(true); });
    $('#ch-next').addEventListener('click', () => { if (this.cancel) this.cancel(false); Sfx.unlock(); this.entrega(); });
  },
  // Ya no hay cuponera: alguien viene corriendo con su regalo
  entrega() {
    const c = $('#chest-card');
    c.innerHTML = `<h2>🎁 Tu recompensa</h2><div class="entrega"><canvas id="ch-run" width="640" height="260"></canvas></div>
      <p class="entrega-txt">${esc(CONFIG.RECOMPENSA_24 || 'Tu recompensa de regalo estará en camino')}<span class="entrega-pts"></span></p>
      <p class="tiny">${esc(CONFIG.RECOMPENSA_24_NOTA || 'Alguien ya salió corriendo a llevártela 💨')}</p>
      <button class="btn big" id="ch-close">¡Lo espero! 💖</button>`;
    c.scrollTop = 0;
    $('#ch-close').addEventListener('click', () => this.close());
    const cv = $('#ch-run'), t0 = performance.now(), loop = () => { if (!cv.isConnected) return; this.corre(cv, (performance.now() - t0) / 1000); requestAnimationFrame(loop); };
    loop();
  },
  // Dibujo 2D: un muñequito corre sin parar cargando un regalo, con la ciudad pasando detrás
  corre(cv, t) {
    const x = cv.getContext('2d'), W = cv.width, H = cv.height, G0 = H - 46, v = t * 260;
    const sky = x.createLinearGradient(0, 0, 0, H); sky.addColorStop(0, '#2a1a5e'); sky.addColorStop(0.7, '#ff7fbf'); sky.addColorStop(1, '#ffc48a'); x.fillStyle = sky; x.fillRect(0, 0, W, H);
    x.fillStyle = 'rgba(255,255,255,0.9)'; for (let i = 0; i < 26; i++) { const sx = (i * 97.3 - v * 0.03) % W, sy = (i * 53.7) % (H * 0.5); x.globalAlpha = 0.4 + 0.5 * Math.abs(Math.sin(t * 2 + i)); x.fillRect((sx + W) % W, sy, 2, 2); } x.globalAlpha = 1;
    x.fillStyle = 'rgba(255,255,255,0.75)'; [0, 1, 2].forEach(i => { const cx = ((i * 260 - v * 0.12) % (W + 160) + W + 160) % (W + 160) - 80, cy = 40 + i * 22; x.beginPath(); x.arc(cx, cy, 18, 0, 7); x.arc(cx + 20, cy - 8, 22, 0, 7); x.arc(cx + 44, cy, 17, 0, 7); x.fill(); });
    for (let i = 0; i < 9; i++) { const bw = 70, bx = ((i * 92 - v * 0.35) % (W + 100) + W + 100) % (W + 100) - 90, bh = 50 + (i * 37) % 70; x.fillStyle = i % 2 ? '#4a2f86' : '#5b3aa0'; x.fillRect(bx, G0 - bh, bw, bh); x.fillStyle = '#ffe08a'; for (let wy = G0 - bh + 10; wy < G0 - 12; wy += 18) for (let wx = bx + 10; wx < bx + bw - 12; wx += 20) if ((wx + wy + i) % 3) x.fillRect(wx, wy, 9, 9); }
    x.fillStyle = '#3a2470'; x.fillRect(0, G0, W, H - G0); x.fillStyle = '#ffd1ec'; for (let i = 0; i < 10; i++) { const dx = ((i * 80 - v) % (W + 80) + W + 80) % (W + 80) - 40; x.fillRect(dx, G0 + 20, 40, 5); }
    // El corredor
    const cx = W * 0.46, ph = t * 12, bob = Math.abs(Math.sin(ph)) * 9, by = G0 - 58 - bob, leg = (a) => { const k = Math.sin(a), kn = Math.max(0, Math.cos(a)); x.beginPath(); x.moveTo(cx, by + 30); const kx = cx + k * 20, ky = by + 48 - kn * 6; x.lineTo(kx, ky); x.lineTo(kx - 10 + k * 8 - kn * 12, Math.min(G0 - 2, ky + 20 - kn * 10)); x.stroke(); };
    x.fillStyle = 'rgba(0,0,0,0.25)'; x.beginPath(); x.ellipse(cx, G0 + 4, 30 - bob, 6, 0, 0, 7); x.fill();
    x.lineCap = 'round'; x.lineJoin = 'round'; x.lineWidth = 11; x.strokeStyle = '#2b2d6e'; leg(ph + Math.PI); x.strokeStyle = '#3b3fa0'; leg(ph);
    x.save(); x.translate(cx, by + 8); x.rotate(0.22); x.fillStyle = '#ff4fa3'; x.beginPath(); x.roundRect ? x.roundRect(-15, -22, 30, 48, 12) : x.rect(-15, -22, 30, 48); x.fill(); x.restore();
    x.fillStyle = '#ffd9bf'; x.beginPath(); x.arc(cx + 10, by - 28, 17, 0, 7); x.fill();
    x.fillStyle = '#3a2418'; x.beginPath(); x.arc(cx + 7, by - 34, 17, Math.PI * 0.95, Math.PI * 1.95); x.fill(); x.fillRect(cx - 12, by - 36, 8, 16 + Math.sin(ph) * 3);
    x.fillStyle = '#2a1a22'; x.beginPath(); x.arc(cx + 18, by - 29, 2.6, 0, 7); x.fill(); x.strokeStyle = '#c0392b'; x.lineWidth = 2.5; x.beginPath(); x.arc(cx + 17, by - 22, 5, 0.2, 2.2); x.stroke();
    // Brazos estirados cargando el regalo al frente
    const gx = cx + 52, gy = by - 16 + Math.sin(ph * 2) * 3;
    x.strokeStyle = '#ffd9bf'; x.lineWidth = 9; x.beginPath(); x.moveTo(cx + 6, by + 2); x.lineTo(gx - 16, gy + 22); x.stroke(); x.beginPath(); x.moveTo(cx + 2, by + 8); x.lineTo(gx - 10, gy + 30); x.stroke();
    // El regalo se sacude solito cada poco (en bucle), como si algo se moviera adentro; la tapa
    // apenas se levanta y solo se ve oscuro: no se alcanza a ver qué lleva
    const ciclo = (t % 2.6) / 2.6, act = ciclo < 0.32 ? Math.sin(ciclo / 0.32 * Math.PI) : 0;
    const sac = Math.sin(t * 38) * 0.16 * act, salto = act * 7, tapa = Math.max(0, Math.sin(ciclo / 0.32 * Math.PI * 2)) * act * 7;
    x.save(); x.translate(gx, gy - salto); x.rotate(Math.sin(ph) * 0.06 + sac); x.scale(1 + act * 0.05, 1 - act * 0.04);
    x.fillStyle = '#b06bff'; x.fillRect(-24, -4, 48, 36); x.fillStyle = '#9150e6'; x.fillRect(-24, 24, 48, 8);
    x.fillStyle = '#ffe08a'; x.fillRect(-5, -4, 10, 36); x.fillRect(-24, 10, 48, 7);
    // Rendija oscura bajo la tapa y la tapa que brinca
    if (tapa > 0.5) { x.fillStyle = '#1a0d2e'; x.fillRect(-23, -4 - tapa, 46, tapa + 1); }
    x.save(); x.translate(0, -tapa); x.rotate(-sac * 0.8);
    x.fillStyle = '#c487ff'; x.fillRect(-27, -12, 54, 10); x.fillStyle = '#ffe08a'; x.fillRect(-5, -12, 10, 10);
    x.strokeStyle = '#ffe08a'; x.lineWidth = 5; x.beginPath(); x.ellipse(-9, -18, 9, 6, -0.5 - act * 0.3, 0, 7); x.stroke(); x.beginPath(); x.ellipse(9, -18, 9, 6, 0.5 + act * 0.3, 0, 7); x.stroke();
    x.restore(); x.restore();
    // Signos de que se movió: rayitas y un "?" que salta y se desvanece
    if (act > 0.05) {
      x.strokeStyle = `rgba(255,255,255,${act})`; x.lineWidth = 3;
      [[-34, -6, -42, -12], [34, -6, 42, -12], [-34, 10, -43, 10], [34, 10, 43, 10]].forEach(l => { x.beginPath(); x.moveTo(gx + l[0], gy - salto + l[1]); x.lineTo(gx + l[2], gy - salto + l[3]); x.stroke(); });
    }
    const kq = ciclo < 0.55 ? ciclo / 0.55 : 1;
    if (kq < 1) { x.globalAlpha = Math.sin(kq * Math.PI); x.fillStyle = '#fff'; x.font = 'bold 22px sans-serif'; x.fillText('?', gx + 18, gy - 34 - kq * 22); x.globalAlpha = 1; }
    // Polvito, líneas de velocidad y corazones que va dejando atrás
    x.strokeStyle = 'rgba(255,255,255,0.7)'; x.lineWidth = 3; for (let i = 0; i < 5; i++) { const lx = cx - 60 - ((t * 300 + i * 47) % 150), ly = by - 30 + i * 18; x.globalAlpha = 0.7 - ((t * 300 + i * 47) % 150) / 220; x.beginPath(); x.moveTo(lx, ly); x.lineTo(lx - 34, ly); x.stroke(); }
    x.font = '22px serif'; for (let i = 0; i < 4; i++) { const k = ((t * 0.7 + i * 0.25) % 1); x.globalAlpha = 1 - k; x.fillText(i % 2 ? '💖' : '✨', cx - 40 - k * 190, by - 10 - k * 46 + Math.sin(k * 9 + i) * 8); }
    x.globalAlpha = 1;
  },
  close() {
    const S = Save.data.ep1; S.chestOpened = true; Save.commit();
    UI.hide('ov-chest'); Ep1.refresh(); Correo.cofre();
    // Después del cofre: La caída (en el lobby flotante) o, si no toca, el suelo seguro y el reloj del 31
    UI.fade(() => Caida.despuesDelCofre());
  }
};
