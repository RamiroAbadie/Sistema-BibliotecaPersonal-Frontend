import { useEffect, useState } from "react";
import { useSelector } from "react-redux";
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
import MenuBookIcon from "@mui/icons-material/MenuBook";
import OutboundOutlinedIcon from "@mui/icons-material/OutboundOutlined";
import KeyboardReturnIcon from "@mui/icons-material/KeyboardReturn";
import QrCode2Icon from "@mui/icons-material/QrCode2";
import { useBorrarLibroMutation, useGetBibliotecasQuery, useGetLibrosQuery, useSacarLibroMutation } from "../api/api";
import { toApiError } from "../api/errors";
import { useOperacion } from "../api/useOperacion";
import Book3D from "../components/Book3D";
import BookcaseDiagram from "../components/BookcaseDiagram";
import BookComments from "../components/BookComments";
import BookHistory from "../components/BookHistory";
import BookReaders from "../components/BookReaders";
import BookListItem from "../components/BookListItem";
import ConfirmDialog from "../components/ConfirmDialog";
import EtiquetaDialog from "../components/EtiquetaDialog";
import MoveBookDialog from "../components/MoveBookDialog";
import ReturnBookDialog from "../components/ReturnBookDialog";
import TakeOutDialog from "../components/TakeOutDialog";
import { EmptyState, ErrorState, Loading } from "../components/States";
import { entrada } from "../components/motion";
import { groupByShelf, locationLabel, parteTexto, posicionTexto } from "../domain/location";
import { autoresTexto } from "../domain/bookForm";
import { estaAfuera, estadoTexto, lugarTexto } from "../domain/estado";
import { haceCuanto, plural } from "../domain/text";
import { enOrdenDelEstante, lugarEnEstante, suLugarTexto } from "../domain/ordenEstante";
import { selectPerfil } from "../sesion";

