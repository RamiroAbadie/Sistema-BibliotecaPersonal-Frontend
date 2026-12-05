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
import { paleta } from "../domain/muebles";
import { tieneLugar } from "../domain/ordenEstante";
import { selectPerfil } from "../sesion";
import { EASE, EASE_REBOTE, asomarEnFila } from "./motion";

const ALTO = 132;

/** Agrupa libros acostados en pilas que entran en la altura del estante. */
function enPilas(libros) {
  const pilas = [];
  let actual = [], alto = 0;
  for (const l of libros) {
    const grosor = grosorAcostado(l);
    if (actual.length && alto + grosor > ALTO) {
      pilas.push(actual);
      actual = [];
      alto = 0;
    }
    actual.push(l);
    alto += grosor + 2;
  }
  if (actual.length) pilas.push(actual);
  return pilas;
}

const grosorAcostado = (l) => Math.max(18, Math.round(22 * spineWidth(l.paginas)));

/**
 * Un estante dibujado con sus libros: cada lomo es un botón. Tocarlo (o
 * Enter) abre una tarjeta con el título, dónde está y las acciones; con el
 * mouse, además, el título aparece al pasar por encima. Los libros que están
 * afuera dejan su hueco marcado. Si no entran todos, la fila se desliza (la
 * lista de texto, que se despliega debajo, los muestra todos igual).
 *
 * En una mesa o una pila los libros están acostados, unos sobre otros, y el
 * título se lee derecho. El fondo y la tabla toman el color del mueble.
 *
 * libros llega en el orden del estante: si unos tienen lugar y otros no, un
 * separador marca dónde empiezan los que no tienen lugar.
 */
/** deDonde: «del estante 4», «de la caja 2», «de Mesa ratona». */
export default function ShelfRow({ deDonde, libros, tipo = "BIBLIOTECA", color, colorEstante }) {
  const [abierto, setAbierto] = useState(null); // { libro, anchor }
  const pal = paleta(color, colorEstante);
  const acostados = tipo === "MESA" || tipo === "PILA";
  const abrir = (l) => (anchor) => setAbierto({ libro: l, anchor });
  const ubicados = libros.filter(tieneLugar);
  const grupos = ubicados.length && ubicados.length < libros.length
    ? [ubicados, libros.filter((l) => !tieneLugar(l))]
    : [libros];
  let indice = 0;

  return (
    <Box sx={{ position: "relative" }}>
      <Box
        role="list"
        aria-label={`${acostados ? "Libros" : "Lomos"} ${deDonde}`}
        sx={{
          position: "relative", display: "flex", alignItems: "flex-end", height: ALTO + 14,
          px: 1.5, pt: 1.5, overflowX: "auto", overflowY: "hidden", scrollSnapType: "x proximity",
          // fondo del mueble: más oscuro arriba (sombra del estante de arriba) y hacia los costados
          borderRadius: "8px 8px 0 0",
          // (en una mesa o una pila no hay mueble detrás: se ve el aire)
          background: acostados ? "linear-gradient(180deg, transparent 50%, rgba(0,0,0,.06))" : `linear-gradient(180deg, rgba(0,0,0,.28), rgba(0,0,0,.06) 30%, transparent 60%),
            linear-gradient(90deg, rgba(0,0,0,.14), transparent 8%, transparent 92%, rgba(0,0,0,.14)),
            ${pal.fondo}`,
          boxShadow: acostados ? "none" : "inset 0 8px 14px -6px rgba(0,0,0,.35)",
          gap: acostados ? 1.5 : "2px",
          scrollbarWidth: "thin",
          // La fila es la línea de tiempo de sus lomos: asoman uno detrás de otro al entrar en pantalla
          viewTimelineName: "--fila", viewTimelineAxis: "block",
        }}
      >
        {libros.length === 0 && (
          <Typography variant="body2" color="text.secondary" sx={{ alignSelf: "center", mx: "auto", pb: 2 }}>Vacío</Typography>
        )}
        {grupos.map((grupo, gi) => [
          gi > 0 && <SinLugar key="sin-lugar" />,
          ...(acostados
            ? enPilas(grupo).map((pila, pi) => (
              // Cada pila es un grupo de la lista: los libros siguen siendo items, de abajo hacia arriba
              <Box key={`${gi}-${pi}`} sx={{ display: "flex", flexDirection: "column-reverse", alignItems: "flex-start", gap: "2px", flexShrink: 0, scrollSnapAlign: "start" }}>
                {pila.map((l) => <Lomo key={l.idLibro} libro={l} indice={indice++} acostado onOpen={abrir(l)} />)}
              </Box>
            ))
            : grupo.map((l) => <Lomo key={l.idLibro} libro={l} indice={indice++} onOpen={abrir(l)} />)),
        ])}
      </Box>
      {/* La tabla del estante (o de la mesa), con su canto al frente. En una pila, el piso. */}
      <Box aria-hidden sx={{
        height: tipo === "PILA" ? 4 : 14, borderRadius: "0 0 4px 4px",
        background: tipo === "PILA"
          ? "linear-gradient(90deg, transparent, var(--mui-palette-divider) 10%, var(--mui-palette-divider) 90%, transparent)"
          : `linear-gradient(180deg, ${pal.claro} 0 3px, ${pal.marco} 3px, ${pal.oscuro})`,
        boxShadow: tipo === "PILA" ? "none" : "0 6px 10px -4px rgba(0,0,0,.35)",
      }} />
      {abierto && <TarjetaLibro libro={abierto.libro} anchor={abierto.anchor} onClose={() => setAbierto(null)} />}
    </Box>
  );
}

