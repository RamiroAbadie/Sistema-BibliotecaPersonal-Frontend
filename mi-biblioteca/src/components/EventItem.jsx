import { useState } from "react";
import { Link as RouterLink } from "react-router-dom";
import { Box, Link, Typography } from "@mui/material";
import ArrowForwardIcon from "@mui/icons-material/SwapHoriz";
import MenuBookIcon from "@mui/icons-material/MenuBook";
import OutboundOutlinedIcon from "@mui/icons-material/OutboundOutlined";
import KeyboardReturnIcon from "@mui/icons-material/KeyboardReturn";
import AddIcon from "@mui/icons-material/Add";
import DeleteOutlineIcon from "@mui/icons-material/DeleteOutline";
import TaskAltIcon from "@mui/icons-material/TaskAlt";
import { eventoDetalle, eventoPartes, fechaCompleta } from "../domain/estado";
import { haceCuanto } from "../domain/text";
import { EASE_REBOTE, alScrollear, destello } from "./motion";

const ICONOS = {
  AGREGADO: AddIcon, MOVIDO: ArrowForwardIcon, LEYENDO: MenuBookIcon, FUERA: OutboundOutlinedIcon,
  DEVUELTO: KeyboardReturnIcon, LEIDO: TaskAltIcon, ELIMINADO: DeleteOutlineIcon,
};

/**
 * Un evento como oración: «Luli sacó Rayuela para leerlo», con el título
 * enlazado a la ficha (si el libro sigue existiendo), cuándo y el detalle de
 * dónde salió o dónde quedó.
 */
export default function EventItem({ evento, enlazarLibro = true, nuevo = false, revelar = false }) {
  // «nuevo» se fija al montar: el destello no se corta si la lista se vuelve a dibujar
  const [recien] = useState(nuevo);
  const { antes, titulo, despues } = eventoPartes(evento);
  const detalle = eventoDetalle(evento);
  const Icono = ICONOS[evento.tipo] ?? ArrowForwardIcon;
  return (
    <Box component="li" sx={{
      display: "flex", gap: 1.5, py: 1.25, mx: -1, px: 1, "&:not(:first-of-type)": { borderTop: "1px solid", borderColor: "divider" },
      ...(recien ? destello : revelar ? alScrollear : {}),
      "& .icono": { transition: `transform .35s ${EASE_REBOTE}, background-color .2s` },
      "@media (hover: hover)": { "&:hover .icono": { transform: "rotate(-12deg) scale(1.1)" } },
    }}>
      <Box className="icono" aria-hidden sx={{ width: 34, height: 34, flexShrink: 0, borderRadius: "50%", display: "grid", placeItems: "center", bgcolor: "madera.fondo", color: "madera.dark", border: "1px solid", borderColor: "divider" }}>
        <Icono sx={{ fontSize: 18 }} />
      </Box>
      <Box sx={{ minWidth: 0 }}>
        <Typography sx={{ overflowWrap: "anywhere" }}>
          {antes}{" "}
          {enlazarLibro && evento.idLibro != null ? (
            <Link component={RouterLink} to={`/libros/${evento.idLibro}`} sx={{ fontWeight: 700 }}>{titulo}</Link>
          ) : (
            <Box component="span" sx={{ fontWeight: 700 }}>{titulo}</Box>
          )}
          {despues ? ` ${despues}` : ""}
        </Typography>
        {detalle && <Typography variant="body2" color="text.secondary">{detalle}</Typography>}
        <Typography variant="caption" color="text.secondary" component="time" dateTime={evento.fecha} title={fechaCompleta(evento.fecha)}>
          {haceCuanto(evento.fecha)} · {fechaCompleta(evento.fecha)}
        </Typography>
      </Box>
    </Box>
  );
}
