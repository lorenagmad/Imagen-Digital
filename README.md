# Imagen digital · Juegos de la asignatura

Tres juegos y un laboratorio de fórmulas para repasar los temas de la asignatura:

| Carpeta | Contenido |
|---|---|
| `pixel-pimienta/` | **Píxel & Pimienta** · Tema 1: información digital, binario, hexadecimal, profundidad de color, peso de las imágenes y transmisión. |
| `graficas-toner/` | **Gráficas Tóner** · Tema 2: resolución, de píxeles a centímetros, modelos de color, formatos e imágenes vectoriales. |
| `sin-filtro/` | **Sin Filtro** · Tema 3: remuestreo, interpolación, histograma, imagen publicitaria, colores corporativos, derechos y proporciones. |
| `formulas/` | **Laboratorio de fórmulas**: fórmulas y unidades explicadas y calculables paso a paso, con escalera de unidades. |

La página principal (`index.html`) enlaza a los cuatro.

## Mis partidas: un solo archivo

- La primera vez, el alumno se identifica con su nombre y correo de la UCA y acepta el registro de actividad. Se hace una sola vez para todas las páginas.
- Sus partidas y sus acciones (registro xAPI) se guardan en el navegador.
- En **Mis partidas** (página principal, juegos y laboratorio) descarga **un único archivo** que sirve para dos cosas:
  - **Entregarlo** al profesorado, por correo o en la tarea del Campus Virtual.
  - **Seguir en otro ordenador**: allí pulsa **Cargar partidas** y recupera el progreso de los tres juegos y todo su registro.
- Cada alumno tiene un código anónimo (PF-…) para analizar o publicar resultados sin datos identificativos.

## Envío al LRS de INDESS

`xapi.js` (en la raíz) envía una copia **anónima** de cada acción al LRS de INDESS (`https://intraindess.uca.es/xapi-juego/`), con el perfil xAPI-SG:

- El módulo `XA` de cada página carga `xapi.js` por su cuenta; no hay que añadir nada al HTML.
- Solo se envía si el alumno se ha identificado y ha aceptado el registro.
- El jugador va como su código anónimo `PF-XXXXXX`: nunca se envían nombre ni correo. Cada traza lleva la misma id y hora que la del archivo de Mis partidas, para poder cruzarlas.
- Si el LRS no responde, el juego sigue igual y la acción queda en el archivo del alumno.
- La clave y el secreto del LRS están en `xapi.js` y son visibles en el repositorio público.

## Publicar en GitHub Pages

1. Sube a la raíz del repositorio el contenido de esta carpeta tal cual, con sus subcarpetas: `index.html`, `README.md`, `xapi.js`, `.nojekyll`, `pixel-pimienta/`, `graficas-toner/`, `sin-filtro/` y `formulas/`.
2. En **Settings › Pages**, elige **Deploy from a branch**, rama **main**, carpeta **/ (root)**.
3. Abre `https://TU-USUARIO.github.io/NOMBRE-DEL-REPOSITORIO/`.

## Créditos

Diseño didáctico: profesorado de la asignatura (Universidad de Cádiz). Programación generada con la ayuda de Claude (Anthropic).
