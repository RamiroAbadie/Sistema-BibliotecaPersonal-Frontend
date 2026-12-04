import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Provider } from "react-redux";
import { MemoryRouter, useLocation } from "react-router-dom";
import { ThemeProvider } from "@mui/material";
import { makeStore } from "../store";
import { theme } from "../theme";
import AppRoutes from "../routes";

// ── Backend falso: /api/estadisticas con una biblioteca chica ───────────────

const ANA = { idUsuario: 2, nombre: "Ana", avatar: "sol" };
const BRUNO = { idUsuario: 3, nombre: "Bruno", avatar: "luna" };

const LETRAS = [..."ABCDEFGHIJKLMNÑOPQRSTUVWXYZ"].map((letra) => ({ letra, libros: letra === "K" || letra === "Ñ" ? 0 : 1 }));

const STATS = {
  totales: { libros: 90, autores: 73, paginas: 12096, librosConPaginas: 90, paises: 2, generos: 44, editoriales: 36, muebles: 2, estantes: 6 },
  pendientes: { leidos: 30, sinLeer: 60, paginasSinLeer: 12900 },
  autores: [{ id: 1, nombre: "Julio Cortázar", libros: 5, paginas: 1500 }, { id: 2, nombre: "Ursula K. Le Guin", libros: 3, paginas: 900 }],
  generos: [{ id: 4, nombre: "Novela", libros: 26, paginas: 5000 }],
  editoriales: [{ id: 9, nombre: "Sudamericana", libros: 9, paginas: 2000 }],
  paises: [{ idPais: 1, nombre: "Argentina", autores: 23, libros: 30 }, { idPais: 2, nombre: "Narnia", autores: 1, libros: 1 }],
  sexo: { autoras: 15, autores: 58, sinDato: 0, librosDeAutoras: 18, librosDeAutores: 70 },
  largos: [
    { etiqueta: "Menos de 100", desde: 1, hasta: 99, libros: 30 }, { etiqueta: "100 a 199", desde: 100, hasta: 199, libros: 40 },
    { etiqueta: "200 a 299", desde: 200, hasta: 299, libros: 10 }, { etiqueta: "300 a 499", desde: 300, hasta: 499, libros: 8 },
    { etiqueta: "500 o más", desde: 500, hasta: null, libros: 2 },
  ],
  muebles: [
    { idBiblioteca: 1, nombre: "Living", tipo: "BIBLIOTECA", color: null, libros: 80, fuera: 1, estantes: 5, estantesVacios: 1, masLleno: { idUbicacion: 11, etiqueta: "Estante 2", libros: 30 } },
    { idBiblioteca: 2, nombre: "Mesa de luz", tipo: "MESA", color: "#5B3A24", libros: 10, fuera: 0, estantes: 1, estantesVacios: 0, masLleno: { idUbicacion: 20, etiqueta: null, libros: 10 } },
  ],
  afuera: { total: 1, leyendo: 1, fuera: 0, masAntiguo: { idLibro: 7, titulo: "Rayuela", estado: "LEYENDO", tenedor: BRUNO, fueraDesde: new Date(Date.now() - 3 * 86400000).toISOString() } },
  porCompletar: { librosSinPaginas: 0, librosSinGenero: 2, librosSinEditorial: 0, autoresSinPais: { total: 1, nombres: [{ id: 5, nombre: "Anónimo" }] }, autoresSinSexo: { total: 0, nombres: [] } },
  familia: {
    perfiles: [
      { ...ANA, leidos: 20, paginasLeidas: 5000, deseados: 2, movimientos: 4, lecturas: 3, tieneAhora: 0, autorFavorito: { id: 1, nombre: "Julio Cortázar", libros: 4, paginas: 1200 }, generoFavorito: { id: 4, nombre: "Novela", libros: 10, paginas: 3000 } },
      { ...BRUNO, leidos: 12, paginasLeidas: 3000, deseados: 0, movimientos: 9, lecturas: 1, tieneAhora: 1, autorFavorito: null, generoFavorito: null },
    ],
    compatibilidad: [{ a: ANA, b: BRUNO, enComun: 2, porcentaje: 7 }],
    masLeido: { idLibro: 7, titulo: "Rayuela", lectores: [ANA, BRUNO] },
  },
  records: {
    ladrillo: { idLibro: 8, titulo: "Los miserables", paginas: 652 }, folleto: { idLibro: 9, titulo: "Manifiesto", paginas: 27 },
    tituloMasLargo: { idLibro: 10, titulo: "Un título larguísimo", paginas: 100 }, tituloMasCorto: { idLibro: 11, titulo: "Ana", paginas: 80 },
    autorFiel: { id: 1, nombre: "Julio Cortázar", libros: 5, paginas: 1500 },
    trotamundos: { idLibro: 7, titulo: "Rayuela", veces: 4 }, masSacado: null, generosPorDescubrir: 109, generosTotales: 153,
  },
  abecedario: LETRAS,
  deseados: { total: 9, crecimiento: 10 },
};

