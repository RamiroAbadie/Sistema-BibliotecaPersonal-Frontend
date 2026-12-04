import { useState } from "react";
import {
  Alert, Button, Checkbox, Dialog, DialogActions, DialogContent, DialogTitle, FormControlLabel, Radio, RadioGroup, Typography, useMediaQuery,
} from "@mui/material";
import { useSelector } from "react-redux";
import ShelfPicker from "./ShelfPicker";
import { useDevolverLibroMutation } from "../api/api";
import { useOperacion } from "../api/useOperacion";
import { ESTADOS, loLeyo, lugarTexto } from "../domain/estado";
import { selectPerfil } from "../sesion";

/**
 * «Devolver al estante»: el estante habitual es la opción directa; si
 * efectivamente quedó en otro, se elige ese y pasa a ser su estante habitual.
 * Si alguien lo estaba leyendo, se puede anotar que lo terminó (queda entre
 * sus leídos). onReturned(libro, { terminado }).
 */
export default function ReturnBookDialog({ open, libro, bibliotecas, onClose, onReturned }) {
  return open ? <ReturnForm libro={libro} bibliotecas={bibliotecas} onClose={onClose} onReturned={onReturned} /> : null;
}

function ReturnForm({ libro, bibliotecas, onClose, onReturned }) {
  const fullScreen = useMediaQuery((t) => t.breakpoints.down("sm"));
  const [opcion, setOpcion] = useState("habitual");
  const [destino, setDestino] = useState(null);
  const [error, setError] = useState(null);
  const [terminado, setTerminado] = useState(false);
  const [devolver, { isLoading }] = useOperacion(useDevolverLibroMutation);
  const yo = useSelector(selectPerfil);
  const habitual = libro.ubicacion;
  const otro = opcion === "otro";
  // «Lo terminé»: solo si lo estaba leyendo y todavía no figura como leído por esa persona
  const lector = libro.tenedor;
  const puedeTerminar = libro.estado === ESTADOS.LEYENDO && lector && !loLeyo(libro, lector);
  const esYo = lector?.idUsuario === yo?.idUsuario;

  const submit = async () => {
    if (otro && destino == null) { setError({ message: "Elegí en qué estante quedó" }); return; }
    setError(null);
    try {
      const fin = puedeTerminar && terminado;
      const actualizado = await devolver({ id: libro.idLibro, ubicacionId: otro && destino !== habitual.idUbicacion ? destino : undefined, terminado: fin || undefined });
      if (!actualizado) return;
      onReturned?.(actualizado, { terminado: fin });
      onClose();
    } catch (e) {
      setError(e);
    }
  };

  return (
    <Dialog open onClose={isLoading ? undefined : onClose} fullScreen={fullScreen} maxWidth="sm" fullWidth aria-labelledby="devolver-title">
      <DialogTitle id="devolver-title">Devolver «{libro.titulo}» al estante</DialogTitle>
      <DialogContent>
        <RadioGroup value={opcion} onChange={(e) => setOpcion(e.target.value)} aria-label="Dónde queda" sx={{ gap: 1 }}>
          <FormControlLabel
            value="habitual" control={<Radio />}
            label={<><Typography fontWeight={700}>A su estante habitual</Typography><Typography variant="body2" color="text.secondary">{lugarTexto(habitual)}</Typography></>}
            sx={{ m: 0, p: 1, borderRadius: 2, border: "1px solid", borderColor: opcion === "habitual" ? "primary.main" : "divider", alignItems: "flex-start", "& .MuiRadio-root": { pt: 0.5 } }}
          />
          <FormControlLabel
            value="otro" control={<Radio />}
            label={<><Typography fontWeight={700}>Quedó en otro estante</Typography><Typography variant="body2" color="text.secondary">Ese pasa a ser su estante habitual.</Typography></>}
            sx={{ m: 0, p: 1, borderRadius: 2, border: "1px solid", borderColor: otro ? "primary.main" : "divider", alignItems: "flex-start", "& .MuiRadio-root": { pt: 0.5 } }}
          />
        </RadioGroup>
        {otro && (
          <ShelfPicker id="devolver-ubicacion" bibliotecas={bibliotecas} value={destino} onChange={setDestino} error={null} />
        )}
        {puedeTerminar && (
          <FormControlLabel
            control={<Checkbox checked={terminado} onChange={(e) => setTerminado(e.target.checked)} />}
            label={<><Typography fontWeight={700}>{esYo ? "Lo terminé de leer" : `${lector.nombre} lo terminó de leer`}</Typography><Typography variant="body2" color="text.secondary">Queda entre {esYo ? "tus" : "sus"} leídos, a la vista de toda la casa.</Typography></>}
            sx={{ mt: 2, mx: 0, alignItems: "flex-start", "& .MuiCheckbox-root": { pt: 0.5 } }}
          />
        )}
        {error && <Alert severity={error.status === 409 ? "warning" : "error"} sx={{ mt: 2 }}>{error.fieldErrors?.ubicacionId ?? error.message}</Alert>}
      </DialogContent>
      <DialogActions sx={{ px: 3, pb: 2 }}>
        <Button onClick={onClose} disabled={isLoading}>{error?.status === 409 ? "Cerrar" : "Cancelar"}</Button>
        <Button variant="contained" onClick={submit} disabled={isLoading || error?.status === 409}>
          {isLoading ? "Devolviendo…" : "Devolver"}
        </Button>
      </DialogActions>
    </Dialog>
  );
}
