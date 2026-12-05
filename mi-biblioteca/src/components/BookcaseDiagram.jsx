import { Box, ButtonBase, Typography } from "@mui/material";
import { spineColor, spineHeight, spineWidth } from "../domain/spines";
import { estaAfuera } from "../domain/estado";
import { tieneLugar } from "../domain/ordenEstante";
import { CELDA, PROPORCION_MAX, areaCss, conGrilla, dimensiones, ordenLectura, paleta, posicionTexto, tipoDe } from "../domain/muebles";
import { parteTexto } from "../domain/location";
import { plural } from "../domain/text";
import { EASE, EASE_REBOTE, pulso, pulsoLargo } from "./motion";

const MEDIDAS = {
  sm: { altoMax: 130, marco: 2, tabla: 3, lomo: 4, chato: 3, patas: 10, maxLomos: 14 },
  md: { altoMax: 210, marco: 3, tabla: 4, lomo: 6, chato: 4, patas: 16, maxLomos: 24 },
  lg: { altoMax: 420, marco: 4, tabla: 6, lomo: 8, chato: 6, patas: 26, maxLomos: 40 },
};

/**
 * Dibujo de un lugar con sus partes tal como se ven: una estantería (con
 * estantes de cualquier forma: cubos, escalera, partidos), una mesa con
 * niveles, cajas o pilas en el piso. Cada parte ocupa su lugar en la grilla
 * del mueble y se pinta con el color del mueble (o el suyo propio).
 *
 * Marca la parte resaltada (con borde punteado si el libro de la ficha está
 * afuera: es su lugar, pero no está). Si recibe onSelect, cada parte es un
 * botón (accesible por teclado); si no, es una imagen con descripción.
 *
 * booksByShelf: { [idUbicacion]: libro[] } opcional para dibujar lomos reales,
 * en el orden del estante y con los espacios entre tandas. Solo se dibujan
 * los presentes: los que están afuera no ocupan lugar. libroResaltado: el
 * lomo de ese libro se marca (y los demás de su estante se apagan).
 */
export default function BookcaseDiagram({ biblioteca, highlightId, ausente = false, onSelect, booksByShelf, libroResaltado = null, size = "md" }) {
  const m = MEDIDAS[size] ?? MEDIDAS.md;
  const estantes = conGrilla(biblioteca.estantes);
  const { columnas, filas } = dimensiones(estantes);
  const tipo = biblioteca.tipo ?? "BIBLIOTECA";
  const t = tipoDe(biblioteca);
  const pal = paleta(biblioteca.color);
  const proporcion = Math.min(PROPORCION_MAX, (Math.max(1, columnas) * CELDA) / Math.max(1, filas));
  const varias = estantes.length > 1;

  const highlighted = estantes.find((s) => s.idUbicacion === highlightId);
  const partes = plural(estantes.length, t.parte, t.partes);
  const description = highlighted
    ? `${biblioteca.nombre}: ${partes}; ${ausente ? "el lugar habitual del libro es" : "el libro está en"} ${varias ? `${parteTexto(highlighted) ?? ""}${posicionTexto(highlighted, biblioteca) ? ` (${posicionTexto(highlighted, biblioteca).toLowerCase()})` : ""}` : biblioteca.nombre}.`
    : `${biblioteca.nombre}: ${partes}.`;

  return (
    <Box
      role={onSelect ? "group" : "img"}
      aria-label={description}
      sx={{
        position: "relative", mx: "auto",
        width: `min(100%, ${Math.round(m.altoMax * proporcion)}px)`,
        pb: tipo === "MESA" ? `${m.patas}px` : 0,
      }}
    >
      {/* Las patas de la mesa: postes a los costados que llegan al piso */}
      {tipo === "MESA" && ["left", "right"].map((lado) => (
        <Box key={lado} aria-hidden sx={{
          position: "absolute", top: m.tabla, bottom: 0, [lado]: "6%", width: m.marco + 2, borderRadius: "0 0 2px 2px",
          bgcolor: pal.oscuro, backgroundImage: "linear-gradient(90deg, rgba(255,255,255,.2), transparent 60%)",
        }} />
      ))}
      <Box sx={{
        position: "relative", display: "grid", aspectRatio: proporcion,
        gridTemplateColumns: `repeat(${Math.max(1, columnas)}, minmax(0, 1fr))`,
        gridTemplateRows: `repeat(${Math.max(1, filas)}, minmax(0, 1fr))`,
        gap: tipo === "BIBLIOTECA" ? 0 : `${m.marco}px`,
        // la estantería proyecta su sombra al piso
        filter: tipo === "PILA" ? "none" : "drop-shadow(0 5px 6px rgba(0,0,0,.28))",
      }}>
        {ordenLectura(estantes).map((s) => {
          const books = booksByShelf?.[s.idUbicacion]?.filter((b) => !estaAfuera(b));
          const count = books?.length ?? s.cantidadLibros ?? 0;
          const fuera = booksByShelf ? (booksByShelf[s.idUbicacion]?.length ?? 0) - count : s.cantidadFuera ?? 0;
          const libros = books
            ? lomitosDe(booksByShelf[s.idUbicacion], m.maxLomos, libroResaltado)
            : Array.from({ length: Math.min(count, m.maxLomos) }, (_, i) => ({ key: i, color: spineColor(`${s.idUbicacion}-${i}`), w: 1, h: 0.7 + ((i * 37) % 30) / 100 }));
          const nombre = parteTexto(s) ?? biblioteca.nombre;
          const etiqueta = `${nombre}: ${plural(count, "libro")}${fuera > 0 ? ` y ${fuera} fuera del estante` : ""}`;
          return (
            <Parte
              key={s.idUbicacion} s={s} tipo={tipo} m={m} size={size} pal={paleta(biblioteca.color, s.color)}
              area={areaCss(s, filas)} libros={libros} active={s.idUbicacion === highlightId} hayResaltado={highlightId != null}
              ausente={ausente} numero={varias && size !== "sm" ? s.estante : null} etiqueta={etiqueta} onSelect={onSelect}
            />
          );
        })}
      </Box>
    </Box>
  );
}

