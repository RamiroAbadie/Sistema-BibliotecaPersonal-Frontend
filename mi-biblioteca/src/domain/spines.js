// Colores de tela de encuadernación para los lomos decorativos.
// Solo decoración (aria-hidden): nunca transmiten información por sí solos.
const SPINES = ["#24584A", "#8C2F2B", "#2F4A6B", "#B9852F", "#5B3A5E", "#3F6B3A", "#7A4B2A", "#4A5560"];

export function spineColor(seed) {
  const s = String(seed ?? "");
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0;
  return SPINES[h % SPINES.length];
}

/** Grosor relativo del lomo según las páginas (entre 0.6 y 1.6). */
export function spineWidth(paginas) {
  if (!paginas) return 1;
  return Math.min(1.6, Math.max(0.6, Math.log10(paginas) - 1.1));
}
