'use strict';
/* =====================================================================
   MIS CASAS: la lista de viviendas, sus visitas y sus ampliaciones.
   · Visitar no escribe nada: se arma una copia y, con «Volver», regresa la casa
     de antes tal como estaba (el mismo dato en memoria, no una recarga).
   · Las tres vistas (por fuera, por dentro, recorrer) son la misma casa 3D.
   · Casa.visita = { id, base: datos limpios que se guardarían, prev, modo, hist }
   ===================================================================== */
const MisCasas = {
  fotos: {}, filtro: { tam: '', est: '' }, abierta: false,
  TAM: [['', 'Todos los tamaños'], ['s', 'Acogedora'], ['m', 'Amplia'], ['l', 'Mansión']],
  info(id, amp) {
    if (id === 'original') return { id, n: 'Mi casita original', i: '🏠', e: 'La tuya', esp: 'Tu cuarto de siempre, con todo lo que ya pusiste', pisos: 1, cuartos: 1, m2: 154, max: 154, amps: 0 };
    const P = Casas.P[id], C = Casas.activos(P, amp || {}).filter(c => !c.ab && !c.hueco), todas = {}; Object.keys(P.amps || {}).forEach(k => { todas[k] = 1; });
    return { id, n: P.n, i: P.i, e: P.e, esp: P.esp, pisos: new Set(C.map(c => c.f)).size, cuartos: C.length, m2: Casas.superficie(id, amp || {}), max: Casas.superficie(id, todas), amps: Object.keys(P.amps || {}).length };
  },
  tam(q) { return q.max < 260 ? 's' : q.max < 520 ? 'm' : 'l'; },
  guardada(id) { const V = Casa.visita; if (V && V.prevId === id) return V.prev; if (!V && Casa.id === id) return Casa.est; return Casa.leerCasa(id); },
  ids() { return ['original'].concat(Object.keys(Casas.P)); },

  /* ---------------------------------------------------------- lista */
  caja() {
    let m = $('#mis-casas'); if (m) return m; m = document.createElement('div'); m.id = 'mis-casas'; document.body.appendChild(m); const b = document.createElement('div'); b.id = 'mc-visita'; document.body.appendChild(b); const s = document.createElement('div'); s.id = 'mc-hoja'; document.body.appendChild(s);
    [m, b, s].forEach(q => { q.addEventListener('click', e => { const t = e.target.closest('[data-m]'); if (t && !t.disabled) { Sfx.click(); this.toca(t.dataset.m, t.dataset.v); } }); q.addEventListener('pointerdown', e => e.stopPropagation()); }); m.addEventListener('change', e => { const t = e.target; if (t.dataset.f) { this.filtro[t.dataset.f] = t.value; this.lista(); } });
    addEventListener('keydown', e => { if (e.key !== 'Escape') return; if ($('#mc-hoja').classList.contains('on')) this.toca('cierraHoja'); else if (this.abierta) this.cerrar(); }); return m;
  },
  abrir() { if (Acc.op || Casa.editando) return; Acc.cerrarMenu(); this.caja(); this.abierta = true; G.busy = true; if (!Casa.visita) Casa.guardar(); this.lista(); $('#mis-casas').classList.add('on'); },
  cerrar() { this.abierta = false; $('#mis-casas').classList.remove('on'); clearTimeout(this._tf); G.busy = !!Casa.visita && Casa.visita.modo !== 'recorrer'; },
  lista() {
    const F = this.filtro, act = Casa.visita ? Casa.visita.prevId : Casa.id, L = this.ids().map(id => { const g = this.guardada(id); return Object.assign(this.info(id, g && g.amp), { g }); }), E = Array.from(new Set(L.map(q => q.e))), V = L.filter(q => (!F.tam || this.tam(q) === F.tam) && (!F.est || q.e === F.est)).sort((a, b) => (b.id === act) - (a.id === act));
    $('#mis-casas').innerHTML = `<div class="mc-top"><h2>Mis casas</h2><select data-f="tam" aria-label="Tamaño">${this.TAM.map(t => `<option value="${t[0]}" ${F.tam === t[0] ? 'selected' : ''}>${t[1]}</option>`).join('')}</select><select data-f="est" aria-label="Estilo"><option value="">Todos los estilos</option>${E.map(t => `<option ${F.est === t ? 'selected' : ''}>${t}</option>`).join('')}</select><button class="mc-x" data-m="cerrar" aria-label="Cerrar">✕</button></div>
      <div class="mc-l scroll">${V.length ? V.map(q => `<button class="mc-c ${q.id === act ? 'es' : ''}" data-m="ver" data-v="${q.id}"><span class="mc-f" data-foto="${q.id}">${this.fotos[q.id] ? `<img alt="" src="${this.fotos[q.id].u}">` : '<i></i>'}${q.id === act ? '<em>Vives aquí</em>' : q.g ? '<em class="g">Guardada</em>' : ''}</span><b>${esc(q.n)}</b><small>${q.pisos} ${q.pisos > 1 ? 'pisos' : 'piso'} · ${q.cuartos} ${q.cuartos > 1 ? 'cuartos' : 'cuarto'} · ${q.m2} m²</small><small>${q.amps ? q.amps + (q.amps > 1 ? ' ampliaciones' : ' ampliación') + (q.max > q.m2 ? ', hasta ' + q.max + ' m²' : '') : 'Sin ampliaciones'}</small><span class="mc-e">${esc(q.esp)}</span></button>`).join('') : '<p class="mc-n">Ninguna casa tiene ese tamaño y ese estilo. Cambia uno de los filtros.</p>'}</div>`;
    this.pideFotos(V.map(q => q.id));
  },
  // Las miniaturas se arman de una en una, con los datos de verdad de cada casa, para no trabar el teléfono
  pideFotos(L) { clearTimeout(this._tf); const sig = () => { if (!this.abierta) return; const id = L.find(k => { const g = this.guardada(k), f = g ? this.firma(g) : 'n'; return !this.fotos[k] || this.fotos[k].f !== f; }); if (!id) return; try { this.foto(id); } catch (e) { console.warn('Miniatura', id, e); this.fotos[id] = { f: (this.guardada(id) && this.firma(this.guardada(id))) || 'n', u: '' }; } const c = document.querySelector('[data-foto="' + id + '"]'); if (c && this.fotos[id].u) { const i = c.querySelector('i,img'), n = new Image(); n.alt = ''; n.src = this.fotos[id].u; if (i) i.replaceWith(n); } this._tf = setTimeout(sig, 60); }; this._tf = setTimeout(sig, 120); },
  firma(e) { const t = JSON.stringify([e.items, e.sup]); let h = 0; for (let i = 0; i < t.length; i++) h = (h * 31 + t.charCodeAt(i)) | 0; return t.length + '_' + h; },
  foto(id) {
    const g0 = this.guardada(id), est = g0 ? JSON.parse(JSON.stringify(g0)) : id === 'original' ? Casa.original() : Casas.nueva(id), o = id === 'original', cu = Casas._cu; Casas._cu = o ? null : Casas.cuartos(est); let g; try { g = Casas.maqueta(est, (it, T) => o || Casas.soloFuera(it, T)); } finally { Casas._cu = cu; }
    const R = o ? [-7, -5.5, 7, 5.5] : (() => { const A = Casas.cuartos(est).filter(c => !c.ab).map(c => c.r); return [Math.min(...A.map(r => r[0])), Math.min(...A.map(r => r[1])), Math.max(...A.map(r => r[2])), Math.max(...A.map(r => r[3]))]; })(), f = o ? 1 : Math.max(...Casas.cuartos(est).map(c => c.f)) + 1, r = Math.hypot(R[2] - R[0], R[3] - R[1]) / 2, P = Casas.P[id] || {};
    const S = this._s || (this._s = (() => { const s = new THREE.Scene(), h = new THREE.HemisphereLight(0xffffff, 0xcdbfe0, 0.78), d = new THREE.DirectionalLight(0xfff4e0, 0.42); d.position.set(3, 6, 5); s.add(h, d); return { s, c: new THREE.PerspectiveCamera(30, 1.6, 0.5, 400), rt: new THREE.WebGLRenderTarget(480, 300) }; })()), t = new V3((R[0] + R[2]) / 2, f * 1.5, (R[1] + R[3]) / 2), D = Math.max(r * 2.9, f * 7 + 6);
    S.c.position.set(t.x + D * (o ? 0.12 : 0.5), t.y + D * (o ? 0.5 : 0.36), t.z + D * 0.8); S.c.lookAt(t); const pas = new THREE.Mesh(new THREE.CircleGeometry(r * 6, 40), new THREE.MeshLambertMaterial({ color: P.nieve ? 0xeef5ff : 0xa8dba0 })); pas.rotation.x = -Math.PI / 2; pas.position.set(t.x, (P.suelo != null ? P.suelo : -0.2) - (o ? 1 : 0) - 0.03, t.z); S.s.add(g, pas);
    const W = 480, H = 300, X = G.renderer, col = X.getClearColor(new THREE.Color()).clone(), al = X.getClearAlpha(), sm = X.shadowMap.enabled, px = new Uint8Array(W * H * 4); X.shadowMap.enabled = false; X.setClearColor(P.nieve ? 0xbcd0f0 : 0xbfe4ff, 1); X.setRenderTarget(S.rt); X.clear(); X.render(S.s, S.c); X.readRenderTargetPixels(S.rt, 0, 0, W, H, px); X.setRenderTarget(null); X.setClearColor(col, al); X.shadowMap.enabled = sm; S.s.remove(g, pas); Casas.soltar(g); pas.geometry.dispose(); pas.material.dispose();
    const c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d'), im = x.createImageData(W, H); for (let y = 0; y < H; y++) im.data.set(px.subarray((H - 1 - y) * W * 4, (H - y) * W * 4), y * W * 4); x.putImageData(im, 0, 0); this.fotos[id] = { f: g0 ? this.firma(g0) : 'n', u: c.toDataURL('image/jpeg', 0.82) };
  },

  /* --------------------------------------------------------- visita */
  ver(id) {
    if (!Casa.visita && Casa.guardar() === false) return; this.cerrar(); G.busy = true;
    UI.fade(() => {
      const V0 = Casa.visita, prevId = V0 ? V0.prevId : Casa.id, prev = V0 ? V0.prev : Casa.est, hora = V0 ? V0.hora : Casa.hora, g = id === prevId ? prev : Casa.leerCasa(id), p = G.player;
      const base = g ? JSON.parse(JSON.stringify(g)) : id === 'original' ? Casa.original() : Casas.nueva(id); if (base.mias) base.mias = prev.mias; Casa.visita = { id, prevId, prev, hora, base, nueva: !g, cambio: false, hist: [], modo: 'fuera', piso: 0, pos: V0 ? V0.pos : [p.pos.clone(), p.yaw], botones: () => this.botones() };
      this.arma(); this.modo('fuera');
    });
  },
  // Arma la copia que se está viendo (la base queda limpia: abrir puertas o comer en la visita no la cambia)
  arma() { const V = Casa.visita; Casa.cambiar(V.id, JSON.parse(JSON.stringify(V.base))); Jardin.arreglarCasa(); },
  modo(m) {
    const V = Casa.visita; if (!V) return; const p = G.player; V.modo = m; this.nombres(false); Acc.cancelar(true); if (Acc.sentada) Acc.pararse(); if (Acc.zona) Acc.zona.sale(); G.cam.override = null; const cl = V.id === 'original' && m === 'fuera'; (Jardin.clasica || []).forEach(q => { if (q.isMesh) q.visible = cl || Casa.id === 'original'; }); if (Casa.raiz) Casa.raiz.visible = !cl;
    if (m === 'recorrer') { p.guion = null; p.group.visible = true; G.busy = false; Casas.aparecer(); UI.toast('Recórrela con calma: abre puertas y sube escaleras', 2200); }
    else {
      G.busy = true; p.group.visible = false; p.guion = () => { }; G.shadow.visible = false; const P = Casas.P[V.id], C = P ? Casas.cuartos().filter(c => !c.ab) : [{ r: [-7, -5.5, 7, 5.5], f: 0 }]; G.cam.zoom = 1;
      if (m === 'dentro') { const F = this.pisos(); if (!F.includes(V.piso)) V.piso = F.includes(0) ? 0 : F[0]; }
      const D = m === 'dentro' ? C.filter(c => c.f === V.piso) : C, a = (i, f) => f(...D.map(c => c.r[i])), R = [a(0, Math.min), a(1, Math.min), a(2, Math.max), a(3, Math.max)], alto = P ? (Math.max(...C.map(c => c.f)) + 1) * 3.4 : 4.5, r = Math.hypot(R[2] - R[0], R[3] - R[1]) / 2, t = cl ? new V3(-11, 1.8, -10.4) : new V3((R[0] + R[2]) / 2 + Jardin.X0, m === 'dentro' ? V.piso * 3.4 + 0.5 : alto * 0.42, (R[1] + R[3]) / 2);
      const o = { a: m === 'dentro' ? 0 : -0.5, p: m === 'dentro' ? 1.02 : 0.36, d: cl ? 13 : m === 'dentro' ? Math.max(r * 2.05, 14) : Math.max(r * 2.5, alto * 1.7 + 8), quieto: 0 }; V.orb = o; Casa.afuera = m !== 'dentro'; Casa.mostrar(m === 'dentro' ? V.piso : null, m !== 'dentro'); if (m === 'dentro') this.nombres(true);
      G.cam.override = (cam, dt) => { const k = G.cam.lk || { x: 0, y: 0 }; if (k.x || k.y) o.quieto = 6; o.a -= k.x * 0.007; o.p = clamp(o.p + k.y * 0.006, 0.06, 1.5); if (m === 'fuera' && (o.quieto -= dt) < 0) o.a += dt * 0.16; const an = Math.max(1, 1.35 / cam.aspect), z = o.d * an * clamp(G.cam.zoom, 0.25, 1.7); cam.position.set(t.x + Math.sin(o.a) * Math.cos(o.p) * z, t.y + Math.sin(o.p) * z, t.z + Math.cos(o.a) * Math.cos(o.p) * z); if (P && cam.position.y < 0.4) cam.position.y = 0.4; cam.lookAt(t); };
    }
    this.barra();
  },
  pisos() { const V = Casa.visita; return V.id === 'original' ? [0] : Array.from(new Set(Casas.cuartos().filter(c => !c.hueco).map(c => c.f))).sort((a, b) => a - b); },
  nombrePiso(f) { return f < 0 ? 'Sótano' : f === 0 ? 'Planta baja' : 'Piso ' + (f + 1); },
  nombres(si) { if (this._no) { this._no.forEach(s => { if (s.parent) s.parent.remove(s); s.material.map.dispose(); s.material.dispose(); }); this._no = null; } const V = Casa.visita; if (!si || !V || V.id === 'original') return; this._no = Casas.cuartos().filter(c => c.f === V.piso && !c.hueco).map(c => { const s = G.textSprite(c.n, 0.62, '#ffffff'); s.position.set((c.r[0] + c.r[2]) / 2, c.f * 3.4 + 1.9, (c.r[1] + c.r[3]) / 2); s.material.depthTest = false; s.renderOrder = 9; Casa.raiz.add(s); return s; }); },
  barra() {
    const V = Casa.visita, b = $('#mc-visita'); if (!V) { b.classList.remove('on', 'pie'); document.body.classList.remove('mc-viendo'); return; } const q = this.info(V.id, V.base.amp), pie = V.modo === 'recorrer', P = Casas.P[V.id], act = V.id === V.prevId, noche = Casa.hora === 'noche'; b.classList.add('on'); b.classList.toggle('pie', pie); document.body.classList.add('mc-viendo');
    b.innerHTML = `<div class="mv-a"><button data-m="volver">‹ Volver</button><span><b>${esc(q.n)}</b><small>${q.pisos} ${q.pisos > 1 ? 'pisos' : 'piso'} · ${q.cuartos} ${q.cuartos > 1 ? 'cuartos' : 'cuarto'} · ${q.m2} m²</small></span><button data-m="luz" aria-label="${noche ? 'Ver de día' : 'Ver de noche'}">${noche ? '☀️ Día' : '🌙 Noche'}</button></div>
      <div class="mv-b">${V.modo === 'dentro' && this.pisos().length > 1 ? `<div class="mv-s">${this.pisos().map(f => `<button data-m="piso" data-v="${f}" class="${V.piso === f ? 'on' : ''}">${this.nombrePiso(f)}</button>`).join('')}</div>` : ''}<div class="mv-s">${[['fuera', 'Exterior'], ['dentro', 'Interior'], ['recorrer', 'Recorrer']].map(m => `<button data-m="modo" data-v="${m[0]}" class="${V.modo === m[0] ? 'on' : ''}">${m[1]}</button>`).join('')}</div><div class="mv-c">${P ? `<button data-m="opciones">${V.nueva ? 'Muebles y ampliaciones' : 'Ampliar'}</button>` : ''}${act && !V.cambio ? '<button data-m="editar" class="si">Editar</button>' : `<button data-m="editar">${act ? 'Guardar y editar' : 'Editar'}</button><button data-m="elegir" class="si">${act ? 'Guardar cambios' : 'Elegir esta casa'}</button>`}</div></div>`;
  },
  // Mientras la recorre a pie, la barra se queda chica y hay un botón para volver a las vistas
  botones() { return [{ id: 'mcVistas', icon: '🔭', label: 'Vistas', key: 'KeyV', cls: 'gold', fn: () => this.modo('fuera') }]; },
  toca(m, v) {
    const V = Casa.visita; if (m === 'cerrar') return this.cerrar(); if (m === 'ver') return this.ver(v); if (!V) return;
    if (m === 'modo') UI.fade(() => this.modo(v)); if (m === 'piso') { V.piso = +v; this.modo('dentro'); } if (m === 'luz') { const n = Casa.hora === 'noche' ? 'dia' : 'noche'; Casa.ponerHora(n); this.barra(); }
    if (m === 'volver') return this.volver(); if (m === 'elegir') return this.elegir(); if (m === 'editar') return this.elegir(true); if (m === 'opciones') return this.hoja(); if (m === 'cierraHoja') { $('#mc-hoja').classList.remove('on'); return; }
    if (m === 'muebles') { this.cambia('muebles', () => { const a = V.base.amp; V.base = Casas.nueva(V.id, v === '0', a); }); } if (m === 'mas') this.agregar(v); if (m === 'menos') this.quitar(v); if (m === 'quita') this.quitar(v.slice(1), v[0]); if (m === 'deshacer') { const h = V.hist.pop(); if (h) { V.base = JSON.parse(h.e); V.cambio = h.c; this.rehace(); } }
  },
  // Todo cambio de la visita se puede deshacer
  cambia(n, f) { const V = Casa.visita; V.hist.push({ n, e: JSON.stringify(V.base), c: V.cambio }); if (V.hist.length > 12) V.hist.shift(); f(); V.cambio = true; this.rehace(); },
  rehace() { const V = Casa.visita, m = V.modo; this.arma(); this.modo(m); if ($('#mc-hoja').classList.contains('on')) this.hoja(); },
  hoja(preg) {
    const V = Casa.visita, P = Casas.P[V.id], h = $('#mc-hoja'); let H1 = `<div class="mv-t"><b>${V.nueva ? 'Muebles y ampliaciones' : 'Ampliar la casa'}</b>${V.hist.length ? '<button data-m="deshacer">↩ Deshacer</button>' : ''}<button data-m="cierraHoja" aria-label="Cerrar">✕</button></div><div class="mv-l scroll">`;
    if (preg) { const n = Casas.enZona(V.base, preg).length; H1 += `<p>En «${esc(P.amps[preg].n)}» hay ${n} ${n > 1 ? 'cosas' : 'cosa'}. ¿Qué hago con ${n > 1 ? 'ellas' : 'ella'}?</p><button class="mv-i" data-m="quita" data-v="g${preg}"><span><b>Guardarlas en el inventario</b><small>Quedan en el inventario de esta casa</small></span></button><button class="mv-i" data-m="quita" data-v="x${preg}"><span><b>Quitarlas también</b><small>Puedes deshacerlo antes de guardar</small></span></button><button class="mv-i" data-m="opciones"><span><b>Dejar la ampliación</b></span></button>`; }
    else { if (V.nueva) H1 += `<div class="mv-s"><button data-m="muebles" data-v="1" class="${V.base.vacia ? '' : 'on'}">Amueblada</button><button data-m="muebles" data-v="0" class="${V.base.vacia ? 'on' : ''}">Vacía</button></div>`; H1 += Object.keys(P.amps || {}).map(k => { const A = P.amps[k], si = V.base.amp[k], no = Casas.puedeAmp(V.base, k), m2 = P.cuartos.filter(c => c.am === k && !c.ab && !c.hueco).reduce((s, c) => s + Casas.area(c), 0); return `<button class="mv-i ${si ? 'si' : ''}" data-m="${si ? 'menos' : 'mas'}" data-v="${k}" ${no ? 'disabled' : ''}><span><b>${esc(A.n)}</b><small>${esc(no || A.d)}${m2 ? ' · ' + Math.round(m2) + ' m²' : ''}</small></span><i>${si ? 'Quitar' : 'Agregar'}</i></button>`; }).join(''); }
    h.innerHTML = H1 + '</div>'; h.classList.add('on');
  },
  agregar(k) { const V = Casa.visita; this.cambia('Agregar', () => Casas.ampliar(V.base, k, !V.base.vacia)); UI.toast('Agregaste «' + Casas.P[V.id].amps[k].n + '». Mírala por fuera y por dentro.', 2400); },
  quitar(k, como) { const V = Casa.visita; if (!como && Casas.enZona(V.base, k).length) return this.hoja(k); this.cambia('Quitar', () => Casas.retirar(V.base, k, como !== 'x')); },

  // Deja todo como estaba: misma casa, mismo lugar, misma hora
  volver(alListado) {
    const V = Casa.visita; if (!V) return; $('#mc-hoja').classList.remove('on');
    UI.fade(() => { this.nombres(false); G.cam.override = null; Casa.cambiar(V.prevId, V.prev); Casa.visita = null; Casa.ponerHora(V.hora); this.fin(); const p = G.player; G.teleport(V.pos[0].x, V.pos[0].y + 0.05, V.pos[0].z); p.yaw = V.pos[1]; if (alListado !== false) this.abrir(); });
  },
  fin() { const p = G.player; G.busy = false; G.cam.zoom = 1; if (Casa.raiz) Casa.raiz.visible = true; if (p) { p.guion = null; p.group.visible = true; } this.barra(); Jardin.arreglarCasa(); Casa._af = null; },
  // Guarda la casa elegida y la pone en el Jardín. Si no cabe en la memoria, no se pierde nada.
  elegir(editar) {
    const V = Casa.visita; if (!V) return; $('#mc-hoja').classList.remove('on'); const datos = JSON.parse(JSON.stringify(V.base)); datos.casa = V.id;
    const llave = Casa.clave(Casa.llave(V.id)), antes = (() => { try { return localStorage.getItem(llave); } catch (e) { return null; } })(); if (!Casa.escribir(Casa.llave(V.id), datos)) { try { if (antes) localStorage.setItem(llave, antes); } catch (e) { } Sfx.error(); UI.toast('⚠️ No queda memoria en el teléfono para otra casa. Exporta o borra diseños viejos y vuelve a intentar. Tu casa sigue igual.', 5200); return; }
    UI.fade(() => { this.nombres(false); G.cam.override = null; Casa.cambiar(V.id, datos); Casa.visita = null; Casa.indice(); if (Casa.hora !== V.hora) Casa.ponerHora(V.hora); this.fin(); Casas.aparecer(); if (editar) CasaEditor.entrar(); else { Sfx.unlock(); UI.toast(this.info(V.id).i + ' ' + (V.id === V.prevId ? 'Cambios guardados' : 'Ahora vives en «' + this.info(V.id).n + '»'), 2600); } });
  },
  // Si se va del Jardín a media visita, su casa de siempre queda puesta
  abandonar() { const V = Casa.visita; if (!V) return; Casa.id = V.prevId; Casa.est = V.prev; Casa.visita = null; Casa.hora = V.hora; this.nombres(false); ['#mis-casas', '#mc-hoja', '#mc-visita'].forEach(k => $(k) && $(k).classList.remove('on')); document.body.classList.remove('mc-viendo'); this.abierta = false; G.busy = false; }
};
