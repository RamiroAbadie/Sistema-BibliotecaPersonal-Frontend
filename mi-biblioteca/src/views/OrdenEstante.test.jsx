import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Provider } from "react-redux";
import { MemoryRouter } from "react-router-dom";
import { ThemeProvider } from "@mui/material";
import { makeStore } from "../store";
import { theme } from "../theme";
import AppRoutes from "../routes";

// ── Backend falso: un estante con cuatro libros, todavía sin orden ──────────

const RAMIRO = { idUsuario: 2, nombre: "Ramiro", avatar: "sol", orden: 1 };
const ubic = (n) => ({ idUbicacion: 10 + n, estante: n, etiqueta: `Estante ${n}`, idBiblioteca: 1, biblioteca: "Living", tipo: "BIBLIOTECA" });
const BIBLIOTECA = {
  idBiblioteca: 1, nombre: "Living", orden: 1, tipo: "BIBLIOTECA", color: null, cantidadLibros: 4, cantidadFuera: 0,
  estantes: [1, 2].map((n) => ({ idUbicacion: 10 + n, estante: n, etiqueta: `Estante ${n}`, columna: 0, fila: n - 1, ancho: 2, alto: 1, cantidadLibros: n === 1 ? 4 : 0, cantidadFuera: 0 })),
};
const libro = (idLibro, titulo, extra = {}) => ({
  idLibro, titulo, paginas: 200, sinAutor: false, version: 1, posicion: null,
  autores: [{ idAutor: 1, nombre: "Julio Cortázar" }], editoriales: [], generos: [],
  ubicacion: ubic(1), estado: "EN_ESTANTE", tenedor: null, fueraDesde: null, lectores: [], ...extra,
});

let libros;
let pedidos;
let respuestaOrden;

function json(status, body) {
  return new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });
}

beforeEach(() => {
  libros = [
    libro(1, "Rayuela"),
    libro(2, "Ficciones"),
    libro(3, "El Aleph", { estado: "LEYENDO", tenedor: RAMIRO, fueraDesde: "2026-12-01T10:00:00Z" }),
    libro(4, "Bestiario"),
  ];
  pedidos = [];
  respuestaOrden = null;
  sessionStorage.clear();
  localStorage.clear();
  globalThis.fetch = vi.fn(async (input, init) => {
    const req = input instanceof Request ? input : new Request(input, init);
    const path = new URL(req.url).pathname;
    const body = req.method === "GET" ? undefined : await req.clone().json().catch(() => undefined);
    pedidos.push({ method: req.method, path, body });
    if (req.method === "GET") {
      if (path === "/api/perfiles") return json(200, [RAMIRO]);
      if (path === "/api/libros") return json(200, libros);
      if (path === "/api/bibliotecas") return json(200, [BIBLIOTECA]);
      if (path === "/api/libros/1/eventos" || path === "/api/actividad") return json(200, []);
      if (path === "/api/libros/1/comentarios") return json(200, []);
    }
    if (req.method === "PUT" && path === "/api/bibliotecas/estantes/11/orden") {
      if (respuestaOrden) return respuestaOrden();
      libros = libros.map((l) => ({
        ...l,
        posicion: body.libros.includes(l.idLibro) ? body.libros.indexOf(l.idLibro) + 1 : null,
        espacioAntes: body.libros.indexOf(l.idLibro) > 0 && (body.espacios ?? []).includes(l.idLibro),
      }));
      return json(200, libros);
    }
    return json(404, { status: 404, code: "NO_ENCONTRADO", message: "No encontrado" });
  });
  window.scrollTo = vi.fn();
  Element.prototype.scrollIntoView = vi.fn();
});

afterEach(() => vi.restoreAllMocks());

function renderApp(path) {
  render(
    <Provider store={makeStore({ sesion: { perfil: RAMIRO, aviso: null } })}>
      <ThemeProvider theme={theme}>
        <MemoryRouter initialEntries={[path]}>
          <AppRoutes />
        </MemoryRouter>
      </ThemeProvider>
    </Provider>,
  );
}

const fila = () => screen.getByRole("list", { name: "Lomos del estante 1" });
const lomos = () => within(fila()).getAllByRole("button").map((b) => b.getAttribute("aria-label").split(",")[0])
  .filter((t) => t !== "Espacio entre tandas");
const conEspacios = () => within(fila()).getAllByRole("button").map((b) => b.getAttribute("aria-label").split(",")[0]);
const enDialogo = (nombre) => within(within(screen.getByRole("dialog")).getByRole("list", { name: nombre }))
  .getAllByRole("listitem").map((li) => li.textContent.replace(/^\d+/, ""));

