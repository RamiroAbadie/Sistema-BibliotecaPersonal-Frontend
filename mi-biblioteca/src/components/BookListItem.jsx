import { useState } from "react";
import { Box, ButtonBase, Typography } from "@mui/material";
import { Link as RouterLink } from "react-router-dom";
import ChevronRightIcon from "@mui/icons-material/ChevronRight";
import BookStatus from "./BookStatus";
import { spineColor } from "../domain/spines";
import { autoresTexto } from "../domain/bookForm";
import { estaAfuera } from "../domain/estado";
import { EASE, alScrollear, destello, levantar } from "./motion";

/**
 * Fila de resultado: título, autores y dónde está. Toda la fila es un link.
 * showLocation=false (dentro de su estante): solo se indica si está afuera.
 */
export default function BookListItem({ libro, showLocation = true, destacar = false }) {
  const [recien] = useState(destacar); // fijo desde que se montó: el destello no se corta
  const autores = autoresTexto(libro);
  const afuera = estaAfuera(libro);
  return (
    // El contenedor aparece al scrollear; la tarjeta, adentro, se levanta al pasar el mouse
    <Box sx={alScrollear}>
    <ButtonBase
      component={RouterLink}
      to={`/libros/${libro.idLibro}`}
      focusRipple
      sx={{
        width: "100%", textAlign: "left", justifyContent: "flex-start", alignItems: "stretch",
        borderRadius: 2, bgcolor: "background.paper", border: "1px solid", borderColor: "divider",
        overflow: "hidden", ...levantar, ...(recien ? destello : {}),
        "& .franja": { transition: `width .25s ${EASE}` },
        "& .flecha": { transition: `transform .25s ${EASE}, color .2s` },
        "@media (hover: hover)": {
          ...levantar["@media (hover: hover)"],
          "&:hover .franja": { width: 11 },
          "&:hover .flecha": { transform: "translateX(4px)", color: "primary.main" },
        },
        "&.Mui-focusVisible .franja": { width: 11 },
      }}
    >
      <Box className="franja" aria-hidden sx={{ width: 6, flexShrink: 0, bgcolor: spineColor(libro.titulo), opacity: afuera ? 0.35 : 1 }} />
      <Box sx={{ flex: 1, minWidth: 0, py: 1.25, px: 1.75, display: "flex", flexDirection: "column", gap: 0.5 }}>
        <Typography component="span" sx={{ fontFamily: (t) => t.typography.h4.fontFamily, fontWeight: 600, fontSize: "1.05rem", lineHeight: 1.3 }}>
          {libro.titulo}
        </Typography>
        <Typography component="span" variant="body2" color="text.secondary" noWrap sx={{ fontStyle: libro.autores.length ? "normal" : "italic" }}>
          {autores}
        </Typography>
        {(showLocation || afuera) && (
          <Box sx={{ pt: 0.25 }}>
            <BookStatus libro={libro} size="sm" />
          </Box>
        )}
      </Box>
      <Box className="flecha" aria-hidden sx={{ display: "flex", alignItems: "center", pr: 1, color: "text.secondary" }}>
        <ChevronRightIcon />
      </Box>
    </ButtonBase>
    </Box>
  );
}
