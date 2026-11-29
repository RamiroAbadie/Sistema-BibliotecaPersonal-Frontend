import { Box, ButtonBase, Typography } from "@mui/material";
import { spineColor, spineWidth } from "../domain/spines";

/**
 * Dibujo del mueble con sus estantes, de arriba (número más alto) hacia abajo
 * (estante 1). Marca el estante resaltado. Si recibe onSelect, cada estante es
 * un botón (accesible por teclado); si no, es una imagen con descripción.
 *
 * booksByShelf: { [idUbicacion]: libro[] } opcional para dibujar lomos reales.
 */
export default function BookcaseDiagram({ biblioteca, highlightId, onSelect, booksByShelf, size = "md" }) {
  const shelves = [...biblioteca.estantes].sort((a, b) => b.estante - a.estante);
  const rowH = size === "sm" ? 16 : size === "lg" ? 40 : 28;
  const maxSpines = size === "sm" ? 14 : 24;
  const highlighted = shelves.find((s) => s.idUbicacion === highlightId);
  const description = highlighted
    ? `${biblioteca.nombre}: ${shelves.length} estantes; el libro está en el estante ${highlighted.estante}, contando desde abajo.`
    : `${biblioteca.nombre}: ${shelves.length} estantes.`;

  return (
    <Box
      role={onSelect ? "group" : "img"}
      aria-label={description}
      sx={{
        p: size === "sm" ? 0.75 : 1, pb: size === "sm" ? 1 : 1.5, borderRadius: 1.5,
        bgcolor: "madera.light", border: "3px solid", borderColor: "madera.main",
        display: "flex", flexDirection: "column", gap: size === "sm" ? 0.5 : 0.75,
      }}
    >
      {shelves.map((s) => {
        const active = s.idUbicacion === highlightId;
        const books = booksByShelf?.[s.idUbicacion];
        const count = books?.length ?? s.cantidadLibros;
        const spines = books
          ? books.slice(0, maxSpines).map((b) => ({ key: b.idLibro, color: spineColor(b.titulo), w: spineWidth(b.paginas) }))
          : Array.from({ length: Math.min(count, maxSpines) }, (_, i) => ({ key: i, color: spineColor(`${s.idUbicacion}-${i}`), w: 1 }));

        const content = (
          <>
            <Box aria-hidden sx={{ display: "flex", alignItems: "flex-end", gap: "2px", height: "100%", overflow: "hidden", flex: 1, px: 0.5 }}>
              {spines.map((sp, i) => (
                <Box key={sp.key} sx={{
                  width: (size === "sm" ? 4 : 7) * sp.w, flexShrink: 0, bgcolor: sp.color, borderRadius: "2px 2px 0 0",
                  height: `${70 + ((i * 37) % 30)}%`, opacity: active || !highlightId ? 1 : 0.55,
                }} />
              ))}
            </Box>
            {size !== "sm" && (
              <Typography aria-hidden variant="caption" sx={{ px: 0.75, fontWeight: 700, color: active ? "primary.contrastText" : "text.secondary", whiteSpace: "nowrap" }}>
                {s.estante}
              </Typography>
            )}
          </>
        );

        const shelfSx = {
          height: rowH, width: "100%", display: "flex", alignItems: "stretch", borderRadius: 0.75,
          bgcolor: active ? "primary.main" : "background.paper",
          borderBottom: "4px solid", borderColor: active ? "primary.dark" : "madera.main",
          outline: active ? "3px solid var(--mui-palette-madera-main)" : "none", outlineOffset: 1,
        };

        return onSelect ? (
          <ButtonBase
            key={s.idUbicacion}
            focusRipple
            onClick={() => onSelect(s)}
            aria-label={`Estante ${s.estante}: ${count} ${count === 1 ? "libro" : "libros"}`}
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
