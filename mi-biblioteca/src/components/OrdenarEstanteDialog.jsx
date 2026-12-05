import { Fragment, useState } from "react";
import {
  Alert, Box, Button, ButtonBase, Dialog, DialogActions, DialogContent, DialogTitle, IconButton, Typography, useMediaQuery,
} from "@mui/material";
import ArrowUpwardIcon from "@mui/icons-material/ArrowUpward";
import ArrowDownwardIcon from "@mui/icons-material/ArrowDownward";
import CloseIcon from "@mui/icons-material/Close";
import AddIcon from "@mui/icons-material/Add";
import SpaceBarIcon from "@mui/icons-material/SpaceBar";
import { useOrdenarEstanteMutation } from "../api/api";
import { toApiError } from "../api/errors";
import { estaAfuera } from "../domain/estado";
import {
  apilados, esEspacio, mismoOrden, moverA, nuevoEspacio, ordenDeSecuencia, paraGuardar, ponerEnHueco, secuenciaDeFila, sentidoTexto,
} from "../domain/ordenEstante";
import { spineColor } from "../domain/spines";
import { compareText, plural } from "../domain/text";

/**
 * Ordenar los libros de un estante como están en la realidad. No hace falta
 * ubicarlos a todos: los que quedan sin lugar se muestran al final, por título.
 *
 * Pensado para hacerlo parado frente al estante: se tocan los libros «sin
 * lugar» en el orden en que están y cada uno se suma al final. Para corregir,
 * flechas (un lugar) o tocar un libro y después el hueco donde va.
 *
 * En una mesa o una pila la lista se ve como la pila: arriba de todo, el de
 * arriba (el 1 es el de abajo).
 *
 * Entre los libros se pueden dejar espacios, para separar tandas (en una mesa
 * o una pila, cada tanda es otra pila): se mueven y se quitan como un libro.
 */
export default function OrdenarEstanteDialog({ open, ...props }) {
  return open ? <Orden {...props} /> : null;
}

