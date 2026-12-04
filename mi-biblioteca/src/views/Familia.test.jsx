import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Provider } from "react-redux";
import { MemoryRouter, useLocation } from "react-router-dom";
import { ThemeProvider } from "@mui/material";
import { makeStore } from "../store";
import { theme } from "../theme";
import AppRoutes from "../routes";

// ── Backend falso: una biblioteca, cuatro perfiles y un libro ───────────────

const PERFILES = [
  { idUsuario: 2, nombre: "Ramiro", avatar: "sol", orden: 1 },
  { idUsuario: 3, nombre: "Luli", avatar: "luna", orden: 2 },
  { idUsuario: 4, nombre: "Alejandro", avatar: "hoja", orden: 3 },
  { idUsuario: 5, nombre: "Teresa", avatar: "flor", orden: 4 },
];
const [RAMIRO, LULI, , TERESA] = PERFILES;

const BIBLIOTECA = {
  idBiblioteca: 1, nombre: "Biblioteca del living", orden: 1, cantidadLibros: 1, cantidadFuera: 0,
  estantes: [1, 2, 3, 4].map((n) => ({ idUbicacion: 10 + n, estante: n, cantidadLibros: n === 2 ? 1 : 0, cantidadFuera: 0 })),
};
const ubic = (n) => ({ idUbicacion: 10 + n, estante: n, idBiblioteca: 1, biblioteca: "Biblioteca del living" });
const RAYUELA = {
  idLibro: 7, titulo: "Rayuela", paginas: 600, sinAutor: false, version: 3,
  autores: [{ idAutor: 1, nombre: "Julio Cortázar" }], editoriales: [], generos: [],
  ubicacion: ubic(2), estado: "EN_ESTANTE", tenedor: null, fueraDesde: null, lectores: [],
};

let libro;
let perfiles;
let pedidos; // [{ method, path, perfil, body }]
let respuestaDevolucion;
let comentarios;

function json(status, body) {
  return new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });
}

beforeEach(() => {
  libro = structuredClone(RAYUELA);
  perfiles = structuredClone(PERFILES);
  pedidos = [];
  respuestaDevolucion = null;
  comentarios = [];
  sessionStorage.clear();
  localStorage.clear();
  globalThis.fetch = vi.fn(async (input, init) => {
    const req = input instanceof Request ? input : new Request(input, init);
    const path = new URL(req.url).pathname;
    const body = req.method === "GET" ? undefined : await req.clone().json().catch(() => undefined);
    pedidos.push({ method: req.method, path, perfil: req.headers.get("X-Perfil-Id"), body });
    if (req.method === "GET") {
      if (path === "/api/perfiles") return json(200, perfiles);
      if (path === "/api/libros") return json(200, [libro]);
      if (path === "/api/bibliotecas") return json(200, [BIBLIOTECA]);
      if (path === "/api/libros/7/eventos" || path === "/api/actividad") return json(200, []);
      if (path === "/api/libros/7/comentarios") return json(200, comentarios);
    }
    const quien = PERFILES.find((p) => String(p.idUsuario) === req.headers.get("X-Perfil-Id"));
    if (path === "/api/libros/7/leido") {
      const otros = libro.lectores.filter((l) => l.idUsuario !== quien.idUsuario);
      libro = { ...libro, lectores: req.method === "PUT" ? [...otros, quien].sort((a, b) => a.orden - b.orden) : otros };
      return json(200, libro);
    }
    if (req.method === "POST" && path === "/api/libros/7/comentarios") {
      const c = { idComentario: comentarios.length + 1, idLibro: 7, autor: quien, texto: body.texto.trim(), spoiler: body.spoiler, fecha: "2026-12-04T10:00:00Z", editado: null };
      comentarios = [...comentarios, c];
      return json(201, c);
    }
    const editarComentario = path.match(/^\/api\/libros\/7\/comentarios\/(\d+)$/);
    if (editarComentario && req.method === "PUT") {
      comentarios = comentarios.map((c) => (c.idComentario === Number(editarComentario[1]) ? { ...c, texto: body.texto, spoiler: body.spoiler, editado: "2026-12-04T11:00:00Z" } : c));
      return json(200, comentarios.find((c) => c.idComentario === Number(editarComentario[1])));
    }
    if (editarComentario && req.method === "DELETE") {
      comentarios = comentarios.filter((c) => c.idComentario !== Number(editarComentario[1]));
      return new Response(null, { status: 204 });
    }
    if (req.method === "POST" && path === "/api/libros/7/devolucion") {
      if (respuestaDevolucion) return respuestaDevolucion();
      const lectores = body.terminado ? [...libro.lectores, libro.tenedor] : libro.lectores;
      libro = { ...libro, estado: "EN_ESTANTE", tenedor: null, fueraDesde: null, version: libro.version + 1, lectores, ubicacion: body.ubicacionId ? ubic(body.ubicacionId - 10) : libro.ubicacion };
      return json(200, libro);
    }
    return json(404, { status: 404, code: "NO_ENCONTRADO", message: "No encontrado" });
  });
  window.scrollTo = vi.fn();
  Element.prototype.scrollIntoView = vi.fn();
});