describe("Orden dentro del estante", () => {
  it("se ordena una parte tocando los libros en orden, se corrige y lo demás queda al final por título", async () => {
    const user = userEvent.setup();
    renderApp("/estantes/1");

    // Sin orden: por título, como siempre
    await screen.findByRole("heading", { name: "Estante 1" });
    expect(lomos()).toEqual(["Bestiario", "El Aleph", "Ficciones", "Rayuela"]);

    await user.click(screen.getAllByRole("button", { name: "Ordenar" })[0]);
    const dialogo = screen.getByRole("dialog", { name: "Ordenar los libros del estante 1" });
    expect(within(dialogo).getByText(/Ninguno todavía/)).toBeInTheDocument();

    // Parado frente al estante: Rayuela, El Aleph (afuera, pero su lugar está ahí)
    await user.click(within(dialogo).getByRole("button", { name: "Poner «Rayuela» al final" }));
    await user.click(within(dialogo).getByRole("button", { name: "Poner «El Aleph» (afuera) al final" }));
    expect(enDialogo("En su lugar")).toEqual(["Rayuela", "El Aleph · afuera"]);
    expect(enDialogo("Sin lugar")).toEqual(["Bestiario", "Ficciones"]);

    // Ficciones estaba entre los dos: se suma y se lleva al hueco
    await user.click(within(dialogo).getByRole("button", { name: "Poner «Ficciones» al final" }));
    await user.click(within(dialogo).getByRole("button", { name: /^3\. Ficciones/ }));
    await user.click(within(dialogo).getByRole("button", { name: "Poner «Ficciones» a la izquierda de «El Aleph»" }));
    expect(enDialogo("En su lugar")).toEqual(["Rayuela", "Ficciones", "El Aleph · afuera"]);

    // Las flechas mueven de a un lugar
    await user.click(within(dialogo).getByRole("button", { name: "Mover «Rayuela» más a la derecha" }));
    expect(enDialogo("En su lugar")).toEqual(["Ficciones", "Rayuela", "El Aleph · afuera"]);

    await user.click(within(dialogo).getByRole("button", { name: "Guardar el orden (3 libros)" }));
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
    expect(pedidos.find((p) => p.method === "PUT").body).toEqual({ libros: [2, 1, 3], espacios: [] });

    // El estante dibujado sigue el orden y Bestiario, sin lugar, va después
    await waitFor(() => expect(lomos()).toEqual(["Ficciones", "Rayuela", "El Aleph", "Bestiario"]));
    expect(screen.getAllByRole("button", { name: "Cambiar el orden" })[0]).toBeInTheDocument();
  });

  it("si mientras tanto un libro se fue del estante, avisa y lo saca del orden para volver a guardar", async () => {
    const user = userEvent.setup();
    renderApp("/estantes/1");
    await screen.findByRole("heading", { name: "Estante 1" });
    await user.click(screen.getAllByRole("button", { name: "Ordenar" })[0]);
    const dialogo = screen.getByRole("dialog");
    await user.click(within(dialogo).getByRole("button", { name: "Poner «Rayuela» al final" }));
    await user.click(within(dialogo).getByRole("button", { name: "Poner «Bestiario» al final" }));

    // Otro lo mudó al estante 2
    libros = libros.map((l) => (l.idLibro === 4 ? { ...l, ubicacion: ubic(2) } : l));
    respuestaOrden = () => {
      respuestaOrden = null;
      return json(409, { status: 409, code: "CONFLICTO", message: "Mientras ordenabas, «Bestiario» pasó a Living · Estante 2. Revisá el orden y volvé a guardar." });
    };
    await user.click(within(dialogo).getByRole("button", { name: "Guardar el orden (2 libros)" }));

    expect(await within(dialogo).findByText(/«Bestiario» pasó a Living · Estante 2/)).toBeInTheDocument();
    await waitFor(() => expect(enDialogo("En su lugar")).toEqual(["Rayuela"]));
    await user.click(within(dialogo).getByRole("button", { name: "Guardar el orden (1 libro)" }));
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
    expect(pedidos.filter((p) => p.method === "PUT").at(-1).body).toEqual({ libros: [1], espacios: [] });
  });

  it("se dejan espacios entre tandas: en el diálogo, desde la tarjeta del lomo, y se quitan", async () => {
    const user = userEvent.setup();
    renderApp("/estantes/1");
    await screen.findByRole("heading", { name: "Estante 1" });
    await user.click(screen.getAllByRole("button", { name: "Ordenar" })[0]);
    const dialogo = screen.getByRole("dialog");
    // Tanda 1: Rayuela, Ficciones · tanda 2: Bestiario
    await user.click(within(dialogo).getByRole("button", { name: "Poner «Rayuela» al final" }));
    await user.click(within(dialogo).getByRole("button", { name: "Poner «Ficciones» al final" }));
    await user.click(within(dialogo).getByRole("button", { name: "Dejar un espacio" }));
    expect(within(dialogo).queryByRole("button", { name: "Dejar un espacio" })).not.toBeInTheDocument(); // dos seguidos no
    await user.click(within(dialogo).getByRole("button", { name: "Poner «Bestiario» al final" }));
    expect(enDialogo("En su lugar")).toEqual(["Rayuela", "Ficciones", "Espacio entre tandas", "Bestiario"]);
    await user.click(within(dialogo).getByRole("button", { name: "Guardar el orden (3 libros)" }));
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
    expect(pedidos.filter((p) => p.method === "PUT").at(-1).body).toEqual({ libros: [1, 2, 4], espacios: [4] });
    await waitFor(() => expect(conEspacios()).toEqual(["Rayuela", "Ficciones", "Espacio entre tandas", "Bestiario", "El Aleph"]));

    // Desde la tarjeta del lomo: otro espacio entre Rayuela y Ficciones
    await user.click(within(fila()).getByRole("button", { name: /^Rayuela,/ }));
    const tarjeta = screen.getByRole("dialog", { name: "Rayuela" });
    expect(within(tarjeta).queryByRole("button", { name: "Espacio a la izquierda" })).not.toBeInTheDocument(); // es el primero
    await user.click(within(tarjeta).getByRole("button", { name: "Espacio a la derecha" }));
    await waitFor(() => expect(pedidos.filter((p) => p.method === "PUT").at(-1).body).toEqual({ libros: [1, 2, 4], espacios: [2, 4] }));

    // Tocando un espacio, se quita
    await waitFor(() => expect(conEspacios()).toEqual(["Rayuela", "Espacio entre tandas", "Ficciones", "Espacio entre tandas", "Bestiario", "El Aleph"]));
    await user.click(within(fila()).getAllByRole("button", { name: "Espacio entre tandas" })[1]);
    await user.click(within(screen.getByRole("dialog", { name: "Espacio entre tandas" })).getByRole("button", { name: "Quitar el espacio" }));
    await waitFor(() => expect(pedidos.filter((p) => p.method === "PUT").at(-1).body).toEqual({ libros: [1, 2, 4], espacios: [2] }));
  });

  it("desde la ficha, «Ver el estante» lleva al libro con lugar y lo marca", async () => {
    libros = libros.map((l) => ({ ...l, posicion: { 2: 1, 1: 2, 3: 3 }[l.idLibro] ?? null }));
    const user = userEvent.setup();
    renderApp("/libros/1");
    const ver = await screen.findByRole("link", { name: "Ver el estante" });
    expect(ver).toHaveAttribute("href", "/estantes/1?libro=1#estante-1");
    await user.click(ver);

    expect(await screen.findByRole("status")).toHaveTextContent("«Rayuela» está acá: 2.º desde la izquierda, entre «Ficciones» y «El Aleph»");
    const marcado = within(fila()).getAllByRole("listitem").find((li) => li.getAttribute("aria-current"));
    expect(within(marcado).getByRole("button")).toHaveAccessibleName(/^Rayuela,/);
    await user.click(screen.getByRole("button", { name: "Listo" }));
    expect(screen.queryByRole("status")).not.toBeInTheDocument();
    expect(within(fila()).getAllByRole("listitem").some((li) => li.getAttribute("aria-current"))).toBe(false);
  });

  it("sin lugar en el estante, «Ver el estante» lleva solo al estante", async () => {
    renderApp("/libros/1");
    expect(await screen.findByRole("link", { name: "Ver el estante" })).toHaveAttribute("href", "/estantes/1#estante-1");
  });

  it("la ficha dice el lugar del libro con sus vecinos", async () => {
    libros = libros.map((l) => ({ ...l, posicion: { 2: 1, 1: 2, 3: 3 }[l.idLibro] ?? null }));
    renderApp("/libros/1");
    expect(await screen.findByText("2.º desde la izquierda, entre «Ficciones» y «El Aleph»")).toBeInTheDocument();
  });
});
