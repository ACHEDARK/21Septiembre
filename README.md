# Un pequeño universo

Experiencia de flores amarillas en Three.js y WebGL, sin frameworks. El archivo `proyecto.tex` se conserva como especificación original.

## Abrir

Abre **index.html** para el menú de recuerdos o **flores-amarillas.html** para probar directamente la experiencia original. Ambos funcionan en Chrome, Edge o Firefox.

También puedes usar Live Server de VS Code sobre `index.html`.

## Editar con preview

```sh
npm install
npm run dev
```

Abre http://localhost:8000. Esbuild recompila los módulos al guardar; actualiza el navegador para ver los cambios. Con Live Server se puede usar `npm run watch` para que su recarga automática refleje el bundle actualizado.

```sh
npm run build
npm test
```

Las pruebas de navegador requieren `npx playwright install chromium` la primera vez.

## Sistema visual: cuento ilustrado

Todas las páginas comparten un mismo lenguaje de libro ilustrado: papel con textura, escenas SVG dibujadas en código y en capas con parallax, y los osos como protagonistas en polaroids y recortes.

- `shared/storybook.css`: tipografía (Fraunces SOFT, Nunito y Caveat Brush), escala `--step-*`, paleta por fecha mediante `data-tale` en `<body>` (`menu`, `flores`, `navidad`, `ano-nuevo`, `san-valentin`, `cumpleanos`) y componentes `.sb-*` (botones, tarjeta de papel, cinta, polaroid, sello, nota). Cada página lo carga antes de su propio CSS.
- `src/shared/icons.js`: iconos SVG dibujados a mano. En HTML se escribe `<i data-icon="gift"></i>` y `mountIcons()` lo reemplaza; desde JS se usan `icon(nombre)` y `setIcon(botón, nombre)`. No se usan símbolos de texto (✦ ✿ ♡…) como iconos.
- Ventana de Navidad en arte ASCII animado: `scripts/ascii_window.py` (Python 3 + Pillow) convierte `assets/image copy 7.png` en `src/christmas-ascii-data.js` (carácter, color y tipo de cada celda) y `src/christmas-ascii.js` lo dibuja en un canvas con aparición decodificada, luces que titilan, estrella, fuego y nieve. Para regenerarlo: `py scripts/ascii_window.py` (opcional `--cols 78 --image "assets/..."`). El `.js` generado se versiona, así que Vercel no necesita Python.
- Sorpresas de Navidad (`src/christmas-surprises/`, estilos en `navidad-surprises.css`): 12 secretos registrados en un cuaderno flotante con pistas; el progreso se guarda en `localStorage`. `core.js` (cuaderno, avisos, tarjeta de recuerdo, campanitas sintetizadas), `sky.js` (luna golosa, estrella fugaz, aurora boreal, nombre en estrellas, trineo), `ground.js` (pingüinita, tormenta de copos, luces que tocan *Jingle Bells*, muñeco de nieve, cinco estrellas escondidas, medianoche del 24 en hora de Bogotá), `keyboard.js` (palabras «zoraya», «pinguinita», «nieve», «trineo» y el código Konami). La ventana ASCII escribe mensajes al tocarla. En vista previa local, `/navidad.html?medianoche` simula la cuenta regresiva de 12 segundos.
- Ositos en 3D para dos sorpresas (`src/christmas-surprises/bears3d.js`): la osita vestida de pingüinita (capucha con pico, gorro navideño con lazo, patitas y patines) cruza patinando, gira y saluda; el oso con gorro y bufanda conduce el trineo con su reno de nariz brillante. El modelo `assets/models/ositos-navidad.glb` (≈480 KB, comprimido con Draco; decodificador en `assets/draco/`) se descarga solo la primera vez que se activa la sorpresa y se reutiliza las veces siguientes. Se genera desde `blend/ositos.blend` con Blender 4.2 o superior: `blender -b blend/ositos.blend --python scripts/blender/build_ositos.py -- assets/models/ositos-navidad.glb` (separa los ositos, reduce polígonos, les pone esqueleto y las animaciones `Patinar`, `Saludar`, `Conducir` y `SaludarTrineo`, modela trajes, trineo y reno, y exporta). El `.blend` original no se modifica.
- `shared/preview.html`: muestra de tokens, paletas, componentes e iconos (ábrela con `npm run dev`).
- Ilustraciones por página: `src/menu-art.js` y `src/menu-cover.js` (portada y postales del menú), `src/christmas-art.js` (Navidad), `src/flores-scene.js` y `src/flores-textures.js` (entrada y sprites pintados de la galaxia), `src/experiences/ano-nuevo-art.js` y `ano-nuevo-sky.js` (escena de medianoche y fuegos artificiales), `src/experiences/experience-art.js` (San Valentín y cumpleaños).

## Archivos

