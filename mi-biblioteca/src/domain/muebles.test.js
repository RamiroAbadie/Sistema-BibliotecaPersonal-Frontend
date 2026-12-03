import { describe, expect, it } from "vitest";
import {
  MODELOS, agregarArriba, agregarEn, aplicarModelo, conGrilla, dimensiones, dividir, esColumnaSimple, etiquetaPrevista,
  mover, numeros, ordenLectura, paraEditar, paraGuardar, posicionTexto, quitar, redimensionar, unir, vecinoParaUnir,
} from "./muebles";
import { aLaParte, deLaParte, locationLabel, parteTexto } from "./location";
import { eventoTexto, lugarTexto } from "./estado";

const e = (clave, columna, fila, ancho = 1, alto = 1, extra = {}) => ({ clave, idUbicacion: null, columna, fila, ancho, alto, nombre: "", color: null, cantidadLibros: 0, cantidadFuera: 0, ...extra });
const formas = (lista) => lista.map((x) => `${x.clave}@${x.columna},${x.fila} ${x.ancho}x${x.alto}`).sort();

describe("grilla", () => {
  it("convierte estantes de un backend anterior en una columna", () => {
    const viejos = [{ idUbicacion: 3, estante: 2 }, { idUbicacion: 1, estante: 1 }];
    expect(conGrilla(viejos).map((x) => [x.idUbicacion, x.fila, x.columna, x.ancho])).toEqual([[1, 0, 0, 2], [3, 1, 0, 2]]);
  });

  it("numera de abajo a la izquierda y lee de arriba hacia abajo", () => {
    const cubos = [e("a", 0, 1), e("b", 1, 1), e("c", 0, 0), e("d", 1, 0)];
    expect([...numeros(cubos)]).toEqual([["c", 1], ["d", 2], ["a", 3], ["b", 4]]);
    expect(ordenLectura(cubos).map((x) => x.clave)).toEqual(["a", "b", "c", "d"]);
    expect(dimensiones(cubos)).toEqual({ columnas: 2, filas: 2 });
    expect(esColumnaSimple(cubos)).toBe(false);
    expect(esColumnaSimple([e("a", 0, 0, 2), e("b", 0, 1, 2)])).toBe(true);
  });

  it("los modelos arman formas sin encimar y conservan los estantes existentes", () => {
    for (const [tipo, modelos] of Object.entries(MODELOS)) {
      for (const m of modelos) {
        const lista = m.armar(m.def ?? 1);
        for (let i = 0; i < lista.length; i++) {
          for (let j = i + 1; j < lista.length; j++) {
            const a = lista[i], b = lista[j];
            const encimados = a.columna < b.columna + b.ancho && b.columna < a.columna + a.ancho && a.fila < b.fila + b.alto && b.fila < a.fila + a.alto;
            expect(encimados, `${tipo}/${m.id}`).toBe(false);
          }
        }
      }
    }
    const actuales = paraEditar([
      { idUbicacion: 10, estante: 1, columna: 0, fila: 0, ancho: 2, alto: 1, cantidadLibros: 3 },
      { idUbicacion: 11, estante: 2, columna: 0, fila: 1, ancho: 2, alto: 1, cantidadLibros: 0 },
    ]);
    const { estantes, quitados } = aplicarModelo(actuales, MODELOS.BIBLIOTECA.find((m) => m.id === "cubos").armar(2));
    expect(estantes).toHaveLength(4);
    expect(estantes.slice(0, 2).map((x) => x.idUbicacion)).toEqual([10, 11]);
    expect(quitados).toEqual([]);
    expect(aplicarModelo(actuales, [{ columna: 0, fila: 0, ancho: 1, alto: 1 }]).quitados.map((x) => x.idUbicacion)).toEqual([11]);
  });
});

