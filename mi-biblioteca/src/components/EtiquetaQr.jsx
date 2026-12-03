import { memo, useMemo } from "react";
import { Box } from "@mui/material";
import { MARGEN_QR, matrizQr, trazoQr } from "../domain/qr";
import { logoDe, tintaDe } from "../domain/sello";

// ── La etiqueta QR de un libro ───────────────────────────────────────────────
// Un sello «ex libris»: el lema arriba, el QR con el logo en el centro y el
// nombre de la biblioteca abajo (y el título, para saber en qué libro va).
// Todas las medidas salen de una función de unidad `u(mm)`: en milímetros
// reales para imprimir y proporcionales a la hoja para la vista previa (ver
// las unidades en domain/sello.js).

const SERIF = '"Fraunces Variable", Georgia, serif';
const SANS = '"Atkinson Hyperlegible Next Variable", system-ui, sans-serif';


/** El QR con el logo del sello en el centro. Siempre tinta oscura sobre blanco. */
export const SelloQr = memo(function SelloQr({ url, sello, titulo, size = "100%" }) {
  const qr = useMemo(() => matrizQr(url), [url]);
  const d = useMemo(() => trazoQr(qr), [qr]);
  const tinta = tintaDe(sello);
  const lado = qr.n + 2 * MARGEN_QR;
  return (
    <svg
      viewBox={`0 0 ${lado} ${lado}`} width={size} height={size} role="img"
      aria-label={titulo ? `Código QR que abre «${titulo}»` : "Código QR"}
      style={{ display: "block", flexShrink: 0 }}
    >
      <rect width={lado} height={lado} fill="#FFFFFF" />
      <path d={d} fill={tinta} shapeRendering="crispEdges" />
      {qr.hueco && <LogoCentro hueco={qr.hueco} sello={sello} tinta={tinta} />}
    </svg>
  );
});

/** El logo, dentro del hueco (que ya está en blanco), con un borde blanco para que no se pegue a los módulos. */
function LogoCentro({ hueco, sello, tinta }) {
  const logo = logoDe(sello);
  const borde = 0.5;
  const x = hueco.desde + MARGEN_QR + borde;
  const lado = hueco.lado - 2 * borde;
  if (logo.id === "iniciales") {
    const letras = (sello?.iniciales || "B").slice(0, 3);
    const tam = lado * (letras.length === 1 ? 0.86 : letras.length === 2 ? 0.6 : 0.44);
    return (
      <g aria-hidden="true">
        <circle cx={x + lado / 2} cy={x + lado / 2} r={lado / 2} fill="none" stroke={tinta} strokeWidth={lado * 0.07} />
        <text
          x={x + lado / 2} y={x + lado / 2} textAnchor="middle" dominantBaseline="central"
          fontFamily={SERIF} fontWeight={700} fontSize={tam} fill={tinta}
          style={{ letterSpacing: letras.length > 1 ? "-0.03em" : 0 }}
        >
          {letras}
        </text>
      </g>
    );
  }
  return (
    <svg x={x} y={x} width={lado} height={lado} viewBox="0 0 24 24" aria-hidden="true">
      {logo.d.map((p, i) => <path key={i} d={p} fill={tinta} fillRule={logo.evenodd ? "evenodd" : "nonzero"} />)}
    </svg>
  );
}

/**
 * Una etiqueta. `m` son las medidas de medidasEtiqueta(); `u` la unidad.
 * `libro` puede faltar (muestra del sello): el QR apunta igual a una ficha.
 */
export function Etiqueta({ libro, url, sello, m, u, conTitulo = true, children }) {
  const tinta = tintaDe(sello);
  const k = m.qr / 30;
  return (
    <Box
      sx={{
        position: "relative", boxSizing: "border-box", width: u(m.ancho), height: u(m.alto), p: u(m.pad),
        display: "flex", flexDirection: "column", alignItems: "center", overflow: "hidden",
        bgcolor: "#FFFFFF", color: tinta, textAlign: "center",
        WebkitPrintColorAdjust: "exact", printColorAdjust: "exact",
        // Marco doble, como un sello de tinta (no toca el QR: el QR trae su propio margen blanco)
        "&::before": {
          content: '""', position: "absolute", inset: u(0.9 * k), borderRadius: u(1.8 * k), pointerEvents: "none",
          border: `${u(m.borde * 2.6)} double ${tinta}`,
        },
      }}
    >
      <Box sx={{
        fontFamily: SERIF, fontWeight: 600, fontSize: u(m.lema), lineHeight: 1.3, height: u(m.lema * 1.3),
        letterSpacing: "0.16em", textTransform: "uppercase", whiteSpace: "nowrap", overflow: "hidden", maxWidth: "100%",
        pl: "0.16em", // compensa el espaciado de la última letra
      }}>
        {sello?.lema ?? ""}
      </Box>
      <Box sx={{ mt: u(0.6 * k), mb: u(0.8 * k), width: u(m.qr), height: u(m.qr) }}>
        <SelloQr url={url} sello={sello} titulo={libro?.titulo} />
      </Box>
      <Box sx={{ height: u(m.nombre * 1.15 * 2), display: "flex", alignItems: "center", justifyContent: "center", maxWidth: "100%", flexShrink: 0 }}>
        <Box sx={{
          fontFamily: SERIF, fontWeight: 650, fontSize: u(m.nombre), lineHeight: 1.15, overflowWrap: "anywhere",
          display: "-webkit-box", WebkitLineClamp: 2, WebkitBoxOrient: "vertical", overflow: "hidden",
        }}>
          {sello?.nombre}
        </Box>
      </Box>
      {conTitulo && (
        <Box sx={{
          mt: u(0.4 * k), fontFamily: SANS, fontStyle: "italic", fontSize: u(m.titulo), lineHeight: 1.35, opacity: 0.82,
          whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis", maxWidth: "100%",
        }}>
          {libro?.titulo ?? "Título del libro"}
        </Box>
      )}
      {children}
    </Box>
  );
}

/**
 * Una hoja de etiquetas: grilla centrada con líneas de corte suaves. En
 * pantalla, `u` es proporcional a la hoja (que tiene que estar dentro de un
 * contenedor con container-type: inline-size).
 */
export function HojaEtiquetas({ items, m, u, sello, base, conTitulo, urlDe, accion, ultima, sx }) {
  return (
    <Box sx={{
      boxSizing: "border-box", width: u(m.papel.ancho), height: u(m.papel.alto), p: u(10),
      bgcolor: "#FFFFFF", overflow: "hidden",
      breakAfter: ultima ? "auto" : "page", breakInside: "avoid",
      display: "grid", gridTemplateColumns: `repeat(${m.columnas}, ${u(m.ancho)})`, gridAutoRows: u(m.alto),
      justifyContent: "center", alignContent: "start",
      ...sx,
    }}>
      {items.map((libro) => (
        <Box key={libro.idLibro} sx={{ position: "relative", outline: `${u(0.15)} dashed #CFC8BC`, outlineOffset: `-${u(0.075)}` }}>
          <Etiqueta libro={libro} url={urlDe(base, libro.idLibro)} sello={sello} m={m} u={u} conTitulo={conTitulo} />
          {accion?.(libro)}
        </Box>
      ))}
    </Box>
  );
}
