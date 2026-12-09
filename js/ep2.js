'use strict';
/* =====================================================================
   EPISODIO 2 (31 DIC): Intro sorpresa → Cacería (cazadora vs bots) → Final.
   ===================================================================== */

/* ------------------------------------------------------ FASE A: INTRO */
const Intro31 = {
  lights: [], cancel: null,
  enter() {
    G.newScene(0x040003);
    G.scene.fog = new THREE.FogExp2(0x0a0004, 0.05);
    G.scene.add(new THREE.HemisphereLight(0x441122, 0x000000, 0.5));
    G.addBox(0, -0.5, 0, 80, 1, 80, 0x14060a, { noCollide: true });
    this.lights = [];
    for (let i = 0; i < 6; i++) {
      const a = i / 6 * Math.PI * 2, x = Math.cos(a) * 9, z = Math.sin(a) * 9;
      const bar = new THREE.Mesh(new THREE.BoxGeometry(0.25, 7, 0.25), glow(0xff1133)); bar.position.set(x, 3.5, z); G.scene.add(bar);
      const l = new THREE.PointLight(0xff1133, 1, 16); l.position.set(x * 0.8, 3, z * 0.8); G.scene.add(l);
      this.lights.push({ l, bar });
    }
    const hk = G.emojiSprite('🪝', 3); hk.position.set(0, 3.4, 0); G.scene.add(hk);
    G.cam.override = cam => { const t = G.time * 0.25; cam.position.set(Math.sin(t) * 16, 4, Math.cos(t) * 16); cam.lookAt(0, 3, 0); };
    G.busy = true;
    Sfx.setMusic('heart');
    const go = $('#intro-go'); go.textContent = CONFIG.BOTON_INTRO_31; go.style.visibility = 'hidden';
    UI.show('ov-intro31');
    this.cancel = UI.typeText($('#intro-text'), CONFIG.INTRO_31, 46, () => { go.style.visibility = 'visible'; });
  },
  update() {
    this.lights.forEach((o, i) => { const k = 0.55 + Math.sin(G.time * 6 + i * 2) * 0.25 + (Math.random() < 0.04 ? -0.5 : 0); o.l.intensity = Math.max(0.05, k); });
  },
  exit() { if (this.cancel) this.cancel(false); }
};
G.modes.intro31 = Intro31;

