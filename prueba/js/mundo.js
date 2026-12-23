'use strict';
/* =====================================================================
   GuatemalaWorldSync — el Lobby vive con la hora y el clima reales de
   Zona 18, Ciudad de Guatemala.
     · Hora: Intl.DateTimeFormat con la zona horaria America/Guatemala.
     · Clima: Open-Meteo (gratis, sin clave), cada 10 minutos.
   Con eso ajusta cielo, sol/luna, estrellas, niebla, sombras, lluvia,
   faroles y neones. Desde el Panel Admin se puede forzar hora y lluvia.
   ===================================================================== */
const GuatemalaWorldSync = {
  clima: null, manual: { hora: null, lluvia: null }, timer: null, on: false,
  faros: [], neones: [], mojado: [], charcos: [], tintes: [], s: null, chipT: 0,
  // hora, cielo arriba, horizonte, color de la luz, fuerza sol, fuerza ambiente, estrellas, faroles
  STOPS: [
    [0, 0x050a1e, 0x10183e, 0x9fb4ff, 0.34, 0.42, 1, 1],
    [5.0, 0x050a1e, 0x10183e, 0x9fb4ff, 0.34, 0.42, 1, 1],
    [5.6, 0x2b2a5e, 0x8a4f70, 0xffb089, 0.32, 0.52, 0.55, 1],
    [6.4, 0x86aee8, 0xffc49a, 0xffcf9a, 0.58, 0.78, 0.04, 0.35],
    [7.5, 0x3f93f2, 0xbfe3ff, 0xffffff, 0.88, 0.96, 0, 0],
    [16.6, 0x3f93f2, 0xbfe3ff, 0xffffff, 0.88, 0.96, 0, 0],
    [17.4, 0x5b4a9c, 0xff8a45, 0xff9a5a, 0.62, 0.76, 0.05, 0.55],
    [18.1, 0x3a1d5e, 0xc82f4a, 0xff6648, 0.36, 0.56, 0.45, 1],
    [18.8, 0x050a1e, 0x10183e, 0x9fb4ff, 0.34, 0.42, 1, 1],
    [24, 0x050a1e, 0x10183e, 0x9fb4ff, 0.34, 0.42, 1, 1]
  ],

  /* ----------------------------------------------------------- datos */
  horaReal() {
    try {
      const Z = CONFIG.ZONA || {}, p = new Intl.DateTimeFormat('en-GB', { timeZone: Z.zonaHoraria || 'America/Guatemala', hour: '2-digit', minute: '2-digit', hour12: false }).formatToParts(new Date());
      const h = +p.find(x => x.type === 'hour').value % 24, m = +p.find(x => x.type === 'minute').value;
      return h + m / 60;
    } catch (e) { const d = new Date(); return d.getHours() + d.getMinutes() / 60; }
  },
  // UNA sola hora para todo lo que se ve. Manda: la prueba del Panel Admin → la que ella eligió en su casa → el reloj real.
  HORAS: { amanecer: 6.35, dia: 12, atardecer: 17.65, noche: 21.5 }, elegida: null, hv: null, viaje: null,
  hora() { return this.manual.hora != null ? this.manual.hora : this.elegida && this.HORAS[this.elegida] ? this.HORAS[this.elegida] : this.horaReal(); },
  elegir(m) { this.elegida = this.HORAS[m] ? m : null; this.chipT = 0; },
  // Hora que se está viendo: al cambiarla viaja suave hasta la nueva (si se cambia a medio camino, gana la última)
  horaVista(dt) {
    const h = this.hora(); if (this.hv == null) { this.hv = this.meta = h; return h; }
    const corto = d => ((d + 12) % 24 + 24) % 24 - 12;
    if (Math.abs(corto(h - this.meta)) > 0.2) this.viaje = { de: this.hv, d: corto(h - this.hv), t: 0 };
    this.meta = h;
    if (this.viaje) { const v = this.viaje; v.t += dt / 2.6; const k = Math.min(1, v.t), e = k * k * (3 - 2 * k); this.hv = ((v.de + v.d * e) % 24 + 24) % 24; if (k >= 1) { this.viaje = null; this.hv = h; } }
    else this.hv = h;
    return this.hv;
  },
  // 0 de día, 1 de noche, sin escalón
  noctur(h) { const ss = (a, b, x) => { const k = clamp((x - a) / (b - a), 0, 1); return k * k * (3 - 2 * k); }; return 1 - ss(5, 6.3, h) * (1 - ss(17.7, 19, h)); },
  fase(h) { return h >= 5.5 && h < 7.5 ? 'amanecer' : h >= 7.5 && h < 17 ? 'dia' : h >= 17 && h < 18.5 ? 'atardecer' : 'noche'; },
  llueve() {
    if (this.manual.lluvia != null) return this.manual.lluvia;
    if (this.elegida) return false;                          // con hora elegida el cielo está despejado; «Real» devuelve el clima de verdad
    const c = this.clima; return !!c && ((c.rain || 0) > 0 || ((c.weather_code || 0) >= 51 && (c.weather_code < 71 || c.weather_code >= 80)));
  },
  async consultar() {
    const Z = CONFIG.ZONA || {};
    try {
      const r = await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${Z.lat || 14.6614}&longitude=${Z.lon || -90.4569}&current=temperature_2m,is_day,precipitation,rain,cloud_cover,weather_code&timezone=America%2FGuatemala`);
      if (r.ok) { const j = await r.json(); if (j && j.current) this.clima = j.current; }
    } catch (e) { /* sin internet: se sigue solo con la hora */ }
  },
  iniciar() {
    if (this.timer) return;
    this.consultar(); this.timer = setInterval(() => this.consultar(), 10 * 60 * 1000);
  },
  etiqueta() {
    const c = this.clima, h = this.hora(), noche = this.fase(h) === 'noche', llueve = this.llueve();
    if (this.elegida && this.manual.hora == null) return { amanecer: '🌅 Amanecer', dia: '☀️ Día', atardecer: '🌇 Atardecer', noche: '🌙 Noche' }[this.elegida];
    let txt = '— sin datos del clima';
    if (this.manual.lluvia === true) txt = '🌧️ Lluvia (prueba)';
    else if (c) {
      const w = c.weather_code || 0;
      txt = w >= 95 ? '⛈️ Tormenta' : w >= 80 ? '🌧️ Chubascos' : w >= 61 && w < 70 ? '🌧️ Lluvia' : w >= 51 && w < 60 ? '🌦️ Llovizna' : w === 45 || w === 48 ? '🌫️ Neblina'
        : w === 3 ? '☁️ Nublado' : w >= 1 ? (noche ? '☁️ Poco nublado' : '🌤️ Poco nublado') : (noche ? '🌙 Despejado' : '☀️ Despejado');
      if (llueve && w < 51) txt = '🌧️ Lluvia';
      txt += ` ${Math.round(c.temperature_2m)}°C`;
    }
    const hh = Math.floor(h), mm = Math.floor((h - hh) * 60);
    return `📍 ${(CONFIG.ZONA || {}).nombre || 'Zona 18, GT'} • ${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}${this.manual.hora != null ? ' (prueba)' : ''} • ${txt}`;
  },
  // Estado del cielo interpolado para la hora dada
  muestra(h) {
    const S = this.STOPS; let i = 0; while (i < S.length - 2 && h >= S[i + 1][0]) i++;
    const a = S[i], b = S[i + 1], k = clamp((h - a[0]) / Math.max(0.001, b[0] - a[0]), 0, 1);
    const col = n => new THREE.Color(a[n]).lerp(new THREE.Color(b[n]), k);
    return { arriba: col(1), horizonte: col(2), luz: col(3), sol: lerp(a[4], b[4], k), amb: lerp(a[5], b[5], k), estrellas: lerp(a[6], b[6], k), faroles: lerp(a[7], b[7], k) };
  },

  // Fase de la luna de verdad (0 = nueva, 0.5 = llena), contada desde una luna nueva conocida
  faseLunar() {
    const dias = (Date.now() - Date.UTC(2000, 0, 6, 18, 14)) / 864e5;
    return ((dias / 29.530589) % 1 + 1) % 1;
  },

  /* ------------------------------------------------- montaje en la escena */
  brillo(color, tam) {
    const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d');
    const g = x.createRadialGradient(64, 64, 4, 64, 64, 64); g.addColorStop(0, '#fff'); g.addColorStop(0.25, color); g.addColorStop(1, 'rgba(0,0,0,0)');
    x.fillStyle = g; x.fillRect(0, 0, 128, 128);
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false, fog: false, blending: THREE.AdditiveBlending }));
    s.scale.setScalar(tam); return s;
  },
  // Texturas de suelo generadas por código: 'pasto', 'piedra', 'asfalto'
  textura(tipo, rep) {
    const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d');
    let seed = tipo.length * 977; const rnd = () => (seed = (seed * 16807 + 11) % 2147483647) / 2147483647;
    if (tipo === 'pasto') {
      x.fillStyle = '#5fae58'; x.fillRect(0, 0, 128, 128);
      for (let i = 0; i < 900; i++) { x.fillStyle = ['#4f9c4c', '#6fc064', '#58a852', '#7ccc6c'][i % 4]; x.fillRect(rnd() * 128, rnd() * 128, 2, 3 + rnd() * 3); }
    } else if (tipo === 'piedra') {
      x.fillStyle = '#8f93a8'; x.fillRect(0, 0, 128, 128);
      for (let r = 0; r < 4; r++) for (let q = 0; q < 4; q++) { const v = 130 + Math.floor(rnd() * 50); x.fillStyle = `rgb(${v},${v + 4},${v + 18})`; x.fillRect(q * 32 + 2 + (r % 2) * 0, r * 32 + 2, 28, 28); }
      x.strokeStyle = 'rgba(190,230,255,0.55)'; x.lineWidth = 1.5; for (let k = 0; k <= 4; k++) { x.beginPath(); x.moveTo(k * 32, 0); x.lineTo(k * 32, 128); x.moveTo(0, k * 32); x.lineTo(128, k * 32); x.stroke(); }
    } else {
      x.fillStyle = '#1b1c26'; x.fillRect(0, 0, 128, 128);
      for (let i = 0; i < 700; i++) { const v = 24 + Math.floor(rnd() * 28); x.fillStyle = `rgb(${v},${v},${v + 8})`; x.fillRect(rnd() * 128, rnd() * 128, 2, 2); }
    }
    const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep, rep); return t;
  },
  montar(scene, hemi, sol) {
    this.iniciar(); this.on = true;
    this.scene = scene; this.hemi = hemi; this.sol = sol;
    this.faros = []; this.neones = []; this.mojado = []; this.charcos = []; this.tintes = [];
    // Cúpula del cielo con degradado
    // Cielo hecho en el shader: degradado, bruma del horizonte, sol con corona, luna con su fase real,
    // cráteres y halo, nubes suaves que pasan, y "dithering" para que en el teléfono no se vean franjas.
    this.kS = 0; this.kL = 0; this.kN = 0;
    this.cupula = new THREE.Mesh(new THREE.SphereGeometry(420, 48, 24), new THREE.ShaderMaterial({
      side: THREE.BackSide, depthWrite: false, fog: false,
      uniforms: {
        arriba: { value: new THREE.Color() }, abajo: { value: new THREE.Color() }, solCol: { value: new THREE.Color(1, 0.85, 0.6) },
        solDir: { value: new V3(0, 1, 0) }, lunaDir: { value: new V3(0, 1, 0) }, kSol: { value: 0 }, kLuna: { value: 0 },
        kNube: { value: 0.25 }, fase: { value: this.faseLunar() }, t: { value: 0 }, noche: { value: 0 }
      },
      vertexShader: 'varying vec3 vD; void main(){ vD = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
      fragmentShader: `
        #ifdef GL_FRAGMENT_PRECISION_HIGH
          precision highp float;
        #endif
        uniform vec3 arriba, abajo, solCol, solDir, lunaDir; uniform float kSol, kLuna, kNube, fase, t, noche;
        varying vec3 vD;
        float hs(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
        float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f);
          return mix(mix(hs(i), hs(i+vec2(1,0)), f.x), mix(hs(i+vec2(0,1)), hs(i+vec2(1,1)), f.x), f.y); }
        float fbm(vec2 p){ float s = 0.0, a = 0.5; for(int i=0;i<4;i++){ s += a*vn(p); p = p*2.03 + 17.1; a *= 0.5; } return s; }
        void main(){
          vec3 d = normalize(vD); float h = d.y;
          vec3 col = mix(abajo, arriba, smoothstep(-0.05, 0.62, h));
          // Bruma brillante pegada al horizonte
          col = mix(col, abajo * 1.18 + 0.02, (1.0 - smoothstep(0.0, 0.16, abs(h))) * 0.4);
          // Sol: disco, corona y el resplandor que tiñe el horizonte al amanecer y atardecer
          float cs = max(dot(d, solDir), 0.0);
          col += solCol * kSol * (pow(cs, 6.0) * 0.28 + pow(cs, 48.0) * 0.55 + pow(cs, 600.0) * 1.2);
          col += solCol * kSol * pow(cs, 2.5) * (1.0 - smoothstep(0.0, 0.4, h)) * 0.3;
          col = mix(col, vec3(1.0, 0.98, 0.9), smoothstep(0.99955, 0.99975, cs) * kSol);
          // Luna: esfera iluminada según su fase de verdad, con manchas y cráteres
          float cm = dot(d, lunaDir);
          vec3 u = normalize(cross(lunaDir, vec3(0.0, 1.0, 0.0001))), v = cross(u, lunaDir);
          vec2 q = vec2(dot(d, u), dot(d, v)) / 0.055; float r2 = dot(q, q);
          col += vec3(0.55, 0.65, 1.0) * kLuna * (pow(max(cm, 0.0), 30.0) * 0.16 + pow(max(cm, 0.0), 900.0) * 0.35);
          if (cm > 0.0 && r2 < 1.0) {
            vec3 n = vec3(q, sqrt(1.0 - r2)); float a = fase * 6.2831853;
            float luz = smoothstep(-0.06, 0.12, dot(n, vec3(sin(a), 0.0, -cos(a))));
            float man = fbm(q * 2.6 + 3.0) * 0.55 + 0.45;
            float cr = 1.0 - 0.28 * (smoothstep(0.24, 0.16, length(q - vec2(0.32, 0.25))) + smoothstep(0.17, 0.1, length(q - vec2(-0.3, -0.36))) + smoothstep(0.12, 0.06, length(q - vec2(-0.12, 0.42))));
            vec3 mc = vec3(0.96, 0.95, 0.9) * man * cr * (0.06 + 0.94 * luz) * (0.75 + 0.25 * n.z);
            col = mix(col, mc + col * 0.15, smoothstep(1.0, 0.92, r2) * kLuna);
          }
          // Nubes suaves que se mueven despacio (más con nublado o lluvia)
          if (h > 0.0) {
            vec2 cp = d.xz / (h + 0.18) * 1.6 + vec2(t * 0.012, t * 0.004);
            float nb = smoothstep(0.55 - kNube * 0.35, 0.95, fbm(cp)) * smoothstep(0.0, 0.25, h);
            vec3 nc = mix(mix(abajo, arriba, 0.35) * 1.25 + 0.06, vec3(0.16, 0.18, 0.28), noche);
            nc += solCol * kSol * pow(cs, 4.0) * 0.5 + vec3(0.5, 0.6, 1.0) * kLuna * pow(max(cm, 0.0), 12.0) * 0.4;
            col = mix(col, nc, nb * (0.55 + kNube * 0.4));
          }
          col += (hs(gl_FragCoord.xy + t) - 0.5) / 160.0;
          gl_FragColor = vec4(col, 1.0);
        }`
    }));
    this.cupula.frustumCulled = false; this.cupula.renderOrder = -10; scene.add(this.cupula);
    // Estrellas redondas, de tamaños distintos y que titilan
    const n = 700, a = new Float32Array(n * 3), tam = new Float32Array(n), fs = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      const th = Math.random() * Math.PI * 2, ph = Math.acos(rand(0.04, 1)), r = 390;
      a[i * 3] = r * Math.sin(ph) * Math.cos(th); a[i * 3 + 1] = r * Math.cos(ph); a[i * 3 + 2] = r * Math.sin(ph) * Math.sin(th);
      tam[i] = Math.random() < 0.08 ? rand(3.2, 4.6) : rand(1.3, 2.6); fs[i] = Math.random() * 6.28;
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(a, 3));
    g.setAttribute('tam', new THREE.BufferAttribute(tam, 1)); g.setAttribute('fs', new THREE.BufferAttribute(fs, 1));
    this.estrellas = new THREE.Points(g, new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, fog: false, blending: THREE.AdditiveBlending,
      uniforms: { opacity: { value: 0 }, t: { value: 0 }, pr: { value: Math.min(window.devicePixelRatio || 1, 2) } },
      vertexShader: 'attribute float tam; attribute float fs; uniform float t, pr; varying float vb; void main(){ vb = 0.55 + 0.45 * sin(t * (1.2 + fract(fs) * 2.5) + fs * 3.0); gl_PointSize = tam * pr * (0.85 + vb * 0.3); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
      fragmentShader: 'uniform float opacity; varying float vb; void main(){ vec2 p = gl_PointCoord - 0.5; float d = length(p); float a = smoothstep(0.5, 0.0, d); a = a * a; gl_FragColor = vec4(vec3(0.85, 0.9, 1.0) + a * 0.15, a * opacity * vb); }'
    }));
    this.estrellas.frustumCulled = false; scene.add(this.estrellas);
    // El sol y la luna ahora se dibujan en el cielo; estos halos quedan solo como un brillo extra sobre los objetos
    this.astroSol = this.brillo('rgba(255,225,150,0.6)', 70); this.astroLuna = this.brillo('rgba(170,195,255,0.45)', 40); scene.add(this.astroSol); scene.add(this.astroLuna);
    // Lluvia 3D suave alrededor de la jugadora
    const R = 420, ra = new Float32Array(R * 6);
    for (let i = 0; i < R; i++) { const x = rand(-24, 24), y = rand(0, 28), z = rand(-24, 24); ra.set([x, y, z, x - 0.12, y - 0.9, z], i * 6); }
    const rg = new THREE.BufferGeometry(); rg.setAttribute('position', new THREE.BufferAttribute(ra, 3));
    this.lluvia = new THREE.LineSegments(rg, new THREE.LineBasicMaterial({ color: 0xbfe0ff, transparent: true, opacity: 0.55, depthWrite: false }));
    this.lluvia.frustumCulled = false; this.lluvia.visible = false; scene.add(this.lluvia);
    // Sombras proyectadas por el sol
    const S = CONFIG.SOMBRAS, tactil = window.matchMedia && matchMedia('(pointer:coarse)').matches;
    // 'auto' y true: sombras en todos lados (en teléfonos, una versión más ligera). false: sin sombras.
    this.sombras = S !== false;
    // Sombras suaves también en el teléfono (antes se veían con bordes de escalera)
    G.renderer.shadowMap.enabled = this.sombras; G.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    if (this.sombras) {
      const ms = tactil ? 1024 : 2048;
      sol.castShadow = true; sol.shadow.mapSize.set(ms, ms); sol.shadow.bias = -0.0005; sol.shadow.normalBias = 0.04; sol.shadow.radius = 3;
      if (sol.shadow.map) { sol.shadow.map.dispose(); sol.shadow.map = null; }
      const c = sol.shadow.camera; c.left = -30; c.right = 30; c.top = 30; c.bottom = -30; c.near = 1; c.far = 260; c.updateProjectionMatrix();
      scene.add(sol.target);
    }
    $('#gt-chip').style.display = 'block'; this.chipT = 0;
  },
  // Relleno muy tenue con los colores propios del personaje, para que de noche se le vean la cara, el pelo y la ropa
  relleno(g, k) {
    if (!g || (this._rell === k && this._rg === g)) return; this._rell = k; this._rg = g;
    g.traverse(o => { if (!o.isMesh) return; [].concat(o.material).forEach(m => { if (!m || !m.emissive || !m.map) return; if (m.emissiveMap !== m.map) { m.emissiveMap = m.map; m.needsUpdate = true; } m.emissive.setScalar(k); }); });
  },
  desmontar() { if (this._rell && this._rg) this.relleno(this._rg, 0); this._rg = null; this.elegida = null; this.hv = null; this.viaje = null; this.on = false; this.cyber = 0; this.cielo = 0; this.cafe = 0; this.jardin = 0; $('#gt-chip').style.display = 'none'; if (G.renderer) G.renderer.shadowMap.enabled = false; },
  // Todo lo que haya en la escena proyecta/recibe sombra (se llama tras construir o añadir cosas)
  marcarSombras(obj) {
    if (!this.sombras) return;
    (obj || this.scene).traverse(o => { if (o.isMesh && o.material && (o.material.isMeshLambertMaterial || o.material.isMeshPhongMaterial || Array.isArray(o.material)) && !o.userData.sinSombra) { o.castShadow = !o.userData.suelo; o.receiveShadow = true; } });
  },
  // Registro de luces que reaccionan a la hora
  faro(mat, halo, luz, min) { this.faros.push({ mat, base: mat.color.clone(), halo, luz, li: luz ? luz.intensity : 0, min: min || 0.12 }); },
  neon(mat, halo, luz) { this.neones.push({ mat, base: mat.color.clone(), halo, luz, li: luz ? luz.intensity : 0 }); },

  actualizar(dt, foco) {
    if (!this.on) return;
    const h = this.horaVista(dt), s = this.muestra(h), llueve = this.llueve(), fase = this.fase(h), c = this.elegida ? null : this.clima, nk = this.noctur(h);
    const nublado = llueve || (c && c.cloud_cover > 70 && this.manual.lluvia == null) ? 1 : 0;
    if (nublado) { const gris = new THREE.Color(fase === 'noche' ? 0x10131f : 0x8a93a3); s.arriba.lerp(gris, 0.65); s.horizonte.lerp(gris, 0.5); s.sol *= 0.55; s.estrellas *= 0.15; }
    // Ciudad Cyberpunk: al acercarse a la Casa Negra el cielo se vuelve morado y oscuro, llueve y brillan los neones
    // Escaleras al cielo: al acercarse, el resto del mundo se pierde entre nubes (de día pastel, de noche azul con luna)
    const kc = this.cielo || 0, ck = this.cyber || 0, kcf = this.cafe || 0, kj = this.jardin || 0, lluvia = (llueve || ck > 0.3) && kc < 0.35 && kcf < 0.35 && kj < 0.35;
    // Barrio del café: tarde dorada y cálida.  Pradera: cielo limpio de primavera (de noche, azul con estrellas)
    if (kcf > 0.001) {
      const noche = fase === 'noche';
      s.arriba.lerp(new THREE.Color(noche ? 0x1c1a3a : 0x6f9fe0), kcf * 0.8); s.horizonte.lerp(new THREE.Color(noche ? 0x4a3450 : 0xffcf9a), kcf * 0.85);
      s.luz.lerp(new THREE.Color(noche ? 0xffc890 : 0xffc285), kcf * 0.6); if (!noche) s.sol = lerp(s.sol, 1.05, kcf); s.amb = lerp(s.amb, noche ? 0.6 : 0.85, kcf);
    }
    if (kj > 0.001) {
      // Sin escalones entre fases: nk va de 0 (día) a 1 (noche) y de ahí sale el color. Al amanecer y atardecer se respetan los tonos cálidos
      const m = (d, n) => new THREE.Color(d).lerp(new THREE.Color(n), nk), plano = clamp(Math.min(Math.abs(h - 6.3), Math.abs(h - 17.7)) / 1.3, 0, 1);
      s.arriba.lerp(m(0x4fa8ff, 0x0b1834), kj * lerp(0.4, 0.85, plano)); s.horizonte.lerp(m(0xe2f6ff, 0x26445e), kj * lerp(0.3, 0.85, plano));
      s.luz.lerp(m(0xfff2d2, 0xa8c4ff), kj * lerp(0.35, 0.6, plano)); s.sol = lerp(s.sol, lerp(1.15, s.sol, nk), kj * lerp(0.5, 1, plano)); s.amb = lerp(s.amb, lerp(0.95, 0.62, nk), kj); s.estrellas = lerp(s.estrellas, nk * nk, kj);
    }
    if (kc > 0.001) {
      const noche = fase === 'noche';
      s.arriba.lerp(new THREE.Color(noche ? 0x16204e : 0xb9c8ff), kc * 0.85); s.horizonte.lerp(new THREE.Color(noche ? 0x5a63a6 : 0xf4ecff), kc * 0.92);
      s.amb = lerp(s.amb, noche ? 0.7 : 1.05, kc); s.sol *= 1 - kc * 0.4; s.estrellas = lerp(s.estrellas, noche ? 1 : 0, kc);
    }
    if (ck > 0.001) {
      s.arriba.lerp(new THREE.Color(0x12072a), ck * 0.92); s.horizonte.lerp(new THREE.Color(0x3a1452), ck * 0.88);
      s.luz.lerp(new THREE.Color(0xb48cff), ck * 0.65); s.sol *= 1 - ck * 0.55; s.amb *= 1 - ck * 0.38; s.estrellas *= 1 - ck;
    }
    // Cuando se mete el sol y sale la luna, la luz cambia de lado: baja un instante para que la sombra no brinque
    if (this.viaje) { const e = Math.min(Math.abs(h - 6), Math.abs(h - 18)); s.sol *= clamp(e / 0.5, 0, 1); }
    this.s = s; s.nk = nk; s.fase = fase; s.llueve = llueve; s.noche = fase === 'noche'; s.neon = Math.max(s.noche || llueve ? 2 : fase === 'atardecer' ? 1.5 : 1, 1 + ck);
    const U = this.cupula.material.uniforms;
    U.arriba.value.copy(s.arriba); U.abajo.value.copy(s.horizonte);
    this.cupula.position.copy(foco); this.estrellas.position.copy(foco);
    this.estrellas.material.uniforms.opacity.value = s.estrellas; this.estrellas.material.uniforms.t.value = G.time;
    const sc = this.scene; if (sc.background) sc.background.copy(s.horizonte);
    if (sc.fog) { sc.fog.color.copy(s.horizonte); sc.fog.near = lerp(fase === 'amanecer' ? 30 : llueve ? 40 : 70, 14, ck); sc.fog.far = lerp(fase === 'amanecer' ? 120 : llueve ? 130 : fase === 'noche' ? 160 : 200, 115, ck); sc.fog.near = lerp(sc.fog.near, 6, kc); sc.fog.far = lerp(sc.fog.far, 46, kc); }
    this.hemi.intensity = s.amb; this.hemi.color.copy(new THREE.Color(0xffffff).lerp(s.luz, 0.5)); this.hemi.groundColor.copy(s.horizonte).multiplyScalar(0.7);
    // Sol de 6 a 18 h; de noche la luna toma su lugar
    const dia = h >= 6 && h < 18, ang = (dia ? (h - 6) / 12 : ((h + 6) % 24) / 12) * Math.PI;
    const dir = new V3(-Math.cos(ang), Math.max(0.12, Math.sin(ang)), 0.35).normalize();
    this.sol.color.copy(s.luz); this.sol.intensity = s.sol;
    this.sol.position.copy(foco).addScaledVector(dir, 120); if (this.sombras) { this.sol.target.position.copy(foco); // En la casa mantener estable la variante de iluminación incluso durante el breve cruce sol/luna.
      this.sol.castShadow = (typeof Jardin !== 'undefined' && !!Jardin.dentro) || s.sol > 0.22; }
    (dia ? this.astroSol : this.astroLuna).position.copy(foco).addScaledVector(dir, 360);
    this.astroSol.visible = false; this.astroLuna.visible = false;   // ya los dibuja el cielo
    // El cielo pinta el sol y la luna en la misma dirección de la luz, con transición suave
    const ke = Math.min(1, dt * 1.5);
    this.kS = lerp(this.kS, (dia && (!nublado || kcf + kj > 0.5) ? 1 : dia ? 0.25 : 0) * (1 - ck), ke); this.kL = lerp(this.kL, !dia && !lluvia ? 1 : 0, ke);
    this.kN = lerp(this.kN, lluvia ? 1 : nublado ? 0.8 : c ? clamp((c.cloud_cover || 0) / 100, 0.1, 0.6) : 0.25, ke);
    (dia ? U.solDir : U.lunaDir).value.copy(dir);
    U.solCol.value.copy(s.luz).lerp(new THREE.Color(1, 0.55, 0.3), fase === 'dia' ? 0.1 : 0.55);
    U.kSol.value = this.kS; U.kLuna.value = this.kL; U.kNube.value = this.kN; U.t.value = G.time;
    U.noche.value = lerp(U.noche.value, s.noche ? 1 : 0, ke);
    // Lluvia
    this.lluvia.visible = lluvia; this.lluvia.material.opacity = llueve ? 0.55 : 0.6 * clamp((ck - 0.3) / 0.4, 0, 1);
    if (lluvia) {
      const p = this.lluvia.geometry.attributes.position.array, v = 26 * dt;
      for (let i = 0; i < p.length; i += 6) { p[i + 1] -= v; p[i + 4] -= v; if (p[i + 4] < -1) { p[i + 1] += 29; p[i + 4] += 29; } }
      this.lluvia.geometry.attributes.position.needsUpdate = true; this.lluvia.position.set(foco.x, Math.max(0, foco.y - 6), foco.z);
    }
    // Faroles (se encienden solos al atardecer) y neones (brillan el doble de noche o con lluvia)
    const kf = Math.max(s.faroles, llueve ? 0.7 : 0), t = G.time;
    this.faros.forEach((f, i) => { const k = Math.max(f.min, kf); f.mat.color.copy(f.base).multiplyScalar(k); if (f.halo) f.halo.material.opacity = kf * 0.85; if (f.luz) f.luz.intensity = f.li * kf; });
    this.neones.forEach((f, i) => { const tw = 0.92 + Math.sin(t * 5 + i) * 0.08; f.mat.color.copy(f.base).multiplyScalar((s.neon >= 2 ? 1 : 0.5 + (s.neon - 1) * 0.5) * tw); if (f.halo) f.halo.material.opacity = (s.neon - 1) * 0.8 * tw; if (f.luz) f.luz.intensity = f.li * s.neon / 2; });
    // Reflejos húmedos: el suelo se oscurece y aparecen charcos brillantes
    this.mojado.forEach(m => m.mat.color.copy(m.base).multiplyScalar(llueve ? 0.66 : 1));
    this.charcos.forEach((m, i) => { m.visible = llueve || m.userData.siempre; m.material.opacity = (llueve ? 0.5 : 0.28) + Math.sin(t * 2 + i) * 0.06; });
    this.tintes.forEach(m => m.color.copy(m.userData.base).lerp(s.horizonte, m.userData.k));
    this.chipT -= dt; if (this.chipT <= 0) { this.chipT = 1; $('#gt-chip').textContent = this.etiqueta(); }
  }
};
