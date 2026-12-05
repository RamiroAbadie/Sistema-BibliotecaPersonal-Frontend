// ── Ubicación física ─────────────────────────────────────────────────────────
// Convención de la casa: el estante 1 es el de abajo (a la izquierda, si el
// mueble tiene varias columnas). Un lugar de una sola parte (una mesa, una
// caja) se nombra solo con el nombre del lugar.

import { enOrdenDelEstante } from "./ordenEstante";

export { posicionTexto } from "./muebles";

/**
 * Cómo se llama la parte: «Estante 2», «Nivel 1», un nombre propio, o null
 * si el lugar tiene una sola. Sirve para ubicaciones de libros y para los
 * lugares guardados en el historial (con un backend anterior, «Estante N»).
 */
export function parteTexto(lugar) {
  if (!lugar) return null;
  if (lugar.etiqueta !== undefined) return lugar.etiqueta;
  return lugar.estante != null ? `Estante ${lugar.estante}` : null;
}

const GENERICA = /^(Estante|Nivel|Caja|Pila) (\d+)$/;
const FEMENINAS = new Set(["Caja", "Pila"]);

/** «estante 2» (en minúscula dentro de una oración) o el nombre propio tal cual. */
export function parteEnFrase(lugar) {
  const p = parteTexto(lugar);
  if (!p) return null;
  return GENERICA.test(p) ? p[0].toLowerCase() + p.slice(1) : p;
}

/** «del estante 2», «de la caja 3», «de Revistas». */
export function deLaParte(lugar) {
  const p = parteTexto(lugar);
  const m = p?.match(GENERICA);
  if (!m) return `de ${p}`;
  return `${FEMENINAS.has(m[1]) ? "de la" : "del"} ${parteEnFrase(lugar)}`;
}

/** «al estante 4», «a la caja 1», «a Revistas». */
export function aLaParte(lugar) {
  const p = parteTexto(lugar);
  const m = p?.match(GENERICA);
  if (!m) return `a ${p}`;
  return `${FEMENINAS.has(m[1]) ? "a la" : "al"} ${parteEnFrase(lugar)}`;
}

/** «Living · Estante 2», o solo «Mesa de luz». */
export function locationLabel(ubicacion) {
  if (!ubicacion) return "Sin ubicación";
  const p = parteTexto(ubicacion);
  return p ? `${ubicacion.biblioteca} · ${p}` : ubicacion.biblioteca;
}

export function findShelf(bibliotecas, idUbicacion) {
  for (const b of bibliotecas ?? []) {
    const e = b.estantes.find((x) => x.idUbicacion === idUbicacion);
    if (e) return { biblioteca: b, estante: e };
  }
  return null;
}

/** { [idUbicacion]: libro[] }, cada estante en su orden (ver ordenEstante.js). */
export function groupByShelf(libros) {
  const map = {};
  for (const l of libros ?? []) (map[l.ubicacion?.idUbicacion] ??= []).push(l);
  for (const k of Object.keys(map)) map[k] = enOrdenDelEstante(map[k]);
  return map;
}
