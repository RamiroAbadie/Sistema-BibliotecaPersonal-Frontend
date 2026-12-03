// ── El sello de la biblioteca ────────────────────────────────────────────────
// Lo que firma cada etiqueta QR, como el sello «ex libris» que algunas
// personas ponen en sus libros: nombre, lema, un logo en el centro del QR y el
// color de la tinta. Se guarda en el backend (/api/sello): es de toda la casa.

/**
 * Logos para el centro del QR: dibujos simples y llenos (se leen bien a 5 mm).
 * Trazos en una grilla de 24×24. Casi todos son de Material Icons (Apache 2.0);
 * el búho es propio. Con «iniciales» el logo es un monograma.
 */
export const LOGOS = [
  { id: "libro-abierto", nombre: "Libro abierto", d: ["m19 1-5 5v11l5-4.5zM1 6v14.65c0 .25.25.5.5.5.1 0 .15-.05.25-.05C3.1 20.45 5.05 20 6.5 20c1.95 0 4.05.4 5.5 1.5V6c-1.45-1.1-3.55-1.5-5.5-1.5S2.45 4.9 1 6m22 13.5V6c-.6-.45-1.25-.75-2-1v13.5c-1.1-.35-2.3-.5-3.5-.5-1.7 0-4.15.65-5.5 1.5v2c1.35-.85 3.8-1.5 5.5-1.5 1.65 0 3.35.3 4.75 1.05.1.05.15.05.25.05.25 0 .5-.25.5-.5z"] },
  {
    id: "buho", nombre: "Búho", evenodd: true,
    d: ["M4.5 3.2 8 6.1c1.2-.6 2.6-.9 4-.9s2.8.3 4 .9l3.5-2.9V13c0 4.7-3.4 8.3-7.5 8.3S4.5 17.7 4.5 13zM6.2 11a2.8 2.8 0 1 0 5.6 0 2.8 2.8 0 1 0-5.6 0m6 0a2.8 2.8 0 1 0 5.6 0 2.8 2.8 0 1 0-5.6 0M7.9 11.3a1.2 1.2 0 1 0 2.4 0 1.2 1.2 0 1 0-2.4 0m5.8 0a1.2 1.2 0 1 0 2.4 0 1.2 1.2 0 1 0-2.4 0M10.8 14.6h2.4L12 16.8zM8.6 18.2l1.7-1.1 1.7 1.1 1.7-1.1 1.7 1.1-.5.9-1.2-.8-1.7 1.1-1.7-1.1-1.2.8z"],
  },
  { id: "lector", nombre: "Lector", d: ["M12 11.55C9.64 9.35 6.48 8 3 8v11c3.48 0 6.64 1.35 9 3.55 2.36-2.19 5.52-3.55 9-3.55V8c-3.48 0-6.64 1.35-9 3.55M12 8c1.66 0 3-1.34 3-3s-1.34-3-3-3-3 1.34-3 3 1.34 3 3 3"] },
  { id: "pluma", nombre: "Pluma", d: ["M9 4v1.38c-.83-.33-1.72-.5-2.61-.5-1.79 0-3.58.68-4.95 2.05l3.33 3.33h1.11v1.11c.86.86 1.98 1.31 3.11 1.36V15H6v3c0 1.1.9 2 2 2h10c1.66 0 3-1.34 3-3V4zm-1.11 6.41V8.26H5.61L4.57 7.22a5.07 5.07 0 0 1 1.82-.34c1.34 0 2.59.52 3.54 1.46l1.41 1.41-.2.2c-.51.51-1.19.8-1.92.8-.47 0-.93-.12-1.33-.34M19 17c0 .55-.45 1-1 1s-1-.45-1-1v-2h-6v-2.59c.57-.23 1.1-.57 1.56-1.03l.2-.2L15.59 14H17v-1.41l-6-5.97V6h8z"] },
  { id: "arbol", nombre: "Árbol", d: ["M17 12h2L12 2 5.05 12H7l-3.9 6h6.92v4h3.96v-4H21z"] },
  { id: "bosque", nombre: "Bosque", d: ["M16 12 9 2 2 12h1.86L0 18h7v4h4v-4h7l-3.86-6z", "M20.14 12H22L15 2l-2.39 3.41L17.92 13h-1.95l3.22 5H24zM13 19h4v3h-4z"] },
  { id: "flor", nombre: "Flor", d: ["M12 22c4.97 0 9-4.03 9-9-4.97 0-9 4.03-9 9M5.6 10.25c0 1.38 1.12 2.5 2.5 2.5.53 0 1.01-.16 1.42-.44l-.02.19c0 1.38 1.12 2.5 2.5 2.5s2.5-1.12 2.5-2.5l-.02-.19c.4.28.89.44 1.42.44 1.38 0 2.5-1.12 2.5-2.5 0-1-.59-1.85-1.43-2.25.84-.4 1.43-1.25 1.43-2.25 0-1.38-1.12-2.5-2.5-2.5-.53 0-1.01.16-1.42.44l.02-.19C14.5 2.12 13.38 1 12 1S9.5 2.12 9.5 3.5l.02.19c-.4-.28-.89-.44-1.42-.44-1.38 0-2.5 1.12-2.5 2.5 0 1 .59 1.85 1.43 2.25-.84.4-1.43 1.25-1.43 2.25M12 5.5c1.38 0 2.5 1.12 2.5 2.5s-1.12 2.5-2.5 2.5S9.5 9.38 9.5 8s1.12-2.5 2.5-2.5M3 13c0 4.97 4.03 9 9 9 0-4.97-4.03-9-9-9"] },
  { id: "loto", nombre: "Loto", d: ["M15.49 9.63c-.18-2.79-1.31-5.51-3.43-7.63-2.14 2.14-3.32 4.86-3.55 7.63 1.28.68 2.46 1.56 3.49 2.63 1.03-1.06 2.21-1.94 3.49-2.63M12 15.45C9.85 12.17 6.18 10 2 10c0 5.32 3.36 9.82 8.03 11.49.63.23 1.29.4 1.97.51.68-.12 1.33-.29 1.97-.51C18.64 19.82 22 15.32 22 10c-4.18 0-7.85 2.17-10 5.45"] },
  { id: "estrella", nombre: "Estrella", d: ["M12 17.27 18.18 21l-1.64-7.03L22 9.24l-7.19-.61L12 2 9.19 8.63 2 9.24l5.46 4.73L5.82 21z"] },
  { id: "corazon", nombre: "Corazón", d: ["m12 21.35-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54z"] },
  { id: "luna", nombre: "Luna", d: ["M12 3c-4.97 0-9 4.03-9 9s4.03 9 9 9 9-4.03 9-9c0-.46-.04-.92-.1-1.36-.98 1.37-2.58 2.26-4.4 2.26-2.98 0-5.4-2.42-5.4-5.4 0-1.81.89-3.42 2.26-4.4-.44-.06-.9-.1-1.36-.1"] },
  { id: "sol", nombre: "Sol", d: ["m6.76 4.84-1.8-1.79-1.41 1.41 1.79 1.79zM4 10.5H1v2h3zm9-9.95h-2V3.5h2zm7.45 3.91-1.41-1.41-1.79 1.79 1.41 1.41zm-3.21 13.7 1.79 1.8 1.41-1.41-1.8-1.79zM20 10.5v2h3v-2zm-8-5c-3.31 0-6 2.69-6 6s2.69 6 6 6 6-2.69 6-6-2.69-6-6-6m-1 16.95h2V19.5h-2zm-7.45-3.91 1.41 1.41 1.79-1.8-1.41-1.41z"] },
  { id: "casa", nombre: "Casa", d: ["M12 3 6 7.58V6H4v3.11L1 11.4l1.21 1.59L4 11.62V21h7v-6h2v6h7v-9.38l1.79 1.36L23 11.4zm-2-2c0 1.66-1.34 3-3 3-.55 0-1 .45-1 1H4c0-1.66 1.34-3 3-3 .55 0 1-.45 1-1z"] },
  { id: "castillo", nombre: "Castillo", d: ["M21 9v2h-2V3h-2v2h-2V3h-2v2h-2V3H9v2H7V3H5v8H3V9H1v12h9v-3c0-1.1.9-2 2-2s2 .9 2 2v3h9V9zm-10 3H9V9h2zm4 0h-2V9h2z"] },
  { id: "velero", nombre: "Velero", d: ["M11 13.5V2L3 13.5zm10 0C21 6.5 14.5 1 12.5 1c0 0 1 3 1 6.5s-1 6-1 6zm1 1.5H2c.31 1.53 1.16 2.84 2.33 3.73.65-.27 1.22-.72 1.67-1.23.73.84 1.8 1.5 3 1.5s2.27-.66 3-1.5c.73.84 1.8 1.5 3 1.5s2.26-.66 3-1.5c.45.51 1.02.96 1.67 1.23 1.17-.89 2.02-2.2 2.33-3.73m0 8v-2h-1c-1.04 0-2.08-.35-3-1-1.83 1.3-4.17 1.3-6 0-1.83 1.3-4.17 1.3-6 0-.91.65-1.96 1-3 1H2v2h1c1.03 0 2.05-.25 3-.75 1.89 1 4.11 1 6 0 1.89 1 4.11 1 6 0 .95.5 1.97.75 3 .75z"] },
  { id: "ancla", nombre: "Ancla", d: ["m17 15 1.55 1.55c-.96 1.69-3.33 3.04-5.55 3.37V11h3V9h-3V7.82C14.16 7.4 15 6.3 15 5c0-1.65-1.35-3-3-3S9 3.35 9 5c0 1.3.84 2.4 2 2.82V9H8v2h3v8.92c-2.22-.33-4.59-1.68-5.55-3.37L7 15l-4-3v3c0 3.88 4.92 7 9 7s9-3.12 9-7v-3zM12 4c.55 0 1 .45 1 1s-.45 1-1 1-1-.45-1-1 .45-1 1-1"] },
  { id: "cafe", nombre: "Café", d: ["M20 3H4v10c0 2.21 1.79 4 4 4h6c2.21 0 4-1.79 4-4v-3h2c1.11 0 2-.9 2-2V5c0-1.11-.89-2-2-2m0 5h-2V5h2zM4 19h16v2H4z"] },
  { id: "nota", nombre: "Música", d: ["M12 3v10.55c-.59-.34-1.27-.55-2-.55-2.21 0-4 1.79-4 4s1.79 4 4 4 4-1.79 4-4V7h4V3z"] },
  { id: "diamante", nombre: "Diamante", d: ["M12.16 3h-.32L9.21 8.25h5.58zm4.3 5.25h5.16L19 3h-5.16zm4.92 1.5h-8.63V20.1zM11.25 20.1V9.75H2.62zM7.54 8.25 10.16 3H5L2.38 8.25z"] },
  { id: "iniciales", nombre: "Iniciales" },
];

