# Anaquel

Una biblioteca personal que es un cuarto ilustrado. Los libros que terminaste viven en una estantería de piso a techo, el que estás leyendo queda abierto sobre la mesita junto al sillón, los pendientes se apilan en el piso juntando polvo, los que quieres tener se clavan en un tablero de corcho y los que soltaste van a una caja.

**Pruébala aquí:** https://cataaap24.github.io/anaquel/

![El cuarto de noche, con la lámpara prendida](docs/capturas/cuarto-noche.jpg)

## El cuarto

La ventana muestra el cielo de la hora real: sol y nubes en la mañana, atardecer en la tarde y luna con estrellas en la noche. De día entra un rayo de luz con motas de polvo flotando; de noche el cuarto queda en penumbra y solo alumbran la lámpara de pie y la luz de la estantería. La lámpara se prende y se apaga tocándola, y el reloj de la pared marca la hora de verdad.

![El mismo cuarto en la mañana](docs/capturas/cuarto-manana.jpg)

Al tocar un rincón, la cámara se acerca. En el celular el cuarto se recorre deslizando.

| La estantería | El rincón de lectura |
| --- | --- |
| ![Estantería con buscador y filtros](docs/capturas/estanteria.jpg) | ![Sillón, lámpara, mesita con el libro abierto y la pila de pendientes](docs/capturas/rincon-lectura.jpg) |

## Cada libro se abre

Al tocar un lomo, el libro se abre. A la izquierda va la ficha: estado, calificación con medias estrellas, fechas, progreso, formato, relecturas y préstamo. A la derecha van tu reseña y tus notas y citas como post-its.

![Libro abierto con ficha, reseña y notas](docs/capturas/libro-abierto.jpg)

## ¿Qué leo ahora?

Elige un pendiente al azar o según lo que te provoque: género, extensión, formato o autor. También puede darles más chance a los libros que llevan más tiempo esperando.

![Selector de lectura con ruleta](docs/capturas/que-leo.jpg)

## Mi año

Un resumen anual con la torre de libros leídos, los libros por mes, el género y el autor que más leíste, el libro más largo, el que no pudiste soltar, tus favoritos y una de tus citas.

![Resumen del año](docs/capturas/mi-anio.jpg)

## Cinco cuartos

Rincón nocturno, Biblioteca clásica, Nórdica, Cuaderno y Rosita, con su pared de corazones, el sillón de terciopelo y una guirnalda de lucecitas.

![Cuarto rosita](docs/capturas/cuarto-rosa.jpg)

| Biblioteca clásica | Nórdica | Cuaderno |
| --- | --- | --- |
| ![Tema biblioteca clásica](docs/capturas/tema-clasica.jpg) | ![Tema nórdico](docs/capturas/tema-nordica.jpg) | ![Tema cuaderno](docs/capturas/tema-cuaderno.jpg) |

| En el celular | |
| --- | --- |
| ![Cuarto en el celular](docs/capturas/movil-cuarto.jpg) | ![Estantería en el celular](docs/capturas/movil-estanteria.jpg) |

## Qué más hace

- **Agregar libros** escaneando el código de barras (ISBN) con la cámara, buscando por título o autor, o llenando la ficha a mano. Los datos y la portada salen de Google Books y Open Library, con prioridad a ediciones en español.
- **Lomos**: por defecto toman el color dominante de la portada y el grosor sale del número de páginas. También puedes tomarle una foto al lomo real y ajustarla al marco, o diseñar uno propio con color, material (tela, cuero, papel) y letra.
- **Estados**: leído, leyendo, pendiente, abandonado y lo quiero. Un libro prestado deja un hueco en la estantería con una nota de a quién se lo prestaste.
- **Detalles**: los libros releídos se ven gastados, ebooks y audiolibros aparecen como tablet y casete, la estantería se ordena por color, autor, fecha, calificación, título o grosor con animación, y gana objetos (planta, vela, globo, reloj de arena, gato) a medida que lees.
- **Copia de seguridad** de toda la biblioteca en un archivo JSON.
- **Se instala** como app en el celular o el computador y funciona sin conexión.

## Ponerla a andar en tu computador

Necesitas Node 20 o más reciente.

```bash
npm install
npm run dev
```

Sin una cuenta iniciada, funciona en **modo local** y todo queda guardado en ese navegador. Para escanear códigos desde el celular, la página tiene que abrirse por https.

## Nube (Supabase)

Con una cuenta, la biblioteca se sincroniza entre dispositivos. Se entra con un enlace que llega al correo, sin contraseña.

1. Crea un proyecto en [supabase.com](https://supabase.com) y ejecuta `supabase/migrations/0001_anaquel.sql` en el **SQL Editor**. Crea las tablas `libros` y `notas`, las políticas de seguridad por usuario y el bucket privado `lomos` para las fotos.
2. En **Authentication, URL Configuration**, pon la dirección de la app como Site URL y agrégala a las Redirect URLs (por ejemplo `https://cataaap24.github.io/anaquel/` y `http://localhost:5173/`).
3. Pon la URL del proyecto y la clave publicable en `.env.production` (o en `.env.local` para desarrollo).

La clave publicable es pública por diseño: va dentro del JavaScript que descarga cualquier visitante. Lo que protege los datos son las políticas RLS de la base, que solo dejan a cada usuario leer y escribir sus propios libros.

## Publicación

- **GitHub Pages**: el flujo `.github/workflows/pages.yml` compila y publica en cada push a `main`. En **Settings, Pages**, la fuente debe ser **GitHub Actions**.
- **Vercel**: importa el repositorio; Vercel reconoce Vite y no necesita configuración extra.

## Cómo está hecha

- React 18 con TypeScript y Vite, `motion` para las animaciones y `vite-plugin-pwa` para instalarla y usarla sin conexión.
- La habitación es una escena de 1600 x 1000 unidades dibujada con SVG y CSS. La cámara es un `transform` sobre esa escena: cada rincón es un rectángulo, y se calculan la escala y el desplazamiento para encuadrarlo sin mostrar lo que queda fuera.
- La luz de la noche es una capa en modo `multiply` con huecos en degradado donde alumbran las lámparas, más una capa en modo `screen` para el brillo cálido.
- `src/lib/repo.ts` define una interfaz de almacenamiento con dos implementaciones, IndexedDB (modo local) y Supabase (modo nube). El resto de la app no sabe cuál está usando.
- El escáner usa el `BarcodeDetector` del navegador cuando existe y, si no, la librería ZXing.
- Las fuentes (Literata, Schibsted Grotesk, Caveat, Cormorant Garamond y Gaegu) vienen con la app.

```
src/
  lib/                 tipos, catálogo de libros, colores, orden y filtros, almacenamiento y estado
  components/escena/   Habitacion (cámara y paneles), Estante, Rincon, Escenografia (dibujos)
  components/          Lomo, LibroAbierto, AgregarLibro, Escaner, DisenadorLomo, QueLeo, MiAnio, Ajustes
  styles/              temas, habitación, piezas y vistas
supabase/migrations/   esquema de la base de datos
```

## Licencia

Todos los derechos reservados. El código está publicado para que se pueda ver, no para reutilizarlo. Los detalles están en [LICENSE](LICENSE).