afterEach(() => vi.restoreAllMocks());

function DondeEstoy() {
  const { pathname, search } = useLocation();
  return <output data-testid="ruta">{pathname + search}</output>;
}

function renderApp(path, perfil = null) {
  const store = makeStore({ sesion: { perfil, aviso: null } });
  render(
    <Provider store={store}>
      <ThemeProvider theme={theme}>
        <MemoryRouter initialEntries={[path]}>
          <AppRoutes />
          <DondeEstoy />
        </MemoryRouter>
      </ThemeProvider>
    </Provider>,
  );
  return store;
}

const ruta = () => screen.getByTestId("ruta").textContent;

// ── Selector de perfiles ─────────────────────────────────────────────────────

describe("¿Quién está usando la biblioteca?", () => {
  it("un enlace directo sin perfil pasa por el selector y se retoma después de elegir", async () => {
    const user = userEvent.setup();
    const store = renderApp("/libros/7");

    expect(await screen.findByRole("heading", { name: "¿Quién está usando la biblioteca?" })).toBeInTheDocument();
    expect(ruta()).toBe("/perfiles?volver=%2Flibros%2F7");
    const lista = await screen.findByRole("list", { name: "Perfiles" });
    expect(within(lista).getAllByRole("button").map((b) => b.getAttribute("aria-label"))).toEqual(["Ramiro", "Luli", "Alejandro", "Teresa"]);

    await user.click(within(lista).getByRole("button", { name: "Luli" }));

    expect(await screen.findByRole("heading", { name: "Rayuela" })).toBeInTheDocument();
    expect(ruta()).toBe("/libros/7");
    expect(store.getState().sesion.perfil).toMatchObject({ idUsuario: 3, nombre: "Luli" });
    expect(JSON.parse(sessionStorage.getItem("biblioteca.perfil.v1"))).toMatchObject({ idUsuario: 3 });
    // La navegación muestra el perfil activo y cómo cambiarlo
    expect(screen.getAllByRole("button", { name: /Cambiar de perfil/ }).length).toBeGreaterThan(0);
  });

  it("sin perfiles cargados explica cómo inicializarlos", async () => {
    perfiles = [];
    renderApp("/perfiles");
    expect(await screen.findByRole("heading", { name: "Todavía no hay perfiles" })).toBeInTheDocument();
    expect(screen.getByText("PERFILES=Ana,Bruno,Carla")).toBeInTheDocument();
  });

  it("si el perfil guardado ya no existe, vuelve al selector con un aviso", async () => {
    perfiles = perfiles.filter((p) => p.idUsuario !== TERESA.idUsuario);
    const store = renderApp("/estantes", TERESA);
    expect(await screen.findByText("El perfil «Teresa» ya no existe. Elegí quién está usando la biblioteca.")).toBeInTheDocument();
    expect(ruta()).toBe("/perfiles?volver=%2Festantes");
    expect(store.getState().sesion.perfil).toBeNull();
  });

  it("cambiar de perfil desde la barra vuelve al selector y no conserva datos del anterior", async () => {
    const user = userEvent.setup();
    const store = renderApp("/libros/7", RAMIRO);
    expect(await screen.findByRole("heading", { name: "Rayuela" })).toBeInTheDocument();

    await user.click(screen.getAllByRole("button", { name: /Cambiar de perfil/ })[0]);

    expect(await screen.findByRole("heading", { name: "¿Quién está usando la biblioteca?" })).toBeInTheDocument();
    expect(store.getState().sesion.perfil).toBeNull();
    // La caché de libros del perfil anterior se descartó
    expect(store.getState().api.queries["getLibros(undefined)"]).toBeUndefined();
  });
});

// ── Ficha: quién lo tiene, devolución y conflictos ───────────────────────────

