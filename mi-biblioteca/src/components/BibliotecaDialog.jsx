import { useMemo, useState } from "react";
import {
  Alert, Box, Button, Dialog, DialogActions, DialogContent, DialogTitle, Divider, Stack, TextField, Typography, useMediaQuery,
} from "@mui/material";
import { useActualizarBibliotecaMutation, useCrearBibliotecaMutation } from "../api/api";
import { toApiError } from "../api/errors";
import { MODELOS, TIPOS, aplicarModelo, etiquetaPrevista, numeros, paraEditar, paraGuardar } from "../domain/muebles";
import BookcaseDiagram from "./BookcaseDiagram";
import ColorPicker from "./ColorPicker";
import FormaEditor from "./FormaEditor";
import { ICONOS_TIPO } from "./iconosTipo";

const visuallyHidden = { position: "absolute", top: "50%", left: "50%", opacity: 0, width: 1, height: 1, margin: 0, pointerEvents: "none" };

/**
 * Crear o editar un lugar: qué es (biblioteca, mesa, caja, pila), su nombre,
 * su color y su forma real. Los estantes que ya existen conservan sus libros;
 * quitar uno solo se puede si está vacío (lo valida también el backend).
 */
export default function BibliotecaDialog({ open, biblioteca, onClose, onSaved }) {
  return open ? <BibliotecaForm biblioteca={biblioteca} onClose={onClose} onSaved={onSaved} /> : null;
}

const formaInicial = (tipo) => {
  const m = MODELOS[tipo][0];
  return aplicarModelo([], m.armar(m.def ?? 1)).estantes;
};

