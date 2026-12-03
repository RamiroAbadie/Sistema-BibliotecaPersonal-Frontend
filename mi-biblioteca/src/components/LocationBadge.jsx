import { Box, Typography } from "@mui/material";
import PlaceOutlinedIcon from "@mui/icons-material/PlaceOutlined";
import { parteTexto } from "../domain/location";
import { ICONOS_TIPO } from "./iconosTipo";

/** "Ramiro #1 · Estante 2" (o solo "Mesa de luz"): siempre visible en cada resultado. */
export default function LocationBadge({ ubicacion, size = "md" }) {
  if (!ubicacion) return null;
  const small = size === "sm";
  const parte = parteTexto(ubicacion);
  const Icono = (ubicacion.tipo && ubicacion.tipo !== "BIBLIOTECA" && ICONOS_TIPO[ubicacion.tipo]) || PlaceOutlinedIcon;
  return (
    <Box
      component="span"
      sx={{
        display: "inline-flex", alignItems: "center", gap: 0.5, maxWidth: "100%",
        px: small ? 0.75 : 1, py: small ? 0.125 : 0.25, borderRadius: 999,
        bgcolor: "madera.fondo", color: "text.primary",
        border: "1px solid", borderColor: "divider",
      }}
    >
      <Icono aria-hidden sx={{ fontSize: small ? 15 : 17, color: "madera.dark" }} />
      <Typography component="span" variant={small ? "caption" : "body2"} noWrap sx={{ fontWeight: 700 }}>
        {ubicacion.biblioteca}
      </Typography>
      {parte && (
        <Typography component="span" variant={small ? "caption" : "body2"} noWrap color="text.secondary">
          · {parte}
        </Typography>
      )}
    </Box>
  );
}