describe("edición", () => {
  it("parte un estante de una celda refinando la grilla y deja los libros a la izquierda", () => {
    const lista = [e("a", 0, 0, 1, 1, { cantidadLibros: 2 }), e("b", 1, 0)];
    const partida = dividir(lista, "a", "lado");
    expect(formas(partida.filter((x) => x.clave !== "a" && x.clave !== "b"))).toHaveLength(1);
    const a = partida.find((x) => x.clave === "a");
    expect([a.columna, a.ancho, a.cantidadLibros]).toEqual([0, 1, 2]);
    expect(partida.find((x) => x.clave === "b")).toMatchObject({ columna: 2, ancho: 2 });
    // uno arriba del otro
    const alta = dividir([e("a", 0, 0, 2, 2)], "a", "arriba");
    expect(alta.map((x) => [x.fila, x.alto])).toEqual([[0, 1], [1, 1]]);
  });

  it("une con el vecino que comparte todo el borde y conserva el que tiene libros", () => {
    const lista = [e("a", 0, 0), e("b", 1, 0, 1, 1, { idUbicacion: 7, cantidadLibros: 1 }), e("c", 0, 1, 2)];
    expect(vecinoParaUnir(lista, "a", "derecha").clave).toBe("b");
    expect(vecinoParaUnir(lista, "a", "arriba")).toBeNull(); // c es más ancho
    const r = unir(lista, "a", "derecha");
    expect(r.clave).toBe("b");
    expect(r.estantes.find((x) => x.clave === "b")).toMatchObject({ columna: 0, ancho: 2, idUbicacion: 7 });
    expect(unir([e("a", 0, 0, 1, 1, { cantidadLibros: 1 }), e("b", 1, 0, 1, 1, { cantidadLibros: 1 })], "a", "derecha").error).toMatch(/Los dos tienen libros/);
  });

  it("mueve, agranda y agrega solo donde hay lugar", () => {
    const lista = [e("a", 0, 0), e("b", 1, 0)];
    expect(mover(lista, "a", "derecha")).toBeNull();
    expect(formas(mover(lista, "a", "arriba"))).toEqual(["a@0,1 1x1", "b@1,0 1x1"]);
    // hacia la izquierda desde la columna 0: corre a los demás
    expect(formas(mover(lista, "a", "izquierda"))).toEqual(["a@0,0 1x1", "b@2,0 1x1"]);
    expect(redimensionar(lista, "a", 1, 0)).toBeNull();
    expect(formas(redimensionar(lista, "b", 0, 2))).toEqual(["a@0,0 1x1", "b@1,0 1x3"]);
    expect(agregarEn(lista, 1, 0)).toBeNull();
    expect(agregarEn(lista, 0, 1).estantes).toHaveLength(3);
    expect(agregarArriba(lista).estantes.at(-1)).toMatchObject({ columna: 0, fila: 1, ancho: 2 });
  });

  it("no quita un estante con libros ni el último", () => {
    expect(quitar([e("a", 0, 0)], "a")).toBeNull();
    expect(quitar([e("a", 0, 0, 1, 1, { cantidadFuera: 1 }), e("b", 0, 1)], "a")).toBeNull();
    expect(formas(quitar([e("a", 0, 0), e("b", 0, 1)], "a"))).toEqual(["b@0,0 1x1"]);
  });

  it("manda al backend solo la forma, con nombres limpios", () => {
    expect(paraGuardar([e("a", 0, 0, 2, 1, { idUbicacion: 4, nombre: "  ", color: "#FFFFFF" })]))
      .toEqual([{ idUbicacion: 4, columna: 0, fila: 0, ancho: 2, alto: 1, nombre: null, color: "#FFFFFF" }]);
  });
});

