import { describe, expect, it } from "vitest";
import {
  SEPARADOR, alternarEspacioAntes, enOrdenDelEstante, esEspacio, fijarAlSoltar, indiceDestino, insertarEn, lugarEnEstante, mismoOrden, moverA,
  normalizarSecuencia, nuevoEspacio, ordenDeSecuencia, paraGuardar, ponerEnHueco, secuenciaDeFila, separarPorLugar, suLugarTexto,
} from "./ordenEstante";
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

describe("arrastrar lomos", () => {
  const S = SEPARADOR;

  it("la fila es: con lugar, sujetalibros, sin lugar; se guarda lo de la izquierda", () => {
    const sec = secuenciaDeFila([rayuela, aleph, ficciones, bestiario]);
    expect(sec).toEqual([2, 1, S, 4, 3]);
    expect(ordenDeSecuencia(sec)).toEqual([2, 1]);
    expect(ordenDeSecuencia([S, 4, 3])).toEqual([]);
    expect(mismoOrden([2, 1, S, 4], [2, 1, S, 3, 4])).toBe(true);
    expect(mismoOrden([2, 1, S], [1, 2, S])).toBe(false);
  });

  it("soltar a la izquierda del sujetalibros le da lugar; a la derecha, lo deja sin lugar", () => {
    expect(ordenDeSecuencia(insertarEn([2, 1, S, 4, 3], 4, 1))).toEqual([2, 4, 1]);
    expect(ordenDeSecuencia(insertarEn([2, 1, S, 4, 3], 2, 3))).toEqual([1]);
    expect(insertarEn([S, 4, 3], 3, 0)).toEqual([3, S, 4]);
    expect(insertarEn([1, 2], 1, 99)).toEqual([2, 1]);
  });

  it("soltado entre los sin lugar: lo que se ve es lo que queda", () => {
    // Por título: Bestiario(4), El Aleph(3), Ficciones(2), Rayuela(1)
    const porId = new Map([rayuela, ficciones, aleph, bestiario].map((l) => [l.idLibro, l]));
    // Nada ordenado; Rayuela entre Bestiario y El Aleph: de pie, toman lugar hasta Rayuela
    expect(fijarAlSoltar([S, 4, 1, 3, 2], 1, porId, false)).toEqual([4, 1, S, 3, 2]);
    // Acostados (una pila sin orden): toda la pila
    expect(fijarAlSoltar([S, 4, 1, 3, 2], 1, porId, true)).toEqual([4, 1, 3, 2, S]);
    // En su puesto por título: sigue sin lugar
    expect(fijarAlSoltar([2, S, 4, 1], 1, porId, false)).toEqual([2, S, 4, 1]);
    expect(fijarAlSoltar([2, S, 4, 1], 1, porId, true)).toEqual([2, S, 4, 1]);
    // De pie, al final de la fila: sin lugar aunque no sea su puesto por título
    expect(fijarAlSoltar([2, S, 1, 4], 4, porId, false)).toEqual([2, S, 1, 4]);
    // A la izquierda del sujetalibros no cambia nada
    expect(fijarAlSoltar([1, 2, S, 4], 1, porId, true)).toEqual([1, 2, S, 4]);
  });

  it("de pie, cae según cuántos quedan a su izquierda", () => {
    const cajas = [{ cx: 10 }, { cx: 40 }, { cx: 70, separador: true }, { cx: 100 }];
    expect(indiceDestino(cajas, { x: 0, y: 0 }, false)).toBe(0);
    expect(indiceDestino(cajas, { x: 50, y: 0 }, false)).toBe(2);
    expect(indiceDestino(cajas, { x: 85, y: 0 }, false)).toBe(3);
    expect(indiceDestino(cajas, { x: 500, y: 0 }, false)).toBe(4);
  });

  it("acostados, encima o debajo del más cercano; con el sujetalibros, a un lado u otro", () => {
    // una pila: el 0 abajo (y grande), el 1 encima
    const cajas = [{ cx: 50, cy: 100 }, { cx: 50, cy: 80 }, { cx: 120, cy: 110, separador: true }, { cx: 200, cy: 100 }];
    expect(indiceDestino(cajas, { x: 50, y: 105 }, true)).toBe(0);
    expect(indiceDestino(cajas, { x: 52, y: 95 }, true)).toBe(1);
    expect(indiceDestino(cajas, { x: 50, y: 60 }, true)).toBe(2);
    expect(indiceDestino(cajas, { x: 125, y: 100 }, true)).toBe(3);
    expect(indiceDestino(cajas, { x: 115, y: 100 }, true)).toBe(2);
    expect(indiceDestino([], { x: 0, y: 0 }, true)).toBe(0);
  });
});

