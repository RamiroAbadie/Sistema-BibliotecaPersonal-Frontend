import QRCode from "qrcode";

// ── QR de las etiquetas ──────────────────────────────────────────────────────
// Lo primero es que se lea: el sello es un adorno. Por eso:
// - Corrección de errores H (recupera ~30 % del código): aguanta el logo del
//   centro y además el desgaste de una etiqueta pegada en un libro.
// - El logo va en un hueco cuadrado chico (≈ 1/4 del ancho, ≈ 6 % de la
//   superficie), sin tapar nunca un patrón de función (los «ojos» de las
//   esquinas, la línea de sincronismo, los patrones de alineación, la
//   información de formato y versión). Si no entra sin tocarlos, va sin logo.
// - Módulos cuadrados, tinta oscura sobre blanco y 4 módulos de margen
//   blanco alrededor (la «zona silenciosa» que piden los lectores).
// - La dirección es corta (/l/ID): menos datos, módulos más grandes en el papel.

/** Zona silenciosa, en módulos. */
export const MARGEN_QR = 4;

/** Ancho máximo del hueco para el logo, como fracción del QR (sin margen). */
const HUECO_MAX = 0.26;
/** Hueco más chico que vale la pena (en módulos): menos que esto, sin logo. */
const HUECO_MIN = 5;
/** Tope de superficie de datos que puede ocupar el hueco (H recupera ~30 %). */
const PRESUPUESTO = 0.08;

/** Dirección que va dentro del QR de un libro: corta, abre su ficha. */
export function urlEtiqueta(base, idLibro) {
  return `${String(base).replace(/\/+$/, "")}/l/${idLibro}`;
}

/** La dirección de la app a usar: la del sello o, si no hay, la del navegador. */
export function direccionBase(sello, origen = window.location.origin) {
  return sello?.direccion || origen;
}

/** ¿Esta dirección no abre desde otro dispositivo (localhost, 127.x)? */
export function esDireccionLocal(base) {
  try {
    const host = new URL(base).hostname;
    return host === "localhost" || host.endsWith(".localhost") || /^127\./.test(host) || host === "[::1]" || host === "::1";
  } catch {
    return true;
  }
}

/**
 * Matriz del QR, con o sin hueco para el logo.
 * @returns {{ n: number, version: number, oscuro: (fila: number, col: number) => boolean,
 *             hueco: null | { desde: number, lado: number } }}
 *   n: módulos por lado (sin margen). hueco: cuadrado centrado, en módulos.
 */
export function matrizQr(texto, { conLogo = true } = {}) {
  const qr = QRCode.create(texto, { errorCorrectionLevel: "H" });
  const m = qr.modules;
  const n = m.size;
  const hueco = conLogo ? huecoCentral(m) : null;
  const enHueco = (f, c) => hueco && f >= hueco.desde && f < hueco.desde + hueco.lado && c >= hueco.desde && c < hueco.desde + hueco.lado;
  return {
    n,
    version: qr.version,
    hueco,
    oscuro: (f, c) => !enHueco(f, c) && m.get(f, c) === 1,
  };
}

/** El hueco más grande (lado impar, centrado) que no toca patrones de función y entra en el presupuesto. */
function huecoCentral(m) {
  const n = m.size;
  let datos = 0;
  for (let f = 0; f < n; f++) for (let c = 0; c < n; c++) if (!m.isReserved(f, c)) datos++;

  // n siempre es impar (17 + 4·versión): con un lado impar queda exactamente centrado
  let lado = Math.floor(n * HUECO_MAX);
  if (lado % 2 === 0) lado--;
  for (; lado >= HUECO_MIN; lado -= 2) {
    const desde = (n - lado) / 2;
    if (lado * lado > datos * PRESUPUESTO) continue;
    let libre = true;
    for (let f = desde; f < desde + lado && libre; f++) {
      for (let c = desde; c < desde + lado; c++) {
        if (m.isReserved(f, c)) { libre = false; break; }
      }
    }
    if (libre) return { desde, lado };
  }
  return null;
}

/**
 * Trazo SVG de los módulos oscuros, con el margen incluido (coordenadas en
 * módulos): un rectángulo por cada tramo horizontal, sin costuras entre módulos.
 */
export function trazoQr({ n, oscuro }) {
  let d = "";
  for (let f = 0; f < n; f++) {
    let c = 0;
    while (c < n) {
      if (!oscuro(f, c)) { c++; continue; }
      const inicio = c;
      while (c < n && oscuro(f, c)) c++;
      d += `M${inicio + MARGEN_QR} ${f + MARGEN_QR}h${c - inicio}v1h${inicio - c}z`;
    }
  }
  return d;
}
