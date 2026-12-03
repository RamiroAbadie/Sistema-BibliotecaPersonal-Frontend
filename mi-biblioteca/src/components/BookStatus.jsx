import { useSelector } from "react-redux";
import { Box, Typography } from "@mui/material";
import MenuBookIcon from "@mui/icons-material/MenuBook";
import OutboundOutlinedIcon from "@mui/icons-material/OutboundOutlined";
import LocationBadge from "./LocationBadge";
import { estadoTexto, estaAfuera, habitualTexto } from "../domain/estado";
import { selectPerfil } from "../sesion";

/**
 * Dónde está un libro, en texto: en su estante («Living · Estante 2») o
 * afuera («Lo está leyendo Luli» + «Estante habitual: Living, estante 2»).
 * Siempre con palabras: el color y el ícono solo acompañan.
 */
export default function BookStatus({ libro, size = "sm" }) {
  const perfil = useSelector(selectPerfil);
  if (!estaAfuera(libro)) return <LocationBadge ubicacion={libro.ubicacion} size={size} />;
  const small = size === "sm";
  const Icono = libro.estado === "LEYENDO" ? MenuBookIcon : OutboundOutlinedIcon;
  return (
    <Box component="span" sx={{ display: "inline-flex", flexDirection: "column", gap: 0.25, maxWidth: "100%" }}>
      <Box component="span" sx={{
        display: "inline-flex", alignItems: "center", gap: 0.5, alignSelf: "flex-start", maxWidth: "100%",
        px: small ? 0.75 : 1, py: small ? 0.125 : 0.25, borderRadius: 999,
        bgcolor: "color-mix(in srgb, var(--mui-palette-secondary-main) 12%, var(--mui-palette-background-paper))",
        border: "1px solid", borderColor: "secondary.main", color: "text.primary",
      }}>
        <Icono aria-hidden sx={{ fontSize: small ? 15 : 17, color: "secondary.main" }} />
        <Typography component="span" variant={small ? "caption" : "body2"} noWrap sx={{ fontWeight: 700 }}>
          {estadoTexto(libro, perfil)}
        </Typography>
      </Box>
      <Typography component="span" variant="caption" color="text.secondary" sx={{ pl: 0.5 }}>
        {habitualTexto(libro)}
      </Typography>
    </Box>
  );
}
