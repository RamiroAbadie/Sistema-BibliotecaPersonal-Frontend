import { Link as RouterLink } from "react-router-dom";
import {
  Alert, Box, Button, Dialog, DialogActions, DialogContent, DialogTitle, Link, Typography, useMediaQuery,
} from "@mui/material";
import PlaylistAddIcon from "@mui/icons-material/PlaylistAdd";
import { useAgregarAHojaMutation, useGetEtiquetasQuery, useGetSelloQuery, useQuitarDeHojaMutation } from "../api/api";
import { toApiError } from "../api/errors";
import { direccionBase, esDireccionLocal, urlEtiqueta } from "../domain/qr";
import { SELLO_POR_DEFECTO, medidasEtiqueta, unidadPx } from "../domain/sello";
import { loadOpcionesEtiquetas } from "../domain/storage";
import { plural } from "../domain/text";
import { Etiqueta } from "./EtiquetaQr";
import { Loading } from "./States";

const fecha = new Intl.DateTimeFormat("es", { day: "numeric", month: "long", year: "numeric" });

/** La etiqueta QR de un libro: verla, probarla con el celular y sumarla a la hoja para imprimir. */
export default function EtiquetaDialog({ open, libro, onClose }) {
  const fullScreen = useMediaQuery((t) => t.breakpoints.down("sm"));
  const sello = useGetSelloQuery(undefined, { skip: !open });
  const etiquetas = useGetEtiquetasQuery(undefined, { skip: !open });
  const [agregar, agregarEstado] = useAgregarAHojaMutation();
  const [quitar, quitarEstado] = useQuitarDeHojaMutation();

  const datos = sello.data ?? SELLO_POR_DEFECTO;
  const base = direccionBase(datos);
  const propia = etiquetas.data?.find((e) => e.idLibro === libro.idLibro);
  const enHoja = etiquetas.data?.filter((e) => e.enHoja).length ?? 0;
  const opciones = loadOpcionesEtiquetas();
  const m = medidasEtiqueta(opciones.tamano ?? "mediana", "a4", opciones.conTitulo ?? true);
  const ocupado = agregarEstado.isLoading || quitarEstado.isLoading;
  const fallo = agregarEstado.error ?? quitarEstado.error ?? sello.error ?? etiquetas.error;

  return (
    <Dialog open={open} onClose={onClose} fullScreen={fullScreen} maxWidth="xs" fullWidth aria-labelledby="etiqueta-title">
      <DialogTitle id="etiqueta-title">Etiqueta QR</DialogTitle>
      <DialogContent>
        {sello.isLoading || etiquetas.isLoading ? <Loading /> : (
          <>
            <Box sx={{ display: "flex", justifyContent: "center", py: 2, borderRadius: 2, bgcolor: "madera.fondo" }}>
              <Box sx={{ boxShadow: "0 10px 24px -14px rgba(0,0,0,.55)" }}>
                <Etiqueta libro={libro} url={urlEtiqueta(base, libro.idLibro)} sello={datos} m={m} u={unidadPx(30 / m.qr * 5.4)} conTitulo={opciones.conTitulo ?? true} />
              </Box>
            </Box>
            <Typography color="text.secondary" sx={{ mt: 2 }}>
              Para pegar en la primera página. Al escanearlo se abre esta ficha
              {esDireccionLocal(base) ? "." : ": probalo ahora apuntando la cámara del celular a la pantalla."}
            </Typography>
            {esDireccionLocal(base) && (
              <Alert severity="warning" sx={{ mt: 2 }}>
                Todavía abre {base}, que desde el celular no funciona. Configurá la dirección en <Link component={RouterLink} to="/etiquetas" color="inherit" fontWeight={700}>el sello</Link>.
              </Alert>
            )}
            {propia?.impresa && (
              <Typography sx={{ mt: 1.5 }} fontWeight={700}>Ya se imprimió su etiqueta el {fecha.format(new Date(propia.impresa))}.</Typography>
            )}
            {propia?.enHoja && (
              <Alert severity="success" sx={{ mt: 2 }}>
                Está en la hoja para imprimir{enHoja > 1 ? `, junto con ${plural(enHoja - 1, "etiqueta más", "etiquetas más")}` : ""}.
              </Alert>
            )}
            {fallo && <Alert severity="error" sx={{ mt: 2 }}>{toApiError(fallo).message}</Alert>}
          </>
        )}
      </DialogContent>
      <DialogActions sx={{ px: 3, pb: 2, flexWrap: "wrap", gap: 1 }}>
        <Button onClick={onClose}>Cerrar</Button>
        <Button component={RouterLink} to="/etiquetas">{enHoja ? `Ver la hoja (${enHoja})` : "Sello y hoja"}</Button>
        {propia?.enHoja ? (
          <Button variant="outlined" disabled={ocupado} onClick={() => quitar(libro.idLibro)}>Quitar de la hoja</Button>
        ) : (
          <Button variant="contained" startIcon={<PlaylistAddIcon />} disabled={ocupado || etiquetas.isLoading} onClick={() => agregar([libro.idLibro])}>
            {propia?.impresa ? "Imprimir otra" : "Agregar a la hoja"}
          </Button>
        )}
      </DialogActions>
    </Dialog>
  );
}