export default function BookView() {
  const { id } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const perfil = useSelector(selectPerfil);
  const libros = useGetLibrosQuery();
  const bibliotecas = useGetBibliotecasQuery();
  const [dialogo, setDialogo] = useState(null); // mover | devolver | fuera | borrar | etiqueta
  const [aviso, setAviso] = useState(location.state?.aviso ?? null);
  const [recienGuardado] = useState(Boolean(location.state?.aviso));
  // Abierta desde un lomo del estante: el libro «sale» del estante al entrar
  const [desdeLomo] = useState(Boolean(location.state?.desdeLomo));
  const [conflicto, setConflicto] = useState(null);
  const [sacar, sacarState] = useOperacion(useSacarLibroMutation);
  const [borrar, borrarState] = useBorrarLibroMutation();

  // El state del historial (aviso, desdeLomo) se limpia: no reaparece al recargar
  useEffect(() => {
    if (location.state) navigate(location.pathname, { replace: true, state: null });
  }, [location.state, location.pathname, navigate]);

  if (libros.isLoading || bibliotecas.isLoading) return <Loading />;
  if (libros.isError) return <ErrorState error={toApiError(libros.error)} onRetry={libros.refetch} />;
  if (bibliotecas.isError) return <ErrorState error={toApiError(bibliotecas.error)} onRetry={bibliotecas.refetch} />;

  const libro = libros.data.find((l) => String(l.idLibro) === id);
  if (!libro) {
    return (
      <EmptyState title="Este libro no existe o fue eliminado" action={<Button component={RouterLink} to="/" variant="contained">Ir a los libros</Button>} />
    );
  }

  const afuera = estaAfuera(libro);
  const loTengoYo = afuera && libro.tenedor?.idUsuario === perfil?.idUsuario;
  const biblioteca = bibliotecas.data.find((b) => b.idBiblioteca === libro.ubicacion?.idBiblioteca);
  // En el orden del estante (los que tienen lugar primero)
  const vecinos = enOrdenDelEstante(libros.data.filter((l) => l.ubicacion?.idUbicacion === libro.ubicacion?.idUbicacion))
    .filter((l) => l.idLibro !== libro.idLibro);
  const lugar = lugarEnEstante(libro, libros.data);
  const suLugar = suLugarTexto(lugar, libro.ubicacion?.tipo);
  // Con su lugar en el estante, «Ver el estante» lleva hasta el libro y lo marca
  const verEstante = biblioteca
    ? `/estantes/${biblioteca.idBiblioteca}${lugar ? `?libro=${libro.idLibro}` : ""}#estante-${libro.ubicacion.estante}`
    : null;

  const loEstoyLeyendo = async () => {
    setConflicto(null);
    try {
      if (await sacar({ id: libro.idLibro, modo: "LEYENDO" })) setAviso("Anotado: lo estás leyendo");
    } catch (e) {
      setConflicto(e);
    }
  };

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

      <Box sx={{ display: "flex", gap: { xs: 1.5, sm: 3 }, alignItems: "center", ...entrada(0) }}>
        <Box sx={{ display: { xs: "none", sm: "block" } }}><Book3D libro={libro} width={150} desdeLomo={desdeLomo} /></Box>
        <Box sx={{ display: { xs: "block", sm: "none" } }}><Book3D libro={libro} width={92} desdeLomo={desdeLomo} /></Box>
        <Box sx={{ minWidth: 0 }}>
          <Typography variant="h1" sx={{ wordBreak: "break-word", fontSize: { xs: "1.7rem", sm: "2.1rem" } }}>{libro.titulo}</Typography>
          <Typography variant="h3" component="p" color="text.secondary" sx={{ fontWeight: 400, mt: 0.75, fontStyle: libro.autores.length ? "normal" : "italic" }}>
            {autoresTexto(libro)}
          </Typography>
        </Box>
      </Box>

      <Grid container spacing={3}>
        <Grid size={{ xs: 12, md: 7 }}>
          <Paper variant="outlined" component="section" aria-labelledby="donde" sx={{ p: { xs: 2, sm: 3 }, borderRadius: 3, bgcolor: "background.paper", ...entrada(1) }}>
            <Typography id="donde" variant="overline" color="text.secondary">Dónde está</Typography>
            <Box sx={{ display: "flex", gap: { xs: 2, sm: 3 }, alignItems: "center", mt: 1 }}>
              <Box sx={{ flex: 1, minWidth: 0 }} aria-live="polite">
                {/* Cuando cambia dónde está (lo sacan, lo devuelven, lo mueven), el texto entra de nuevo */}
                <Box key={`${libro.estado}-${libro.tenedor?.idUsuario ?? ""}-${libro.ubicacion?.idUbicacion}`} sx={entrada(0, 0.45)}>
                {afuera ? (
                  <>
                    <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
                      {libro.estado === "LEYENDO"
                        ? <MenuBookIcon aria-hidden sx={{ color: "secondary.main" }} />
                        : <OutboundOutlinedIcon aria-hidden sx={{ color: "secondary.main" }} />}
                      <Typography variant="h2" component="p">{estadoTexto(libro, perfil)}</Typography>
                    </Box>
                    {libro.fueraDesde && (
                      <Typography color="text.secondary" sx={{ mt: 0.5 }}>Fuera del estante {haceCuanto(libro.fueraDesde)}</Typography>
                    )}
                    <Typography sx={{ fontSize: "1.05rem", fontWeight: 700, mt: 1.5 }}>Estante habitual: {lugarTexto(libro.ubicacion)}</Typography>
                    <Typography color="text.secondary">
                      {biblioteca ? posicionTexto(libro.ubicacion, biblioteca) : ""}
                    </Typography>
                    {suLugar && <Typography color="text.secondary">Su lugar: {suLugar}</Typography>}
                  </>
                ) : (
                  <>
                    <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
                      <PlaceIcon aria-hidden sx={{ color: "madera.main" }} />
                      <Typography variant="h2" component="p">{libro.ubicacion?.biblioteca}</Typography>
                    </Box>
                    {parteTexto(libro.ubicacion) && (
                      <Typography sx={{ fontSize: "1.15rem", fontWeight: 700, mt: 1 }}>{parteTexto(libro.ubicacion)}</Typography>
                    )}
                    <Typography color="text.secondary">
                      {biblioteca ? posicionTexto(libro.ubicacion, biblioteca) : ""}
                    </Typography>
                    {suLugar && <Typography sx={{ mt: 0.5 }}>{suLugar[0].toUpperCase()}{suLugar.slice(1)}</Typography>}
                  </>
                )}
                </Box>
              </Box>
              {biblioteca && (
                <Box sx={{ width: { xs: 100, sm: 150 }, flexShrink: 0 }}>
                  <BookcaseDiagram
                    biblioteca={biblioteca} highlightId={libro.ubicacion.idUbicacion} ausente={afuera}
                    booksByShelf={groupByShelf(libros.data.filter((l) => l.ubicacion?.idBiblioteca === biblioteca.idBiblioteca))}
                    libroResaltado={lugar && !afuera ? libro.idLibro : null}
                    size={biblioteca.estantes.length > 7 && (biblioteca.tipo ?? "BIBLIOTECA") === "BIBLIOTECA" ? "sm" : "md"}
                  />
                </Box>
              )}
            </Box>

            {conflicto && (
              <Alert severity={conflicto.status === 409 ? "warning" : "error"} onClose={() => setConflicto(null)} sx={{ mt: 2 }}>
                {conflicto.message}
              </Alert>
            )}

            <Stack key={afuera ? "afuera" : "en-estante"} direction={{ xs: "column", sm: "row" }} spacing={1} useFlexGap sx={{ mt: 2, flexWrap: "wrap", ...entrada(0, 0.35) }}>
              {afuera ? (
                <>
                  <Button variant="contained" startIcon={<KeyboardReturnIcon />} onClick={() => setDialogo("devolver")}>
                    Devolver al estante
                  </Button>
                  {loTengoYo && libro.estado === "FUERA" && (
                    <Button variant="outlined" startIcon={<MenuBookIcon />} onClick={loEstoyLeyendo} disabled={sacarState.isLoading}>
                      {sacarState.isLoading ? "Un momento…" : "Lo estoy leyendo"}
                    </Button>
                  )}
                </>
              ) : (
                <>
                  <Button variant="contained" startIcon={<MenuBookIcon />} onClick={loEstoyLeyendo} disabled={sacarState.isLoading}>
                    {sacarState.isLoading ? "Un momento…" : "Lo estoy leyendo"}
                  </Button>
                  <Button variant="outlined" startIcon={<OutboundOutlinedIcon />} onClick={() => setDialogo("fuera")}>
                    Fuera del estante
                  </Button>
                  <Button variant="outlined" startIcon={<DriveFileMoveOutlinedIcon />} onClick={() => setDialogo("mover")}>
                    Cambiar de estante
                  </Button>
                </>
              )}
              {verEstante && <Button component={RouterLink} to={verEstante}>Ver el estante</Button>}
            </Stack>
          </Paper>
        </Grid>

        <Grid size={{ xs: 12, md: 5 }}>
          <Paper variant="outlined" component="section" aria-label="Datos del libro" sx={{ p: { xs: 2, sm: 3 }, borderRadius: 3, height: "100%", ...entrada(2) }}>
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

      <Stack direction="row" spacing={1} useFlexGap sx={{ flexWrap: "wrap", ...entrada(3) }}>
        <Button variant="contained" startIcon={<EditOutlinedIcon />} component={RouterLink} to={`/libros/${libro.idLibro}/editar`}>
          Editar datos
        </Button>
        <Button variant="outlined" startIcon={<QrCode2Icon />} onClick={() => setDialogo("etiqueta")}>
          Etiqueta QR
        </Button>
        <Button color="error" startIcon={<DeleteOutlineIcon />} onClick={() => setDialogo("borrar")}>
          Eliminar
        </Button>
      </Stack>

      <Box sx={entrada(4)}><BookReaders libro={libro} onAviso={setAviso} /></Box>
      <Box sx={entrada(5)}><BookComments libro={libro} /></Box>

      <Box sx={entrada(6)}><BookHistory idLibro={libro.idLibro} /></Box>

      {vecinos.length > 0 && (
        <Box component="section" aria-labelledby="vecinos" sx={entrada(7)}>
          <Typography id="vecinos" variant="h3" component="h2" sx={{ mb: 1.5 }}>
            También en este estante <Typography component="span" color="text.secondary">({vecinos.length})</Typography>
          </Typography>
          <Box component="ul" sx={{ listStyle: "none", m: 0, p: 0, display: "grid", gap: 1, gridTemplateColumns: { xs: "minmax(0, 1fr)", md: "repeat(2, minmax(0, 1fr))" } }}>
            {vecinos.slice(0, 6).map((l) => <li key={l.idLibro}><BookListItem libro={l} showLocation={false} /></li>)}
          </Box>
          {vecinos.length > 6 && verEstante && (
            <Button component={RouterLink} to={verEstante} sx={{ mt: 1 }}>
              Ver los {plural(vecinos.length + 1, "libro")} del estante
            </Button>
          )}
        </Box>
      )}

      <MoveBookDialog
        open={dialogo === "mover"}
        libro={libro}
        bibliotecas={bibliotecas.data}
        onClose={() => setDialogo(null)}
        onMoved={(l) => setAviso(`Movido a ${locationLabel(l.ubicacion)}`)}
      />
      <ReturnBookDialog
        open={dialogo === "devolver"}
        libro={libro}
        bibliotecas={bibliotecas.data}
        onClose={() => setDialogo(null)}
        onReturned={(l, { terminado }) => setAviso(`Devuelto a ${locationLabel(l.ubicacion)}${terminado ? " · anotado como leído" : ""}`)}
      />
      <TakeOutDialog
        open={dialogo === "fuera"}
        libro={libro}
        onClose={() => setDialogo(null)}
        onDone={(l) => setAviso(`Anotado: fuera del estante, lo tiene ${l.tenedor?.nombre}`)}
      />
      <EtiquetaDialog open={dialogo === "etiqueta"} libro={libro} onClose={() => setDialogo(null)} />
      <ConfirmDialog
        open={dialogo === "borrar"}
        title="¿Eliminar este libro?"
        confirmLabel="Eliminar"
        danger
        busy={borrarState.isLoading}
        error={borrarState.isError ? toApiError(borrarState.error) : null}
        onConfirm={confirmarBorrado}
        onClose={() => { setDialogo(null); borrarState.reset(); }}
      >
        Se borra «{libro.titulo}» del catálogo{afuera ? ` (ahora ${estadoTexto(libro, perfil).toLowerCase()})` : ""}. Los autores y editoriales se mantienen, y su historial queda en la actividad.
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
