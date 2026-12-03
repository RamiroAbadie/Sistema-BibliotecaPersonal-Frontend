import { Box, ButtonBase, Typography } from "@mui/material";
import { spineColor, spineHeight, spineWidth } from "../domain/spines";
import { estaAfuera } from "../domain/estado";
import { EASE, EASE_REBOTE, pulso } from "./motion";

/**
 * Dibujo del mueble con sus estantes, de arriba (número más alto) hacia abajo
 * (estante 1). Marca el estante resaltado (con borde punteado si el libro de
 * la ficha está afuera: es su lugar, pero no está). Si recibe onSelect, cada
 * estante es un botón (accesible por teclado); si no, es una imagen con
 * descripción.
 *
 * Volumen con CSS: el fondo de cada estante es más oscuro arriba (la sombra
 * del de arriba), los lomos tienen luz desde la izquierda y la tabla un canto
 * claro y sombra hacia abajo.
 *
 * booksByShelf: { [idUbicacion]: libro[] } opcional para dibujar lomos reales.
 * Solo se dibujan los presentes: los que están afuera no ocupan lugar.
 */
export default function BookcaseDiagram({ biblioteca, highlightId, ausente = false, onSelect, booksByShelf, size = "md" }) {
  const shelves = [...biblioteca.estantes].sort((a, b) => b.estante - a.estante);
  const rowH = size === "sm" ? 16 : size === "lg" ? 40 : 28;
  const maxSpines = size === "sm" ? 14 : 24;
  const highlighted = shelves.find((s) => s.idUbicacion === highlightId);
  const description = highlighted
    ? `${biblioteca.nombre}: ${shelves.length} estantes; ${ausente ? "el estante habitual del libro es" : "el libro está en"} el estante ${highlighted.estante}, contando desde abajo.`
    : `${biblioteca.nombre}: ${shelves.length} estantes.`;

  return (
    <Box
      role={onSelect ? "group" : "img"}
      aria-label={description}
      sx={{
        p: size === "sm" ? 0.75 : 1, pb: size === "sm" ? 1 : 1.5, borderRadius: 1.5,
        bgcolor: "madera.light", border: "3px solid", borderColor: "madera.main",
        // marco con algo de cuerpo: luz arriba a la izquierda, sombra al piso
        backgroundImage: "linear-gradient(135deg, rgba(255,255,255,.18), transparent 40%, rgba(0,0,0,.12))",
        boxShadow: "inset 0 0 0 1px rgba(0,0,0,.08), 0 6px 14px -6px rgba(0,0,0,.35)",
        display: "flex", flexDirection: "column", gap: size === "sm" ? 0.5 : 0.75,
      }}
    >
      {shelves.map((s) => {
        const active = s.idUbicacion === highlightId;
        const books = booksByShelf?.[s.idUbicacion]?.filter((b) => !estaAfuera(b));
        const count = books?.length ?? s.cantidadLibros;
        const fuera = booksByShelf ? (booksByShelf[s.idUbicacion]?.length ?? 0) - count : s.cantidadFuera ?? 0;
        const spines = books
          ? books.slice(0, maxSpines).map((b) => ({ key: b.idLibro, color: spineColor(b.titulo), w: spineWidth(b.paginas), h: spineHeight(b.titulo) }))
          : Array.from({ length: Math.min(count, maxSpines) }, (_, i) => ({ key: i, color: spineColor(`${s.idUbicacion}-${i}`), w: 1, h: 0.7 + ((i * 37) % 30) / 100 }));

        const content = (
          <>
            <Box aria-hidden sx={{ display: "flex", alignItems: "flex-end", gap: "2px", height: "100%", overflow: "hidden", flex: 1, px: 0.5 }}>
              {spines.map((sp, i) => (
                <Box key={sp.key} className="lomito" style={{ transitionDelay: `${Math.min(i, 20) * 14}ms` }} sx={{
                  transformOrigin: "bottom center", transition: `transform .3s ${EASE_REBOTE}, opacity .25s`,
                  width: (size === "sm" ? 4 : 7) * sp.w, flexShrink: 0, bgcolor: sp.color, borderRadius: "2px 2px 0 0",
                  height: `${Math.round(sp.h * 100)}%`, opacity: active || !highlightId ? 1 : 0.55,
                  backgroundImage: "linear-gradient(90deg, rgba(0,0,0,.25), rgba(255,255,255,.18) 35%, rgba(0,0,0,.2))",
                }} />
              ))}
            </Box>
            {size !== "sm" && (
              <Typography aria-hidden variant="caption" sx={{ px: 0.75, fontWeight: 700, color: active && !ausente ? "primary.contrastText" : "text.secondary", whiteSpace: "nowrap" }}>
                {s.estante}
              </Typography>
            )}
          </>
        );

        const shelfSx = {
          height: rowH, width: "100%", display: "flex", alignItems: "stretch", borderRadius: 0.75, position: "relative",
          bgcolor: active && !ausente ? "primary.main" : "background.paper",
          backgroundImage: active && !ausente ? "none" : "linear-gradient(180deg, rgba(0,0,0,.16), transparent 45%)",
          borderBottom: "4px solid", borderColor: active ? "primary.dark" : "madera.main",
          boxShadow: "0 3px 3px -2px rgba(0,0,0,.3)",
          outline: active ? `3px ${ausente ? "dashed" : "solid"} var(--mui-palette-${ausente ? "secondary" : "madera"}-main)` : "none",
          outlineOffset: 1,
          transition: `background-color .3s, border-color .3s, transform .14s ${EASE}`,
          // «acá está»: el estante marcado late dos veces al aparecer o al cambiar
          ...(active ? pulso : {}),
          ...(onSelect ? {
            // los lomos de ese estante suben en ola al pasar el mouse o enfocarlo
            "@media (hover: hover)": { "&:hover .lomito": { transform: "translateY(-3px) scaleY(1.06)" } },
            "&.Mui-focusVisible .lomito": { transform: "translateY(-3px) scaleY(1.06)" },
            "&:active": { transform: "scale(.98)" },
          } : {}),
        };

        const etiqueta = `Estante ${s.estante}: ${count} ${count === 1 ? "libro" : "libros"}${fuera > 0 ? ` y ${fuera} fuera del estante` : ""}`;
        return onSelect ? (
          <ButtonBase
            key={s.idUbicacion}
            focusRipple
            onClick={() => onSelect(s)}
            aria-label={etiqueta}
            aria-current={active ? "location" : undefined}
            sx={shelfSx}
          >
            {content}
          </ButtonBase>
        ) : (
          <Box key={s.idUbicacion} sx={shelfSx}>{content}</Box>
        );
      })}
    </Box>
  );
}
