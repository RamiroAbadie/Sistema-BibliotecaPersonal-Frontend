// ── Comparación de textos como lo haría una persona ──────────────────────────
// Igual que Texto.normalizar del backend: sin mayúsculas, acentos ni puntuación.

export function normalize(value) {
  return String(value ?? "")
    .normalize("NFD")
    .replace(/\p{M}+/gu, "")
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();
}

/** Todas las palabras de la búsqueda tienen que aparecer en el texto. */
export function matchesQuery(haystack, query) {
  const terms = normalize(query).split(" ").filter(Boolean);
  if (!terms.length) return true;
  const text = normalize(haystack);
  return terms.every((t) => text.includes(t));
}

const collator = new Intl.Collator("es", { sensitivity: "base", numeric: true });
export const compareText = (a, b) => collator.compare(a ?? "", b ?? "");

export function plural(n, singular, pluralForm = `${singular}s`) {
  return `${n} ${n === 1 ? singular : pluralForm}`;
}

const relativo = new Intl.RelativeTimeFormat("es", { numeric: "auto" });

/** «hace 5 minutos», «ayer»… para fechas recientes. */
export function haceCuanto(fecha, ahora = Date.now()) {
  const seg = Math.round((new Date(fecha).getTime() - ahora) / 1000);
  if (Number.isNaN(seg)) return "";
  const abs = Math.abs(seg);
  if (abs < 60) return "recién";
  if (abs < 3600) return relativo.format(Math.round(seg / 60), "minute");
  if (abs < 86400) return relativo.format(Math.round(seg / 3600), "hour");
  return relativo.format(Math.round(seg / 86400), "day");
}
