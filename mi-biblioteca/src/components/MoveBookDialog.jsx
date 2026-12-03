import { useState } from "react";
import { Alert, Button, Dialog, DialogActions, DialogContent, DialogTitle, useMediaQuery } from "@mui/material";
import ShelfPicker from "./ShelfPicker";
import { useMoverLibroMutation } from "../api/api";
import { useOperacion } from "../api/useOperacion";

/** Cambiar de estante un libro que está en la biblioteca (PATCH /api/libros/{id}/ubicacion). */
export default function MoveBookDialog({ open, libro, bibliotecas, onClose, onMoved }) {
  return open ? <MoveForm libro={libro} bibliotecas={bibliotecas} onClose={onClose} onMoved={onMoved} /> : null;
}

function MoveForm({ libro, bibliotecas, onClose, onMoved }) {
  const fullScreen = useMediaQuery((t) => t.breakpoints.down("sm"));
  const [destino, setDestino] = useState(libro.ubicacion?.idUbicacion ?? null);
  const [error, setError] = useState(null);
  const [mover, { isLoading }] = useOperacion(useMoverLibroMutation);
  const sinCambios = destino === libro.ubicacion?.idUbicacion;

  const submit = async () => {
    if (destino == null) { setError({ message: "Elegí el estante de destino" }); return; }
    try {
      const actualizado = await mover({ id: libro.idLibro, ubicacionId: destino });
      if (!actualizado) return;
      onMoved?.(actualizado);
      onClose();
    } catch (err) {
      setError(err);
    }
  };

  return (
    <Dialog open onClose={isLoading ? undefined : onClose} fullScreen={fullScreen} maxWidth="sm" fullWidth aria-labelledby="mover-title">
      <DialogTitle id="mover-title">Mover «{libro.titulo}»</DialogTitle>
      <DialogContent>
        <ShelfPicker id="mover-ubicacion" bibliotecas={bibliotecas} value={destino} onChange={setDestino} error={null} />
        {error && <Alert severity="error" sx={{ mt: 2 }}>{error.fieldErrors?.ubicacionId ?? error.message}</Alert>}
      </DialogContent>
      <DialogActions sx={{ px: 3, pb: 2 }}>
        <Button onClick={onClose} disabled={isLoading}>Cancelar</Button>
        <Button variant="contained" onClick={submit} disabled={isLoading || sinCambios}>
          {isLoading ? "Moviendo…" : "Mover acá"}
        </Button>
      </DialogActions>
    </Dialog>
  );
}
