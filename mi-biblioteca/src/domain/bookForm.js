// ── Modelo del formulario de libro ───────────────────────────────────────────
// Un único formulario para alta manual, alta desde foto y edición.
// Las reglas son las mismas que LibroRequest + LibroServiceImpl del backend y
// los errores usan las mismas claves (titulo, autores[0].sexo, ...), así un
// error del servidor cae exactamente en el mismo lugar que uno local.

import { newId } from "./ids";
import { normalize } from "./text";

export const MAX_TITULO = 255;
export const MAX_PAGINAS = 20000;
export const MAX_RELACIONES = 20;

/**
 * Cada lista (autores, editoriales, géneros) contiene elementos de tres tipos:
 *  - existente: { kind, key, id, nombre, detalle }      → se manda { idAutor }
 *  - nuevo:     { kind, key, nombre, sexo, pais }       → se crea al guardar
 *  - resolver:  { kind, key, detectado, candidatos[] }  → la foto leyó un nombre
 *               parecido a uno o más existentes: la persona tiene que elegir
 * Un "nuevo" que viene de la foto puede traer sexo y país ya buscados por la IA
 * (completadoIa: true) para que la persona solo los revise.
 */
export const ENTITIES = {
  autores: {
    idKey: "idAutor", nameKey: "nombre", detailKey: "pais",
    needsSexo: true, needsPais: true,
    label: "Autores", singular: "autor", article: "el autor", empty: "Agregá al menos un autor o marcá el libro como sin autor",
    nameRequired: "Ingresá el nombre del autor",
  },
  editoriales: {
    idKey: "idEditorial", nameKey: "nombre", detailKey: "pais",
    needsSexo: false, needsPais: true,
    label: "Editoriales", singular: "editorial", article: "la editorial", empty: "Agregá al menos una editorial",
    nameRequired: "Ingresá el nombre de la editorial",
  },
  generos: {
    idKey: "idGenero", nameKey: "descripcion", detailKey: null,
    needsSexo: false, needsPais: false,
    label: "Géneros", singular: "género", article: "el género", empty: "Agregá al menos un género",
    nameRequired: "Ingresá el nombre del género",
  },
};
export const ENTITY_NAMES = Object.keys(ENTITIES);

// ── Constructores de elementos ───────────────────────────────────────────────

export function existing(entity, catalogItem) {
  const cfg = ENTITIES[entity];
  return {
    kind: "existente",
    key: `e-${catalogItem[cfg.idKey]}`,
    id: catalogItem[cfg.idKey],
    nombre: catalogItem[cfg.nameKey],
    detalle: cfg.detailKey ? catalogItem[cfg.detailKey] ?? null : null,
  };
}

export function created(nombre, { sexo = "", pais = null } = {}) {
  const item = { kind: "nuevo", key: `n-${newId()}`, nombre: nombre.trim(), sexo: sexo ?? "", pais: pais ?? null };
  if (item.sexo || item.pais) item.completadoIa = true;
  return item;
}

export function toResolve(detectado, candidatos, datosNuevo = {}) {
  return { kind: "resolver", key: `r-${newId()}`, detectado, candidatos, datosNuevo };
}

/** País del catálogo con ese nombre (sin mayúsculas ni acentos) o uno nuevo con ese nombre. */
export function paisDesdeNombre(nombre, paises = []) {
  if (!nombre) return null;
  if (typeof nombre !== "string") return nombre;
  const match = paises.find((p) => normalize(p.nombre) === normalize(nombre));
  return match ?? { nombre };
}

/** Si el texto coincide exactamente con un único registro, se usa ese; si no, es nuevo. */
export function fromTypedText(entity, text, catalog) {
  const cfg = ENTITIES[entity];
  const target = normalize(text);
  const matches = catalog.filter((c) => normalize(c[cfg.nameKey]) === target);
  return matches.length === 1 ? existing(entity, matches[0]) : created(text);
}

// Mismos textos que AutoresOSinAutor del backend.
export const AUTORES_Y_SIN_AUTOR = "Marcaste el libro como sin autor: quitá los autores o desmarcá la opción";

/** Texto para mostrar los autores de un libro de la API (los sin autor dicen «Sin autor»). */
export function autoresTexto(libro) {
  return libro.autores?.length ? libro.autores.map((a) => a.nombre).join(", ") : "Sin autor";
}

