import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Provider } from "react-redux";
import { MemoryRouter } from "react-router-dom";
import { ThemeProvider } from "@mui/material";
import { makeStore } from "../store";
import { theme } from "../theme";
import AppRoutes from "../routes";

// ── Backend falso ────────────────────────────────────────────────────────────

const BIBLIOTECAS = [{
  idBiblioteca: 1, nombre: "Ramiro #1", orden: 1, cantidadLibros: 0,
  estantes: [1, 2, 3].map((n) => ({ idUbicacion: 110 + n, estante: n, cantidadLibros: 0 })),
}];
const CATALOGOS = {
  "/api/autores": [{ idAutor: 1, nombre: "Gabriel García Márquez", pais: "Colombia", sexo: "M" }],
  "/api/editoriales": [
    { idEditorial: 7, nombre: "Editorial Sudamericana", pais: "Argentina" },
    { idEditorial: 8, nombre: "Sudamericana Juvenil", pais: "Argentina" },
  ],
  "/api/generos": [{ idGenero: 5, descripcion: "Novela" }],
  "/api/paises": [{ idPais: 1, nombre: "Argentina" }, { idPais: 2, nombre: "Colombia" }],
  "/api/bibliotecas": BIBLIOTECAS,
  "/api/libros": [],
  "/api/config": { analisisFotoDisponible: true, fotoMaxBytes: 8388608, historialFotos: 10 },
  "/api/libros/analisis-foto": { enCurso: 0, analisis: [] },
  "/api/perfiles": [{ idUsuario: 3, nombre: "Luli", avatar: "luna", orden: 1 }],
};
const LULI = { idUsuario: 3, nombre: "Luli", avatar: "luna" };
const BORRADOR = {
  titulo: "Cien anios de soledad", paginas: 471, paginasFuente: "INTERNET",
  autores: [
    { nombreDetectado: "GABRIEL GARCIA MARQUEZ", exacta: true, candidatos: [{ id: 1, nombre: "Gabriel García Márquez" }] },
    { nombreDetectado: "Ana Coautora", exacta: false, candidatos: [] },
  ],
  editoriales: [{ nombreDetectado: "Sudamericana", exacta: false, candidatos: [{ id: 7, nombre: "Editorial Sudamericana" }, { id: 8, nombre: "Sudamericana Juvenil" }] }],
  generosSugeridos: [{ nombreDetectado: "Novela", exacta: true, candidatos: [{ id: 5, nombre: "Novela" }] }],
  advertencias: [],
};

let posts;
let respuestaGuardado;
let respuestaAnalisis;
let analisisPedidos; // [{ forzar }] por cada POST de análisis
let borrados;
let perfilesEnviados; // header X-Perfil-Id de cada alta
let encoladas; // nombre de archivo de cada foto sumada a la cola
let respuestaCola;
let reintentos;

function json(status, body) {
  return new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });
}