/**
 * Tintas: todas muy oscuras sobre papel blanco (contraste ≥ 12:1, ver
 * sello.test.js). El QR se lee por contraste: no se ofrecen colores claros.
 */
export const TINTAS = [
  { id: "tinta", nombre: "Tinta negra", color: "#1F1B16" },
  { id: "azul", nombre: "Azul pluma", color: "#1B2C55" },
  { id: "bordo", nombre: "Bordó", color: "#4E1517" },
  { id: "verde", nombre: "Verde botella", color: "#173A2F" },
  { id: "sepia", nombre: "Sepia", color: "#3A2716" },
  { id: "violeta", nombre: "Violeta", color: "#2E1C49" },
];

export const SELLO_POR_DEFECTO = {
  nombre: "Mi Biblioteca", lema: "Ex libris", logo: "libro-abierto", iniciales: null, tinta: "tinta", direccion: null,
};

export const logoDe = (sello) => LOGOS.find((l) => l.id === sello?.logo) ?? LOGOS[0];
export const tintaDe = (sello) => (TINTAS.find((t) => t.id === sello?.tinta) ?? TINTAS[0]).color;

/** Iniciales sugeridas a partir del nombre: «Biblioteca de los Pérez» → «BP». */
export function inicialesSugeridas(nombre) {
  const vacias = new Set(["de", "del", "la", "las", "el", "los", "y", "mi", "biblioteca", "familia"]);
  const palabras = String(nombre ?? "").split(/\s+/).filter((p) => p && !vacias.has(p.toLowerCase()));
  const letras = palabras.map((p) => p.match(/\p{L}/u)?.[0]).filter(Boolean).join("");
  return (letras || String(nombre ?? "").match(/\p{L}/u)?.[0] || "B").slice(0, 3).toUpperCase();
}