function Orden({ idUbicacion, deDonde, tipo, libros, onClose }) {
  const fullScreen = useMediaQuery((t) => t.breakpoints.down("sm"));
  const [ordenar, { isLoading }] = useOrdenarEstanteMutation();
  // El orden: IDs de libros y espacios entre tandas
  const [orden, setOrden] = useState(() => ordenDeSecuencia(secuenciaDeFila(libros)));
  const [tomado, setTomado] = useState(null);
  const [error, setError] = useState(null);

  const porId = new Map(libros.map((l) => [l.idLibro, l]));
  // Si mientras tanto un libro pasó a otro estante o se borró, sale del orden
  const vigente = orden.filter((t) => esEspacio(t) || porId.has(t));
  const enOrden = new Set(vigente);
  const sinLugar = libros.filter((l) => !enOrden.has(l.idLibro)).sort((a, b) => compareText(a.titulo, b.titulo));
  const sinCambios = mismoOrden(vigente, ordenDeSecuencia(secuenciaDeFila(libros)));
  const pila = apilados(tipo);
  const largo = vigente.length;
  const n = vigente.filter((t) => !esEspacio(t)).length;
  const numero = new Map(vigente.filter((t) => !esEspacio(t)).map((id, i) => [id, i + 1]));
  const tomadoEn = vigente.indexOf(tomado);

  // Lo que se ve: en una pila, al revés (el de arriba, arriba)
  const vista = pila ? [...vigente].reverse() : vigente;
  const real = (k) => (pila ? largo - 1 - k : k); // índice en el orden de un elemento de la vista
  const huecoReal = (k) => (pila ? largo - k : k); // hueco antes del elemento k de la vista

  const cambiar = (nuevo) => { setOrden(nuevo); setError(null); };
  const agregar = (id) => cambiar([...vigente, id]);
  const espacio = pila ? "Otra pila" : "Espacio entre tandas";
  const puedeEspaciar = n > 0 && !esEspacio(vigente.at(-1));
  const quitar = (id) => { cambiar(vigente.filter((x) => x !== id)); if (tomado === id) setTomado(null); };
  const ponerAca = (k) => { cambiar(ponerEnHueco(vigente, tomado, huecoReal(k))); setTomado(null); };
  // Hacia arriba en la lista: más a la izquierda en un estante, más arriba en una pila
  const subir = (i) => cambiar(moverA(vigente, i, pila ? i + 1 : i - 1));
  const bajar = (i) => cambiar(moverA(vigente, i, pila ? i - 1 : i + 1));
  const [haciaArriba, haciaAbajo] = pila ? ["más arriba", "más abajo"] : ["más a la izquierda", "más a la derecha"];

  const guardar = async () => {
    try {
      await ordenar({ idUbicacion, ...paraGuardar(vigente) }).unwrap();
      onClose();
    } catch (e) {
      // Ante un 409 la lista de libros se vuelve a pedir: el que se fue sale solo del orden
      setError(toApiError(e));
    }
  };

  const titulo = (t) => (esEspacio(t) ? (pila ? "el corte de pila" : "el espacio") : porId.get(t)?.titulo);
  // Un hueco que deja el libro tomado donde está no se ofrece
  const huecoUtil = (k) => tomado != null && !(tomadoEn >= 0 && (huecoReal(k) === tomadoEn || huecoReal(k) === tomadoEn + 1));
  const hueco = (k) => huecoUtil(k) && (
    <Box component="li" sx={{ py: 0.25 }}>
      <Button
        fullWidth size="small" onClick={() => ponerAca(k)} startIcon={<AddIcon />}
        aria-label={`Poner «${titulo(tomado)}» ${k === 0 ? (pila ? "arriba de todo" : "primero") : k === vista.length ? (pila ? "abajo de todo" : "al final") : `${pila ? "sobre" : "a la izquierda de"} «${titulo(vista[k])}»`}`}
        sx={{ border: "2px dashed", borderColor: "primary.main", borderRadius: 2, py: 0.25, justifyContent: "flex-start" }}
      >
        Ponerlo acá
      </Button>
    </Box>
  );

  return (
    <Dialog open onClose={isLoading ? undefined : onClose} fullScreen={fullScreen} maxWidth="sm" fullWidth aria-labelledby="ordenar-title" aria-describedby="ordenar-ayuda">
      <DialogTitle id="ordenar-title">Ordenar los libros {deDonde}</DialogTitle>
      <DialogContent dividers>
        <Typography id="ordenar-ayuda" variant="body2" color="text.secondary">
          Tocá los libros sin lugar en el orden en que están, {sentidoTexto(tipo)}: cada uno va {pila ? "arriba de todo" : "al final"}.
          Para corregir, usá las flechas o tocá un libro y después dónde va. Si los tienen en tandas, «{pila ? "Empezar otra pila" : "Dejar un espacio"}» separa una de la otra.
          No hace falta ubicarlos a todos: los que no tengan lugar se ven al final, por título.
        </Typography>

        <Typography variant="overline" component="h3" color="text.secondary" sx={{ display: "block", mt: 2 }}>
          En su lugar · {n} {pila && n > 1 ? "(el 1 es el de abajo)" : ""}
        </Typography>
        {largo === 0 ? (
          <Typography color="text.secondary" sx={{ py: 1 }}>
            Ninguno todavía. Empezá por el {pila ? "de abajo de todo" : "de la izquierda"}.
          </Typography>
        ) : (
          <Box component="ol" aria-label="En su lugar" sx={{ listStyle: "none", m: 0, p: 0, display: "grid", gap: 0.5, gridTemplateColumns: "minmax(0, 1fr)" }}>
            {hueco(0)}
            {vista.map((id, k) => {
              const i = real(k);
              const l = porId.get(id);
              const esTomado = tomado === id;
              const flechas = (nombre) => (
                <>
                  <IconButton size="small" aria-label={`Mover ${nombre} ${haciaArriba}`} disabled={k === 0} onClick={() => subir(i)}>
                    <ArrowUpwardIcon fontSize="small" />
                  </IconButton>
                  <IconButton size="small" aria-label={`Mover ${nombre} ${haciaAbajo}`} disabled={k === largo - 1} onClick={() => bajar(i)}>
                    <ArrowDownwardIcon fontSize="small" />
                  </IconButton>
                </>
              );
              if (esEspacio(id)) {
                return (
                  <Fragment key={id}>
                    <Box component="li" sx={{
                      display: "flex", alignItems: "center", gap: 0.5, pl: 0.5, borderRadius: 2, border: "1px dashed",
                      borderColor: esTomado ? "primary.main" : "text.disabled", bgcolor: esTomado ? "action.selected" : "transparent",
                    }}>
                      <SpaceBarIcon aria-hidden fontSize="small" sx={{ width: 30, flexShrink: 0, color: "text.secondary" }} />
                      <ButtonBase
                        focusRipple onClick={() => setTomado(esTomado ? null : id)} aria-pressed={esTomado}
                        aria-label={`${espacio}. ${esTomado ? "Tocá dónde va, o acá para soltarlo" : "Tocalo para cambiarlo de lugar"}`}
                        sx={{ flex: 1, minWidth: 0, minHeight: 36, px: 1, justifyContent: "flex-start", textAlign: "left", borderRadius: 1 }}
                      >
                        <Typography component="span" variant="body2" color="text.secondary" sx={{ fontStyle: "italic", fontWeight: esTomado ? 700 : 400 }}>{espacio}</Typography>
                      </ButtonBase>
                      {flechas(pila ? "el corte de pila" : "el espacio")}
                      <IconButton size="small" aria-label={pila ? "Quitar el corte de pila" : "Quitar el espacio"} onClick={() => quitar(id)}>
                        <CloseIcon fontSize="small" />
                      </IconButton>
                    </Box>
                    {hueco(k + 1)}
                  </Fragment>
                );
              }
              return (
                <Fragment key={id}>
                  <Box component="li" sx={{
                    display: "flex", alignItems: "center", gap: 0.5, pl: 0.5, borderRadius: 2, border: "1px solid",
                    borderColor: esTomado ? "primary.main" : "divider", bgcolor: esTomado ? "action.selected" : "background.paper",
                    transition: "background-color .2s, border-color .2s",
                  }}>
                    <Typography aria-hidden sx={{ width: 30, flexShrink: 0, textAlign: "right", fontWeight: 700, color: "text.secondary", fontVariantNumeric: "tabular-nums" }}>
                      {numero.get(id)}
                    </Typography>
                    <Box aria-hidden sx={{ width: 6, alignSelf: "stretch", my: 0.75, flexShrink: 0, borderRadius: 1, bgcolor: spineColor(l.titulo), opacity: estaAfuera(l) ? 0.35 : 1 }} />
                    <ButtonBase
                      focusRipple onClick={() => setTomado(esTomado ? null : id)} aria-pressed={esTomado}
                      aria-label={`${numero.get(id)}. ${l.titulo}${estaAfuera(l) ? " (afuera)" : ""}. ${esTomado ? "Tocá dónde va, o acá para soltarlo" : "Tocalo para cambiarlo de lugar"}`}
                      sx={{ flex: 1, minWidth: 0, minHeight: 44, px: 1, justifyContent: "flex-start", textAlign: "left", borderRadius: 1 }}
                    >
                      <Typography noWrap component="span" sx={{ fontWeight: esTomado ? 700 : 400 }}>
                        {l.titulo}
                        {estaAfuera(l) && <Typography component="span" variant="body2" color="text.secondary"> · afuera</Typography>}
                      </Typography>
                    </ButtonBase>
                    {flechas(`«${l.titulo}»`)}
                    <IconButton size="small" aria-label={`Dejar «${l.titulo}» sin lugar`} onClick={() => quitar(id)}>
                      <CloseIcon fontSize="small" />
                    </IconButton>
                  </Box>
                  {hueco(k + 1)}
                </Fragment>
              );
            })}
          </Box>
        )}
        {puedeEspaciar && (
          <Button size="small" startIcon={<SpaceBarIcon />} onClick={() => agregar(nuevoEspacio())} sx={{ mt: 0.75 }}>
            {pila ? "Empezar otra pila" : "Dejar un espacio"}
          </Button>
        )}

        <Typography variant="overline" component="h3" color="text.secondary" sx={{ display: "block", mt: 2 }}>
          Sin lugar · {sinLugar.length}
        </Typography>
        {sinLugar.length === 0 ? (
          <Typography color="text.secondary" sx={{ py: 1 }}>Todos los libros tienen su lugar.</Typography>
        ) : (
          <Box component="ul" aria-label="Sin lugar" sx={{ listStyle: "none", m: 0, p: 0, display: "grid", gap: 0.5, gridTemplateColumns: "minmax(0, 1fr)" }}>
            {sinLugar.map((l) => (
              <li key={l.idLibro}>
                <ButtonBase
                  focusRipple onClick={() => agregar(l.idLibro)}
                  aria-label={`Poner «${l.titulo}»${estaAfuera(l) ? " (afuera)" : ""} ${pila ? "arriba de todo" : "al final"}`}
                  sx={{
                    width: "100%", minHeight: 44, px: 1, gap: 1, justifyContent: "flex-start", textAlign: "left",
                    borderRadius: 2, border: "1px dashed", borderColor: "divider",
                    "@media (hover: hover)": { "&:hover": { bgcolor: "action.hover", borderColor: "primary.main" } },
                  }}
                >
                  <AddIcon fontSize="small" color="primary" aria-hidden />
                  <Box aria-hidden sx={{ width: 6, alignSelf: "stretch", my: 0.75, flexShrink: 0, borderRadius: 1, bgcolor: spineColor(l.titulo), opacity: estaAfuera(l) ? 0.35 : 1 }} />
                  <Typography noWrap component="span">
                    {l.titulo}
                    {estaAfuera(l) && <Typography component="span" variant="body2" color="text.secondary"> · afuera</Typography>}
                  </Typography>
                </ButtonBase>
              </li>
            ))}
          </Box>
        )}

        {error && <Alert severity={error.status === 409 ? "warning" : "error"} sx={{ mt: 2 }}>{error.fieldErrors?.libros ?? error.fieldErrors?.espacios ?? error.message}</Alert>}
      </DialogContent>
      <DialogActions sx={{ px: 3, py: 1.5, flexWrap: "wrap", gap: 1 }}>
        {largo > 0 && (
          <Button color="inherit" onClick={() => { cambiar([]); setTomado(null); }} disabled={isLoading} sx={{ mr: "auto" }}>
            Dejar todos sin lugar
          </Button>
        )}
        <Button onClick={onClose} disabled={isLoading}>Cancelar</Button>
        <Button variant="contained" onClick={guardar} disabled={isLoading || sinCambios}>
          {isLoading ? "Guardando…" : n > 0 ? `Guardar el orden (${plural(n, "libro")})` : "Guardar"}
        </Button>
      </DialogActions>
    </Dialog>
  );
}
