// ── El orden de los libros dentro de un estante ─────────────────────────────
// Opcional: cada libro puede tener una posición en su estante (de izquierda a
// derecha; en una mesa o una pila, de abajo hacia arriba) o no tener lugar.
// Primero van los que tienen lugar, en su orden; después el resto, por título
// (como se veía todo antes de ordenar). Solo importa el orden: puede haber
// saltos en los números (un libro que se fue deja su número libre).

import { compareText } from "./text";

export const tieneLugar = (libro) => libro?.posicion != null;

/** Los libros de un estante como se muestran. No modifica la lista recibida. */
export function enOrdenDelEstante(libros) {
  return [...(libros ?? [])].sort((a, b) =>
    (tieneLugar(b) - tieneLugar(a))
    || ((a.posicion ?? 0) - (b.posicion ?? 0))
    || compareText(a.titulo, b.titulo)
    || a.idLibro - b.idLibro);
}

/** { ubicados, sinLugar }, cada parte ya en el orden en que se muestra. */
export function separarPorLugar(libros) {
  const orden = enOrdenDelEstante(libros);
  return { ubicados: orden.filter(tieneLugar), sinLugar: orden.filter((l) => !tieneLugar(l)) };
}

/** En una mesa o una pila los libros están acostados, unos sobre otros: se cuenta desde abajo. */
export const apilados = (tipo) => tipo === "MESA" || tipo === "PILA";

/** «de izquierda a derecha» / «de abajo hacia arriba». */
export const sentidoTexto = (tipo) => (apilados(tipo) ? "de abajo hacia arriba" : "de izquierda a derecha");

/**
 * Dónde está el libro entre los ubicados de su estante: { numero, total,
 * anterior, siguiente }, o null si no tiene lugar. libros: el catálogo (o
 * cualquier lista que incluya a los de su estante).
 */
export function lugarEnEstante(libro, libros) {
  if (!tieneLugar(libro)) return null;
  const mismos = (libros ?? []).filter((l) => l.ubicacion?.idUbicacion === libro.ubicacion?.idUbicacion);
  const { ubicados } = separarPorLugar(mismos);
  const i = ubicados.findIndex((l) => l.idLibro === libro.idLibro);
  if (i < 0) return null;
  return { numero: i + 1, total: ubicados.length, anterior: ubicados[i - 1] ?? null, siguiente: ubicados[i + 1] ?? null };
}

/**
 * «3.º desde la izquierda, entre «Rayuela» y «Ficciones»». En una mesa o una
 * pila: «2.º desde abajo, sobre «Rayuela» y debajo de «Ficciones»».
 */
export function suLugarTexto(lugar, tipo) {
  if (!lugar) return null;
  const { numero, anterior: a, siguiente: s } = lugar;
  const t = (l) => `«${l.titulo}»`;
  if (apilados(tipo)) {
    const vecinos = [a && `sobre ${t(a)}`, s && `debajo de ${t(s)}`].filter(Boolean).join(" y ");
    return `${numero}.º desde abajo${vecinos ? `, ${vecinos}` : ""}`;
  }
  const vecinos = a && s ? `entre ${t(a)} y ${t(s)}` : a ? `a la derecha de ${t(a)}` : s ? `a la izquierda de ${t(s)}` : "";
  return `${numero}.º desde la izquierda${vecinos ? `, ${vecinos}` : ""}`;
}

/** La lista con el elemento de la posición desde llevado a la posición hasta (en la lista final). */
export function moverA(lista, desde, hasta) {
  if (desde === hasta || desde < 0 || desde >= lista.length) return lista;
  const r = [...lista];
  const [x] = r.splice(desde, 1);
  r.splice(Math.max(0, Math.min(hasta, r.length)), 0, x);
  return r;
}

/**
 * Pone el id en el hueco «antes del elemento hueco» de la lista (0 = al
 * principio, lista.length = al final). Si ya estaba, lo saca de donde estaba.
 */
export function ponerEnHueco(lista, id, hueco) {
  const i = lista.indexOf(id);
  const sin = i < 0 ? lista : lista.filter((x) => x !== id);
  const destino = i >= 0 && i < hueco ? hueco - 1 : hueco;
  return [...sin.slice(0, destino), id, ...sin.slice(destino)];
}

// ── Arrastrar lomos en el estante dibujado ──────────────────────────────────
// La fila es una secuencia: los IDs con lugar, el sujetalibros (SEPARADOR) y
// los sin lugar. Soltar un libro a la izquierda del sujetalibros le da lugar;
// a la derecha, lo deja sin lugar.

export const SEPARADOR = "sujetalibros";

/** La secuencia de la fila tal como se muestra. */
export function secuenciaDeFila(libros) {
  const { ubicados, sinLugar } = separarPorLugar(libros);
  return [...ubicados.map((l) => l.idLibro), SEPARADOR, ...sinLugar.map((l) => l.idLibro)];
}

/** El orden que se guarda: lo que queda a la izquierda del sujetalibros. */
export const ordenDeSecuencia = (secuencia) => {
  const i = secuencia.indexOf(SEPARADOR);
  return i < 0 ? [...secuencia] : secuencia.slice(0, i);
};

export const mismoOrden = (a, b) => {
  const x = ordenDeSecuencia(a), y = ordenDeSecuencia(b);
  return x.length === y.length && x.every((id, i) => id === y[i]);
};

/** El elemento llevado al índice dado entre los demás. */
export function insertarEn(secuencia, id, indice) {
  const resto = secuencia.filter((x) => x !== id);
  const i = Math.max(0, Math.min(indice, resto.length));
  return [...resto.slice(0, i), id, ...resto.slice(i)];
}

/**
 * Dónde cae el libro arrastrado: su índice entre los demás elementos de la
 * fila. cajas: los centros ({ cx, cy, separador? }) de los demás, en orden.
 *  - De pie: cuenta cuántos quedan a la izquierda del puntero (estable: al
 *    pasar a uno, ese se corre para el otro lado y no vuelve a cruzarse).
 *  - Acostados (en pilas que suben): el más cercano; si el puntero está más
 *    arriba que su centro, va después (encima). Con el sujetalibros se mira
 *    solo si está a su izquierda o a su derecha.
 */
export function indiceDestino(cajas, punto, acostados) {
  if (!acostados) return cajas.filter((c) => c.cx < punto.x).length;
  if (!cajas.length) return 0;
  let mejor = 0, distancia = Infinity;
  cajas.forEach((c, i) => {
    const d = (c.cx - punto.x) ** 2 + (c.cy - punto.y) ** 2;
    if (d < distancia) { distancia = d; mejor = i; }
  });
  const c = cajas[mejor];
  const despues = c.separador ? punto.x > c.cx : punto.y < c.cy;
  return despues ? mejor + 1 : mejor;
}