// ── Hoja para imprimir ───────────────────────────────────────────────────────

/** Lado del QR impreso, en mm (con su margen blanco). El más chico sigue leyéndose bien con un celular. */
export const TAMANOS = [
  { id: "chica", nombre: "Chica", qr: 24 },
  { id: "mediana", nombre: "Mediana", qr: 30 },
  { id: "grande", nombre: "Grande", qr: 38 },
];

export const PAPELES = [
  { id: "a4", nombre: "A4", ancho: 210, alto: 297 },
  { id: "carta", nombre: "Carta", ancho: 216, alto: 279 },
];

/** Margen de la hoja (mm): la mayoría de las impresoras no imprime más cerca del borde. */
export const MARGEN_HOJA = 10;

/**
 * Medidas de una etiqueta (mm) y cuántas entran por hoja. La etiqueta es el
 * QR con el lema arriba y el nombre de la biblioteca (y el título) abajo.
 */
export function medidasEtiqueta(tamano, papel, conTitulo = true) {
  const t = TAMANOS.find((x) => x.id === tamano) ?? TAMANOS[1];
  const p = PAPELES.find((x) => x.id === papel) ?? PAPELES[0];
  const k = t.qr / 30;
  const m = {
    qr: t.qr,
    pad: 2.6 * k,
    lema: 2.5 * k,
    nombre: 3.1 * k,
    titulo: 2.2 * k,
    borde: 0.35 * k,
  };
  m.ancho = round(t.qr + 2 * m.pad);
  m.alto = round(m.pad + m.lema * 1.3 + 0.6 * k + t.qr + 0.8 * k + m.nombre * 1.15 * 2 + (conTitulo ? m.titulo * 1.35 + 0.4 * k : 0) + m.pad);
  const utilAncho = p.ancho - 2 * MARGEN_HOJA;
  const utilAlto = p.alto - 2 * MARGEN_HOJA;
  m.columnas = Math.max(1, Math.floor(utilAncho / m.ancho));
  m.filas = Math.max(1, Math.floor(utilAlto / m.alto));
  m.porHoja = m.columnas * m.filas;
  m.papel = p;
  return m;
}

const round = (x) => Math.round(x * 10) / 10;

/** Parte la lista en hojas. */
export function enHojas(items, porHoja) {
  const hojas = [];
  for (let i = 0; i < items.length; i += porHoja) hojas.push(items.slice(i, i + porHoja));
  return hojas;
}

// ── Unidades para dibujar las etiquetas ──────────────────────────────────────
// Las medidas son milímetros. Al imprimir van tal cual; en la vista previa de
// la hoja, proporcionales a su ancho (la hoja vive en un contenedor con
// container-type: inline-size); en una muestra suelta, en píxeles.

const r2 = (x) => Math.round(x * 100) / 100;
export const unidadPapel = (mm) => `${r2(mm)}mm`;
export const unidadHoja = (anchoPapel) => (mm) => `calc(${r2(mm)} * 100cqw / ${anchoPapel})`;
export const unidadPx = (escala) => (mm) => `${r2(mm * escala)}px`;
