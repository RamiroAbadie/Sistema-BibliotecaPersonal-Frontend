import { useState } from "react";
import {
  Alert, Box, Button, ButtonBase, Chip, IconButton, MenuItem, Stack, TextField, Tooltip, Typography,
} from "@mui/material";
import AddIcon from "@mui/icons-material/Add";
import ArrowBackIcon from "@mui/icons-material/ArrowBack";
import ArrowForwardIcon from "@mui/icons-material/ArrowForward";
import ArrowUpwardIcon from "@mui/icons-material/ArrowUpward";
import ArrowDownwardIcon from "@mui/icons-material/ArrowDownward";
import DeleteOutlineIcon from "@mui/icons-material/DeleteOutline";
import VerticalSplitOutlinedIcon from "@mui/icons-material/VerticalSplitOutlined";
import HorizontalSplitOutlinedIcon from "@mui/icons-material/HorizontalSplitOutlined";
import UnfoldMoreIcon from "@mui/icons-material/UnfoldMore";
import UnfoldLessIcon from "@mui/icons-material/UnfoldLess";
import MergeTypeIcon from "@mui/icons-material/MergeType";
import ColorPicker from "./ColorPicker";
import {
  MAX_COLUMNAS, MAX_FILAS, MODELOS, TIPOS, agregarArriba, agregarEn, aplicarModelo, dimensiones, dividir,
  estanteEn, etiquetaPrevista, mover, numeros, ordenLectura, paleta, quitar, redimensionar, tieneLibros, unir, vecinoParaUnir,
} from "../domain/muebles";
import { plural } from "../domain/text";

const LADO_TEXTO = { izquierda: "el de la izquierda", derecha: "el de la derecha", arriba: "el de arriba", abajo: "el de abajo" };

/**
 * Dibujar la forma real del mueble: una grilla donde cada estante ocupa sus
 * celdas. Tocar un estante lo elige; tocar un hueco (+) agrega uno ahí. Al
 * estante elegido se le puede cambiar el tamaño, moverlo, partirlo, unirlo
 * con el de al lado, ponerle nombre y color, o quitarlo si está vacío.
 * Todo con botones: funciona igual con el dedo, el mouse o el teclado.
 */
