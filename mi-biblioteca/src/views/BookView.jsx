import { useEffect, useState } from "react";
import { Link as RouterLink, useLocation, useNavigate, useParams } from "react-router-dom";
import {
  Alert, Box, Button, Chip, Divider, Grid, Paper, Snackbar, Stack, Typography,
} from "@mui/material";
import EditOutlinedIcon from "@mui/icons-material/EditOutlined";
import DriveFileMoveOutlinedIcon from "@mui/icons-material/DriveFileMoveOutlined";
import DeleteOutlineIcon from "@mui/icons-material/DeleteOutline";
import ArrowBackIcon from "@mui/icons-material/ArrowBack";
import AddIcon from "@mui/icons-material/Add";
import PlaceIcon from "@mui/icons-material/Place";
import { useBorrarLibroMutation, useGetBibliotecasQuery, useGetLibrosQuery } from "../api/api";
import { toApiError } from "../api/errors";
import BookcaseDiagram from "../components/BookcaseDiagram";
import BookListItem from "../components/BookListItem";
import ConfirmDialog from "../components/ConfirmDialog";
import MoveBookDialog from "../components/MoveBookDialog";
import { EmptyState, ErrorState, Loading } from "../components/States";
import { shelfPosition } from "../domain/location";
import { spineColor } from "../domain/spines";
import { autoresTexto } from "../domain/bookForm";
import { compareText, plural } from "../domain/text";

