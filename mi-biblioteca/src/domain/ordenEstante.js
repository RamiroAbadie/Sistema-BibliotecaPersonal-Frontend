// ── El orden de los libros dentro de un estante ─────────────────────────────
// Opcional: cada libro puede tener una posición en su estante (de izquierda a
// derecha; en una mesa o una pila, de abajo hacia arriba) o no tener lugar.
// Primero van los que tienen lugar, en su orden; después el resto, por título
// (como se veía todo antes de ordenar). Solo importa el orden: puede haber
// saltos en los números (un libro que se fue deja su número libre).
//
// Entre los que tienen lugar puede haber espacios, para separar tandas: cada
// libro dice si tiene un espacio justo antes (espacioAntes).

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
  // Las tandas: un espacio antes de un libro (que no sea el primero) empieza otra
  const tandas = [];
  ubicados.forEach((l, k) => { if (k === 0 || l.espacioAntes) tandas.push([]); tandas.at(-1).push(l); });
  const t = tandas.findIndex((x) => x.includes(ubicados[i]));
  const enTanda = tandas[t];
  const j = enTanda.indexOf(ubicados[i]);
  return {
    numero: i + 1, total: ubicados.length, anterior: ubicados[i - 1] ?? null, siguiente: ubicados[i + 1] ?? null,
    tanda: tandas.length > 1 ? { numero: t + 1, total: tandas.length, puesto: j + 1, anterior: enTanda[j - 1] ?? null, siguiente: enTanda[j + 1] ?? null } : null,
  };
}

/**
 * «3.º desde la izquierda, entre «Rayuela» y «Ficciones»». En una mesa o una
 * pila: «2.º desde abajo, sobre «Rayuela» y debajo de «Ficciones»». Con
 * tandas: «3.º desde la izquierda, en la 2.ª tanda, …»; acostados, cada tanda
 * es una pila aparte y se cuenta dentro de ella: «1.º desde abajo de la 2.ª pila».
 */