/** Entre los libros ordenados y los que todavía no tienen lugar: un sujetalibros. */
function SinLugar() {
  return (
    <Tooltip title="Después de esto: libros sin lugar en el estante, por título" placement="top" disableTouchListener>
      <Box aria-hidden sx={{ flexShrink: 0, alignSelf: "flex-end", display: "flex", alignItems: "flex-end", mx: 1, height: "45%" }}>
        <Box sx={{ width: 4, height: "100%", borderRadius: "2px 2px 0 0", bgcolor: "text.secondary", opacity: 0.55 }} />
        <Box sx={{ width: 14, height: 4, bgcolor: "text.secondary", opacity: 0.55 }} />
      </Box>
    </Tooltip>
  );
}

function Lomo({ libro, indice, onOpen, acostado = false }) {
  const perfil = useSelector(selectPerfil);
  const afuera = estaAfuera(libro);
  const tela = spineColor(libro.titulo);
  // Acostado, el «ancho» del lomo es su grosor y el largo, el alto del libro
  const ancho = acostado ? Math.round(150 * spineHeight(libro.titulo)) : Math.max(26, Math.round(34 * spineWidth(libro.paginas)));
  const alto = acostado ? grosorAcostado(libro) : Math.round(ALTO * spineHeight(libro.titulo));
  const etiqueta = `${libro.titulo}, ${autoresTexto(libro)}${afuera ? `. ${situacionTexto(libro, perfil).split(" · Estante habitual")[0]}` : ""}`;

  return (
    <Box role="listitem" sx={{ flexShrink: 0, scrollSnapAlign: "start", display: "flex", alignItems: "flex-end", ...asomarEnFila(indice), ...(acostado ? { ml: `${(indice * 5) % 9}px` } : {}) }}>
      <Tooltip title={afuera ? `${libro.titulo} (afuera)` : libro.titulo} placement="top" disableTouchListener enterDelay={350}>
        <ButtonBase
          focusRipple
          aria-label={etiqueta}
          aria-haspopup="dialog"
          onClick={(e) => onOpen(e.currentTarget)}
          sx={afuera ? {
            width: ancho, height: alto, borderRadius: acostado ? "3px" : "3px 3px 0 0",
            border: "2px dashed", borderColor: "text.secondary", borderBottom: acostado ? undefined : "none", opacity: 0.75,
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
            // volumen: luz desde la izquierda (desde arriba si está acostado), sombra del otro lado, bandas doradas
            backgroundImage: `linear-gradient(${acostado ? "180deg" : "90deg"}, rgba(0,0,0,.3), rgba(255,255,255,.16) 30%, rgba(255,255,255,0) 55%, rgba(0,0,0,.28)),
              linear-gradient(${acostado ? "90deg" : "180deg"}, transparent 8%, rgba(233,199,126,.7) 8%, rgba(233,199,126,.7) 10%, transparent 10%, transparent 88%, rgba(233,199,126,.6) 88%, rgba(233,199,126,.6) 90%, transparent 90%)`,
            boxShadow: acostado ? "0 2px 2px rgba(0,0,0,.25)" : "2px 0 3px rgba(0,0,0,.25)",
            // acostado, se desliza hacia afuera de la pila como cuando uno lo saca de abajo
            "@media (hover: hover)": { "&:hover": { transform: acostado ? "translateX(10px)" : "translateY(-9px) rotate(-3deg)", boxShadow: "4px 8px 10px rgba(0,0,0,.32)" } },
            "&.Mui-focusVisible": {
              transform: acostado ? "translateX(10px)" : "translateY(-9px) rotate(-3deg)", boxShadow: "4px 8px 10px rgba(0,0,0,.32)",
              outline: "3px solid var(--mui-palette-primary-main)", outlineOffset: 2,
            },
            "&:active": { transform: acostado ? "translateX(16px)" : "translateY(-14px) rotate(-5deg)", transitionDuration: ".12s" },
          }}
        >
          {afuera ? (
            <AutoStoriesIcon aria-hidden sx={{ fontSize: 18 }} />
          ) : (
            <Box aria-hidden sx={acostado ? {
              maxWidth: ancho - 16, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap",
              fontFamily: (t) => t.typography.h1.fontFamily, fontWeight: 600, fontSize: alto > 22 ? 12.5 : 11, lineHeight: 1,
            } : {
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
