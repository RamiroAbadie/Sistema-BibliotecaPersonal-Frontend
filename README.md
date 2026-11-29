# 📚 Sistema de Biblioteca Personal y Familiar: frontend

Aplicación web para saber **qué libros hay en la casa y en qué biblioteca y estante está cada uno**. Se usa desde el celular o la compu, dentro de la red de la casa y sin login.

El código está en [`mi-biblioteca/`](mi-biblioteca). El backend y el `docker-compose.yml` de todo el sistema están en el repo hermano [Sistema-BibliotecaPersonal-Backend](../Sistema-BibliotecaPersonal-Backend).

---

## 🏠 Qué se puede hacer

- **Buscar** por título, autor, editorial o género (ignora acentos y mayúsculas) y filtrar por biblioteca y género. Cada resultado muestra dónde está: «Ramiro #1 · Estante 2».
- **Ficha del libro**: arriba, *dónde está*, con un dibujo del mueble y el estante marcado («Estante 2 de 6, contando desde abajo»). Debajo, los datos y los otros libros de ese estante. Se puede editar, cambiar de estante o eliminar.
- **Estantes**: cada mueble dibujado con lo que tiene cada estante. Al tocar un estante se va a sus libros. Se pueden crear, renombrar y agrandar bibliotecas.
- **Agregar libro**, desde una foto o a mano, en el mismo flujo:
  1. «Sacar foto» (abre la cámara del celular) o «Elegir una imagen» → vista previa → **Analizar foto**.
  2. Se abre el mismo formulario del alta manual, precargado. Todo es editable. Si la foto dice un nombre parecido a uno que ya existe (o hay dos iguales), se elige cuál es o se marca como nuevo. Los autores o editoriales nuevos piden sus datos ahí mismo.
  3. Se elige la biblioteca y el estante (hay un atajo «Igual que el anterior» para cargar un estante entero) → **Guardar libro**.
  - Analizar o cancelar **no guarda nada**. Si algo falla, lo escrito se mantiene y se explica cómo seguir. El borrador sobrevive a una recarga de la página.
  - **Cargar manualmente** funciona aunque no haya internet (solo hace falta la red de la casa).

## 🎨 Diseño

- Tipografías empaquetadas, sin depender de internet: **Fraunces** para títulos, con carácter de libro, y **Atkinson Hyperlegible Next** para el texto, diseñada para la máxima legibilidad.
- Paleta de papel, tinta y tela de encuadernación, con modo oscuro automático. Contrastes AA o superiores en ambos modos.
- Celular primero: barra inferior con «Agregar» al centro, botones de 44 px como mínimo, campos de 16 px (sin zoom en iOS), barra de guardado fija abajo en el formulario y sin scroll horizontal.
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
| `npm test` | Tests unitarios y de componentes (Vitest + Testing Library): reglas de validación, borrador de la foto, alta por foto y manual con el backend simulado |
| `npm run build` | Build de producción en `dist/` |
| `npm run test:e2e` | Recorridos end-to-end con Playwright, en celular (Pixel 7) y escritorio |

**Los e2e crean datos**: correlos contra un stack aparte con el OpenAI falso, nunca contra tu biblioteca:

```bash
# desde el repo del backend, con un .env de prueba:
COMPOSE_PROJECT_NAME=biblioteca-e2e APP_PORT=8086 DB_HOST_PORT=3318 \
  docker compose -f docker-compose.yml -f docker-compose.openai-mock.yml up -d --build --wait
# desde mi-biblioteca/:
npx playwright install chromium   # la primera vez
E2E_BASE_URL=http://localhost:8086 npm run test:e2e
# al terminar, borrar el stack de prueba y sus datos:
COMPOSE_PROJECT_NAME=biblioteca-e2e docker compose -f docker-compose.yml -f docker-compose.openai-mock.yml down -v
```

### Estructura

```
mi-biblioteca/src/
├── api/          RTK Query (api.js), errores, subida de la foto, catálogos
├── domain/       Lógica pura y testeada: formulario y validación (bookForm.js), texto, ubicaciones, storage
├── components/   AppShell, EntityField (autores/editoriales/géneros), ShelfPicker, BookcaseDiagram, diálogos…
├── views/        Libros (Home), Ficha, Agregar, Editar, Estantes, Biblioteca
├── theme.js      Identidad visual (MUI, modo claro/oscuro)
└── routes.jsx
```

Tecnologías: React 19, Vite, MUI 7, Redux Toolkit (RTK Query para el estado del servidor) y React Router.

## 👨‍👩‍👧 Proyecto familiar
Creado para mantener organizada y accesible la colección de libros de la casa, pensado para que lo use cualquiera de la familia.

## 📝 Licencia
Uso personal y educativo. Sentite libre de adaptarlo para tu familia también.
