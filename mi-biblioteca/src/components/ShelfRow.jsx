import { useState } from "react";
import { useSelector } from "react-redux";
import { Link as RouterLink } from "react-router-dom";
import { Alert, Box, Button, ButtonBase, Popover, Stack, Tooltip, Typography } from "@mui/material";
import OpenInNewIcon from "@mui/icons-material/MenuBookOutlined";
import AutoStoriesIcon from "@mui/icons-material/AutoStories";
import { useSacarLibroMutation } from "../api/api";
import { useOperacion } from "../api/useOperacion";
import { autoresTexto } from "../domain/bookForm";
import { estaAfuera, situacionTexto } from "../domain/estado";
import { inkFor, spineColor, spineHeight, spineWidth } from "../domain/spines";
import { selectPerfil } from "../sesion";
import { EASE, EASE_REBOTE, asomarEnFila } from "./motion";

const ALTO = 132;

/**
 * Un estante dibujado con sus libros: cada lomo es un botón. Tocarlo (o
 * Enter) abre una tarjeta con el título, dónde está y las acciones; con el
 * mouse, además, el título aparece al pasar por encima. Los libros que están
 * afuera dejan su hueco marcado. Si no entran todos, la fila se desliza (la
 * lista de texto de abajo los muestra todos igual).
 */
export default function ShelfRow({ estante, libros }) {
  const [abierto, setAbierto] = useState(null); // { libro, anchor }

  return (
    <Box sx={{ position: "relative" }}>
      <Box
        role="list"
        aria-label={`Lomos del estante ${estante}`}
        sx={{
          position: "relative", display: "flex", alignItems: "flex-end", gap: "2px", height: ALTO + 14,
          px: 1.5, pt: 1.5, overflowX: "auto", overflowY: "hidden", scrollSnapType: "x proximity",
          // fondo del mueble: más oscuro arriba (sombra del estante de arriba) y hacia los costados
          borderRadius: "8px 8px 0 0",
          background: `linear-gradient(180deg, rgba(0,0,0,.28), rgba(0,0,0,.06) 30%, transparent 60%),
            linear-gradient(90deg, rgba(0,0,0,.14), transparent 8%, transparent 92%, rgba(0,0,0,.14)),
            var(--mui-palette-madera-fondo)`,
          boxShadow: "inset 0 8px 14px -6px rgba(0,0,0,.35)",
          scrollbarWidth: "thin",
          // La fila es la línea de tiempo de sus lomos: asoman uno detrás de otro al entrar en pantalla
          viewTimelineName: "--fila", viewTimelineAxis: "block",
        }}
      >
        {libros.length === 0 && (
          <Typography variant="body2" color="text.secondary" sx={{ alignSelf: "center", mx: "auto", pb: 2 }}>Estante vacío</Typography>
        )}
        {libros.map((l, i) => (
          <Lomo key={l.idLibro} libro={l} indice={i} onOpen={(anchor) => setAbierto({ libro: l, anchor })} />
        ))}
      </Box>
      {/* La tabla del estante, con su canto al frente */}
      <Box aria-hidden sx={{
        height: 14, borderRadius: "0 0 4px 4px",
        background: "linear-gradient(180deg, var(--mui-palette-madera-light) 0 3px, var(--mui-palette-madera-main) 3px, var(--mui-palette-madera-dark))",
        boxShadow: "0 6px 10px -4px rgba(0,0,0,.35)",
      }} />
      {abierto && <TarjetaLibro libro={abierto.libro} anchor={abierto.anchor} onClose={() => setAbierto(null)} />}
    </Box>
  );
}

