import { useState } from "react";
import { Alert, Button, Dialog, DialogActions, DialogContent, DialogTitle, Stack, TextField, useMediaQuery } from "@mui/material";
import { useActualizarBibliotecaMutation, useCrearBibliotecaMutation } from "../api/api";
import { toApiError } from "../api/errors";

/** Crear o editar un mueble. Achicar solo quita estantes vacíos (lo valida el backend). */
export default function BibliotecaDialog({ open, biblioteca, onClose, onSaved }) {
  return open ? <BibliotecaForm biblioteca={biblioteca} onClose={onClose} onSaved={onSaved} /> : null;
}

function BibliotecaForm({ biblioteca, onClose, onSaved }) {
  const fullScreen = useMediaQuery((t) => t.breakpoints.down("sm"));
  const [nombre, setNombre] = useState(biblioteca?.nombre ?? "");
  const [estantes, setEstantes] = useState(String(biblioteca?.estantes.length ?? 5));
  const [errors, setErrors] = useState({});
  const [apiError, setApiError] = useState(null);
  const [crear, crearState] = useCrearBibliotecaMutation();
  const [actualizar, actualizarState] = useActualizarBibliotecaMutation();
  const busy = crearState.isLoading || actualizarState.isLoading;

  const submit = async (e) => {
    e.preventDefault();
    const n = Number(estantes);
    const errs = {};
    if (!nombre.trim()) errs.nombre = "Ingresá un nombre para la biblioteca";
    if (!/^\d+$/.test(estantes.trim()) || n < 1) errs.cantidadEstantes = "Tiene que tener al menos 1 estante";
    else if (n > 40) errs.cantidadEstantes = "Hasta 40 estantes";
    setErrors(errs);
    if (Object.keys(errs).length || busy) return;
    setApiError(null);
    try {
      const body = { nombre: nombre.trim(), cantidadEstantes: n };
      const saved = biblioteca
        ? await actualizar({ id: biblioteca.idBiblioteca, body }).unwrap()
        : await crear(body).unwrap();
      onSaved?.(saved);
      onClose();
    } catch (err) {
      const e2 = toApiError(err);
      setErrors(e2.fieldErrors ?? {});
      setApiError(e2.fieldErrors ? null : e2);
    }
  };

  return (
    <Dialog open onClose={busy ? undefined : onClose} fullScreen={fullScreen} maxWidth="xs" fullWidth aria-labelledby="bib-title">
      <form onSubmit={submit} noValidate>
        <DialogTitle id="bib-title">{biblioteca ? "Editar biblioteca" : "Nueva biblioteca"}</DialogTitle>
        <DialogContent>
          <Stack spacing={2.5} sx={{ pt: 1 }}>
            <TextField
              label="Nombre" value={nombre} autoFocus onChange={(e) => setNombre(e.target.value)}
              placeholder="Por ejemplo: Living, Cuarto de Ana…"
              error={Boolean(errors.nombre)} helperText={errors.nombre}
            />
            <TextField
              label="Cantidad de estantes" value={estantes} onChange={(e) => setEstantes(e.target.value)}
              slotProps={{ htmlInput: { inputMode: "numeric", pattern: "[0-9]*" } }}
              error={Boolean(errors.cantidadEstantes)}
              helperText={errors.cantidadEstantes ?? "Se numeran de abajo (1) hacia arriba."}
            />
            {apiError && <Alert severity="error">{apiError.message}</Alert>}
          </Stack>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button onClick={onClose} disabled={busy}>Cancelar</Button>
          <Button type="submit" variant="contained" disabled={busy}>{busy ? "Guardando…" : "Guardar"}</Button>
        </DialogActions>
      </form>
    </Dialog>
  );
}
