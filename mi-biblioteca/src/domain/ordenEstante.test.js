import { describe, expect, it } from "vitest";
import { enOrdenDelEstante, lugarEnEstante, suLugarTexto, moverA, ponerEnHueco, separarPorLugar } from "./ordenEstante";
import { groupByShelf } from "./location";

const est = (id) => ({ idUbicacion: id });
const libro = (idLibro, titulo, posicion = null, ubicacion = est(1)) => ({ idLibro, titulo, posicion, ubicacion });

const rayuela = libro(1, "Rayuela", 5);
const ficciones = libro(2, "Ficciones", 2);
const aleph = libro(3, "El Aleph");
const bestiario = libro(4, "Bestiario");
const otro = libro(5, "Otro estante", 1, est(2));

describe("orden dentro del estante", () => {
  it("primero los que tienen lugar, en su orden (con saltos); después el resto por título", () => {
    const orden = enOrdenDelEstante([rayuela, aleph, ficciones, bestiario]);
    expect(orden.map((l) => l.titulo)).toEqual(["Ficciones", "Rayuela", "Bestiario", "El Aleph"]);
    const { ubicados, sinLugar } = separarPorLugar([aleph, rayuela, bestiario, ficciones]);
    expect(ubicados.map((l) => l.idLibro)).toEqual([2, 1]);
    expect(sinLugar.map((l) => l.idLibro)).toEqual([4, 3]);
  });

  it("sin ningún libro ubicado queda como antes: por título, con acentos y números como una persona", () => {
    const libros = [libro(1, "Ñandú"), libro(2, "Árbol"), libro(3, "Tomo 10"), libro(4, "Tomo 2"), libro(5, "Nube")];
    expect(enOrdenDelEstante(libros).map((l) => l.titulo)).toEqual(["Árbol", "Nube", "Ñandú", "Tomo 2", "Tomo 10"]);
  });

  it("cada estante del catálogo agrupado viene en su orden", () => {
    const grupos = groupByShelf([aleph, otro, rayuela, ficciones]);
    expect(grupos[1].map((l) => l.titulo)).toEqual(["Ficciones", "Rayuela", "El Aleph"]);
    expect(grupos[2].map((l) => l.titulo)).toEqual(["Otro estante"]);
  });

  it("dice el lugar del libro con sus vecinos, solo entre los de su estante", () => {
    const catalogo = [rayuela, ficciones, aleph, otro, libro(6, "Cuentos", 9)];
    const lugar = lugarEnEstante(rayuela, catalogo);
    expect(lugar).toMatchObject({ numero: 2, total: 3 });
    expect(suLugarTexto(lugar, "BIBLIOTECA")).toBe("2.º desde la izquierda, entre «Ficciones» y «Cuentos»");
    expect(suLugarTexto(lugarEnEstante(ficciones, catalogo), "CAJA")).toBe("1.º desde la izquierda, a la izquierda de «Rayuela»");
    expect(suLugarTexto(lugarEnEstante(catalogo[4], catalogo), "BIBLIOTECA")).toBe("3.º desde la izquierda, a la derecha de «Rayuela»");
    expect(suLugarTexto(lugarEnEstante(otro, catalogo), "BIBLIOTECA")).toBe("1.º desde la izquierda");
    expect(lugarEnEstante(aleph, catalogo)).toBeNull();
    expect(suLugarTexto(null, "BIBLIOTECA")).toBeNull();
  });

  it("en una mesa o una pila se cuenta desde abajo", () => {
    const catalogo = [rayuela, ficciones, libro(6, "Cuentos", 9)];
    expect(suLugarTexto(lugarEnEstante(rayuela, catalogo), "PILA")).toBe("2.º desde abajo, sobre «Ficciones» y debajo de «Cuentos»");
    expect(suLugarTexto(lugarEnEstante(ficciones, catalogo), "MESA")).toBe("1.º desde abajo, debajo de «Rayuela»");
    expect(suLugarTexto(lugarEnEstante(catalogo[2], catalogo), "PILA")).toBe("3.º desde abajo, sobre «Rayuela»");
  });
});

describe("reordenar", () => {
  it("mueve un elemento sin perder ninguno", () => {
    expect(moverA(["a", "b", "c", "d"], 0, 2)).toEqual(["b", "c", "a", "d"]);
    expect(moverA(["a", "b", "c", "d"], 3, 0)).toEqual(["d", "a", "b", "c"]);
    expect(moverA(["a", "b"], 1, 5)).toEqual(["a", "b"]);
    expect(moverA(["a", "b"], 0, -1)).toEqual(["a", "b"]);
  });

  it("pone un libro en un hueco: nuevo o ya ubicado, antes o después de donde estaba", () => {
    const l = ["a", "b", "c", "d"];
    expect(ponerEnHueco(l, "x", 0)).toEqual(["x", "a", "b", "c", "d"]);
    expect(ponerEnHueco(l, "x", 4)).toEqual(["a", "b", "c", "d", "x"]);
    expect(ponerEnHueco(l, "x", 2)).toEqual(["a", "b", "x", "c", "d"]);
    // «a» al hueco entre «c» y «d»
    expect(ponerEnHueco(l, "a", 3)).toEqual(["b", "c", "a", "d"]);
    // «d» al hueco entre «a» y «b»
    expect(ponerEnHueco(l, "d", 1)).toEqual(["a", "d", "b", "c"]);
    // a su mismo lugar (el hueco de antes o el de después): no cambia
    expect(ponerEnHueco(l, "b", 1)).toEqual(l);
    expect(ponerEnHueco(l, "b", 2)).toEqual(l);
  });
});
