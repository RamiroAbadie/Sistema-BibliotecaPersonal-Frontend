import { useState } from "react";
import { useSelector } from "react-redux";
import {
  Alert, Box, Button, Dialog, DialogActions, DialogContent, DialogContentText, DialogTitle, FormControlLabel, Radio, RadioGroup, Typography, useMediaQuery,
} from "@mui/material";
import ProfileAvatar from "./ProfileAvatar";
import { useGetPerfilesQuery, useSacarLibroMutation } from "../api/api";
import { useOperacion } from "../api/useOperacion";
import { selectPerfil } from "../sesion";

/**
 * «Fuera del estante»: el libro sale sin que nadie lo empiece a leer (se
 * presta, queda en la mesa…). Se registra quién es responsable; por defecto,
 * quien lo anota.
 */
export default function TakeOutDialog({ open, libro, onClose, onDone }) {
  return open ? <TakeOutForm libro={libro} onClose={onClose} onDone={onDone} /> : null;
}

function TakeOutForm({ libro, onClose, onDone }) {
  const fullScreen = useMediaQuery((t) => t.breakpoints.down("sm"));
  const yo = useSelector(selectPerfil);
  const perfiles = useGetPerfilesQuery();
  const [tenedorId, setTenedorId] = useState(yo.idUsuario);
  const [error, setError] = useState(null);
  const [sacar, { isLoading }] = useOperacion(useSacarLibroMutation);

  const submit = async () => {
    setError(null);
    try {
      const actualizado = await sacar({ id: libro.idLibro, modo: "FUERA", tenedorId });
      if (!actualizado) return;
      onDone?.(actualizado);
      onClose();
    } catch (e) {
      setError(e);
    }
  };

  return (
    <Dialog open onClose={isLoading ? undefined : onClose} fullScreen={fullScreen} maxWidth="xs" fullWidth aria-labelledby="fuera-title">
      <DialogTitle id="fuera-title">Sacar «{libro.titulo}» del estante</DialogTitle>
      <DialogContent>
        <DialogContentText sx={{ mb: 2 }}>
          Para cuando sale sin que nadie lo esté leyendo. Va a figurar fuera del estante, con su estante habitual a la vista para devolverlo.
        </DialogContentText>
        <Typography id="fuera-responsable" fontWeight={700} sx={{ mb: 1 }}>¿Quién lo tiene?</Typography>
        <RadioGroup aria-labelledby="fuera-responsable" value={String(tenedorId)} onChange={(e) => setTenedorId(Number(e.target.value))} sx={{ gap: 0.75 }}>
          {(perfiles.data ?? [yo]).map((p) => (
            <FormControlLabel
              key={p.idUsuario} value={String(p.idUsuario)} control={<Radio />}
              label={<Box sx={{ display: "flex", alignItems: "center", gap: 1 }}><ProfileAvatar perfil={p} size={28} /> {p.nombre}{p.idUsuario === yo.idUsuario ? " (vos)" : ""}</Box>}
              sx={{ m: 0, pr: 1, minHeight: 44, borderRadius: 2, border: "1px solid", borderColor: tenedorId === p.idUsuario ? "primary.main" : "divider" }}
            />
          ))}
        </RadioGroup>
        {error && <Alert severity={error.status === 409 ? "warning" : "error"} sx={{ mt: 2 }}>{error.message}</Alert>}
      </DialogContent>
      <DialogActions sx={{ px: 3, pb: 2 }}>
        <Button onClick={onClose} disabled={isLoading}>{error?.status === 409 ? "Cerrar" : "Cancelar"}</Button>
        <Button variant="contained" onClick={submit} disabled={isLoading || error?.status === 409}>
          {isLoading ? "Guardando…" : "Sacar del estante"}
        </Button>
      </DialogActions>
    </Dialog>
  );
}
