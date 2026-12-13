# 🔊 Revisión de sonidos (Paso 1)

**Cómo leer la tabla**
- **Ahora:** lo que suena hoy. Todo sale de `Sfx` (core.js), con tonos sintetizados.
- **Plan:**
  - 🎧 **real**: cambiarlo por un archivo de verdad.
  - 🎛️ **Sfx**: se queda sintetizado (ya suena bien o es más ligero así), pero mejorado.
  - ➕ **nuevo**: hoy no suena nada.
- **Archivo:** irá en `assets/sonidos/`, en .mp3 corto.
  - Los ambientes en bucle duran de 20 a 40 s.
  - Ningún archivo pasa de 300 KB.
- **Buscar:** qué escribir en Pixabay, Mixkit o Kenney (todo CC0 o sin atribución).

---

## 1. Pasos, saltos y caídas (la jugadora)

Hoy no hay pasos. Al saltar suena un “piu” cuadrado y el trampolín hace un “boing” de tono.

| Lugar / acción | Ahora | Plan | Archivo | Buscar (inglés) |
|---|---|---|---|---|
| Pasos en césped (lobby, pradera, jardín) | — | ➕ real | `pasos-cesped-1..4.mp3` | footsteps grass |
| Pasos en piedra o camino (plaza, senderos, calle del café) | — | ➕ real | `pasos-piedra-1..4.mp3` | footsteps stone / concrete |
| Pasos en madera (adentro del café, casita del jardín, puentes) | — | ➕ real | `pasos-madera-1..4.mp3` | footsteps wood floor |
| Pasos en nube o escaleras al cielo (suaves, como algodón) | — | ➕ real | `pasos-nube-1..4.mp3` | soft footsteps cloth / foley soft step |
| Pasos en nieve (evento de nieve) | — | ➕ real | `pasos-nieve-1..4.mp3` | footsteps snow |
| Pasos en el piso de la ciudad cyber (asfalto mojado, metal) | — | ➕ real | `pasos-cyber-1..4.mp3` | footsteps wet asphalt / metal floor |
| Correr (más rápido y fuerte, mismos archivos) | — | ➕ Sfx | se reusan los de arriba, con más volumen y ritmo | — |
| Salto (despegue) | tono “piu” | 🎧 real | `salto.mp3` | jump cloth whoosh |
| Aterrizaje normal o desde alto (según la fuerza) | — | ➕ real | `aterriza-suave.mp3`, `aterriza-fuerte.mp3` | landing thud footsteps |
| Rebote en trampolín de gelatina | tono “boing” | 🎧 real | `trampolin.mp3` | trampoline boing / jelly bounce |
| Caer al vacío y reaparecer | tono que baja | 🎛️ Sfx + whoosh | `caida-vacio.mp3` | falling whoosh |
| Aterrizar en el lobby después del Muro | boing | 🎧 real | `aterriza-fuerte.mp3` (el mismo) | — |

> Los pasos van **al ritmo de la animación de caminar**: suenan cuando cada pie toca el suelo. El tipo de suelo se saca de lo que tiene abajo (pasto, piedra, madera, nube, nieve, cyber).

## 2. Puertas

| Lugar / acción | Ahora | Plan | Archivo | Buscar (inglés) |
|---|---|---|---|---|
| Puerta del Café (se abre sola al acercarse) | “pop” | 🎧 real | `puerta-madera-abre.mp3`, `puerta-madera-cierra.mp3` | wooden door open close |
| Campanita de la puerta del Café al entrar | — | ➕ real | `campanita-tienda.mp3` | shop door bell |
| Arco o portón del Jardín | “pop” | 🎧 real | `porton-jardin.mp3` | garden gate creak |
| Casita de adentro del Jardín (entrar y salir) | — | ➕ real | `puerta-madera-abre.mp3` (el mismo) | — |
| Puerta de la Casa Cyberpunk (portal de luz) | — | ➕ real | `puerta-cyber.mp3` | sci-fi door open swoosh |
| Puerta del cuarto 2D (salir al lobby) | — | ➕ real | `puerta-cyber.mp3` (el mismo) | — |

