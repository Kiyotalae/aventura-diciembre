'use strict';
/* =====================================================================
   ACCIONES: lo que ella hace con las cosas de la casa mientras juega.
   · Acercarse a un objeto ofrece sus acciones (E, F, Q); tocarlo abre todas.
   · Todo punto (asiento, asa, repisa, mesa) se calcula desde el mueble en el momento:
     da igual si lo movió, giró, agrandó, duplicó o cargó.
   · Cada acción camina por un paso libre, se puede cancelar, y los datos cambian
     de golpe en un solo momento: nada se pierde ni se duplica.
   Qué se puede hacer con cada tipo de objeto: js/casa-usos.js
   ===================================================================== */
const Acc = {
  on: false, tareas: [], tok: 0, op: null, ruta: null, sentada: null, mano: { A: null, B: null }, vuelo: null, zonas: null, canal: { pausa: false, vol: 1 }, USOS: {},

  /* --------------------------------------------- medidas del mundo */
  yo() { const p = G.player.pos; return new V3(p.x - Jardin.X0, p.y, p.z); },
  it(id) { return Casa.est.items[id]; }, g(it) { return Casa.objs.get(it.id); }, T(it) { return CasaCat.T[it.t]; }, nom(it) { return it.n || CasaCat.T[it.t].n; },
  giroDe(it) { const v = new V3(0, 0, 1).applyQuaternion(new THREE.Quaternion(...it.q)); return Math.hypot(v.x, v.z) < 0.01 ? 0 : Math.atan2(v.x, v.z); },
  punto(it, l) { const g = this.g(it); return new V3(l[0], l[1], l[2]).applyMatrix4(g ? g.matrix : new THREE.Matrix4().compose(new V3(...it.p), new THREE.Quaternion(...it.q), new V3(...it.s))); },
  // Superficie donde se apoyan cosas: la del mueble o la que ella marcó en uno propio
  mesaDe(it) { if (it.fn && it.fn.t === 'superficie') { const b = CasaCat.armar(it.t)._bb; return { y: it.fn.p[1], x0: b.min.x, x1: b.max.x, z0: b.min.z, z1: b.max.z }; } const T = this.T(it); return it.ab && T.mesaAb || T.mesa || null; },
  // Plazas para sentarse o acostarse, en medidas de la casa
  plazas(it, tipo) {
    const T = this.T(it), L = [], G1 = this.giroDe(it); if (it.fn && it.fn.t === (tipo === 'cama' ? 'cama' : 'asiento')) L.push([it.fn.p[0], it.fn.p[1], it.fn.p[2], it.fn.g]); else if (!it.fn) L.push(...((tipo === 'cama' ? T.camas : T.asientos) || []));
    return L.map((a, i) => ({ it, i, tipo, p: this.punto(it, a), g: G1 + (a[3] || 0) }));
  },
  chica(it) { const T = CasaCat.armar(it.t), e = T._bb.getSize(new V3()); return Math.max(e.x * it.s[0], e.y * it.s[1], e.z * it.s[2]) < 0.12 || (T.asientos || T.camas || T.hojas) && Math.max(...it.s) < 0.45 && !it.fn; },
  // Centro de la jaladera (o de la hoja) para que la mano la alcance de verdad
  asa(it, n) {
    const g = this.g(it), H = g && g.userData.hojas; if (!H) return this.centro(it); n = n || 0; const T = this.T(it), ks = Object.keys(T._g).filter(k => k.endsWith('@' + n)), k = ks.find(q => /^(jaladeras|pomo|metal|boton2|oro|tecla)@/.test(q)) || ks[0]; if (!k) return this.centro(it);
    const c = T._g[k].boundingBox.getCenter(new V3()), v = H[n];
    if (it.t === 'comoda') c.x = this.yo().applyMatrix4(this._inv(g)).x < 0 ? -.26 : .26;
    g.updateMatrixWorld(true); c.sub(new V3(...v.userData.h.eje)).applyMatrix4(v.matrixWorld); c.x -= Jardin.X0; return c;
  },
  centro(it) { const b = CasaCat.armar(it.t)._bb; return this.punto(it, [(b.min.x + b.max.x) / 2, (b.min.y + b.max.y) / 2, (b.min.z + b.max.z) / 2]); },
  frente(it) { const b = CasaCat.armar(it.t)._bb; return this.punto(it, [(b.min.x + b.max.x) / 2, (b.min.y + b.max.y) / 2, b.max.z]); },
  // Distancia del jugador a la caja del objeto
  lejos(it, y) { const g = this.g(it); if (!g) return 99; const b = CasaCat.T[it.t]._bb, v = y.clone(); v.y += 0.95; const l = v.clone().applyMatrix4(this._inv(g)); l.set(clamp(l.x, b.min.x, b.max.x), clamp(l.y, b.min.y, b.max.y), clamp(l.z, b.min.z, b.max.z)).applyMatrix4(g.matrix); const dy = l.y - y.y; if (dy < -0.4 && !this.T(it).agua || dy > (this.T(it).acc === 'rotulo' ? 6 : 2.5)) return 99; return Math.hypot(l.x - v.x, l.z - v.z); },
  _inv(g) { return (this._mi || (this._mi = new THREE.Matrix4())).copy(g.matrix).invert(); },

  /* -------------------------------------------- caminar sin atorarse */
  // Altura del piso donde cabe parada en un punto; null si algo estorba
  cabe(x, z, y, cols, r) {
    r = r || 0.42; const X = x + Jardin.X0; let s = -99; for (const c of cols) { const m = c.mesh.position, t = m.y + c.hy; if (t <= y + 0.45 && t > s && Math.abs(X - m.x) < c.hx + 0.2 && Math.abs(z - m.z) < c.hz + 0.2) s = t; } if (s < y - 0.6) return null;
    for (const c of cols) { const m = c.mesh.position; if (m.y + c.hy <= s + 0.4 || m.y - c.hy >= s + 1.9) continue; if (Math.abs(X - m.x) < c.hx + r && Math.abs(z - m.z) < c.hz + r) { this._choca = c; return null; } } return s;
  },
  cerca(R) { const p = G.player.pos; return G.colliders.filter(c => { const m = c.mesh.position; return Math.abs(m.x - p.x) < c.hx + R && Math.abs(m.z - p.z) < c.hz + R && (R > 10 || m.y + c.hy > p.y - 4 && m.y - c.hy < p.y + 5.5); }); },
  // Puertas cerradas: el camino puede cruzarlas porque ella las abre al pasar
  cerrada(c) { const it = c.id && this.it(c.id); return it && !it.ab && this.T(it).acc === 'puerta' && this.T(it).hojas ? it : null; },
  // Busca el camino más corto a alguno de los destinos [{x, z, y}]
  camino(metas, fino) {
    const P = this.yo(), dy = Math.min(...metas.map(m => Math.abs(m.y - P.y))), R = Math.min(46, Math.max(...metas.map(m => Math.hypot(m.x - P.x, m.z - P.z))) + (dy > 1.2 ? 22 : 9)), C = this.cerca(R).filter(c => !this.cerrada(c)), B = new Map(), S = fino ? 0.11 : 0.25, K = (i, j, y) => i + ',' + j + ',' + Math.round(y * 2), H = [], V = new Map(), G1 = metas.reduce((s, m) => { s.x += m.x / metas.length; s.z += m.z / metas.length; s.y += m.y / metas.length; return s; }, { x: 0, y: 0, z: 0 }), ho = Math.max(...metas.map(m => Math.hypot(m.x - G1.x, m.z - G1.z))), h = (x, z, y) => Math.max(0, Math.hypot(G1.x - x, G1.z - z) - ho) + 2.5 * Math.max(0, Math.abs(G1.y - y) - 0.7);
    C.forEach(c => { const m = c.mesh.position, x = m.x - Jardin.X0; for (let i = Math.floor(x - c.hx - 0.45); i <= x + c.hx + 0.45; i++) for (let j = Math.floor(m.z - c.hz - 0.45); j <= m.z + c.hz + 0.45; j++) { const k = i * 4096 + j, l = B.get(k); if (l) l.push(c); else B.set(k, [c]); } }); const nada = [], ce = (x, z) => B.get(Math.floor(x) * 4096 + Math.floor(z)) || nada;
    const mete = n => { let i = H.length; H.push(n); while (i > 0) { const p = (i - 1) >> 1; if (H[p].f <= H[i].f) break; [H[p], H[i]] = [H[i], H[p]]; i = p; } }, saca = () => { const t = H[0], u = H.pop(); if (H.length) { H[0] = u; let i = 0; for (; ;) { let a = 2 * i + 1; if (a >= H.length) break; if (a + 1 < H.length && H[a + 1].f < H[a].f) a++; if (H[i].f <= H[a].f) break; [H[a], H[i]] = [H[i], H[a]]; i = a; } } return t; };
    mete({ i: 0, j: 0, x: P.x, z: P.z, y: P.y, g: 0, f: h(P.x, P.z, P.y), de: null }); let n = 0;
    while (H.length && n < 40000) {
      const a = saca(), k = K(a.i, a.j, a.y); if (V.has(k)) continue; n++; V.set(k, a); const fin = metas.find(m => Math.hypot(m.x - a.x, m.z - a.z) < 0.34 && Math.abs(m.y - a.y) < 0.7);
      if (fin) { const L = [{ x: fin.x, z: fin.z, y: a.y }]; let q = a; while (q.de) { L.unshift({ x: q.x, z: q.z, y: q.y }); q = q.de; } return { L: this.recta(L, C), fin }; }
      for (let d = 0; d < 8; d++) { const di = [1, -1, 0, 0, 1, 1, -1, -1][d], dj = [0, 0, 1, -1, 1, -1, 1, -1][d], x = P.x + (a.i + di) * S, z = P.z + (a.j + dj) * S; if (Math.abs(x - P.x) > R || Math.abs(z - P.z) > R) continue; const y = this.cabe(x, z, a.y, ce(x, z)); if (y == null || V.has(K(a.i + di, a.j + dj, y))) continue; const g = a.g + (d > 3 ? 1.414 : 1) * S; mete({ i: a.i + di, j: a.j + dj, x, z, y, g, f: g + h(x, z, y), de: a }); }
    }
    // Si empieza en un rincón muy justo, la cuadrícula gruesa no la deja ni salir: se intenta con pasos más cortos
    return !fino && n < 500 ? this.camino(metas, true) : null;
  },
  // Qué mueble cierra el paso: el que, si no estuviera, dejaría llegar
  estorbo(M) { const P = this.yo(), m = M[0], vistos = new Set(); for (const c of this.cerca(46)) { const it = c.id && this.it(c.id); if (!it || it.es || vistos.has(c.id) || c.mesh.position.y - c.hy > m.y + 1.8 || c.mesh.position.y + c.hy < m.y + 0.35) continue; const d = Math.hypot(c.mesh.position.x - Jardin.X0 - m.x, c.mesh.position.z - m.z) + 0.2 * Math.hypot(c.mesh.position.x - Jardin.X0 - P.x, c.mesh.position.z - P.z); vistos.add(c.id); vistos[c.id] = d; } const L = Array.from(vistos).sort((a, b) => vistos[a] - vistos[b]).slice(0, 6), v = this.cerca; for (const id of L) { this.cerca = R => v.call(this, R).filter(c => c.id !== id); let r = null; try { r = this.camino(M); } finally { delete this.cerca; this.cerca = v; } if (r) return this.it(id); } return null; },
  // Quita los puntos de sobra cuando se puede ir en línea recta
  recta(L, C) { const O = []; let a = this.yo(), i = 0; while (i < L.length) { let j = Math.min(L.length - 1, i + 14); for (; j > i; j--) { const b = L[j], n = Math.ceil(Math.hypot(b.x - a.x, b.z - a.z) / 0.15); if (Math.abs(b.y - a.y) > 0.05) continue; let ok = true; for (let k = 1; k < n && ok; k++) { const y = this.cabe(lerp(a.x, b.x, k / n), lerp(a.z, b.z, k / n), a.y, C); if (y == null || Math.abs(y - a.y) > 0.05) ok = false; } if (ok) break; } O.push(L[j]); a = L[j]; i = j + 1; } return O; },
  // Lugares libres alrededor de un objeto, primero los de su frente
  lugares(it, op) {
    op = op || {}; const c = op.p || this.centro(it), g = this.giroDe(it), y0 = G.player.pos.y, C = this.cerca(99).filter(q => { const m = q.mesh.position; return Math.abs(m.x - Jardin.X0 - c.x) < q.hx + 11 && Math.abs(m.z - c.z) < q.hz + 11; }), L = [], b = CasaCat.armar(it.t)._bb, s = it.s, ex = Math.max((b.max.x - b.min.x) * s[0], (b.max.z - b.min.z) * s[2]) / 2, te = this.T(it).donde === 'techo', al = te ? 7.5 : 2.4, n = Casas.nivelDe(Casa.id === 'original' ? 0 : te ? c.y - 0.8 : this.T(it).agua ? it.p[1] : c.y), encima = C.some(q => { const m = q.mesh.position, o = q.id && q.id !== it.id && this.it(q.id); return o && !o.es && Math.abs(m.y + q.hy - it.p[1]) < 0.08 && Math.abs(m.x - Jardin.X0 - it.p[0]) < q.hx && Math.abs(m.z - it.p[2]) < q.hz; }), /* sobre un mueble no se para */ pisos = Array.from(new Set([y0, encima ? y0 : it.p[1], Casa.id === 'original' ? 0 : n * Casa.H, (n - 1) * Casa.H]));
    for (let i = 0; i < 16; i++) { const a = g + i * Math.PI / 8, fr = Math.cos(a - g); if (op.frente && fr < 0.3) continue; for (let d = 0.3; d < (op.max || ex + 1.35); d += 0.1) { const x = c.x + Math.sin(a) * d, z = c.z + Math.cos(a) * d; let y = null; for (const p of pisos) { if (p > c.y + 0.6 || p < c.y - al - 0.2) continue; y = this.cabe(x, z, p, C,op.radio); if (y != null) break; } if (y == null || Math.abs(y - c.y) > al || y > it.p[1] + 0.3) continue;
      if (op.min && this.lejos(it, new V3(x,y,z)) < op.min) continue;
      L.push({ x, z, y, c: d - fr * (op.frente ? 0.5 : 0.25) }); break; } }
    return L.sort((a, b2) => a.c - b2.c).slice(0, op.frente ? 5 : 12);
  },

  /* ------------------------------------------------ pasos y esperas */
  // f(k) se llama cada cuadro con k de 0 a 1. Todo espera el reloj del juego, no el del navegador.
  espera(s, f, sin) { const tok = this.tok; return new Promise((ok, no) => { this.tareas.push({ t: 0, s: Math.max(s, 0.001), f, ok, no, tok }); if (f) f(0); }); },
  corta() { this.tok++; const L = this.tareas; this.tareas = []; L.forEach(t => t.no('CANCELA')); },
  // Una acción completa. Si se cancela a la mitad, todo queda como estaba en el último paso terminado.
  async hacer(n, f, cancelable) {
    if (this.op || !this.on || Casa.editando) return false; if (this.zona && this.zona.hielo) this.zona.sale(); else if (this.zona && n !== 'Salir') { UI.toast('Primero sal del agua por la escalera.', 1600); return false; } const o = this.op = { n, cancelable: cancelable !== false }; this.cerrarMenu(); G.player.guion = dt => this.guion(dt); let bien = false;
    try { await f(o); bien = true; } catch (e) { if (e !== 'CANCELA') { if (e && e.aviso) { Sfx.error(); UI.toast(e.aviso, 3000); } else console.error('Acción «' + n + '»', e); } }
    if (this.op === o) { this.op = null; this.ruta = null; this.vuelo = null; this.mano.A = this.mano.B = null; if (o.fin) o.fin(bien); this.inclina=0; this.cabeza=null; this.suelta(); this.lista = null; } return bien;
  },
  no(t) { return { aviso: t }; },
  cancelar(callado) { if (!this.op) return; if (!callado) { Sfx.click(); UI.toast('Cancelado', 900); } this.corta(); },
  // Le devuelve el control (si no está sentada, acostada, nadando…)
  suelta() { const p = G.player; if (!p) return; if (this.sentada) { p.guion = dt => this.quieta(dt); return; } if (this.zona) return; p.guion = null; p.vel.set(0, 0, 0); p.moving = false; const U = p.group.userData; U.forzar = null; p.group.rotation.x = p.group.rotation.z = 0; },
  mueve(dt, anda) { const p = G.player; p.moving = anda; p.vel.set(0, 0, 0); p.onGround = true; p.rapido = false; p.group.position.copy(p.pos); p.group.rotation.set(p.group.rotation.x, p.yaw, p.group.rotation.z, 'YXZ'); animAvatar(p.group, dt, anda, false, 9); G.shadow.visible = p.group.visible && !p.group.userData.forzar; G.shadow.position.set(p.pos.x, p.pos.y + 0.03, p.pos.z); G.shadow.scale.setScalar(1); },
  guion(dt) {
    const p = G.player, R = this.ruta; let anda = false; if (R && R.L.length && !(R.abre > 0 && (R.abre -= dt) > 0)) {
      const m = R.L[0], dx = m.x + Jardin.X0 - p.pos.x, dz = m.z - p.pos.z, d = Math.hypot(dx, dz), v = Math.min(d, 4.2 * dt);       if (d > 0.05) { const q = this.cerca(2).map(c => this.cerrada(c)).find((it, i, L) => { if (!it) return false; const c = this.centro(it), t = clamp(((c.x + Jardin.X0 - p.pos.x) * dx + (c.z - p.pos.z) * dz) / d, 0, Math.min(d, 1.05)); return Math.hypot(p.pos.x + dx / d * t - Jardin.X0 - c.x, p.pos.z + dz / d * t - c.z) < 0.9; }); if (q) { Casa.abrir(q, true); this.gira(Math.atan2(dx, dz), 1); const h = this.mano.B = { p: this.asa(q), k: 1 }; this.espera(0.45, () => { h.p = this.asa(q); }).catch(() => { }).then(() => { if (this.mano.B === h) this.mano.B = null; }); R.abre = 0.45; this.mueve(dt, false); return; } }
      if (d > 1e-4) { p.pos.x += dx / d * v; p.pos.z += dz / d * v; this.gira(Math.atan2(dx, dz), dt * 12); } if (d < 0.05) { R.L.shift(); if (!R.L.length) R.ok(); }
      const y = this.cabe(p.pos.x - Jardin.X0, p.pos.z, p.pos.y, this._cc || (this._cc = this.cerca(3)), 0.1); this._cc = null; if (y != null) p.pos.y = lerp(p.pos.y, y, 1 - Math.exp(-dt * 18)); else p.pos.y = lerp(p.pos.y, m.y, 1 - Math.exp(-dt * 10)); anda = true;
    } this.mueve(dt, anda);
  },
  gira(a, k) { const p = G.player; let d = a - p.yaw; d = Math.atan2(Math.sin(d), Math.cos(d)); p.yaw += d * Math.min(1, k); },
  async voltea(a) { const p = G.player, y0 = p.yaw; let d = a - y0; d = Math.atan2(Math.sin(d), Math.cos(d)); if (Math.abs(d) > 0.05) await this.espera(Math.min(0.35, Math.abs(d) * 0.2), k => { p.yaw = y0 + d * k; }); },
  hacia(v) { const y = this.yo(); return Math.atan2(v.x - y.x, v.z - y.z); },
  andar(L) { return new Promise((ok, no) => { const tok = this.tok; this.ruta = { L, ok: () => { this.ruta = null; ok(); } }; this.tareas.push({ t: 0, s: 60, ok, no, tok, ruta: 1 }); }); },
  // Se acerca a un objeto por donde se pueda y se voltea hacia él
  async ir(it, op) {
    op = op || {}; if (this.sentada) await this.levantar(); const c = op.p || this.centro(it), y = this.yo(), d = this.lejos(it, y), fr = Math.cos(this.hacia(y.clone().set(c.x, 0, c.z)) + Math.PI - this.giroDe(it));
    if (d >= (op.min || 0) && d < (op.d || 0.72) && (!op.frente || fr > 0.35)) { if (!op.sinGirar) await this.voltea(this.hacia(c)); return; }
    const M = this.lugares(it, op); if (!M.length) throw this.no('No hay lugar para pararse junto a «' + this.nom(it) + '». Deja un espacio libre' + (op.frente ? ' enfrente.' : ' a su lado.'));
    const R = this.camino(M); if (!R) { const q = this.estorbo(M); throw this.no('No encuentro por dónde pasar para llegar a «' + this.nom(it) + '»' + (q ? ': estorba «' + this.nom(q) + '».' : '.')); }
    await this.andar(R.L); if (!op.sinGirar) await this.voltea(this.hacia(op.p || (this.g(it) ? this.centro(it) : c)));
  },

  /* ----------------------------------------------- manos y cuerpo */
  aLocal(v) { const p = G.player, dx = v.x + Jardin.X0 - p.pos.x, dy = v.y - p.group.position.y, dz = v.z - p.pos.z, c = Math.cos(p.yaw), s = Math.sin(p.yaw); return [dx * c - dz * s, dy, dx * s + dz * c]; },
  aCasa(l) { const p = G.player, c = Math.cos(p.yaw), s = Math.sin(p.yaw); return new V3(p.pos.x - Jardin.X0 + l[0] * c + l[2] * s, p.group.position.y + l[1], p.pos.z - l[0] * s + l[2] * c); },
  UNA: { taza: 1, vaso: 1, galleta: 1 },
  una(e) { return !!this.UNA[e.t] || e.t === 'cosa' && (() => { const b = CasaCat.armar(e.it.t)._bb.getSize(new V3()); return Math.max(b.x * e.it.s[0], b.z * e.it.s[2]) < 0.16; })(); },
  radioDe(e) { if (e.t !== 'cosa') return Comida.TIPOS[e.t].r; const b = CasaCat.armar(e.it.t)._bb.getSize(new V3()); return Math.max(0.03, Math.max(b.x * e.it.s[0], b.z * e.it.s[2]) / 2); },
  enMano(e) { const r = this.radioDe(e); return this.una(e) ? [0.17, 0.96, 0.33] : [0, 0.93, 0.24 + Math.min(0.34, r * 0.75)]; },
  lugarMano(e) { const y = G.player.yaw; return { p: this.aCasa(this.enMano(e)), g: y }; },
  boca() { return [0, 1.47, 0.24]; },
  // Escribe en la pose dónde van las manos: lo que carga, lo que alcanza o los cubiertos
  brazos(pose) {
    pose.inclina = this.inclina || pose.inclina || 0;
    if (this.op && (this.mano.A || this.mano.B || this.inclina)) {
      const u=G.player.group.userData,m=u.model;
      if(m){m.rotation.x=m.rotation.z=m.position.y=0;if(u.ms)m.scale.copy(u.ms);}
    }
    const e = Comida.mano(), R = { A: [-0.24, 0.72, 0.05], B: [0.28, 0.72, 0.05] }, pon = (k, t, w) => { const q = R[k], a = w == null ? 1 : w * w * (3 - 2 * w); Avatar3D.alcanza(pose, 'arm' + k, [lerp(q[0], t[0], a), lerp(q[1], t[1], a), lerp(q[2], t[2], a)], k === 'A' ? [-1, -0.8, -0.2] : [1, -0.8, -0.2]); };
    if (e) { const v = this.vuelo && this.vuelo.id === e.id ? this.aLocal(this.vuelo.p) : this.enMano(e), r = Math.min(0.2, this.radioDe(e)); if (this.una(e)) pon('B', [v[0] + 0.02, v[1] + 0.05, v[2] - 0.03]); else { pon('A', [v[0] - r, v[1] + 0.02, v[2] - 0.03]); if (!this.mano.B) pon('B', [v[0] + r, v[1] + 0.02, v[2] - 0.03]); } }
    ['A', 'B'].forEach(k => { const m = this.mano[k]; if (m) pon(k, m.l || this.aLocal(m.p), m.k); }); if (this.cabeza != null) pose.head = this.cabeza; return pose;
  },
  encima(pose) { Acc.brazos(pose); },
  // Lleva la mano a un punto (que puede moverse) y la regresa
  async alcanza(f, s, dentro, k) { const m = this.mano[k || 'B'] = { p: f(), k: 0 }; await this.espera(s || 0.28, q => { m.p = f(); m.k = q; }); if (dentro) await dentro(m); await this.espera(0.22, q => { m.p = f(); m.k = 1 - q; }); this.mano[k || 'B'] = null; },
  // Abre o cierra tomando la jaladera: la mano acompaña a la puerta mientras gira
  async abrir(it, si, n) {
    if (!!it.ab === !!si) return;
    const T = this.T(it), cajon = T.acc === 'cajones';
    const min = cajon ? .36 + T.hojas[0].d[2]*it.s[2] : 0;
    await this.ir(it, { p:this.asa(it,n), frente:!T.vano && T.acc!=='cofre', min });
    if (cajon && si && Input.lookId==null) {
      const cam=G.cam, p=G.player.pos, g=this.giroDe(it);
      const delta=Math.atan2(Math.sin(cam.yaw-g),Math.cos(cam.yaw-g));
      // Vista de tres cuartos del cajón. Cualquier gesto de cámara devuelve el control.
      cam.detalle={x:p.x,y:p.y,z:p.z, yaw:cam.fp ? G.player.yaw+Math.PI : g+(delta<0?-1:1)*1.18,
        pitch:cam.fp ? 1.1 : .64, altura:this.asa(it,n).y-p.y+.34};
    }
    await this.alcanza(() => this.asa(it,n), .28, async h => {
      Casa.abrir(it, si);
      await this.espera(.69, () => {
        h.p=this.asa(it,n);
        this.inclina=clamp((this.aLocal(h.p)[2]-.39)*1.65,0,.58);
      });
      this.inclina=0;
    }, 'B');
    if (cajon && !si) G.cam.detalle=null;
  },
  // Mueve un alimento de un lugar a otro con la mano. El dato cambia al terminar el viaje.
  async pasar(e, d, s) {
    const a = Comida.lugar(e), b = Comida.lugar(e, d); if (!b) throw this.no('Ahí no se puede poner.'); const u = this.vuelo = { id: e.id, p: a.p.clone(), g: a.g }, sube = Math.max(0, Math.min(0.16, a.p.distanceTo(b.p) * 0.2)); let dg = b.g - a.g; dg = Math.atan2(Math.sin(dg), Math.cos(dg));
    if (e.d.k !== 'mano') { const f = () => u.p.clone().add(new V3(0, 0.03, 0)); this.mano.B = { p: f(), k: 0 }; if (!this.una(e)) this.mano.A = { p: f(), k: 0 }; const lados = q => { const r = this.una(e) ? 0 : Math.min(0.2, this.radioDe(e)), c = Math.cos(G.player.yaw) * r, z = Math.sin(G.player.yaw) * r; this.mano.B.p = f().add(new V3(c, 0, -z)); this.mano.B.k = q; if (this.mano.A) { this.mano.A.p = f().add(new V3(-c, 0, z)); this.mano.A.k = q; } }; await this.espera(0.3, lados); await this.espera(s || 0.42, k => { const t = Comida.lugar(e, d) || b, q = k * k * (3 - 2 * k); u.p.lerpVectors(a.p, t.p, q); u.p.y += Math.sin(q * Math.PI) * sube; u.g = a.g + dg * q; lados(1); }); }
    else await this.espera(s || 0.45, k => { const q = k * k * (3 - 2 * k); u.p.lerpVectors(a.p, b.p, q); u.p.y += Math.sin(q * Math.PI) * sube; u.g = a.g + dg * q; });
    e.d = d; this.vuelo = null; this.mano.A = this.mano.B = null; Comida.pintar(e); Casa.pronto(); Sfx.pop();
  },

  /* ----------------------------------------------- sentarse y más */
  POSES: {
    asiento: (t, S) => { const c = clamp((0.34 - (S.alto || 0)) / 0.34, 0, 1), a = Math.max(1.02, Math.acos(clamp((S.hueco || 0.1) / 0.34, 0, 1))), v = S.balancea ? Math.sin(t * 2) * 0.25 : 0; return { legA: a + v, legB: a + v, legA2: -a + v * 1.4, legB2: -a + v * 1.4, armA: 0.55, armB: 0.55, armA2: 0.5, armB2: 0.5, armAz: 0.05, armBz: -0.05, head: Math.sin(t * 1.1) * 0.03, heady: Math.sin(t * 0.4) * 0.25 }; },
    cama: t => ({ armA: 0.15, armB: 0.15, armAz: 0.12, armBz: -0.12, armA2: 0.3 + Math.sin(t * 1.4) * 0.03, armB2: 0.3 + Math.sin(t * 1.4) * 0.03, legA2: -0.08, legB2: -0.08, head: 0.1 })
  },
  // Cadera a la altura del asiento, pies hacia el piso y mirando al frente de la plaza
  altoSentada(P) { return P.p.y + 0.1 - 0.77; },
  async sentar(P, op) {
    op = op || {}; const it = P.it, p = G.player, cama = P.tipo === 'cama'; if (this.sentada) await this.levantar(); if (Casa.id === 'original' && P.p.y > this.yo().y + 2.2) throw this.no('Está muy alto.');
    await this.ir(it, { p: new V3(P.p.x, P.p.y, P.p.z), d: 0.5, max: 1.9, sinGirar: 1 }); const a = p.pos.clone(), piso = a.y, y0 = p.yaw, b = new V3(P.p.x + Jardin.X0, cama ? P.p.y + 0.12 : this.altoSentada(P), P.p.z); let d = P.g - y0; d = Math.atan2(Math.sin(d), Math.cos(d));
    if (cama) { b.x -= Math.sin(P.g) * -0.95; b.z -= Math.cos(P.g) * -0.95; } const S = { it: it.id, i: P.i, tipo: P.tipo, piso, hueco: clamp(P.p.y + 0.1 - 0.43 - piso, 0.05, 0.3), balancea: op.balancea, pose: op.pose || this.POSES[cama ? 'cama' : 'asiento'], g: P.g, base: b.clone(), op, desde: [a.x - Jardin.X0 - P.p.x, a.z - P.p.z] };
    await this.espera(0.3, k => { p.yaw = y0 + d * k; p.pos.lerpVectors(a, new V3(b.x + Math.sin(P.g) * (cama ? 0 : 0.18), a.y, b.z + Math.cos(P.g) * (cama ? 0 : 0.18)), k); });
    const c = p.pos.clone(); this.sentada = S; if (op.agua) S.agua = true; const U = p.group.userData; U.forzar = { id: 'sienta' + it.id + P.i, pose: t => this.brazos(S.pose(t, S)) }; await this.espera(cama ? 0.6 : 0.4, k => { p.pos.lerpVectors(c, b, k); if (cama) p.group.rotation.x = -Math.PI / 2 * k; }); Sfx.whoosh(); if (op.al) op.al(S);
    return S;
  },
  // Mientras está sentada el mueble manda: si lo movieron, ella se acomoda; si ya no está, se levanta
  quieta(dt) {
    const S = this.sentada, p = G.player; if (!S) return;
    const it = this.it(S.it), P = it && this.plazas(it, S.tipo)[S.i]; if (!P) { this.pararse(); return; }
    if (S.tipo === 'cama') { p.pos.set(P.p.x + Jardin.X0 + Math.sin(P.g) * 0.95, P.p.y + 0.12, P.p.z + Math.cos(P.g) * 0.95); } else p.pos.set(P.p.x + Jardin.X0, this.altoSentada(P), P.p.z); p.yaw = P.g; if (S.op.cada) S.op.cada(dt, S, P); this.mueve(dt, false);
    const m = Input.getMove(); if (!this.op && Math.hypot(m.x, m.y) > 0.5) { S.quiere = (S.quiere || 0) + dt; if (S.quiere > 0.35) this.hacer('Levantarse', () => this.levantar(), false); } else S.quiere = 0;
  },
  lado(S) { const p = G.player, C = this.cerca(8), x = (S.balancea ? S.base.x : p.pos.x) - Jardin.X0 - (S.tipo === 'cama' ? Math.sin(S.g) * 0.95 : 0), z = (S.balancea ? S.base.z : p.pos.z) - (S.tipo === 'cama' ? Math.cos(S.g) * 0.95 : 0); if (S.desde) { const X = x + S.desde[0], Z = z + S.desde[1], y = this.cabe(X, Z, S.piso, C); if (y != null && Math.abs(y - S.piso) < 0.5) return new V3(X + Jardin.X0, y, Z); } for (let d = 0.45; d < 4; d += 0.15) for (let i = 0; i < 16; i++) { const a = S.g + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * Math.PI / 8 + (S.tipo === 'cama' ? Math.PI / 2 : 0), X = x + Math.sin(a) * d, Z = z + Math.cos(a) * d, y = this.cabe(X, Z, S.piso, C); if (y != null && Math.abs(y - S.piso) < 0.5) return new V3(X + Jardin.X0, y, Z); } const q = Casas.P[Casa.id] ? Casas.llega(Casas.P[Casa.id]) : [0, 3.2]; return new V3(q[0] + Jardin.X0, Casa.id === 'original' ? 0 : 0.1, q[1]); },
  // Se levanta por un lado despejado, aunque la mesa haya cambiado de sitio
  async levantar() { const S = this.sentada, p = G.player; if (!S) return; const b = this.lado(S), a = p.pos.clone(); if (S.op.sale) S.op.sale(S); const U = p.group.userData; this.sentada = null; if (!this.op) return this.pararse(); p.guion = dt => this.guion(dt); U.forzar = null; const r = p.group.rotation.x, y = p.yaw; let d = Math.atan2(b.x - a.x, b.z - a.z) - y; d = Math.atan2(Math.sin(d), Math.cos(d)); try { await this.espera(0.42, k => { p.pos.lerpVectors(a, b, k); p.pos.y = lerp(a.y, b.y, Math.min(1, k * 1.6)); p.group.rotation.x = r * (1 - k); p.yaw = y + d * k; }); } finally { p.pos.copy(b); p.group.rotation.x = 0; } },
  pararse() { const S = this.sentada, p = G.player; if (!S) return; const b = this.lado(S); if (S.op.sale) S.op.sale(S); this.sentada = null; p.pos.copy(b); p.group.userData.forzar = null; p.group.rotation.x = 0; p.guion = null; p.vel.set(0, 0, 0); p.group.position.copy(p.pos); },

  /* ------------------------------------------------- sobre la mesa */
  // Sitio libre en una superficie, lo más cerca posible de «quiere» (medidas de la casa). null: está llena.
  sitio(it, r, quiere, menos, justo) {
    const M = this.mesaDe(it), g = this.g(it); if (!M || !g) return null; const s = it.s, q = quiere.clone().applyMatrix4(this._inv(g).clone()), oc = [], Y = this.punto(it, [0, M.y, 0]).y, T = this.T(it), inv = this._inv(g).clone();
    Comida.sobre(it.id).forEach(e => { if (e.id !== menos) oc.push([e.d.p[0], e.d.p[1], this.radioDe(e)]); });
    Object.values(Casa.est.items).forEach(o => { if (o.id === it.id || o.es) return; const b = CasaCat.T[o.t]._bb; if (!b || Math.abs(o.p[1] + b.min.y * o.s[1] - Y) > 0.08 && !(o.p[1] < Y && o.p[1] + b.max.y * o.s[1] > Y + 0.05)) return; const v = new V3(o.p[0], Y, o.p[2]).applyMatrix4(inv); if (v.x < M.x0 - 0.6 || v.x > M.x1 + 0.6 || v.z < M.z0 - 0.6 || v.z > M.z1 + 0.6) return; oc.push([v.x, v.z, Math.max((b.max.x - b.min.x) * o.s[0], (b.max.z - b.min.z) * o.s[2]) * 0.42]); });
    const px = Math.min(r, (M.x1 - M.x0) * s[0] / 2) / s[0], pz = Math.min(r, (M.z1 - M.z0) * s[2] / 2) / s[2]; let best = null, bd = 1e9; const libre = (x, z) => !oc.some(o => Math.hypot((x - o[0]) * s[0], (z - o[1]) * s[2]) < o[2] + r * 0.92) && !(T.mesaR && Math.hypot(x, z) > T.mesaR - px * 0.7);
    const x1 = clamp(q.x, M.x0 + px, M.x1 - px), z1 = clamp(q.z, M.z0 + pz, M.z1 - pz); if (libre(x1, z1)) return [x1, z1]; if (justo) return null; const nx = Math.min(40, Math.max(1, Math.ceil((M.x1 - M.x0 - 2 * px) * s[0] / 0.06))), nz = Math.min(40, Math.max(1, Math.ceil((M.z1 - M.z0 - 2 * pz) * s[2] / 0.06)));
    for (let i = 0; i <= nx; i++) for (let j = 0; j <= nz; j++) { const x = lerp(M.x0 + px, M.x1 - px, i / nx), z = lerp(M.z0 + pz, M.z1 - pz, j / nz), d = Math.hypot((x - q.x) * s[0], (z - q.z) * s[2]); if (d < bd && libre(x, z)) { bd = d; best = [x, z]; } } return best;
  },
  // Dónde conviene servir: delante de la silla libre más cercana; si no hay, donde ella está
  delante(it) { const y = this.yo(); let m = null, d0 = 2.6; this.asientos().forEach(P => { const f = new V3(P.p.x + Math.sin(P.g) * 0.52, 0, P.p.z + Math.cos(P.g) * 0.52), M = this.mesaDe(it), l = new V3(f.x, 0, f.z).applyMatrix4(this._inv(this.g(it))); l.y = 0; if (!M || l.x < M.x0 - 0.15 || l.x > M.x1 + 0.15 || l.z < M.z0 - 0.15 || l.z > M.z1 + 0.15) return; const d = Math.hypot(P.p.x - y.x, P.p.z - y.z); if (d < d0) { const v = f.clone(); v.y = this.punto(it, [0, M.y, 0]).y; if (Comida.sobre(it.id).some(e => { const L = Comida.lugar(e); return L && Math.hypot(L.p.x - v.x, L.p.z - v.z) < 0.2; })) return; d0 = d; m = { p: v, g: P.g + Math.PI }; } }); return m; },
  asientos() { const L = []; Object.values(Casa.est.items).forEach(it => { if ((this.T(it).asientos || it.fn && it.fn.t === 'asiento') && this.g(it) && this.lejos(it, this.yo()) < 4) L.push(...this.plazas(it, 'asiento')); }); return L; },
  async poner(it, quiere, giro, justo) {
    const e = Comida.mano(); if (!e) return; const M = this.mesaDe(it), dl = quiere ? null : this.delante(it), y = this.yo(); let q = quiere || dl && dl.p; if (!q) { const f = new V3(y.x + Math.sin(G.player.yaw) * 0.6, 0, y.z + Math.cos(G.player.yaw) * 0.6); f.y = this.punto(it, [0, M.y, 0]).y; q = f; }
    const p = this.sitio(it, this.radioDe(e), q, null, justo); if (!p) throw this.no(justo ? 'Ahí no cabe sin encimarse. Elige otro lugar: sigues con ' + Comida.nombre(e).toLowerCase() + ' en la mano.' : '«' + this.nom(it) + '» está llena. Sigues con ' + Comida.nombre(e).toLowerCase() + ' en la mano: elige otro lugar.');
    const w = this.punto(it, [p[0], M.y, p[1]]); await this.ir(it, { p: w, d: 0.4, max: 2.2 }); await this.voltea(this.hacia(w)); const g = giro != null ? giro : dl ? dl.g : G.player.yaw + Math.PI, d = { k: 'sobre', o: it.id, p: p.map(v => +v.toFixed(4)), g: +(g - this.giroDe(it)).toFixed(3) };
    if (e.t === 'cosa') { const o = e.it, b = CasaCat.T[o.t]._bb, L = w.clone(); await this.pasar(e, d); o.p = [L.x, L.y - b.min.y * o.s[1] + 0.001, L.z].map(v => +v.toFixed(5)); const Q = new THREE.Quaternion().setFromAxisAngle(new V3(0, 1, 0), g + Math.PI); o.q = [Q.x, Q.y, Q.z, Q.w]; o.v = it.id; Comida.quitar(e); Casa.est.items[o.id] = o; Casa.poner(o.id); Casa.choques(); Casa.foto(); Casa.guardar(); }
    else await this.pasar(e, d);
  },
  async tomar(e) { if (Comida.mano()) throw this.no('Ya llevas ' + Comida.nombre(Comida.mano()).toLowerCase() + ' en la mano.'); const L = Comida.lugar(e); if (!L) return; const o = e.d.o && this.it(e.d.o); if (!this.sentada) { if (o) await this.ir(o, { p: L.p, d: 0.45, max: 2.2, frente: e.d.k === 'en' }); else await this.irA(L.p); } await this.pasar(e, { k: 'mano' }); },
  async irA(p, d) { const y = this.yo(); if (Math.hypot(p.x - y.x, p.z - y.z) > (d || 0.8)) { const C = this.cerca(60), M = []; for (let i = 0; i < 12; i++) for (let r = 0.45; r < 1.2; r += 0.15) { const x = p.x + Math.sin(i * 0.524) * r, z = p.z + Math.cos(i * 0.524) * r, h = this.cabe(x, z, p.y, C); if (h != null) { M.push({ x, z, y: h }); break; } } const R = M.length && this.camino(M); if (!R) throw this.no('No puedo llegar hasta ahí: algo estorba el paso.'); await this.andar(R.L); } await this.voltea(this.hacia(p)); },
  // Un adorno chico pasa del mueble a la mano (y deja de estar en la casa hasta que lo suelte)
  async tomarCosa(it) {
    if (Comida.mano()) throw this.no('Ya llevas algo en la mano.'); if (it.k && !it.or) throw this.no('🔒 Está bloqueado. Quítale el candado en «Editar casa».'); const c = this.centro(it); await this.ir(it, { p: c, d: 0.5, max: 2.2 }); await this.alcanza(() => c, 0.3, async () => { const o = JSON.parse(JSON.stringify(it)); delete o.v; delete o.g; delete o.k; Object.values(Casa.est.items).forEach(x => { if (x.v === it.id) delete x.v; }); delete Casa.est.items[it.id]; Casa.quitarObj(it.id); Comida.nuevo('cosa', { it: o, q: 1 }); Casa.choques(); Casa.foto(); Casa.guardar(); }); Sfx.pop();
  },
  async soltarPiso() { const e = Comida.mano(); if (!e) return; const y = this.yo(), a = G.player.yaw; let p = null; for (const d of [0.55, 0.75, 0.4]) for (const g of [0, 0.7, -0.7, 1.5, -1.5]) { const x = y.x + Math.sin(a + g) * d, z = y.z + Math.cos(a + g) * d, h = this.cabe(x, z, y.y, this.cerca(4), 0.12); if (h != null && !p && Math.abs(h - y.y) < 0.3) p = [x, h, z]; } if (!p) throw this.no('Aquí no hay lugar en el piso.'); if (e.t === 'cosa') { const o = e.it, b = CasaCat.T[o.t]._bb; await this.pasar(e, { k: 'piso', p }); o.p = [p[0], p[1] - b.min.y * o.s[1] + 0.001, p[2]]; const Q = new THREE.Quaternion().setFromAxisAngle(new V3(0, 1, 0), a + Math.PI); o.q = [Q.x, Q.y, Q.z, Q.w]; Comida.quitar(e); Casa.est.items[o.id] = o; Casa.poner(o.id); Casa.choques(); Casa.foto(); Casa.guardar(); } else await this.pasar(e, { k: 'piso', p }); },

  /* ------------------------------------------- qué hay cerca y botones */
  // Lo que tiene alguna acción (se rehace cuando cambia algo)
  todos() { if (this.lista) return this.lista; return this.lista = Object.values(Casa.est.items).filter(it => { const T = this.T(it); return (T.acc || it.fn) && this.g(it); }); },
  cercanos() {
    const y = this.yo(), a = G.player.yaw, L = [], m = Comida.mano(), S = this.sentada; if (S) return L;
    this.todos().forEach(it => { if (Math.abs(it.p[0] - y.x) > 8 || Math.abs(it.p[2] - y.z) > 8 || !this.it(it.id)) return; const d = this.lejos(it, y); if (d > (this.T(it).acc === 'rotulo' ? 2.6 : 1.3)) return; const c = this.centro(it), T = this.T(it), an = d < 0.2 ? 0.6 : Math.cos(Math.atan2(c.x - y.x, c.z - y.z) - a); L.push({ it, d: d + (1 - an) * 0.45 - (T.prio || 0) - (m && this.recibe(it, m) ? 1 : 0) + (T.acc === 'luz' || T.acc === 'ventana' ? 0.3 : 0) }); });
    Object.values(Comida.f).forEach(e => { if (e.d.k !== 'sobre' && e.d.k !== 'piso') return; const l = Comida.lugar(e); if (!l || l.p.y < y.y - 0.3 || l.p.y > y.y + 2) return; const d = Math.hypot(l.p.x - y.x, l.p.z - y.z); if (d > 1.35) return; const an = Math.cos(Math.atan2(l.p.x - y.x, l.p.z - y.z) - a); L.push({ e, d: d - 0.45 + (1 - an) * 0.5 + (m ? 0.9 : 0) }); });
    return L.sort((p, q) => p.d - q.d);
  },
  // Opciones de un objeto o alimento: [{ i: icono, t: texto, f: acción }]
  opciones(q) {
    let L = []; if (q.e) L = this.usoComida(q.e); else { const it = q.it, T = this.T(it), chica = this.chica(it); if (chica && !T.enMano) return [{ i: '🔍', t: 'Mirar de cerca', f: () => this.mirar(it) }]; const U = this.USOS[T.acc]; if (it.fn) L = this.usoFuncion(it); if (U && !it.fn) L = U.call(this, it, T, Comida.mano()) || []; const M = this.mesaDe(it), m = Comida.mano(); if (M && T.acc !== 'mesa' && !(T.acc === 'vitrina' && m) && !it.fn) L = L.concat(this.usoMesa(it, m)); if (T.enMano && !m) L.push({ i: '🤲', t: 'Tomar', f: () => this.hacer('Tomar', () => this.tomarCosa(it)) }); if (!L.length || T.enMano || ['juguete', 'foto', 'libro', 'vitrina'].includes(T.acc)) L.push({ i: '🔍', t: 'Mirar de cerca', f: () => this.mirar(it) }); }
    return L.filter(Boolean);
  },
  recibe(it, m) { const a = this.T(it).acc; if (m.sucio) return a === 'fregadero'; if (m.t === 'cosa') return !!this.mesaDe(it); if (Comida.calentable(m) && m.temp < 0.5) return a === 'micro'; if (m.t === 'pizza' && m.prep === 'lista' || m.t === 'galletas' && m.prep === 'cortada' || m.t === 'verduras' && m.prep === 'picada' || m.t === 'olla') return a === 'estufa'; return !!this.mesaDe(it) && a !== 'trastes'; },
  botones() {
    if (!this.on || Casa.editando) return []; const T = ['KeyE', 'KeyF', 'KeyQ'], B = [], pon = (o, k, cls) => B.push({ id: 'acc' + k + o.t, icon: o.i, label: o.t, key: T[k], cls: o.c || cls, fn: () => { if (o.no) { Sfx.error(); UI.toast(o.no, 2600); return; } o.f(); } });
    if (this.op) return this.op.cancelable ? [{ id: 'accNo', icon: '✋', label: this.op.para || 'Cancelar', key: 'KeyX', cls: 'red', fn: () => this.op && (this.op.alParar ? this.op.alParar() : this.cancelar()) }] : [];
    if (this.menuAb) return []; let L = [], q = null; if (this.sentada) L = this.usoSentada(); else if (this.zona) L = this.zona.op(); else { this._tq = (this._tq || 0) - 1; const c = this.cercanos(); q = c[0]; if (q) L = this.opciones(q); }
    const m = Comida.mano();
    if (m && !this.sentada && !this.zona) {
      const propia = this.accionEnMano(m);
      if (propia && !L.some(o => o.t === propia.t)) L.unshift(propia);
    }
    this.foco = q; if (L.length > 3) { L.slice(0, 2).forEach((o, i) => pon(o, i, i ? 'green' : '')); B.push({ id: 'accmas' + (q && (q.it || q.e).id), icon: '⋯', label: 'Más', key: 'KeyQ', cls: 'dark', fn: () => this.menu(q ? (q.e ? Comida.nombre(q.e) : this.nom(q.it)) : '¿Qué quieres hacer?', L, q) }); } else L.forEach((o, i) => pon(o, i, i ? i > 1 ? 'dark' : 'green' : ''));
    if (m && !this.sentada && !this.zona && !L.some(o => o.pone && !o.no)) B.push({ id: 'accsuelta', icon: '⬇️', label: 'Dejar en el piso', key: 'KeyZ', cls: 'dark', fn: () => this.hacer('Dejar', () => this.soltarPiso()) }); return B;
  },
  // Tocar un objeto abre todas sus acciones
  toque(x, y) {
    if (!this.on || !Jardin.dentro || Casa.editando || this.op || G.busy) return; const R = new THREE.Raycaster(); R.setFromCamera({ x: x / innerWidth * 2 - 1, y: 1 - y / innerHeight * 2 }, G.camera); const O = []; Casa.objs.forEach(g => { if (g.visible) O.push(g); }); Comida.M.forEach(g => { if (g.visible) O.push(g); });
    const hs = R.intersectObjects(O, true).filter(h => { if (!h.object.isMesh || h.object.visible === false) return false; let o = h.object; const V = G._velados; if (V && V.has(h.object) && V.get(h.object).k > 0.5) return false; while (o) { if (!o.visible) return false; o = o.parent; } return true; }); if (this.senal) { const f = this.senal; this.senal = null; return f(hs); }
    for (const h of hs) { let o = h.object; while (o && !o.userData.com && !o.userData.casa) o = o.parent; if (!o) continue; const e = o.userData.com && Comida.f[o.userData.com], it = !e && this.it(o.userData.casa); if (!e && !it) continue; if (e && e.d.k === 'mano') continue; if (h.distance > 26) return;
      // Tocar la olla o el plato de un aparato debe ofrecer sus controles.
      if (e && e.d.k === 'en') {
        const mueble = this.it(e.d.o);
        if (mueble && ['estufa','micro','fregadero'].includes(this.T(mueble).acc)) {
          const foco = { it: mueble };
          return this.menu(this.nom(mueble), this.opciones(foco), foco);
        }
      }
      if (it && !this.T(it).acc && !it.fn) { if (this.T(it).recorta || this.T(it).suelo || this.T(it).tapa) return; const g = it.g && Object.values(Casa.est.items).find(z => z.fn && z.g && z.g.includes(it.g[it.g.length - 1])); if (!g) continue; const L = this.opciones({ it: g }); return this.menu(this.nom(g), L, { it: g }); } const q = e ? { e } : { it }, L = this.sentada && e ? this.usoSentada().concat(this.usoComida(e)) : this.opciones(q); if (L.length) return this.menu(e ? Comida.nombre(e) : this.nom(it), L, q); return; }
  },
  // Señalar un punto con el dedo o el ratón
  senalar(texto) { UI.toast(texto, 3200); return new Promise((ok, no) => { this.senal = hs => ok(hs); this.tareas.push({ t: 0, s: 20, tok: this.tok, ok: () => { this.senal = null; no(this.no('No elegiste ningún lugar.')); }, no: e => { this.senal = null; no(e); }, senal: 1 }); }).then(v => { this.tareas = this.tareas.filter(t => !t.senal); return v; }); },

  /* ------------------------------------------------------- menú */
  menu(titulo, L, q) {
    const m = this.caja(); this.menuAb = { L, q, y: this.yo() }; m.innerHTML = `<div class="am-t"><b>${esc(titulo)}</b><button data-n="x" aria-label="Cerrar">✕</button></div><div class="am-l scroll">${L.map((o, i) => `<button data-n="${i}" class="${o.no ? 'am-no' : ''}"><i>${o.i}</i><span>${esc(o.t)}${o.no ? `<small>${esc(o.no)}</small>` : o.d ? `<small>${esc(o.d)}</small>` : ''}</span></button>`).join('')}</div>`; m.classList.add('on'); Sfx.click();
  },
  caja() { let m = $('#acc-menu'); if (m) return m; m = document.createElement('div'); m.id = 'acc-menu'; document.body.appendChild(m); m.addEventListener('click', e => { const b = e.target.closest('[data-n]'); if (!b) return; const n = b.dataset.n, A = this.menuAb; if (!A) return; if (A.clic) return A.clic(n, b); if (n === 'x') { this.cerrarMenu(); Sfx.click(); return; } const o = A.L[+n]; if (o.no) { Sfx.error(); UI.toast(o.no, 2600); return; } this.cerrarMenu(); o.f(); }); return m; },
  cerrarMenu() { if (!this.menuAb) return; const A = this.menuAb; this.menuAb = null; $('#acc-menu').classList.remove('on'); if (A.cierra) A.cierra(); },
  // Pregunta dentro de una acción: una opción, o varias con «Listo»
  elegir(titulo, L, op) {
    op = op || {}; return new Promise((ok, no) => {
      const m = this.caja(), S = new Set(op.ya || []), tok = this.tok; const pinta = () => { m.innerHTML = `<div class="am-t"><b>${esc(titulo)}</b><button data-n="x" aria-label="Cancelar">✕</button></div><div class="am-l scroll ${op.cols ? 'am-g' : ''}">${L.map((o, i) => `<button data-n="${i}" class="${S.has(o.k) ? 'am-si' : ''} ${o.no ? 'am-no' : ''}"><i ${o.c ? `style="color:${o.c}"` : ''}>${o.i}</i><span>${esc(o.t)}${o.d || o.no ? `<small>${esc(o.no || o.d)}</small>` : ''}</span></button>`).join('')}</div>${op.varias ? `<button class="am-ok" data-n="ok">${op.listo || 'Listo'}</button>` : ''}`; };
      const fin = v => { this.tareas = this.tareas.filter(t => !t.menu); this.menuAb = null; m.classList.remove('on'); if (v === undefined) no('CANCELA'); else ok(v); }; this.menuAb = { L, clic: n => { Sfx.click(); if (n === 'x') return fin(); if (n === 'ok') { if (op.min && S.size < op.min) { UI.toast('Elige al menos ' + op.min + '.', 1600); return; } return fin(Array.from(S)); } const o = L[+n]; if (o.no) { Sfx.error(); return; } if (op.varias) { S.has(o.k) ? S.delete(o.k) : S.size < (op.max || 9) ? S.add(o.k) : UI.toast('Hasta ' + op.max + '.', 1200); pinta(); } else if (op.sigue) op.sigue(o.k); else fin(o.k); } };
      pinta(); m.classList.add('on'); this.tareas.push({ t: 0, s: 1e9, tok, menu: 1, ok: () => { }, no: e => { this.menuAb = null; m.classList.remove('on'); no(e); } });
    });
  },
  escribir(titulo, val, max) { return new Promise((ok, no) => { const m = this.caja(); G.busy = true; m.innerHTML = `<div class="am-t"><b>${esc(titulo)}</b><button data-n="x" aria-label="Cancelar">✕</button></div><input id="am-tx" type="text" maxlength="${max || 40}" value="${esc(val || '')}"><button class="am-ok" data-n="ok">Listo</button>`; const i = m.querySelector('input'), fin = v => { G.busy = false; this.tareas = this.tareas.filter(t => !t.menu); this.menuAb = null; m.classList.remove('on'); i.blur(); v == null ? no('CANCELA') : ok(v); }; this.menuAb = { L: [], clic: n => fin(n === 'ok' ? i.value.trim() : null) }; i.addEventListener('keydown', e => { if (e.key === 'Enter') fin(i.value.trim()); if (e.key === 'Escape') fin(null); }); m.classList.add('on'); i.focus(); i.select(); this.tareas.push({ t: 0, s: 1e9, tok: this.tok, menu: 1, ok: () => { }, no: e => fin(null) }); }); },
  // Acerca la cámara a un objeto para verlo de cerca (una miniatura llena la pantalla). Arrastrar lo rodea.
  mirar(it) {
    this.hacer('Mirar', async o => { const c = this.centro(it), b = CasaCat.T[it.t]._bb, r = Math.max(0.02, b.getSize(new V3()).multiply(new V3(...it.s)).length() / 2); let a = this.T(it).donde === 'pared' ? this.giroDe(it) : Math.atan2(G.camera.position.x - Jardin.X0 - c.x, G.camera.position.z - c.z), p = 0.35, d = r * 3.2; o.para = 'Dejar de mirar'; o.fin = () => { G.cam.override = null; G.camera.near = 0.1; G.camera.updateProjectionMatrix(); G.player.group.visible = !G.cam.fp; }; o.alParar = () => { this.corta(); }; G.player.group.visible = false; const v0 = G.camera.position.clone(), q = new V3(c.x + Jardin.X0, c.y, c.z), n = new V3(); let k = 0; G.camera.near = Math.min(0.1, r * 0.2); G.camera.updateProjectionMatrix(); G.cam.override = (cam, dt) => { const l = G.cam.lk; a -= l.x * 0.008; p = clamp(p + l.y * 0.006, -0.3, 1.4); k = Math.min(1, k + dt * 2.2); n.set(q.x + Math.sin(a) * Math.cos(p) * d, q.y + Math.sin(p) * d, q.z + Math.cos(a) * Math.cos(p) * d); cam.position.lerpVectors(v0, n, k * k * (3 - 2 * k)); cam.lookAt(q); }; await this.espera(600); });
  },

  /* ------------------------------------------------------- sonido */
  son(n, it, o) { const p = it ? (() => { const c = this.centro(it); c.x += Jardin.X0; return c; })() : null; return typeof Sonido !== 'undefined' && Sonido.fx(n, Object.assign({ pos: p, lejos: 14, vol: 0.5 }, o || {})); },
  pitido(it) { [0, 0.28, 0.56].forEach(t => Sfx.tone(1760, 0.16, 'sine', 0.09, Sfx.now() + t)); },
  // Zumbido suave de un aparato encendido: tonos cortos encadenados, sin osciladores que se queden vivos
  zumba(k, it, v) { const Z = this._zu || (this._zu = {}), t = G.time; if (Z[k] && Z[k] > t) return; Z[k] = t + 0.45; const c = this.centro(it), y = this.yo(), d = c.distanceTo(y), g = v * 0.06 * clamp(1.2 - d / 9, 0, 1); if (g < 0.002) return; if (k.startsWith('micro')) { Sfx.tone(118, 0.55, 'sine', g * 1.6); Sfx.tone(236, 0.55, 'triangle', g * 0.4); } else Sfx.noise(0.5, g * 0.5, 0, k.startsWith('horn') ? 700 : 300, 'lowpass'); },
  // Segundos que faltan, flotando sobre el aparato
  contador(it, q, r) {
    const K = it.id + q, C = this._cont || (this._cont = new Map()), o = C.get(K), n = r == null ? null : Math.ceil(r); if (o && (n == null || o.n !== n)) { if (o.s.parent) o.s.parent.remove(o.s); o.s.material.map.dispose(); o.s.material.dispose(); C.delete(K); } if (n == null || C.has(K)) return;
    const s = G.textSprite('0:' + ('0' + n).slice(-2), 0.16, '#8dffb0'), c = this.punto(it, q === 'micro' ? [0, CasaCat.T[it.t]._bb.max.y + 0.14, 0.12] : [0, q === 'horno' ? 0.62 : 1.5, 0.4]); s.position.copy(c); s.material.depthTest = false; s.renderOrder = 5; Casa.raiz.add(s); C.set(K, { n, s });
  },

  /* --------------------------------------------------- entrar y salir */
  montar() {
    this.desmontar(true); this.on = true; this.lista = null; const n = Comida.montar(); Object.values(Casa.est.items).forEach(it=>{if(it.ab)Recetas.mostrar(it,true);}); Input.onTap = (x, y) => this.toque(x, y); if (n) setTimeout(() => UI.toast('Encontré ' + n + (n > 1 ? ' cosas' : ' cosa') + ' sin su mueble: quedó en el piso', 2600), 600);
  },
  desmontar(callado) { G.cam.detalle=null; if (this.op) { this.corta(); if (this.op.fin) this.op.fin(false); } this.op = null; Recetas.limpiarEstantes(); this.inclina=0; this.cabeza=null; if (this.sentada && G.player) this.pararse(); if (this.zona && this.zona.sale) this.zona.sale(); this.zona = null; this.cerrarMenu(); this.senal = null; this.tareas = []; this.ruta = null; this.vuelo = null; this.mano.A = this.mano.B = null; this.cabeza = null; const p = G.player; if (p) { p.guion = null; p.group.userData.forzar = null; p.group.userData.encima = null; p.group.rotation.x = p.group.rotation.z = 0; if (this.on) G.cam.override = null; } if (this._cont) { this._cont.forEach(o => { if (o.s.parent) o.s.parent.remove(o.s); o.s.material.map.dispose(); o.s.material.dispose(); }); this._cont.clear(); } if (!callado) { Comida.desmontar(); this.on = false; if (Input.onTap) Input.onTap = null; } },
  // Al editar primero se levanta en un lugar seguro. Lo que lleva en la mano la espera.
  pausar() { G.cam.detalle=null; Recetas.limpiarEstantes(); if (this.op) { this.corta(); if (this.op.fin) this.op.fin(false); } this.op = null; this.inclina=0; this.cabeza=null; if (this.sentada) this.pararse(); if (this.zona && this.zona.sale) this.zona.sale(); this.zona = null; this.cerrarMenu(); this.suelta(); this.mano.A = this.mano.B = null; this.vuelo = null; Object.keys(Comida.ap).forEach(k => { const g = Casa.objs.get(k); if (g) g.userData.andando = 0; }); },
  reanudar() { Object.values(Casa.est.items).forEach(it=>{if(it.ab)Recetas.mostrar(it,true);}); this.lista = null; const n = Comida.huerfanos(); Object.keys(Comida.ap).forEach(k => { const a = Comida.ap[k].micro, g = Casa.objs.get(k); if (a && a.on && g) { g.userData.andando = 1; Casa.vestir(g, this.it(k)); } }); if (n) UI.toast('Dejé en el piso ' + n + (n > 1 ? ' cosas' : ' cosa') + ' de un mueble que quitaste', 2600); Casa.pronto(); },
  update(dt) {
    if (!this.on || !Casa.listo) return; const p = G.player, U = p && p.group.userData; if (!p) return; if (Jardin.dentro) { if (U.encima !== this.encima) U.encima = this.encima; } else if (U.encima) U.encima = null;
    if (document.hidden) return;
    const reloj = dt===.05 && this.op?.cocina && !this.reiniciaReloj ? Math.max(dt,G.dtAccion||0) : dt;
    this.reiniciaReloj = false;
    const L = this.tareas; for (let i = 0; i < L.length; i++) { const t = L[i]; if (t.ruta || t.menu) continue; t.t += reloj; if (t.f) try { t.f(Math.min(1, t.t / t.s)); } catch (err) { t.t=t.s; t.no(err); } } this.tareas = this.tareas.filter(t => { if (t.ruta) { if (this.ruta) { t.t += dt; if (t.t > t.s) { t.no(this.no('No pude llegar.')); return false; } return true; } return false; } if (t.menu) return true; if (t.t >= t.s) { t.ok(); return false; } return true; });
    // El motor anima antes de la casa. Resolver al final evita un cuadro de desfase con el mango.
    if (this.op && U.model && (this.mano.A || this.mano.B || this.inclina)) {
      const pose=this.brazos({});
      for (const key of ['armA','armB']) if(!pose[key+'q']){
        const j=U.model.userData.j;
        if(j && j[key]){pose[key+'q']=j[key].quaternion;pose[key+'2q']=j[key+'2'].quaternion;}
      }
      if(U.forzar && this.sentada)Object.assign(pose,this.brazos(this.sentada.pose(U.it,this.sentada)));
      else for(const k of ['legA','legB','legA2','legB2'])if(U.model.userData.j?.[k])pose[k+'q']=U.model.userData.j[k].quaternion;
      Avatar3D.pose(U.model,pose);
    }
    if (this.menuAb && this.menuAb.y && this.yo().distanceTo(this.menuAb.y) > 2.2) this.cerrarMenu(); if (!Jardin.dentro) return; this.canales(dt); if (this.siempre) this.siempre(dt);
  }
};