function BibliotecaForm({ biblioteca, onClose, onSaved }) {
  const fullScreen = useMediaQuery((t) => t.breakpoints.down("md"));
  const [tipo, setTipo] = useState(biblioteca?.tipo ?? "BIBLIOTECA");
  const [nombre, setNombre] = useState(biblioteca?.nombre ?? "");
  const [color, setColor] = useState(biblioteca?.color ?? null);
  const [estantes, setEstantes] = useState(() => (biblioteca ? paraEditar(biblioteca.estantes) : formaInicial("BIBLIOTECA")));
  const [tocada, setTocada] = useState(Boolean(biblioteca));
  const [seleccion, setSeleccion] = useState(null);
  const [errors, setErrors] = useState({});
  const [apiError, setApiError] = useState(null);
  const [crear, crearState] = useCrearBibliotecaMutation();
  const [actualizar, actualizarState] = useActualizarBibliotecaMutation();
  const busy = crearState.isLoading || actualizarState.isLoading;
  const t = TIPOS[tipo];

  // Lo que se va a ver: el mismo dibujo que en el resto de la app
  const vista = useMemo(() => {
    const nums = numeros(estantes);
    return {
      nombre: nombre.trim() || t.nombre, tipo, color,
      estantes: estantes.map((e) => ({ ...e, idUbicacion: e.clave, estante: nums.get(e.clave), etiqueta: etiquetaPrevista(e, nums.get(e.clave), estantes.length, tipo) })),
    };
  }, [estantes, nombre, tipo, color, t.nombre]);

  const cambiarTipo = (nuevo) => {
    setTipo(nuevo);
    // Recién creando y sin haber tocado la forma: se arma la típica de ese tipo
    if (!tocada) {
      setEstantes(formaInicial(nuevo));
      setSeleccion(null);
    }
  };

  const submit = async (e) => {
    e.preventDefault();
    const errs = {};
    if (!nombre.trim()) errs.nombre = "Ingresá un nombre";
    setErrors(errs);
    if (Object.keys(errs).length || busy) return;
    setApiError(null);
    try {
      const body = { nombre: nombre.trim(), tipo, color, estantes: paraGuardar(estantes) };
      const saved = biblioteca
        ? await actualizar({ id: biblioteca.idBiblioteca, body }).unwrap()
        : await crear(body).unwrap();
      onSaved?.(saved);
      onClose();
    } catch (err) {
      const e2 = toApiError(err);
      const { nombre: errNombre, ...otros } = e2.fieldErrors ?? {};
      setErrors(errNombre ? { nombre: errNombre } : {});
      setApiError(errNombre && !Object.keys(otros).length ? null : { ...e2, message: Object.values(otros)[0] ?? e2.message });
    }
  };

  return (
    <Dialog open onClose={busy ? undefined : onClose} fullScreen={fullScreen} maxWidth="lg" fullWidth aria-labelledby="bib-title">
      <form onSubmit={submit} noValidate style={{ display: "contents" }}>
        <DialogTitle id="bib-title">{biblioteca ? `Editar «${biblioteca.nombre}»` : "Nuevo lugar"}</DialogTitle>
        <DialogContent dividers>
          <Box sx={{ display: "grid", gap: 3, gridTemplateColumns: { xs: "minmax(0, 1fr)", md: "minmax(0, 1fr) 240px" } }}>
            <Stack spacing={3} sx={{ minWidth: 0 }}>
              <Box component="fieldset" sx={{ border: 0, p: 0, m: 0, minWidth: 0 }}>
                <Typography component="legend" fontWeight={700} sx={{ mb: 1 }}>¿Qué es?</Typography>
                <Box sx={{ display: "grid", gap: 1, gridTemplateColumns: { xs: "1fr 1fr", sm: "repeat(4, minmax(0, 1fr))" } }}>
                  {Object.entries(TIPOS).map(([clave, x]) => {
                    const Icono = ICONOS_TIPO[clave];
                    const elegido = clave === tipo;
                    return (
                      <Box component="label" key={clave} sx={{
                        position: "relative", display: "flex", flexDirection: "column", alignItems: "flex-start", gap: 0.5, p: 1.25,
                        borderRadius: 2, border: "2px solid", cursor: "pointer",
                        borderColor: elegido ? "primary.main" : "divider", bgcolor: elegido ? "action.selected" : "background.paper",
                        "&:has(input:focus-visible)": { outline: "3px solid var(--mui-palette-primary-main)", outlineOffset: 2 },
                      }}>
                        <input type="radio" name="tipo-lugar" value={clave} checked={elegido} onChange={() => cambiarTipo(clave)} style={visuallyHidden} />
                        <Icono aria-hidden sx={{ color: elegido ? "primary.main" : "madera.dark" }} />
                        <Typography fontWeight={700} sx={{ lineHeight: 1.2 }}>{x.nombre}</Typography>
                        <Typography variant="caption" color="text.secondary" sx={{ lineHeight: 1.25 }}>{x.descripcion}</Typography>
                      </Box>
                    );
                  })}
                </Box>
              </Box>

              <TextField
                label="Nombre" value={nombre} autoFocus={!biblioteca} onChange={(e) => setNombre(e.target.value)}
                placeholder={t.ejemplo}
                error={Boolean(errors.nombre)} helperText={errors.nombre}
                slotProps={{ htmlInput: { maxLength: 100 } }}
              />

              <ColorPicker label="Color del mueble" value={color} onChange={setColor} />

              <Divider />

              <Box>
                <Typography variant="h3" component="h2" sx={{ mb: 0.5 }}>Forma</Typography>
                <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                  Armala como se ve en la realidad: {t.partes} de distinto tamaño, uno al lado del otro, en escalera…
                </Typography>
                <FormaEditor
                  tipo={tipo} color={color} estantes={estantes}
                  onChange={(nuevos) => { setEstantes(nuevos); setTocada(true); }}
                  seleccion={seleccion} onSeleccion={setSeleccion}
                />
              </Box>
            </Stack>

            {/* Vista previa: cómo se va a ver en Estantes y en la ficha de cada libro */}
            <Box sx={{ order: { xs: -1, md: 0 } }}>
              <Box sx={{ position: { md: "sticky" }, top: 0, p: 2, borderRadius: 3, bgcolor: "madera.fondo", border: "1px solid", borderColor: "divider" }}>
                <Typography variant="overline" color="text.secondary" component="p" sx={{ mb: 1 }}>Así se va a ver</Typography>
                <Box sx={{ maxWidth: 220, mx: "auto" }}>
                  <BookcaseDiagram biblioteca={vista} highlightId={seleccion ?? undefined} size="md" />
                </Box>
                <Typography variant="body2" fontWeight={700} sx={{ mt: 1.5, textAlign: "center", wordBreak: "break-word" }}>{vista.nombre}</Typography>
              </Box>
            </Box>
          </Box>
          {apiError && <Alert severity="error" sx={{ mt: 2 }}>{apiError.message}</Alert>}
        </DialogContent>
        <DialogActions sx={{ px: 3, py: 1.5 }}>
          <Button onClick={onClose} disabled={busy}>Cancelar</Button>
          <Button type="submit" variant="contained" disabled={busy}>{busy ? "Guardando…" : "Guardar"}</Button>
        </DialogActions>
      </form>
    </Dialog>
  );
}
