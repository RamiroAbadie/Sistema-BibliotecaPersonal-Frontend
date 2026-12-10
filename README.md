# 📚 Sistema de Biblioteca Personal y Familiar: frontend

Aplicación web para saber **qué libros hay en la casa, en qué biblioteca y estante está cada uno y quién lo tiene si no está**. Se usa desde el celular o la compu, dentro de la red de la casa, sin contraseñas: cada uno elige su perfil.

El código está en [`mi-biblioteca/`](mi-biblioteca). El backend y el `docker-compose.yml` de todo el sistema están en el repo hermano [Sistema-BibliotecaPersonal-Backend](../Sistema-BibliotecaPersonal-Backend).

---

## 🏠 Qué se puede hacer

- **¿Quién está usando la biblioteca?**: al abrirla se elige un perfil de la casa (los perfiles se cargan en el `.env` del backend, ver «Perfiles de la casa» en su README). La elección dura lo que la pestaña; arriba se ve el perfil activo con «Cambiar de perfil». Un enlace directo a un libro pide el perfil y después lo abre.
- **Buscar** por título, autor, editorial, género o quién lo tiene (ignora acentos y mayúsculas) y filtrar por biblioteca, género y estado («En su estante» / «Fuera del estante»). Cada resultado dice dónde está: «Biblioteca del living · Estante 2», o «Lo está leyendo Luli · Estante habitual: Biblioteca del living, estante 2».
- **Ficha del libro**: el libro dibujado con volumen (tapa, lomo y canto, más grueso cuanto más páginas tiene) y *dónde está*, con el mueble y el estante marcado («Estante 2 de 6, contando desde abajo»). Acciones: **Lo estoy leyendo**, **Fuera del estante** (con quién lo tiene), **Cambiar de estante** y, si está afuera, **Devolver al estante** (al habitual o a otro, que pasa a ser el habitual; si alguien lo estaba leyendo, se puede anotar que lo terminó). **Quién lo leyó**: cada perfil marca «Ya lo leí» y todos ven quiénes lo leyeron (también queda en la actividad). **Comentarios**: lo que la casa dejó escrito sobre el libro, para leer antes de arrancarlo; cada uno edita o borra los suyos, y los que cuentan la trama (spoiler) se ven tapados para quien todavía no lo leyó. Abajo, el historial: «Ramiro movió Rayuela del estante 2 al estante 4».
- **Estantes**: cada mueble dibujado con lo que tiene cada estante. En la vista de un mueble, cada estante muestra sus lomos: tocar uno abre una tarjeta con el libro, dónde está, «Abrir ficha» y «Lo estoy leyendo». Los libros que están afuera dejan su hueco marcado. Debajo de cada estante está la lista en texto, para encontrar todo aunque el estante esté lleno. **Ordenar** cada estante como está en la realidad (de izquierda a derecha; en una mesa o una pila, de abajo hacia arriba), de dos formas: **arrastrando los lomos** en el estante dibujado (con el mouse, o en el celular manteniéndolo apretado y moviéndolo; a la izquierda del sujetalibros queda con lugar, a la derecha sin lugar, y se guarda al soltar; lo que se ve al soltar es lo que queda: si se suelta entre los sin lugar fuera de su puesto por título, toman lugar los que quedaron hasta él, y en una mesa o una pila, toda la pila, así una pila sin orden se ordena moviendo un libro dentro de ella), o con el botón **Ordenar**, que también anda con teclado: se tocan los libros en el orden en que están y se corrige con flechas o tocando uno y después el hueco donde va. Es opcional: los que no tienen lugar se ven al final, por título, después de un sujetalibros. Si los libros están en **tandas**, se deja un espacio entre una y otra (en una mesa o una pila, cada tanda es otra pila): desde la tarjeta del lomo («Espacio a la izquierda / a la derecha»), o con «Dejar un espacio» en Ordenar. El espacio se arrastra como un lomo; tocándolo o llevándolo más allá del sujetalibros, se quita. La ficha dice dónde buscarlo («3.º desde la izquierda, en la 2.ª tanda, entre «Rayuela» y «Ficciones»»), y si tiene su lugar, **Ver el estante** lleva hasta el libro: la fila se desliza hasta él, queda marcado (también en el dibujo del mueble) y los demás se apagan un momento. Un libro afuera conserva su lugar; al cambiar de estante queda sin lugar en el nuevo. Además de bibliotecas hay mesas, cajas y pilas (en el piso, un sillón…), cada una con su dibujo. La forma se arma como es en la realidad: cubos, escalera, estantes partidos, más altos o más anchos, con el color del mueble y, si hace falta, un color y un nombre propios para cada estante.
- **Actividad**: qué libros están fuera del estante y con quién, y lo último que pasó en la casa. Se actualiza sola, y todas las pantallas se ponen al día al volver a la pestaña o recuperar la red.
- **Números**: las estadísticas de toda la biblioteca, que cualquier perfil puede ver.
  - **Lo útil**: libros, páginas, autores, países, géneros y editoriales; la pila de pendientes (lo que nadie leyó y cuánto lleva a 30 páginas por día); qué hay afuera y desde cuándo; los autores, géneros y editoriales con más libros (tocar uno abre sus libros); de qué países son los autores; autoras y autores; el largo de los libros; cómo están ocupados los muebles; y los datos por completar (autores sin país o sin sexo, libros sin páginas, género o editorial).
  - **Lo curioso**: cuánto miden apilados, cuánto pesan y cuánto lleva leerlos (cuentas aproximadas); récords como el Ladrillo y el Folleto, el título más largo y el más corto, el autor fiel, el trotamundos y los géneros por descubrir; el abecedario de los títulos (con qué letras falta un libro); y la lista de deseos.
  - **Números por perfil**: leídos y páginas, veces que sacó un libro para leer, qué tiene ahora, movimientos, deseados y su autor y género favoritos; el podio de lectores, la compatibilidad lectora entre perfiles, el libro más leído de la casa y quién más se mueve. Los deseados todavía se cargan solo por la API.