beforeEach(() => {
  posts = [];
  analisisPedidos = [];
  borrados = [];
  perfilesEnviados = [];
  encoladas = [];
  reintentos = [];
  respuestaCola = () => json(202, { estado: "EN_COLA", analisisId: null });
  CATALOGOS["/api/libros/analisis-foto"] = { enCurso: 0, analisis: [] };
  respuestaGuardado = () => json(201, { idLibro: 99, titulo: "Cien años de soledad", autores: [], editoriales: [], generos: [], ubicacion: { idUbicacion: 112, estante: 2, idBiblioteca: 1, biblioteca: "Ramiro #1" } });
  respuestaAnalisis = () => json(200, BORRADOR);
  sessionStorage.clear();
  localStorage.clear();
  globalThis.URL.createObjectURL = vi.fn(() => "blob:foto");
  globalThis.URL.revokeObjectURL = vi.fn();
  globalThis.fetch = vi.fn(async (input, init) => {
    const req = input instanceof Request ? input : new Request(input, init);
    const path = new URL(req.url).pathname;
    if (req.method === "GET" && path in CATALOGOS) return json(200, CATALOGOS[path]);
    if (req.method === "POST" && path === "/api/libros/analisis-foto") {
      analisisPedidos.push({ forzar: new URL(req.url).searchParams.get("forzar") === "true" });
      // Como fetch real: cancelar rechaza con AbortError
      const signal = init?.signal;
      if (!signal) return respuestaAnalisis();
      return Promise.race([respuestaAnalisis(), new Promise((_, rej) => {
        signal.addEventListener("abort", () => rej(new DOMException("Cancelado", "AbortError")));
      })]);
    }
    if (req.method === "POST" && path === "/api/libros/analisis-foto/cola") {
      encoladas.push(init.body.get("foto").name);
      return respuestaCola(encoladas.length);
    }
    if (req.method === "POST" && path.startsWith("/api/libros/analisis-foto/fallidos/")) {
      reintentos.push(path);
      return json(202, { estado: "EN_COLA", analisisId: null });
    }
    if (req.method === "GET" && path === "/api/libros/analisis-foto/3") return json(200, { ...BORRADOR, analisisId: 3, reutilizado: true });
    if (req.method === "GET" && path === "/api/libros/analisis-foto/3/foto") {
      return new Response(new Uint8Array([0xff, 0xd8, 0xff, 0xe0]), { status: 200, headers: { "Content-Type": "image/jpeg" } });
    }
    if (req.method === "DELETE" && path.startsWith("/api/libros/analisis-foto/")) {
      borrados.push(path);
      CATALOGOS["/api/libros/analisis-foto"] = { enCurso: 0, analisis: [] };
      return new Response(null, { status: 204 });
    }
    if (req.method === "POST" && path === "/api/libros") {
      posts.push(await req.json());
      perfilesEnviados.push(req.headers.get("X-Perfil-Id"));
      return respuestaGuardado();
    }
    return json(404, { status: 404, code: "NO_ENCONTRADO", message: "No encontrado" });
  });
  window.scrollTo = vi.fn();
  Element.prototype.scrollIntoView = vi.fn();
});

afterEach(() => vi.restoreAllMocks());

function renderApp(path = "/agregar", perfil = LULI) {
  const store = makeStore({ sesion: { perfil, aviso: null } });
  return render(
    <Provider store={store}>
      <ThemeProvider theme={theme}>
        <MemoryRouter initialEntries={[path]}>
          <AppRoutes />
        </MemoryRouter>
      </ThemeProvider>
    </Provider>,
  );
}

const foto = () => new File([new Uint8Array([0xff, 0xd8, 0xff, 0xe0])], "tapa.jpg", { type: "image/jpeg" });

