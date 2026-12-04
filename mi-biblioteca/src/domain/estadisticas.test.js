import { describe, expect, it } from "vitest";
import {
  banderaDe, comparar, enumerar, equivalencias, formatoDias, formatoDuracion, formatoNumero, letrasFaltantes,
  masMovedizo, paginasEstimadas, podio, porcentaje, ritmoPendientes,
} from "./estadisticas";

describe("equivalencias", () => {
  it("estima altura, peso y tiempo de lectura de toda la biblioteca", () => {
    // 90 libros, 12.096 páginas: ~94 cm, ~16,6 kg, ~242 horas
    const e = equivalencias({ libros: 90, paginas: 12096, librosConPaginas: 90 });
    expect(e.estimado).toBe(false);
    expect(e.altura).toEqual({ valor: "94 cm", comparacion: "como una guitarra" });
    expect(e.peso).toEqual({ valor: "16,6 kg", comparacion: "como un perro mediano" });
    expect(e.lectura.valor).toBe("10 días");
    expect(e.lectura.comparacion).toBe("242 horas sin dormir");
  });

  it("completa los libros sin páginas con el promedio y lo avisa", () => {
    expect(paginasEstimadas({ libros: 4, paginas: 300, librosConPaginas: 2 })).toBe(600);
    expect(paginasEstimadas({ libros: 2, paginas: 0, librosConPaginas: 0 })).toBe(400);
    expect(equivalencias({ libros: 4, paginas: 300, librosConPaginas: 2 }).estimado).toBe(true);
  });

  it("sin libros no hay curiosidades", () => {
    expect(equivalencias({ libros: 0, paginas: 0, librosConPaginas: 0 })).toBeNull();
    expect(equivalencias(undefined)).toBeNull();
  });

  it("pocos libros: una tarde de lectura o unas películas", () => {
    expect(equivalencias({ libros: 1, paginas: 100, librosConPaginas: 1 }).lectura)
      .toEqual({ valor: "2 horas", comparacion: "una tarde larga de lectura" });
    expect(equivalencias({ libros: 3, paginas: 1000, librosConPaginas: 3 }).lectura.comparacion)
      .toBe("como ver 10 películas seguidas");
  });
});

describe("comparar", () => {
  const refs = [{ valor: 10, uno: "una taza", varios: "tazas" }, { valor: 100, uno: "una guitarra", varios: "guitarras" }];
  it("elige la referencia más grande que alcanza y redondea a medios", () => {
    expect(comparar(5, refs)).toBe("casi una taza");
    expect(comparar(9, refs)).toBe("como una taza");
    expect(comparar(34, refs)).toBe("como 3,5 tazas");
    expect(comparar(85, refs)).toBe("como una guitarra");
    expect(comparar(1234, refs)).toBe("como 12 guitarras");
    expect(comparar(0, refs)).toBeNull();
  });
});

describe("formatos", () => {
  it("números y porcentajes", () => {
    expect(formatoNumero(12096)).toBe("12.096");
    expect(porcentaje(1, 3)).toBe(33);
    expect(porcentaje(5, 0)).toBe(0);
  });

  it("duraciones en la unidad que se entiende", () => {
    expect(formatoDuracion(0.5)).toBe("30 minutos");
    expect(formatoDuracion(1)).toBe("1 hora");
    expect(formatoDuracion(30)).toBe("30 horas");
    expect(formatoDias(1)).toBe("1 día");
    expect(formatoDias(20)).toBe("3 semanas");
    expect(formatoDias(100)).toBe("3 meses");
    expect(formatoDias(365)).toBe("1 año");
    expect(formatoDias(430)).toBe("1 año y 2 meses");
    expect(formatoDias(800)).toBe("2 años y 2 meses");
  });

  it("ritmo de la pila de pendientes", () => {
    expect(ritmoPendientes(12900)).toBe("A 30 páginas por día, se lee toda en 1 año y 2 meses.");
    expect(ritmoPendientes(0)).toBeNull();
  });

  it("enumera como en castellano", () => {
    expect(enumerar([])).toBe("");
    expect(enumerar(["K"])).toBe("K");
    expect(enumerar(["K", "Ñ", "X"])).toBe("K, Ñ y X");
  });
});

describe("familia", () => {
  const perfiles = [
    { idUsuario: 1, nombre: "Ana", leidos: 3, paginasLeidas: 900, movimientos: 2 },
    { idUsuario: 2, nombre: "Bruno", leidos: 3, paginasLeidas: 1200, movimientos: 9 },
    { idUsuario: 3, nombre: "Ceci", leidos: 0, paginasLeidas: 0, movimientos: 0 },
    { idUsuario: 4, nombre: "Dani", leidos: 1, paginasLeidas: 100, movimientos: 9 },
  ];

  it("podio: más leídos, desempata por páginas y deja afuera a quien no leyó", () => {
    expect(podio(perfiles).map((p) => p.nombre)).toEqual(["Bruno", "Ana", "Dani"]);
    expect(podio([])).toEqual([]);
  });

  it("el más movedizo: ante un empate, el primero en el orden de la casa", () => {
    expect(masMovedizo(perfiles).nombre).toBe("Bruno");
    expect(masMovedizo([{ nombre: "X", movimientos: 0 }])).toBeNull();
  });
});

describe("abecedario y banderas", () => {
  it("letras que faltan, sin contar el #", () => {
    expect(letrasFaltantes([{ letra: "A", libros: 2 }, { letra: "K", libros: 0 }, { letra: "Ñ", libros: 0 }, { letra: "#", libros: 0 }]))
      .toEqual(["K", "Ñ"]);
  });

  it("bandera por nombre, sin importar acentos ni mayúsculas", () => {
    expect(banderaDe("Argentina")).toBe("🇦🇷");
    expect(banderaDe("ESPAÑA")).toBe("🇪🇸");
    expect(banderaDe("Japón")).toBe("🇯🇵");
    expect(banderaDe("Estados Unidos")).toBe("🇺🇸");
    expect(banderaDe("Narnia")).toBeNull();
  });
});