- **Si dos personas hacen lo mismo a la vez** (sacar el mismo libro, devolverlo dos veces, editar uno que alguien acaba de mover), gana la primera y la otra ve un aviso con quién lo tiene o dónde quedó, y la pantalla se actualiza.
- **Etiquetas QR** (desde la ficha de cada libro o desde Estantes): un sello «ex libris» para pegar en la primera página. Al escanearlo con el celular se abre la ficha del libro.
  - **El sello** es de toda la casa: nombre de la biblioteca, lema («Ex libris»), un logo para el centro del QR (búho, libro, árbol, iniciales…) y la tinta (solo tonos oscuros). También la **dirección que abre el QR**: la que usan desde el celular (`http://IP-de-la-compu:8080`). Queda impresa, así que conviene reservarle a la compu una IP fija en el router.
  - **La hoja para imprimir** se va juntando de a un libro, con «Los que no tienen etiqueta» o con todos los de una biblioteca, desde cualquier dispositivo, y se imprime de una vez: 36, 25 o 16 por hoja A4 según el tamaño (QR de 2,4, 3 o 3,8 cm). Imprimir en **tamaño real (100 %)**. «Ya las imprimí» las marca y vacía la hoja.
  - **Primero, que se lea**: corrección de errores máxima (H), el logo en un hueco central chico que no tapa ningún patrón del QR (si no entra, va sin logo), tinta oscura sobre blanco, margen blanco de 4 módulos y una dirección corta (`/l/12`). Los tests leen los QR con un decodificador real: con el logo encima, con un rayón y tal como salen en la impresión.
- **Agregar libro**, desde una foto o a mano, en el mismo flujo:
  1. «Sacar foto» (abre la cámara del celular) o «Elegir imágenes» → vista previa → **Analizar foto**.
  2. Se abre el mismo formulario del alta manual, precargado. Todo es editable. Si la foto dice un nombre parecido a uno que ya existe (o hay dos iguales), se elige cuál es o se marca como nuevo. Los autores o editoriales nuevos piden sus datos ahí mismo.
  3. Se elige la biblioteca y el estante (hay un atajo «Igual que el anterior» para cargar un estante entero) → **Guardar libro**.
  - **Varios libros seguidos**: elegí varias imágenes a la vez, o después de cada foto tocá **Analizar y sacar otra**. Las fotos se suben a la cola del servidor, que las analiza varias a la vez (cada una con la misma calidad que una foto sola). Van apareciendo en «Fotos analizadas recientemente»: primero las que faltan revisar, en el orden en que se subieron. Al guardar una, si quedan otras, la app vuelve a la lista para seguir con la próxima. Las ya cargadas quedan aparte, y las que no se pudieron analizar se reintentan sin volver a subirlas.
  - Analizar o cancelar **no guarda nada**. Si algo falla, lo escrito se mantiene y se explica cómo seguir. El borrador sobrevive a una recarga de la página.
  - **Cargar manualmente** funciona aunque no haya internet (solo hace falta la red de la casa).

## 🎨 Diseño

- Tipografías empaquetadas, sin depender de internet: **Fraunces** para títulos, con carácter de libro, y **Atkinson Hyperlegible Next** para el texto, diseñada para la máxima legibilidad.
- Paleta de papel, tinta y tela de encuadernación, con modo oscuro automático. Contrastes AA o superiores en ambos modos.
- Celular primero: barra inferior con «Agregar» al centro, botones de 44 px como mínimo, campos de 16 px (sin zoom en iOS), barra de guardado fija abajo en el formulario y sin scroll horizontal.
- Volumen hecho con CSS (sin imágenes ni librerías 3D): el libro de la ficha, los lomos con luz y sombra, el fondo de estantería del selector de perfiles. Las transiciones son cortas y no bloquean nada. Con «reducir movimiento» del sistema no se anima nada.
- Accesible: enlace «Saltar al contenido», foco visible, radios nativos para elegir el estante, errores por campo con un resumen que enlaza a cada uno, y estados de carga, vacío y error en todas las pantallas.