/* --------------------------------------------- FASE B: MODO CACERÍA */
const Hunt = {
  WALLS: [
    [-20, -18, 10, 1.2], [-24.4, -13, 1.2, 10], [-6, -20, 1.2, 10], [4, -14, 12, 1.2],
    [20, -20, 1.2, 10], [22, -8, 10, 1.2], [-22, 2, 10, 1.2], [-10, -4, 1.2, 10],
    [0, 4, 10, 1.2], [12, 4, 1.2, 10], [-18, 16, 1.2, 10], [-10, 22, 12, 1.2],
    [6, 18, 1.2, 10], [18, 14, 12, 1.2], [24, 22, 1.2, 8], [-2, -5, 6, 1.2]
  ],
  GENS: [[-14, -12], [14, -17], [-4, 13]],
  HOOKS: [[0, -25], [-27, 10], [27, 3]],
  BOTS: [{ c: 0x4fc3f7, n: 'Azul' }, { c: 0xffd54f, n: 'Ámbar' }, { c: 0x81c784, n: 'Menta' }],
  SPEED: 8.4, CARRY_SPEED: 6.8,

  enter(opts) {
    const S = Save.data.ep2;
    if (opts.fresh || S.sacrifices >= 3) { S.sacrifices = 0; Save.commit(); }
    G.newScene(0x05060c);
    this.fog = G.scene.fog = new THREE.FogExp2(0x0b0e1c, 0.026);
    this.hemi = new THREE.HemisphereLight(0x8fa0e8, 0x1c1c2c, 0.95); G.scene.add(this.hemi);
    const moon = new THREE.DirectionalLight(0x9aa8ff, 0.55); moon.position.set(-20, 40, 10); G.scene.add(moon);
    put(new THREE.Mesh(new THREE.SphereGeometry(6, 16, 12), glow(0xdfe6ff, { fog: false })), -60, 70, -90, G.scene);

    G.addBox(0, -0.5, 0, 70, 1, 70, 0x2a3350, { tag: 'ground' });
    [[0, -33, 68, 2], [0, 33, 68, 2], [-33, 0, 2, 68], [33, 0, 2, 68]].forEach(w => G.addBox(w[0], 2.5, w[1], w[2], 5, w[3], 0x262b40, { tag: 'wall' }));
    this.WALLS.forEach(w => G.addBox(w[0], 1.7, w[1], w[2], 3.4, w[3], 0x5a6390, { tag: 'wall' }));

    this.gens = this.GENS.map(([x, z]) => {
      G.addBox(x, 0.7, z, 1.8, 1.4, 1.2, 0x596078, { tag: 'wall' });
      put(box(0.3, 0.9, 0.3, 0x888ea8), x - 0.5, 1.8, z, G.scene); put(box(0.3, 0.6, 0.3, 0x888ea8), x + 0.5, 1.7, z, G.scene);
      const bulb = put(new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 8), glow(0x554400)), x, 2.4, z, G.scene);
      const light = new THREE.PointLight(0xffcc55, 0.4, 11); light.position.set(x, 2.6, z); G.scene.add(light);
      return { x, z, progress: 0, done: false, bulb, light, st: 0 };
    });

    const auraGeo = () => new THREE.CylinderGeometry(0.55, 0.55, 46, 12, 1, true);
    this.hooks = this.HOOKS.map(([x, z]) => {
      G.addBox(x, 2, z, 0.4, 4, 0.4, 0x551018, { tag: 'wall' });
      put(box(1.3, 0.2, 0.2, 0x551018), x + 0.5, 3.9, z, G.scene);
      const hk = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.08, 8, 14, Math.PI * 1.5), glow(0xff2244)); put(hk, x + 1, 3.3, z, G.scene);
      put(box(0.06, 0.5, 0.06, 0xff2244), x + 1, 3.7, z, G.scene);
      const ring = new THREE.Mesh(new THREE.RingGeometry(1.6, 2.1, 28), glow(0xff2244, { transparent: true, opacity: 0.5, side: THREE.DoubleSide, depthWrite: false }));
      ring.rotation.x = -Math.PI / 2; put(ring, x, 0.05, z, G.scene);
      const light = new THREE.PointLight(0xff2233, 1, 13); light.position.set(x + 0.8, 3.4, z); G.scene.add(light);
      // AURA: se dibuja por encima de todo (depthTest:false) → visible a través de los muros mientras se carga a un bot
      const aura = new THREE.Group(); aura.visible = false; aura.position.set(x, 0, z);
      const beam = new THREE.Mesh(auraGeo(), glow(0xff2244, { transparent: true, opacity: 0.35, depthTest: false, depthWrite: false, fog: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending }));
      beam.position.y = 23; beam.renderOrder = 998; aura.add(beam);
      const outline = new THREE.Mesh(new THREE.BoxGeometry(1.9, 4.6, 1.2), glow(0xff3355, { wireframe: true, depthTest: false, depthWrite: false, fog: false, transparent: true }));
      outline.position.set(0.5, 2.3, 0); outline.renderOrder = 999; aura.add(outline);
      const icon = G.emojiSprite('🪝', 0.085, { depthTest: false, fog: false, sizeAttenuation: false }); icon.position.set(0.5, 6.4, 0); icon.renderOrder = 1000; aura.add(icon);
      G.scene.add(aura);
      return { x, z, ring, light, aura, beam, icon };
    });

    const p = G.spawnPlayer('hunter', 0, 0.1, 27);
    p.speed = this.SPEED; p.canJump = false;
    this.plight = new THREE.PointLight(0xffa0b0, 1.9, 26); this.plight.position.set(0, 3.2, 0); p.group.add(this.plight);
    G.cam.yaw = 0; G.cam.pitch = 0.8; G.cam.dist = 12.5; G.cam.minPitch = 0.3;

    this.bots = [];
    this.BOTS.slice(S.sacrifices).forEach((b, i) => {
      const g = this.gens[i % 3], grp = makeAvatar('bot', b.c); G.scene.add(grp);
      this.bots.push({ grp, name: b.n, pos: new V3(g.x + 2.6, 0, g.z + 2.2), yaw: 0, state: 'repair', hp: 2, burst: 0, calm: 0, think: 0, ang: 0, det: 0, stuckT: 0, last: new V3(g.x, 0, g.z), t: 0, wander: null, rep: false });
    });
    this.carry = null; this.cd = 0; this.swing = 0; this.won = false; this.winT = -1; this.fadeT = -1; this.beams = [];
    this.walls = G.colliders.filter(c => c.tag === 'wall');
    Sfx.terror = 0; Sfx.chase = false; Sfx.setMusic('hunt');
    UI.toast('Sigue el latido… encuentra a los intrusos 💓', 3500);
  },
  exit() { Sfx.chase = false; $('#guide').style.display = 'none'; },

  alive(b) { return b.state === 'repair' || b.state === 'flee'; },
  blocked(x, z, r) {
    if (Math.abs(x) > 31.4 || Math.abs(z) > 31.4) return true;
    for (const c of this.walls) {
      const m = c.mesh.position, cx = clamp(x, m.x - c.hx, m.x + c.hx), cz = clamp(z, m.z - c.hz, m.z + c.hz);
      if ((x - cx) * (x - cx) + (z - cz) * (z - cz) < r * r) return true;
    }
    return false;
  },
  pushOut(pos, r) {
    for (const c of this.walls) {
      const m = c.mesh.position, cx = clamp(pos.x, m.x - c.hx, m.x + c.hx), cz = clamp(pos.z, m.z - c.hz, m.z + c.hz);
      const dx = pos.x - cx, dz = pos.z - cz, d2 = dx * dx + dz * dz;
      if (d2 >= r * r) continue;
      if (d2 > 1e-6) { const d = Math.sqrt(d2); pos.x = cx + dx / d * r; pos.z = cz + dz / d * r; }
      else if (c.hx - Math.abs(pos.x - m.x) < c.hz - Math.abs(pos.z - m.z)) pos.x = m.x + (pos.x >= m.x ? 1 : -1) * (c.hx + r);
      else pos.z = m.z + (pos.z >= m.z ? 1 : -1) * (c.hz + r);
    }
    pos.x = clamp(pos.x, -31.4, 31.4); pos.z = clamp(pos.z, -31.4, 31.4);
  },
  clear(pos, a, r) {
    const s = Math.sin(a), c = Math.cos(a);
    return !this.blocked(pos.x + s * 1.2, pos.z + c * 1.2, r) && !this.blocked(pos.x + s * 2.6, pos.z + c * 2.6, r);
  },
  // Huida: elige la dirección libre que más aleja de la cazadora
  fleeAngle(b) {
    const h = G.player.pos; let best = b.ang, bs = -1e9;
    for (let i = 0; i < 16; i++) {
      const a = i / 16 * Math.PI * 2; if (!this.clear(b.pos, a, 0.55)) continue;
      const qx = b.pos.x + Math.sin(a) * 5, qz = b.pos.z + Math.cos(a) * 5;
      const sc = Math.hypot(qx - h.x, qz - h.z) - (qx * qx + qz * qz) * 0.004 + Math.cos(a - b.ang) * 1.2 + (this.blocked(qx, qz, 0.6) ? -2.5 : 0);
      if (sc > bs) { bs = sc; best = a; }
    }
    return best;
  },
  // Ir hacia un objetivo rodeando muros
  seekAngle(b, tx, tz, dt) {
    if (b.det > 0) { b.det -= dt; return b.ang; }
    const want = Math.atan2(tx - b.pos.x, tz - b.pos.z);
    for (const off of [0, 0.5, -0.5, 1, -1, 1.6, -1.6, 2.3, -2.3, Math.PI]) {
      if (this.clear(b.pos, want + off, 0.55)) { if (off) b.det = 0.45; return want + off; }
    }
    return want + Math.PI;
  },
  pickGen(b) {
    let best = null, bd = 1e9;
    this.gens.forEach(g => {
      if (g.done) return;
      const taken = this.bots.some(o => o !== b && o.gen === g && this.alive(o));
      const d = Math.hypot(g.x - b.pos.x, g.z - b.pos.z) + (taken ? 30 : 0);
      if (d < bd) { bd = d; best = g; }
    });
    return best;
  },

  updateBot(b, dt) {
    const h = G.player, P = b.grp.userData.parts;
    if (b.state === 'gone') return;
    if (b.state === 'hooked') {
      b.t += dt; const k = b.hook;
      if (b.t < 0.7) { const u = b.t / 0.7; b.grp.position.lerpVectors(b.from, new V3(k.x + 1, 1.5, k.z), u); b.grp.rotation.set(0, b.grp.rotation.y, 0); }
      else {
        const u = b.t - 0.7; b.grp.position.set(k.x + 1, 1.5 + u * u * 7, k.z); b.grp.rotation.y += dt * 6;
        P.armL.rotation.x = P.armR.rotation.x = Math.PI; b.grp.scale.setScalar(Math.max(0.05, 1 - u * 0.3));
        if (Math.random() < 0.5) G.sparks(b.grp.position.clone(), 0xff3355, 1, 2);
      }
      if (b.t > 3.3) { G.scene.remove(b.grp); b.state = 'gone'; }
      return;
    }
    if (b.state === 'carried') {
      const s = Math.sin(h.yaw), c = Math.cos(h.yaw);
      b.grp.position.set(h.pos.x + c * 0.25, h.pos.y + 1.95, h.pos.z - s * 0.25);
      b.grp.rotation.set(Math.PI / 2, h.yaw, 0, 'YXZ'); b.pos.copy(h.pos);
      P.legL.rotation.x = Math.sin(G.time * 14) * 0.7; P.legR.rotation.x = -P.legL.rotation.x; P.armL.rotation.x = P.armR.rotation.x = -1.2;
      return;
    }
    if (b.state === 'down') {
      b.grp.position.set(b.pos.x, 0.25, b.pos.z); b.grp.rotation.set(-Math.PI / 2, b.yaw, 0, 'YXZ');
      P.armL.rotation.x = -2.6 + Math.sin(G.time * 3) * 0.2; P.armR.rotation.x = -2.2;
      return;
    }
    const dx = b.pos.x - h.pos.x, dz = b.pos.z - h.pos.z, dist = Math.hypot(dx, dz);
    if (b.state === 'repair' && dist < 13) { b.state = 'flee'; b.calm = 0; b.think = 0; b.gen = null; if (dist < 11) Sfx.yelp(); }
    if (b.state === 'flee') { if (dist > 22) { b.calm += dt; if (b.calm > 1.6) b.state = 'repair'; } else b.calm = 0; }
    let sp = b.hp === 2 ? 6.3 : 4.9; if (b.burst > 0) { b.burst -= dt; sp = 10.5; }
    let moving = true; b.rep = false;
    if (b.state === 'flee') {
      b.think -= dt; if (b.think <= 0) { b.think = 0.14; b.ang = this.fleeAngle(b); }
      if (dist > 18) sp *= 0.8;
    } else {
      const g = b.gen && !b.gen.done ? b.gen : (b.gen = this.pickGen(b));
      let tx, tz;
      if (g) {
        tx = g.x; tz = g.z;
        if (Math.hypot(tx - b.pos.x, tz - b.pos.z) < 2.25) {
          moving = false; b.rep = true; b.yaw = Math.atan2(tx - b.pos.x, tz - b.pos.z);
          g.progress += dt * 100 / 42;
          if (g.progress >= 100) { g.done = true; g.progress = 100; b.gen = null; Sfx.gen(); G.sparks(new V3(g.x, 2.4, g.z), 0xffe14d, 22, 6); UI.toast('⚡ Los intrusos repararon un generador', 2200); }
        }
      } else {
        if (!b.wander || Math.hypot(b.wander.x - b.pos.x, b.wander.z - b.pos.z) < 3) b.wander = { x: rand(-26, 26), z: rand(-26, 26) };
        tx = b.wander.x; tz = b.wander.z; sp *= 0.7;
      }
      if (moving) {
        b.ang = this.seekAngle(b, tx, tz, dt);
        b.stuckT += dt;
        if (b.stuckT > 1.4) { if (b.pos.distanceTo(b.last) < 1) { b.ang += rand(1.2, 2.6) * (Math.random() < 0.5 ? -1 : 1); b.det = 0.9; } b.last.copy(b.pos); b.stuckT = 0; }
      }
    }
    if (moving) {
      b.pos.x += Math.sin(b.ang) * sp * dt; b.pos.z += Math.cos(b.ang) * sp * dt; this.pushOut(b.pos, 0.5);
      let d = b.ang - b.yaw; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; b.yaw += d * Math.min(1, dt * 10);
    }
    const limp = b.hp === 1;
    b.grp.position.set(b.pos.x, limp && moving ? Math.abs(Math.sin(G.time * 9)) * 0.14 : 0, b.pos.z);
    b.grp.rotation.set(limp ? 0.3 : 0, b.yaw, limp ? Math.sin(G.time * 9) * 0.22 : 0, 'YXZ');
    animAvatar(b.grp, dt, moving, false, limp ? 8 : 13);
    if (b.rep) { P.armL.rotation.x = -1.3 + Math.sin(G.time * 16) * 0.4; P.armR.rotation.x = -1.3 - Math.sin(G.time * 16) * 0.4; }
    if (limp) P.armL.rotation.x = -0.9;
  },

  update(dt) {
    const p = G.player, S = Save.data.ep2;
    if (this.cd > 0) this.cd -= dt;
    this.pushOut(p.pos, 0.45);
    if (this.swing > 0) { this.swing -= dt; p.group.userData.parts.armR.rotation.x = -2.6 + (1 - this.swing / 0.35) * 2.6; }
    else if (this.carry) p.group.userData.parts.armL.rotation.x = -2.8;
    this.bots.forEach(b => this.updateBot(b, dt));

    this.gens.forEach((g, i) => {
      const active = this.bots.some(b => b.rep && b.gen === g);
      g.bulb.material.color.setHex(g.done ? 0xfff2a0 : active ? (Math.random() < 0.5 ? 0xffe14d : 0x664400) : 0x554400);
      g.light.intensity = g.done ? 1.3 : active ? 0.5 + Math.random() * 0.8 : 0.25 + Math.sin(G.time * 3 + i) * 0.08;
      g.st -= dt;
      if (g.st <= 0) { g.st = active ? 0.12 : g.done ? 1.5 : 0.7; G.sparks(new V3(g.x + rand(-0.6, 0.6), 1.6, g.z + rand(-0.4, 0.4)), 0xffe14d, active ? 3 : 1, active ? 4 : 2.5); }
    });

    // Ganchos: pulso normal + aura a través de los muros cuando lleva a alguien
    const carrying = !!this.carry; let nh = null, nd = 1e9;
    this.hooks.forEach((h, i) => {
      const k = 0.5 + Math.sin(G.time * 4 + i) * 0.5;
      h.ring.material.opacity = 0.3 + k * 0.4; h.ring.scale.setScalar(1 + k * (carrying ? 0.35 : 0.1)); h.light.intensity = 0.8 + k * 0.6;
      h.aura.visible = carrying;
      if (carrying) { h.beam.material.opacity = 0.22 + k * 0.3; h.icon.scale.setScalar(0.075 + k * 0.02); }
      const d = Math.hypot(h.x - p.pos.x, h.z - p.pos.z); if (d < nd) { nd = d; nh = h; }
    });
    this.nearHook = nh; this.nearHookD = nd;
    const gd = $('#guide');
    if (carrying && nd > 4.5) {
      const yaw = G.cam.yaw, dx = nh.x - p.pos.x, dz = nh.z - p.pos.z;
      const a = Math.atan2(dx * Math.cos(yaw) - dz * Math.sin(yaw), -dx * Math.sin(yaw) - dz * Math.cos(yaw));
      const R = Math.min(innerWidth, innerHeight) * 0.3;
      gd.style.display = 'block'; gd.style.left = (innerWidth / 2 + Math.sin(a) * R) + 'px'; gd.style.top = (innerHeight * 0.45 - Math.cos(a) * R) + 'px';
      $('#guide-arrow').style.transform = `rotate(${a - Math.PI / 2}rad)`; $('#guide-txt').textContent = '🪝 ' + Math.round(nd) + ' m';
    } else gd.style.display = 'none';

    for (let i = this.beams.length - 1; i >= 0; i--) {
      const bm = this.beams[i]; bm.t += dt; bm.m.material.opacity = clamp(0.7 - bm.t * 0.2, 0, 0.7); bm.m.scale.x = bm.m.scale.z = 1 + Math.sin(bm.t * 10) * 0.15;
      if (bm.t > 3.5) { G.scene.remove(bm.m); bm.m.geometry.dispose(); bm.m.material.dispose(); this.beams.splice(i, 1); }
    }

    // Radio de terror: el latido crece cuanto más cerca está un intruso
    let md = 1e9, chase = false;
    this.bots.forEach(b => { if (!this.alive(b)) return; const d = b.pos.distanceTo(p.pos); if (d < md) md = d; if (b.state === 'flee' && d < 15) chase = true; });
    Sfx.terror = this.won ? 0 : Math.pow(clamp(1 - (md - 3) / 30, 0, 1), 1.4); Sfx.chase = chase && !this.won;

    const ic = { repair: '🏃', flee: '😱', down: '😵', carried: '🎒', hooked: '🪝', gone: '🪝' };
    const done = '🪝'.repeat(Math.min(3, 3 - this.bots.length));
    UI.top(`Sacrificios ${S.sacrifices}/3 &nbsp; ${done}${this.bots.map(b => b.hp === 1 && this.alive(b) ? '🤕' : ic[b.state]).join('')}`);
    const downed = this.bots.some(b => b.state === 'down');
    UI.hint(this.won ? '¡Lo lograste! 🎆' : carrying ? 'Llévalo a un gancho rojo 🪝 (sigue la flecha)' : downed ? 'Carga al intruso derribado 🎒' : chase ? '¡Golpéalo! ⚔️' : 'Sigue el latido… 💓');

    if (this.winT > 0) {
      this.winT -= dt;
      if (this.winT <= 0) { this.fadeT = 2.6; Sfx.setMusic(null); Sfx.fanfare(); UI.toast('🎆 ¡Cacería completada! La niebla se disipa…', 3000); }
    }
    if (this.fadeT > 0) {
      this.fadeT -= dt; const k = clamp(this.fadeT / 2.6, 0, 1);
      this.fog.density = 0.026 * k; this.hemi.intensity = 0.95 + (1 - k) * 0.5;
      G.scene.background.setRGB(lerp(0.04, 0.02, k), lerp(0.06, 0.024, k), lerp(0.2, 0.047, k));
      if (Math.random() < 0.15) { G.firework(new V3(rand(-25, 25), rand(14, 24), rand(-25, 25)), [0xff4fa3, 0xffd54a, 0x22e0ff][Math.floor(rand(0, 3))]); Sfx.firework(); }
      if (this.fadeT <= 0) G.go('finale', { fromHunt: true });
    }
  },

  actions() {
    if (this.won) return [];
    const p = G.player.pos, a = [];
    if (this.carry) {
      if (this.nearHookD < 3.8) a.push({ id: 'hang', icon: '🪝', label: 'Colgar en Gancho', key: 'KeyE', cls: 'red', fn: () => this.hang() });
    } else {
      a.push({ id: 'hit', icon: '⚔️', label: 'Golpear', key: 'KeyF', cls: 'red', fn: () => this.attack() });
      if (this.bots.some(b => b.state === 'down' && b.pos.distanceTo(p) < 3)) a.push({ id: 'carry', icon: '🎒', label: 'Cargar', key: 'KeyE', cls: 'dark', fn: () => this.pick() });
    }
    return a;
  },
  attack() {
    if (this.cd > 0 || this.carry || this.won) return;
    this.cd = 0.85; this.swing = 0.35; Sfx.whoosh();
    const p = G.player; let best = null, bd = 3.1;
    this.bots.forEach(b => {
      if (!this.alive(b)) return;
      const dx = b.pos.x - p.pos.x, dz = b.pos.z - p.pos.z, d = Math.hypot(dx, dz);
      if (d < bd && (d < 1.8 || (Math.sin(p.yaw) * dx + Math.cos(p.yaw) * dz) / d > 0.05)) { bd = d; best = b; }
    });
    if (!best) return;
    best.hp--; Sfx.hit(); G.sparks(best.pos.clone().add(new V3(0, 1.3, 0)), 0xff3355, 14, 5);
    p.slowT = 0.9; p.slowK = 0.35;
    if (best.hp === 1) { best.state = 'flee'; best.burst = 1.7; best.think = 0; best.gen = null; Sfx.yelp(); UI.toast(`🤕 ¡${best.name} está herido! Un golpe más`, 1800); }
    else { best.state = 'down'; best.gen = null; Sfx.down(); UI.toast(`😵 ¡${best.name} cayó! Cárgalo 🎒`, 2200); }
  },
  pick() {
    if (this.carry) return;
    const p = G.player; let best = null, bd = 3;
    this.bots.forEach(b => { if (b.state !== 'down') return; const d = b.pos.distanceTo(p.pos); if (d < bd) { bd = d; best = b; } });
    if (!best) return;
    best.state = 'carried'; this.carry = best; p.speed = this.CARRY_SPEED; Sfx.pop();
    UI.toast('🪝 ¡Los ganchos brillan a través de los muros!', 2400);
  },
  hang() {
    const b = this.carry, h = this.nearHook; if (!b || !h || this.nearHookD >= 3.8) return;
    const S = Save.data.ep2;
    b.state = 'hooked'; b.t = 0; b.hook = h; b.from = b.grp.position.clone(); this.carry = null; G.player.speed = this.SPEED;
    S.sacrifices = Math.min(3, S.sacrifices + 1); Save.commit(); Sfx.hook();
    const m = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 70, 14, 1, true), glow(0xff2244, { transparent: true, opacity: 0.7, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
    m.position.set(h.x + 1, 35, h.z); G.scene.add(m); this.beams.push({ m, t: 0 });
    UI.toast(`🪝 ${S.sacrifices}/3 Sacrificios`, 2200);
    if (S.sacrifices >= 3) { this.won = true; this.winT = 3.2; S.completed = true; Save.commit(); }
  }
};
G.modes.hunt = Hunt;