## 3. Vehículos (La caída y la cuadrilla)

| Lugar / acción | Ahora | Plan | Archivo | Buscar (inglés) |
|---|---|---|---|---|
| Pickup acercándose (motor en bucle, sube con la velocidad) | zumbido de sierra | 🎧 real | `pickup-motor-loop.mp3` | car engine idle loop / truck engine loop |
| Pickup frenando | ruido corto | 🎧 real | `pickup-freno.mp3` | car brake squeak |
| Puertas de la pickup al bajar los gatos | dos “pop” | 🎧 real | `pickup-puerta.mp3` | car door close |
| Claxon de la pickup | tonos | 🎧 real | `pickup-claxon.mp3` | car horn short |
| Pickup en reversa (bip bip) | tono | 🎛️ Sfx | — | — |
| Helicóptero (hélices en bucle, más fuerte de cerca) | ruido grave repetido | 🎧 real | `heli-loop.mp3` | helicopter loop |
| Cable bajando y gancho | — | ➕ real | `cable-gancho.mp3` | winch / metal chain clank |

## 4. La caída (cinemática)

| Momento | Ahora | Plan | Archivo | Buscar (inglés) |
|---|---|---|---|---|
| Temblor y retumbe | ruido grave | 🎧 real | `temblor-loop.mp3` | earthquake rumble loop |
| Piso que se agrieta | — | ➕ real | `grietas.mp3` | ground crack / ice cracking |
| Piso que se rompe | golpe sintetizado | 🎧 real | `piso-rompe.mp3` | floor break debris crash |
| Grito al caer | tono | 🎛️ Sfx (no pondría voz de otra persona) | — | — |
| Viento mientras cae | ruido filtrado | 🎧 real | `viento-caida-loop.mp3` | falling wind whoosh loop |
| Cámara lenta (whoosh grave) | tono | 🎛️ Sfx | — | — |
| Golpe contra las escaleras | golpe sintetizado | 🎧 real | `impacto-fuerte.mp3` | heavy impact boom |
| Escombros cayendo | ruidos cortos | 🎧 real | `escombros-1..3.mp3` | rubble debris falling |
| Aterriza en el pasto | golpe | 🎧 real | `aterriza-fuerte.mp3` | body fall thud |
| Despierta: quejidito | tono | 🎛️ Sfx | — | — |
| Ambiente con niebla (silencio raro) | — | ➕ real | `niebla-ambiente.mp3` | eerie wind ambience |
| Agarrar el cable | golpe | 🎧 real | `cable-gancho.mp3` (el mismo) | — |

## 5. Gatos rugby (cuadrilla)

| Acción | Ahora | Plan | Archivo | Buscar (inglés) |
|---|---|---|---|---|
| Martillazos (con variación en cada golpe) | “clic” + ruido | 🎧 real | `martillo-1..3.mp3` | hammer hit wood / nail hammering |
| Llave o herramientas | tonos | 🎧 real | `llave-1..2.mp3` | wrench ratchet / tools metal |
| Maullidos de vez en cuando | tonos | 🎧 real | `miau-1..4.mp3` | cat meow |
| Maullido de dolor (el aplastado) | tono | 🎧 real | `miau-dolor.mp3` | cat screech short |
| Tablas (al cargarlas y soltarlas) | ruido | 🎧 real | `tabla.mp3` | wood plank drop |
| Escalón que se cae y se rompe | golpe sintetizado | 🎧 real | `impacto-fuerte.mp3` + `escombros-*` | — |
| Letrero al ponerlo | — | ➕ real | `letrero.mp3` | wooden sign thump |
| Resorte cuando se despega el aplastado | tono | 🎛️ Sfx (es caricatura) | — | — |
| Crujido antes de que se caiga | tono | 🎧 real | `crujido.mp3` | wood creak |

## 6. Ambiente de cada zona (bucle suave que cambia al entrar)

Hoy solo existe la lluvia de la ciudad cyber, hecha con ruido.