// ── Estados iniciales ────────────────────────────────────────────────────────

/**
 * sinAutor: libro sin autor personal (anónimo, institucional u obra colectiva).
 * Es una decisión explícita: una lista de autores vacía sin esta marca es un error.
 */
export function emptyForm() {
  return { titulo: "", paginas: "", ubicacionId: null, autores: [], sinAutor: false, editoriales: [], generos: [] };
}

export function fromLibro(libro) {
  return {
    titulo: libro.titulo ?? "",
    paginas: libro.paginas != null ? String(libro.paginas) : "",
    ubicacionId: libro.ubicacion?.idUbicacion ?? null,
    autores: (libro.autores ?? []).map((a) => existing("autores", a)),
    sinAutor: !(libro.autores ?? []).length,
    editoriales: (libro.editoriales ?? []).map((e) => existing("editoriales", e)),
    generos: (libro.generos ?? []).map((g) => existing("generos", g)),
  };
}

/**
 * Convierte el borrador de /api/libros/analisis-foto en el estado del
 * formulario. Nunca elige la ubicación. Autores y editoriales nuevos llegan
 * con el sexo y el país que encontró la IA, para revisar.
 * sinAutor solo se marca si la IA reconoció una obra sin autor; si no encontró
 * al autor, la lista queda vacía y sin marcar (la persona tiene que decidir).
 */
export function fromDraft(draft, catalogs) {
  const convert = (entity, coincidencias) =>
    (coincidencias ?? []).map((c) => {
      const cfg = ENTITIES[entity];
      const lookup = (id) => catalogs[entity]?.find((x) => x[cfg.idKey] === id);
      const datosNuevo = {
        sexo: cfg.needsSexo && (c.sexo === "M" || c.sexo === "F") ? c.sexo : "",
        pais: cfg.needsPais ? paisDesdeNombre(c.pais, catalogs.paises) : null,
      };
      if (c.exacta && c.candidatos.length) {
        const item = lookup(c.candidatos[0].id);
        return existing(entity, item ?? { [cfg.idKey]: c.candidatos[0].id, [cfg.nameKey]: c.candidatos[0].nombre });
      }
      if (c.candidatos.length) {
        return toResolve(
          c.nombreDetectado,
          c.candidatos.map((k) => {
            const item = lookup(k.id);
            return { id: k.id, nombre: k.nombre, detalle: cfg.detailKey && item ? item[cfg.detailKey] : null };
          }),
          datosNuevo,
        );
      }
      return created(c.nombreDetectado, datosNuevo);
    });

  return {
    form: {
      ...emptyForm(),
      titulo: draft.titulo ?? "",
      paginas: draft.paginas != null ? String(draft.paginas) : "",
      autores: draft.sinAutor ? [] : convert("autores", draft.autores),
      sinAutor: Boolean(draft.sinAutor),
      editoriales: convert("editoriales", draft.editoriales),
      generos: convert("generos", draft.generosSugeridos),
    },
    detectados: {
      titulo: Boolean(draft.titulo),
      sinAutor: Boolean(draft.sinAutor),
      // "foto" (impresa) | "internet" (buscada, puede variar según la edición) | null
      paginas: draft.paginas == null ? null : draft.paginasFuente === "INTERNET" ? "internet" : "foto",
    },
    advertencias: draft.advertencias ?? [],
  };
}

/** Resuelve un elemento "resolver": eligió un candidato (id) o "nuevo" (null). */
export function resolveItem(entity, item, candidatoId, catalog) {
  if (candidatoId == null) return { ...created(item.detectado, item.datosNuevo), key: item.key };
  const cfg = ENTITIES[entity];
  const fromCatalog = catalog.find((c) => c[cfg.idKey] === candidatoId);
  const cand = item.candidatos.find((c) => c.id === candidatoId);
  return existing(entity, fromCatalog ?? { [cfg.idKey]: cand.id, [cfg.nameKey]: cand.nombre });
}

// ── Validación (misma que el backend) ────────────────────────────────────────

const quoted = (nombre, fallback) => (nombre?.trim() ? `«${nombre.trim()}»` : fallback);

