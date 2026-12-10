import { useDispatch, useSelector } from "react-redux";
import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Alert, AlertTitle, Avatar, Box, Button, ButtonBase, Collapse, IconButton, LinearProgress, List, ListItem,
  InputAdornment, ListItemAvatar, ListItemButton, ListItemText, ListSubheader, Paper, Stack, TextField, Typography,
} from "@mui/material";
import PhotoCameraOutlinedIcon from "@mui/icons-material/PhotoCameraOutlined";
import ImageOutlinedIcon from "@mui/icons-material/ImageOutlined";
import EditNoteOutlinedIcon from "@mui/icons-material/EditNoteOutlined";
import AutoAwesomeOutlinedIcon from "@mui/icons-material/AutoAwesomeOutlined";
import DeleteOutlineIcon from "@mui/icons-material/DeleteOutline";
import HistoryIcon from "@mui/icons-material/History";
import SearchIcon from "@mui/icons-material/Search";
import ReplayIcon from "@mui/icons-material/Replay";
import CheckCircleOutlineIcon from "@mui/icons-material/CheckCircleOutline";
import ErrorOutlineIcon from "@mui/icons-material/ErrorOutline";
import {
  api, useBorrarAnalisisMutation, useCrearLibroMutation, useDescartarFallidoMutation, useGetAnalisisRecientesQuery,
  useGetConfigQuery, useLazyRetomarAnalisisQuery, useReintentarFallidoMutation,
} from "../api/api";
import { useCatalogs } from "../api/useCatalogs";
import { toApiError } from "../api/errors";
import { analizarFoto, descargarFoto, encolarFoto, prepararFoto, urlFotoAnalisis, urlFotoFallida } from "../api/foto";
import BibliotecaDialog from "../components/BibliotecaDialog";
import ConfirmDialog from "../components/ConfirmDialog";
import { ErrorState, Loading } from "../components/States";
import { emptyForm, fromDraft, isDirty, toPayload, validate } from "../domain/bookForm";
import { newId } from "../domain/ids";
import { loadDraft, loadLastShelf, saveDraft, saveLastShelf } from "../domain/storage";
import { haceCuanto, matchesQuery } from "../domain/text";
import { selectPerfil } from "../sesion";
import BookForm from "./BookForm";

function nuevaSesion(origen = "manual") {
  return {
    form: emptyForm(), clientRequestId: newId(), origen, detectados: {}, advertencias: [],
    analisisId: null, reutilizado: false,
  };
}

/** Foto guardada en el historial de análisis del servidor. */
const fotoDelHistorial = (id) => ({ file: null, url: urlFotoAnalisis(id) });