---

## 🚀 Usarla

La forma recomendada es con Docker, desde el repo del backend:

```bash
cd ../Sistema-BibliotecaPersonal-Backend
cp .env.example .env      # completar contraseñas (y OPENAI_API_KEY para la foto)
docker compose up --build
```

- En la compu: **http://localhost:8080**
- En el celular (mismo Wi-Fi): **http://IP-de-la-compu:8080**. La IP se ve con `hostname -I` en Linux o `ipconfig` en Windows; los detalles y el tema del firewall están en el README del backend.

nginx sirve la app y hace de proxy de `/api` al backend (mismo origen, sin CORS). Recargar cualquier ruta (`/libros/12`, `/estantes/3`) funciona.

La **clave de OpenAI** para la carga por foto se configura en el `.env` del backend (`OPENAI_API_KEY`, `OPENAI_MODEL`). El frontend nunca la ve. Sin clave, la opción de foto aparece deshabilitada con una explicación.

## 🧑‍💻 Desarrollo

Requiere Node 22 o superior (ver `.nvmrc`).

```bash
cd mi-biblioteca
npm install
npm run dev               # http://localhost:5173, también accesible desde la red (--host)
```

En desarrollo, Vite hace de proxy de `/api` a `http://localhost:8080`. Para usar otro backend: `VITE_API_PROXY=http://192.168.0.20:8080 npm run dev`.

| Comando | Qué hace |
|---|---|
| `npm run lint` | ESLint |
| `npm test` | Tests unitarios y de componentes (Vitest + Testing Library): reglas de validación, textos de estado e historial, borrador de la foto, alta por foto y manual, selector de perfiles (enlace directo, sin perfiles, perfil borrado, cambio de perfil) y ficha (quién lo tiene, devolución, conflicto, quién lo leyó y comentarios con spoilers) con el backend simulado |
| `npm run build` | Build de producción en `dist/` |
| `npm run test:e2e` | Recorridos end-to-end con Playwright, en celular (Pixel 7) y escritorio |

**Los e2e crean datos**: correlos contra un stack aparte y vacío, con el OpenAI falso y cuatro perfiles de prueba, nunca contra tu biblioteca:

```bash
# desde el repo del backend, con un .env de prueba:
PERFILES=Ramiro,Luli,Alejandro,Teresa COMPOSE_PROJECT_NAME=biblioteca-e2e APP_PORT=8086 DB_HOST_PORT=3318 \
  docker compose -f docker-compose.yml -f docker-compose.openai-mock.yml up -d --build --wait
# desde mi-biblioteca/:
npx playwright install chromium   # la primera vez
E2E_BASE_URL=http://localhost:8086 E2E_DB_CONTAINER=biblioteca-e2e-db-1 npm run test:e2e
# capturas para revisar: test-results/screenshots/
# al terminar, borrar el stack de prueba y sus datos:
COMPOSE_PROJECT_NAME=biblioteca-e2e docker compose -f docker-compose.yml -f docker-compose.openai-mock.yml down -v
```

`e2e/recorridos.spec.js` cubre las cargas por foto y manual, la búsqueda, mover y la navegación. `e2e/familia.spec.js` cubre el selector y el recorrido con perfiles en navegadores separados: Ramiro mueve, Luli lo saca desde el lomo, Alejandro lo busca y ve el historial, Teresa lo devuelve. Luli lo termina y deja comentarios (uno con spoiler) y Ramiro los lee antes de empezarlo. También la devolución a otro estante, dos salidas simultáneas, un estante lleno, una ficha sin páginas (necesita `E2E_DB_CONTAINER`) y el modo de movimiento reducido. Los recorridos esperan una base vacía: antes de repetirlos, hacé `down -v` y volvé a levantar el stack.

### Estructura

```
mi-biblioteca/src/
├── api/          RTK Query (api.js, con el header X-Perfil-Id), operaciones sin duplicados (useOperacion), perfil, errores, foto
├── domain/       Lógica pura y testeada: formulario y validación (bookForm.js), estado y eventos (estado.js), estadísticas y equivalencias (estadisticas.js), lomos, texto, storage
├── components/   AppShell, RequirePerfil, ProfileAvatar, Book3D, ShelfRow, BookcaseDiagram, BookHistory, Graficos (barras, anillo, abecedario), diálogos (mover, sacar, devolver)…
├── views/        Perfiles, Libros (Home), Ficha, Agregar, Editar, Estantes, Biblioteca, Actividad, Números
├── sesion.js     Perfil activo (sessionStorage)
├── theme.js      Identidad visual (MUI, modo claro/oscuro)
└── routes.jsx
```

Tecnologías: React 19, Vite, MUI 7, Redux Toolkit (RTK Query para el estado del servidor) y React Router.

## 👨‍👩‍👧 Proyecto familiar
Creado para mantener organizada y accesible la colección de libros de la casa, pensado para que lo use cualquiera de la familia.

## 📝 Licencia
Uso personal y educativo. Sentite libre de adaptarlo para tu familia también.
