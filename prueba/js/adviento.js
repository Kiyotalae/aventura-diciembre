'use strict';
/* =====================================================================
   CARTA DE ADVIENTO — le llega como un correo después del Cofre del 24.
   Una carta larga en 7 partes (25 al 31 de diciembre). Ella elige:
     · Una parte cada día: cada parte pide una adivinanza (3 intentos).
       Si falla, esa parte se guarda hasta el 31.
     · Esperar al 31: ese día se abre toda.
   El 31 se abre todo, sin adivinanzas. Todo queda guardado en su teléfono
   (Save.data.ep2.adviento) y cada paso te llega por correo.
   ===================================================================== */
const Adviento = {
  diaPrueba: null,        // el Panel Admin lo cambia para probar (null = fecha real)
  INTENTOS: 3,

  get C() { return CONFIG.ADVIENTO; },
  get S() {
    const e = Save.data.ep2;
    if (!e.adviento) e.adviento = { modo: null, abiertas: [], falladas: [], intentos: [], visto: 0 };
    return e.adviento;
  },
  // Día de diciembre en Guatemala (0 = antes de diciembre, 99 = ya pasó el año del juego)
  hoy() {
    if (this.diaPrueba != null) return this.diaPrueba;
    try {
      const tz = (CONFIG.ZONA || {}).zonaHoraria || 'America/Guatemala';
      const p = new Intl.DateTimeFormat('en-GB', { timeZone: tz, year: 'numeric', month: 'numeric', day: 'numeric' }).formatToParts(new Date());
      const v = k => +p.find(x => x.type === k).value, y = v('year'), m = v('month'), d = v('day'), Y = CONFIG.FECHA_EP2.getFullYear();
      return y > Y ? 99 : y < Y ? 0 : m === 12 ? d : 0;
    } catch (e) { const d = new Date(); return d.getMonth() === 11 ? d.getDate() : 0; }
  },
  // Estado de una parte: 'leida' | 'lista' (se puede leer ya) | 'adivinanza' | 'guardada' | 'cerrada'
  estado(i) {
    const P = this.C.partes[i], S = this.S, D = this.hoy();
    if (S.abiertas[i]) return 'leida';
    if (D >= 31) return 'lista';
    if (S.modo !== 'diaria' || D < P.dia) return 'cerrada';
    if (S.falladas[i]) return 'guardada';
    return P.adivinanza ? 'adivinanza' : 'lista';
  },
  pendientes() { return this.C.partes.filter((p, i) => ['lista', 'adivinanza'].includes(this.estado(i))).length; },
  // El botón 📬 aparece después del cofre, con un puntito si hay algo nuevo
  refrescar() {
    const b = $('#buzon-btn'); if (!b || !Save.data) return;
    const on = !!Save.data.ep1.chestOpened && !!this.C;
    b.classList.toggle('on', on);
    b.classList.toggle('nuevo', on && (!this.S.modo || this.pendientes() > 0));
  },
  // Aviso al entrar al juego si hay una parte nueva (una vez por día)
  avisar() {
    if (!Save.data.ep1.chestOpened || !this.C) return;
    const D = this.hoy();
    if (this.pendientes() > 0 && this.S.visto !== D) { this.S.visto = D; Save.commit(); setTimeout(() => UI.toast(this.C.nueva, 4200), 1500); }
  },
  correo(evento, datos) { return Correo.enviar('adv_' + evento, 'Carta de Adviento: ' + evento, datos, 1500); },

  /* --------------------------------------------------------- ventanas */
  abrir(despues) {
    this.despues = despues || null;
    G.busy = true; Input.reset(); UI.show('ov-adv');
    if (!this.S.modo) this.anuncio(); else this.lista();
  },
  cerrar() {
    UI.hide('ov-adv'); G.busy = false; this.refrescar();
    const f = this.despues; this.despues = null; if (f) f();
  },
  card() { const c = $('#adv-card'); c.scrollTop = 0; return c; },
  // El "correo" que le llega
  anuncio() {
    const C = this.C, c = this.card();
    c.innerHTML = `<div class="adv-mail"><div class="adv-asunto">${esc(C.asunto)}</div><div class="tiny">${esc(C.de)}</div></div>
      <div class="adv-parte"><h4>💌 Carta de Adviento</h4>${esc(C.intro)}</div>
      <button class="btn big" id="adv-diaria">${esc(C.opcionDiaria)}</button>
      <button class="btn ghost" id="adv-esperar">${esc(C.opcionEsperar)}</button>`;
    $('#adv-diaria').onclick = () => this.elegir('diaria');
    $('#adv-esperar').onclick = () => this.elegir('esperar');
  },
  elegir(modo) {
    Sfx.love(); this.S.modo = modo; Save.commit();
    this.correo('eligió ' + (modo === 'diaria' ? 'UNA PARTE CADA DÍA' : 'ESPERAR AL 31'), {
      mensaje: modo === 'diaria' ? 'Daniela eligió abrir una parte de la carta cada día (con adivinanza).' : 'Daniela eligió esperar al 31 para leer la carta completa.'
    });
    this.lista();
  },
  lista() {
    const C = this.C, S = this.S, c = this.card(), D = this.hoy();
    const tiles = C.partes.map((p, i) => {
      const e = this.estado(i), ic = { leida: '💌', lista: '✨', adivinanza: '❓', guardada: '🔒', cerrada: '🎁' }[e];
      const cls = e === 'leida' ? 'abierta' : (e === 'lista' || e === 'adivinanza') ? 'hoy' : 'espera';
      return `<button class="adv-dia ${cls}" data-i="${i}">${ic}<br>${p.dia} dic<small>${esc(p.titulo)}</small></button>`;
    }).join('');
    const otra = S.modo === 'esperar' && D < 31 ? `<button class="btn ghost" id="adv-cambiar">${esc(C.opcionDiaria)}</button>` : '';
    c.innerHTML = `<h2>📬 Carta de Adviento</h2><p class="tiny">${esc(S.modo === 'diaria' ? C.yaEligioDiaria : C.yaEligioEsperar)}</p>
      <div class="adv-dias">${tiles}</div>${otra}<button class="btn" id="adv-cerrar">Cerrar</button>`;
    c.querySelectorAll('.adv-dia').forEach(b => b.onclick = () => { Sfx.click(); this.parte(+b.dataset.i); });
    $('#adv-cerrar').onclick = () => this.cerrar();
    if (otra) $('#adv-cambiar').onclick = () => this.elegir('diaria');
  },
  parte(i) {
    const e = this.estado(i), P = this.C.partes[i];
    if (e === 'leida' || e === 'lista') return this.leer(i);
    if (e === 'adivinanza') return this.adivinanza(i);
    const c = this.card();
    c.innerHTML = `<h2>${e === 'guardada' ? '🔒' : '🎁'} ${esc(P.titulo)}</h2>
      <p>${esc(e === 'guardada' ? this.C.guardada : this.C.cerrada.replace('{dia}', P.dia))}</p>
      <button class="btn" id="adv-volver">↩ Volver</button>`;
    $('#adv-volver').onclick = () => this.lista();
  },
  adivinanza(i) {
    const P = this.C.partes[i], A = P.adivinanza, S = this.S, n = S.intentos[i] || 0, c = this.card();
    const quedan = this.INTENTOS - n;
    c.innerHTML = `<h2>❓ ${esc(P.titulo)} · ${P.dia} dic</h2>
      <div class="adv-parte"><h4>Adivinanza</h4>${esc(A.pregunta)}</div>
      <div class="adv-acert">${'💗'.repeat(quedan)}${'🤍'.repeat(n)}</div>
      ${n > 0 && A.pista ? `<p class="tiny">💡 ${esc(A.pista)}</p>` : ''}
      <input class="input" id="adv-resp" placeholder="Escribe tu respuesta…" autocomplete="off">
      <p id="adv-msg" class="tiny"></p>
      <button class="btn big" id="adv-ok">Responder</button><button class="btn ghost" id="adv-volver">↩ Volver</button>`;
    const inp = $('#adv-resp');
    $('#adv-ok').onclick = () => this.responder(i, inp.value);
    inp.addEventListener('keydown', ev => { if (ev.key === 'Enter') this.responder(i, inp.value); });
    $('#adv-volver').onclick = () => this.lista();
  },
  norm(s) { return String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9ñ ]/g, ' ').replace(/\s+/g, ' ').trim(); },
  responder(i, txt) {
    const P = this.C.partes[i], A = P.adivinanza, S = this.S, v = this.norm(txt);
    if (!v) return;
    const ok = A.respuestas.some(r => { const k = this.norm(r); return v === k || (' ' + v + ' ').indexOf(' ' + k + ' ') >= 0; });
    S.intentos[i] = (S.intentos[i] || 0) + (ok ? 0 : 1);
    if (ok) {
      Sfx.unlock(); S.abiertas[i] = true; Save.commit();
      this.correo('adivinó la parte ' + (i + 1), { mensaje: `Adivinó la adivinanza del ${P.dia} y abrió "${P.titulo}".`, su_respuesta: txt });
      return this.leer(i, this.C.acierto);
    }
    Sfx.error();
    if (S.intentos[i] >= this.INTENTOS) {
      S.falladas[i] = true; Save.commit();
      this.correo('falló la parte ' + (i + 1), { mensaje: `No adivinó la del ${P.dia}; esa parte se guarda hasta el 31.`, ultima_respuesta: txt });
      const c = this.card();
      c.innerHTML = `<h2>🔒 ${esc(P.titulo)}</h2><p>${esc(this.C.pierde)}</p><button class="btn" id="adv-volver">↩ Volver</button>`;
      $('#adv-volver').onclick = () => this.lista(); return;
    }
    Save.commit();
    this.adivinanza(i);
    $('#adv-msg').textContent = this.C.fallo.replace('{n}', this.INTENTOS - S.intentos[i]);
    $('#adv-resp').value = '';
  },
  leer(i, arriba) {
    const P = this.C.partes[i], S = this.S, c = this.card();
    if (!S.abiertas[i]) { S.abiertas[i] = true; Save.commit(); this.correo('abrió la parte ' + (i + 1), { mensaje: `Leyó "${P.titulo}" (${P.dia} de diciembre).` }); }
    const sig = i + 1 < this.C.partes.length && ['leida', 'lista'].includes(this.estado(i + 1));
    c.innerHTML = `${arriba ? `<p><b>${esc(arriba)}</b></p>` : ''}<h2>💌 ${esc(P.titulo)}</h2>
      <div class="adv-parte"><div id="adv-texto"></div></div>
      ${sig ? '<button class="btn" id="adv-sig">Siguiente parte ➜</button>' : ''}
      <button class="btn ghost" id="adv-volver">↩ Volver a la carta</button>`;
    const cancel = UI.typeText($('#adv-texto'), P.texto, 22);
    $('#adv-texto').onclick = () => cancel && cancel(true);
    $('#adv-volver').onclick = () => { if (cancel) cancel(true); this.lista(); };
    if (sig) $('#adv-sig').onclick = () => { if (cancel) cancel(true); this.leer(i + 1); };
  },

  init() {
    $('#buzon-btn').addEventListener('click', e => { e.stopPropagation(); if (G.busy || !Save.data.ep1.chestOpened) return; Sfx.init(); Sfx.pop(); this.abrir(); });
    this.refrescar();
    setInterval(() => this.refrescar(), 30000);
  }
};