export default function BookView() {
  const { id } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const libros = useGetLibrosQuery();
  const bibliotecas = useGetBibliotecasQuery();
  const [moviendo, setMoviendo] = useState(false);
  const [borrando, setBorrando] = useState(false);
  const [aviso, setAviso] = useState(location.state?.aviso ?? null);
  const [recienGuardado] = useState(Boolean(location.state?.aviso));

  // El aviso de "guardado" viaja en el state del historial: se limpia para que
  // no reaparezca al recargar la página.
  useEffect(() => {
    if (location.state?.aviso) navigate(location.pathname, { replace: true, state: null });
  }, [location.state, location.pathname, navigate]);
  const [borrar, borrarState] = useBorrarLibroMutation();

  if (libros.isLoading || bibliotecas.isLoading) return <Loading />;
  if (libros.isError) return <ErrorState error={toApiError(libros.error)} onRetry={libros.refetch} />;
  if (bibliotecas.isError) return <ErrorState error={toApiError(bibliotecas.error)} onRetry={bibliotecas.refetch} />;

  const libro = libros.data.find((l) => String(l.idLibro) === id);
  if (!libro) {
    return (
      <EmptyState title="Este libro no existe o fue eliminado" action={<Button component={RouterLink} to="/" variant="contained">Ir a los libros</Button>} />
    );
  }

  const biblioteca = bibliotecas.data.find((b) => b.idBiblioteca === libro.ubicacion?.idBiblioteca);
  const vecinos = libros.data
    .filter((l) => l.ubicacion?.idUbicacion === libro.ubicacion?.idUbicacion && l.idLibro !== libro.idLibro)
    .sort((a, b) => compareText(a.titulo, b.titulo));

  const confirmarBorrado = async () => {
    try {
      await borrar(libro.idLibro).unwrap();
      navigate("/", { replace: true });
    } catch {
      // el error se muestra en el diálogo
    }
  };

  return (
    <Stack spacing={3}>
      <Box>
        <Button startIcon={<ArrowBackIcon />} onClick={() => (window.history.length > 1 ? navigate(-1) : navigate("/"))} sx={{ ml: -1.5 }}>
          Volver
        </Button>
      </Box>

      <Box sx={{ display: "flex", gap: 2, alignItems: "stretch" }}>
        <Box aria-hidden sx={{ width: 10, borderRadius: 1, bgcolor: spineColor(libro.titulo), flexShrink: 0 }} />
        <Box sx={{ minWidth: 0 }}>
          <Typography variant="h1" sx={{ wordBreak: "break-word" }}>{libro.titulo}</Typography>
          <Typography variant="h3" component="p" color="text.secondary" sx={{ fontWeight: 400, mt: 0.75, fontStyle: libro.autores.length ? "normal" : "italic" }}>
            {autoresTexto(libro)}
          </Typography>
        </Box>
      </Box>

      <Grid container spacing={3}>
        <Grid size={{ xs: 12, md: 7 }}>
          <Paper variant="outlined" component="section" aria-labelledby="donde" sx={{ p: { xs: 2, sm: 3 }, borderRadius: 3, bgcolor: "background.paper" }}>
            <Typography id="donde" variant="overline" color="text.secondary">Dónde está</Typography>
            <Box sx={{ display: "flex", gap: { xs: 2, sm: 3 }, alignItems: "center", mt: 1 }}>
              <Box sx={{ flex: 1, minWidth: 0 }}>
                <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
                  <PlaceIcon aria-hidden sx={{ color: "madera.main" }} />
                  <Typography variant="h2" component="p">{libro.ubicacion?.biblioteca}</Typography>
                </Box>
                <Typography sx={{ fontSize: "1.15rem", fontWeight: 700, mt: 1 }}>Estante {libro.ubicacion?.estante}</Typography>
                <Typography color="text.secondary">
                  {biblioteca ? shelfPosition(libro.ubicacion.estante, biblioteca.estantes.length) : ""}
                </Typography>
                <Stack direction={{ xs: "column", sm: "row" }} spacing={1} sx={{ mt: 2 }}>
                  <Button variant="outlined" startIcon={<DriveFileMoveOutlinedIcon />} onClick={() => setMoviendo(true)}>
                    Cambiar de estante
                  </Button>
                  {biblioteca && (
                    <Button component={RouterLink} to={`/estantes/${biblioteca.idBiblioteca}#estante-${libro.ubicacion.estante}`}>
                      Ver el estante
                    </Button>
                  )}
                </Stack>
              </Box>
              {biblioteca && (
                <Box sx={{ width: { xs: 110, sm: 150 }, flexShrink: 0 }}>
                  <BookcaseDiagram biblioteca={biblioteca} highlightId={libro.ubicacion.idUbicacion} size={biblioteca.estantes.length > 7 ? "sm" : "md"} />
                </Box>
              )}
            </Box>
          </Paper>
        </Grid>

        <Grid size={{ xs: 12, md: 5 }}>
          <Paper variant="outlined" component="section" aria-label="Datos del libro" sx={{ p: { xs: 2, sm: 3 }, borderRadius: 3, height: "100%" }}>
            <Stack spacing={2} divider={<Divider flexItem />}>
              <Dato titulo="Editorial">{libro.editoriales.map((e) => e.nombre).join(", ")}</Dato>
              <Dato titulo="Páginas">{libro.paginas ?? "Sin cargar"}</Dato>
              <Dato titulo="Géneros">
                <Box sx={{ display: "flex", flexWrap: "wrap", gap: 0.75, mt: 0.5 }}>
                  {libro.generos.map((g) => (
                    <Chip key={g.idGenero} label={g.descripcion} size="small" component={RouterLink} clickable to={`/?genero=${encodeURIComponent(g.descripcion)}`} />
                  ))}
                </Box>
              </Dato>
            </Stack>
          </Paper>
        </Grid>
      </Grid>

      <Stack direction="row" spacing={1} useFlexGap sx={{ flexWrap: "wrap" }}>
        <Button variant="contained" startIcon={<EditOutlinedIcon />} component={RouterLink} to={`/libros/${libro.idLibro}/editar`}>
          Editar datos
        </Button>
        <Button color="error" startIcon={<DeleteOutlineIcon />} onClick={() => setBorrando(true)}>
          Eliminar
        </Button>
      </Stack>

      {vecinos.length > 0 && (
        <Box component="section" aria-labelledby="vecinos">
          <Typography id="vecinos" variant="h3" component="h2" sx={{ mb: 1.5 }}>
            También en este estante <Typography component="span" color="text.secondary">({vecinos.length})</Typography>
          </Typography>
          <Box component="ul" sx={{ listStyle: "none", m: 0, p: 0, display: "grid", gap: 1, gridTemplateColumns: { xs: "minmax(0, 1fr)", md: "repeat(2, minmax(0, 1fr))" } }}>
            {vecinos.slice(0, 6).map((l) => <li key={l.idLibro}><BookListItem libro={l} showLocation={false} /></li>)}
          </Box>
          {vecinos.length > 6 && biblioteca && (
            <Button component={RouterLink} to={`/estantes/${biblioteca.idBiblioteca}#estante-${libro.ubicacion.estante}`} sx={{ mt: 1 }}>
              Ver los {plural(vecinos.length + 1, "libro")} del estante
            </Button>
          )}
        </Box>
      )}

      <MoveBookDialog
        open={moviendo}
        libro={libro}
        bibliotecas={bibliotecas.data}
        onClose={() => setMoviendo(false)}
        onMoved={(l) => setAviso(`Movido a ${l.ubicacion.biblioteca} · Estante ${l.ubicacion.estante}`)}
      />
      <ConfirmDialog
        open={borrando}
        title="¿Eliminar este libro?"
        confirmLabel="Eliminar"
        danger
        busy={borrarState.isLoading}
        error={borrarState.isError ? toApiError(borrarState.error) : null}
        onConfirm={confirmarBorrado}
        onClose={() => { setBorrando(false); borrarState.reset(); }}
      >
        Se borra «{libro.titulo}» del catálogo. Los autores y editoriales se mantienen.
      </ConfirmDialog>
      <Snackbar
        open={Boolean(aviso)}
        autoHideDuration={6000}
        onClose={() => setAviso(null)}
        anchorOrigin={{ vertical: "bottom", horizontal: "center" }}
        sx={{ bottom: { xs: 88, md: 24 } }}
      >
        <Alert
          severity="success" variant="filled" onClose={() => setAviso(null)}
          action={recienGuardado && <Button color="inherit" size="small" startIcon={<AddIcon />} component={RouterLink} to="/agregar">Agregar otro</Button>}
        >
          {aviso}
        </Alert>
      </Snackbar>
    </Stack>
  );
}

function Dato({ titulo, children }) {
  return (
    <Box>
      <Typography variant="overline" color="text.secondary" component="h3">{titulo}</Typography>
      <Typography component="div" sx={{ fontSize: "1.05rem" }}>{children}</Typography>
    </Box>
  );
}
