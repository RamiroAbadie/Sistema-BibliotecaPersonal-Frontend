// Colores de las series de los gráficos (ver Graficos.jsx).

/**
 * Serie de dos categorías (autoras / autores): azul y naranja, pasos validados
 * para daltonismo sobre el papel claro (#FFFDF8) y el oscuro (#211D18).
 */
export const SERIES = {
  azul: { light: "#2a74b8", dark: "#4f95d9" },
  naranja: { light: "#d9692b", dark: "#e0773a" },
  gris: { light: "#A39A8C", dark: "#6B6359" },
};

/** sx de fondo para un color de SERIES, con su paso de modo oscuro. */
export const fondoSerie = (serie) => (t) => ({ bgcolor: serie.light, ...t.applyStyles("dark", { bgcolor: serie.dark }) });