function Parte({ s, tipo, m, size, pal, area, libros, active, hayResaltado, ausente, numero, etiqueta, onSelect }) {
  const marcado = active && !ausente;
  const apagado = hayResaltado && !active ? 0.55 : 1;
  const chato = tipo === "MESA" || tipo === "PILA";

  const sx = {
    ...area, position: "relative", minWidth: 0, minHeight: 0, display: "flex", alignItems: "stretch", overflow: "hidden",
    transition: `background-color .3s, border-color .3s, transform .14s ${EASE}`,
    outline: active ? `3px ${ausente ? "dashed" : "solid"} var(--mui-palette-${ausente ? "secondary" : "primary"}-main)` : "none",
    outlineOffset: -1, zIndex: active ? 1 : 0,
    // «acá está»: la parte marcada late dos veces al aparecer o al cambiar
    ...(active ? pulso : {}),
    ...ESTILO[tipo]({ pal, m, marcado }),
    ...(onSelect ? {
      // los lomos de esa parte suben en ola al pasar el mouse o enfocarla
      "@media (hover: hover)": { "&:hover .lomito": { transform: "translateY(-3px) scaleY(1.06)" } },
      "&.Mui-focusVisible .lomito": { transform: "translateY(-3px) scaleY(1.06)" },
      "&:active": { transform: "scale(.98)" },
    } : {}),
  };

  const content = (
    <>
      {chato
        ? <Pilas libros={libros} pilas={Math.max(1, Math.min(s.ancho, 4))} m={m} apagado={apagado} />
        : <Lomos libros={libros} m={m} apagado={apagado} />}
      {tipo === "CAJA" && <FrenteDeCaja pal={pal} />}
      {numero != null && (
        <Typography aria-hidden variant="caption" sx={{
          position: "absolute", top: 1, right: 4, lineHeight: 1.2, fontWeight: 700, fontSize: size === "lg" ? 12 : 10,
          color: marcado ? "primary.contrastText" : "text.secondary", textShadow: marcado ? "none" : "0 0 3px var(--mui-palette-background-paper)",
        }}>
          {numero}
        </Typography>
      )}
    </>
  );

  return onSelect ? (
    <ButtonBase focusRipple onClick={() => onSelect(s)} aria-label={etiqueta} aria-current={active ? "location" : undefined} sx={sx}>
      {content}
    </ButtonBase>
  ) : (
    <Box sx={sx}>{content}</Box>
  );
}

const ESTILO = {
  // Un hueco de estantería: marco, fondo con la sombra del estante de arriba, tabla con canto
  BIBLIOTECA: ({ pal, m, marcado }) => ({
    border: `${m.marco}px solid ${pal.marco}`, borderBottomWidth: m.tabla, borderBottomColor: pal.oscuro,
    bgcolor: marcado ? "primary.main" : pal.fondo,
    backgroundImage: marcado ? "none" : "linear-gradient(180deg, rgba(0,0,0,.22), transparent 45%), linear-gradient(90deg, rgba(0,0,0,.1), transparent 15%, transparent 85%, rgba(0,0,0,.1))",
  }),
  // Una tabla de mesa: los libros se apoyan encima
  MESA: ({ pal, m, marcado }) => ({
    bgcolor: marcado ? "primary.main" : "transparent", borderRadius: "4px 4px 0 0",
    borderBottom: `${m.tabla + 1}px solid ${pal.marco}`,
    boxShadow: `inset 0 -${m.tabla + 1}px 0 -${m.tabla}px ${pal.claro}, 0 2px 0 ${pal.oscuro}`,
  }),
  // Una caja abierta: se ven los lomos asomando por encima del frente
  CAJA: ({ pal, m, marcado }) => ({
    border: `${m.marco}px solid ${pal.oscuro}`, borderTopWidth: 1, borderRadius: "2px 2px 4px 4px",
    bgcolor: marcado ? "primary.main" : pal.fondo,
  }),
  // Libros apilados en el piso: sin mueble, solo una sombra en el suelo
  PILA: ({ marcado }) => ({
    bgcolor: marcado ? "primary.main" : "transparent", borderRadius: 1,
    backgroundImage: marcado ? "none" : "radial-gradient(ellipse at 50% 100%, rgba(0,0,0,.18), transparent 60%)",
  }),
};