export default function FormaEditor({ tipo, color, estantes, onChange, seleccion, onSeleccion }) {
  const [aviso, setAviso] = useState(null);
  const t = TIPOS[tipo] ?? TIPOS.BIBLIOTECA;
  const { columnas, filas } = dimensiones(estantes);
  const nums = numeros(estantes);
  const elegido = estantes.find((e) => e.clave === seleccion) ?? null;
  const etiqueta = (e) => etiquetaPrevista(e, nums.get(e.clave), estantes.length, tipo) ?? "La única parte";

  // Lienzo: la grilla del mueble más una fila arriba y una columna a la derecha para agregar
  const cols = Math.min(MAX_COLUMNAS, columnas + 1);
  const rows = Math.min(MAX_FILAS, filas + 1);

  const aplicar = (resultado, mensaje) => {
    if (!resultado || resultado.error) {
      setAviso(resultado?.error ?? mensaje);
      return false;
    }
    setAviso(null);
    if (Array.isArray(resultado)) onChange(resultado);
    else {
      onChange(resultado.estantes);
      if (resultado.clave) onSeleccion(resultado.clave);
    }
    return true;
  };

  const cambiarElegido = (cambios) => onChange(estantes.map((e) => (e.clave === seleccion ? { ...e, ...cambios } : e)));

  const huecos = [];
  for (let f = rows - 1; f >= 0; f--) {
    for (let c = 0; c < cols; c++) {
      if (!estanteEn(estantes, c, f)) huecos.push({ c, f });
    }
  }

  return (
    <Stack spacing={2}>
      <Modelos tipo={tipo} estantes={estantes} onAplicar={(posiciones) => {
        const { estantes: nuevos, quitados } = aplicarModelo(estantes, posiciones);
        const conLibros = quitados.filter(tieneLibros);
        if (conLibros.length) {
          setAviso(`Ese modelo tiene menos lugares y ${conLibros.map(etiqueta).join(", ")} ${conLibros.length === 1 ? "tiene" : "tienen"} libros. Movelos antes, o elegí uno con más ${t.partes}.`);
          return;
        }
        setAviso(null);
        onChange(nuevos);
        onSeleccion(null);
      }} />

      <Box sx={{ display: "flex", gap: 2, flexDirection: { xs: "column", sm: "row" }, alignItems: { sm: "flex-start" } }}>
        {/* El lienzo */}
        <Box sx={{ flexShrink: 0, maxWidth: "100%", overflowX: "auto", pb: 0.5 }}>
          <Typography id="forma-lienzo" variant="caption" color="text.secondary" component="p" sx={{ mb: 0.75, maxWidth: 300 }}>
            Tocá {t.femenino ? "una" : "un"} {t.parte} para cambiarl{t.femenino ? "a" : "o"}, o un <b>+</b> para agregar {t.femenino ? "una" : "uno"} ahí.
          </Typography>
          <Box role="group" aria-labelledby="forma-lienzo" sx={{
            display: "grid", gap: "3px", p: "3px", borderRadius: 1.5, width: "max-content",
            gridTemplateColumns: `repeat(${cols}, minmax(40px, 64px))`, gridTemplateRows: `repeat(${rows}, 46px)`,
            bgcolor: "action.hover", border: "1px dashed", borderColor: "divider",
          }}>
            {huecos.map(({ c, f }) => (
              <ButtonBase
                key={`h${c}-${f}`} focusRipple
                aria-label={`Agregar ${t.femenino ? "una" : "un"} ${t.parte} en la fila ${f + 1} desde abajo, columna ${c + 1}`}
                onClick={() => aplicar(agregarEn(estantes, c, f), `No entran más ${t.partes}.`)}
                sx={{
                  gridColumn: `${c + 1}`, gridRow: `${rows - f}`, borderRadius: 1, color: "text.disabled",
                  border: "1px dashed transparent", transition: "border-color .2s, color .2s, background-color .2s",
                  "&:hover, &.Mui-focusVisible": { borderColor: "primary.main", color: "primary.main", bgcolor: "background.paper" },
                }}
              >
                <AddIcon fontSize="small" />
              </ButtonBase>
            ))}
            {ordenLectura(estantes).map((e) => {
              const pal = paleta(color, e.color);
              const activo = e.clave === seleccion;
              const n = (e.cantidadLibros ?? 0) + (e.cantidadFuera ?? 0);
              return (
                <ButtonBase
                  key={e.clave} focusRipple
                  aria-pressed={activo}
                  aria-label={`${etiqueta(e)}: ${e.ancho} de ancho y ${e.alto} de alto${n ? `, ${plural(n, "libro")}` : ", vacío"}`}
                  onClick={() => { setAviso(null); onSeleccion(activo ? null : e.clave); }}
                  sx={{
                    gridColumn: `${e.columna + 1} / span ${e.ancho}`, gridRow: `${rows - e.fila - e.alto + 1} / span ${e.alto}`,
                    position: "relative", borderRadius: 1, overflow: "hidden", minWidth: 0,
                    bgcolor: pal.fondo, border: `3px solid ${pal.marco}`, borderBottomWidth: 5, borderBottomColor: pal.oscuro,
                    backgroundImage: "linear-gradient(180deg, rgba(0,0,0,.18), transparent 50%)",
                    outline: activo ? "3px solid var(--mui-palette-primary-main)" : "none", outlineOffset: 1, zIndex: activo ? 1 : 0,
                    transition: "transform .15s", "&:active": { transform: "scale(.97)" },
                  }}
                >
                  <Box sx={{
                    px: 0.75, py: 0.25, borderRadius: 1, maxWidth: "calc(100% - 8px)", bgcolor: "background.paper",
                    boxShadow: 1, fontSize: 12, fontWeight: 700, lineHeight: 1.3, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap",
                  }}>
                    {e.nombre?.trim() || nums.get(e.clave)}{n ? ` · ${plural(n, "libro")}` : ""}
                  </Box>
                </ButtonBase>
              );
            })}
          </Box>
          <Button size="small" startIcon={<AddIcon />} sx={{ mt: 1 }} onClick={() => aplicar(agregarArriba(estantes), `No entran más ${t.partes}.`)}>
            Agregar {t.femenino ? "una" : "uno"} arriba de todo
          </Button>
        </Box>

        {/* Lo que se puede hacer con el elegido */}
        <Box sx={{ flex: 1, minWidth: 0 }} aria-live="polite">
          {aviso && <Alert severity="info" onClose={() => setAviso(null)} sx={{ mb: 1.5 }}>{aviso}</Alert>}
          {elegido ? (
            <Herramientas
              key={elegido.clave} e={elegido} etiqueta={etiqueta(elegido)} t={t} estantes={estantes}
              onNombre={(nombre) => cambiarElegido({ nombre })}
              onColor={(c) => cambiarElegido({ color: c })}
              hacer={aplicar}
            />
          ) : (
            <Typography variant="body2" color="text.secondary">
              {plural(estantes.length, t.parte, t.partes)}. Elegí {t.femenino ? "una" : "uno"} en el dibujo para cambiarle el tamaño, moverl{t.femenino ? "a" : "o"},
              partirl{t.femenino ? "a" : "o"} en dos, unirl{t.femenino ? "a" : "o"} con {t.femenino ? "la" : "el"} de al lado o ponerle nombre y color.
            </Typography>
          )}
        </Box>
      </Box>
    </Stack>
  );
}