describe("cómo se nombra cada parte", () => {
  it("usa el nombre propio, la parte según el tipo, o nada si es la única", () => {
    expect(etiquetaPrevista(e("a", 0, 0), 2, 3, "MESA")).toBe("Nivel 2");
    expect(etiquetaPrevista(e("a", 0, 0, 1, 1, { nombre: "Revistas" }), 2, 3, "MESA")).toBe("Revistas");
    expect(etiquetaPrevista(e("a", 0, 0), 1, 1, "MESA")).toBeNull();
  });

  it("arma los textos de ubicación con la etiqueta del backend", () => {
    const mesa = { idUbicacion: 5, estante: 1, etiqueta: null, biblioteca: "Mesa ratona", tipo: "MESA" };
    expect(locationLabel(mesa)).toBe("Mesa ratona");
    expect(lugarTexto(mesa)).toBe("Mesa ratona");
    expect(lugarTexto({ biblioteca: "Living", estante: 2, etiqueta: "Estante 2" })).toBe("Living, estante 2");
    expect(lugarTexto({ biblioteca: "Living", estante: 2, etiqueta: "Revistas" })).toBe("Living, Revistas");
    // backend anterior: sin etiqueta
    expect(parteTexto({ biblioteca: "Living", estante: 3 })).toBe("Estante 3");
    expect(deLaParte({ etiqueta: "Caja 2" })).toBe("de la caja 2");
    expect(aLaParte({ etiqueta: "Nivel 1" })).toBe("al nivel 1");
    expect(aLaParte({ etiqueta: "Cima" })).toBe("a Cima");
  });

  it("cuenta las mudanzas dentro del mismo lugar con el género de cada parte", () => {
    const lugar = (etiqueta) => ({ idUbicacion: 1, idBiblioteca: 1, biblioteca: "Garaje", estante: 1, etiqueta });
    expect(eventoTexto({ tipo: "MOVIDO", actor: { nombre: "Luli" }, libroTitulo: "Rayuela", origen: lugar("Caja 1"), destino: lugar("Caja 3") }))
      .toBe("Luli movió Rayuela de la caja 1 a la caja 3 (Garaje)");
    expect(eventoTexto({ tipo: "MOVIDO", actor: { nombre: "Luli" }, libroTitulo: "Rayuela", origen: lugar("Estante 1"), destino: { ...lugar(null), biblioteca: "Mesa ratona" } }))
      .toBe("Luli movió Rayuela de Garaje · estante 1 a Mesa ratona");
  });

  it("describe la posición en palabras", () => {
    const columna = { tipo: "BIBLIOTECA", estantes: [1, 2, 3].map((n) => ({ idUbicacion: n, estante: n, columna: 0, fila: n - 1, ancho: 2, alto: 1 })) };
    expect(posicionTexto({ idUbicacion: 1 }, columna)).toBe("Estante 1 de 3: el de abajo de todo");
    expect(posicionTexto({ idUbicacion: 2 }, columna)).toBe("Estante 2 de 3, contando desde abajo");
    const cubos = { tipo: "BIBLIOTECA", estantes: [
      { idUbicacion: 1, estante: 1, columna: 0, fila: 0, ancho: 1, alto: 1 }, { idUbicacion: 2, estante: 2, columna: 1, fila: 0, ancho: 1, alto: 1 },
      { idUbicacion: 3, estante: 3, columna: 0, fila: 1, ancho: 2, alto: 1 },
    ] };
    expect(posicionTexto({ idUbicacion: 2 }, cubos)).toBe("Abajo de todo, a la derecha");
    expect(posicionTexto({ idUbicacion: 3 }, cubos)).toBe("Arriba de todo");
    const cajas = { tipo: "CAJA", estantes: [0, 1, 2].map((i) => ({ idUbicacion: i, estante: i + 1, columna: i * 2, fila: 0, ancho: 2, alto: 1 })) };
    expect(posicionTexto({ idUbicacion: 0 }, cajas)).toBe("A la izquierda");
    expect(posicionTexto({ idUbicacion: 1 }, cajas)).toBe("Al medio");
    expect(posicionTexto({ idUbicacion: 0 }, { tipo: "MESA", estantes: [{ idUbicacion: 0, estante: 1, columna: 0, fila: 0, ancho: 3, alto: 1 }] })).toBe("");
  });
});
