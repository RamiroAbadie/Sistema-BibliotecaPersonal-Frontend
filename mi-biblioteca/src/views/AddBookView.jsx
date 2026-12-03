import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Alert, AlertTitle, Box, Button, ButtonBase, Collapse, LinearProgress, Paper, Stack, Typography,
} from "@mui/material";
import PhotoCameraOutlinedIcon from "@mui/icons-material/PhotoCameraOutlined";
import ImageOutlinedIcon from "@mui/icons-material/ImageOutlined";
import EditNoteOutlinedIcon from "@mui/icons-material/EditNoteOutlined";
import AutoAwesomeOutlinedIcon from "@mui/icons-material/AutoAwesomeOutlined";
import { useCrearLibroMutation, useGetConfigQuery } from "../api/api";
import { useCatalogs } from "../api/useCatalogs";
import { toApiError } from "../api/errors";
import { analizarFoto, prepararFoto } from "../api/foto";
import BibliotecaDialog from "../components/BibliotecaDialog";
import ConfirmDialog from "../components/ConfirmDialog";
import { ErrorState, Loading } from "../components/States";
import { emptyForm, fromDraft, isDirty, toPayload, validate } from "../domain/bookForm";
import { newId } from "../domain/ids";
import { loadDraft, loadLastShelf, saveDraft, saveLastShelf } from "../domain/storage";
import BookForm from "./BookForm";

function nuevaSesion(origen = "manual") {
  return { form: emptyForm(), clientRequestId: newId(), origen, detectados: {}, advertencias: [] };
}

