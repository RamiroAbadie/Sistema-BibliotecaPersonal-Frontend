// Colores de tela de encuadernación para los lomos decorativos.
// Solo decoración (aria-hidden): nunca transmiten información por sí solos.
const SPINES = ["#24584A", "#8C2F2B", "#2F4A6B", "#B9852F", "#5B3A5E", "#3F6B3A", "#7A4B2A", "#4A5560"];

export function spineColor(seed) {
  const s = String(seed ?? "");
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0;
  return SPINES[h % SPINES.length];
}

const MIN_PAG = 40;
const MAX_PAG = 1200;

/**
 * Grosor relativo del lomo según las páginas, entre 0.6 (≤40 páginas) y 1.6
 * (≥1200), en escala logarítmica para que se note la diferencia entre 150 y
 * 500 páginas. Sin páginas cargadas: 1, un grosor neutro.
 */
export function spineWidth(paginas) {
  const p = Number(paginas);
  if (!p || p < 1) return 1;
  const t = (Math.log(p) - Math.log(MIN_PAG)) / (Math.log(MAX_PAG) - Math.log(MIN_PAG));
  return 0.6 + Math.min(1, Math.max(0, t));
}

/** Profundidad en px del canto de páginas para el libro con volumen de la ficha. */
export function spineDepth(paginas, base = 26) {
  return Math.round(base * spineWidth(paginas));
}

/** Altura relativa estable por libro (los libros de un estante no miden todos lo mismo). */
export function spineHeight(seed, min = 0.74, max = 0.98) {
  const s = String(seed ?? "");
  let h = 7;
  for (let i = 0; i < s.length; i++) h = (h * 17 + s.charCodeAt(i)) >>> 0;
  return min + ((h % 1000) / 1000) * (max - min);
}

/** Texto legible sobre una tela: tinta oscura sobre telas claras, papel sobre oscuras (contraste ≥ 4.5:1). */
export function inkFor(hex) {
  const n = parseInt(String(hex).replace("#", ""), 16);
  const lin = (c) => {
    const v = c / 255;
    return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  };
  const lum = 0.2126 * lin((n >> 16) & 255) + 0.7152 * lin((n >> 8) & 255) + 0.0722 * lin(n & 255);
  const papel = 0.94; // #FFF8EA aprox.
  const contrasteClaro = (papel + 0.05) / (lum + 0.05);
  return contrasteClaro >= 4.5 ? "#FFF8EA" : "#1F1B16";
}
