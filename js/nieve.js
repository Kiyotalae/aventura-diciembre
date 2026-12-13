'use strict';
/* =====================================================================
   EVENTO DE NIEVE — en el Lobby y en el Jardín.
     · Copos de nieve de verdad (redondos, que se mecen al caer).
     · La nieve se va acumulando encima de todo el suelo y las plataformas.
     · ⛄ Hacer un muñeco de nieve: se agacha, lo arma bola por bola y queda guardado.
     · ❄️ Tirar bolas de nieve: apunta solita al animal o muñeco más cercano que tenga enfrente.
       Los animales brincan, se sacuden y hacen su ruidito.
   Cuándo nieva: CONFIG.NIEVE_EVENTO (fechas) o forzado desde el Panel Admin.
   ===================================================================== */
const Nieve = {
  on: false, objetivos: null, bolas: [], munecos: [], reac: [], copos: null, capa: null, acum: 0, cd: 0,
  NOMBRE_ANIMAL: { gato: 'el gatito', perro: 'el perrito', zorro: 'el zorrito' },

  // ¿Está nevando? Panel Admin (en este teléfono) > fechas de config.js
  activa() {
    let o = null; try { o = localStorage.getItem('aventura_nieve'); } catch (e) { }
    if (o === '1') return true; if (o === '0') return false;
    const E = CONFIG.NIEVE_EVENTO || {};
    if (E.modo === 'siempre') return true;
    if (E.modo !== 'fechas') return false;
    const n = Date.now(); return n >= +E.desde && n < +E.hasta;
  },
  modoAdmin() { try { return localStorage.getItem('aventura_nieve') || 'auto'; } catch (e) { return 'auto'; } },
  get S() {
    const e = Save.data.ep2; if (!e.nieve) e.nieve = { munecos: [], bolas: 0, aciertos: 0 };
    return e.nieve;
  },

  // Altura del suelo (lo más alto debajo de y0) en x,z
  sueloEn(x, z, y0) {
    let best = -1e9; y0 = y0 == null ? 1e9 : y0;
    for (const c of G.colliders) {
      const m = c.mesh.position, top = m.y + c.hy;
      if (top <= y0 + 0.05 && top > best && Math.abs(x - m.x) < c.hx && Math.abs(z - m.z) < c.hz) best = top;
    }
    for (const r of G.ramps || []) {
      if (x < r.x0 || x > r.x1 || z < r.z0 || z > r.z1) continue;
      const top = r.y0 + (z - r.z0) / (r.z1 - r.z0) * (r.y1 - r.y0); if (top <= y0 + 0.05 && top > best) best = top;
    }
    return best;
  },

  /* ------------------------------------------------------------ montaje */
  // objetivos(): lista de { g: Object3D, r, alto, nombre, golpe() } — se pide en cada tiro
  montar(modo, objetivos, opts) {
    this.on = this.activa(); this.modo = modo; this.objetivos = objetivos;
    this.bolas = []; this.munecos = []; this.reac = []; this.cd = 0; this.copos = null; this.capa = null;
    if (!this.on) return false;
    opts = opts || {};
    // Copos
    const n = opts.copos || 1100, a = new Float32Array(n * 3), f = new Float32Array(n * 2);
    for (let i = 0; i < n; i++) { a.set([rand(-26, 26), rand(0, 30), rand(-26, 26)], i * 3); f.set([Math.random() * 6.28, rand(0.6, 1.4)], i * 2); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(a, 3)); g.setAttribute('ph', new THREE.BufferAttribute(f, 2));
    this.copos = new THREE.Points(g, new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, fog: false,
      uniforms: { t: { value: 0 }, pr: { value: Math.min(window.devicePixelRatio || 1, 2) }, col: { value: new THREE.Color(opts.color || 0xffffff) } },
      vertexShader: `attribute vec2 ph; uniform float t, pr; varying float va;
        void main(){ vec3 p = position; float sp = 1.6 * ph.y;
          p.y = mod(p.y - t * sp, 30.0);
          p.x += sin(t * 0.9 * ph.y + ph.x) * 0.7; p.z += cos(t * 0.7 * ph.y + ph.x * 1.3) * 0.5;
          vec4 mv = modelViewMatrix * vec4(p, 1.0); gl_Position = projectionMatrix * mv;
          gl_PointSize = (0.16 + ph.y * 0.1) * pr * 320.0 / max(1.0, -mv.z);
          va = smoothstep(0.0, 2.0, p.y) * smoothstep(30.0, 25.0, p.y); }`,
      fragmentShader: `uniform vec3 col; varying float va;
        void main(){ float d = length(gl_PointCoord - 0.5); float a = smoothstep(0.5, 0.15, d); gl_FragColor = vec4(col, a * 0.95 * va); }`
    }));
    this.copos.frustumCulled = false; G.scene.add(this.copos);
    // Capa de nieve sobre cada piso y plataforma (se va acumulando)
    this.acum = opts.yaAcumulada ? 1 : 0.25;
    this.capaMat = new THREE.MeshLambertMaterial({ color: 0xffffff, emissive: 0x5c6478, transparent: true, opacity: 0, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
    G.colliders.forEach(c => {
      const m = c.mesh; if (!m.visible || (m.material && m.material.visible === false) || c.hx * c.hz < 0.8 || (opts.excluir && opts.excluir(c))) return;
      const cap = new THREE.Mesh(new THREE.BoxGeometry(c.hx * 2 * 0.985, 0.07, c.hz * 2 * 0.985), this.capaMat);
      cap.position.y = c.hy + 0.035; cap.userData.suelo = true; cap.renderOrder = 2; m.add(cap);
    });
    // Montoncitos de nieve repartidos por el suelo
    const zona = opts.zona || 40, mont = new THREE.MeshLambertMaterial({ color: 0xffffff, emissive: 0x4a5266 });
    let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < (opts.montones || 26); i++) {
      const x = (rnd() - 0.5) * zona * 2, z = (rnd() - 0.5) * zona * 2, y = this.sueloEn(x, z, 2);
      if (y < -5) continue;
      const m = new THREE.Mesh(new THREE.SphereGeometry(rand(0.5, 1.2), 12, 8), mont); m.scale.y = 0.35; m.position.set(x, y, z); G.scene.add(m);
    }
    // Muñecos que ella ya hizo aquí
    this.S.munecos.filter(d => d.m === modo).forEach(d => this.muneco(d, true));
    if (GuatemalaWorldSync.sombras && GuatemalaWorldSync.on) GuatemalaWorldSync.marcarSombras();
    return true;
  },

  /* ------------------------------------------------------- muñeco de nieve */
  muneco(d, ya) {
    const g = new THREE.Group(), blanco = mat(0xffffff, { emissive: 0x3a4052 });
    const parte = (o, x, y, z, retraso) => { o.position.set(x, y, z); o.userData.r = retraso; if (!ya) o.scale.setScalar(0.001); g.add(o); return o; };
    parte(new THREE.Mesh(new THREE.SphereGeometry(0.58, 18, 14), blanco), 0, 0.5, 0, 0.0);
    parte(new THREE.Mesh(new THREE.SphereGeometry(0.43, 18, 14), blanco), 0, 1.25, 0, 0.55);
    parte(new THREE.Mesh(new THREE.SphereGeometry(0.31, 18, 14), blanco), 0, 1.86, 0, 1.0);
    const negro = mat(0x1d1a22);
    [-0.11, 0.11].forEach(x => parte(new THREE.Mesh(new THREE.SphereGeometry(0.045, 8, 6), negro), x, 1.94, 0.27, 1.35));
    [1.38, 1.24, 1.1].forEach((y, i) => parte(new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 6), negro), 0, y, 0.41 - i * 0.015, 1.5));
    const nariz = parte(new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.32, 10), mat(0xff8a2a)), 0, 1.85, 0.42, 1.45); nariz.rotation.x = Math.PI / 2;
    for (let i = 0; i < 5; i++) { const a = -0.55 + i * 0.27; parte(new THREE.Mesh(new THREE.SphereGeometry(0.022, 6, 4), mat(0xd04a7a)), Math.sin(a) * 0.2, 1.76 - Math.cos(a * 1.4) * 0.05 + 0.02, 0.24, 1.6); }
    const col = [0xff7fbf, 0xb06bff, 0x22e0ff, 0xff4f6a][d.v % 4];
    const bufanda = parte(new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.075, 8, 18), mat(col)), 0, 1.6, 0, 1.7); bufanda.rotation.x = Math.PI / 2;
    const cola = parte(new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.42, 0.05), mat(col)), 0.16, 1.4, 0.3, 1.75); cola.rotation.z = 0.25;
    [-1, 1].forEach(s => { const b = parte(new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.035, 0.85, 6), mat(0x6b4226)), s * 0.68, 1.4, 0, 1.85); b.rotation.z = s * -1.05; });
    if (d.v % 2) {   // gorro de lana con pompón
      parte(new THREE.Mesh(new THREE.SphereGeometry(0.29, 14, 10, 0, Math.PI * 2, 0, Math.PI / 2), mat(col)), 0, 1.98, 0, 2.0);
      parte(new THREE.Mesh(new THREE.SphereGeometry(0.1, 10, 8), mat(0xffffff)), 0, 2.3, 0, 2.1);
    } else {         // sombrero de copa
      parte(new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.04, 18), negro), 0, 2.12, 0, 2.0);
      parte(new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.24, 0.36, 18), negro), 0, 2.31, 0, 2.05);
      parte(new THREE.Mesh(new THREE.CylinderGeometry(0.245, 0.245, 0.07, 18), mat(col)), 0, 2.17, 0, 2.1);
    }
    g.position.set(d.x, d.y, d.z); g.rotation.y = d.ry; G.scene.add(g);
    if (GuatemalaWorldSync.sombras && GuatemalaWorldSync.on) GuatemalaWorldSync.marcarSombras(g);
    const M = { g, d, t: ya ? 99 : 0, golpe: 0 };
    this.munecos.push(M); return M;
  },
  hacerMuneco() {
    const p = G.player; if (!p || !p.onGround || this.armando) return;
    const lista = this.S.munecos.filter(d => d.m === this.modo);
    if (lista.length >= 12) { UI.toast('⛄ Ya hay muchos muñecos aquí. ¡Están haciendo fiesta!', 2200); return; }
    const x = p.pos.x + Math.sin(p.yaw) * 1.7, z = p.pos.z + Math.cos(p.yaw) * 1.7, y = this.sueloEn(x, z, p.pos.y + 0.6);
    if (y < p.pos.y - 1.2) { UI.toast('Aquí no cabe un muñeco 🙈 Busca suelo plano', 1800); return; }
    const d = { m: this.modo, x: +x.toFixed(2), y: +y.toFixed(2), z: +z.toFixed(2), ry: +(p.yaw + Math.PI).toFixed(2), v: this.S.munecos.length };
    this.S.munecos.push(d); Save.commit();
    this.muneco(d, false); this.armando = 2.4;
    p.slowT = 2.4; p.slowK = 0; p.group.userData.agacha = 2.4;
    Sfx.pop(); UI.toast('⛄ Armando un muñeco de nieve…', 2000);
    Correo.enviar('nieve_muneco', 'Hizo un muñeco de nieve ⛄', { mensaje: 'Hizo un muñeco de nieve en ' + (this.modo === 'lobby' ? 'el Lobby' : 'el Jardín') + '.', munecos_en_total: String(this.S.munecos.length) }, 60000);
  },

  /* ------------------------------------------------------- bolas de nieve */
  lanzar() {
    const p = G.player; if (!p || this.cd > 0) return;
    this.cd = 0.45; p.group.userData.tiro = 1;
    if (!(typeof Sonido !== 'undefined' && Sonido.fx('bola-lanza', { vol: 0.55, varia: 0.12 }))) Sfx.whoosh();
    this.S.bolas++;
    setTimeout(() => { if (this.on && G.player === p) this.soltar(p); }, 150);
  },
  soltar(p) {
    const fx = Math.sin(p.yaw), fz = Math.cos(p.yaw), o = new V3(p.pos.x + fx * 0.5 + fz * 0.3, p.pos.y + 1.65, p.pos.z + fz * 0.5 - fx * 0.3);
    // Puntería suave: el objetivo más cercano que esté delante (cono de ~70°)
    let mejor = null, md = 18;
    const todos = (this.objetivos ? this.objetivos() : []).concat(this.munecos.map(M => ({ g: M.g, r: 0.75, alto: 1.2, muneco: M })));
    todos.forEach(T => {
      const tp = T.g.getWorldPosition(new V3()), dx = tp.x - p.pos.x, dz = tp.z - p.pos.z, d = Math.hypot(dx, dz);
      if (d < 1 || d > md) return;
      if ((dx * fx + dz * fz) / d < 0.55) return;
      mejor = T; md = d;
    });
    let v;
    if (mejor) {
      const tp = mejor.g.getWorldPosition(new V3()); tp.y += mejor.alto || 0.5;
      const d = Math.hypot(tp.x - o.x, tp.z - o.z), T = clamp(d / 15, 0.25, 1.2);
      v = new V3((tp.x - o.x) / T, (tp.y - o.y) / T + 0.5 * 20 * T, (tp.z - o.z) / T);
    } else v = new V3(fx * 15, 5.5, fz * 15);
    const m = new THREE.Mesh(new THREE.SphereGeometry(0.17, 12, 10), mat(0xffffff, { emissive: 0x6a7288 }));
    m.position.copy(o); G.scene.add(m);
    this.bolas.push({ m, v, vida: 4 });
  },
  explota(pos, n) {
    for (let i = 0; i < (n || 10); i++) {
      const s = new THREE.Mesh(new THREE.SphereGeometry(rand(0.05, 0.11), 6, 5), mat(0xffffff, { emissive: 0x808aa0 }));
      s.position.copy(pos); G.scene.add(s);
      G.particles.push({ o: s, v: new V3(rand(-3, 3), rand(1.5, 4.5), rand(-3, 3)), g: 12, life: 0.7, max: 0.7 });
    }
  },
  golpe(T, pos) {
    this.explota(pos, 14); G.puff('❄️', pos, 3, 0.5);
    const pego = typeof Sonido !== 'undefined' && Sonido.fx('bola-golpe', { vol: 0.75, pos, lejos: 30, varia: 0.12 });
    if (T.muneco) { T.muneco.golpe = 1; if (!pego) Sfx.pop(); return; }
    this.S.aciertos++; Save.commit();
    this.reac.push({ g: T.g, t: 0, dur: 1.1, z0: 0 });
    if (T.golpe) T.golpe();
    const caras = ['😾', '🙀', '😹', '❄️', '💢'], cara = caras[Math.floor(Math.random() * caras.length)];
    setTimeout(() => G.puff(cara, T.g.getWorldPosition(new V3()).add(new V3(0, 1.3, 0)), 1, 0.9), 120);
    if (Sfx.meow && Math.random() < 0.7) Sfx.meow(); else Sfx.yelp();
    UI.toast(`❄️ ¡Le diste a ${T.nombre || 'un animalito'}! ${cara}`, 1500);
    Correo.enviar('nieve_bola', 'Guerra de bolas de nieve ❄️', { mensaje: `Le dio con una bola de nieve a ${T.nombre || 'un animal'}.`, aciertos_en_total: String(this.S.aciertos) }, 90000);
  },

  /* ------------------------------------------------------------- ciclo */
  update(dt) {
    if (!this.on) return;
    const p = G.player, t = G.time;
    if (this.copos && p) { this.copos.position.set(p.pos.x, Math.max(-4, p.pos.y - 8), p.pos.z); this.copos.material.uniforms.t.value = t; }
    this.acum = Math.min(1, this.acum + dt / 50); this.capaMat.opacity = 0.2 + this.acum * 0.68;
    this.cd = Math.max(0, this.cd - dt);
    if (this.armando > 0) this.armando -= dt;
    // Muñecos: cada parte aparece con un rebote; si le pegan, tiembla
    this.munecos.forEach(M => {
      if (M.t < 4) {
        M.t += dt;
        M.g.children.forEach(o => { const k = clamp((M.t - o.userData.r) / 0.35, 0, 1); o.scale.setScalar(Math.max(0.001, k + Math.sin(k * Math.PI) * 0.3)); });
        if (M.t - dt < 2.15 && M.t >= 2.15) { Sfx.unlock(); G.puff('✨', M.g.position.clone().add(new V3(0, 2.4, 0)), 4, 0.5); }
      }
      if (M.golpe > 0) { M.golpe = Math.max(0, M.golpe - dt * 2.2); M.g.rotation.z = Math.sin(M.golpe * 22) * 0.12 * M.golpe; }
    });
    // Bolas en el aire
    for (let i = this.bolas.length - 1; i >= 0; i--) {
      const b = this.bolas[i]; b.vida -= dt; b.v.y -= 20 * dt; b.m.position.addScaledVector(b.v, dt); b.m.rotation.x += dt * 8;
      let fin = b.vida <= 0;
      if (!fin) {
        const todos = (this.objetivos ? this.objetivos() : []).concat(this.munecos.map(M => ({ g: M.g, r: 0.75, alto: 1.2, muneco: M })));
        for (const T of todos) {
          const tp = T.g.getWorldPosition(new V3()); tp.y += T.alto || 0.5;
          if (tp.distanceTo(b.m.position) < (T.r || 0.6) + 0.17) { this.golpe(T, b.m.position.clone()); fin = true; break; }
        }
      }
      if (!fin) { const s = this.sueloEn(b.m.position.x, b.m.position.z, b.m.position.y + 0.3); if (b.m.position.y < s + 0.1 && s > -1e8) { this.explota(b.m.position, 8); fin = true; if (typeof Sonido !== "undefined") Sonido.fx("bola-golpe", { vol: 0.4, pos: b.m.position, lejos: 25, rate: 1.15, varia: 0.15 }); } }
      if (fin) { G.scene.remove(b.m); b.m.geometry.dispose(); this.bolas.splice(i, 1); }
    }
    // Animales golpeados: brincan y se sacuden (se suma a su propio movimiento de cada cuadro)
    for (let i = this.reac.length - 1; i >= 0; i--) {
      const r = this.reac[i]; r.t += dt; const k = r.t / r.dur;
      if (k >= 1) { r.g.rotation.z = 0; this.reac.splice(i, 1); continue; }
      r.g.position.y += Math.sin(k * Math.PI) * 0.7; r.g.rotation.z = Math.sin(r.t * 30) * 0.25 * (1 - k);
    }
  },
  acciones() {
    if (!this.on) return [];
    return [
      { id: 'bola', icon: '❄️', label: 'Bola de nieve', key: 'KeyG', cls: 'blue', fn: () => this.lanzar() },
      { id: 'muneco', icon: '⛄', label: 'Hacer muñeco', key: 'KeyT', cls: 'dark', fn: () => this.hacerMuneco() }
    ];
  }
};
