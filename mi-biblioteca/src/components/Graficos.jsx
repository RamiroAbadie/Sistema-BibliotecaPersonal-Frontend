import { Link as RouterLink } from "react-router-dom";
import { Box, ButtonBase, Paper, Tooltip, Typography } from "@mui/material";
import { keyframes } from "@emotion/react";
import { EASE, alScrollear, sinReducir } from "./motion";
import { formatoNumero, porcentaje } from "../domain/estadisticas";
import { fondoSerie } from "./series";

// ── Piezas de los gráficos de la pantalla de Números ─────────────────────────
// Dibujados a mano (HTML + SVG): pocos tipos, la estética de la app y nada
// que descargar. Una sola serie → el verde del tema; los números van siempre
// en texto (nunca solo con color) y cada marca tiene su tooltip.

const crecerKf = keyframes`
  from { transform: scaleX(0); }
  to   { transform: scaleX(1); }
`;
const subirKf = keyframes`
  from { transform: scaleY(0); }
  to   { transform: scaleY(1); }
`;

const crecer = (i = 0) => sinReducir({ animation: `${crecerKf} .7s ${EASE} both`, animationDelay: `${120 + i * 60}ms`, transformOrigin: "left" });

/** Una sección de la pantalla: tarjeta con título (h2) y, opcional, una bajada y una acción. */
export function Seccion({ id, titulo, bajada, accion, children, sx }) {
  return (
    <Paper
      variant="outlined" component="section" aria-labelledby={`${id}-titulo`}
      sx={{ p: { xs: 2, sm: 3 }, borderRadius: 3, minWidth: 0, ...alScrollear, ...sx }}
    >
      <Box sx={{ display: "flex", alignItems: "baseline", justifyContent: "space-between", gap: 1, flexWrap: "wrap", mb: bajada ? 0.5 : 2 }}>
        <Typography id={`${id}-titulo`} variant="h3" component="h2">{titulo}</Typography>
        {accion}
      </Box>
      {bajada && <Typography color="text.secondary" sx={{ mb: 2 }}>{bajada}</Typography>}
      {children}
    </Paper>
  );
}

/** Un número grande con su etiqueta: la cifra es el gráfico. */
export function Cifra({ valor, etiqueta, detalle, icono }) {
  return (
    <Box sx={{ p: 2, borderRadius: 3, bgcolor: "background.paper", border: "1px solid", borderColor: "divider", minWidth: 0 }}>
      <Box sx={{ display: "flex", alignItems: "center", gap: 0.75, color: "text.secondary" }}>
        {icono && <Box aria-hidden sx={{ display: "grid", color: "madera.main", "& svg": { fontSize: 20 } }}>{icono}</Box>}
        <Typography variant="body2" fontWeight={700} noWrap>{etiqueta}</Typography>
      </Box>
      <Typography sx={{ fontFamily: (t) => t.typography.h1.fontFamily, fontWeight: 650, fontSize: { xs: "1.9rem", md: "2.3rem" }, lineHeight: 1.1, mt: 0.5 }}>
        {valor}
      </Typography>
      {detalle && <Typography variant="body2" color="text.secondary" sx={{ mt: 0.25 }}>{detalle}</Typography>}
    </Box>
  );
}

/**
 * Barras horizontales ordenadas (una serie). items: [{ clave, nombre, valor,
 * detalle?, to?, marca? }]. El largo es relativo al mayor; el número va al
 * final de cada barra y el detalle, en el tooltip. Con `to`, la fila entera es un link.
 */
