// ── Ubicación física ─────────────────────────────────────────────────────────
// Convención de la casa: el estante 1 es el de más abajo.

export function locationLabel(ubicacion) {
  if (!ubicacion) return "Sin ubicación";
  return `${ubicacion.biblioteca} · Estante ${ubicacion.estante}`;
}

/** "Estante 2 de 6, contando desde abajo" (o "el de arriba de todo"). */
export function shelfPosition(estante, total) {
  if (!total) return `Estante ${estante}`;
  if (total === 1) return "Único estante";
  if (estante === 1) return `Estante 1 de ${total}: el de abajo de todo`;
  if (estante === total) return `Estante ${estante} de ${total}: el de arriba de todo`;
  return `Estante ${estante} de ${total}, contando desde abajo`;
}

export function findShelf(bibliotecas, idUbicacion) {
  for (const b of bibliotecas ?? []) {
    const e = b.estantes.find((x) => x.idUbicacion === idUbicacion);
    if (e) return { biblioteca: b, estante: e };
  }
  return null;
}

/** { [idUbicacion]: libro[] } */
export function groupByShelf(libros) {
  const map = {};
  for (const l of libros ?? []) (map[l.ubicacion?.idUbicacion] ??= []).push(l);
  return map;
}
