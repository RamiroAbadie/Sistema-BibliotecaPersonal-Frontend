import { useMemo, useRef, useState } from "react";
import { Link as RouterLink, useNavigate, useParams } from "react-router-dom";
import { useSelector } from "react-redux";
import { Alert, Box, Button, Typography } from "@mui/material";
import { useActualizarLibroMutation, useGetLibrosQuery } from "../api/api";
import { toApiError } from "../api/errors";
import { useCatalogs } from "../api/useCatalogs";
import BibliotecaDialog from "../components/BibliotecaDialog";
import { EmptyState, ErrorState, Loading } from "../components/States";
import { fromLibro, toPayload, validate } from "../domain/bookForm";
import { estaAfuera, estadoTexto, lugarTexto } from "../domain/estado";
import { selectPerfil } from "../sesion";
import BookForm from "./BookForm";

export default function EditBookView() {
  const { id } = useParams();
  const libros = useGetLibrosQuery();
  const catalogs = useCatalogs();
  const libro = libros.data?.find((l) => String(l.idLibro) === id);

  if (libros.isLoading || catalogs.isLoading) return <Loading />;
  if (libros.isError) return <ErrorState error={toApiError(libros.error)} onRetry={libros.refetch} />;
  if (catalogs.error) return <ErrorState error={catalogs.error} onRetry={catalogs.refetch} />;
  if (!libro) return <EmptyState title="Este libro no existe o fue eliminado" action={<Button component={RouterLink} to="/" variant="contained">Ir a los libros</Button>} />;

  // key: si cambia el libro se reinicia el formulario
  return <Editor key={libro.idLibro} libro={libro} catalogs={catalogs.data} />;
}

function Editor({ libro, catalogs }) {
  const navigate = useNavigate();
  const perfil = useSelector(selectPerfil);
  // La edición parte de los IDs que devuelve la API (no se reconstruye por nombre)
  const [form, setForm] = useState(() => fromLibro(libro));
  // Versión del libro al abrir el formulario: si mientras tanto alguien lo
  // movió, lo sacó o lo devolvió, el servidor no deja que esta edición cambie
  // la ubicación con datos viejos (y se ofrece tomar la ubicación actual).
  const [base, setBase] = useState({ version: libro.version, ubicacionId: libro.ubicacion?.idUbicacion });
  const afuera = estaAfuera(libro);
  const ubicacionCambio = !afuera && libro.ubicacion?.idUbicacion !== base.ubicacionId;
  const [showErrors, setShowErrors] = useState(false);
  const [focusToken, setFocusToken] = useState(0);
  const [serverErrors, setServerErrors] = useState({});
  const [apiError, setApiError] = useState(null);
  const [creandoBiblioteca, setCreandoBiblioteca] = useState(false);
  const [actualizar, { isLoading: saving }] = useActualizarLibroMutation();
  const enviando = useRef(false);
  const errors = useMemo(() => ({ ...validate(form), ...serverErrors }), [form, serverErrors]);

  const guardar = async () => {
    if (enviando.current || saving) return;
    if (Object.keys(validate(form)).length) {
      setShowErrors(true);
      setFocusToken((t) => t + 1);
      return;
    }
    enviando.current = true;
    setApiError(null);
    try {
      const body = { ...toPayload(form), version: base.version };
      // Afuera, la ubicación no se edita: se manda la habitual tal cual
      if (afuera) body.ubicacionId = libro.ubicacion.idUbicacion;
      await actualizar({ id: libro.idLibro, body }).unwrap();
      navigate(`/libros/${libro.idLibro}`, { replace: true, state: { aviso: "Cambios guardados" } });
    } catch (err) {
      const e = toApiError(err);
      setApiError(e);
      setServerErrors(e.fieldErrors ?? {});
      setShowErrors(true);
      setFocusToken((t) => t + 1);
    } finally {
      enviando.current = false;
    }
  };

  return (
    <Box sx={{ maxWidth: 760, mx: "auto" }}>
      <Typography variant="h1" sx={{ mb: 3 }}>Editar libro</Typography>
      <BookForm
        form={form}
        onChange={(f) => { setForm(f); setServerErrors({}); setApiError(null); }}
        errors={errors}
        showErrors={showErrors}
        focusToken={focusToken}
        catalogs={catalogs}
        saving={saving}
        apiError={apiError}
        submitLabel="Guardar cambios"
        onSubmit={guardar}
        onCancel={() => navigate(`/libros/${libro.idLibro}`)}
        onCreateBiblioteca={() => setCreandoBiblioteca(true)}
        ubicacionBloqueada={afuera
          ? `${estadoTexto(libro, perfil)}. Su estante habitual (${lugarTexto(libro.ubicacion)}) se cambia al devolverlo: desde la ficha, «Devolver al estante».`
          : null}
        top={ubicacionCambio && (
          <Alert
            severity="warning"
            action={(
              <Button color="inherit" onClick={() => { setForm((f) => ({ ...f, ubicacionId: libro.ubicacion.idUbicacion })); setBase({ version: libro.version, ubicacionId: libro.ubicacion.idUbicacion }); setApiError(null); }}>
                Usar la ubicación actual
              </Button>
            )}
          >
            Mientras editabas, alguien cambió dónde está este libro: ahora está en {lugarTexto(libro.ubicacion)}. Para guardar, revisá la ubicación.
          </Alert>
        )}
      />
      <BibliotecaDialog open={creandoBiblioteca} onClose={() => setCreandoBiblioteca(false)} />
    </Box>
  );
}
