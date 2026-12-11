'use strict';
/* =====================================================================
   👁️ DESPERTAR: intro cinemática de la primera vez
   Al entrar al primer escenario, ella "despierta": párpados que se abren
   entre parpadeos con la vista borrosa, se levanta del suelo, mira a los
   lados y la cámara sale de su cabeza a la tercera persona de siempre.
   · Usa GSAP para la línea de tiempo y el hook G.cam.override del motor
     (el mismo que usan las mascotas y la cuenta regresiva).
   · Mientras dura: G.busy = true (sin moverse, saltar, girar ni acciones),
     sin HUD y sin el modelo de ella. Botón "Saltar intro".
   · Solo sale una vez por teléfono (localStorage).
   ===================================================================== */
const Despertar = {
  CLAVE: 'aventura_intro_vista',
  activa: false,

  yaVista() { try { return localStorage.getItem(this.CLAVE) === '1'; } catch (e) { return true; } },
  marcarVista() { try { localStorage.setItem(this.CLAVE, '1'); } catch (e) {} },

  // Se llama al tocar "Jugar": la intro arranca en cuanto entra el primer escenario
  preparar() {
    if (this.yaVista() || !window.gsap) return;
    G.alEntrar = () => this.iniciar();
  },

  iniciar() {
    const p = G.player, c = G.cam;
    // Solo si hay jugadora y nada más tiene la cámara o una ventana abierta (p. ej. la cuenta regresiva)
    if (!p || c.override || G.busy || document.querySelector('.overlay.on')) return;
    this.activa = true; G.busy = true; Input.reset();
    document.body.classList.add('despertando');
    const canvas = $('#game'), ov = $('#despertar'), arriba = $('#parpado-arriba'), abajo = $('#parpado-abajo');
    ov.classList.add('on');

    // Hacia dónde mira: hacia donde ya apunta la cámara del juego, para que al final empate sola
    const frente = c.yaw + Math.PI;
    const S = this.s = { abre: 0, blur: 8, alto: 0.32, pitch: 1.15, roll: 0.55, giro: 0, k: 0 };
    const pinta = () => {
      // Párpados: 0 = cerrados (cada uno tapa media pantalla), 1 = abiertos del todo
      // El borde de cada párpado se arquea (forma de ojo: más abierto al centro que en las orillas)
      const arco = S.abre * 32, sube = (S.abre * 0.9 + Math.pow(S.abre, 4) * 0.22) * 100;
      arriba.style.transform = `translateY(${-sube}%)`;
      abajo.style.transform = `translateY(${sube}%)`;
      arriba.style.background = `radial-gradient(ellipse 72% ${arco}% at 50% 100%, transparent 80%, #000 100%)`;
      abajo.style.background = `radial-gradient(ellipse 72% ${arco}% at 50% 0%, transparent 80%, #000 100%)`;
      canvas.style.filter = S.blur > 0.05 ? `blur(${S.blur.toFixed(2)}px)` : '';
    };
    pinta(); this.pinta = pinta;

    // Cámara: primera persona en la cabeza → tercera persona normal (mezcla con S.k)
    const ojo = new V3(), mira = new V3(), tp = new V3(), tpMira = new V3(), dir = new V3(), fw = new V3();
    c.override = cam => {
      p.group.visible = S.k > 0.06;                                // el modelo aparece al salir de su cabeza
      fw.set(Math.sin(frente), 0, Math.cos(frente));
      // Acostada, la cabeza queda un poco detrás de los pies; al levantarse sube y se adelanta
      const echada = clamp((1.65 - S.alto) / 1.33, 0, 1);
      ojo.set(p.pos.x, p.pos.y + S.alto, p.pos.z).addScaledVector(fw, -0.55 * echada);
      const y = frente + S.giro, cp = Math.cos(S.pitch);
      dir.set(Math.sin(y) * cp, Math.sin(S.pitch), Math.cos(y) * cp);
      mira.copy(ojo).addScaledVector(dir, 6);
      // Posición de la cámara en tercera persona, igual que G.updateCamera
      const ty = p.pos.y + (c.head || 1.5), cq = Math.cos(c.pitch), D = c.dist * (c.zoom || 1);
      tp.set(p.pos.x + Math.sin(c.yaw) * cq * D, ty + Math.sin(c.pitch) * D, p.pos.z + Math.cos(c.yaw) * cq * D);
      tpMira.set(p.pos.x, ty, p.pos.z);
      cam.position.lerpVectors(ojo, tp, S.k);
      cam.lookAt(mira.lerp(tpMira, S.k));
      cam.rotateZ(S.roll * (1 - S.k));                              // cabeza ladeada al despertar
    };

    const tl = this.tl = gsap.timeline({ onUpdate: pinta, onComplete: () => this.terminar() });
    // 1) Despertar: abre 20 %, cierra, abre 50 %, parpadea rápido y abre del todo (la vista se aclara)
    tl.to(S, { abre: 0.2, duration: 0.9, ease: 'power2.out' }, 0.4)
      .to(S, { abre: 0, duration: 0.45, ease: 'power2.in' })
      .to(S, { abre: 0.5, duration: 0.9, ease: 'power2.out' }, '+=0.35')
      .to(S, { abre: 0.08, duration: 0.11, ease: 'power1.in' }, '+=0.25')
      .to(S, { abre: 0.55, duration: 0.13, ease: 'power1.out' })
      .to(S, { abre: 0.05, duration: 0.1, ease: 'power1.in' })
      .to(S, { abre: 1, duration: 0.9, ease: 'power3.out' });
    tl.to(S, { blur: 0, duration: tl.duration() - 0.2, ease: 'power1.in' }, 0.2);
    // 2) Se levanta: del suelo mirando al cielo, ladeada, a la altura normal de los ojos mirando al frente
    tl.to(S, { alto: 1.65, pitch: -0.05, roll: 0, duration: 2.4, ease: 'power2.inOut' }, '-=0.5');
    // 3) Mira alrededor: izquierda, derecha y regresa al centro
    tl.to(S, { giro: 0.75, duration: 1.5, ease: 'sine.inOut' }, '+=0.2')
      .to(S, { giro: -0.75, duration: 2.1, ease: 'sine.inOut' }, '+=0.25')
      .to(S, { giro: 0, pitch: 0, duration: 1.3, ease: 'sine.inOut' }, '+=0.2');
    // 4) Sale de su cabeza a la cámara de siempre en tercera persona
    tl.to(S, { k: 1, duration: 2.6, ease: 'power2.inOut' }, '+=0.15');

    $('#despertar-saltar').onclick = e => { e.stopPropagation(); Sfx.click(); this.saltar(); };
  },

  saltar() {
    if (!this.activa) return;
    const t = this.tl; this.tl = null;
    if (t) t.kill();
    // Cierre suave: un fundido corto a negro y vuelve directo a la tercera persona
    UI.fade(() => this.terminar());
  },

  terminar() {
    if (!this.activa) return;
    this.activa = false; this.tl = null; this.marcarVista();
    const c = G.cam, p = G.player;
    if (c.override) c.override = null;
    if (p) { p.group.visible = true; c.ty = p.pos.y + (c.head || 1.5); }
    $('#game').style.filter = '';
    $('#despertar').classList.remove('on');
    document.body.classList.remove('despertando');
    Input.reset(); G.busy = false;
  }
};