export default function AddBookView() {
  const navigate = useNavigate();
  const catalogs = useCatalogs();
  const config = useGetConfigQuery();
  const fotoDisponible = config.data?.analisisFotoDisponible === true;
  // Varias fotos: se suman a la cola del servidor, que las analiza a la vez y
  // las deja en el historial para revisarlas de a una (hace falta el historial)
  const conCola = fotoDisponible && config.data?.historialFotos > 0;
  const recientes = useGetAnalisisRecientesQuery(undefined, { skip: !fotoDisponible });
  const dispatch = useDispatch();
  const actualizarCola = () => dispatch(api.util.invalidateTags(["AnalisisFoto"]));

  // El borrador es de quien lo empezó: otro perfil en este dispositivo no lo continúa
  const idPerfil = useSelector(selectPerfil)?.idUsuario;
  const recuperado = useMemo(() => loadDraft(idPerfil), [idPerfil]);
  const [paso, setPaso] = useState(recuperado ? "formulario" : "inicio"); // inicio | foto | formulario
  const [sesion, setSesion] = useState(recuperado ?? nuevaSesion());
  // { file, url }: file es la elegida en este dispositivo; sin file, es una del historial
  const [foto, setFoto] = useState(null);
  // forzar: el último pedido fue «Volver a analizar» (Reintentar mantiene el modo)
  const [analisis, setAnalisis] = useState({ estado: "idle", error: null, forzar: false });
  const [verFoto, setVerFoto] = useState(false);
  const abortRef = useRef(null);
  // La foto ya achicada: reintentar manda los mismos bytes y el servidor
  // reconoce la foto (no la vuelve a pagar si ya la analizó o la está analizando)
  const preparada = useRef(null);
  const [retomarAnalisis] = useLazyRetomarAnalisisQuery();
  const [retomando, setRetomando] = useState(null);
  const [errorHistorial, setErrorHistorial] = useState(null);
  // Subida de varias fotos a la cola: { estado: subiendo | lista, total, hechas, yaAnalizadas, errores, sinSubir }
  const [tanda, setTanda] = useState(null);
  // Mensaje al volver al inicio: { texto, libroId? }
  const [aviso, setAviso] = useState(null);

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
    if (paso === "formulario") saveDraft(sesion, idPerfil);
  }, [paso, sesion, idPerfil]);

  useEffect(() => () => {
    abortRef.current?.abort();
  }, []);
  useEffect(() => () => foto?.url.startsWith("blob:") && URL.revokeObjectURL(foto.url), [foto]);

  // Un borrador recuperado tras recargar ya no tiene la foto local: se usa la del historial
  const fotoActual = foto ?? (sesion.analisisId ? fotoDelHistorial(sesion.analisisId) : null);

  const errors = useMemo(() => ({ ...validate(sesion.form), ...serverErrors }), [sesion.form, serverErrors]);

  // ── Foto ───────────────────────────────────────────────────────────────────
  const elegirFoto = (file) => {
    if (!file) return;
    setAviso(null);
    preparada.current = null;
    setFoto({ file, url: URL.createObjectURL(file) });
    setAnalisis({ estado: "idle", error: null, forzar: false });
    setPaso("foto");
  };

  const aplicarBorrador = (borrador) => {
    const r = fromDraft(borrador, catalogs.data);
    setSesion({ ...nuevaSesion("foto"), ...r, analisisId: borrador.analisisId ?? null, reutilizado: Boolean(borrador.reutilizado) });
    setShowErrors(false);
    setServerErrors({});
    setApiError(null);
    setPaso("formulario");
    window.scrollTo({ top: 0 });
  };

  const analizar = async ({ forzar = false, f = foto } = {}) => {
    if (!f || analisis.estado === "analizando") return;
    const controller = new AbortController();
    abortRef.current = controller;
    setAnalisis({ estado: "analizando", error: null, forzar });
    try {
      let archivo = preparada.current;
      if (!archivo) {
        archivo = f.file ? await prepararFoto(f.file) : await descargarFoto(f.url);
        preparada.current = archivo;
      }
      const borrador = await analizarFoto(archivo, { signal: controller.signal, forzar });
      setAnalisis({ estado: "idle", error: null, forzar: false });
      aplicarBorrador(borrador);
    } catch (e) {
      if (e?.code === "CANCELADO") setAnalisis({ estado: "idle", error: null, forzar });
      else setAnalisis({ estado: "error", error: e, forzar });
    } finally {
      abortRef.current = null;
    }
  };

  // Ya se pagó: se vuelve a consultar a la IA solo si se pide explícitamente
  const volverAAnalizar = () => {
    const f = fotoActual;
    if (!f) return;
    if (!foto) {
      preparada.current = null;
      setFoto(f);
    }
    setPaso("foto");
    analizar({ forzar: true, f });
  };

  const retomar = async (item) => {
    if (retomando) return;
    setRetomando(item.id);
    setErrorHistorial(null);
    try {
      const borrador = await retomarAnalisis(item.id).unwrap();
      preparada.current = null;
      setFoto(fotoDelHistorial(item.id));
      aplicarBorrador(borrador);
    } catch (e) {
      setErrorHistorial(toApiError(e));
    } finally {
      setRetomando(null);
    }
  };

  const cancelarAnalisis = () => abortRef.current?.abort();

  // ── Varias fotos: cola del servidor ───────────────────────────────────────
  // Se suben de a una y en orden (es solo subirlas: el servidor responde sin
  // esperar a la IA), así la cola queda en el orden en que se eligieron.
  const elegirFotos = async (files) => {
    const lista = [...(files ?? [])];
    if (lista.length <= 1) return elegirFoto(lista[0]);
    if (tanda?.estado === "subiendo") return;
    setAviso(null);
    let t = { estado: "subiendo", total: lista.length, hechas: 0, yaAnalizadas: 0, errores: [], sinSubir: 0, mensajeCola: null };
    setTanda(t);
    for (let i = 0; i < lista.length; i++) {
      try {
        const r = await encolarFoto(await prepararFoto(lista[i]));
        t = { ...t, hechas: t.hechas + 1, yaAnalizadas: t.yaAnalizadas + (r?.estado === "YA_ANALIZADA" ? 1 : 0) };
      } catch (e) {
        if (e?.code === "COLA_LLENA") {
          t = { ...t, sinSubir: lista.length - i, mensajeCola: e.message };
          break;
        }
        t = { ...t, errores: [...t.errores, { nombre: lista[i].name || `Foto ${i + 1}`, mensaje: e?.message }] };
      }
      setTanda(t);
      actualizarCola(); // la lista muestra enseguida las que se están analizando
    }
    setTanda({ ...t, estado: "lista" });
    actualizarCola();
  };

  // Desde la vista previa: esta foto se analiza en la cola y se vuelve al inicio para sacar la próxima
  const analizarYSacarOtra = async () => {
    if (!foto?.file || analisis.estado === "analizando") return;
    setAnalisis({ estado: "analizando", error: null, forzar: false, enCola: true });
    try {
      let archivo = preparada.current;
      if (!archivo) {
        archivo = await prepararFoto(foto.file);
        preparada.current = archivo;
      }
      const r = await encolarFoto(archivo);
      actualizarCola();
      setAnalisis({ estado: "idle", error: null, forzar: false });
      setFoto(null);
      preparada.current = null;
      setTanda(null);
      setAviso({
        texto: r?.estado === "YA_ANALIZADA"
          ? "Esa foto ya estaba analizada: la tenés en la lista de abajo."
          : "Foto enviada a analizar. Sacá la próxima; la revisás cuando esté lista.",
      });
      setPaso("inicio");
    } catch (e) {
      setAnalisis({ estado: "error", error: e, forzar: false });
    }
  };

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
      const libro = await crearLibro(toPayload(sesion.form, sesion.clientRequestId, sesion.analisisId)).unwrap();
      saveLastShelf(sesion.form.ubicacionId);
      saveDraft(null, idPerfil);
      // Si vino de una foto y quedan otras por revisar, se vuelve a la lista para seguir con la próxima
      const pendientes = sesion.analisisId != null ? await contarPendientes() : 0;
      if (pendientes > 0) {
        setSesion(nuevaSesion());
        setFoto(null);
        preparada.current = null;
        setVerFoto(false);
        setShowErrors(false);
        setTanda(null);
        setAviso({
          texto: `«${libro.titulo}» guardado. ${pendientes === 1 ? "Queda 1 foto" : `Quedan ${pendientes} fotos`} por revisar.`,
          libroId: libro.idLibro,
        });
        setPaso("inicio");
        window.scrollTo({ top: 0 });
        return;
      }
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

  // Pendientes de cargar (sin contar el recién guardado) más las que se siguen analizando
  const contarPendientes = async () => {
    let datos = recientes.data;
    try {
      datos = await recientes.refetch().unwrap();
    } catch {
      // sin la lista actualizada se usa la que había
    }
    if (!datos) return 0;
    return datos.analisis.filter((a) => a.libroId == null && a.id !== sesion.analisisId).length + (datos.enCurso ?? 0)
      + (datos.fallidos?.length ?? 0);
  };

  const salir = () => {
    saveDraft(null, idPerfil);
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
          conCola={conCola}
          onFoto={elegirFoto}
          onFotos={elegirFotos}
          tanda={tanda}
          onCerrarTanda={() => setTanda(null)}
          aviso={aviso}
          onCerrarAviso={() => setAviso(null)}
          onVerLibro={(id) => navigate(`/libros/${id}`)}
          onManual={() => { setSesion(nuevaSesion()); setPaso("formulario"); }}
          recientes={
            <Recientes
              onRetomar={retomar}
              retomando={retomando}
              deshabilitado={catalogs.isLoading}
              error={errorHistorial}
            />
          }
        />
      )}

      {paso === "foto" && foto && (
        <PasoFoto
          foto={foto}
          analisis={analisis}
          onAnalizar={() => analizar({ forzar: analisis.forzar })}
          onCancelar={cancelarAnalisis}
          onCambiar={elegirFoto}
          onAnalizarYSacarOtra={conCola && foto.file ? analizarYSacarOtra : null}
          conHistorial={config.data?.historialFotos > 0}
          onManual={() => { setSesion(nuevaSesion()); setPaso("formulario"); }}
          onVolver={() => { setFoto(null); preparada.current = null; setPaso("inicio"); }}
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
                  <Alert severity="info" role="status" action={<Button color="inherit" onClick={() => { saveDraft(null, idPerfil); setSesion(nuevaSesion()); setPaso("inicio"); }}>Descartar</Button>}>
                    Recuperamos el libro que estabas cargando.
                  </Alert>
                )}
                {sesion.origen === "foto" && (
                  <Alert severity="info" role="status" icon={<AutoAwesomeOutlinedIcon />}>
                    <AlertTitle>Revisá lo que leímos de la foto</AlertTitle>
                    Lo que no estaba en la foto se buscó en internet. Podés corregir cualquier dato. La ubicación la elegís vos. Nada se guarda hasta que toques «Guardar libro».
                    {sesion.reutilizado && (
                      <Box sx={{ mt: 1 }}>
                        Esta foto ya estaba analizada: usamos ese resultado sin volver a consultar a la IA.
                        {fotoActual && (
                          <Button size="small" color="inherit" sx={{ ml: 1, verticalAlign: "baseline" }} onClick={volverAAnalizar}>
                            Volver a analizar
                          </Button>
                        )}
                      </Box>
                    )}
                    {sesion.advertencias.length > 0 && (
                      <Box component="ul" sx={{ m: 0, mt: 1, pl: 2.5 }}>
                        {sesion.advertencias.map((a) => <li key={a}>{a}</li>)}
                      </Box>
                    )}
                  </Alert>
                )}
                {fotoActual && (
                  <Box>
                    <Button size="small" startIcon={<ImageOutlinedIcon />} onClick={() => setVerFoto((v) => !v)} aria-expanded={verFoto}>
                      {verFoto ? "Ocultar la foto" : "Ver la foto"}
                    </Button>
                    <Collapse in={verFoto}>
                      <Box component="img" src={fotoActual.url} alt="Foto del libro" sx={{ mt: 1, maxWidth: "100%", maxHeight: 320, borderRadius: 2, border: "1px solid", borderColor: "divider" }} />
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

function Inicio({
  fotoDisponible, configCargando, conCola, onFoto, onFotos, tanda, onCerrarTanda, aviso, onCerrarAviso, onVerLibro,
  onManual, recientes,
}) {
  const camara = useRef(null);
  const galeria = useRef(null);
  const subiendo = tanda?.estado === "subiendo";
  return (
    <Stack spacing={2} sx={{ mt: 2 }}>
      {aviso && (
        <Alert
          severity="success"
          role="status"
          onClose={onCerrarAviso}
          action={aviso.libroId != null ? <Button color="inherit" size="small" onClick={() => onVerLibro(aviso.libroId)}>Ver el libro</Button> : undefined}
        >
          {aviso.texto}
        </Alert>
      )}
      <Typography color="text.secondary">Elegí cómo cargarlo. En los dos casos vas a revisar los datos antes de guardar.</Typography>
      <Paper variant="outlined" sx={{ p: { xs: 2, sm: 3 }, borderRadius: 3 }}>
        <Stack spacing={2}>
          <Box sx={{ display: "flex", gap: 1.5, alignItems: "center" }}>
            <PhotoCameraOutlinedIcon color="primary" sx={{ fontSize: 32 }} aria-hidden />
            <Box>
              <Typography variant="h3" component="h2">Cargar desde una foto</Typography>
              <Typography color="text.secondary">Fotografiá la tapa, el lomo o la página de créditos y completamos los datos.</Typography>
              {conCola && (
                <Typography color="text.secondary" sx={{ mt: 0.5 }}>
                  ¿Varios libros? Elegí varias imágenes a la vez, o después de cada foto tocá «Analizar y sacar otra»: se
                  analizan mientras seguís y después las revisás de a una.
                </Typography>
              )}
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
            <Button variant="outlined" size="large" startIcon={<ImageOutlinedIcon />} disabled={!fotoDisponible || subiendo} onClick={() => galeria.current?.click()}>
              {conCola ? "Elegir imágenes" : "Elegir una imagen"}
            </Button>
          </Stack>
          {tanda && <EstadoTanda tanda={tanda} onCerrar={onCerrarTanda} />}
          {/* capture abre directo la cámara trasera en el celular; en la compu abre el selector de archivos */}
          <input ref={camara} type="file" accept="image/*" capture="environment" hidden aria-hidden tabIndex={-1}
            onChange={(e) => { onFoto(e.target.files?.[0]); e.target.value = ""; }} data-testid="input-camara" />
          <input ref={galeria} type="file" accept="image/jpeg,image/png,image/webp,image/heic,image/*" hidden aria-hidden tabIndex={-1}
            multiple={conCola}
            onChange={(e) => { const files = [...(e.target.files ?? [])]; e.target.value = ""; onFotos(files); }}
            data-testid="input-galeria" />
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

      {recientes}
    </Stack>
  );
}

/** Progreso de la subida de varias fotos a la cola y qué pasó con cada una. */
function EstadoTanda({ tanda, onCerrar }) {
  const { estado, total, hechas, yaAnalizadas, errores, sinSubir, mensajeCola } = tanda;
  if (estado === "subiendo") {
    return (
      <Box role="status" aria-live="polite">
        <LinearProgress variant="determinate" value={(100 * (hechas + errores.length)) / total} sx={{ borderRadius: 1, height: 6 }} />
        <Typography sx={{ mt: 1 }}>Subiendo fotos: {hechas + errores.length} de {total}…</Typography>
        <Typography variant="body2" color="text.secondary">No cierres esta pantalla hasta que terminen de subir. El análisis sigue en el servidor.</Typography>
      </Box>
    );
  }
  const nuevas = hechas - yaAnalizadas;
  return (
    <Alert severity={errores.length || sinSubir ? "warning" : "success"} role="status" onClose={onCerrar}>
      {nuevas > 0 && (
        <Box>
          {nuevas === 1 ? "1 foto se está analizando." : `${nuevas} fotos se están analizando, varias a la vez.`} Van
          apareciendo abajo, en «Fotos analizadas», para que las revises y guardes.
        </Box>
      )}
      {yaAnalizadas > 0 && (
        <Box>{yaAnalizadas === 1 ? "1 foto ya estaba analizada" : `${yaAnalizadas} fotos ya estaban analizadas`}: no se volvieron a pagar.</Box>
      )}
      {sinSubir > 0 && <Box>{mensajeCola} Quedaron {sinSubir} sin subir.</Box>}
      {errores.length > 0 && (
        <Box component="ul" sx={{ m: 0, mt: 0.5, pl: 2.5 }}>
          {errores.map((e, i) => <li key={i}>{e.nombre}: {e.mensaje}</li>)}
        </Box>
      )}
    </Alert>
  );
}

// ── Fotos ya analizadas: retomar sin volver a pagar la IA ────────────────────

// Mientras el servidor analiza (la cola, o uno cancelado), la lista se actualiza sola
const ACTUALIZAR_CADA_MS = 2500;

function Recientes({ onRetomar, retomando, deshabilitado, error }) {
  const [enCurso, setEnCurso] = useState(0);
  const lista = useGetAnalisisRecientesQuery(undefined, {
    refetchOnMountOrArgChange: true,
    pollingInterval: enCurso > 0 ? ACTUALIZAR_CADA_MS : 0,
  });
  const enCursoServidor = lista.data?.enCurso ?? 0;
  useEffect(() => setEnCurso(enCursoServidor), [enCursoServidor]);
  const [borrar] = useBorrarAnalisisMutation();
  const [reintentar] = useReintentarFallidoMutation();
  const [descartar] = useDescartarFallidoMutation();
  const [errorAccion, setErrorAccion] = useState(null);
  // El item queda guardado al cerrar, así el texto no cambia durante la animación
  const [aBorrar, setABorrar] = useState({ abierto: false, item: null });
  const [busqueda, setBusqueda] = useState("");
  const items = lista.data?.analisis ?? [];
  const fallidos = lista.data?.fallidos ?? [];
  if (!items.length && !enCursoServidor && !fallidos.length) return null; // sin historial (o no disponible): no se muestra nada
  // Se filtra lo ya cargado: buscar no hace pedidos al servidor ni a la IA
  const visibles = items.filter((a) => matchesQuery(`${a.titulo ?? ""} ${a.autores.join(" ")}`, busqueda));
  const pendientes = visibles.filter((a) => a.libroId == null);
  const cargados = visibles.filter((a) => a.libroId != null);

  const accion = async (fn) => {
    setErrorAccion(null);
    try {
      await fn().unwrap();
    } catch (e) {
      setErrorAccion(toApiError(e));
    }
  };

  const item = (a) => {
    const titulo = a.titulo ?? "Sin título";
    const autores = a.sinAutor ? "Sin autor" : a.autores.join(", ");
    const cargado = a.libroId != null;
    return (
      <ListItem
        key={a.id}
        disablePadding
        secondaryAction={
          <IconButton edge="end" aria-label={`Quitar «${titulo}» del historial`} onClick={() => setABorrar({ abierto: true, item: a })} disabled={retomando === a.id}>
            <DeleteOutlineIcon />
          </IconButton>
        }
      >
        <ListItemButton onClick={() => onRetomar(a)} disabled={deshabilitado || retomando != null} sx={{ borderRadius: 2 }}>
          <ListItemAvatar>
            <Avatar variant="rounded" src={urlFotoAnalisis(a.id)} alt="" slotProps={{ img: { loading: "lazy" } }} sx={{ width: 48, height: 48, mr: 1.5, opacity: cargado ? 0.6 : 1 }}>
              <ImageOutlinedIcon />
            </Avatar>
          </ListItemAvatar>
          <ListItemText
            primary={titulo}
            secondary={
              <>
                {cargado && (
                  <Box component="span" sx={{ display: "inline-flex", alignItems: "center", gap: 0.5, color: "success.main", mr: 0.5 }}>
                    <CheckCircleOutlineIcon sx={{ fontSize: 16 }} aria-hidden />Ya cargado ·
                  </Box>
                )}
                {[autores, haceCuanto(a.fecha)].filter(Boolean).join(" · ")}
              </>
            }
          />
        </ListItemButton>
      </ListItem>
    );
  };

  return (
    <Paper variant="outlined" component="section" aria-labelledby="titulo-recientes" sx={{ p: { xs: 2, sm: 3 }, borderRadius: 3 }}>
      <Box sx={{ display: "flex", gap: 1.5, alignItems: "center" }}>
        <HistoryIcon color="primary" sx={{ fontSize: 32 }} aria-hidden />
        <Box>
          <Typography variant="h3" component="h2" id="titulo-recientes">Fotos analizadas recientemente</Typography>
          <Typography color="text.secondary">Tocá una para revisar los datos y guardar el libro, sin volver a consultar a la IA.</Typography>
        </Box>
      </Box>
      {error && <Alert severity="error" role="alert" sx={{ mt: 2 }}>{error.message}</Alert>}
      {errorAccion && <Alert severity="error" role="alert" sx={{ mt: 2 }} onClose={() => setErrorAccion(null)}>{errorAccion.message}</Alert>}
      {enCursoServidor > 0 && (
        <Box role="status" aria-live="polite" sx={{ mt: 2 }}>
          <LinearProgress sx={{ borderRadius: 1 }} />
          <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
            {enCursoServidor === 1
              ? "Terminando un análisis… Va a aparecer acá en unos segundos."
              : `Analizando ${enCursoServidor} fotos… Van apareciendo acá a medida que terminan; podés ir revisando las que ya están.`}
          </Typography>
        </Box>
      )}
      {fallidos.length > 0 && (
        <List aria-label="Fotos que no se pudieron analizar" sx={{ mt: 1 }}>
          {fallidos.map((f) => (
            <ListItem
              key={f.id}
              sx={{ pr: 12 }}
              secondaryAction={
                <Box sx={{ display: "flex", gap: 0.5 }}>
                  <IconButton aria-label="Reintentar el análisis de esta foto" onClick={() => accion(() => reintentar(f.id))}>
                    <ReplayIcon />
                  </IconButton>
                  <IconButton edge="end" aria-label="Descartar esta foto" onClick={() => accion(() => descartar(f.id))}>
                    <DeleteOutlineIcon />
                  </IconButton>
                </Box>
              }
            >
              <ListItemAvatar>
                <Avatar variant="rounded" src={urlFotoFallida(f.id)} alt="" sx={{ width: 48, height: 48, mr: 1.5 }}>
                  <ImageOutlinedIcon />
                </Avatar>
              </ListItemAvatar>
              <ListItemText
                primary={
                  <Box component="span" sx={{ display: "inline-flex", alignItems: "center", gap: 0.5, color: "error.main" }}>
                    <ErrorOutlineIcon sx={{ fontSize: 18 }} aria-hidden />No se pudo analizar
                  </Box>
                }
                secondary={f.message}
              />
            </ListItem>
          ))}
        </List>
      )}
      {items.length > 1 && (
        <TextField
          type="search"
          size="small"
          fullWidth
          label="Buscar por título o autor"
          value={busqueda}
          onChange={(e) => setBusqueda(e.target.value)}
          sx={{ mt: 2 }}
          slotProps={{ input: { startAdornment: <InputAdornment position="start"><SearchIcon aria-hidden /></InputAdornment> } }}
        />
      )}
      {items.length > 0 && !visibles.length && (
        <Typography color="text.secondary" role="status" sx={{ mt: 2 }}>
          Ninguna foto reciente coincide con «{busqueda.trim()}».
        </Typography>
      )}
      {pendientes.length > 0 && (
        <List
          sx={{ mt: 1 }}
          aria-label="Por revisar"
          subheader={cargados.length > 0 || items.length > 1 ? <ListSubheader disableSticky sx={{ px: 0, bgcolor: "transparent" }}>Por revisar ({pendientes.length})</ListSubheader> : null}
        >
          {pendientes.map(item)}
        </List>
      )}
      {cargados.length > 0 && (
        <List
          sx={{ mt: 1 }}
          aria-label="Ya cargados"
          subheader={<ListSubheader disableSticky sx={{ px: 0, bgcolor: "transparent" }}>Ya cargados</ListSubheader>}
        >
          {cargados.map(item)}
        </List>
      )}
      <ConfirmDialog
        open={aBorrar.abierto}
        title="¿Quitar esta foto del historial?"
        confirmLabel="Quitar"
        danger
        onConfirm={() => { borrar(aBorrar.item.id); setABorrar((x) => ({ ...x, abierto: false })); }}
        onClose={() => setABorrar((x) => ({ ...x, abierto: false }))}
      >
        Se borra la foto de «{aBorrar.item?.titulo ?? "Sin título"}» y lo que respondió la IA. Para cargar este libro desde la foto habría que analizarla de nuevo (y volver a pagar el análisis). No afecta a ningún libro guardado.
      </ConfirmDialog>
    </Paper>
  );
}

// ── Paso 2: vista previa y análisis ──────────────────────────────────────────

function PasoFoto({ foto, analisis, onAnalizar, onAnalizarYSacarOtra, onCancelar, onCambiar, onManual, onVolver, conHistorial }) {
  const input = useRef(null);
  const analizando = analisis.estado === "analizando";
  const encolando = analizando && analisis.enCola;
  return (
    <Stack spacing={2} sx={{ mt: 2 }}>
      <Paper variant="outlined" sx={{ p: 1.5, borderRadius: 3, display: "flex", justifyContent: "center", bgcolor: "madera.fondo" }}>
        <Box component="img" src={foto.url} alt="Vista previa de la foto del libro" sx={{ maxWidth: "100%", maxHeight: { xs: "45vh", md: 420 }, borderRadius: 2, objectFit: "contain" }} />
      </Paper>

      {encolando && (
        <Box role="status" aria-live="polite">
          <LinearProgress sx={{ borderRadius: 1, height: 6 }} />
          <Typography sx={{ mt: 1 }}>Enviando la foto…</Typography>
        </Box>
      )}

      {analizando && !encolando && (
        <Box role="status" aria-live="polite">
          <LinearProgress sx={{ borderRadius: 1, height: 6 }} />
          <Typography sx={{ mt: 1 }}>Leyendo la foto y buscando los datos del libro en internet… puede tardar hasta un minuto.</Typography>
          {conHistorial && (
            <Typography variant="body2" color="text.secondary">Si cancelás, el análisis igual termina y queda en «Fotos analizadas recientemente».</Typography>
          )}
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
        {encolando ? null : analizando ? (
          <Button variant="outlined" size="large" onClick={onCancelar}>Cancelar análisis</Button>
        ) : (
          <>
            <Button variant="contained" size="large" startIcon={<AutoAwesomeOutlinedIcon />} onClick={onAnalizar}>Analizar foto</Button>
            {onAnalizarYSacarOtra && (
              <Button variant="outlined" size="large" startIcon={<PhotoCameraOutlinedIcon />} onClick={onAnalizarYSacarOtra}>
                Analizar y sacar otra
              </Button>
            )}
            <Button variant="outlined" size="large" onClick={() => input.current?.click()}>Cambiar foto</Button>
            <Button size="large" onClick={onVolver}>Volver</Button>
          </>
        )}
      </Stack>
      <Typography variant="body2" color="text.secondary">
        Analizar no guarda nada: vas a revisar y corregir los datos antes de guardar.
        {onAnalizarYSacarOtra && " Con «Analizar y sacar otra» la foto se analiza mientras seguís con el próximo libro."}
      </Typography>
      <input ref={input} type="file" accept="image/*" hidden aria-hidden tabIndex={-1}
        onChange={(e) => { onCambiar(e.target.files?.[0]); e.target.value = ""; }} />
    </Stack>
  );
}