export function validate(form) {
  const errors = {};
  const titulo = form.titulo.trim();
  if (!titulo) errors.titulo = "Ingresá el título";
  else if (titulo.length > MAX_TITULO) errors.titulo = `El título puede tener hasta ${MAX_TITULO} caracteres`;

  const paginasTxt = String(form.paginas ?? "").trim();
  if (!paginasTxt) errors.paginas = "Ingresá la cantidad de páginas";
  else if (!/^\d+$/.test(paginasTxt)) errors.paginas = "Las páginas tienen que ser un número entero";
  else if (Number(paginasTxt) < 1) errors.paginas = "Las páginas tienen que ser un número mayor a 0";
  else if (Number(paginasTxt) > MAX_PAGINAS) errors.paginas = `Las páginas no pueden superar ${MAX_PAGINAS}`;

  if (form.ubicacionId == null) errors.ubicacionId = "Elegí en qué biblioteca y estante va el libro";

  for (const entity of ENTITY_NAMES) {
    const cfg = ENTITIES[entity];
    const items = form[entity];
    if (entity === "autores" && form.sinAutor) {
      if (items.length) errors[entity] = AUTORES_Y_SIN_AUTOR;
      continue;
    }
    if (!items.length) errors[entity] = cfg.empty;
    else if (items.length > MAX_RELACIONES) errors[entity] = `Hasta ${MAX_RELACIONES} ${cfg.label.toLowerCase()} por libro`;

    items.forEach((item, i) => {
      const base = `${entity}[${i}]`;
      if (item.kind === "resolver") {
        errors[base] = `Elegí cuál es ${quoted(item.detectado)} o marcalo como nuevo`;
        return;
      }
      if (item.kind !== "nuevo") return;
      const de = quoted(item.nombre, `este ${cfg.singular}`);
      if (!item.nombre.trim()) errors[`${base}.${cfg.nameKey}`] = cfg.nameRequired;
      else if (item.nombre.trim().length > 255) errors[`${base}.${cfg.nameKey}`] = "El nombre puede tener hasta 255 caracteres";
      if (cfg.needsSexo && !item.sexo) errors[`${base}.sexo`] = `Elegí el sexo de ${de}`;
      if (cfg.needsPais && !(item.pais?.idPais || item.pais?.nombre?.trim())) errors[`${base}.pais`] = `Elegí el país de ${de}`;
    });
  }
  return errors;
}

// ── Payload para POST/PUT /api/libros ────────────────────────────────────────

/** {@code analisisFotoId}: solo en el alta, el análisis de foto del que salió el libro (deja de estar pendiente). */
export function toPayload(form, clientRequestId, analisisFotoId = null) {
  const relation = (entity) =>
    form[entity].map((item) => {
      const cfg = ENTITIES[entity];
      if (item.kind === "existente") return { [cfg.idKey]: item.id };
      const out = { [cfg.nameKey]: item.nombre.trim() };
      if (cfg.needsSexo) out.sexo = item.sexo;
      if (cfg.needsPais) {
        if (item.pais?.idPais) out.paisId = item.pais.idPais;
        else out.paisNombre = item.pais?.nombre?.trim();
      }
      return out;
    });

  return {
    titulo: form.titulo.trim(),
    paginas: Number(String(form.paginas).trim()),
    ubicacionId: form.ubicacionId,
    autores: relation("autores"),
    sinAutor: Boolean(form.sinAutor),
    generos: relation("generos"),
    editoriales: relation("editoriales"),
    ...(clientRequestId ? { clientRequestId } : {}),
    ...(analisisFotoId != null ? { analisisFotoId } : {}),
  };
}

/** Orden en que aparecen los campos en pantalla, para enfocar el primer error. */
export const FIELD_ORDER = ["titulo", "autores", "editoriales", "paginas", "generos", "ubicacionId"];

export function firstErrorField(errors) {
  const keys = Object.keys(errors);
  for (const f of FIELD_ORDER) if (keys.some((k) => k === f || k.startsWith(`${f}[`))) return f;
  return keys[0] ?? null;
}

/** Errores que pertenecen a una lista ("autores", "autores[0].sexo", ...). */
export function errorsFor(errors, entity) {
  return Object.fromEntries(Object.entries(errors).filter(([k]) => k === entity || k.startsWith(`${entity}[`)));
}

export function isDirty(form) {
  return Boolean(form.titulo.trim() || String(form.paginas).trim() || form.ubicacionId != null
    || form.autores.length || form.sinAutor || form.editoriales.length || form.generos.length);
}