/* ----------------------------------- FASE C: SANTUARIO DE AÑO NUEVO */
const Finale = {
  enter(opts) {
    const S1 = Save.data.ep1;
    G.newScene(0x0a0e2e);
    G.scene.add(new THREE.HemisphereLight(0x99aaff, 0x332244, 0.95));
    const d = new THREE.DirectionalLight(0xfff0cc, 0.6); d.position.set(10, 30, 20); G.scene.add(d);
    G.addBox(0, -1, 0, 36, 2, 36, 0x2d2760, { checkpoint: new V3(0, 0, 9) });
    G.addBox(0, -2.8, 0, 28, 1.6, 28, 0x1d1845, { noCollide: true });
    [[0, 17.6, 36.4, 0.6], [0, -17.6, 36.4, 0.6], [17.6, 0, 0.6, 36.4], [-17.6, 0, 0.6, 36.4]].forEach(e => put(box(e[2], 0.3, e[3], 0xffd54a, { emissive: 0x553300 }), e[0], 0.15, e[1], G.scene));
    put(box(5, 0.06, 20, 0xb3123a), 0, 0.03, 1, G.scene);

    // Estrellas
    const n = 500, a = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { const th = Math.random() * Math.PI * 2, ph = Math.acos(rand(-0.2, 1)), r = 200; a[i * 3] = r * Math.sin(ph) * Math.cos(th); a[i * 3 + 1] = r * Math.cos(ph); a[i * 3 + 2] = r * Math.sin(ph) * Math.sin(th); }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(a, 3));
    G.scene.add(new THREE.Points(geo, new THREE.PointsMaterial({ color: 0xffffff, size: 1.6, sizeAttenuation: false })));

    // Su cuadro del 24 en marco dorado gigante
    const fz = -14, fy = 6.2;
    put(box(10.4, 10.4, 0.6, 0xffc107, { emissive: 0x6b4a00 }), 0, fy, fz, G.scene);
    put(box(9.2, 9.2, 0.2, 0x7a5200), 0, fy, fz + 0.3, G.scene);
    const DR = S1.drawings || [], main = DR[2] || S1.drawing;
    const tex = main ? G.imageTex(main) : this.placeholder();
    // Sus otros dos dibujos, en marcos dorados a los lados
    [[0, -9.2], [1, 9.2]].forEach(([i, x]) => {
      if (!DR[i]) return;
      put(box(5.6, 5.6, 0.5, 0xffc107, { emissive: 0x6b4a00 }), x, 4.4, fz + 1.5, G.scene);
      const p2 = new THREE.Mesh(new THREE.PlaneGeometry(4.8, 4.8), new THREE.MeshBasicMaterial({ map: G.imageTex(DR[i]) })); p2.position.set(x, 4.4, fz + 1.78); G.scene.add(p2);
      put(box(1, 1.8, 1, 0x4a3fa0), x, 0.9, fz + 1.5, G.scene);
    });
    const pic = new THREE.Mesh(new THREE.PlaneGeometry(8.6, 8.6), new THREE.MeshBasicMaterial({ map: tex })); pic.position.set(0, fy, fz + 0.42); G.scene.add(pic);
    put(box(11.5, 1, 1.6, 0x4a3fa0), 0, 0.5, fz, G.scene);
    const lb = G.textSprite('🖼️ Tu obra del 24', 1.3, '#ffe9a8'); lb.position.set(0, 12.4, fz); G.scene.add(lb);
    const yr = G.textSprite('✨ ¡Feliz ' + (CONFIG.FECHA_EP2.getFullYear() + 1) + '! ✨', 3, '#ffd54a'); yr.position.set(0, 16.5, fz); G.scene.add(yr); this.year = yr;

    // Pilares de luz
    this.orbs = [];
    [[-14, -14], [14, -14], [-14, 14], [14, 14], [-9, -2], [9, -2]].forEach(([x, z], i) => {
      put(box(1, 4, 1, 0x4a3fa0), x, 2, z, G.scene);
      const o = put(new THREE.Mesh(new THREE.SphereGeometry(0.6, 12, 10), glow([0xff4fa3, 0x22e0ff, 0xffd54a][i % 3])), x, 4.9, z, G.scene); this.orbs.push(o);
    });

    // Farolitos de papel que suben al cielo sin parar
    this.farol = [];
    for (let i = 0; i < 26; i++) {
      const g = new THREE.Group(), c = [0xffc86b, 0xff9ad5, 0xffe9a8][i % 3];
      g.add(new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.24, 0.62, 8), glow(c, { transparent: true, opacity: 0.92 })));
      put(new THREE.Mesh(new THREE.SphereGeometry(0.13, 6, 5), glow(0xffffff)), 0, -0.2, 0, g);
      const o = { g, x: rand(-26, 26), z: rand(-30, 14), y: rand(0, 34), v: rand(0.9, 1.7), ph: rand(0, 6) }; G.scene.add(g); this.farol.push(o);
    }
    // Guirnaldas de luces entre los pilares
    this.guir = [];
    [[[-14, -14], [14, -14]], [[-14, -14], [-14, 14]], [[14, -14], [14, 14]], [[-9, -2], [-14, -14]], [[9, -2], [14, -14]]].forEach(([a, b], k) => {
      for (let i = 1; i < 12; i++) { const u = i / 12; this.guir.push(put(new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 6), glow([0xff4fa3, 0xffd54a, 0x22e0ff, 0xb06bff][(i + k) % 4])), lerp(a[0], b[0], u), 4.3 - Math.sin(u * Math.PI) * 1.3, lerp(a[1], b[1], u), G.scene)); }
    });
    // Confeti cayendo todo el tiempo
    const cn = 260, ca = new Float32Array(cn * 3), cc = new Float32Array(cn * 3), pal = [[1, 0.31, 0.64], [1, 0.84, 0.29], [0.13, 0.88, 1], [0.69, 0.42, 1], [1, 1, 1]];
    for (let i = 0; i < cn; i++) { ca.set([rand(-18, 18), rand(0, 22), rand(-18, 14)], i * 3); cc.set(pal[i % 5], i * 3); }
    const cg = new THREE.BufferGeometry(); cg.setAttribute('position', new THREE.BufferAttribute(ca, 3)); cg.setAttribute('color', new THREE.BufferAttribute(cc, 3));
    this.conf = new THREE.Points(cg, new THREE.PointsMaterial({ size: 0.2, vertexColors: true, transparent: true, opacity: 0.95, depthWrite: false })); this.conf.frustumCulled = false; G.scene.add(this.conf);
    // Los gatitos enanos (y el perrito) vinieron a la fiesta con gorrito
    this.inv = (CONFIG.GATOS_ENANOS || []).map((d, i, A) => {
      const g = Lugares.gatito(d), an = (i - (A.length - 1) / 2) * 0.5; g.position.set(Math.sin(an) * 6.2, 0, -6 + Math.cos(an) * 4.4 - 0.5); g.rotation.y = an; g.scale.setScalar(0.95);
      put(cone(0.13, 0.32, [0xff4fa3, 0x22e0ff, 0xffd54a][i % 3], 10), 0, 1.02, 0.3, g.userData.body); put(sph(0.05, 0xffffff), 0, 1.2, 0.3, g.userData.body);
      const nm = G.textSprite(d.nombre, 0.4, '#ffffff'); nm.position.y = 1.55; g.add(nm); G.scene.add(g); return { g, ph: i * 1.1 };
    });
    // Alfombra de pétalos y velitas alrededor del cofre
    for (let i = 0; i < 16; i++) { const a = i / 16 * 6.283; put(new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.3, 8), mat(0xfff6ea)), Math.cos(a) * 3.1, 0.15, -6 + Math.sin(a) * 3.1, G.scene); this.guir.push(put(new THREE.Mesh(new THREE.SphereGeometry(0.09, 6, 5), glow(0xffc86b)), Math.cos(a) * 3.1, 0.4, -6 + Math.sin(a) * 3.1, G.scene)); }
    for (let i = 0; i < 70; i++) { const p = put(new THREE.Mesh(new THREE.CircleGeometry(rand(0.1, 0.2), 6), glow([0xff9ad5, 0xffd1ec, 0xff4fa3][i % 3], { side: THREE.DoubleSide })), rand(-2.4, 2.4), 0.07, rand(-8, 10.5), G.scene); p.rotation.x = -Math.PI / 2; }

    // Cofre Dorado Definitivo
    G.addBox(0, 0.7, -6, 2.6, 1.4, 1.7, 0xffc107, { matOpts: { emissive: 0x6b4a00 } });
    this.lid = new THREE.Group(); this.lid.position.set(0, 1.4, -6.85); G.scene.add(this.lid);
    put(box(2.6, 0.55, 1.7, 0xffd54a, { emissive: 0x6b4a00 }), 0, 0.27, 0.85, this.lid);
    put(box(0.5, 0.6, 0.2, 0xff4fa3), 0, 0.9, -5.1, G.scene);
    this.lidOpen = Save.data.ep2.giftOpened;
    this.cl = G.textSprite('🏆 Cofre Dorado', 1.1, '#ffe9a8'); this.cl.position.set(0, 3.6, -6); G.scene.add(this.cl);
    G.addInteract({ x: 0, y: 0, z: -6, r: 4, icon: '🏆', label: 'Abrir Cofre Dorado', cls: 'gold', fn: () => this.openGift() });

    G.spawnPlayer('girl', 0, 0.2, 9);
    G.cam.yaw = 0; G.cam.pitch = 0.3; G.cam.dist = 10;
    // Su mascota exacta del 24, evolucionada, corre hacia ella
    this.petType = S1.pet || 'gato';
    this.follower = makeFollower(this.petType, true, 13, 0, -11); this.follower.k = 1.5; this.greet = 3;
    this.fw = 0.3;
    Sfx.setMusic('finale');
    if (!opts.fromHunt) Sfx.fanfare();
    const m = CONFIG.MASCOTAS[this.petType];
    setTimeout(() => { if (G.mode === this) UI.toast(`${m.emoji} ¡${m.nombre} creció y vino a recibirte!`, 3200); }, 900);
    UI.top('🎆 Santuario de Año Nuevo'); UI.hint('Abre el Cofre Dorado 🏆');
  },
  placeholder() {
    const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d');
    x.fillStyle = '#fffaf2'; x.fillRect(0, 0, 256, 256); x.fillStyle = '#b06bff'; x.font = 'bold 22px sans-serif'; x.textAlign = 'center';
    x.fillText('Aquí irá tu dibujo', 128, 120); x.font = '48px serif'; x.fillText('🎨', 128, 180);
    return new THREE.CanvasTexture(c);
  },
  update(dt) {
    const t = G.time;
    updateFollower(this.follower, dt);
    if (this.greet > 0) { this.greet -= dt; if (this.greet <= 0) { this.follower.k = 4; G.puff('💖', this.follower.grp.position.clone().add(new V3(0, 1.6, 0)), 6, 0.7); Sfx.love(); } }
    this.lid.rotation.x = lerp(this.lid.rotation.x, this.lidOpen ? -1.9 : 0, Math.min(1, dt * 4));
    this.cl.position.y = 3.6 + Math.sin(t * 2) * 0.2; this.year.position.y = 16.5 + Math.sin(t) * 0.4;
    this.orbs.forEach((o, i) => o.scale.setScalar(1 + Math.sin(t * 3 + i) * 0.18));
    this.farol.forEach(o => { o.y += o.v * dt; if (o.y > 38) { o.y = 0.5; o.x = rand(-26, 26); o.z = rand(-30, 14); } o.g.position.set(o.x + Math.sin(t * 0.5 + o.ph) * 1.2, o.y, o.z + Math.cos(t * 0.4 + o.ph) * 1.2); o.g.rotation.y = t * 0.3 + o.ph; });
    this.guir.forEach((b, i) => b.scale.setScalar(1 + Math.sin(t * 4 + i * 1.3) * 0.3));
    const ca = this.conf.geometry.attributes.position.array;
    for (let i = 0; i < ca.length; i += 3) { ca[i + 1] -= dt * (1.2 + (i % 7) * 0.18); ca[i] += Math.sin(t * 2 + i) * dt * 0.5; if (ca[i + 1] < 0) ca[i + 1] = 22; }
    this.conf.geometry.attributes.position.needsUpdate = true;
    this.inv.forEach(c => { c.g.position.y = Math.abs(Math.sin(t * 3.2 + c.ph)) * 0.35; c.g.userData.tail.rotation.z = Math.sin(t * 5 + c.ph) * 0.6; });
    this.fw -= dt;
    if (this.fw <= 0) {
      this.fw = rand(0.35, 1.1);
      const a = rand(0, Math.PI * 2), r = rand(22, 45);
      G.firework(new V3(Math.cos(a) * r, rand(14, 32), Math.sin(a) * r - 10), [0xff4fa3, 0xffd54a, 0x22e0ff, 0x3dff8f, 0xb06bff, 0xff7043][Math.floor(rand(0, 6))]);
      if (Math.random() < 0.6) Sfx.firework();
    }
  },
  actions() {
    const a = [{ id: 'jump', icon: '🦘', label: 'Saltar', key: 'Space', cls: 'blue', fn: () => { G.player.jumpQ = 0.16; } }];
    const it = G.near; if (it) a.push({ id: 'int' + it.id, icon: it.icon, label: it.label, key: 'KeyE', cls: it.cls, fn: it.fn });
    return a;
  },
  openGift() {
    const S1 = Save.data.ep1, S2 = Save.data.ep2, R = CONFIG.REGALO_31, m = CONFIG.MASCOTAS[this.petType];
    this.lidOpen = true; Sfx.unlock(); G.puff('✨', new V3(0, 2.4, -6), 10, 0.9);
    const ans = (S1.answers || []).map(x => `<div class="final-ans"><b>${esc(x.q)}</b>${esc(x.a)}</div>`).join('') || '<p class="tiny">(Aquí aparecerán las respuestas que le diste al Oráculo el 24.)</p>';
    $('#final-card').innerHTML = `<h2>🏆 Cofre Dorado Definitivo</h2><div class="final-msg" id="final-msg"></div>
      <div class="final-gift"><b>${esc(R.icono)}</b><strong>${esc(R.titulo)}</strong>${esc(R.detalle)}</div>
      <h3>🔮 Lo que le dijiste al Oráculo el 24</h3>${ans}
      <p class="tiny">${m.emoji} ${esc(m.nombre)} te acompañó hasta el final.</p>
      <button class="btn gold big" id="final-close">Volver al santuario 🎆</button>`;
    const cancel = UI.typeText($('#final-msg'), CONFIG.MENSAJE_FINAL_31, 26);
    $('#final-msg').addEventListener('click', () => cancel(true));
    $('#final-close').addEventListener('click', () => { cancel(false); UI.close('ov-final'); });
    setTimeout(() => UI.open('ov-final'), 600);
    S2.giftOpened = true; S2.completed = true; Save.commit(); Correo.ep2();
    UI.hint('¡Feliz Año Nuevo! 🎆');
  }
};
G.modes.finale = Finale;