/**
 * Los lomitos de un estante: los presentes, en orden, con un espacio antes del
 * que empieza una tanda (si el que la empezaba está afuera, el espacio queda
 * igual). Se cortan en max, pero el resaltado entra siempre.
 */
function lomitosDe(todos, max, resaltado) {
  const r = [];
  let pendiente = false, huboUbicados = false;
  for (const b of todos) {
    if (!tieneLugar(b)) pendiente = false;
    else {
      if (b.espacioAntes && huboUbicados) pendiente = true;
      huboUbicados = true;
    }
    if (estaAfuera(b)) continue;
    r.push({
      key: b.idLibro, color: spineColor(b.titulo), w: spineWidth(b.paginas), h: spineHeight(b.titulo),
      espacio: pendiente && r.length > 0, resaltado: b.idLibro === resaltado,
    });
    pendiente = false;
  }
  const i = r.findIndex((x) => x.resaltado);
  return i >= max ? [...r.slice(0, max - 1), r[i]] : r.slice(0, max);
}

function Lomos({ libros, m, apagado }) {
  const conResaltado = libros.some((sp) => sp.resaltado);
  return (
    <Box aria-hidden sx={{ display: "flex", alignItems: "flex-end", gap: "2px", flex: 1, overflow: "hidden", px: 0.5, pt: "12%" }}>
      {libros.map((sp, i) => (
        <Box key={sp.key} className="lomito" style={{ transitionDelay: `${Math.min(i, 20) * 14}ms` }} sx={{
          transformOrigin: "bottom center", transition: `transform .3s ${EASE_REBOTE}, opacity .25s`,
          width: m.lomo * sp.w, flexShrink: 0, bgcolor: sp.color, borderRadius: "2px 2px 0 0",
          height: `${Math.round(sp.h * 100)}%`, opacity: conResaltado && !sp.resaltado ? 0.4 : apagado,
          backgroundImage: "linear-gradient(90deg, rgba(0,0,0,.25), rgba(255,255,255,.18) 35%, rgba(0,0,0,.2))",
          // un espacio entre tandas
          ...(sp.espacio ? { ml: `${Math.round(m.lomo * 1.4)}px` } : {}),
          // el libro buscado: con un borde claro que se ve sobre el estante marcado, y latiendo
          ...(sp.resaltado ? {
            position: "relative", zIndex: 1, opacity: 1, height: `${Math.min(100, Math.round(sp.h * 100) + 6)}%`,
            outline: "2px solid var(--mui-palette-background-paper)", outlineOffset: 0, ...pulsoLargo,
          } : {}),
        }} />
      ))}
    </Box>
  );
}

/** Libros acostados, en una o varias pilas, de abajo hacia arriba. */
function Pilas({ libros, pilas, m, apagado }) {
  const porPila = Math.ceil(libros.length / pilas) || 1;
  const grupos = Array.from({ length: pilas }, (_, i) => libros.slice(i * porPila, (i + 1) * porPila));
  return (
    <Box aria-hidden sx={{ display: "flex", alignItems: "flex-end", justifyContent: "space-evenly", flex: 1, overflow: "hidden", px: 0.5, pt: "8%" }}>
      {grupos.map((g, gi) => (
        <Box key={gi} sx={{ display: "flex", flexDirection: "column-reverse", alignItems: "center", width: `${Math.round(80 / pilas)}%`, height: "100%", overflow: "hidden" }}>
          {g.map((b, i) => (
            <Box key={b.key} className="lomito" style={{ transitionDelay: `${Math.min(i, 20) * 14}ms` }} sx={{
              flexShrink: 0, height: Math.max(2, Math.round(m.chato * b.w)), width: `${Math.round(68 + b.h * 30)}%`,
              ml: `${((i * 7) % 5) - 2}px`, bgcolor: b.color, borderRadius: "1px", opacity: apagado,
              transition: `transform .3s ${EASE_REBOTE}, opacity .25s`,
              backgroundImage: "linear-gradient(180deg, rgba(255,255,255,.2), rgba(0,0,0,.2))",
              boxShadow: "0 1px 0 rgba(0,0,0,.15)",
            }} />
          ))}
        </Box>
      ))}
    </Box>
  );
}

function FrenteDeCaja({ pal }) {
  return (
    <Box aria-hidden sx={{
      position: "absolute", left: 0, right: 0, bottom: 0, height: "42%",
      bgcolor: pal.marco, backgroundImage: `linear-gradient(180deg, ${pal.claro} 0 2px, transparent 2px), linear-gradient(180deg, rgba(255,255,255,.1), rgba(0,0,0,.15))`,
      display: "grid", placeItems: "center",
    }}>
      {/* la manija */}
      <Box sx={{ width: "26%", maxWidth: 40, height: "18%", minHeight: 2, borderRadius: 4, bgcolor: pal.oscuro }} />
    </Box>
  );
}