export function Barras({ items, unidad = ["libro", "libros"], etiqueta }) {
  const max = Math.max(1, ...items.map((i) => i.valor));
  return (
    <Box component="ol" aria-label={etiqueta} sx={{ listStyle: "none", m: 0, p: 0, display: "grid", gap: 0.5 }}>
      {items.map((item, i) => {
        const texto = `${formatoNumero(item.valor)} ${item.valor === 1 ? unidad[0] : unidad[1]}`;
        const fila = (
          <Box sx={{ width: "100%", py: 0.75, px: 1, minWidth: 0 }}>
            <Box sx={{ display: "flex", alignItems: "baseline", gap: 1, minWidth: 0 }}>
              {item.marca && <Box aria-hidden sx={{ flexShrink: 0, display: "grid", alignSelf: "center" }}>{item.marca}</Box>}
              <Typography component="span" sx={{ flex: 1, minWidth: 0, fontWeight: 600 }} noWrap title={item.nombre}>{item.nombre}</Typography>
              <Typography component="span" variant="body2" sx={{ fontWeight: 700, flexShrink: 0, fontVariantNumeric: "tabular-nums" }}>{texto}</Typography>
            </Box>
            <Box aria-hidden sx={{ mt: 0.5, height: 8, borderRadius: 4, bgcolor: "action.hover", overflow: "hidden" }}>
              <Box sx={{ height: "100%", width: `${(100 * item.valor) / max}%`, minWidth: item.valor > 0 ? 6 : 0, bgcolor: "primary.main", borderRadius: "0 4px 4px 0", ...crecer(i) }} />
            </Box>
          </Box>
        );
        return (
          <li key={item.clave ?? item.nombre}>
            <Tooltip title={item.detalle ?? texto} placement="top-end" describeChild>
              {item.to ? (
                <ButtonBase component={RouterLink} to={item.to} focusRipple sx={{
                  width: "100%", textAlign: "left", borderRadius: 2, transition: "background-color .2s",
                  "@media (hover: hover)": { "&:hover": { bgcolor: "action.hover" } },
                }}>
                  {fila}
                </ButtonBase>
              ) : (
                <Box tabIndex={0} sx={{ borderRadius: 2, "@media (hover: hover)": { "&:hover": { bgcolor: "action.hover" } } }}>{fila}</Box>
              )}
            </Tooltip>
          </li>
        );
      })}
    </Box>
  );
}

/** Anillo de porcentaje (0–100) con la cifra al centro. */
export function Anillo({ valor, tamano = 132, etiqueta, children }) {
  const r = 52;
  const c = 2 * Math.PI * r;
  const v = Math.max(0, Math.min(100, valor));
  return (
    <Box role="img" aria-label={etiqueta} sx={{ position: "relative", width: tamano, height: tamano, flexShrink: 0 }}>
      <Box component="svg" viewBox="0 0 120 120" sx={{ width: "100%", height: "100%", transform: "rotate(-90deg)" }}>
        <Box component="circle" cx="60" cy="60" r={r} fill="none" strokeWidth="12" sx={{ stroke: "var(--mui-palette-action-hover)" }} />
        {v > 0 && (
          <Box component="circle" cx="60" cy="60" r={r} fill="none" strokeWidth="12" strokeLinecap="round"
            strokeDasharray={`${(c * v) / 100} ${c}`}
            sx={{ stroke: "var(--mui-palette-primary-main)", transition: `stroke-dasharray .8s ${EASE}` }} />
        )}
      </Box>
      <Box aria-hidden sx={{ position: "absolute", inset: 0, display: "grid", placeItems: "center", textAlign: "center" }}>
        {children ?? (
          <Typography sx={{ fontFamily: (t) => t.typography.h1.fontFamily, fontWeight: 650, fontSize: tamano * 0.22 }}>{v}%</Typography>
        )}
      </Box>
    </Box>
  );
}

/**
 * Barra partida al 100 % con leyenda: partes [{ clave, etiqueta, valor, serie }].
 * Los segmentos se separan con 2 px de papel; la leyenda lleva la cifra y el %.
 */
export function BarraPartida({ partes, etiqueta }) {
  const total = partes.reduce((s, p) => s + p.valor, 0);
  const visibles = partes.filter((p) => p.valor > 0);
  return (
    <Box>
      <Box role="img" aria-label={etiqueta} sx={{ display: "flex", gap: "2px", height: 28, borderRadius: 1, overflow: "hidden", bgcolor: "background.paper" }}>
        {visibles.map((p, i) => (
          <Tooltip key={p.clave} title={`${p.etiqueta}: ${formatoNumero(p.valor)} (${porcentaje(p.valor, total)} %)`}>
            <Box sx={[{ flexGrow: p.valor, flexBasis: 0, minWidth: 4, ...crecer(i) }, fondoSerie(p.serie)]} />
          </Tooltip>
        ))}
      </Box>
      <Box component="ul" sx={{ listStyle: "none", m: 0, p: 0, mt: 1.5, display: "flex", flexWrap: "wrap", gap: { xs: 1.5, sm: 3 } }}>
        {partes.map((p) => (
          <Box component="li" key={p.clave} sx={{ display: "flex", alignItems: "center", gap: 1 }}>
            <Box aria-hidden sx={[{ width: 12, height: 12, borderRadius: "3px", flexShrink: 0 }, fondoSerie(p.serie)]} />
            <Typography variant="body2">
              <Box component="span" sx={{ fontWeight: 700 }}>{p.etiqueta}</Box>{" "}
              {formatoNumero(p.valor)} <Box component="span" sx={{ color: "text.secondary" }}>({porcentaje(p.valor, total)} %)</Box>
            </Typography>
          </Box>
        ))}
      </Box>
    </Box>
  );
}

