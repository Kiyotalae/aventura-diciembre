'use strict';
// El mismo archivo sigue siendo jugable por su cuenta. El capítulo se activa solo dentro de DANN+.
if (parent !== window && new URLSearchParams(location.search).get('portal') === '31') {
  const origen = location.origin;
  const enviar = (tipo, id) => parent.postMessage({canal:'dann.31',tipo,id}, origen==='null' ? '*' : origen);
  const marcas = new Set();
  let puntos = -1, aviso = 0;
  document.body.classList.add('portal31');
  const principal = document.querySelector('#menu main');
  principal.querySelector('small').innerHTML =
    '<b id="linea31">31 DIC</b> Distrito de Violencia <span id="objetivo31"></span>';
  $('roles').before(Object.assign(document.createElement('div'),{id:'ruta31'}));
  $('ruta31').innerHTML =
    '<button id="salir31">← Volver al portal</button><button id="fin31" hidden>Ir al Santuario →</button>';
  $('stats').insertAdjacentHTML('beforeend','<div id="marcas31" hidden></div>');
  $('roles').prepend($('hunt'));
  $('hunt').innerHTML = 'Jacket <span>Reto del 31</span><em>Cuelga a tres supervivientes distintos. Puedes hacerlo en varias partidas.</em>';

  // La ayuda no desplaza los controles ni tapa al personaje en pantallas pequeñas.
  const ayuda = document.createElement('dialog');
  ayuda.id='guia31';
  ayuda.innerHTML='<button id="cerrar31" autofocus>Volver</button><h2>Controles</h2><h3>Jacket</h3><p id="caza31"></p><h3>Superviviente</h3><p id="vida31"></p><h3>Consejos</h3>';
  ayuda.append($('tips'));
  document.body.append(ayuda);
  $('options').insertAdjacentHTML('beforeend','<button id="ayuda31">Controles</button>');
  $('ayuda31').onclick = () => {
    $('caza31').textContent = touch
      ? 'Gira con el pulgar derecho. Toca Golpe o mantenlo para embestir. Usa Acción para cargar y colgar. Pulsa Azar cuando se complete la carga de la máscara.'
      : 'WASD para moverte, ratón para mirar. Clic para golpear, mantén para embestir. E para cargar y colgar. R cambia la máscara. M abre el plano y Esc pone la partida en pausa.';
    $('vida31').textContent = touch
      ? 'A la izquierda controlas la velocidad. A la derecha giras la cámara. Mantén el ojo para mirar atrás. Usa Acción para reparar o rescatar y Salto para cruzar una ventana.'
      : 'WASD para correr, Z para caminar, Ctrl para agacharte, E para interactuar y Q para usar el objeto. Espacio salta ventanas o tira palés. V cambia la cámara.';
    ayuda.showModal();
  };
  $('cerrar31').onclick = () => ayuda.close();
  $('ruta31').prepend($('resume'));
  $('resume').textContent='Seguir jugando';
  const salir = tipo => {
    clearTimeout(aviso);
    if (active) pause();
    mixLevel(false);
    enviar(tipo);
  };
  $('salir31').onclick = () => salir('salir');
  $('fin31').onclick = () => salir('santuario');
  function progreso() {
    $('objetivo31').textContent = puntos === 3 ? '✓ Santuario abierto' : puntos+' / 3';
    $('fin31').hidden = puntos !== 3;
    $('hunt').querySelector('span').textContent = puntos === 3 ? 'Libre' : 'Reto del 31';
    $('hunt').querySelector('em').textContent = puntos === 3
      ? 'Cambia de máscara y evita que escapen de la terminal.'
      : 'Cuelga a tres supervivientes distintos. Puedes hacerlo en varias partidas.';
    $('marcas31').hidden = !role;
    $('marcas31').textContent = puntos === 3 ? '✓ Santuario abierto' : '31 DIC  ·  '+puntos+' / 3';
    for (const a of survivors) {
      $('team').classList.toggle('marca'+a.i,role && marcas.has(a.i));
    }
  }
  window.enlace31 = {
    colgar(a,b) {
      if (!active || !role || a !== me || puntos >= 3) return;
      if (marcas.has(b.i)) {say(b.name+' ya cuenta · Busca a alguien sin marca',2);return;}
      enviar('colgado',b.i);
    },
    // Primero se escapa como superviviente; eso abre la parte de Jacket.
    escapo() { enviar('escapo'); },
    completo: () => puntos === 3,
    partida() {
      clearTimeout(aviso);
      progreso();
    }
  };
  addEventListener('message',e=>{
    const d=e.data;
    if(e.source!==parent || e.origin!==origen || d?.canal!=='dann.31' || d.tipo!=='estado')return;
    const primero=puntos===-1;
    if(primero) {
      muted=!!d.mudo;
      $('sound').textContent='Audio · '+(muted?'No':'Sí');
      if(d.prueba) {
        $('linea31').textContent='PRUEBA';
        // Atajo solo para revisar la parte de Jacket sin tener que ganar antes.
        const b=Object.assign(document.createElement('button'),{textContent:'Probar a Jacket'});
        b.onclick=()=>{historia31.ponFase(1);start(true);};
        $('ruta31').append(b);
      }
    }
    if(d.escapo)historia31.ponFase(1);
    if(primero)puntos31.lee(d.base);
    puntos=d.puntos;
    marcas.clear();
    for(const id of d.marcas)marcas.add(id);
    progreso();
    if(!d.guardado)$('linea31').textContent='Sin espacio para guardar';
    if(primero || !role)return;
    say(puntos===3?'¡Santuario abierto!':'Reto del 31 · '+puntos+' de 3',2.4);
    if(puntos===3)aviso=setTimeout(()=>{
      if(!active || !role)return;
      menu('Reto cumplido','El Cofre Dorado te espera. Puedes ir al Santuario o continuar esta partida.',true);
      $('fin31').focus({preventScroll:true});
    },1600);
  });
  addEventListener('pagehide', e => {
    if (!e.persisted) {
      mixLevel(false);
      renderer.dispose();
      audio?.close().catch(()=>{});
    }
  });
  renderer.domElement.addEventListener('webglcontextlost',()=>{pause();enviar('error')});
  enviar('listo');
}