function Lomo({ libro, indice, onOpen }) {
  const perfil = useSelector(selectPerfil);
  const afuera = estaAfuera(libro);
  const tela = spineColor(libro.titulo);
  const ancho = Math.max(26, Math.round(34 * spineWidth(libro.paginas)));
  const alto = Math.round(ALTO * spineHeight(libro.titulo));
  const etiqueta = `${libro.titulo}, ${autoresTexto(libro)}${afuera ? `. ${situacionTexto(libro, perfil).split(" · Estante habitual")[0]}` : ""}`;

  return (
    <Box role="listitem" sx={{ flexShrink: 0, scrollSnapAlign: "start", display: "flex", alignItems: "flex-end", ...asomarEnFila(indice) }}>
      <Tooltip title={afuera ? `${libro.titulo} (afuera)` : libro.titulo} placement="top" disableTouchListener enterDelay={350}>
        <ButtonBase
          focusRipple
          aria-label={etiqueta}
          aria-haspopup="dialog"
          onClick={(e) => onOpen(e.currentTarget)}
          sx={afuera ? {
            width: ancho, height: alto, borderRadius: "3px 3px 0 0",
            border: "2px dashed", borderColor: "text.secondary", borderBottom: "none", opacity: 0.75,
            display: "grid", placeItems: "center", color: "text.secondary",
            // al salir, el color se va apagando y queda el hueco
            transition: "background-color .5s, opacity .4s, transform .25s",
            "& svg": { transition: `transform .3s ${EASE_REBOTE}` },
            "&:hover, &.Mui-focusVisible": { opacity: 1, bgcolor: "action.hover" },
            "@media (hover: hover)": { "&:hover svg": { transform: "translateY(-3px) rotate(-8deg)" } },
            "&:active": { transform: "scale(.94)" },
          } : {
            width: ancho, height: alto, borderRadius: "3px 3px 1px 1px", bgcolor: tela, color: inkFor(tela),
            // al pasar el mouse se inclina como cuando uno lo engancha con el dedo; al tocarlo sale un poco más
            transformOrigin: "bottom left", transition: `transform .28s ${EASE_REBOTE}, box-shadow .2s ${EASE}, background-color .5s`,
            // volumen: luz desde la izquierda, sombra a la derecha, bandas doradas
            backgroundImage: `linear-gradient(90deg, rgba(0,0,0,.3), rgba(255,255,255,.16) 30%, rgba(255,255,255,0) 55%, rgba(0,0,0,.28)),
              linear-gradient(transparent 8%, rgba(233,199,126,.7) 8%, rgba(233,199,126,.7) 10%, transparent 10%, transparent 88%, rgba(233,199,126,.6) 88%, rgba(233,199,126,.6) 90%, transparent 90%)`,
            boxShadow: "2px 0 3px rgba(0,0,0,.25)",
            "@media (hover: hover)": { "&:hover": { transform: "translateY(-9px) rotate(-3deg)", boxShadow: "4px 8px 10px rgba(0,0,0,.32)" } },
            "&.Mui-focusVisible": {
              transform: "translateY(-9px) rotate(-3deg)", boxShadow: "4px 8px 10px rgba(0,0,0,.32)",
              outline: "3px solid var(--mui-palette-primary-main)", outlineOffset: 2,
            },
            "&:active": { transform: "translateY(-14px) rotate(-5deg)", transitionDuration: ".12s" },
          }}
        >
          {afuera ? (
            <AutoStoriesIcon aria-hidden sx={{ fontSize: 18 }} />
          ) : (
            <Box aria-hidden sx={{
              writingMode: "vertical-rl", transform: "rotate(180deg)", maxHeight: alto - 26, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap",
              fontFamily: (t) => t.typography.h1.fontFamily, fontWeight: 600, fontSize: ancho > 32 ? 13 : 11.5, lineHeight: 1,
            }}>
              {libro.titulo}
            </Box>
          )}
        </ButtonBase>
      </Tooltip>
    </Box>
  );
}

/** Lo que se ve al tocar un lomo: título, dónde está y qué se puede hacer. */
function TarjetaLibro({ libro, anchor, onClose }) {
  const perfil = useSelector(selectPerfil);
  const [sacar, sacarState] = useOperacion(useSacarLibroMutation);
  const [error, setError] = useState(null);
  const afuera = estaAfuera(libro);

  const leer = async () => {
    try {
      if (await sacar({ id: libro.idLibro, modo: "LEYENDO" })) onClose();
    } catch (e) {
      setError(e);
    }
  };

  return (
    <Popover
      open anchorEl={anchor} onClose={onClose}
      anchorOrigin={{ vertical: "top", horizontal: "center" }} transformOrigin={{ vertical: "bottom", horizontal: "center" }}
      slotProps={{ paper: { role: "dialog", "aria-label": libro.titulo, sx: { p: 2, maxWidth: 320, borderRadius: 3, border: "1px solid", borderColor: "divider" } } }}
    >
      <Typography variant="h4" component="p" sx={{ lineHeight: 1.25 }}>{libro.titulo}</Typography>
      <Typography variant="body2" color="text.secondary" sx={{ mt: 0.25, fontStyle: libro.autores.length ? "normal" : "italic" }}>{autoresTexto(libro)}</Typography>
      <Typography variant="body2" sx={{ mt: 1, fontWeight: afuera ? 700 : 400 }}>{situacionTexto(libro, perfil)}</Typography>
      {error && <Alert severity="warning" sx={{ mt: 1.5 }}>{error.message}</Alert>}
      <Stack direction="row" spacing={1} sx={{ mt: 2, flexWrap: "wrap", gap: 1 }} useFlexGap>
        <Button variant="contained" size="small" component={RouterLink} to={`/libros/${libro.idLibro}`} state={{ desdeLomo: true }} startIcon={<OpenInNewIcon />} autoFocus>
          Abrir ficha
        </Button>
        {!afuera && !error && (
          <Button variant="outlined" size="small" onClick={leer} disabled={sacarState.isLoading}>
            {sacarState.isLoading ? "Un momento…" : "Lo estoy leyendo"}
          </Button>
        )}
      </Stack>
    </Popover>
  );
}