| Zona | Plan | Archivo | Buscar (inglés) |
|---|---|---|---|
| Lobby de día: pajaritos y viento | ➕ real | `amb-lobby-dia.mp3` | birds wind ambience loop |
| Lobby de noche: grillos | ➕ real | `amb-lobby-noche.mp3` | crickets night ambience loop |
| Café: gente platicando, tazas y cafetera | ➕ real | `amb-cafe.mp3` + `cafetera.mp3` | cafe ambience chatter / espresso machine |
| Jardín: naturaleza y agua | ➕ real | `amb-jardin.mp3` | nature stream birds loop |
| Ciudad cyber: zumbido de neón y ciudad lejana | ➕ real | `amb-cyber.mp3` + `neon-zumbido.mp3` | distant city ambience / neon buzz |
| Lluvia (cyber y lobby cuando llueve de verdad en Zona 18) | 🎧 real (hoy es ruido) | `lluvia-loop.mp3` | rain loop |
| Escaleras al cielo: viento alto | ➕ real | `amb-viento-alto.mp3` | high altitude wind loop |
| Nieve: viento frío | ➕ real | `amb-viento-frio.mp3` | winter wind ambience |
| Cuarto 2D de la Casa | ➕ real | `lluvia-ventana.mp3` (cuando llueve) | rain on window |
| Cielo (Lluvia de Cartas y el Muro) | se queda con lo que tiene | — | — |
| Cacería del 31 | se queda con el latido | — | — |

## 7. Interfaz

| Acción | Ahora | Plan | Archivo | Buscar (inglés) |
|---|---|---|---|---|
| Botones | “clic” cuadrado | 🎧 real | `ui-clic.mp3` | UI click soft |
| Abrir ventana | — | ➕ real | `ui-abre.mp3` | UI pop open |
| Cerrar ventana | — | ➕ real | `ui-cierra.mp3` | UI close |
| Error o “todavía no” | tono grave | 🎧 real | `ui-error.mp3` | UI error soft |
| Letras que se escriben (cartas) | tic | 🎛️ Sfx | — | — |
| Abrir el cofre | arpegio | 🎧 real | `cofre-abre.mp3` | treasure chest open |
| Candado que se abre | arpegio | 🎧 real | `candado.mp3` | unlock padlock |
| Recompensa o logro | arpegio y fanfarria | 🎧 real | `recompensa.mp3` | reward chime / achievement |
| Corazoncitos y cariño a mascotas | dos tonos | 🎛️ Sfx | — | — |
| Comer (mascotas) | dos tonos | 🎧 real | `nom.mp3` | eating crunch cute |
| Papel o carta (cielo) | ruido | 🎧 real | `papel.mp3` | paper rustle |
| Escáner del Oráculo | sierra + bips | 🎛️ Sfx (ya suena bien) | — | — |

## 8. Lo que se queda igual

- Las melodías de música (`happy`, `finale`, latido) se quedan en `Sfx`. Tienen su botón 🎵 aparte.
- Lo que es de caricatura se queda sintetizado y solo se afina:
  - resorte;
  - zap;
  - escaneo.

---

## Cómo quedaría (Paso 3)

- **Archivo:** `js/audio.js`, junto a `Sfx` (no lo quita). Si un archivo no carga, suena el `Sfx` de siempre.
- **Precarga:** al tocar “Jugar”.
- **Sonido 3D:** el volumen baja con la distancia. Aplica al helicóptero, la pickup, los gatos y las puertas.
- **Bucles:** entran y salen con fundido, sin cortes.
  - El ambiente cambia suave al pasar de zona a zona.
- **Variación:** en cada paso o martillazo, tono y volumen cambian un poquito al azar.
- **Menú:**
  - un botón 🔇 para silenciar todo;
  - una barra de volumen;
  - las dos cosas se recuerdan en el teléfono.
- **Tamaño:** unos 60 archivos de entre 10 y 120 KB, más o menos 3 MB en total. Los ambientes son lo más pesado y se cargan hasta que se necesitan.
