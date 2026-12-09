# Lo nuestro

Una página personal para guardar fotos y recuerdos de pareja.

## Probar localmente

Requiere Node.js. Para usar Live Server, primero ejecuta `npm run build`; eso prepara los JPG y el catálogo en `assets/photos/`. Luego abre `index.html` con Live Server y recarga. También puedes usar `npm start` y abrir `http://127.0.0.1:4173`. Esa dirección solo es accesible desde esta computadora.

## Fotos

Agrega imágenes en `assets/photos/`. Se admiten JPG, PNG, WebP, AVIF y GIF. Los HEIC se convierten a JPG durante la compilación; los originales no se modifican. El sitio genera el índice automáticamente, escoge tres fotos al azar para la portada y muestra el álbum completo en el catálogo.

Si agregas fotos mientras el servidor local está encendido, detenlo con `Ctrl+C` y vuelve a ejecutar `npm start` para reconstruir el álbum. Después recarga la página.

## Publicar en GitHub Pages

El flujo de GitHub Actions publica automáticamente cada cambio enviado a la rama `main`. En GitHub, abre **Settings > Pages** y selecciona **GitHub Actions** como origen de publicación. Después de subir el proyecto, revisa la pestaña **Actions** para confirmar que terminó el despliegue; GitHub mostrará allí la dirección de la página.

Para agregar más fotos, copia los archivos a `assets/photos/` y sube los cambios a `main`. Las imágenes se incluirán en el siguiente despliegue sin editar el código.

Las fotos publicadas en GitHub Pages son accesibles públicamente; evita subir imágenes privadas o sensibles.