function Herramientas({ e, etiqueta, t, estantes, onNombre, onColor, hacer }) {
  const n = (e.cantidadLibros ?? 0) + (e.cantidadFuera ?? 0);
  const sinLugar = "No hay lugar libre de ese lado.";
  const lados = ["izquierda", "derecha", "arriba", "abajo"].filter((l) => vecinoParaUnir(estantes, e.clave, l));
  const art = t.femenino ? "la" : "el";

  return (
    <Stack spacing={2}>
      <Box sx={{ display: "flex", alignItems: "center", gap: 1, flexWrap: "wrap" }}>
        <Typography variant="h4" component="h3">{etiqueta}</Typography>
        <Chip size="small" label={n ? plural(n, "libro") : "Vacío"} />
      </Box>

      <TextField
        size="small" label={`Nombre ${t.femenino ? "de esta" : "de este"} ${t.parte} (opcional)`} value={e.nombre ?? ""}
        onChange={(ev) => onNombre(ev.target.value.slice(0, 40))}
        placeholder={etiqueta}
        helperText="Por ejemplo «Cubo rojo», «Revistas» o «Cajón de arriba»."
      />

      <ColorPicker label="Color del fondo" value={e.color ?? null} onChange={onColor} sinColor="Como el mueble" size={28} />

      <Grupo titulo="Mover">
        <Tooltip title="Mover a la izquierda"><span><IconButton aria-label="Mover a la izquierda" onClick={() => hacer(mover(estantes, e.clave, "izquierda"), sinLugar)}><ArrowBackIcon /></IconButton></span></Tooltip>
        <Tooltip title="Mover hacia abajo"><span><IconButton aria-label="Mover hacia abajo" onClick={() => hacer(mover(estantes, e.clave, "abajo"), sinLugar)}><ArrowDownwardIcon /></IconButton></span></Tooltip>
        <Tooltip title="Mover hacia arriba"><span><IconButton aria-label="Mover hacia arriba" onClick={() => hacer(mover(estantes, e.clave, "arriba"), sinLugar)}><ArrowUpwardIcon /></IconButton></span></Tooltip>
        <Tooltip title="Mover a la derecha"><span><IconButton aria-label="Mover a la derecha" onClick={() => hacer(mover(estantes, e.clave, "derecha"), sinLugar)}><ArrowForwardIcon /></IconButton></span></Tooltip>
      </Grupo>

      <Grupo titulo="Tamaño">
        <Button size="small" variant="outlined" startIcon={<UnfoldMoreIcon sx={{ transform: "rotate(90deg)" }} />} onClick={() => hacer(redimensionar(estantes, e.clave, 1, 0), "No hay lugar a la derecha para agrandarlo.")}>Más ancho</Button>
        <Button size="small" variant="outlined" startIcon={<UnfoldLessIcon sx={{ transform: "rotate(90deg)" }} />} disabled={e.ancho <= 1} onClick={() => hacer(redimensionar(estantes, e.clave, -1, 0))}>Más angosto</Button>
        <Button size="small" variant="outlined" startIcon={<UnfoldMoreIcon />} onClick={() => hacer(redimensionar(estantes, e.clave, 0, 1), "No hay lugar arriba para agrandarlo.")}>Más alto</Button>
        <Button size="small" variant="outlined" startIcon={<UnfoldLessIcon />} disabled={e.alto <= 1} onClick={() => hacer(redimensionar(estantes, e.clave, 0, -1))}>Más bajo</Button>
      </Grupo>

      <Grupo titulo="Partir o unir">
        <Button size="small" variant="outlined" startIcon={<VerticalSplitOutlinedIcon />} onClick={() => hacer(dividir(estantes, e.clave, "lado"), "No se puede partir más.")}>En dos, lado a lado</Button>
        <Button size="small" variant="outlined" startIcon={<HorizontalSplitOutlinedIcon />} onClick={() => hacer(dividir(estantes, e.clave, "arriba"), "No se puede partir más.")}>En dos, uno arriba del otro</Button>
        {lados.map((l) => (
          <Button key={l} size="small" variant="outlined" startIcon={<MergeTypeIcon />} onClick={() => hacer(unir(estantes, e.clave, l))}>
            Unir con {LADO_TEXTO[l].replace("el de", `${art} de`)}
          </Button>
        ))}
      </Grupo>
      {(e.cantidadLibros ?? 0) + (e.cantidadFuera ?? 0) > 0 && (
        <Typography variant="caption" color="text.secondary">Al partir{t.femenino ? "la" : "lo"}, los libros quedan en la parte de la izquierda (o la de abajo).</Typography>
      )}

      <Box>
        <Button
          color="error" startIcon={<DeleteOutlineIcon />} disabled={n > 0 || estantes.length <= 1}
          onClick={() => hacer(quitar(estantes, e.clave))}
        >
          Quitar {t.femenino ? "esta" : "este"} {t.parte}
        </Button>
        {n > 0 && <Typography variant="caption" color="text.secondary" component="p">Tiene libros: para quitarl{t.femenino ? "a" : "o"}, primero movelos a otro lugar.</Typography>}
      </Box>
      <Typography variant="caption" color="text.secondary">{t.femenino ? "Las" : "Los"} {t.partes} se numeran de abajo hacia arriba y de izquierda a derecha.</Typography>
    </Stack>
  );
}