/**
 * Columnas (histograma de una serie): items [{ clave, etiqueta, valor }].
 * El contenedor incluye la banda de etiquetas: nada queda cortado.
 */
export function Columnas({ items, alto = 150, etiqueta, unidad = ["libro", "libros"] }) {
  const max = Math.max(1, ...items.map((i) => i.valor));
  return (
    <Box component="ol" aria-label={etiqueta} sx={{ listStyle: "none", m: 0, p: 0, display: "grid", gridTemplateColumns: `repeat(${items.length}, minmax(0, 1fr))`, gap: { xs: 0.75, sm: 1.5 }, alignItems: "end" }}>
      {items.map((item, i) => (
        <Tooltip key={item.clave} title={`${item.etiqueta} páginas: ${formatoNumero(item.valor)} ${item.valor === 1 ? unidad[0] : unidad[1]}`} describeChild>
          <Box component="li" tabIndex={0} sx={{ display: "flex", flexDirection: "column", alignItems: "stretch", minWidth: 0, borderRadius: 1, outlineOffset: 2 }}>
            <Typography variant="body2" sx={{ textAlign: "center", fontWeight: 700, mb: 0.5, fontVariantNumeric: "tabular-nums" }}>{formatoNumero(item.valor)}</Typography>
            <Box sx={{ height: alto, display: "flex", alignItems: "flex-end", borderBottom: "1px solid", borderColor: "divider" }}>
              <Box sx={{
                width: "100%", height: `${(100 * item.valor) / max}%`, minHeight: item.valor > 0 ? 4 : 0, bgcolor: "primary.main", borderRadius: "4px 4px 0 0",
                ...sinReducir({ animation: `${subirKf} .7s ${EASE} both`, animationDelay: `${120 + i * 70}ms`, transformOrigin: "bottom" }),
              }} />
            </Box>
            <Typography variant="body2" color="text.secondary" sx={{ textAlign: "center", mt: 0.75, lineHeight: 1.2, fontSize: { xs: "0.72rem", sm: "0.85rem" } }}>
              {item.etiqueta}
            </Typography>
          </Box>
        </Tooltip>
      ))}
    </Box>
  );
}

/**
 * Las letras con las que empiezan los títulos. Cuanto más libros, más intenso
 * el verde (una sola tinta, de claro a oscuro); las que faltan quedan en papel.
 * Cada letra lleva la cantidad en texto.
 */
export function Abecedario({ letras }) {
  const max = Math.max(1, ...letras.map((l) => l.libros));
  return (
    <Box component="ul" aria-label="Libros por la letra con la que empieza el título" sx={{
      listStyle: "none", m: 0, p: 0, display: "grid", gap: 0.75,
      gridTemplateColumns: { xs: "repeat(7, minmax(0, 1fr))", sm: "repeat(10, minmax(0, 1fr))", md: "repeat(14, minmax(0, 1fr))" },
    }}>
      {letras.map((l) => {
        const t = l.libros / max;
        const fuerte = t > 0.6; // tinta clara solo sobre los verdes más intensos (contraste)
        return (
          <Tooltip key={l.letra} title={`${l.letra === "#" ? "Números y signos" : l.letra}: ${l.libros === 1 ? "1 libro" : `${formatoNumero(l.libros)} libros`}`}>
            <Box component="li" tabIndex={0} aria-label={`${l.letra === "#" ? "Números y signos" : l.letra}: ${l.libros} ${l.libros === 1 ? "libro" : "libros"}`} sx={{
              aspectRatio: "1", borderRadius: 2, display: "grid", placeItems: "center", alignContent: "center", gap: 0, minWidth: 0,
              border: "1px solid", borderColor: l.libros ? "transparent" : "divider",
              bgcolor: l.libros ? `color-mix(in srgb, var(--mui-palette-primary-main) ${Math.round(14 + t * 86)}%, var(--mui-palette-background-paper))` : "transparent",
              color: l.libros ? (fuerte ? "primary.contrastText" : "text.primary") : "text.disabled",
              transition: `transform .2s ${EASE}`, "@media (hover: hover)": { "&:hover": { transform: "scale(1.08)" } },
            }}>
              <Typography aria-hidden sx={{ fontFamily: (th) => th.typography.h1.fontFamily, fontWeight: 650, fontSize: { xs: "1.05rem", sm: "1.2rem" }, lineHeight: 1 }}>{l.letra}</Typography>
              <Typography aria-hidden sx={{ fontSize: "0.7rem", fontWeight: 700, lineHeight: 1.2, opacity: l.libros ? 0.9 : 0.7 }}>{l.libros}</Typography>
            </Box>
          </Tooltip>
        );
      })}
    </Box>
  );
}