- `index.html`: menú de fechas especiales.
- `flores-amarillas.html`: experiencia original de las flores amarillas.
- `navidad.html`, `navidad.css`, `src/experiences/navidad.js`: experiencia navideña, ilustración del árbol, regalos interactivos, deseos y animaciones de nieve.
- `src/config.js`: nombre especial, alias íntimos, partículas, flores, giro, calidad, velocidad, colores, glow, cámara y frecuencia de mensajes.
- `src/galaxy.js`: renderer, cámara, shaders, espiral 3D, parallax, partículas del nombre y explosiones. Las texturas pintadas (girasoles, pétalos, polen, estrellas y cielo de acuarela) están en `src/flores-textures.js`.
- `src/messages.js`: 104 frases para Zoraya y 104 para amistad, con categorías y barajado sin repetir hasta agotar el banco.
- `src/messages.js`: también contiene sorpresas cortas para flores y 25 notas de apoyo para estrellas de colores, con mensajes sobre descanso, salud, estrés, tesis, graduación y orgullo por sus logros.
- `src/audio.js`: ambiente, viento y campanillas sintetizados mediante Web Audio.
- `src/dedication.js`: dedicatoria especial dividida en constelaciones, con tiempos editables y cierre «Hasta más allá del Fin / ZORAYA». Para Zoraya, se abre tanto al encontrar la flor secreta como con «una última cosa»; dura 97 segundos y termina en negro.
- `src/main.js`: secuencias, estado, interacción y transiciones.
- `menu.css`, `menu.js`: estilos e interacción del menú; `style.css`, `script.js`: estilos y bundle de la experiencia original.
- `scripts/dev.mjs`: servidor y compilación continua.
- `tests/experience.spec.js`: comprobaciones funcionales.

## Recorrido

La entrada comienza negra. Zoraya se reconoce sin distinguir mayúsculas y con espacios exteriores normalizados. Su recorrido es pausado, con más polvo estelar y frases de cariño, gratitud y buenos deseos. Los otros nombres reciben un recorrido independiente, más dinámico, con más flores y variantes de pétalos.

La galaxia se forma lentamente; después florece y abre una flor central. Toca flores para leer mensajes, estrellas para recuerdos o buenos deseos, y toca dos veces para liberar partículas. Mueve el cursor o arrastra con el dedo para explorar. El scroll adelanta suavemente la introducción poética. Una flor diminuta esconde una secuencia secreta.

El modo íntimo se activa con `Zoraya`, `Zoraya Estefania Sailema Palate`, `Pinguinita`, `Bubucita`, `Mumilona`, `Enojona`, `Cachetonsita`, `Cacetonsita` o `Comelona`, sin importar mayúsculas ni espacios repetidos. Al tocar una flor aparecen dedicatorias ligeras con esos apodos y pequeñas ocurrencias inspiradas en el chat, siempre usando texto seguro y alegre. Las flores se colocan sobre los brazos de la espiral y giran con su fase orbital para sentirse nacidas del polvo. Las estrellas de color orbitan a distintas velocidades y tienen un área de toque amplia; al tocar una se abre una nota visual con una frase larga de apoyo. Cada color guarda una sorpresa diferente: corazón de partículas, cometa, lluvia dorada o constelación. Escape o la × cierran la nota sin abandonar la galaxia.

«Una última cosa» reúne las partículas en el nombre y abre una despedida de unos 54 segundos: constelación, dispersión, una última flor y negro. Volver permite comenzar de nuevo. Escape vuelve al inicio; flecha derecha revela otra frase; espacio pausa cuando el foco está sobre la página. Los botones funcionan con teclado y los controles reaparecen al mover el puntero, tocar o usar el teclado.

El sonido está apagado inicialmente y solo se habilita con su botón. Pausa detiene animaciones, secuencias, frases y audio. Las pestañas ocultas suspenden la experiencia. El ajuste automático reduce partículas, flores y resolución en pantallas pequeñas; LOW/MEDIUM/HIGH pueden fijarse en la configuración. Se respeta la preferencia del sistema de movimiento reducido. Glow y profundidad se simulan con sprites aditivos y partículas para evitar un postprocesado costoso.

Para publicar, ejecuta `npm run build` y despliega los archivos estáticos de este proyecto en Vercel. No hay backend.

## Colección de fechas especiales

La ruta `/` muestra el menú de recuerdos. La experiencia original se conserva en `/flores-amarillas`; sus contenidos, animaciones y controles siguen en el mismo HTML y código fuente. Navidad tiene una experiencia independiente en `/navidad`, con árbol interactivo, luces, regalos y mensajes. San Valentín (sobre con una carta que se abre) y el cumpleaños (pastel con velas que se soplan) comparten la plantilla `experiencia.html`, con escena y paleta propias según `?celebration=`.

`src/special-dates.js` centraliza el catálogo, las rutas, las fechas anuales y la zona horaria `America/Bogota`. `firstYear` indica desde cuándo aplica cada celebración: se habilita durante su fecha local y vuelve a bloquearse al día siguiente hasta la próxima ocurrencia. El menú refresca las cuentas regresivas cada segundo. Al añadir una fecha, agrega una entrada al catálogo y define su ruta en `vercel.json`; para una experiencia visual propia, crea una página o amplía la plantilla compartida.

## Vista previa de desarrollo

Ejecuta `npm run dev` y abre `http://localhost:8000`. En local, las tarjetas bloqueadas muestran el acceso **Ver vista previa** y las rutas permiten revisar las páginas antes de su fecha. Los despliegues de vista previa de Vercel también habilitan esa revisión y requieren el acceso del equipo. El dominio público conserva el desbloqueo por fecha. No se usa una contraseña en el código porque el repositorio es público y cualquier clave de cliente podría leerse desde los archivos publicados.

La comprobación de las rutas se ejecuta en el navegador y sirve como control de navegación. Este despliegue estático no protege contenido frente a quien inspeccione los archivos descargados o cambie el reloj local. Para un bloqueo real, se debe servir el contenido desde una función de Vercel que valide la fecha en el servidor y no incluir el contenido futuro en los archivos públicos.