async function elegirUbicacion(user) {
  await user.click(screen.getByRole("radio", { name: /Ramiro #1/ }));
  await user.click(screen.getByRole("radio", { name: /Estante 2/ }));
}

describe("Alta desde foto", () => {
  it("analizar no guarda; se corrige, se resuelve lo ambiguo y se guarda una sola vez con los valores corregidos", async () => {
    const user = userEvent.setup();
    renderApp();

    const elegir = await screen.findByRole("button", { name: "Elegir imágenes" });
    await waitFor(() => expect(elegir).toBeEnabled());
    await user.upload(screen.getByTestId("input-galeria"), foto());
    expect(screen.getByRole("img", { name: /Vista previa/ })).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Analizar foto" }));
    await screen.findByText("Revisá lo que leímos de la foto");
    expect(posts).toHaveLength(0); // analizar no crea nada

    // Precargado y editable
    const titulo = screen.getByLabelText(/Título/);
    expect(titulo).toHaveValue("Cien anios de soledad");
    await user.clear(titulo);
    await user.type(titulo, "Cien años de soledad");
    expect(screen.getByLabelText(/Páginas/)).toHaveValue("471");
    expect(screen.getByText(/Buscada en internet/)).toBeInTheDocument();

    // Guardar sin resolver: errores por campo, nada enviado
    await user.click(screen.getByRole("button", { name: "Guardar libro" }));
    const resumen = await screen.findByRole("alert");
    expect(within(resumen).getByText(/Revisá estos datos/)).toBeInTheDocument();
    expect(screen.getByText("Elegí el sexo de «Ana Coautora»")).toBeInTheDocument();
    expect(screen.getAllByText(/Elegí cuál es «Sudamericana»/).length).toBeGreaterThan(0);
    expect(screen.getAllByText("Elegí en qué biblioteca y estante va el libro").length).toBeGreaterThan(0);
    expect(posts).toHaveLength(0);

    // Resolver editorial ambigua, completar autora nueva y ubicación (el género ya vino cargado)
    await user.click(screen.getByRole("radio", { name: /Sudamericana Juvenil/ }));
    await user.click(screen.getByRole("radio", { name: "Femenino" }));
    await user.type(screen.getByRole("combobox", { name: "País" }), "Uruguay");
    await elegirUbicacion(user);

    // Doble toque en Guardar: un solo POST
    const guardar = screen.getByRole("button", { name: "Guardar libro" });
    await user.dblClick(guardar);
    await waitFor(() => expect(posts).toHaveLength(1));
    // El alta va a nombre del perfil elegido
    expect(perfilesEnviados).toEqual(["3"]);

    expect(posts[0]).toEqual({
      titulo: "Cien años de soledad",
      paginas: 471,
      ubicacionId: 112,
      autores: [{ idAutor: 1 }, { nombre: "Ana Coautora", sexo: "F", paisNombre: "Uruguay" }],
      sinAutor: false,
      editoriales: [{ idEditorial: 8 }],
      generos: [{ idGenero: 5 }],
      clientRequestId: expect.stringMatching(/^[0-9a-f-]{36}$/),
    });
  });

  it("autora y editorial nuevas llegan con el sexo y el país buscados", async () => {
    respuestaAnalisis = () => json(200, {
      ...BORRADOR,
      autores: [{ nombreDetectado: "Isabel Allende", exacta: false, candidatos: [], sexo: "F", pais: "Chile" }],
      editoriales: [{ nombreDetectado: "Sudamericana", exacta: false, candidatos: [], sexo: null, pais: "Argentina" }],
    });
    const user = userEvent.setup();
    renderApp();
    await waitFor(() => expect(screen.getByRole("button", { name: "Elegir imágenes" })).toBeEnabled());
    await user.upload(screen.getByTestId("input-galeria"), foto());
    await user.click(screen.getByRole("button", { name: "Analizar foto" }));
    await screen.findByText("Revisá lo que leímos de la foto");

    expect(screen.getByRole("radio", { name: "Femenino" })).toBeChecked();
    const paises = screen.getAllByRole("combobox", { name: "País" });
    expect(paises.map((p) => p.value)).toEqual(["Chile", "Argentina"]);
  });

  it("libro sin autor reconocido por la IA: queda marcado y se guarda sin autores", async () => {
    respuestaAnalisis = () => json(200, {
      ...BORRADOR,
      titulo: "Constitución de la Nación Argentina",
      autores: [],
      sinAutor: true,
      editoriales: [{ nombreDetectado: "Editorial Sudamericana", exacta: true, candidatos: [{ id: 7, nombre: "Editorial Sudamericana" }] }],
    });
    const user = userEvent.setup();
    renderApp();
    await waitFor(() => expect(screen.getByRole("button", { name: "Elegir imágenes" })).toBeEnabled());
    await user.upload(screen.getByTestId("input-galeria"), foto());
    await user.click(screen.getByRole("button", { name: "Analizar foto" }));
    await screen.findByText("Revisá lo que leímos de la foto");

    const sinAutor = screen.getByRole("checkbox", { name: /Sin autor/ });
    expect(sinAutor).toBeChecked();
    expect(screen.getByText("La IA lo identificó como un libro sin autor: revisalo.")).toBeInTheDocument();
    expect(screen.getByRole("combobox", { name: "Autores" })).toBeDisabled();

    await elegirUbicacion(user);
    await user.click(screen.getByRole("button", { name: "Guardar libro" }));
    await waitFor(() => expect(posts).toHaveLength(1));
    expect(posts[0]).toMatchObject({ titulo: "Constitución de la Nación Argentina", autores: [], sinAutor: true });
  });

  it("si la IA no encontró autores no marca «Sin autor»: hay que decidirlo", async () => {
    respuestaAnalisis = () => json(200, { ...BORRADOR, autores: [], sinAutor: false });
    const user = userEvent.setup();
    renderApp();
    await waitFor(() => expect(screen.getByRole("button", { name: "Elegir imágenes" })).toBeEnabled());
    await user.upload(screen.getByTestId("input-galeria"), foto());
    await user.click(screen.getByRole("button", { name: "Analizar foto" }));
    await screen.findByText("Revisá lo que leímos de la foto");

    expect(screen.getByRole("checkbox", { name: /Sin autor/ })).not.toBeChecked();
    await user.click(screen.getByRole("button", { name: "Guardar libro" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Agregá al menos un autor o marcá el libro como sin autor");
    expect(posts).toHaveLength(0);
  });

  it("si OpenAI falla se muestra cómo seguir y la carga manual funciona", async () => {
    respuestaAnalisis = () => json(503, { status: 503, code: "IA_SIN_CONEXION", message: "El servidor no pudo conectarse con OpenAI." });
    const user = userEvent.setup();
    renderApp();
    await waitFor(() => expect(screen.getByRole("button", { name: "Elegir imágenes" })).toBeEnabled());
    await user.upload(screen.getByTestId("input-galeria"), foto());
    await user.click(screen.getByRole("button", { name: "Analizar foto" }));

    const alerta = await screen.findByRole("alert");
    expect(alerta).toHaveTextContent("El servidor no pudo conectarse con OpenAI.");
    await user.click(within(alerta).getByRole("button", { name: "Cargar manualmente" }));
    expect(await screen.findByLabelText(/Título/)).toHaveValue("");
    expect(screen.getByRole("button", { name: "Ver la foto" })).toBeInTheDocument(); // la foto queda como referencia
    expect(posts).toHaveLength(0);
  });

  it("sin clave configurada, la foto se deshabilita y se explica", async () => {
    CATALOGOS["/api/config"] = { analisisFotoDisponible: false, fotoMaxBytes: 1 };
    try {
      renderApp();
      expect(await screen.findByText(/no está configurada en el servidor/)).toBeInTheDocument();
      expect(screen.getByRole("button", { name: "Sacar foto" })).toBeDisabled();
      expect(screen.getByRole("button", { name: /Cargar manualmente/ })).toBeEnabled();
    } finally {
      CATALOGOS["/api/config"] = { analisisFotoDisponible: true, fotoMaxBytes: 8388608, historialFotos: 10 };
    }
  });
});

describe("Historial de fotos analizadas", () => {
  const RECIENTE = { id: 3, titulo: "Cien anios de soledad", autores: ["GABRIEL GARCIA MARQUEZ"], sinAutor: false, fecha: new Date().toISOString() };

  it("retomar una foto analizada no vuelve a consultar a la IA y se puede volver a analizar a propósito", async () => {
    CATALOGOS["/api/libros/analisis-foto"] = { enCurso: 0, analisis: [RECIENTE] };
    const user = userEvent.setup();
    renderApp();

    const item = await screen.findByRole("button", { name: /^Cien anios de soledad/ });
    expect(item).toHaveTextContent("GABRIEL GARCIA MARQUEZ · recién");
    await waitFor(() => expect(item).toBeEnabled());
    await user.click(item);

    await screen.findByText("Revisá lo que leímos de la foto");
    expect(screen.getByLabelText(/Título/)).toHaveValue("Cien anios de soledad");
    expect(screen.getByText(/ya estaba analizada/)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Ver la foto" })).toBeInTheDocument();
    expect(analisisPedidos).toHaveLength(0);

    // Volver a analizar: descarga la foto guardada y la manda con forzar
    respuestaAnalisis = () => json(200, { ...BORRADOR, titulo: "Cien años de soledad", analisisId: 3, reutilizado: false });
    await user.click(screen.getByRole("button", { name: "Volver a analizar" }));
    await waitFor(() => expect(screen.getByLabelText(/Título/)).toHaveValue("Cien años de soledad"));
    expect(analisisPedidos).toEqual([{ forzar: true }]);
    expect(screen.queryByText(/ya estaba analizada/)).not.toBeInTheDocument();
    expect(posts).toHaveLength(0);
  });

  it("se busca en las fotos recientes por título o autor sin consultar al servidor", async () => {
    CATALOGOS["/api/libros/analisis-foto"] = {
      enCurso: 0,
      analisis: [
        RECIENTE,
        { id: 4, titulo: "Bernini", autores: ["Maurizio Fagiolo dell’Arco"], sinAutor: false, fecha: RECIENTE.fecha },
        { id: 5, titulo: "Constitución Nacional", autores: [], sinAutor: true, fecha: RECIENTE.fecha },
      ],
    };
    const user = userEvent.setup();
    renderApp();
    const buscar = await screen.findByRole("searchbox", { name: "Buscar por título o autor" });
    await screen.findByRole("button", { name: /^Bernini/ });
    const pedidosAntes = globalThis.fetch.mock.calls.length;

    await user.type(buscar, "garcia");      // por autor, sin acentos ni mayúsculas
    expect(screen.getByRole("button", { name: /^Cien anios de soledad/ })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /^Bernini/ })).not.toBeInTheDocument();

    await user.clear(buscar);
    await user.type(buscar, "constitucion"); // por título
    expect(screen.getByRole("button", { name: /^Constitución Nacional/ })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /^Cien anios/ })).not.toBeInTheDocument();

    await user.clear(buscar);
    await user.type(buscar, "zzz");
    expect(screen.getByText("Ninguna foto reciente coincide con «zzz».")).toBeInTheDocument();
    expect(globalThis.fetch.mock.calls.length).toBe(pedidosAntes);
  });

  it("quitar una foto del historial pide confirmación", async () => {
    CATALOGOS["/api/libros/analisis-foto"] = { enCurso: 0, analisis: [RECIENTE] };
    const user = userEvent.setup();
    renderApp();
    const quitar = await screen.findByRole("button", { name: "Quitar «Cien anios de soledad» del historial" });

    // Cancelar no borra nada
    await user.click(quitar);
    let dialogo = await screen.findByRole("dialog", { name: "¿Quitar esta foto del historial?" });
    await user.click(within(dialogo).getByRole("button", { name: /Cancelar|Volver/ }));
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
    expect(borrados).toEqual([]);

    await user.click(quitar);
    dialogo = await screen.findByRole("dialog", { name: "¿Quitar esta foto del historial?" });
    await user.click(within(dialogo).getByRole("button", { name: "Quitar" }));
    await waitFor(() => expect(borrados).toEqual(["/api/libros/analisis-foto/3"]));
    await waitFor(() => expect(screen.queryByText("Fotos analizadas recientemente")).not.toBeInTheDocument());
  });

  it("un análisis que el servidor sigue terminando aparece solo en la lista", async () => {
    CATALOGOS["/api/libros/analisis-foto"] = { enCurso: 1, analisis: [] };
    renderApp();
    expect(await screen.findByText(/Terminando un análisis/)).toBeInTheDocument();

    // El servidor termina: la lista se actualiza sin salir de la pantalla
    CATALOGOS["/api/libros/analisis-foto"] = { enCurso: 0, analisis: [RECIENTE] };
    expect(await screen.findByRole("button", { name: /^Cien anios de soledad/ }, { timeout: 5000 })).toBeInTheDocument();
    expect(screen.queryByText(/Terminando un análisis/)).not.toBeInTheDocument();
  });

  it("reintentar después de cancelar manda la misma foto ya preparada", async () => {
    let liberar;
    respuestaAnalisis = () => new Promise((res) => { liberar = () => res(json(200, BORRADOR)); });
    // prepararFoto usa createImageBitmap: si falla, manda la original; alcanza para contar
    globalThis.createImageBitmap = vi.fn(async () => { throw new Error("sin decodificador"); });
    const user = userEvent.setup();
    renderApp();
    await waitFor(() => expect(screen.getByRole("button", { name: "Elegir imágenes" })).toBeEnabled());
    await user.upload(screen.getByTestId("input-galeria"), foto());
    await user.click(screen.getByRole("button", { name: "Analizar foto" }));
    expect(await screen.findByText(/igual termina y queda en/)).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Cancelar análisis" }));

    respuestaAnalisis = () => json(200, BORRADOR);
    await user.click(await screen.findByRole("button", { name: "Analizar foto" }));
    await screen.findByText("Revisá lo que leímos de la foto");
    liberar?.();
    expect(analisisPedidos).toEqual([{ forzar: false }, { forzar: false }]);
    expect(globalThis.createImageBitmap).toHaveBeenCalledTimes(1); // se preparó una sola vez
    delete globalThis.createImageBitmap;
  });
});

describe("Varias fotos: cola de análisis", () => {
  const fotoN = (n) => new File([new Uint8Array([0xff, 0xd8, 0xff, n])], `tapa-${n}.jpg`, { type: "image/jpeg" });
  const pendiente = (id, titulo) => ({ id, titulo, autores: ["Autora"], sinAutor: false, fecha: new Date().toISOString(), libroId: null });

  it("elegir varias imágenes las sube en orden a la cola sin esperar a la IA y avisa qué pasó con cada una", async () => {
    respuestaCola = (n) => n === 2 ? json(202, { estado: "YA_ANALIZADA", analisisId: 9 })
      : n === 3 ? json(422, { status: 422, code: "FOTO_FORMATO_INVALIDO", message: "El archivo no es una imagen válida." })
      : json(202, { estado: "EN_COLA", analisisId: null });
    const user = userEvent.setup();
    renderApp();
    await waitFor(() => expect(screen.getByRole("button", { name: "Elegir imágenes" })).toBeEnabled());
    expect(screen.getByTestId("input-galeria")).toHaveAttribute("multiple");

    CATALOGOS["/api/libros/analisis-foto"] = { enCurso: 2, analisis: [], fallidos: [] };
    await user.upload(screen.getByTestId("input-galeria"), [fotoN(1), fotoN(2), fotoN(3), fotoN(4)]);

    const resumen = await screen.findByText(/2 fotos se están analizando/);
    expect(encoladas).toEqual(["tapa-1.jpg", "tapa-2.jpg", "tapa-3.jpg", "tapa-4.jpg"]);
    expect(analisisPedidos).toHaveLength(0); // no se espera ningún análisis acá
    expect(resumen.closest("[role=status]")).toHaveTextContent("1 foto ya estaba analizada");
    expect(resumen.closest("[role=status]")).toHaveTextContent("tapa-3.jpg: El archivo no es una imagen válida.");
    // La lista muestra lo que sigue en el servidor
    expect(await screen.findByText(/Analizando 2 fotos/)).toBeInTheDocument();
    expect(screen.queryByRole("img", { name: /Vista previa/ })).not.toBeInTheDocument();
  });

  it("con la cola llena se avisa cuántas quedaron sin subir", async () => {
    respuestaCola = (n) => n >= 2
      ? json(429, { status: 429, code: "COLA_LLENA", message: "Ya hay 50 fotos analizándose. Esperá a que terminen algunas y subí el resto." })
      : json(202, { estado: "EN_COLA", analisisId: null });
    const user = userEvent.setup();
    renderApp();
    await waitFor(() => expect(screen.getByRole("button", { name: "Elegir imágenes" })).toBeEnabled());
    await user.upload(screen.getByTestId("input-galeria"), [fotoN(1), fotoN(2), fotoN(3)]);
    expect(await screen.findByText(/Quedaron 2 sin subir/)).toBeInTheDocument();
    expect(encoladas).toHaveLength(2); // no sigue intentando después de la cola llena
  });

  it("«Analizar y sacar otra» manda la foto a la cola y vuelve al inicio", async () => {
    const user = userEvent.setup();
    renderApp();
    await waitFor(() => expect(screen.getByRole("button", { name: "Elegir imágenes" })).toBeEnabled());
    await user.upload(screen.getByTestId("input-camara"), fotoN(1));
    await user.click(screen.getByRole("button", { name: "Analizar y sacar otra" }));

    expect(await screen.findByText(/Foto enviada a analizar. Sacá la próxima/)).toBeInTheDocument();
    expect(encoladas).toEqual(["tapa-1.jpg"]);
    expect(analisisPedidos).toHaveLength(0);
    expect(screen.getByRole("button", { name: "Sacar foto" })).toBeInTheDocument();
  });

  it("al guardar un libro de la cola queda marcado y se vuelve a la lista para seguir con el próximo", async () => {
    CATALOGOS["/api/libros/analisis-foto"] = {
      enCurso: 0,
      analisis: [pendiente(3, "Cien anios de soledad"), pendiente(4, "Rayuela"),
        { ...pendiente(5, "Bernini"), libroId: 77 }],
      fallidos: [],
    };
    const user = userEvent.setup();
    renderApp();
    // Los pendientes primero; los ya cargados aparte
    const porRevisar = await screen.findByRole("list", { name: "Por revisar" });
    expect(within(porRevisar).getAllByRole("button", { name: /^(Cien|Rayuela)/ })).toHaveLength(2);
    const yaCargados = screen.getByRole("list", { name: "Ya cargados" });
    expect(within(yaCargados).getByRole("button", { name: /^Bernini/ })).toHaveTextContent("Ya cargado");

    const item = within(porRevisar).getByRole("button", { name: /^Cien anios de soledad/ });
    await waitFor(() => expect(item).toBeEnabled());
    await user.click(item);
    await screen.findByText("Revisá lo que leímos de la foto");
    await user.click(screen.getByRole("radio", { name: /Sudamericana Juvenil/ }));
    await user.click(screen.getByRole("radio", { name: "Femenino" }));
    await user.type(screen.getByRole("combobox", { name: "País" }), "Uruguay");
    await elegirUbicacion(user);
    await user.click(screen.getByRole("button", { name: "Guardar libro" }));

    await waitFor(() => expect(posts).toHaveLength(1));
    expect(posts[0].analisisFotoId).toBe(3);
    expect(await screen.findByText("«Cien años de soledad» guardado. Queda 1 foto por revisar.")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Ver el libro" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Fotos analizadas recientemente" })).toBeInTheDocument();
  });

  it("una foto que no se pudo analizar se reintenta o se descarta sin volver a subirla", async () => {
    CATALOGOS["/api/libros/analisis-foto"] = {
      enCurso: 0, analisis: [],
      fallidos: [{ id: "abc", code: "FOTO_SIN_LIBRO", message: "No encontramos un libro en la foto.", fecha: new Date().toISOString() }],
    };
    const user = userEvent.setup();
    renderApp();
    const fallidas = await screen.findByRole("list", { name: "Fotos que no se pudieron analizar" });
    expect(fallidas).toHaveTextContent("No se pudo analizar");
    expect(fallidas).toHaveTextContent("No encontramos un libro en la foto.");

    await user.click(within(fallidas).getByRole("button", { name: "Reintentar el análisis de esta foto" }));
    await waitFor(() => expect(reintentos).toEqual(["/api/libros/analisis-foto/fallidos/abc/reintentar"]));
    expect(encoladas).toHaveLength(0);

    await user.click(within(fallidas).getByRole("button", { name: "Descartar esta foto" }));
    await waitFor(() => expect(borrados).toEqual(["/api/libros/analisis-foto/fallidos/abc"]));
  });
});

describe("Alta manual", () => {
  it("si falla el guardado se conserva lo escrito y se puede reintentar con la misma clave", async () => {
    respuestaGuardado = () => json(500, { status: 500, code: "ERROR_INTERNO", message: "Ocurrió un error inesperado en el servidor." });
    const user = userEvent.setup();
    renderApp();
    await user.click(await screen.findByRole("button", { name: /Cargar manualmente/ }));

    await user.type(await screen.findByLabelText(/Título/), "Rayuela");
    const autores = screen.getByRole("combobox", { name: "Autores" });
    await user.type(autores, "Gabriel");
    await user.click(await screen.findByRole("option", { name: /Gabriel García Márquez/ }));
    const eds = screen.getByRole("combobox", { name: "Editoriales" });
    await user.type(eds, "Editorial Sudamericana{Enter}");
    await user.type(screen.getByLabelText(/Páginas/), "600");
    await user.type(screen.getByRole("combobox", { name: "Géneros" }), "Novela{Enter}");
    await elegirUbicacion(user);

    await user.click(screen.getByRole("button", { name: "Guardar libro" }));
    const alerta = await screen.findByRole("alert");
    expect(alerta).toHaveTextContent("Ocurrió un error inesperado en el servidor.");
    expect(alerta).toHaveTextContent("Tus datos siguen acá");
    expect(screen.getByLabelText(/Título/)).toHaveValue("Rayuela");

    respuestaGuardado = () => json(201, { idLibro: 5, titulo: "Rayuela", autores: [], editoriales: [], generos: [], ubicacion: { idUbicacion: 112, estante: 2, idBiblioteca: 1, biblioteca: "Ramiro #1" } });
    await user.click(screen.getByRole("button", { name: "Guardar libro" }));
    await waitFor(() => expect(posts).toHaveLength(2));
    // Texto escrito que coincide con uno existente se manda por ID, no se duplica
    expect(posts[1].editoriales).toEqual([{ idEditorial: 7 }]);
    expect(posts[1].generos).toEqual([{ idGenero: 5 }]);
    expect(posts[1].clientRequestId).toBe(posts[0].clientRequestId);
  });
});
