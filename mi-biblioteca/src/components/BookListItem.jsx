import { Box, ButtonBase, Typography } from "@mui/material";
import { Link as RouterLink } from "react-router-dom";
import ChevronRightIcon from "@mui/icons-material/ChevronRight";
import LocationBadge from "./LocationBadge";
import { spineColor } from "../domain/spines";
import { autoresTexto } from "../domain/bookForm";

/** Fila de resultado: título, autores y dónde está. Toda la fila es un link. */
export default function BookListItem({ libro, showLocation = true }) {
  const autores = autoresTexto(libro);
  return (
    <ButtonBase
      component={RouterLink}
      to={`/libros/${libro.idLibro}`}
      focusRipple
      sx={{
        width: "100%", textAlign: "left", justifyContent: "flex-start", alignItems: "stretch",
        borderRadius: 2, bgcolor: "background.paper", border: "1px solid", borderColor: "divider",
        overflow: "hidden", transition: "border-color .15s, box-shadow .15s",
        "&:hover": { borderColor: "primary.light", boxShadow: "0 1px 0 var(--mui-palette-divider)" },
      }}
    >
      <Box aria-hidden sx={{ width: 6, flexShrink: 0, bgcolor: spineColor(libro.titulo) }} />
      <Box sx={{ flex: 1, minWidth: 0, py: 1.25, px: 1.75, display: "flex", flexDirection: "column", gap: 0.5 }}>
        <Typography component="span" sx={{ fontFamily: (t) => t.typography.h4.fontFamily, fontWeight: 600, fontSize: "1.05rem", lineHeight: 1.3 }}>
          {libro.titulo}
        </Typography>
        <Typography component="span" variant="body2" color="text.secondary" noWrap sx={{ fontStyle: libro.autores.length ? "normal" : "italic" }}>
          {autores}
        </Typography>
        {showLocation && (
          <Box sx={{ pt: 0.25 }}>
            <LocationBadge ubicacion={libro.ubicacion} size="sm" />
          </Box>
        )}
      </Box>
      <Box aria-hidden sx={{ display: "flex", alignItems: "center", pr: 1, color: "text.secondary" }}>
        <ChevronRightIcon />
      </Box>
    </ButtonBase>
  );
}