export default function AddBookView() {
  const navigate = useNavigate();
  const catalogs = useCatalogs();
  const config = useGetConfigQuery();
  const fotoDisponible = config.data?.analisisFotoDisponible === true;

  const recuperado = useMemo(() => loadDraft(), []);
  const [paso, setPaso] = useState(recuperado ? "formulario" : "inicio"); // inicio | foto | formulario
  const [sesion, setSesion] = useState(recuperado ?? nuevaSesion());
  const [foto, setFoto] = useState(null); // { file, url }
  const [analisis, setAnalisis] = useState({ estado: "idle", error: null });
  const [verFoto, setVerFoto] = useState(false);
  const abortRef = useRef(null);

  const [showErrors, setShowErrors] = useState(false);
  const [focusToken, setFocusToken] = useState(0);
  const [serverErrors, setServerErrors] = useState({});
  const [apiError, setApiError] = useState(null);
  const [descartando, setDescartando] = useState(false);
  const [creandoBiblioteca, setCreandoBiblioteca] = useState(false);
  const [crearLibro, { isLoading: saving }] = useCrearLibroMutation();
  const enviando = useRef(false);

  // El borrador sobrevive a una recarga o a cerrar la pestaña por error
  useEffect(() => {
    if (paso === "formulario") saveDraft(sesion);
  }, [paso, sesion]);

  useEffect(() => () => {
    abortRef.current?.abort();
  }, []);
  useEffect(() => () => foto && URL.revokeObjectURL(foto.url), [foto]);

  const errors = useMemo(() => ({ ...validate(sesion.form), ...serverErrors }), [sesion.form, serverErrors]);

  // ── Foto ───────────────────────────────────────────────────────────────────
  const elegirFoto = (file) => {
    if (!file) return;
    setFoto({ file, url: URL.createObjectURL(file) });
    setAnalisis({ estado: "idle", error: null });
    setPaso("foto");
  };

  const analizar = async () => {
    if (!foto || analisis.estado === "analizando") return;
    const controller = new AbortController();
    abortRef.current = controller;
    setAnalisis({ estado: "analizando", error: null });
    try {
      const archivo = await prepararFoto(foto.file);
      const borrador = await analizarFoto(archivo, { signal: controller.signal });
      const r = fromDraft(borrador, catalogs.data);
      setSesion({ ...nuevaSesion("foto"), ...r });
      setShowErrors(false);
      setServerErrors({});
      setAnalisis({ estado: "idle", error: null });
      setPaso("formulario");
      window.scrollTo({ top: 0 });
    } catch (e) {
      if (e?.code === "CANCELADO") setAnalisis({ estado: "idle", error: null });
      else setAnalisis({ estado: "error", error: e });
    } finally {
      abortRef.current = null;
    }
  };

  const cancelarAnalisis = () => abortRef.current?.abort();

  // ── Formulario ─────────────────────────────────────────────────────────────
  const cambiarForm = (form) => {
    setSesion((s) => ({ ...s, form }));
    setServerErrors({});
    setApiError(null);
  };

  const guardar = async () => {
    if (enviando.current || saving) return; // evita el doble envío
    const errs = validate(sesion.form);
    if (Object.keys(errs).length) {
      setShowErrors(true);
      setFocusToken((t) => t + 1);
      return;
    }
    enviando.current = true;
    setApiError(null);
    try {
      // clientRequestId: si el servidor guardó pero la respuesta se perdió,
      // reintentar devuelve el mismo libro en vez de duplicarlo
      const libro = await crearLibro(toPayload(sesion.form, sesion.clientRequestId)).unwrap();
      saveLastShelf(sesion.form.ubicacionId);
      saveDraft(null);
      navigate(`/libros/${libro.idLibro}`, { replace: true, state: { aviso: "Libro guardado" } });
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

  const salir = () => {
    saveDraft(null);
    navigate("/");
  };
  const cancelar = () => (isDirty(sesion.form) ? setDescartando(true) : salir());

  // ── Render ─────────────────────────────────────────────────────────────────
  return (
    <Box sx={{ maxWidth: 760, mx: "auto" }}>
      <Typography variant="h1" sx={{ mb: 1 }}>Agregar libro</Typography>

      {paso === "inicio" && (
        <Inicio
          fotoDisponible={fotoDisponible}
          configCargando={config.isLoading}
          onFoto={elegirFoto}
          onManual={() => { setSesion(nuevaSesion()); setPaso("formulario"); }}
        />
      )}

      {paso === "foto" && foto && (
        <PasoFoto
          foto={foto}
          analisis={analisis}
          onAnalizar={analizar}
          onCancelar={cancelarAnalisis}
          onCambiar={elegirFoto}
          onManual={() => { setSesion(nuevaSesion()); setPaso("formulario"); }}
          onVolver={() => { setFoto(null); setPaso("inicio"); }}
        />
      )}

      {paso === "formulario" && (
        catalogs.isLoading ? <Loading label="Preparando el formulario…" />
        : catalogs.error ? <ErrorState error={catalogs.error} onRetry={catalogs.refetch} title="No se pudieron cargar los catálogos" />
        : (
          <BookForm
            form={sesion.form}
            onChange={cambiarForm}
            errors={errors}
            showErrors={showErrors}
            focusToken={focusToken}
            catalogs={catalogs.data}
            saving={saving}
            apiError={apiError}
            detectados={sesion.detectados}
            lastUsedId={loadLastShelf()}
            onCreateBiblioteca={() => setCreandoBiblioteca(true)}
            onSubmit={guardar}
            onCancel={cancelar}
            top={
              <Stack spacing={2}>
                {recuperado && sesion === recuperado && (
                  <Alert severity="info" role="status" action={<Button color="inherit" onClick={() => { saveDraft(null); setSesion(nuevaSesion()); setPaso("inicio"); }}>Descartar</Button>}>
                    Recuperamos el libro que estabas cargando.
                  </Alert>
                )}
                {sesion.origen === "foto" && (
                  <Alert severity="info" role="status" icon={<AutoAwesomeOutlinedIcon />}>
                    <AlertTitle>Revisá lo que leímos de la foto</AlertTitle>
                    Lo que no estaba en la foto se buscó en internet. Podés corregir cualquier dato. La ubicación la elegís vos. Nada se guarda hasta que toques «Guardar libro».
                    {sesion.advertencias.length > 0 && (
                      <Box component="ul" sx={{ m: 0, mt: 1, pl: 2.5 }}>
                        {sesion.advertencias.map((a) => <li key={a}>{a}</li>)}
                      </Box>
                    )}
                  </Alert>
                )}
                {foto && (
                  <Box>
                    <Button size="small" startIcon={<ImageOutlinedIcon />} onClick={() => setVerFoto((v) => !v)} aria-expanded={verFoto}>
                      {verFoto ? "Ocultar la foto" : "Ver la foto"}
                    </Button>
                    <Collapse in={verFoto}>
                      <Box component="img" src={foto.url} alt="Foto del libro" sx={{ mt: 1, maxWidth: "100%", maxHeight: 320, borderRadius: 2, border: "1px solid", borderColor: "divider" }} />
                    </Collapse>
                  </Box>
                )}
              </Stack>
            }
          />
        )
      )}

      <ConfirmDialog
        open={descartando}
        title="¿Descartar este libro?"
        confirmLabel="Descartar"
        danger
        onConfirm={salir}
        onClose={() => setDescartando(false)}
      >
        Todavía no se guardó nada. Si salís, se pierde lo que cargaste.
      </ConfirmDialog>
      <BibliotecaDialog
        open={creandoBiblioteca}
        onClose={() => setCreandoBiblioteca(false)}
        onSaved={(b) => b.estantes.length === 1 && setSesion((x) => ({ ...x, form: { ...x.form, ubicacionId: b.estantes[0].idUbicacion } }))}
      />
    </Box>
  );
}

// ── Paso 1: elegir cómo cargar ───────────────────────────────────────────────

function Inicio({ fotoDisponible, configCargando, onFoto, onManual }) {
  const camara = useRef(null);
  const galeria = useRef(null);
  return (
    <Stack spacing={2} sx={{ mt: 2 }}>
      <Typography color="text.secondary">Elegí cómo cargarlo. En los dos casos vas a revisar los datos antes de guardar.</Typography>
      <Paper variant="outlined" sx={{ p: { xs: 2, sm: 3 }, borderRadius: 3 }}>
        <Stack spacing={2}>
          <Box sx={{ display: "flex", gap: 1.5, alignItems: "center" }}>
            <PhotoCameraOutlinedIcon color="primary" sx={{ fontSize: 32 }} aria-hidden />
            <Box>
              <Typography variant="h3" component="h2">Cargar desde una foto</Typography>
              <Typography color="text.secondary">Fotografiá la tapa, el lomo o la página de créditos y completamos los datos.</Typography>
            </Box>
          </Box>
          {!configCargando && !fotoDisponible && (
            <Alert severity="warning" role="status">
              La carga por foto no está configurada en el servidor (falta la clave de OpenAI). Podés cargar el libro manualmente.
            </Alert>
          )}
          <Stack direction={{ xs: "column", sm: "row" }} spacing={1.5}>
            <Button variant="contained" size="large" startIcon={<PhotoCameraOutlinedIcon />} disabled={!fotoDisponible} onClick={() => camara.current?.click()}>
              Sacar foto
            </Button>
            <Button variant="outlined" size="large" startIcon={<ImageOutlinedIcon />} disabled={!fotoDisponible} onClick={() => galeria.current?.click()}>
              Elegir una imagen
            </Button>
          </Stack>
          {/* capture abre directo la cámara trasera en el celular; en la compu abre el selector de archivos */}
          <input ref={camara} type="file" accept="image/*" capture="environment" hidden aria-hidden tabIndex={-1}
            onChange={(e) => { onFoto(e.target.files?.[0]); e.target.value = ""; }} data-testid="input-camara" />
          <input ref={galeria} type="file" accept="image/jpeg,image/png,image/webp,image/heic,image/*" hidden aria-hidden tabIndex={-1}
            onChange={(e) => { onFoto(e.target.files?.[0]); e.target.value = ""; }} data-testid="input-galeria" />
        </Stack>
      </Paper>

      <ButtonBase
        onClick={onManual}
        focusRipple
        sx={{ p: { xs: 2, sm: 3 }, borderRadius: 3, border: "1px solid", borderColor: "divider", bgcolor: "background.paper", justifyContent: "flex-start", textAlign: "left", gap: 1.5 }}
      >
        <EditNoteOutlinedIcon color="primary" sx={{ fontSize: 32 }} aria-hidden />
        <Box>
          <Typography variant="h3" component="span" sx={{ display: "block" }}>Cargar manualmente</Typography>
          <Typography color="text.secondary" component="span">Escribís los datos vos. Funciona aunque no haya internet.</Typography>
        </Box>
      </ButtonBase>
    </Stack>
  );
}

// ── Paso 2: vista previa y análisis ──────────────────────────────────────────

function PasoFoto({ foto, analisis, onAnalizar, onCancelar, onCambiar, onManual, onVolver }) {
  const input = useRef(null);
  const analizando = analisis.estado === "analizando";
  return (
    <Stack spacing={2} sx={{ mt: 2 }}>
      <Paper variant="outlined" sx={{ p: 1.5, borderRadius: 3, display: "flex", justifyContent: "center", bgcolor: "madera.fondo" }}>
        <Box component="img" src={foto.url} alt="Vista previa de la foto del libro" sx={{ maxWidth: "100%", maxHeight: { xs: "45vh", md: 420 }, borderRadius: 2, objectFit: "contain" }} />
      </Paper>

      {analizando && (
        <Box role="status" aria-live="polite">
          <LinearProgress sx={{ borderRadius: 1, height: 6 }} />
          <Typography sx={{ mt: 1 }}>Leyendo la foto y buscando los datos del libro en internet… puede tardar hasta un minuto.</Typography>
        </Box>
      )}

      {analisis.estado === "error" && (
        <Alert severity="error" role="alert">
          <AlertTitle>No se pudo analizar la foto</AlertTitle>
          {analisis.error?.message}
          <Box sx={{ mt: 1.5, display: "flex", gap: 1, flexWrap: "wrap" }}>
            <Button variant="outlined" color="inherit" size="small" onClick={onAnalizar}>Reintentar</Button>
            <Button variant="outlined" color="inherit" size="small" onClick={() => input.current?.click()}>Probar con otra foto</Button>
            <Button variant="outlined" color="inherit" size="small" onClick={onManual}>Cargar manualmente</Button>
          </Box>
        </Alert>
      )}

      <Stack direction={{ xs: "column", sm: "row" }} spacing={1.5}>
        {analizando ? (
          <Button variant="outlined" size="large" onClick={onCancelar}>Cancelar análisis</Button>
        ) : (
          <>
            <Button variant="contained" size="large" startIcon={<AutoAwesomeOutlinedIcon />} onClick={onAnalizar}>Analizar foto</Button>
            <Button variant="outlined" size="large" onClick={() => input.current?.click()}>Cambiar foto</Button>
            <Button size="large" onClick={onVolver}>Volver</Button>
          </>
        )}
      </Stack>
      <Typography variant="body2" color="text.secondary">
        Analizar no guarda nada: vas a revisar y corregir los datos antes de guardar.
      </Typography>
      <input ref={input} type="file" accept="image/*" hidden aria-hidden tabIndex={-1}
        onChange={(e) => { onCambiar(e.target.files?.[0]); e.target.value = ""; }} />
    </Stack>
  );
}
