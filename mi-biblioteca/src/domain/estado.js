// ── Dónde está el ejemplar físico ────────────────────────────────────────────
// ubicacion es siempre el estante habitual (adonde vuelve). estado dice si
// está ahí (EN_ESTANTE) o afuera: LEYENDO (alguien lo está leyendo) o FUERA
// (salió del estante sin que nadie lo empiece). tenedor: quién lo tiene.
// Estar leyéndolo no es lo mismo que haberlo leído: eso es libro.lectores,
// la lista de perfiles que lo marcaron como leído.

import { aLaParte, deLaParte, parteEnFrase, parteTexto } from "./location";

export const ESTADOS = {
  EN_ESTANTE: "EN_ESTANTE",
  LEYENDO: "LEYENDO",
  FUERA: "FUERA",
};

/** ¿El perfil ya lo marcó como leído? */
export const loLeyo = (libro, perfil) => perfil?.idUsuario != null && (libro?.lectores ?? []).some((l) => l.idUsuario === perfil.idUsuario);

export const estaAfuera = (libro) => Boolean(libro?.estado) && libro.estado !== ESTADOS.EN_ESTANTE;

const esYo = (persona, perfil) => persona?.idUsuario != null && persona.idUsuario === perfil?.idUsuario;

/**
 * «Lo está leyendo Luli» / «Fuera del estante · lo tiene Luli». Para el perfil
 * activo: «Lo estás leyendo vos». null si está en su estante.
 */
export function estadoTexto(libro, perfil) {
  if (!estaAfuera(libro)) return null;
  const yo = esYo(libro.tenedor, perfil);
  const nombre = libro.tenedor?.nombre ?? "alguien";
  if (libro.estado === ESTADOS.LEYENDO) return yo ? "Lo estás leyendo vos" : `Lo está leyendo ${nombre}`;
  return yo ? "Fuera del estante · lo tenés vos" : `Fuera del estante · lo tiene ${nombre}`;
}

/** «Biblioteca del living, estante 2» */
export function lugarTexto(lugar) {
  if (!lugar) return "";
  const parte = parteEnFrase(lugar);
  return parte ? `${lugar.biblioteca}, ${parte}` : lugar.biblioteca;
}

/** «Estante habitual: Biblioteca del living, estante 2» */
export function habitualTexto(libro) {
  return libro?.ubicacion ? `Estante habitual: ${lugarTexto(libro.ubicacion)}` : "";
}

/**
 * La línea completa que se lee en la búsqueda y en la ficha:
 * «Lo está leyendo Luli · Estante habitual: Biblioteca del living, estante 2»
 * o, en el estante, «Biblioteca del living, estante 2».
 */
export function situacionTexto(libro, perfil) {
  const afuera = estadoTexto(libro, perfil);
  return afuera ? `${afuera} · ${habitualTexto(libro)}` : lugarTexto(libro?.ubicacion);
}

// ── Eventos del historial ────────────────────────────────────────────────────

const largo = (l) => {
  const parte = parteEnFrase(l);
  return parte ? `${l.biblioteca} · ${parte}` : l.biblioteca;
};

/**
 * El evento como oración, partida alrededor del título del libro para poder
 * enlazarlo: { antes, titulo, despues }. Usa los nombres guardados en el
 * evento (los de ese momento), no los actuales.
 *   «Alejandro movió Rayuela del estante 2 al estante 4 (Living)»
 *   «Luli sacó Rayuela para leerlo»
 *   «Teresa devolvió Rayuela a Living · estante 4»
 */
export function eventoPartes(e) {
  const actor = e.actor?.nombre ?? "Alguien";
  const titulo = e.libroTitulo;
  const tenedor = e.tenedor?.nombre;
  const mismaPersona = e.tenedor && e.actor && (e.tenedor.idUsuario != null
    ? e.tenedor.idUsuario === e.actor.idUsuario
    : e.tenedor.nombre === e.actor.nombre);

  switch (e.tipo) {
    case "AGREGADO":
      return { antes: `${actor} agregó`, titulo, despues: e.destino ? `en ${largo(e.destino)}` : "" };
    case "MOVIDO": {
      if (e.origen && e.destino && e.origen.biblioteca === e.destino.biblioteca && parteTexto(e.origen) && parteTexto(e.destino)) {
        return { antes: `${actor} movió`, titulo, despues: `${deLaParte(e.origen)} ${aLaParte(e.destino)} (${e.destino.biblioteca})` };
      }
      return { antes: `${actor} movió`, titulo, despues: `de ${e.origen ? largo(e.origen) : "su estante"} a ${e.destino ? largo(e.destino) : "otro estante"}` };
    }
    case "LEYENDO":
      if (!e.origen) return mismaPersona
        ? { antes: `${actor} empezó a leer`, titulo, despues: "" }
        : { antes: `${actor} anotó que ${tenedor} está leyendo`, titulo, despues: "" };
      return mismaPersona
        ? { antes: `${actor} sacó`, titulo, despues: "para leerlo" }
        : { antes: `${actor} anotó que ${tenedor} sacó`, titulo, despues: "para leerlo" };
    case "FUERA":
      if (!e.origen) return { antes: `${actor} anotó que ${mismaPersona ? "ya no está leyendo" : `${tenedor} ya no está leyendo`}`, titulo, despues: "(sigue fuera del estante)" };
      return mismaPersona
        ? { antes: `${actor} sacó`, titulo, despues: "del estante" }
        : { antes: `${actor} sacó`, titulo, despues: `del estante: lo tiene ${tenedor}` };
    case "DEVUELTO": {
      const donde = e.destino ? largo(e.destino) : "su estante";
      const quien = tenedor && !mismaPersona ? ` (lo tenía ${tenedor})` : "";
      return { antes: `${actor} devolvió`, titulo, despues: `a ${donde}${quien}` };
    }
    case "LEIDO":
      return mismaPersona || !tenedor
        ? { antes: `${actor} terminó de leer`, titulo, despues: "" }
        : { antes: `${actor} anotó que ${tenedor} terminó de leer`, titulo, despues: "" };
    case "ELIMINADO":
      return { antes: `${actor} eliminó`, titulo, despues: "del catálogo" };
    default:
      return { antes: actor, titulo, despues: "" };
  }
}

export function eventoTexto(e) {
  const { antes, titulo, despues } = eventoPartes(e);
  return [antes, titulo, despues].filter(Boolean).join(" ");
}

/** Detalle secundario: de dónde salió o el estante habitual nuevo. */
export function eventoDetalle(e) {
  if ((e.tipo === "LEYENDO" || e.tipo === "FUERA") && e.origen) return `Estaba en ${largo(e.origen)}`;
  if (e.tipo === "DEVUELTO" && e.origen) return `Nuevo estante habitual (antes: ${largo(e.origen)})`;
  if (e.tipo === "ELIMINADO" && e.origen) return `Su estante era ${largo(e.origen)}`;
  return null;
}

const fechaLarga = new Intl.DateTimeFormat("es-AR", { dateStyle: "long", timeStyle: "short" });
export const fechaCompleta = (iso) => {
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? "" : fechaLarga.format(d);
};