let stats;

function json(status, body) {
  return new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });
}

beforeEach(() => {
  stats = structuredClone(STATS);
  sessionStorage.clear();
  localStorage.clear();
  globalThis.fetch = vi.fn(async (input, init) => {
    const req = input instanceof Request ? input : new Request(input, init);
    const path = new URL(req.url).pathname;
    if (path === "/api/estadisticas") return json(200, stats);
    if (path === "/api/perfiles") return json(200, [ANA, BRUNO]);
    if (path === "/api/libros") return json(200, []);
    if (path === "/api/bibliotecas") return json(200, []);
    return json(404, { status: 404, code: "NO_ENCONTRADO", message: "No encontrado" });
  });
  window.scrollTo = vi.fn();
});

afterEach(() => vi.restoreAllMocks());

function DondeEstoy() {
  const { pathname, search } = useLocation();
  return <output data-testid="ruta">{pathname + search}</output>;
}

function renderStats() {
  const store = makeStore({ sesion: { perfil: ANA, aviso: null } });
  render(
    <Provider store={store}>
      <ThemeProvider theme={theme}>
        <MemoryRouter initialEntries={["/estadisticas"]}>
          <AppRoutes />
          <DondeEstoy />
        </MemoryRouter>
      </ThemeProvider>
    </Provider>,
  );
}

const ruta = () => screen.getByTestId("ruta").textContent;
const seccion = (nombre) => screen.getByRole("region", { name: nombre });

