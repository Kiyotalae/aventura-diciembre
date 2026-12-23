'use strict';
/* =====================================================================
   🐱🔨 GATOS RUGBY CONSTRUCTORES (para La caída y para después)
   · El modelo es el avatar R15 de Roblox (assets/modelos/gato-rugby/):
     15 piezas colgadas de "huesos" con los pivotes ART afinados. Caminan
     normal (piernas y brazos), como quedó en pruebas/gato-rugby.html.
   · También aquí: la camioneta pickup y el helicóptero hechos con bloques,
     y la Cuadrilla que se queda para siempre "arreglando" las escaleras.
   ===================================================================== */
const GatoRugby = {
  BASE: '../assets/modelos/gato-rugby/',
  ALTO: 1.95 / 2,                    // la mitad de Daniela
  plantilla: null, promesa: null,

  cargar() {
    if (this.promesa) return this.promesa;
    this.promesa = this._cargar().catch(e => { console.warn('[gato rugby] no cargó', e); this.promesa = null; throw e; });
    return this.promesa;
  },
  async _cargar() {
    if (!THREE.OBJLoader || !THREE.MTLLoader) throw new Error('faltan OBJLoader/MTLLoader');
    const base = this.BASE;
    let mtl = await (await fetch(base + 'avatar.mtl')).text(); const obj = await (await fetch(base + 'avatar.obj')).text();
    const hs = [...new Set((mtl.match(/^\s*map_Kd\s+(\S+)/gim) || []).map(l => l.trim().split(/\s+/)[1]))];
    hs.forEach(h => { mtl = mtl.split(h).join(base + h + '.png'); });
    mtl = mtl.split('\n').filter(l => !/^\s*(map_d|d|map_Ke|map_Ns|map_Ka|map_bump|bump|Ke)\s/i.test(l)).join('\n');
    const mats = new THREE.MTLLoader().parse(mtl, ''); mats.preload();
    const o = new THREE.OBJLoader().setMaterials(mats).parse(obj);
    const trabajos = [];
    Object.keys(mats.materialsInfo).forEach(n => {
      const info = mats.materialsInfo[n], mt = mats.materials[n]; if (!mt) return;
      const kd = (info.kd || [1, 1, 1]).map(v => Math.round(Math.min(1, Math.max(0, v)) * 255));
      const nuevo = mat(0xffffff, { side: THREE.DoubleSide }); nuevo.userData.k = (info.map_kd || '') + '|' + kd;
      o.traverse(m => { if (m.isMesh && m.material === mt) m.material = nuevo; });
      if (!info.map_kd) { nuevo.color.setRGB(kd[0] / 255, kd[1] / 255, kd[2] / 255); return; }
      trabajos.push(new Promise(ok => { const im = new Image(); im.onload = () => {
        const c = document.createElement('canvas'); c.width = im.naturalWidth; c.height = im.naturalHeight; const x = c.getContext('2d');
        x.fillStyle = `rgb(${kd})`; x.fillRect(0, 0, c.width, c.height); x.drawImage(im, 0, 0);
        const t = new THREE.CanvasTexture(c); t._keep = true; nuevo.map = t; nuevo.needsUpdate = true; ok(); }; im.onerror = ok; im.src = info.map_kd; }));
    });
    await Promise.all(trabajos);
    // Que no se borren al cambiar de escena (la plantilla se reutiliza)
    o.traverse(m => { if (m.isMesh) m.material._keep = true; });
    this.unir(o); this.plantilla = o; return o;
  },
  // Une las 15 piezas en una sola malla con esqueleto (un gato = un dibujo) y sus texturas en una imagen
  unir(o) {
    const bb = new THREE.Box3().setFromObject(o), y0 = bb.min.y, L = [], celdas = new Map(), huesos = Object.values(this.PIEZAS);
    o.traverse(m => { if (m.isMesh) { L.push(m); if (!celdas.has(m.material.userData.k)) celdas.set(m.material.userData.k, { i: celdas.size, M: m.material }); } });
    const n = celdas.size, T = n > 4 ? 512 : 1024, c = document.createElement('canvas'), x = c.getContext('2d'); c.width = T * n; c.height = T;
    celdas.forEach(({ i, M }) => { if (M.map) x.drawImage(M.map.image, i * T, 0, T, T); else { x.fillStyle = '#' + M.color.getHexString(); x.fillRect(i * T, 0, T, T); } });
    const p = [], q = [], u = [], si = [], sw = [];
    L.forEach(m => {
      const e = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry, a = e.attributes, h = Math.max(0, huesos.indexOf(this.PIEZAS[m.name] || 'torso')), i = celdas.get(m.material.userData.k).i;
      for (let k = 0; k < a.position.count; k++) { p.push(a.position.getX(k), a.position.getY(k) - y0, a.position.getZ(k)); q.push(a.normal.getX(k), a.normal.getY(k), a.normal.getZ(k)); u.push((i + clamp(a.uv.getX(k), 0.002, 0.998)) / n, clamp(a.uv.getY(k), 0.002, 0.998)); si.push(h, 0, 0, 0); sw.push(1, 0, 0, 0); }
    });
    const g = new THREE.BufferGeometry(); [['position', p, 3], ['normal', q, 3], ['uv', u, 2], ['skinWeight', sw, 4]].forEach(([k, a, s]) => g.setAttribute(k, new THREE.Float32BufferAttribute(a, s))); g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(si, 4));
    const t = new THREE.CanvasTexture(c); t._keep = true; t.anisotropy = 4; const M = mat(0xffffff, { map: t, side: THREE.DoubleSide, skinning: true }); M._keep = true;
    this.piel = { g, M, huesos, alto: bb.max.y - bb.min.y };
  },
  // Suelta la memoria de los esqueletos de la escena anterior
  limpiar() { (this._esq || []).forEach(e => e.dispose()); this._esq = []; },

  /* ----------------------------------------------------- esqueleto */
  PIEZAS: {
    Player1: 'cabeza', Player9: 'torso', Player8: 'cadera',
    Player4: 'brazoD', Player3: 'antebrazoD', Player2: 'manoD',
    Player6: 'brazoI', Player5: 'antebrazoI', Player7: 'manoI',
    Player15: 'musloD', Player14: 'piernaD', Player13: 'pieD',
    Player12: 'musloI', Player11: 'piernaI', Player10: 'pieI'
  },
  ART: {
    raiz: [0, 1.5, 0], cadera: [0, 1.5, 0.05], torso: [0, 1.75, 0.05], cabeza: [0, 2.68, 0.02],
    brazoD: [0.36, 2.58, -0.02], antebrazoD: [0.46, 1.92, -0.16], manoD: [0.49, 1.46, -0.28],
    brazoI: [-0.37, 2.58, -0.02], antebrazoI: [-0.46, 1.92, -0.16], manoI: [-0.49, 1.46, -0.28],
    musloD: [0.43, 1.45, -0.02], piernaD: [0.46, 0.56, -0.01], pieD: [0.47, 0.27, 0.05],
    musloI: [-0.43, 1.45, -0.02], piernaI: [-0.46, 0.56, -0.01], pieI: [-0.47, 0.27, 0.05]
  },
  PADRE: { torso: 'raiz', cadera: 'raiz', cabeza: 'torso', brazoD: 'torso', antebrazoD: 'brazoD', manoD: 'antebrazoD', brazoI: 'torso', antebrazoI: 'brazoI', manoI: 'antebrazoI',
    musloD: 'raiz', piernaD: 'musloD', pieD: 'piernaD', musloI: 'raiz', piernaI: 'musloI', pieI: 'piernaI' },

  // Gato listo: tipo 'martillo' | 'caja' | 'llave' | 'piloto'. Mira hacia +Z (como ella con yaw 0).
  // casco: color del casco (sin él, amarillo; null, sin casco). junta: quien sepa unir piezas en una malla (Campamento)
  crear(tipo, casco, junta) {
    if (!this.plantilla) return null;
    const ART = this.ART, PADRE = this.PADRE, piel = this.piel;
    const raizGrupo = new THREE.Group(), huesos = {};
    const hueso = n => {
      if (huesos[n]) return huesos[n];
      const g = new THREE.Group(), a = ART[n] || ART.raiz; huesos[n] = g;
      if (n === 'raiz') { g.position.set(a[0], a[1], a[2]); raizGrupo.add(g); }
      else { const p = hueso(PADRE[n] || 'raiz'), pa = ART[PADRE[n] || 'raiz']; g.position.set(a[0] - pa[0], a[1] - pa[1], a[2] - pa[2]); p.add(g); }
      return g;
    };
    hueso('raiz');
    // Todos los gatos comparten malla y textura; cada quien trae su esqueleto
    const cuero = new THREE.SkinnedMesh(piel.g, piel.M), esq = new THREE.Skeleton(piel.huesos.map(hueso), piel.huesos.map(n => new THREE.Matrix4().makeTranslation(-ART[n][0], -ART[n][1], -ART[n][2])));
    raizGrupo.add(cuero); cuero.bind(esq, new THREE.Matrix4()); cuero.raycast = () => { }; (this._esq || (this._esq = [])).push(esq);
    const escala = this.ALTO / piel.alto;
    const g = new THREE.Group(), giro = new THREE.Group(), cuerpo = new THREE.Group();
    raizGrupo.scale.setScalar(escala); cuerpo.add(raizGrupo); giro.add(cuerpo); giro.rotation.y = Math.PI; g.add(giro);
    if (tipo !== 'piloto') {
      const sh = new THREE.Mesh(new THREE.CircleGeometry(0.32, 20), new THREE.MeshBasicMaterial({ color: 0, transparent: true, opacity: 0.2, depthWrite: false }));
      sh.rotation.x = -Math.PI / 2; sh.position.y = 0.02; g.add(sh);
    }
    g.userData = { h: huesos, w: Math.random() * 6, w0: Math.random() * 9, cuerpo, escala, tipo, k: 0, ciclo: Math.random() };
    this.equipar(g, tipo, casco, junta);
    return g;
  },

  /* ------------------------------------------------------ accesorios */
  casco(color) {
    const g = new THREE.Group(), amarillo = mat(color || 0xffc21a, { emissive: 0x2a1c00 }), borde = mat(color ? new THREE.Color(color).multiplyScalar(0.88) : 0xf2ae00, { emissive: 0x201400 });
    const perfil = []; for (let i = 0; i <= 12; i++) { const a = i / 12 * Math.PI / 2; perfil.push(new THREE.Vector2(Math.cos(a) * 0.58, Math.sin(a) * 0.5)); }
    g.add(new THREE.Mesh(new THREE.LatheGeometry(perfil, 24), amarillo));
    const ala = new THREE.Mesh(new THREE.CylinderGeometry(0.66, 0.68, 0.05, 28), borde); ala.position.y = 0.01; g.add(ala);
    const visera = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.045, 20, 1, false, Math.PI * 0.5, Math.PI), borde);
    visera.scale.set(1, 1, 0.9); visera.position.set(0, 0.01, -0.5); g.add(visera);
    const cresta = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.1, 1.0), amarillo); cresta.position.y = 0.44; g.add(cresta);
    const banda = new THREE.Mesh(new THREE.TorusGeometry(0.57, 0.03, 8, 28), mat(0x3b3b3b)); banda.rotation.x = Math.PI / 2; banda.position.y = 0.06; g.add(banda);
    return g;
  },
  martillo() {
    const g = new THREE.Group(), metal = mat(0x8f97a3, { emissive: 0x101216 });
    put(new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.07, 1.1, 10), mat(0xb5793f)), 0, 0.35, 0, g);
    put(new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.085, 0.35, 10), mat(0xe0472f)), 0, -0.05, 0, g);
    put(new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.2, 0.5), metal), 0, 0.92, -0.02, g);
    const golpe = put(new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.12, 14), metal), 0, 0.92, -0.3, g); golpe.rotation.x = Math.PI / 2;
    return g;
  },
  llave() {
    const g = new THREE.Group(), metal = mat(0xb9c0c9, { emissive: 0x15181c });
    put(new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.9, 0.05), metal), 0, 0.3, 0, g);
    const ojo = put(new THREE.Mesh(new THREE.TorusGeometry(0.13, 0.05, 6, 12, Math.PI * 1.5), metal), 0, 0.82, 0, g); ojo.rotation.z = Math.PI * 0.25;
    put(new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.3, 8), mat(0x2f6fd8)), 0, -0.05, 0, g);
    return g;
  },
  caja() {
    const g = new THREE.Group(), rojo = mat(0xe23b3b, { emissive: 0x200606 }), metal = mat(0x9aa3ad, { emissive: 0x101216 }), negro = mat(0x2b2b2b);
    put(new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.45, 0.42), rojo), 0, -0.55, 0, g);
    put(new THREE.Mesh(new THREE.BoxGeometry(0.98, 0.1, 0.45), mat(0xa72424)), 0, -0.3, 0, g);
    [-1, 1].forEach(s => { put(new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.1, 0.06), metal), s * 0.32, -0.38, -0.23, g); put(new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.26, 0.05), negro), s * 0.22, -0.13, 0, g); });
    const asa = put(new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.5, 8), negro), 0, 0, 0, g); asa.rotation.z = Math.PI / 2;
    put(new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.4, 0.03), metal), -0.3, -0.12, 0.12, g).rotation.z = 0.25;
    put(new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.05, 0.2, 8), mat(0xffc21a)), 0.3, -0.18, 0.1, g).rotation.z = -0.2;
    return g;
  },
  // Plano azul de obra (se ve cuando "revisa los planos")
  plano() {
    const c = document.createElement('canvas'); c.width = 128; c.height = 96; const x = c.getContext('2d');
    x.fillStyle = '#2c5fb8'; x.fillRect(0, 0, 128, 96); x.strokeStyle = '#cfe2ff'; x.lineWidth = 2;
    for (let i = 0; i < 6; i++) { x.beginPath(); x.moveTo(14 + i * 16, 80 - i * 11); x.lineTo(30 + i * 16, 80 - i * 11); x.lineTo(30 + i * 16, 69 - i * 11); x.stroke(); }
    x.strokeRect(6, 6, 116, 84); x.font = 'bold 12px sans-serif'; x.fillStyle = '#fff'; x.fillText('ESCALERA', 10, 20);
    const t = new THREE.CanvasTexture(c);
    return new THREE.Mesh(new THREE.PlaneGeometry(1.4, 1.05), new THREE.MeshLambertMaterial({ map: t, side: THREE.DoubleSide }));
  },
  tabla() { return box(0.42, 0.12, 2.6, 0xb98a55); },
  equipar(g, tipo, casco, junta) {
    const U = g.userData, H = U.h;
    if (junta) { if (casco !== null) { const c = junta.casquito(casco); c.position.set(0, 0.59, 0.01); c.rotation.x = -0.08; H.cabeza.add(c); } }
    else if (tipo !== 'piloto') { const c = this.casco(); c.position.set(0, 0.59, 0.01); c.rotation.x = -0.08; H.cabeza.add(c); }
    else { const c = this.casco(); c.position.set(0, 0.59, 0.01); H.cabeza.add(c); }
    if (tipo === 'martillo') { const m = this.martillo(); m.position.set(0, -0.12, -0.06); m.rotation.x = -Math.PI / 2; H.manoD.add(m); U.herr = m; }
    else if (tipo === 'caja') { const k = this.caja(); k.position.set(0, -0.12, -0.04); k.rotation.y = Math.PI / 2; H.manoD.add(k); U.herr = k; }
    else if (tipo === 'llave') this.darLlave(g);
    else if (tipo === 'lampara') {
      // Linterna grande de obra: alumbra al helicóptero (el haz lo pone la Cuadrilla)
      const l = new THREE.Group(); put(new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.7, 10), mat(0x2b2b30)), 0, 0.1, 0, l);
      put(new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.16, 0.3, 12), mat(0xffc21a)), 0, 0.55, 0, l);
      const luz = put(new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.04, 12), new THREE.MeshBasicMaterial({ color: 0xfff3c0 })), 0, 0.71, 0, l);
      l.position.set(0, -0.12, -0.06); l.rotation.x = Math.PI; H.manoD.add(l); U.herr = l; U.luz = luz;
    }
    // Plano y tabla (escondidos hasta que hagan esa acción)
    const pl = this.plano(); pl.position.set(0, 0.35, -1.0); pl.rotation.x = -0.9; pl.visible = false; H.torso.add(pl); U.plano = pl;
    const tb = this.tabla(); tb.position.set(0, 1.55, -0.1); tb.rotation.set(0, 0.25, 0.08); tb.visible = false; H.torso.add(tb); U.tabla = tb;
  },
  darLlave(g) {
    const U = g.userData, l = this.llave(); l.position.set(0, -0.12, -0.06); l.rotation.x = -Math.PI / 2; U.h.manoD.add(l); U.herr = l; U.tipo = 'llave';
  },
  // Suelta la caja de herramientas en el piso (queda en la escena, junto a sus pies)
  soltarCaja(g, escena) {
    const U = g.userData, k = U.herr; if (!k || U.tipo !== 'caja') return null;
    escena.attach(k); U.herr = null;
    const yaw = g.rotation.y, pos = g.position;
    gsap.to(k.position, { x: pos.x + Math.sin(yaw) * 0.45 + Math.cos(yaw) * 0.35, y: 0.22, z: pos.z + Math.cos(yaw) * 0.45 - Math.sin(yaw) * 0.35, duration: 0.35, ease: 'power2.in' });
    gsap.to(k.rotation, { x: 0, y: yaw + Math.PI / 2, z: 0, duration: 0.35 });
    return k;
  },

  /* --------------------------------------------------------- animación */
  // vel: rapidez con que camina (0 = parado). acc: 'herr' (lleva su herramienta), 'martilla', 'llave',
  // 'rasca', 'planos', 'tabla', 'agacha', 'piloto'. Devuelve true en el momento de un golpe (chispas y sonido).
  animar(g, dt, vel, acc) {
    const U = g.userData, H = U.h, A = this.ART, anda = Math.min(1, vel / 1.0), t = G.time + U.w0;
    U.k = lerp(U.k || 0, anda, Math.min(1, dt * 6));
    const k = U.k; U.w += dt * (2 + 7.5 * k);
    const s = Math.sin(U.w), s2 = Math.sin(U.w * 2);
    acc = acc || 'herr';
    // Al cambiar de acción, los huesos pasan de una pose a otra en un ratito (sin tirones)
    const HM = U.hm || (U.hm = [H.brazoI, H.antebrazoI, H.brazoD, H.antebrazoD, H.manoD, H.cabeza, H.musloD, H.musloI, H.piernaD, H.piernaI]);
    if (U.acc0 !== acc) { U.mz = U.acc0 == null ? 0 : 0.28; U.acc0 = acc; }
    if (U.mz > 0) HM.forEach((h, i) => { const a = U.prev || (U.prev = []); (a[i] || (a[i] = new THREE.Vector3())).set(h.rotation.x, h.rotation.y, h.rotation.z); });
    let salto = 0, cabX = null, cabY = null;
    // Piernas
    if (acc === 'piloto' || U.sentado) {
      H.musloD.rotation.x = H.musloI.rotation.x = 1.45; H.piernaD.rotation.x = H.piernaI.rotation.x = -1.35; H.pieD.rotation.x = H.pieI.rotation.x = 0;
    } else {
      H.musloD.rotation.x = s * 0.62 * k; H.musloI.rotation.x = -s * 0.62 * k;
      H.piernaD.rotation.x = -Math.max(0, -s) * 0.9 * k - 0.05 * k; H.piernaI.rotation.x = -Math.max(0, s) * 0.9 * k - 0.05 * k;
      H.pieD.rotation.x = Math.max(0, -s) * 0.4 * k; H.pieI.rotation.x = Math.max(0, s) * 0.4 * k;
    }
    // Brazos por defecto: el izquierdo se mece y el derecho lleva la herramienta
    const BI = H.brazoI.rotation, AI = H.antebrazoI.rotation, BD = H.brazoD.rotation, AD = H.antebrazoD.rotation, MD = H.manoD.rotation;
    BI.set(s * 0.55 * k, 0, -0.06); AI.set((0.15 + Math.max(0, s) * 0.35) * k, 0, 0);
    MD.set(0, 0, 0); H.manoI.rotation.set(0, 0, 0);
    let golpe = false, torsoX = 0.06 * k, bajar = 0;
    U.plano.visible = acc === 'planos'; U.tabla.visible = acc === 'tabla';
    if (acc === 'martilla') {
      // Alza el martillo y lo deja caer: ¡pum!
      const antes = U.ciclo % 1; U.ciclo += dt / 0.8; const p = U.ciclo % 1;
      const su = x => x * x * (3 - 2 * x);
      const ang = p < 0.6 ? lerp(0.9, 2.6, su(p / 0.6)) : p < 0.72 ? lerp(2.6, 0.5, su((p - 0.6) / 0.12)) : lerp(0.5, 0.9, su((p - 0.72) / 0.28));
      BD.set(ang, 0, 0.04); AD.set(0.25, 0, 0); torsoX = 0.1 + (p > 0.62 && p < 0.8 ? 0.18 : 0);
      if (antes < 0.72 && p >= 0.72) golpe = true;
    } else if (acc === 'llave') {
      const antes = Math.sin((U.ciclo) * 9); U.ciclo += dt; const v = Math.sin(U.ciclo * 9);
      BD.set(1.15, 0, 0.05); AD.set(0.45 + v * 0.2, 0, 0); MD.set(0, 0, v * 0.7); torsoX = 0.25; bajar = 0.08;
      BI.set(0.9, 0, -0.1); AI.set(0.5, 0, 0);
      if (antes < 0.95 && v >= 0.95) golpe = true;
    } else if (acc === 'rasca') {
      // Se rasca la cabeza: "¿y ahora cómo se arregla esto?"
      BI.set(2.75, 0, -0.45); AI.set(1.1 + Math.sin(t * 15) * 0.25, 0, 0);
      BD.set(U.tipo === 'martillo' ? 0.4 : 0.05, 0, 0.08); AD.set(0.1, 0, 0);
    } else if (acc === 'planos') {
      BI.set(1.05, 0, 0.25); AI.set(0.55, 0, 0); BD.set(1.05, 0, -0.25); AD.set(0.55, 0, 0);
    } else if (acc === 'tabla') {
      BI.set(2.75, 0, -0.1); AI.set(0.3, 0, 0); BD.set(2.75, 0, 0.1); AD.set(0.3, 0, 0);
    } else if (acc === 'carga') {
      BI.set(2.75, 0, -0.1); AI.set(0.3, 0, 0); BD.set(2.75, 0, 0.1); AD.set(0.3, 0, 0);
    } else if (acc === 'mira') {
      BI.set(0.1, 0, -0.1); BD.set(0.15, 0, 0.1); cabX = -0.55; cabY = Math.sin(t * 0.8) * 0.15;
    } else if (acc === 'senala') {
      // Le hace señas al helicóptero: la lámpara arriba y la otra mano "bájale, bájale"
      BD.set(2.15 + Math.sin(t * 1.6) * 0.08, 0, 0.1); AD.set(0.15, 0, 0);
      BI.set(1.75 + Math.sin(t * 5) * 0.55, 0, -0.35); AI.set(0.3, 0, 0); cabX = -0.4;
    } else if (acc === 'grita') {
      // ¡NOOO! Manos a la cabeza
      BI.set(2.55 + Math.sin(t * 17) * 0.06, 0, -0.35); AI.set(1.0, 0, 0); BD.set(2.55 + Math.cos(t * 17) * 0.06, 0, 0.35); AD.set(1.0, 0, 0); cabX = -0.2; torsoX = -0.08;
    } else if (acc === 'soba') {
      // Se soba el chipote con una mano, mareado
      BI.set(2.6, 0, -0.4 + Math.sin(t * 7) * 0.1); AI.set(1.1 + Math.cos(t * 7) * 0.15, 0, 0); BD.set(0.2, 0, 0.15); AD.set(0.2, 0, 0);
      cabX = 0.18; cabY = Math.sin(t * 2.2) * 0.25; torsoX = 0.12 + Math.sin(t * 2.2) * 0.06;
    } else if (acc === 'puno') {
      // Le reclama al piloto con el puño
      BI.set(0.5, 0, -0.35); AI.set(0.8, 0, 0); BD.set(2.2 + Math.sin(t * 15) * 0.35, 0, 0.1); AD.set(0.7, 0, 0); cabX = -0.5; torsoX = -0.05;
    } else if (acc === 'festeja') {
      const b = Math.abs(Math.sin(t * 6.5)); salto = b * 1.1;
      BI.set(2.85 - b * 0.4, 0, -0.35); AI.set(0.1, 0, 0); BD.set(2.85 - b * 0.4, 0, 0.35); AD.set(0.1, 0, 0); cabX = -0.25;
    } else if (acc === 'saluda') {
      BI.set(2.7, 0, -0.25 + Math.sin(t * 10) * 0.3); AI.set(0.25, 0, 0); BD.set(0.15, 0, 0.1); cabX = -0.2;
    } else if (acc === 'habla') {
      BI.set(0.9 + Math.sin(t * 3.1) * 0.45, 0, -0.2); AI.set(0.8 + Math.sin(t * 4.3) * 0.25, 0, 0); BD.set(0.35 + Math.sin(t * 2.3 + 1) * 0.25, 0, 0.15); AD.set(0.4, 0, 0);
      cabX = Math.sin(t * 3.4) * 0.1; cabY = Math.sin(t * 1.1) * 0.2;
    } else if (acc === 'cafe') {
      const b = Math.max(0, Math.sin(t * 0.9)); BI.set(1.1 + b * 0.7, 0, 0.15); AI.set(0.9 + b * 0.7, 0, 0); BD.set(0.1, 0, 0.12); cabX = -0.15 * b;
    } else if (acc === 'agacha') {
      BI.set(1.0, 0, 0); AI.set(0.2, 0, 0); BD.set(1.0, 0, 0); AD.set(0.2, 0, 0); torsoX = 0.6; bajar = 0.18;
    } else if (acc === 'piloto') {
      BI.set(0.95, 0, 0.1); AI.set(0.35, 0, 0); BD.set(0.95 + Math.sin(t * 1.3) * 0.08, 0, -0.1); AD.set(0.35, 0, 0);
    } else if (typeof Campamento !== 'undefined' && Campamento.POSES[acc]) {
      const r = Campamento.POSES[acc]({ BI, AI, BD, AD, MD, t, k });
      cabX = r.x; cabY = r.y; if (r.tor != null) torsoX = r.tor; if (r.salto) salto = r.salto;
    } else if (U.tipo === 'martillo') {
      BD.set(lerp(BD.x, 1.35 - s * 0.08 * k, Math.min(1, dt * 10)), 0, 0); AD.set(0.15, 0, 0);
    } else if (U.tipo === 'caja') {
      BD.set(-s * 0.12 * k + 0.05, 0, 0.18); AD.set(0.1, 0, 0); MD.set(Math.sin(U.w + 0.8) * 0.18 * k, 0, -0.15);
    } else {
      BD.set(-s * 0.5 * k + 0.1, 0, 0.06); AD.set((0.15 + Math.max(0, -s) * 0.35) * k, 0, 0);
    }
    // Cuerpo: sin rebote al caminar; giro de cadera y la cabeza que se mece
    H.raiz.position.y = A.raiz[1] + Math.sin(t * 2) * 0.01 * (1 - k) - bajar * 3 + salto;
    H.raiz.rotation.y = s * 0.08 * k; H.torso.rotation.y = -s * 0.12 * k;
    H.torso.rotation.x = lerp(H.torso.rotation.x, torsoX, Math.min(1, dt * 10));
    H.cabeza.rotation.z = Math.sin(U.w) * 0.06 * k + Math.sin(t * 1.1) * 0.05 * (1 - k);
    H.cabeza.rotation.x = acc === 'planos' ? 0.3 + Math.sin(t * 1.4) * 0.08 : acc === 'rasca' ? -0.15 : -0.05 * k;
    H.cabeza.rotation.y = acc === 'planos' || acc === 'rasca' ? Math.sin(t * 0.9) * 0.25 : 0;
    if (cabX != null) H.cabeza.rotation.x = cabX; if (cabY != null) H.cabeza.rotation.y = cabY;
    if (U.mz > 0) {
      const q = clamp(dt / U.mz, 0, 1); U.mz -= dt;
      HM.forEach((h, i) => { const a = U.prev[i]; h.rotation.set(lerp(a.x, h.rotation.x, q), lerp(a.y, h.rotation.y, q), lerp(a.z, h.rotation.z, q)); });
    }
    return golpe;
  },
  // Punto (en el mundo) donde pega la herramienta, para las chispas
  puntaHerr(g) {
    const U = g.userData, p = new V3();
    if (U.herr) { U.herr.updateMatrixWorld(true); p.set(0, 0.92, -0.3).applyMatrix4(U.herr.matrixWorld); }
    else p.copy(g.position).add(new V3(0, 0.3, 0));
    return p;
  },
  // Camina de un punto a otro (gsap); al llegar llama a fin
  caminar(g, hasta, vel, fin) {
    const d = Math.hypot(hasta.x - g.position.x, hasta.z - g.position.z), U = g.userData;
    U.vel = vel; g.rotation.y = Math.atan2(hasta.x - g.position.x, hasta.z - g.position.z);
    return gsap.to(g.position, { x: hasta.x, z: hasta.z, duration: Math.max(0.2, d / vel), ease: 'none', onComplete: () => { U.vel = 0; if (fin) fin(); } });
  },

  /* ---------------------------------------- vehículos hechos con bloques */
  camioneta() {
    const g = new THREE.Group(), azul = mat(0x34a6c8, { emissive: 0x06141a }), blanco = mat(0xf4f1ea), negro = mat(0x232326), vidrio = mat(0x1d2a3a, { emissive: 0x0a1018 });
    put(new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.55, 4.3), azul), 0, 0.72, 0, g);                       // chasis
    put(new THREE.Mesh(new THREE.BoxGeometry(1.84, 0.95, 1.7), azul), 0, 1.45, 0.55, g);                   // cabina
    put(new THREE.Mesh(new THREE.BoxGeometry(1.86, 0.08, 1.74), blanco), 0, 1.95, 0.55, g);               // techo
    put(new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.5, 0.06), vidrio), 0, 1.55, 1.42, g);                  // parabrisas
    [-1, 1].forEach(s => put(new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.45, 1.1), vidrio), s * 0.93, 1.55, 0.55, g));
    put(new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.3, 0.9), azul), 0, 1.12, 1.75, g);                     // cofre del motor
    put(new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.18, 0.08), negro), 0, 0.85, 2.18, g);                 // parrilla
    put(new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.16, 0.18), blanco), 0, 0.5, 2.18, g);                 // defensa
    // Caja de carga con tablas
    [-1, 1].forEach(s => put(new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.45, 2.1), azul), s * 0.9, 1.22, -1.15, g));
    put(new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.45, 0.1), azul), 0, 1.22, -2.15, g);
    for (let i = 0; i < 3; i++) put(box(0.4, 0.1, 1.8, 0xb98a55), -0.5 + i * 0.5, 1.06 + i * 0.05, -1.15, g);
    // Llantas
    const rueda = new THREE.CylinderGeometry(0.42, 0.42, 0.34, 14), rm = mat(0x1c1c1f), rin = mat(0xc9ced6);
    g.userData.ruedas = [];
    [[-1, 1.4], [1, 1.4], [-1, -1.35], [1, -1.35]].forEach(([s, z]) => {
      const w = new THREE.Group(); w.position.set(s * 0.95, 0.42, z); g.add(w);
      const r = new THREE.Mesh(rueda, rm); r.rotation.z = Math.PI / 2; w.add(r);
      const c = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.18, 0.18), rin); w.add(c);
      g.userData.ruedas.push(w);
    });
    // Faros que se ven a través de la niebla, con su haz de luz
    const faro = new THREE.MeshBasicMaterial({ color: 0xfff6d8, fog: false });
    g.userData.faros = [];
    [-1, 1].forEach(s => {
      put(new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.2, 0.06), faro), s * 0.62, 0.9, 2.2, g);
      const brillo = new THREE.Sprite(new THREE.SpriteMaterial({ map: GatoRugby.texBrillo(), color: 0xfff2c4, transparent: true, depthWrite: false, fog: false, blending: THREE.AdditiveBlending }));
      brillo.position.set(s * 0.62, 0.9, 2.3); brillo.scale.setScalar(3.4); g.add(brillo); g.userData.faros.push(brillo);
      const haz = new THREE.Mesh(new THREE.ConeGeometry(1.3, 5.5, 16, 1, true), new THREE.MeshBasicMaterial({ color: 0xfff1c8, transparent: true, opacity: 0.09, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending }));
      haz.rotation.x = -Math.PI / 2; haz.position.set(s * 0.62, 0.8, 2.2 + 2.75); g.add(haz);
    });
    [-1, 1].forEach(s => put(new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.16, 0.05), new THREE.MeshBasicMaterial({ color: 0xff2a2a })), s * 0.75, 0.95, -2.2, g));
    return g;
  },
  texBrillo() {
    if (this._tb) return this._tb;
    const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d');
    const gr = x.createRadialGradient(32, 32, 1, 32, 32, 31); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.3, 'rgba(255,240,200,0.6)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
    x.fillStyle = gr; x.fillRect(0, 0, 64, 64); const t = new THREE.CanvasTexture(c); t._keep = true; return this._tb = t;
  },
  // Helicóptero de bloques; con piloto si hay modelo del gato. userData.cable(L) cambia el largo del cable.
  helicoptero(conPiloto) {
    const g = new THREE.Group(), rojo = mat(0xf0a020, { emissive: 0x241400 }), blanco = mat(0xf7f3ea), gris = mat(0x4a4d55), vidrio = new THREE.MeshLambertMaterial({ color: 0xa8dcff, transparent: true, opacity: 0.4, emissive: 0x10202c });
    put(new THREE.Mesh(new THREE.BoxGeometry(1.7, 1.3, 2.3), rojo), 0, 0, -0.1, g);
    put(new THREE.Mesh(new THREE.BoxGeometry(1.72, 0.16, 2.32), blanco), 0, -0.25, -0.1, g);                    // franja
    put(new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.35, 1.0), rojo), 0, -0.48, 1.45, g);                       // piso de la cabina
    put(new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.95, 1.0), vidrio), 0, 0.17, 1.45, g);                     // burbuja de vidrio
    put(new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.4, 2.8), rojo), 0, 0.25, -2.5, g);                         // cola
    put(new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.9, 0.6), blanco), 0, 0.7, -3.75, g);                      // aleta
    // Patines
    [-1, 1].forEach(s => {
      put(new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.12, 2.8), gris), s * 0.75, -1.05, 0.1, g);
      [-0.6, 0.6].forEach(z => put(new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.45, 0.08), gris), s * 0.68, -0.8, z, g));
    });
    // Rotor principal y de cola
    put(new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.16, 0.35, 10), gris), 0, 0.8, 0, g);
    const rotor = new THREE.Group(); rotor.position.y = 1.0; g.add(rotor);
    for (let i = 0; i < 3; i++) { const b = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.05, 4.2), gris); b.rotation.y = i * Math.PI / 3 * 2; b.geometry.translate(0, 0, 2.1); rotor.add(b); }
    put(new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.1, 10), blanco), 0, 0, 0, rotor);
    const cola = new THREE.Group(); cola.position.set(0.12, 0.75, -3.75); g.add(cola);
    [0, 1].forEach(i => { const b = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.9, 0.14), gris); b.rotation.x = i * Math.PI / 2; cola.add(b); });
    // Piloto (el tercer gato) sentado en la cabina
    if (conPiloto && GatoRugby.plantilla) { const p = GatoRugby.crear('piloto'); p.position.set(0, -0.55, 1.3); g.add(p); g.userData.piloto = p; }
    // Cable con gancho
    const cable = new THREE.Group(); cable.position.set(0, -0.7, 0.2); g.add(cable);
    const cg = new THREE.CylinderGeometry(0.025, 0.025, 1, 6); cg.translate(0, -0.5, 0);
    const cuerda = new THREE.Mesh(cg, mat(0x2a2a2e)); cable.add(cuerda);
    const gancho = new THREE.Group(); cable.add(gancho);
    put(new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.22, 0.22), mat(0xffc21a)), 0, -0.1, 0, gancho);
    const ar = put(new THREE.Mesh(new THREE.TorusGeometry(0.13, 0.035, 6, 12, Math.PI * 1.4), mat(0x9aa3ad)), 0, -0.32, 0, gancho); ar.rotation.z = Math.PI * 0.8;
    g.userData.rotor = rotor; g.userData.colaRotor = cola; g.userData.cuerda = cuerda; g.userData.gancho = gancho;
    g.userData.cable = L => { L = Math.max(0.05, L); cuerda.scale.y = L; gancho.position.y = -L; g.userData.L = L; };
    g.userData.cable(0.4);
    return g;
  },
  // Hélices girando (y el piloto moviéndose un poquito)
  girarHelices(h, dt) {
    const U = h.userData; U.rotor.rotation.y += dt * 26; U.colaRotor.rotation.x += dt * 34;
    if (U.piloto) this.animar(U.piloto, dt, 0, 'piloto');
  },
  // Letrero amarillo de FUERA DE SERVICIO en dos postes
  letrero() {
    const g = new THREE.Group(), cv = document.createElement('canvas'); cv.width = 512; cv.height = 256; const x = cv.getContext('2d');
    x.fillStyle = '#ffd400'; x.fillRect(0, 0, 512, 256);
    x.fillStyle = '#1a1a1a'; for (let i = -4; i < 16; i++) { x.beginPath(); x.moveTo(i * 40, 0); x.lineTo(i * 40 + 20, 0); x.lineTo(i * 40 - 30, 40); x.lineTo(i * 40 - 50, 40); x.fill(); x.beginPath(); x.moveTo(i * 40, 216); x.lineTo(i * 40 + 20, 216); x.lineTo(i * 40 - 30, 256); x.lineTo(i * 40 - 50, 256); x.fill(); }
    x.fillStyle = '#c8102e'; x.font = 'bold 70px system-ui,sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
    x.fillText('FUERA DE', 256, 100); x.fillText('SERVICIO', 256, 165);
    const panel = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 1.2), new THREE.MeshLambertMaterial({ map: new THREE.CanvasTexture(cv), side: THREE.DoubleSide }));
    panel.position.y = 1.7; g.add(panel);
    [-1, 1].forEach(s => put(box(0.12, 2.3, 0.12, 0x6b4226), s * 1.1, 1.15, -0.04, g));
    return g;
  }
};

