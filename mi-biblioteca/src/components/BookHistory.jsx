import { useId, useState } from "react";
import { Box, Button, Paper, Typography } from "@mui/material";
import { keyframes } from "@emotion/react";
import ExpandMoreIcon from "@mui/icons-material/ExpandMore";
import { useGetEventosLibroQuery } from "../api/api";
import { toApiError } from "../api/errors";
import EventItem from "./EventItem";
import { useNuevos } from "./useNuevos";

const claveEvento = (e) => e.idEvento;

// Al desplegar el historial, la hoja «baja» desde el borde como una página
// que se da vuelta. Es solo visual: la lista ya está en el DOM y se puede
// leer y navegar desde el primer momento (y sin movimiento si así se prefiere).
const hoja = keyframes`
  from { transform: perspective(900px) rotateX(-72deg); opacity: .15; }
  60%  { opacity: 1; }
  to   { transform: perspective(900px) rotateX(0deg); opacity: 1; }
`;

/** Historial de la ficha: lo último a la vista y el resto al desplegar. */
export default function BookHistory({ idLibro }) {
  const eventos = useGetEventosLibroQuery(idLibro);
  const [abierto, setAbierto] = useState(false);
  const listaId = useId();
  const lista = eventos.data ?? [];
  const [ultimo, ...anteriores] = lista;
  // Lo que se registra con la ficha abierta (desde acá o desde otro celular) llega con un destello
  const esNuevo = useNuevos(eventos.data, claveEvento);

  return (
    <Paper variant="outlined" component="section" aria-labelledby="historial" sx={{ p: { xs: 2, sm: 3 }, borderRadius: 3 }}>
      <Typography id="historial" variant="h3" component="h2">Historial</Typography>
      {eventos.isLoading ? (
        <Typography color="text.secondary" sx={{ mt: 1 }}>Cargando…</Typography>
      ) : eventos.isError ? (
        <Typography color="error" sx={{ mt: 1 }}>{toApiError(eventos.error).message}</Typography>
      ) : !ultimo ? (
        <Typography color="text.secondary" sx={{ mt: 1 }}>
          Todavía no hay movimientos registrados. Desde ahora queda anotado quién lo saca, lo mueve o lo devuelve.
        </Typography>
      ) : (
        <>
          <Box component="ul" sx={{ listStyle: "none", m: 0, p: 0, mt: 0.5 }}>
            <EventItem key={ultimo.idEvento} evento={ultimo} enlazarLibro={false} nuevo={esNuevo(ultimo)} />
          </Box>
          {anteriores.length > 0 && (
            <>
              {abierto && (
                <Box
                  component="ul" id={listaId}
                  sx={{
                    listStyle: "none", m: 0, p: 0, borderTop: "1px solid", borderColor: "divider",
                    transformOrigin: "top center", animation: `${hoja} .42s cubic-bezier(.2,.7,.2,1) both`,
                    background: "linear-gradient(180deg, rgba(0,0,0,.05), transparent 18px)",
                  }}
                >
                  {anteriores.map((e) => <EventItem key={e.idEvento} evento={e} enlazarLibro={false} nuevo={esNuevo(e)} />)}
                </Box>
              )}
              <Button
                onClick={() => setAbierto((a) => !a)}
                aria-expanded={abierto} aria-controls={abierto ? listaId : undefined}
                endIcon={<ExpandMoreIcon sx={{ transform: abierto ? "rotate(180deg)" : "none", transition: "transform .2s" }} />}
                sx={{ mt: 1, ml: -1 }}
              >
                {abierto ? "Ver menos" : `Ver todo el historial (${lista.length})`}
              </Button>
            </>
          )}
        </>
      )}
    </Paper>
  );
}