describe("espacios entre tandas", () => {
  const S = SEPARADOR;
  const conEspacio = (l) => ({ ...l, espacioAntes: true });
  // Tandas: [Ficciones Rayuela] · [Cuentos] · [Final]; el espacio de Ficciones (primero) no cuenta
  const catalogo = [conEspacio(ficciones), rayuela, conEspacio(libro(6, "Cuentos", 7)), conEspacio(libro(7, "Final", 9)), aleph];

  it("la fila los muestra antes del libro que empieza cada tanda", () => {
    expect(secuenciaDeFila(catalogo)).toEqual([2, 1, "espacio-6", 6, "espacio-7", 7, S, 3]);
    expect(paraGuardar(secuenciaDeFila(catalogo))).toEqual({ libros: [2, 1, 6, 7], espacios: [6, 7] });
  });

  it("se guardan limpios: ni al principio, ni al final, ni dos seguidos, ni entre los sin lugar", () => {
    const a = nuevoEspacio(), b = nuevoEspacio(), c = nuevoEspacio(), d = nuevoEspacio();
    expect(esEspacio(a)).toBe(true);
    expect(esEspacio(1)).toBe(false);
    expect(normalizarSecuencia([a, 2, b, c, 1, d, S, 3, nuevoEspacio(), 4])).toEqual([2, "espacio-1", 1, S, 3, 4]);
    expect(paraGuardar([a, 2, b, c, 1, d, S, 3])).toEqual({ libros: [2, 1], espacios: [1] });
    expect(paraGuardar([2, 1])).toEqual({ libros: [2, 1], espacios: [] });
  });

  it("mover o sacar un espacio cambia el orden; renombrarlo no", () => {
    expect(mismoOrden([2, "espacio-1", 1, S], [2, nuevoEspacio(), 1, S])).toBe(true);
    expect(mismoOrden([2, "espacio-1", 1, S], [2, 1, S])).toBe(false);
    expect(mismoOrden([2, 1, nuevoEspacio(), S], [2, 1, S])).toBe(true); // uno al final no cuenta
  });

  it("se pone y se saca el espacio antes de un libro", () => {
    const con = alternarEspacioAntes([2, 1, 6, S, 3], 1);
    expect(paraGuardar(con)).toEqual({ libros: [2, 1, 6], espacios: [1] });
    expect(alternarEspacioAntes(normalizarSecuencia(con), 1)).toEqual([2, 1, 6, S, 3]);
    expect(alternarEspacioAntes([2, 1], 99)).toEqual([2, 1]);
  });

  it("la ficha dice en qué tanda está; acostados, cada tanda es una pila", () => {
    expect(suLugarTexto(lugarEnEstante(catalogo[2], catalogo), "BIBLIOTECA")).toBe("3.º desde la izquierda, en la 2.ª tanda, entre «Rayuela» y «Final»");
    expect(suLugarTexto(lugarEnEstante(rayuela, catalogo), "BIBLIOTECA")).toBe("2.º desde la izquierda, en la 1.ª tanda, entre «Ficciones» y «Cuentos»");
    expect(suLugarTexto(lugarEnEstante(rayuela, catalogo), "PILA")).toBe("2.º desde abajo de la 1.ª pila, sobre «Ficciones»");
    expect(suLugarTexto(lugarEnEstante(catalogo[3], catalogo), "MESA")).toBe("1.º desde abajo de la 3.ª pila");
    // Sin espacios, como siempre
    expect(lugarEnEstante(rayuela, [rayuela, ficciones]).tanda).toBeNull();
  });
});
