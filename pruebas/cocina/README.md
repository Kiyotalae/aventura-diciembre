# La cocina de Tu Aventura de Diciembre

## Entrar y jugar

1. Abre [la casa de prueba](http://localhost:8123/?prueba=casa) con el servidor local activo. Pulsa **Entrar** y elige **Mis casas → Pizzería de la Plaza** amueblada. En la casita original solo hay una mesita al inicio. Los muebles de cocina se pueden añadir desde el editor.
2. Toca una mesa libre y elige **Recetario**. Las existencias de cocina se reponen igual que en las recetas originales. También puedes sacar productos de la refri o del gabinete y ponerlos en una mesa. Toca el alimento para hacer el paso siguiente. Si ya tienes algo en la mano, colócalo primero.
3. Para la pizza, escoge masa, salsa y variedad. Extiende, agrega salsa, queso e ingredientes. Lleva la pizza al horno de la estufa, cierra y enciende. Cuando termine, sácala y ponla cerca de una orilla libre. Elige **Cortar en porciones**. Arrastra para cambiar de ángulo. Prueba **Servir una porción** y siéntate a comer. El microondas admite la porción. La pizza restante se puede poner en su caja y guardar.
4. Para servir bebida, deja el envase en una mesa, destapa y elige **Servir con hielo**. Pulsa **Parar** durante el vertido. Vuelve a tocar el envase para completar el vaso. Cada unidad interna de bebida equivale a 50 ml.
5. Para el pastel, elige cobertura, nombre y velitas. Se puede encender y soplar antes de servir. En los panes el relleno se guarda con la preparación. La versión de pollo ofrece guardar la pasta sobrante.

El modo de prueba utiliza el almacenamiento local de prueba, separado del progreso normal. Los alimentos y las casas pertenecen al navegador y al origen con el que se guardaron. Una prueba abierta en otro dispositivo no traslada los guardados del PC.

## Evidencia visual

Las imágenes son capturas del juego. Para ver la mano con claridad se ocultó la interfaz durante las fotos y se avanzó por la misma acción en intervalos de 10 ms. Las mediciones se hicieron a velocidad normal.

| Antes | Agarre | Contacto |
|---|---|---|
| ![Mano sin utensilio](antes2.jpg) | ![Mango](mango.jpg) | ![Filo sobre la pizza](filo.jpg) |
| Primera porción | Devolución | Ocho porciones |
| ![Separación](separada.jpg) | ![Cuchillo de vuelta](vuelta.jpg) | ![Pizza cortada](terminada.jpg) |

![Recetario](recetario.jpg)

![Prueba de día](mesa-dia.jpg)

![Prueba nocturna](mesa-noche.jpg)

## Cómo repetir en Android

No había un teléfono conectado por ADB. Con un Android conectado por USB y depuración autorizada en este equipo, ejecuta en PowerShell `& "$env:LOCALAPPDATA\Android\Sdk\platform-tools\adb.exe" reverse tcp:8123 tcp:8123` y abre [la prueba con el medidor](http://localhost:8123/?prueba=casa&fps=1) en Chrome del teléfono. El servidor debe estar activo en este PC. Si se ha cerrado, para servir el proyecto desde su carpeta en el equipo usa `python -m http.server 8123 --bind 127.0.0.1` si tienes Python instalado. El medidor aparece únicamente en la prueba con fps=1.

* Espera 10 segundos. Toca el medidor para reiniciar 30 segundos. Repite tres veces en la misma posición, primero en [calidad fija](http://localhost:8123/?prueba=casa&fps=1&calidad=fija) y luego con ajuste automático. [Calidad baja](http://localhost:8123/?prueba=casa&fps=1&calidad=baja) permite comprobar los gestos y la legibilidad con menos píxeles internos.
* Prepara antes una pizza horneada, una olla con verduras y una porción. Gira en torno a la mesa y corta durante los primeros 10 segundos, revuelve en la hornilla entre 10 y 18 y come de 18 a 30. El banco de PC recolocó al personaje al cambiar de estación para no mezclar los tiempos de caminata con los de renderizado. En el teléfono anota si el desplazamiento ocupa parte del intervalo.
* Repite con pizza cortada, fideos con vapor, sushi, dos panes, pastel abierto, paletas y refrescos. Alterna día y noche durante la última parte. Anota también el primer cambio a noche. Repite durante varios minutos para detectar calentamiento. Registra modelo, navegador, resolución interna, calidad, FPS, P95 y cuadros por encima de 100 ms.
* El ajuste automático solo reduce la densidad del lienzo 3D en pantallas táctiles de alta densidad tras tres períodos lentos de 2,4 segundos. Recupera resolución tras seis períodos rápidos. Los controles se dibujan con CSS y se conserva la velocidad de la animación. No se impone un límite de 30 FPS.

![Panes cortados](panes.jpg)

![Pastel abierto](capa.jpg)

## Mediciones en PC

Equipo Windows con Core i7-10510U e Intel UHD Graphics. Chrome 159.0.8154.113 sin ventana, WebGL mediante ANGLE y Direct3D 11, entrada táctil emulada, lienzo de 844 × 390 píxeles a densidad 1, antialias y sombras de 1024 × 1024. El nombre de la GPU se consultó directamente en WebGL. No hay mediciones de hardware Android.

La Pizzería de la Plaza se generó amueblada en un perfil de prueba independiente. Mismos muebles, cámara orbital programada, luz de día y resolución interna para la comparación principal. Calentamiento de 10 s y tres recorridos de 30 s por tanda. Se inició corte en el segundo 0, se revolvió a los 10 y se comió una porción a los 18. La prueba de mesa llena añadió otros nueve alimentos o envases y alternó noche y día en el segundo 18. El banco inicia cada acción desde los datos de la estación para poder repetir el recorrido. Los FPS de cada pasada se calcularon dividiendo el número de fotogramas por el tiempo real, con P95 calculado sobre los intervalos individuales.

| Tanda | FPS de las tres pasadas | P95 por pasada en ms | Cuadros >100 ms | Peor cuadro en ms | Dibujos medios | Triángulos medios | Geometrías / texturas al cierre |
|---|---|---|---:|---:|---:|---:|---:|
| Original | 27.9 · 23.2 · 26.2 | 58.6 · 81.6 · 76.3 | 27 | 406.6 | 403 | 137760 | 866 / 49 |
| Original repetido | 37.0 · 44.8 · 46.2 | 44.0 · 38.9 · 35.5 | 7 | 379.0 | 375 | 131832 | 866 / 49 |
| Cocina actualizada | 56.9 · 54.6 · 57.2 | 26.1 · 27.7 · 24.6 | 0 | 65.8 | 371 | 143669 | 856 / 47 |
| Llena, antes del ajuste de sombras | 52.4 · 51.9 · 50.4 | 26.8 · 32.5 · 32.1 | 2 | 1540.3 | 373 | 157618 | 873 / 48 |
| Llena con el ajuste | 54.9 · 54.9 · 54.4 | 24.4 · 24.0 · 27.0 | 0 | 55.1 | 413 | 166456 | 873 / 48 |

El original se volvió a cargar desde la copia previa en otro perfil del mismo navegador porque el primer resultado dependía mucho de la carga del equipo. No atribuir toda la diferencia de FPS al código. En la tanda original, el peor intervalo empezó a los 16,76 s mientras se revolvía. En la tanda actualizada, fueron 65,8 ms cerca del segundo 10,67. La subida inicial del coste al anochecer coincidió con el cambio de variante de sombras. Al mantener la variante interior, el ensayo aislado pasó de 1507 a 131 ms en el primer cambio. En la última tanda de mesa llena el peor intervalo fue de 55,1 ms. Estas cifras excluyen la carga inicial del juego. En un arranque en frío con cambio de casa también se observó un tirón de unos 1,46 s antes del calentamiento.

| Primera activación | Corte | Revolver | Comer |
|---|---:|---:|---:|
| Original | 2.2 / 28.2 | 7.0 / 63.5 | 5.3 / 26.9 |
| Original repetido | 1.3 / 25.5 | 3.3 / 61.8 | 4.7 / 25.8 |
| Cocina actualizada | 2.1 / 28.8 | 3.1 / 27.6 | 6.5 / 17.4 |
| Llena, antes del ajuste de sombras | 1.0 / 21.0 | 3.7 / 28.8 | 5.3 / 14.0 |
| Llena con el ajuste | 1.2 / 16.3 | 2.4 / 28.3 | 4.7 / 15.3 |

Cada par indica milisegundos de la llamada inicial en JavaScript y duración del intervalo que la contiene. No equivale al tiempo de compilación de cada material. [Datos de las quince pasadas](mediciones.json). En ese archivo, `mean` y `end` contienen dibujos, triángulos, geometrías y texturas, en ese orden. `worst` indica segundo y etapa (0 corte, 1 olla, 2 comer). Los ajustes finales de presentación de los panes y del recetario se revisaron aparte.

## Pruebas funcionales

- En la mesa desplazada 16 cm, girada 24° y escalada por eje (1,17 / 0,98 / 0,92), el mayor error medido entre centro de mano y mango fue inferior a 0,01 mm en las muestras de agarre. Se registraron ocho contactos y ocho porciones. La primera se separó 34 mm al quedar libres ambos bordes. La duplicación desde el editor conservó una pizza en la mesa original y ninguna en la copia.
- Se canceló un corte desde el juego y otro entrando al editor. Ambos conservaron la pizza horneada. Una segunda pulsación durante la acción fue rechazada. En la prueba de 20 cortes con dibujo intermedio, las repeticiones 1, 5, 10, 15 y 20 terminaron con 740 geometrías y 47 texturas, cero tareas, sin cuchillo de acción ni cámara retenida. Al repetir el ensayo en la versión final tras abrir la mesa completa, se mantuvieron 772 geometrías y 48 texturas desde la primera hasta la vigésima repetición. No se instrumentó el número de nodos de audio.
- Se paró una botella de 400 ml a unos 70,11 ml en el vaso. Permanecieron 329,89 ml en la botella. Se comprobó después de cambiar de casa, volver y recargar la página.
- Pruebas aceleradas de estado y movimiento sobre la escena real, separadas del rendimiento. Se recorrieron las tres variantes de fideos, makis, cuatro panes, tres paletas, chocobanano, tres pasteles y tres envases. Se verificó que se consumiera la ración servida. También se probaron pizza con caja, verduras hasta servir sopa, galletas, sándwich, cacao, lavar, enjuagar, sentarse, comer, hornear y recalentar una porción en el microondas. El banco eligió ingredientes y avanzó el reloj por código. Se probó aparte el recetario con ratón y la selección táctil de sushi con aguacate y camarón.
- Se revisaron los datos de las doce casas amuebladas. Todas traen superficies, estufa y refrigerador. Los recorridos completos se hicieron en Pizzería de la Plaza. En el original y en casas vacías, añade los muebles que falten. Falta recorrer manualmente cada distribución, incluidas las que cree el usuario.
- Se comprobó la reducción manual a 658 × 304, el corte completo de ocho porciones y el reinicio del medidor. Falta validar en un teléfono las sesiones largas, el ajuste automático de densidad y los gestos con dedos reales.

## Decisiones visuales

Se utilizó el modelo articulado incluido en el proyecto y geometría generada con Three.js. Se reutiliza la escala física de la comida en muebles escalados. El centro de la mano guía el mango. No hay dedos individuales. La salsa, la masa, la espuma, los hilos de queso y los bocados se representan por etapas y curvas. La caja, el plato y varios utensilios aparecen con la preparación. La parte superior del refrigerador se abre con la puerta principal. El inventario de ingredientes básicos se repone, mientras que las porciones servidas y los líquidos sí se descuentan. Las formas pequeñas usan menos divisiones y el vapor se limita a la proximidad del personaje. El atlas de las dos etiquetas es de 512 × 512 en memoria y el nombre del pastel se dibuja en 256 × 64. No se descargan modelos, imágenes ni sonidos adicionales para cocinar.

## Archivos del juego

Los cambios se compararon con la copia de trabajo local previa a esta intervención, incluidos los archivos que ya estaban sin registrar en Git. Todas las cantidades se expresan en bytes.

| Archivo | Función | Tamaño | Diferencia |
|---|---|---:|---:|
| `js/core.js` | Tiempo real de las acciones y muestreo tras dibujar. | 66115 | +219 |
| `js/roblox.js` | Cintura, hombro, codo y compensación del agarre cerca del cuerpo. | 24913 | +1135 |
| `js/mundo.js` | Estabilidad de sombras al pasar de día a noche en interiores. | 24974 | +160 |
| `js/casa.js` | Instantánea de la estancia durante traslados y existencias de muebles abiertos. | 37859 | +174 |
| `js/casa-acciones.js` | Aproximación, orientación, coordinación de manos y liberación al editar. | 48845 | +1650 |
| `js/casa-usos.js` | Enlaces del menú anterior, recetas, comer sentada, servir y lavar. | 66141 | -5131 |
| `js/casa-vivas.js` | Tabla, mango, hoja, compartimento superior y ranura del congelador. | 52504 | +26 |
| `js/casa-comida.js` | Catálogo, validación de guardados, geometrías ligeras, vuelo, vapor y estados. | 28168 | +349 |
| `js/casa-recetas.js` | Recetario en español, ingredientes, pasos, existencias y conservación de cantidades. | 21862 | +21862 |
| `js/casa-medidor.js` | Diagnóstico opcional y ajuste de resolución con períodos de estabilidad. | 2941 | +2941 |
| `js/casa-gestos.js` | Herramientas, cámara, contactos, tabla y sectores de pizza. | 11145 | +11145 |
| `js/casa-preparar.js` | Gestos para preparar, servir, probar y beber. | 21575 | +21575 |
| `js/casa-platos.js` | Modelos de alimentos y envases, cortes, relleno, etiquetas y nivel de bebida. | 12104 | +12104 |
| `css/casa.css` | Recetario adaptable y panel de rendimiento. | 21834 | +1308 |
| `index.html` | Orden de carga y renovación de las referencias de scripts y estilos. | 12685 | +239 |

Cinco módulos nuevos suman 69627 bytes y el incremento neto del juego es de 69756 bytes sin comprimir. Los iconos vectoriales, las geometrías y el atlas se generan desde el código. La carpeta de pruebas no se carga al jugar. 