function Grupo({ titulo, children }) {
  return (
    <Box role="group" aria-label={titulo}>
      <Typography variant="body2" fontWeight={700} sx={{ mb: 0.5 }}>{titulo}</Typography>
      <Box sx={{ display: "flex", flexWrap: "wrap", gap: 1 }}>{children}</Box>
    </Box>
  );
}

/** Modelos para empezar: con un toque se arma la forma (los estantes existentes se conservan). */
function Modelos({ tipo, estantes, onAplicar }) {
  const modelos = MODELOS[tipo] ?? MODELOS.BIBLIOTECA;
  const [id, setId] = useState(modelos[0].id);
  const modelo = modelos.find((m) => m.id === id) ?? modelos[0];
  const [cantidad, setCantidad] = useState(String(modelo.def ?? 1));
  const n = Number(cantidad);
  const valido = !modelo.param || (/^\d+$/.test(cantidad) && n >= 1 && n <= modelo.max);

  return (
    <Box sx={{ p: 1.5, borderRadius: 2, bgcolor: "action.hover" }}>
      <Typography variant="body2" fontWeight={700} sx={{ mb: 1 }}>Empezar de un modelo</Typography>
      <Box sx={{ display: "flex", flexWrap: "wrap", gap: 1, alignItems: "flex-start" }}>
        <TextField
          select size="small" label="Modelo" value={modelo.id} sx={{ minWidth: 220, flex: "1 1 220px" }}
          onChange={(ev) => {
            const m = modelos.find((x) => x.id === ev.target.value);
            setId(m.id);
            if (m.param) setCantidad(String(m.def));
          }}
        >
          {modelos.map((m) => <MenuItem key={m.id} value={m.id}>{m.nombre}</MenuItem>)}
        </TextField>
        {modelo.param && (
          <TextField
            size="small" label={`Cantidad de ${modelo.param}`} value={cantidad} onChange={(ev) => setCantidad(ev.target.value)}
            slotProps={{ htmlInput: { inputMode: "numeric", pattern: "[0-9]*" } }} sx={{ width: 170 }}
            error={!valido} helperText={!valido ? `Entre 1 y ${modelo.max}` : " "}
          />
        )}
        <Button variant="outlined" disabled={!valido} onClick={() => onAplicar(modelo.armar(modelo.param ? n : 1))} sx={{ mt: 0.25 }}>
          {estantes.length ? "Usar este modelo" : "Armar"}
        </Button>
      </Box>
    </Box>
  );
}