describe("Ficha de un libro fuera del estante", () => {
  beforeEach(() => {
    libro = { ...libro, estado: "LEYENDO", tenedor: LULI, fueraDesde: "2026-12-01T10:00:00Z" };
  });

  it("dice quién lo tiene y cuál es su estante habitual", async () => {
    renderApp("/libros/7", RAMIRO);
    expect(await screen.findByText("Lo está leyendo Luli")).toBeInTheDocument();
    expect(screen.getByText("Estante habitual: Biblioteca del living, estante 2")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Cambiar de estante" })).not.toBeInTheDocument();
  });

  it("a quien lo tiene le habla de vos", async () => {
    renderApp("/libros/7", LULI);
    expect(await screen.findByText("Lo estás leyendo vos")).toBeInTheDocument();
  });

  it("devolverlo a otro estante lo registra a nombre del perfil activo", async () => {
    const user = userEvent.setup();
    renderApp("/libros/7", TERESA);
    await user.click(await screen.findByRole("button", { name: "Devolver al estante" }));

    const dialogo = await screen.findByRole("dialog", { name: "Devolver «Rayuela» al estante" });
    await user.click(within(dialogo).getByRole("radio", { name: /Quedó en otro estante/ }));
    await user.click(within(dialogo).getByRole("radio", { name: /Estante 4/ }));
    await user.click(within(dialogo).getByRole("button", { name: "Devolver" }));

    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
    const devolucion = pedidos.find((p) => p.path === "/api/libros/7/devolucion");
    expect(devolucion.perfil).toBe("5");
    expect(devolucion.body).toMatchObject({ ubicacionId: 14 });
    expect(devolucion.body.clientRequestId).toMatch(/\S+/);
    // Se refresca la ficha: ahora está en el estante 4
    expect(await screen.findByText("Estante 4")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Lo estoy leyendo" })).toBeInTheDocument();
  });

  it("si otro ya lo devolvió, avisa dónde quedó y refresca la ficha", async () => {
    const user = userEvent.setup();
    respuestaDevolucion = () => {
      libro = { ...libro, estado: "EN_ESTANTE", tenedor: null, fueraDesde: null, version: 4 };
      return json(409, { status: 409, code: "CONFLICTO", message: "«Rayuela» ya está en su estante: Biblioteca del living · Estante 2. Lo devolvió Luli." });
    };
    renderApp("/libros/7", TERESA);
    await user.click(await screen.findByRole("button", { name: "Devolver al estante" }));
    const dialogo = await screen.findByRole("dialog");
    await user.click(within(dialogo).getByRole("button", { name: "Devolver" }));

    expect(await within(dialogo).findByText(/Lo devolvió Luli/)).toBeInTheDocument();
    expect(within(dialogo).getByRole("button", { name: "Devolver" })).toBeDisabled();
    await user.click(within(dialogo).getByRole("button", { name: "Cerrar" }));
    // La invalidación tras el error trae el estado nuevo
    expect(await screen.findByRole("button", { name: "Cambiar de estante" })).toBeInTheDocument();
  });
});

// ── Leídos y comentarios ─────────────────────────────────────────────────────

describe("Quién lo leyó", () => {
  it("cada perfil marca el suyo y ve el de los demás", async () => {
    const user = userEvent.setup();
    libro = { ...libro, lectores: [LULI] };
    renderApp("/libros/7", RAMIRO);

    const seccion = await screen.findByRole("region", { name: "Quién lo leyó" });
    expect(within(seccion).getAllByRole("listitem").map((li) => li.textContent)).toEqual(["LLuli"]);

    await user.click(within(seccion).getByRole("button", { name: "Ya lo leí" }));

    expect(await within(seccion).findByText("Lo leíste")).toBeInTheDocument();
    expect(within(seccion).getByText("Ramiro (vos)")).toBeInTheDocument();
    const marca = pedidos.find((p) => p.path === "/api/libros/7/leido");
    expect(marca).toMatchObject({ method: "PUT", perfil: "2" });

    await user.click(within(seccion).getByRole("button", { name: "Quitar de mis leídos" }));
    expect(await within(seccion).findByRole("button", { name: "Ya lo leí" })).toBeInTheDocument();
    expect(within(seccion).queryByText("Ramiro (vos)")).not.toBeInTheDocument();
    expect(within(seccion).getByText("Luli")).toBeInTheDocument();
  });

  it("al devolver un libro que estaba leyendo se puede anotar que lo terminó", async () => {
    const user = userEvent.setup();
    libro = { ...libro, estado: "LEYENDO", tenedor: LULI, fueraDesde: "2026-12-01T10:00:00Z" };
    renderApp("/libros/7", TERESA);
    await user.click(await screen.findByRole("button", { name: "Devolver al estante" }));

    const dialogo = await screen.findByRole("dialog");
    await user.click(within(dialogo).getByRole("checkbox", { name: /Luli lo terminó de leer/ }));
    await user.click(within(dialogo).getByRole("button", { name: "Devolver" }));

    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
    expect(pedidos.find((p) => p.path === "/api/libros/7/devolucion").body).toMatchObject({ terminado: true });
    expect(await screen.findByText(/anotado como leído/)).toBeInTheDocument();
    const seccion = screen.getByRole("region", { name: "Quién lo leyó" });
    expect(await within(seccion).findByText("Luli")).toBeInTheDocument();
  });

  it("si no lo estaba leyendo, la devolución no pregunta", async () => {
    const user = userEvent.setup();
    libro = { ...libro, estado: "FUERA", tenedor: LULI, fueraDesde: "2026-12-01T10:00:00Z" };
    renderApp("/libros/7", TERESA);
    await user.click(await screen.findByRole("button", { name: "Devolver al estante" }));
    const dialogo = await screen.findByRole("dialog");
    expect(within(dialogo).queryByRole("checkbox")).not.toBeInTheDocument();
  });
});

describe("Comentarios", () => {
  it("un perfil deja un comentario y otro lo lee", async () => {
    const user = userEvent.setup();
    renderApp("/libros/7", LULI);

    const seccion = await screen.findByRole("region", { name: "Comentarios" });
    expect(await within(seccion).findByText("Todavía nadie dejó comentarios.")).toBeInTheDocument();
    await user.type(within(seccion).getByRole("textbox", { name: "Dejá un comentario para la casa" }), "Empezalo por el capítulo 73");
    await user.click(within(seccion).getByRole("button", { name: "Publicar" }));

    const lista = await within(seccion).findByRole("list", { name: "Comentarios de la casa" });
    expect(within(lista).getByText("Empezalo por el capítulo 73")).toBeInTheDocument();
    expect(within(lista).getByText("Luli (vos)")).toBeInTheDocument();
    const alta = pedidos.find((p) => p.method === "POST" && p.path === "/api/libros/7/comentarios");
    expect(alta.perfil).toBe("3");
    expect(alta.body).toMatchObject({ texto: "Empezalo por el capítulo 73", spoiler: false });
    expect(alta.body.clientRequestId).toMatch(/\S+/);
    // El formulario vuelve a quedar vacío
    expect(within(seccion).getByRole("textbox", { name: "Dejá un comentario para la casa" })).toHaveValue("");
  });

  it("los spoilers se ven tapados para quien no lo leyó", async () => {
    const user = userEvent.setup();
    comentarios = [{ idComentario: 1, idLibro: 7, autor: LULI, texto: "La Maga no vuelve", spoiler: true, fecha: "2026-12-01T10:00:00Z", editado: null }];
    renderApp("/libros/7", RAMIRO);

    const comentario = await screen.findByRole("listitem", { name: "Comentario de Luli" });
    expect(within(comentario).queryByText("La Maga no vuelve")).not.toBeInTheDocument();
    expect(within(comentario).queryByRole("button", { name: "Editar mi comentario" })).not.toBeInTheDocument();
    await user.click(within(comentario).getByRole("button", { name: "Mostrar igual" }));
    expect(within(comentario).getByText("La Maga no vuelve")).toBeInTheDocument();
  });

  it("quien ya lo leyó ve los spoilers directamente", async () => {
    comentarios = [{ idComentario: 1, idLibro: 7, autor: LULI, texto: "La Maga no vuelve", spoiler: true, fecha: "2026-12-01T10:00:00Z", editado: null }];
    libro = { ...libro, lectores: [RAMIRO, LULI] };
    renderApp("/libros/7", RAMIRO);
    const comentario = await screen.findByRole("listitem", { name: "Comentario de Luli" });
    expect(within(comentario).getByText("La Maga no vuelve")).toBeInTheDocument();
    expect(within(comentario).getByText("Lo leyó")).toBeInTheDocument();
  });

  it("el autor edita y borra el suyo", async () => {
    const user = userEvent.setup();
    comentarios = [{ idComentario: 1, idLibro: 7, autor: LULI, texto: "Muy lindo", spoiler: false, fecha: "2026-12-01T10:00:00Z", editado: null }];
    renderApp("/libros/7", LULI);

    const comentario = await screen.findByRole("listitem", { name: "Comentario de Luli" });
    await user.click(within(comentario).getByRole("button", { name: "Editar mi comentario" }));
    const campo = within(comentario).getByRole("textbox", { name: "Tu comentario" });
    await user.clear(campo);
    await user.type(campo, "Muy lindo, pero largo");
    await user.click(within(comentario).getByRole("checkbox", { name: /Cuenta partes de la trama/ }));
    await user.click(within(comentario).getByRole("button", { name: "Guardar" }));

    expect(await within(comentario).findByText("Muy lindo, pero largo")).toBeInTheDocument();
    expect(within(comentario).getByText(/editado/)).toBeInTheDocument();
    expect(pedidos.find((p) => p.method === "PUT")).toMatchObject({ path: "/api/libros/7/comentarios/1", body: { texto: "Muy lindo, pero largo", spoiler: true } });

    await user.click(within(comentario).getByRole("button", { name: "Borrar mi comentario" }));
    await user.click(within(await screen.findByRole("dialog", { name: "¿Borrar tu comentario?" })).getByRole("button", { name: "Borrar" }));
    expect(await screen.findByText("Todavía nadie dejó comentarios.")).toBeInTheDocument();
  });
});