export function suLugarTexto(lugar, tipo) {
  if (!lugar) return null;
  const { numero, anterior: a, siguiente: s, tanda } = lugar;
  const t = (l) => `«${l.titulo}»`;
  if (apilados(tipo)) {
    const [n, ab, ar] = tanda ? [tanda.puesto, tanda.anterior, tanda.siguiente] : [numero, a, s];
    const vecinos = [ab && `sobre ${t(ab)}`, ar && `debajo de ${t(ar)}`].filter(Boolean).join(" y ");
    return `${n}.º desde abajo${tanda ? ` de la ${tanda.numero}.ª pila` : ""}${vecinos ? `, ${vecinos}` : ""}`;
  }
  const vecinos = a && s ? `entre ${t(a)} y ${t(s)}` : a ? `a la derecha de ${t(a)}` : s ? `a la izquierda de ${t(s)}` : "";
  return `${numero}.º desde la izquierda${tanda ? `, en la ${tanda.numero}.ª tanda` : ""}${vecinos ? `, ${vecinos}` : ""}`;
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
// La fila es una secuencia: los IDs con lugar (y los espacios entre tandas),
// el sujetalibros (SEPARADOR) y los sin lugar. Soltar un libro a la izquierda
// del sujetalibros le da lugar; a la derecha, lo deja sin lugar. Un espacio
// soltado a la derecha se quita.

export const SEPARADOR = "sujetalibros";

const PREFIJO_ESPACIO = "espacio-";
export const esEspacio = (t) => typeof t === "string" && t.startsWith(PREFIJO_ESPACIO);
/** El espacio guardado justo antes de ese libro. */
const espacioAntesDe = (id) => `${PREFIJO_ESPACIO}${id}`;
let espaciosNuevos = 0;
/** Un espacio recién agregado (al guardar pasa a ser el de antes del libro que le sigue). */
export const nuevoEspacio = () => `${PREFIJO_ESPACIO}nuevo-${++espaciosNuevos}`;

/** La secuencia de la fila tal como se muestra. */
export function secuenciaDeFila(libros) {
  const { ubicados, sinLugar } = separarPorLugar(libros);
  const izq = [];
  ubicados.forEach((l, i) => {
    if (i > 0 && l.espacioAntes) izq.push(espacioAntesDe(l.idLibro));
    izq.push(l.idLibro);
  });
  return [...izq, SEPARADOR, ...sinLugar.map((l) => l.idLibro)];
}

/**
 * La secuencia como queda guardada: sin espacios al principio, al final, dos
 * seguidos o del lado de los sin lugar, y cada espacio con el nombre del
 * libro que le sigue (así no cambia cuando llega del servidor).
 */
export function normalizarSecuencia(secuencia) {
  const izq = [], der = [];
  let separado = false, pendiente = false;
  for (const t of secuencia) {
    if (t === SEPARADOR) separado = true;
    else if (esEspacio(t)) pendiente = !separado;
    else if (separado) der.push(t);
    else {
      if (pendiente && izq.length) izq.push(espacioAntesDe(t));
      pendiente = false;
      izq.push(t);
    }
  }
  return separado ? [...izq, SEPARADOR, ...der] : izq;
}

/** Lo que se manda a guardar: { libros, espacios } (los libros con un espacio justo antes). */
export function paraGuardar(secuencia) {
  const libros = [], espacios = [];
  for (const t of normalizarSecuencia(ordenDeSecuencia(secuencia))) {
    if (esEspacio(t)) espacios.push(Number(t.slice(PREFIJO_ESPACIO.length)));
    else libros.push(t);
  }
  return { libros, espacios };
}

/** Pone o saca el espacio justo antes del libro. */
export function alternarEspacioAntes(secuencia, id) {
  const i = secuencia.indexOf(id);
  if (i < 0) return secuencia;
  if (esEspacio(secuencia[i - 1])) return secuencia.filter((_, k) => k !== i - 1);
  return [...secuencia.slice(0, i), nuevoEspacio(), ...secuencia.slice(i)];
}

/** El orden que se guarda: lo que queda a la izquierda del sujetalibros. */
export const ordenDeSecuencia = (secuencia) => {
  const i = secuencia.indexOf(SEPARADOR);
  return i < 0 ? [...secuencia] : secuencia.slice(0, i);
};

const iguales = (x, y) => x.length === y.length && x.every((id, i) => id === y[i]);

/** Si las dos secuencias guardan lo mismo (el orden y los espacios). */
export const mismoOrden = (a, b) => {
  const x = paraGuardar(a), y = paraGuardar(b);
  return iguales(x.libros, y.libros) && iguales(x.espacios, y.espacios);
};

/**
 * Al soltar un libro entre los sin lugar: lo que se ve es lo que queda.
 *  - Si quedó en su puesto por título (o, de pie, al final de la fila), queda
 *    sin lugar: así se le saca el lugar a uno arrastrándolo.
 *  - Si no, ese orden es el real: de pie, toman lugar los sin lugar hasta él
 *    (se ordena de izquierda a derecha); acostados, todos los de la pila (una
 *    pila sin orden se ordena moviendo un libro dentro de ella).
 * porId: Map idLibro → libro (para los títulos).
 */
export function fijarAlSoltar(secuencia, id, porId, acostados) {
  const s = secuencia.indexOf(SEPARADOR);
  if (s < 0 || secuencia.indexOf(id) < s) return secuencia;
  const der = secuencia.slice(s + 1).filter((t) => !esEspacio(t));
  const k = der.indexOf(id);
  const porTitulo = [...der].sort((a, b) => compareText(porId.get(a)?.titulo, porId.get(b)?.titulo) || a - b);
  if (porTitulo.every((t, j) => t === der[j]) || (!acostados && k === der.length - 1)) return secuencia;
  const hasta = acostados ? der.length : k + 1;
  return [...secuencia.slice(0, s), ...der.slice(0, hasta), SEPARADOR, ...der.slice(hasta)];
}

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
 *    arriba que su centro, va después (encima). Con el sujetalibros (o un
 *    espacio entre pilas) se mira solo si está a su izquierda o a su derecha.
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
