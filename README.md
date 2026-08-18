# Bookplayer → Tarjetas

App web (100% front-end, sin backend) para convertir tus notas de **Bookplayer**, **Kindle (My Clippings.txt)** y **myclippings.io** en tarjetas de estudio organizadas por capítulo/fecha — con modo oscuro, exportación a PDF, y envío de tarjetas al plugin **Spaced Repetition** de Obsidian.

## Archivos

- `index.html` — estructura de la página
- `styles.css` — todos los estilos
- `app.js` — toda la lógica (parsers, render, persistencia, exportación)

## Uso local

Solo abre `index.html` en el navegador. No necesita servidor, build ni dependencias — todo corre en el cliente. Los datos se guardan en `localStorage`, así que persisten entre sesiones en el mismo navegador/dispositivo.

## Publicar con GitHub Pages

1. Sube estos tres archivos a un repositorio.
2. Ve a **Settings → Pages**.
3. En "Source" elige la rama (`main`) y carpeta raíz (`/`).
4. Guarda. Tu app quedará en `https://tu-usuario.github.io/tu-repo/`.

## Instalar como app en iOS

1. Abre la URL en Safari (en iPhone/iPad).
2. Toca el botón de compartir → **Añadir a pantalla de inicio**.
3. Ábrela desde el ícono — funciona en modo standalone, sin la barra de Safari.

## Formatos de notas soportados

- **Bookplayer** — exportación de marcadores `.txt` (detecta capítulos, timestamps y fechas del diario automáticamente).
- **Kindle** — `My Clippings.txt` (separa automáticamente varios libros, deduplica subrayados repetidos).
- **myclippings.io** — `.txt` con formato `Notes: 1) etiqueta` (agrupa por tus propias etiquetas).
- **Notas propias** — crea un libro vacío y escribe tus propias tarjetas sin subir ningún archivo.

## Notas técnicas

- Sin dependencias externas ni CDN — todo el código es vanilla JS/CSS.
- El PDF se genera armando un documento HTML con el mismo diseño de la app y se comparte vía Web Share API (o se muestra para copiar manualmente si el share nativo no está disponible).
- Los diálogos de crear/eliminar usan modales propios (no `prompt()`/`confirm()` nativos), porque esos no funcionan en apps instaladas a pantalla de inicio en iOS.
