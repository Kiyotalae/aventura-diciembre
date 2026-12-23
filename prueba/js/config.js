'use strict';
/* =====================================================================
   CONFIGURACIÓN — todo lo que quieras personalizar está en este archivo.
   ===================================================================== */
const CONFIG = {

  /* --- Correo (Web3Forms) -------------------------------------------
     Crea tu clave gratis en https://web3forms.com y pégala aquí.
     Mientras tenga el texto de ejemplo, el juego funciona pero no envía correos. */
  WEB3FORMS_ACCESS_KEY: '',

  /* --- Avatar de Roblox ----------------------------------------------
     El juego consulta su apariencia actual cada vez que se abre.
     Perfil: https://www.roblox.com/es/users/4158304316/profile
     Las APIs de Roblox no aceptan llamadas directas desde una página web (CORS),
     así que se consultan a través de un proxy público. Para desactivarlo deja ROBLOX_PROXY en ''. */
  ROBLOX_USER_ID: "4158304316",
  ROBLOX_PROXY: 'roproxy.com',
  // Proxy CORS para las imágenes PNG de su avatar (permite usarlas como textura 3D y leer sus colores).
  // Con '' se cargan directas: se ven en el cuarto 2D, pero no se pueden aplicar al modelo 3D.
  IMG_PROXY: 'https://wsrv.nl/?url=',
  /* --- Modelo 3D real de su avatar (OBJ + MTL + texturas de rbxcdn.com) ---
     Primero se busca la copia local en assets/avatar/ (avatar.obj, avatar.mtl y <hash>.png);
     si no está, se baja de rbxcdn con estos hashes. El servidor tN.rbxcdn.com se calcula
     solo a partir de cada hash, no hay que escribirlo.
     OJO: los enlaces "30DAY" caducan a los 30 días y cambian si ella cambia de skin.
     Para actualizar el modelo: consigue los hashes nuevos y reemplaza los archivos de assets/avatar/. */
  AVATAR_MODELO: {
    local: '../assets/avatar/',
    obj: '30DAY-d35cf6626b79be8a6e7782ba1d108aad',
    mtl: '30DAY-5e9ca74313ad1a08a01f3de6a0774147'
  },
  // Colores de respaldo si Roblox no responde
  AVATAR_RESPALDO: { piel: '#ffd9bf', pelo: '#5a2d0c', camisa: '#ff6fb5', pantalon: '#7a6cff' },

  /* --- Casa Cyberpunk: playlist que abre la consola verde --- */
  SPOTIFY_PLAYLIST_URL: 'https://open.spotify.com/',

  /* =====================================================================
     SEGUNDO LUGAR: ESCALERAS → LLUVIA DE CARTAS → VACÍO
     ===================================================================== */

  /* --- Carteles flotantes mientras sube las escaleras (de abajo hacia arriba) --- */
  CARTELES_ESCALERA: [
    '☁️ Sigue subiendo…',
    '✨ No mires abajo, mira hacia arriba',
    '💌 Hay algo esperándote allá arriba',
    '🌙 Ya casi… un poquito más',
    '☁️ Cruza la nube'
  ],

  /* --- Lluvia de cartas --------------------------------------------------
     texto    : lo que dice la carta.
     firma    : opcional, abajo a la derecha.
     papel    : 'crema' | 'rosa' | 'kraft' | 'cielo' | 'lila'
     stickers : emojis pegados en las esquinas.
     foto     : opcional. Ruta de una imagen (ej. '../assets/fotos/nosotros1.jpg')
                o 'dibujo:0', 'dibujo:1', 'dibujo:2' para usar uno de los dibujos
                que ella hizo en el Estudio de Pintura. */
  CARTAS_LLUVIA: [
    { texto: 'Perdón por las veces que no supe escucharte como merecías.', firma: '— Douglas', papel: 'crema', stickers: ['🤍', '🌙'] },
    { texto: 'Te amo. Así, sin adornos y sin condiciones.', papel: 'rosa', stickers: ['💖', '🎀'] },
    { texto: 'Perdóname por los días en que te hice sentir sola aunque yo estuviera ahí.', papel: 'cielo', stickers: ['☁️', '🤍'] },
    { texto: 'Eres lo más bonito que me ha pasado, y no te lo digo lo suficiente.', papel: 'lila', stickers: ['✨', '💜'] },
    { texto: 'Disculpa mi orgullo. Casi siempre tenías razón tú.', firma: '— el terco', papel: 'kraft', stickers: ['🙈', '🌼'] },
    { texto: 'Me encanta tu risa, tus ocurrencias y hasta tus enojos. Te amo completa.', papel: 'rosa', stickers: ['🌸', '💖'] },
    { texto: 'Este dibujo lo hiciste tú. Lo guardé porque todo lo que haces me parece bonito.', papel: 'kraft', stickers: ['🐾', '✨'], foto: 'dibujo:0' },
    { texto: 'Gracias por quedarte, incluso cuando no te lo puse fácil. Lo siento, y te amo.', firma: '— siempre', papel: 'crema', stickers: ['⭐', '💖'] }
  ],
  CARTAS_MINIMO: 3,        // cartas leídas para que se abra el Vacío

  /* --- La ÚLTIMA carta: siempre es la que atrapa justo antes de caer al Vacío --- */
  CARTA_ULTIMA: { texto: 'Perdón por tantas cosas. Por lo que dije, por lo que callé y por todo lo que tardé en entender. No te pido que lo olvides; solo quería que lo leyeras de mí.', firma: '— Douglas', papel: 'cielo', stickers: ['🤍', '🌙'] },

  /* --- LA CARTA DEL VACÍO ---------------------------------------------------
     Después de la tercera carta cae al Vacío y lee esto por partes. Ella ya no escribe preguntas:
       { texto: '...' }                         una parte; toca para seguir.
       { pregunta: '...', si: [...], no: [...] } dos botones (Sí / No); cada uno sigue con sus propias partes.
       porqueSi: '...'                           si contesta Sí, además se le pide que escriba el porqué.
     Todo lo que conteste te llega al correo. */
  VACIO_CARTA: [
    { texto: '¿Cómo estás?\n\nSabes que te amo, y que te amé. Cuesta creerlo con todo lo que te hice, pero en verdad, Daniela, te amo.' },
    { texto: 'Es difícil que me creas.' },
    { texto: 'Y sí: esto te lo digo como una forma de volver a intentarlo.\n\nNo sé cómo estés el 24, cuando estés leyendo esto, porque lo estoy escribiendo mucho antes de esa fecha.' },
    { texto: '¿Sabes desde cuándo lo tenía? Desde hace medio año. No lo terminé porque dije que todavía no era el momento.\n\nAhora sí lo fue.' },
    { texto: 'Daniela, no puedo volver a pedirte eso, porque ahora sé que la respuesta será un no.\n\nPero ¿qué hubieras hecho tú, enamorada, más que seguir pidiendo y rogando por amor?\n\nYo lo quiero hacer.' },
    { pregunta: 'Daniela… en verdad, ¿me merezco esto?', porqueSi: '¿Por qué?',
      si: [{ texto: 'Sí, tienes razón. Me lo merezco, por todo lo malo que te hice pasar y que no supe valorar.\n\n¿Por qué no lo supe? No lo sé. Soy un idiota, un menso, un pendejo y todo eso.' }],
      no: [{ texto: 'Aunque digas que no, yo sé que sí. Me lo merezco, por todo lo malo que te hice pasar y que no supe valorar.\n\n¿Por qué no lo supe? No lo sé. Soy un idiota, un menso, un pendejo y todo eso.' }] },
    { texto: 'Pero en verdad, Daniela: no me dejes con todo este amor que tengo para ti.' },
    { texto: 'Yo sé que hay más mujeres y que puedo ir a buscar. Y aunque no sea otra mujer, puedo irme a enfocar en mí mismo. Puedo, y lo tengo presente.\n\nPero dime: ¿de qué me sirve todo eso si el amor de mi vida se fue?' },
    { texto: 'Quizás ya no seas como antes. Pero ya no lo eras, y yo seguía enamorado de ti.\n\nNo seremos iguales de aquí a 20 años; los dos lo sabemos. ¿Y qué tiene? Nos adaptamos. Eso es lo mágico de poder estar juntos.' },
    { pregunta: '¿No crees? Creer que estaremos juntos todo este tiempo, y así acostumbrarnos a estar juntos siempre.',
      si: [{ texto: 'Gracias por creerlo, aunque sea un poquito.\n\nCon eso me alcanza para terminar de decirte esto.' }],
      no: [
        { texto: '¿Por qué no?\n\nSí, hice mucho daño. Le pedí a una Daniela que me dejara, con todo el amor que me tenía, y ahora soy yo el que está suplicando que no lo dejen igual.\n\nSoy un pendejo por creer que lo merezco.' },
        { texto: 'Ya no eres la misma, yo lo sé. Estás enfocada en ti y, por todo lo que me has dicho, estás conociendo a alguien más, a personas mejores. Y eso está bien.\n\nPero en verdad yo te amo, y ahora mismo no sé qué más podría darte para que me creas.' },
        { texto: 'Quisiera llevarte a un universo donde pudiéramos estar juntos de nuevo, y verías que sería lindo.\n\nPero a la vez recuerdo todo lo que me has dicho: que no sería igual, que tú ya no quieres, que estás mejor así. Y no quiero forzarte.' },
        { texto: 'Y aun así dices que no lo merezco, porque soy una mierda que busca amor cuando ya no se lo van a dar.\n\nEstoy dispuesto a dar cosas que antes no daba por miedo. Ahora las doy por lo mismo, por miedo; pero miedo a perderte.' },
        { texto: 'Y lo peor es que ya te perdí; que ya no serás jamás parte de mi vida.\n\nNo escribo todo esto para que vuelvas. Solo para poder tocar ese corazón de nuevo, y ver si ese corazoncito, como me dijiste tú, sigue ahí y me puede volver a amar.' }
      ] },
    { texto: 'Ni siquiera sé por qué quiero regresar, ¿sabes?\n\nSé que puedo vivir una vida, pero no quiero; porque realmente quiero quedarme contigo. Contigo, con quien tuve una química tan buena.' },
    { texto: 'Las cosas jamás serán como antes, y te lo dije.\n\nPero yo solo quiero un PARA SIEMPRE.' },
    { texto: 'En verdad siempre fuiste importante. Yo te amé con toda mi alma y te sigo amando.\n\nDios mío, te amo mucho. Y me mata que se haya acabado.' },
    { texto: 'Todo lo que hice para regresar fue porque te amaba.\n\nDaniela, yo regresé a buscarte. Quizás no fue solo por eso —puede que sí—, pero regresé porque me di cuenta de que no iba a encontrar esa conexión que tenía antes.' },
    { texto: 'Daniela, soy un idiota.\n\nDéjame enseñarte que un idiota puede dejar de serlo.' },
    { texto: 'Yo sé que tú ya no quieres, y lo comprendo.\n\nPero si toqué tu corazón y volví a entrar en él, me gustaría saberlo.' },
    { texto: 'No sé en qué situación estés en el futuro: si estás con alguien, si seguimos hablando —que lo más posible es que así sea—. Quizás yo ya esté sanando.' },
    { texto: 'Pero en verdad, Daniela, todo este amor mío…\n\nAsí como tú estabas enamorada de mí en 2023 y el 31 ibas a dejar ese amor en ese año, yo lo haré en este año.\n\nYo solo quería estar contigo y tener una vida.' },
    { texto: 'Estoy mal, lo sé.\n\nNo hice todas estas cosas tan bonitas para venir al final a desanimarte. Al contrario: solo quería que estuvieras bien, y hacerte algo que yo amo hacer. Hacértelo a ti, como jamás en la vida lo había hecho hasta ahora.' },
    { texto: 'Feliz Navidad… aunque creo que aún no lo será, o capaz lo veas un día después. No lo sé. Como sea:\n\nFeliz Navidad. Te amo, te quiero, te aprecio y todo. Cuídate, y sigue pasando más Navidades.' },
    { texto: 'Y un MUA, mi mailov.\n\nQue ya no lo eres, pero quería decírtelo aunque sea por última vez.\n\nAunque no quiero que lo sea.' }
  ],

  /* --- LA GALERÍA: al terminar la carta, cientos de cartitas vuelan y forman una pared.
         Ella camina, se acerca y toca cualquiera para verla grande. Están escritas hablando de ella. --- */
  GALERIA_TITULO: '💌 Todo lo que siento por ella',
  CARTAS_GALERIA: [
    { texto: 'La amo.', papel: 'rosa', stickers: ['💖', '🌸'] },
    { texto: 'La aprecio más de lo que alguna vez le dije.', papel: 'crema', stickers: ['⭐', '🤍'] },
    { texto: 'Su risa es mi sonido favorito.', papel: 'lila', stickers: ['🎀', '✨'] },
    { texto: 'Es la persona más linda que conocí, por dentro y por fuera.', papel: 'cielo', stickers: ['☁️', '💙'] },
    { texto: 'Me encanta cómo se arregla: su pelo, su maquillaje, sus outfits.', papel: 'rosa', stickers: ['💄', '👗'] },
    { texto: 'Con ella aprendí lo que era sentirme en casa.', papel: 'kraft', stickers: ['🏠', '🤎'] },
    { texto: 'La admiro. Es más fuerte de lo que ella cree.', papel: 'lila', stickers: ['💜', '🌙'] },
    { texto: 'Todo lo pequeño le encanta, y por eso yo aprendí a fijarme en lo pequeño.', papel: 'crema', stickers: ['🌷', '🐾'] },
    { texto: 'Guardé cada carta que me hizo.', firma: '— todas', papel: 'kraft', stickers: ['💌', '⭐'] },
    { texto: 'Sus gatos tienen suerte de tenerla.', papel: 'cielo', stickers: ['🐱', '🤍'] },
    { texto: 'La quiero ver feliz, aunque no sea conmigo.', papel: 'rosa', stickers: ['🌸', '💖'] },
    { texto: 'Gracias por todo lo que me dio. Fue de verdad.', papel: 'crema', stickers: ['✨', '🤍'] },
    { texto: 'Rosado y morado: sus colores, y ahora también los míos.', papel: 'lila', stickers: ['💗', '💜'] },
    { texto: 'La amo, la quiero y la aprecio. Las tres.', firma: '— siempre', papel: 'rosa', stickers: ['💖', '🎀'] }
  ],

  /* --- (Ya no se usa: antes [ ????? ] conversaba con ella.) Cuando se acaban las ventanas del Vacío, [ ????? ] sigue conversando con ella.
         Estas frases se van turnando para empujarla a escribir la palabra clave. --- */
  VACIO_PISTAS: [
    'Puedes escribirme lo que quieras. Te voy a contestar todo.',
    '¿Sabes quién te está hablando?',
    'Hay un nombre que abre este lugar. Tú lo conoces.',
    'Dilo. ¿Cómo me dices tú?',
    'No hay prisa. Sigo aquí… pero el Muro solo aparece si me nombras.'
  ],
  VACIO_SECRETO: '…Ahí está. Lo dijiste.',

  /* --- Secuencia del Vacío -------------------------------------------------
     Cada paso es una ventana del sistema:
       tituloSistema       : encabezado de la ventana.
       mensajeQueLeEnsena  : lo que se le muestra (se escribe letra por letra).
       imagenOpcional      : ruta de imagen o 'dibujo:N'. Déjalo en '' si no hay.
       preguntaInput       : texto del cuadro para responder. Con false ese paso no pide respuesta. */
  SECUENCIA_DOKJA: [
    { tituloSistema: 'Aviso del sistema',
      mensajeQueLeEnsena: 'Alguien te observa en silencio desde la oscuridad y quiere mostrarte esto...\n\nHas llegado a un lugar donde no hay nada más que tú y lo que quieras decir.',
      imagenOpcional: '', preguntaInput: '¿Algo que decir?' },
    { tituloSistema: 'Fragmento de historia',
      mensajeQueLeEnsena: 'Hubo alguien que leyó tu historia completa, capítulo por capítulo, incluso las partes que tú preferirías saltarte.\n\nY se quedó.',
      imagenOpcional: '', preguntaInput: '¿Algo que decir?' },
    { tituloSistema: '????? te muestra un recuerdo',
      mensajeQueLeEnsena: 'Esto lo hiciste con tus propias manos.',
      imagenOpcional: 'dibujo:2', preguntaInput: '¿Qué pensabas cuando lo dibujaste?' },
    { tituloSistema: 'Última pregunta del muro',
      mensajeQueLeEnsena: 'Lo que escribas aquí quedará grabado. No hay respuesta incorrecta.',
      imagenOpcional: '', preguntaInput: '¿Algo que quieras que yo sepa?' }
  ],
  DOKJA_FINAL: 'Tu historia ha quedado registrada en las estrellas',

  /* --- Quién le habla en el Vacío --- */
  VOZ: '?????',

  /* --- Respuestas de [ ????? ] a lo que ella escriba ------------------------
     Se revisan en orden; gana la primera que coincida. "claves" son palabras o frases
     (sin importar mayúsculas ni tildes). Agrega las tuyas arriba de todo.
     Ya vienen 14 reacciones de serie dentro del juego (saludos, respuestas cortas, gracias,
     "te quiero", miedo, risa, tristeza, enojo, preguntas, hambre/sueño, perdón, textos largos, la Michi…). */
  RESPUESTAS_VACIO: [
    // { claves: ['pizza', 'tacos'], respuesta: '¿Comida? Anotado. Eso también quedará en el muro.' }
  ],

  /* --- El secreto: si escribe alguna de estas palabras, se dispara la cinemática del Muro --- */
  CLAVES_SECRETO: ['alejandro', 'douglas', 'negro', 'dou', 'ale'],

  /* --- Lo que aparece en el panel luminoso pegado al Muro, antes de la pregunta final.
         muro : el texto del panel.   ella : lo que piensa ella (cuadro negro de abajo). --- */
  MURO_MENSAJES: [
    { muro: '(OYE)', ella: '¿QUÉ ES ESO?' },
    { muro: 'GOLPEASTE EL MURO UNA Y OTRA VEZ…', ella: '¿ME ESTÁ HABLANDO A MÍ?' },
    { muro: 'Y AUN ASÍ LLEGASTE HASTA AQUÍ.', ella: '…' }
  ],
  /* Frases que brillan en azul escritas a mano sobre las hojas (además de lo que ella escribió en el Vacío) */
  MURO_GARABATOS: ['una y otra vez', 'perdón', 'te leí completa', 'quédate', 'no te rindas', 'sigo aquí', 'lo siento', 'te amo'],

  /* --- La pregunta decisiva del Muro ----------------------------------------
     correctas : basta con que su respuesta contenga UNA de estas palabras.
     intentos  : fallos permitidos. Si falla MÁS veces que esto, el Muro la expulsa al Lobby
                 (arriba de las escaleras verá el botón "Volver a donde te quedaste").
     aviso     : lo que piensa ella al ver la pregunta (cuadro negro).
     fallo     : lo que dice el Muro cuando se equivoca (se van alternando).
     porque / entiendo : a veces el Muro le pregunta eso; conteste lo que conteste, responde "entiendo".
     acierto   : lo que dice cuando acierta, justo antes de que el Muro se abra.
     mensajeFinal : lo que oye si camina hacia la figura, antes de ser lanzada al Lobby.
     salida    : lo que lee si elige la puerta de La Salida. */
  MURO_FINAL: {
    pregunta: '¿QUIÉN HIZO TODO ESTO PARA TI?',
    correctas: ['alejandro', 'douglas', 'negro', 'dou', 'ale'],
    intentos: 4,
    aviso: 'TENGO QUE DAR LA RESPUESTA CORRECTA… O ME VA A EXPULSAR.',
    fallo: ['NO.', 'PIÉNSALO OTRA VEZ.', 'ESA NO ES LA RESPUESTA.', 'ÚLTIMA OPORTUNIDAD.'],
    onomatopeyas: ['THUD', 'THUD', 'BANG'],
    porque: '¿POR QUÉ HACES ESAS PREGUNTAS?',
    entiendo: 'ENTIENDO.',
    expulsion: 'SE ACABARON LOS INTENTOS.',
    acierto: '…POR FIN.',
    muevete: 'PUEDO MOVERME. TENGO QUE ELEGIR HACIA DÓNDE IR.',
    mensajeFinal: 'Tú no pediste nada de esto.\n\nAlguien lo creó pensando en ti, y te lo dimos. Solo eso.',
    salida: 'Elegiste la salida.\n\nEstá bien. Esta puerta siempre estuvo abierta para ti.'
  },

  /* --- Cuarto Cyberpunk: frente al espejo del tocador (tocándolo dos veces) se toca la nariz.
         ella : lo que dice ella.   respuesta : lo que le contesta [ ????? ]. --- */
  CUARTO_NARIZ: {
    ella: 'Mi nariz es fea… me la voy a operar.',
    respuesta: 'Cualquiera puede amar lo bonito de vos.\n\nYo me enamoré también de lo que vos llamás defectos, porque eso es lo que hace que no exista nadie igual a vos en ningún mundo.'
  },

  /* --- Cofre del 24: en lugar de cupones, alguien corre a llevarle su regalo --- */
  RECOMPENSA_24: 'Tu recompensa de regalo estará en camino',
  RECOMPENSA_24_NOTA: 'Alguien ya salió corriendo a llevártela 💨',

  /* --- EVENTO DE NIEVE (Lobby y Jardín): copos, nieve acumulada, muñecos y bolas de nieve.
         modo: 'fechas' (entre desde y hasta) · 'siempre' · 'nunca'.
         Desde el Panel Admin se puede forzar en un teléfono. --- */
  NIEVE_EVENTO: { modo: 'fechas', desde: new Date(2026, 11, 24, 0, 0, 0), hasta: new Date(2027, 0, 7, 0, 0, 0) },

  /* --- ESCALERAS AL CIELO: bloqueadas = se ven rotas, apagadas y tapadas con tablas ("Fuera de servicio").
         "bloqueadas" es como llegan en su teléfono al subir la página.
         En el Panel Admin se bloquean o desbloquean con el código (se guarda en ESE teléfono). --- */
  ESCALERAS: {
    bloqueadas: true,
    codigo: '313131',
    letrero: '🚧 FUERA DE SERVICIO',
    sub: 'Las escaleras están cerradas por ahora 🔒',
    aviso: '🚧 Las escaleras están en reparación. Vuelve más tarde 💜'
  },

  /* --- CARTA DE ADVIENTO: le llega como un correo después del Cofre del 24.
         Es UNA carta larga partida en 7 partes, del 25 al 31 de diciembre.
         Ella elige: abrir una parte cada día (adivinando una adivinanza) o esperar al 31 y leerla completa.
         Si falla una adivinanza 3 veces, esa parte se queda guardada hasta el 31.
         La parte del 31 no lleva adivinanza: ese día se abre todo.
         ✏️ CAMBIA los textos "texto" por las partes de tu carta.
         ✏️ "respuestas": todas las formas que aceptas (sin importar mayúsculas ni tildes). --- */
  ADVIENTO: {
    asunto: '📬 Te llegó un correo',
    de: 'De: Douglas',
    intro: 'Te escribí una carta larga. Tan larga que la partí en 7 pedacitos, uno por cada día del 25 al 31 de diciembre.\n\nCada día se abre una parte… pero solo si adivinas la adivinanza de ese día. Si no la adivinas, esa parte se queda guardada hasta el 31.\n\n¿Cómo la quieres leer?',
    opcionDiaria: '📅 Una parte cada día',
    opcionEsperar: '⏳ Esperar al 31 y leerla toda',
    yaEligioDiaria: 'Elegiste abrir una parte cada día. Vuelve aquí cada día del 25 al 31 💌',
    yaEligioEsperar: 'Elegiste esperar. El 31 se abre la carta completa 💌',
    cerrada: 'Esta parte se abre el {dia} de diciembre.',
    guardada: 'Esta parte se quedó guardada. Se abre el 31 junto con todo lo demás 🤍',
    acierto: '¡Sí! Esa era. Aquí está tu parte de hoy 💖',
    fallo: 'Mmm… no es esa. Te quedan {n} intentos.',
    pierde: 'Esta vez no 🙈 Esta parte te esperará hasta el 31.',
    nueva: '📬 Hay una parte nueva de tu carta esperándote',
    partes: [
      { dia: 25, titulo: 'Parte 1', texto: '(Aquí va la parte 1 de tu carta.)',
        adivinanza: { pregunta: 'Es blanquito como la leche, duerme donde quiere y tiene nombre de dios griego. ¿Quién es?', respuestas: ['apolo'], pista: 'Vive contigo y ronronea 🐱' } },
      { dia: 26, titulo: 'Parte 2', texto: '(Aquí va la parte 2 de tu carta.)',
        adivinanza: { pregunta: 'Es rojo, pica muchísimo, viene de Corea… y aun así te lo comes feliz. ¿Qué es?', respuestas: ['buldak', 'ramen', 'ramen buldak', 'fideos', 'ramen picante'], pista: 'Viene en un paquete negro con un pollito 🔥' } },
      { dia: 27, titulo: 'Parte 3', texto: '(Aquí va la parte 3 de tu carta.)',
        adivinanza: { pregunta: 'Tiene orejitas largas, dientes de travesura y todo el mundo quiere uno colgado en la bolsa. ¿Qué es?', respuestas: ['labubu', 'un labubu'], pista: 'Es un muñequito chiquito y travieso 🧸' } },
      { dia: 28, titulo: 'Parte 4', texto: '(Aquí va la parte 4 de tu carta.)',
        adivinanza: { pregunta: 'Lo tomas caliente aunque afuera haga calor, y huele a mañana. ¿Qué es?', respuestas: ['cafe', 'un cafe', 'cafecito', 'cafe caliente'], pista: 'Se sirve en taza ☕' } },
      { dia: 29, titulo: 'Parte 5', texto: '(Aquí va la parte 5 de tu carta.)',
        adivinanza: { pregunta: 'Arroz, alga y pescado, enrollados en un solo bocado. ¿Qué es?', respuestas: ['sushi'], pista: 'Se come con palillos 🍣' } },
      { dia: 30, titulo: 'Parte 6', texto: '(Aquí va la parte 6 de tu carta.)',
        adivinanza: { pregunta: 'Es blanquita, chiquita y colochita; mueve la cola y todavía no la tienes, pero la quieres. ¿Qué es?', respuestas: ['perrita', 'perrito', 'perro', 'perra', 'una perrita', 'un perrito', 'poodle', 'french poodle'], pista: 'Hace guau 🐶' } },
      { dia: 31, titulo: 'Parte 7 — la última', texto: '(Aquí va la última parte de tu carta.)' }
    ]
  },

  /* =====================================================================
     LOS DOS LUGARES NUEVOS DEL LOBBY (al norte, siguiendo los senderos dorados)
     ===================================================================== */

  /* --- Los gatitos enanos que viven en los dos lugares.
         color : pelaje.   mancha : color de las manchas ('' = sin manchas). Cambia nombres y colores a tu gusto. --- */
  /* --- Apolo (el que la acompaña): ojos, pelaje y puntitas más oscuras. Cambia el color de ojos si no es este. --- */
  APOLO: { nombre: 'Apolo', ojos: '#8fc4e6', pelaje: '#f3e8dc', puntas: '#e6d2bf' },

  /* --- 🌷 En el Jardín solo viven Apolo, Kitty y Mila.
         Kitty : calicó (blanca con manchas naranja y negro). Cambia sus colores si no es así.
         Mila  : la bebé gris de patitas blancas (1 mes). Ella la puede cargar en el pecho y Mila se le sube al hombro. --- */
  KITTY: { nombre: 'Kitty', pelaje: '#fbf7f2', puntas: '#ede4da', ojos: '#d9a441', manchas: ['#e08a3c', '#2a2226'] },
  MILA:  { nombre: 'Mila', pelaje: '#5c544b', puntas: '#1c1918', ojos: '#b8c26b', rayas: true, bebe: true, glb: '../assets/modelos/mila.glb' },

  /* --- Quién firma las notitas y cartas (café, jardín, lluvia de cartas, correo de adviento) --- */
  FIRMA: 'Douglas',

  GATOS_ENANOS: [
    { nombre: 'Apolo', color: '#f3e8dc', mancha: '#e8d3c2' },                       // blanco cremita, como en su foto
    { nombre: 'Michi', color: '#ffffff', mancha: '#e08a3c', mancha2: '#2a2226' },   // calicó, la misma del cuarto
    { nombre: 'Mochi', color: '#ffd9ec', mancha: '' },
    { nombre: 'Frijol', color: '#3a3340', mancha: '#ffffff' },
    { nombre: 'Nugget', color: '#e9c98a', mancha: '#c58a4a' }
  ],

  /* --- ☕ CAFÉ DE LOS ENANOS: ella atiende a los gatitos con sus comidas favoritas.
         Cada vez que sirve un plato aparece una notita tuya. --- */
  CAFE_MENU: [
    { icono: '🍣', nombre: 'Sushi', nota: 'Contigo hasta aprendo a usar los palillos. Y si se me cae el rollito, tú te ríes y ya valió la pena.' },
    { icono: '🍗', nombre: 'Nuggets', nota: 'Los últimos nuggets siempre son tuyos. Es ley. La escribí yo.' },
    { icono: '☕', nombre: 'Café caliente', nota: 'Un café caliente y tú contándome tu día: no necesito más plan que ese.' },
    { icono: '🍜', nombre: 'Buldak picante', nota: 'Lloras del picante y aun así pides más. Así de terca, así de linda.' },
    { icono: '🍰', nombre: 'Pay de queso', nota: 'Si existe algo más dulce que el pay de queso, es cuando sonríes después del primer bocado.' },
    { icono: '🍕', nombre: 'Tu pizza favorita', nota: 'Mitad para ti, mitad para mí… y al final las dos mitades para ti.' },
    { icono: '🧀', nombre: 'Pan relleno de queso', nota: 'Calientito y relleno, como los abrazos que te debo.' },
    { icono: '🍬', nombre: 'Dulces de frutas', nota: 'Te guardé los de tu sabor. Los otros me los comí, perdón.' }
  ],
  CAFE_CARTA: 'Atendiste a todos los enanos y no se quedó ninguno con hambre.\n\nYo me sé de memoria todo lo que te gusta: lo picante, lo dulce, el café caliente. No es casualidad; es que te pongo atención.\n\nEste menú es tuyo. Cuando quieras, lo pedimos de verdad.',
  CAFE_VALE: { icono: '🎟️', titulo: 'Vale por el menú completo', detalle: 'Todo lo de la barra, en la vida real, el día que tú digas.' },

  /* --- 🌷 JARDÍN DE LO PEQUEÑO: un jardín miniatura rosado y morado que ella decora.
         JARDIN_CARTAS son las cartitas colgadas del arbolito (con tu letra). --- */
  JARDIN_CARTAS: [
    'Todo lo pequeño te encanta. Por eso este jardín es chiquito: para que quepa completo en tus manos.',
    'Me gusta cuando te arreglas: tu outfit, tu pelo, tu maquillaje. Y me gustas igual recién despierta.',
    'Rosado y morado. Desde que te conozco, esos dos colores ya solo me recuerdan a ti.',
    'Guardé las cartas que me hiciste. Todas. Esta es mi forma de contestarlas.',
    'Pon tu canción favorita y cántala mal y fuerte. Aquí nadie te va a callar.',
    'Aquí puedes tener todos los gatitos enanos que quieras. Y el perrito también, ya te está siguiendo.'
  ],
  JARDIN_LETRERO: '📵 Aquí no entran iPhones',
  JARDIN_BUZON: 'Tú también hacías cartas. Si quieres dejarme una, este buzón me la entrega.',

  /* =====================================================================
     LOBBY EN TIEMPO REAL: hora y clima de Zona 18, Ciudad de Guatemala
     ===================================================================== */
  ZONA: { nombre: 'Zona 18, GT', lat: 14.6614, lon: -90.4569, zonaHoraria: 'America/Guatemala' },
  // Sombras proyectadas por el sol: 'auto' = sí en computadora, no en teléfonos (para que no vaya lento). También true o false.
  // Ahora 'auto' también las activa en teléfonos (versión ligera). Si en su teléfono va lento, pon false.
  SOMBRAS: 'auto',

  /* --- Estudio de Pintura: los 3 dibujos seguidos --- */
  DIBUJOS: [
    'Dibuja un Snoopy a tu estilo 🐶',
    'Dibuja una comida que te encante 🍣🍕',
    '¡Tema libre! Dibuja lo que tú quieras ✨'
  ],

  /* --- Oráculo modo broma: predicciones tras escanear el dedo --- */
  PREDICCIONES: [
    '🔮 Veo en tu futuro... que hoy te vas a caer de la nada.',
    '🔮 Los astros dicen con total seguridad... que mañana NO te bañarás 🚿❌.',
    '🔮 Tu huella digital confirma que tienes hambre ahorita mismo.',
    '🔮 Veo en tu futuro que alguien muy guapo te preparó una sorpresa para el 31.'
  ],

  /* --- Fecha en la que se abre el Episodio 2 (hora local del teléfono) ---
     Los meses empiezan en 0: 11 = diciembre. */
  FECHA_EP2: new Date(2026, 11, 31, 0, 0, 0),

  TITULO: 'Tu Aventura de Diciembre',
  SUBTITULO: 'Un juego hecho solo para ti 💖',

  /* --- Mascotas del Santuario --- */
  MASCOTAS: {
    gato:  { nombre: 'Mochi',  emoji: '🐱', desc: 'Satoru' },
    perro: { nombre: 'Nube',   emoji: '🐶', desc: 'Perrito nube' },
    zorro: { nombre: 'Canela', emoji: '🦊', desc: 'Zorrito' }
  },

  /* --- Oráculo de Preguntas -----------------------------------------
     tipo 'opcion': lista de opciones. Si agregas  correcta: 1  (índice desde 0)
                    solo esa opción deja avanzar; sin "correcta" cualquier respuesta vale.
     tipo 'texto' : respuesta abierta que ella escribe.
     Cambia estas preguntas por las de ustedes. */
  PREGUNTAS: [
    { tipo: 'opcion', q: '¿Qué plan nuestro te gusto más?',
      opciones: ['🍿 ver serie y comida rica', '🎮 Jugar juntos', '🚶 Salir hablar un rato', '😴 No hacer nada, pero juntos'] },
    { tipo: 'opcion', q: '¿Quién de los dos es más dormilón?',
      opciones: ['Yo 🙈', 'Tú 😏', 'Empate total 😴'] },
    { tipo: 'opcion', q: '¿Qué es lo que más te gusta de nosotros?',
      opciones: ['😂 Cómo nos reímos', '🫂 Cómo nos cuidamos', '🤪 Nuestras locuras', '💖 Todo'] },
    { tipo: 'texto', q: '¿Cuál fue tu momento favorito de este año conmigo?',
      placeholder: 'Escríbelo aquí…' },
    { tipo: 'texto', q: '¿Qué deseas para cerrar el año?',
      placeholder: 'Tu deseo…' },
    { tipo: 'texto', q: '¿Qué se te antoja? (comida, salida, regalo… ¡lo que sea!)',
      placeholder: 'Se me antoja…' }
  ],

  /* --- Carta del Cofre del 24 --- */
  CARTA_24:
`Daniela:

¡Feliz Nochebuena! 🎄

Abriste los tres candados: adoptaste a tu mascota, pintaste tu obra de arte y le contaste tus deseos al Oráculo.

Hice este mundo para ti porque contigo todo se siente como un juego que no quiero dejar de jugar.

Gracias por este año, por tu risa y por haber estado ahi aun tu ya no queiendolo estar.

Pero esto todavía no termina… el Portal del 31 te está esperando. 🌀

Para ti, la más linda 💖`,

  /* --- Cuponera del 24 --- */
  CUPONES: [
    { icono: '🍕', titulo: 'Vale por una cena',        detalle: 'Tú eliges el lugar y yo invito. Sin excusas.' },
    { icono: '💆', titulo: 'Vale por un masaje',        detalle: '30 minutos de masaje, canjeable cuando quieras.' },
    { icono: '🎬', titulo: 'Vale por noche de pelis',   detalle: 'Tú eliges la película. Yo pongo las palomitas.' },
    { icono: '🤗', titulo: 'Vale por abrazos infinitos', detalle: 'Válido siempre. No caduca jamás.' },
    { icono: '🍦', titulo: 'Vale por un antojo',        detalle: 'Lo que se te antoje, a la hora que sea.' },
    { icono: '✨', titulo: 'Vale comodín',              detalle: 'Pide lo que quieras. (Dentro de lo legal 😅)' }
  ],

  /* --- Intro sorpresa del 31 (se escribe letra por letra) --- */
  INTRO_31: 'Daniela, sé cuánto te gusta Distrito. Te guardé un lugar en el último tren del año. Primero escapa con tu equipo. Después te tocará ser Jacket: cuelga a tres supervivientes distintos para abrir el Santuario.',
  BOTON_INTRO_31: 'Entrar al distrito',

  /* --- Mensaje y regalo final del 31 --- */
  MENSAJE_FINAL_31:
`¡Feliz Año Nuevo, Daniela! 🎆

Atrapaste a todos los intrusos y llegaste al final de verdad.

Mira a tu alrededor: tu mascota creció contigo, tu dibujo está en el lugar de honor y guardé cada palabra que le dijiste al Oráculo.

Que el año que empieza te encuentre igual que este juego: riéndote y pasando de nivel.

Sigue así de linda. 💛`,

  /* --- 🎉 LA FIESTA DEL 31 (azotea en Zona 18) ------------------------------
         detalles : las 10 cosas suyas que encuentra. Cada una sube 10 % el medidor "Te conocemos".
                    n = nombre del rincón · hacer = qué se hace ahí · dato = lo que sabemos de ella.
         cartas   : las notas del muro de cartas y dibujos.
         Al llegar a 100 % suenan las doce y aparece el Cofre Dorado. --- */
  FIESTA_31: {
    letrero: 'DANIELA',
    lugar: 'Zona 18 · 31 de diciembre',
    detalles: {
      gatos:    { icono: '🐱', n: 'Rincón de los gatos', hacer: 'Salúdalos', dato: 'Apolo, Kitty y Mila primero. Los demás invitados, después.' },
      antojos:  { icono: '🍜', n: 'Mesa de tus antojos', hacer: 'Elige algo', dato: 'El café, caliente. El buldak, hasta llorar. Y los últimos nuggets son tuyos.' },
      labubu:   { icono: '🎁', n: 'Cajitas sorpresa', hacer: 'Abre una', dato: 'Chiquito, orejón y con dientes: ya sabíamos que lo ibas a querer.' },
      tocador:  { icono: '💄', n: 'Tu tocador', hacer: 'Arréglate', dato: 'Pelo, maquillaje y outfit. Y recién despierta también te ves linda.' },
      karaoke:  { icono: '🎤', n: 'Karaoke', hacer: 'Canta mal y fuerte', dato: 'Tu canción se canta mal y fuerte. Si no, no cuenta.' },
      terminal: { icono: '🎮', n: 'Terminal 09', hacer: 'Mira tus puntos', dato: 'Distrito no es un jueguito. Es cosa seria.' },
      perrita:  { icono: '🐶', n: 'Un regalo que se mueve', hacer: 'Ábrelo', dato: 'Blanquita, chiquita y colochita. Todavía no la tienes, pero ya la quieres.' },
      cartas:   { icono: '💌', n: 'Tus cartas y dibujos', hacer: 'Míralos', dato: 'Lo que haces con tus manos se guarda. Todo.' },
      foto:     { icono: '📸', n: 'La foto del año', hacer: 'Junta a todos', dato: 'Sales bien hasta cuando dices que no.' },
      deseo:    { icono: '🏮', n: 'Farol de los deseos', hacer: 'Pide algo', dato: 'Este año que empieza lo escribes tú.' }
    },
    cartas: [
      'Las cartas que me hiciste siguen guardadas. Todas, con sus dobleces.',
      'Rosado y morado. Por eso esta azotea se ve así.',
      'Tus dibujos están en la pantalla grande porque son lo mejor de la fiesta.',
      'Todo lo pequeño te encanta. Por eso puse cosas pequeñas por todos lados.',
      'Eres linda cuando te arreglas, cuando te enojas y cuando te ríes de algo que solo tú entendiste.',
      'Esta noche no tienes que hacer nada por nadie. Es tuya.'
    ],
    saludo: 'Todo lo que hay aquí es por algo tuyo.',
    alFinal: 'Te conocemos al 100 %'
  },

  REGALO_31: {
    icono: '🎁',
    titulo: 'Tu recompensa del 31',
    detalle: 'Muéstrame esta pantalla y reclama tu regalo de Año Nuevo. 💝'
  }
};
