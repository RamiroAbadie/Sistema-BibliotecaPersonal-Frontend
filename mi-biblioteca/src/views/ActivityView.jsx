import { useMemo } from "react";
import { Link as RouterLink } from "react-router-dom";
import { Box, Button, Paper, Stack, Typography } from "@mui/material";
import HistoryIcon from "@mui/icons-material/History";
import { useGetActividadQuery, useGetLibrosQuery } from "../api/api";
import { toApiError } from "../api/errors";
import BookListItem from "../components/BookListItem";
import EventItem from "../components/EventItem";
import { EmptyState, ErrorState, Loading } from "../components/States";
import { estaAfuera } from "../domain/estado";
import { plural } from "../domain/text";
import { entrada } from "../components/motion";
import { useNuevos } from "../components/useNuevos";

const claveEvento = (e) => e.idEvento;
const claveLibro = (l) => `${l.idLibro}-${l.fueraDesde}`;

/**
 * Lo que pasó en la casa (cualquier perfil lo ve) y qué libros están afuera
 * ahora, con quién los tiene. Se actualiza sola mientras está a la vista.
 */
export default function ActivityView() {
  const libros = useGetLibrosQuery();
  const actividad = useGetActividadQuery(60, { pollingInterval: 30000, skipPollingIfUnfocused: true });
  const afuera = useMemo(
    () => (libros.data ?? []).filter(estaAfuera).sort((a, b) => String(b.fueraDesde).localeCompare(String(a.fueraDesde))),
    [libros.data],
  );
  // Lo que llega mientras la pantalla está abierta (otro perfil saca o devuelve algo) destella
  const eventoNuevo = useNuevos(actividad.data, claveEvento);
  const afueraNuevo = useNuevos(libros.isSuccess ? afuera : undefined, claveLibro);

  return (
    <Stack spacing={3}>
      <Box sx={entrada(0)}>
        <Typography variant="h1">Actividad</Typography>
        <Typography color="text.secondary" sx={{ mt: 0.5 }}>Quién sacó, movió o devolvió cada libro, y qué libros están fuera del estante.</Typography>
      </Box>

      <Paper variant="outlined" component="section" aria-labelledby="afuera-titulo" sx={{ p: { xs: 2, sm: 3 }, borderRadius: 3, ...entrada(1) }}>
        <Box sx={{ display: "flex", alignItems: "baseline", justifyContent: "space-between", gap: 1, flexWrap: "wrap", mb: 1.5 }}>
          <Typography id="afuera-titulo" variant="h3" component="h2">
            Fuera del estante{libros.isSuccess ? ` (${afuera.length})` : ""}
          </Typography>
          {afuera.length > 0 && <Button component={RouterLink} to="/?estado=afuera" size="small">Ver en el catálogo</Button>}
        </Box>
        {libros.isLoading ? (
          <Loading label="Cargando…" />
        ) : libros.isError ? (
          <ErrorState error={toApiError(libros.error)} onRetry={libros.refetch} />
        ) : afuera.length === 0 ? (
          <Typography color="text.secondary">Todos los libros están en sus estantes.</Typography>
        ) : (
          <Box component="ul" sx={{ listStyle: "none", m: 0, p: 0, display: "grid", gap: 1, gridTemplateColumns: { xs: "minmax(0, 1fr)", md: "repeat(2, minmax(0, 1fr))" } }}>
            {afuera.map((l) => <li key={claveLibro(l)}><BookListItem libro={l} destacar={afueraNuevo(l)} /></li>)}
          </Box>
        )}
      </Paper>

      <Box component="section" aria-labelledby="reciente-titulo" sx={entrada(2)}>
        <Typography id="reciente-titulo" variant="h3" component="h2" sx={{ mb: 1 }}>Lo último</Typography>
        {actividad.isLoading ? (
          <Loading label="Cargando la actividad…" />
        ) : actividad.isError ? (
          <ErrorState error={toApiError(actividad.error)} onRetry={actividad.refetch} title="No se pudo cargar la actividad" />
        ) : actividad.data.length === 0 ? (
          <EmptyState icon={<HistoryIcon />} title="Todavía no hay movimientos">
            Cuando alguien saque, mueva o devuelva un libro, va a aparecer acá.
          </EmptyState>
        ) : (
          <Paper variant="outlined" sx={{ px: { xs: 2, sm: 3 }, py: 1, borderRadius: 3 }}>
            <Box component="ul" aria-label={`Últimos ${plural(actividad.data.length, "movimiento")}`} sx={{ listStyle: "none", m: 0, p: 0 }}>
              {actividad.data.map((e) => <EventItem key={e.idEvento} evento={e} nuevo={eventoNuevo(e)} revelar />)}
            </Box>
          </Paper>
        )}
      </Box>
    </Stack>
  );
}