describe("Números", () => {
  it("muestra lo útil y lo curioso de toda la biblioteca", async () => {
    renderStats();
    expect(await screen.findByRole("heading", { level: 1, name: "Números" })).toBeInTheDocument();

    // Cifras principales con formato argentino
    const panorama = screen.getByRole("region", { name: "Los números principales" });
    expect(within(panorama).getByText("12.096")).toBeInTheDocument();
    expect(within(panorama).getByText("134 por libro")).toBeInTheDocument();

    // Curiosidades
    expect(screen.getByText("94 cm")).toBeInTheDocument();
    expect(screen.getByText("como una guitarra")).toBeInTheDocument();
    expect(screen.getByText("como un perro mediano")).toBeInTheDocument();

    // Pila de pendientes con el ritmo de lectura
    const pendientes = seccion("La pila de pendientes");
    expect(within(pendientes).getByRole("img", { name: "33 % de los libros ya los leyó alguien de la casa" })).toBeInTheDocument();
    expect(within(pendientes).getByText("A 30 páginas por día, se lee toda en 1 año y 2 meses.")).toBeInTheDocument();

    // Afuera: quién lo tiene
    expect(within(seccion("Afuera ahora")).getByText(/lo tiene Bruno \(salió hace 3 días\)/)).toBeInTheDocument();

    // Países con bandera (o un globo si no se conoce)
    const paises = seccion("Vuelta al mundo: 2 países");
    expect(within(paises).getByText("🇦🇷")).toBeInTheDocument();
    expect(within(paises).getByText("Narnia")).toBeInTheDocument();

    // Autoras y autores: la leyenda lleva cifra y porcentaje
    expect(within(seccion("Autoras y autores")).getByText("(21 %)")).toBeInTheDocument();

    // Récords que existen; los null no aparecen
    const records = seccion("Récords y curiosidades");
    expect(within(records).getByText("El Ladrillo")).toBeInTheDocument();
    expect(within(records).getByText("652 páginas: el más largo")).toBeInTheDocument();
    expect(within(records).getByText("cambió de estante 4 veces")).toBeInTheDocument();
    expect(within(records).queryByText("El más solicitado")).not.toBeInTheDocument();
    expect(within(records).getByText("109 de 153")).toBeInTheDocument();

    // Abecedario: las letras que faltan
    expect(screen.getByText(/Faltan libros que empiecen con K y Ñ\./)).toBeInTheDocument();
    expect(screen.getByLabelText("K: 0 libros")).toBeInTheDocument();

    expect(within(seccion("Lista de deseos")).getByText("10 %")).toBeInTheDocument();
    expect(within(seccion("Datos por completar")).getByText("2 libros sin género")).toBeInTheDocument();
  });

  it("los números de cada perfil se ven para todos, con el podio y la compatibilidad", async () => {
    renderStats();
    const familia = await screen.findByRole("region", { name: "Números por perfil" });
    const podio = within(familia).getByRole("list", { name: "Los que más leyeron" });
    expect(within(podio).getAllByRole("listitem").map((li) => li.getAttribute("aria-label")))
      .toEqual(["2.º Bruno: 12 libros leídos", "1.º Ana: 20 libros leídos"]);
    // El perfil activo se marca
    expect(within(familia).getByText("Vos")).toBeInTheDocument();
    expect(within(familia).getByRole("heading", { level: 3, name: "Bruno" })).toBeInTheDocument();
    expect(within(familia).getByText("Ana y Bruno")).toBeInTheDocument();
    expect(within(familia).getByText("7 %")).toBeInTheDocument();
    expect(within(familia).getByText(/lo leyeron Ana y Bruno/)).toBeInTheDocument();
    expect(within(familia).getByText(/con 9 movimientos/)).toBeInTheDocument();
  });

  it("tocar un autor, un género o un lugar lleva a sus libros", async () => {
    const user = userEvent.setup();
    renderStats();
    const rankings = await screen.findByRole("region", { name: "Los que más aparecen" });
    await user.click(within(rankings).getByRole("link", { name: /Ursula K\. Le Guin/ }));
    expect(ruta()).toBe("/?q=Ursula%20K.%20Le%20Guin");
  });

  it("el género filtra el catálogo", async () => {
    const user = userEvent.setup();
    renderStats();
    const rankings = await screen.findByRole("region", { name: "Los que más aparecen" });
    await user.click(within(rankings).getByRole("link", { name: /Novela/ }));
    expect(ruta()).toBe("/?genero=Novela");
  });

  it("sin libros invita a cargar el primero", async () => {
    stats = { ...stats, totales: { ...stats.totales, libros: 0 } };
    renderStats();
    expect(await screen.findByText("Todavía no hay nada que contar")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Agregar el primer libro" })).toHaveAttribute("href", "/agregar");
  });

  it("la sección aparece en la navegación", async () => {
    renderStats();
    await screen.findByRole("heading", { level: 1, name: "Números" });
    const nav = screen.getAllByRole("navigation", { name: "Secciones" })[0];
    expect(within(nav).getByRole("link", { name: /Números/ })).toHaveAttribute("aria-current", "page");
  });
});
