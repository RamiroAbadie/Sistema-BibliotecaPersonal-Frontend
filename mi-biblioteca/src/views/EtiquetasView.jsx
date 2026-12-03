import { useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import { Link as RouterLink, useNavigate } from "react-router-dom";
import {
  Alert, Autocomplete, Box, Button, Checkbox, Collapse, Divider, FormControlLabel, GlobalStyles, Grid, IconButton, Menu, MenuItem,
  Paper, Snackbar, Stack, TextField, ToggleButton, ToggleButtonGroup, Tooltip, Typography,
} from "@mui/material";
import ArrowBackIcon from "@mui/icons-material/ArrowBack";
import PrintOutlinedIcon from "@mui/icons-material/PrintOutlined";
import DoneAllIcon from "@mui/icons-material/DoneAll";
import PlaylistAddIcon from "@mui/icons-material/PlaylistAdd";
import ShelvesIcon from "@mui/icons-material/Shelves";
import CloseIcon from "@mui/icons-material/Close";
import QrCode2Icon from "@mui/icons-material/QrCode2";
import ExpandMoreIcon from "@mui/icons-material/ExpandMore";
import {
  useAgregarAHojaMutation, useGetBibliotecasQuery, useGetEtiquetasQuery, useGetLibrosQuery, useGetSelloQuery,
  useGuardarSelloMutation, useMarcarImpresasMutation, useQuitarDeHojaMutation,
} from "../api/api";
import { toApiError } from "../api/errors";
import ConfirmDialog from "../components/ConfirmDialog";
import { Etiqueta, HojaEtiquetas, SelloQr } from "../components/EtiquetaQr";
import { EmptyState, ErrorState, Loading } from "../components/States";
import { entrada } from "../components/motion";
import { autoresTexto } from "../domain/bookForm";
import { direccionBase, esDireccionLocal, urlEtiqueta } from "../domain/qr";
import {
  LOGOS, PAPELES, SELLO_POR_DEFECTO, TAMANOS, TINTAS, enHojas, inicialesSugeridas, medidasEtiqueta,
  unidadHoja, unidadPapel, unidadPx,
} from "../domain/sello";
import { loadOpcionesEtiquetas, saveOpcionesEtiquetas } from "../domain/storage";
import { compareText, plural } from "../domain/text";

/**
 * Etiquetas QR para pegar en la primera página de cada libro: al escanearlas
 * se abre su ficha. Arriba se arma el sello de la biblioteca (lo que firma
 * cada etiqueta); abajo, la hoja que se va juntando para imprimir de una vez.
 */
export default function EtiquetasView() {
  const navigate = useNavigate();
  const sello = useGetSelloQuery();
  const etiquetas = useGetEtiquetasQuery();
  const libros = useGetLibrosQuery();
  const bibliotecas = useGetBibliotecasQuery();
  // Acá y no en el formulario: al guardar, el formulario se rearma con lo guardado
  const [aviso, setAviso] = useState(null);

  const consultas = [sello, etiquetas, libros, bibliotecas];
  if (consultas.some((q) => q.isLoading)) return <Loading />;
  const fallida = consultas.find((q) => q.isError);
  if (fallida) return <ErrorState error={toApiError(fallida.error)} onRetry={fallida.refetch} />;

  return (
    <Stack spacing={3}>
      <Box>
        <Button startIcon={<ArrowBackIcon />} onClick={() => (window.history.length > 1 ? navigate(-1) : navigate("/"))} sx={{ ml: -1.5 }}>
          Volver
        </Button>
      </Box>
      <Box sx={entrada(0)}>
        <Typography variant="h1">Etiquetas QR</Typography>
        <Typography color="text.secondary" sx={{ mt: 0.5, maxWidth: 680 }}>
          El sello de tu biblioteca para pegar en la primera página de cada libro. Al escanearlo con el celular se abre su ficha: dónde va, quién lo tiene y su historia.
        </Typography>
      </Box>
      <Grid container spacing={3}>
        <Grid size={{ xs: 12, md: 5 }} sx={entrada(1)}>
          {/* key: si el sello cambia desde otro dispositivo, el formulario arranca de nuevo con lo guardado */}
          <SelloForm
            key={JSON.stringify(sello.data)} guardado={sello.data ?? SELLO_POR_DEFECTO} libroMuestra={libros.data[0]}
            onGuardado={() => setAviso("Sello guardado: lo usan todas las etiquetas")}
          />
        </Grid>
        <Grid size={{ xs: 12, md: 7 }} sx={entrada(2)}>
          <HojaPanel sello={sello.data ?? SELLO_POR_DEFECTO} etiquetas={etiquetas.data} libros={libros.data} bibliotecas={bibliotecas.data} />
        </Grid>
      </Grid>
      <Snackbar open={Boolean(aviso)} autoHideDuration={5000} onClose={() => setAviso(null)} anchorOrigin={{ vertical: "bottom", horizontal: "center" }} sx={{ bottom: { xs: 88, md: 24 } }}>
        <Alert severity="success" variant="filled" onClose={() => setAviso(null)}>{aviso}</Alert>
      </Snackbar>
    </Stack>
  );
}

// ── El sello ─────────────────────────────────────────────────────────────────

function SelloForm({ guardado, libroMuestra, onGuardado }) {
  const [form, setForm] = useState(() => ({
    nombre: guardado.nombre ?? "",
    lema: guardado.lema ?? "",
    logo: guardado.logo ?? "libro-abierto",
    iniciales: guardado.iniciales ?? inicialesSugeridas(guardado.nombre),
    tinta: guardado.tinta ?? "tinta",
    direccion: guardado.direccion ?? "",
  }));
  const [guardar, estado] = useGuardarSelloMutation();
  const error = estado.isError ? toApiError(estado.error) : null;
  const campo = (k) => error?.fieldErrors?.[k];

  const cuerpo = {
    nombre: form.nombre.trim(),
    lema: form.lema.trim() || null,
    logo: form.logo,
    iniciales: form.logo === "iniciales" ? form.iniciales.trim().toUpperCase() || null : null,
    tinta: form.tinta,
    direccion: form.direccion.trim() || null,
  };
  const cambios = ["nombre", "lema", "logo", "iniciales", "tinta", "direccion"].some((k) => (cuerpo[k] ?? null) !== (guardado[k] ?? null));
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  const base = direccionBase({ direccion: cuerpo.direccion });
  const local = esDireccionLocal(base);
  const muestra = { ...cuerpo, lema: cuerpo.lema ?? "" };
  const m = medidasEtiqueta("mediana", "a4");

  const enviar = async (e) => {
    e.preventDefault();
    try {
      await guardar(cuerpo).unwrap();
      onGuardado();
    } catch {
      // el error se muestra en el formulario
    }
  };

  return (
    <Paper component="form" noValidate onSubmit={enviar} variant="outlined" aria-labelledby="sello-titulo" sx={{ p: { xs: 2, sm: 3 }, borderRadius: 3 }}>
      <Typography id="sello-titulo" variant="h3" component="h2">El sello de tu biblioteca</Typography>
      <Typography color="text.secondary" sx={{ mt: 0.5 }}>Lo que firma cada etiqueta. Es el mismo para toda la casa.</Typography>

      <Box sx={{ display: "flex", justifyContent: "center", my: 2.5, p: 2, borderRadius: 2, bgcolor: "madera.fondo" }}>
        <Box sx={{ boxShadow: "0 10px 24px -14px rgba(0,0,0,.55)", transform: "rotate(-1.5deg)" }}>
          <Etiqueta libro={libroMuestra} url={urlEtiqueta(base, libroMuestra?.idLibro ?? 1)} sello={muestra} m={m} u={unidadPx(5.2)} />
        </Box>
      </Box>
      {libroMuestra && !local && (
        <Typography variant="body2" color="text.secondary" sx={{ textAlign: "center", mt: -1, mb: 2 }}>
          Probalo: apuntá la cámara del celular a este QR y se abre «{libroMuestra.titulo}».
        </Typography>
      )}

      <Stack spacing={2.5}>
        <TextField
          label="Nombre de la biblioteca" value={form.nombre} onChange={set("nombre")} required
          error={Boolean(campo("nombre"))} helperText={campo("nombre") ?? "Va debajo del QR. Por ejemplo: Biblioteca de los Pérez"}
          slotProps={{ htmlInput: { maxLength: 60 } }}
        />
        <TextField
          label="Lema" value={form.lema} onChange={set("lema")}
          error={Boolean(campo("lema"))} helperText={campo("lema") ?? "Arriba del QR, en versalitas: Ex libris, De la biblioteca de…"}
          slotProps={{ htmlInput: { maxLength: 30 } }}
        />

        <Box>
          <Typography id="sello-logo" fontWeight={700} sx={{ mb: 0.5 }}>Logo del centro</Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
            Va chico a propósito: así el QR se sigue leyendo aunque la etiqueta se gaste.
          </Typography>
          <ToggleButtonGroup
            exclusive value={form.logo} onChange={(_, v) => v && setForm((f) => ({ ...f, logo: v }))} aria-labelledby="sello-logo"
            sx={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(52px, 1fr))", gap: 0.75,
              "& .MuiToggleButton-root": { border: "1px solid", borderColor: "divider", borderRadius: "10px !important", m: "0 !important", minHeight: 52, color: "text.primary" },
              "& .Mui-selected": { borderColor: "primary.main !important", boxShadow: (t) => `inset 0 0 0 1px ${t.vars.palette.primary.main}` },
            }}
          >
            {LOGOS.map((l) => (
              <ToggleButton key={l.id} value={l.id} aria-label={l.nombre}>
                <Tooltip title={l.nombre}><Box component="span" sx={{ display: "grid" }}><LogoMuestra logo={l} iniciales={form.iniciales} /></Box></Tooltip>
              </ToggleButton>
            ))}
          </ToggleButtonGroup>
        </Box>
        <Collapse in={form.logo === "iniciales"} unmountOnExit>
          <TextField
            label="Iniciales" value={form.iniciales} onChange={(e) => setForm((f) => ({ ...f, iniciales: e.target.value.replace(/[^\p{L}]/gu, "").slice(0, 3) }))}
            error={Boolean(campo("iniciales"))} helperText={campo("iniciales") ?? "De 1 a 3 letras"}
            sx={{ maxWidth: 200 }}
          />
        </Collapse>

        <Box>
          <Typography id="sello-tinta" fontWeight={700} sx={{ mb: 1 }}>Tinta</Typography>
          <ToggleButtonGroup
            exclusive value={form.tinta} onChange={(_, v) => v && setForm((f) => ({ ...f, tinta: v }))} aria-labelledby="sello-tinta"
            sx={{ flexWrap: "wrap", gap: 1, "& .MuiToggleButton-root": { border: "none", borderRadius: "999px !important", p: 0.5, m: "0 !important", minWidth: 44, minHeight: 44 } }}
          >
            {TINTAS.map((t) => (
              <ToggleButton key={t.id} value={t.id} aria-label={t.nombre}>
                <Tooltip title={t.nombre}>
                  <Box component="span" sx={{
                    width: 32, height: 32, borderRadius: "50%", bgcolor: t.color, display: "block",
                    boxShadow: form.tinta === t.id ? (th) => `0 0 0 3px ${th.vars.palette.background.paper}, 0 0 0 5px ${th.vars.palette.primary.main}` : "0 0 0 1px rgba(127,127,127,.4)",
                  }} />
                </Tooltip>
              </ToggleButton>
            ))}
          </ToggleButtonGroup>
          <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>Solo tonos oscuros: el QR se lee por contraste con el papel blanco.</Typography>
        </Box>

        <Divider />

        <TextField
          label="Dirección que abre el QR" value={form.direccion} onChange={set("direccion")} placeholder={window.location.origin}
          error={Boolean(campo("direccion"))}
          helperText={campo("direccion") ?? `La que usan desde el celular para entrar a la app. Vacía: ${window.location.origin}`}
          slotProps={{ htmlInput: { inputMode: "url", autoCapitalize: "none", autoCorrect: "off", spellCheck: false, maxLength: 200 } }}
        />
        {local ? (
          <Alert severity="warning">
            Con esta dirección ({base}) el QR solo abre en esta misma compu. Escribí la que usan desde el celular, por ejemplo <b>http://192.168.0.20:8080</b> (la IP de la compu donde corre la biblioteca).
          </Alert>
        ) : (
          <Alert severity="info" icon={false}>
            La dirección queda impresa: si la IP de la compu cambia, los QR pegados dejan de abrir. Conviene reservarle una IP fija en el router.
          </Alert>
        )}

        {error && !error.fieldErrors && <Alert severity="error">{error.message}</Alert>}
        <Box sx={{ display: "flex", gap: 1, flexWrap: "wrap" }}>
          <Button type="submit" variant="contained" disabled={!cambios || estado.isLoading || !cuerpo.nombre}>
            {estado.isLoading ? "Guardando…" : "Guardar sello"}
          </Button>
        </Box>
      </Stack>
    </Paper>
  );
}

function LogoMuestra({ logo, iniciales }) {
  if (logo.id === "iniciales") {
    return (
      <Box component="span" sx={{ width: 28, height: 28, borderRadius: "50%", border: "2px solid currentColor", display: "grid", placeItems: "center", fontFamily: (t) => t.typography.h1.fontFamily, fontWeight: 700, fontSize: (iniciales || "B").length > 1 ? 11 : 15 }}>
        {(iniciales || "B").slice(0, 3).toUpperCase()}
      </Box>
    );
  }
  return (
    <svg viewBox="0 0 24 24" width={28} height={28} aria-hidden>
      {logo.d.map((p, i) => <path key={i} d={p} fill="currentColor" fillRule={logo.evenodd ? "evenodd" : "nonzero"} />)}
    </svg>
  );
}

// ── La hoja para imprimir ────────────────────────────────────────────────────

function HojaPanel({ sello, etiquetas, libros, bibliotecas }) {
  const [opciones, setOpciones] = useState(() => ({ tamano: "mediana", papel: "a4", conTitulo: true, ...loadOpcionesEtiquetas() }));
  useEffect(() => saveOpcionesEtiquetas(opciones), [opciones]);
  const [agregar, agregarEstado] = useAgregarAHojaMutation();
  const [quitar] = useQuitarDeHojaMutation();
  const [marcar, marcarEstado] = useMarcarImpresasMutation();
  const [confirmar, setConfirmar] = useState(false);
  const [menuBib, setMenuBib] = useState(null);
  const [verLista, setVerLista] = useState(false);
  const [aviso, setAviso] = useState(null);
  const [error, setError] = useState(null);
  const [buscado, setBuscado] = useState(null);

  const porId = useMemo(() => new Map(libros.map((l) => [l.idLibro, l])), [libros]);
  const estado = useMemo(() => new Map(etiquetas.map((e) => [e.idLibro, e])), [etiquetas]);
  const enHoja = useMemo(() => etiquetas.filter((e) => e.enHoja && porId.has(e.idLibro)).map((e) => porId.get(e.idLibro)), [etiquetas, porId]);
  const sinEtiqueta = useMemo(() => libros.filter((l) => !estado.get(l.idLibro)?.impresa && !estado.get(l.idLibro)?.enHoja)
    .sort((a, b) => compareText(a.titulo, b.titulo)), [libros, estado]);
  const disponibles = useMemo(() => libros.filter((l) => !estado.get(l.idLibro)?.enHoja).sort((a, b) => compareText(a.titulo, b.titulo)), [libros, estado]);

  const m = medidasEtiqueta(opciones.tamano, opciones.papel, opciones.conTitulo);
  const hojas = enHojas(enHoja, m.porHoja);
  const base = direccionBase(sello);
  const local = esDireccionLocal(base);
  const opcion = (k) => (_, v) => v != null && setOpciones((o) => ({ ...o, [k]: v }));

  const sumar = async (lista, texto) => {
    setError(null);
    if (!lista.length) return;
    try {
      await agregar(lista.map((l) => l.idLibro)).unwrap();
      setAviso(texto ?? `${plural(lista.length, "etiqueta agregada", "etiquetas agregadas")} a la hoja`);
    } catch (e) {
      setError(toApiError(e));
    }
  };

  const imprimir = async () => {
    // Las fuentes del sello tienen que estar cargadas antes de mandar a imprimir
    await document.fonts?.ready;
    window.print();
  };

  const marcarTodas = async () => {
    try {
      await marcar(enHoja.map((l) => l.idLibro)).unwrap();
      setConfirmar(false);
      setAviso(`Listo: ${plural(enHoja.length, "etiqueta marcada", "etiquetas marcadas")} como impresa${enHoja.length === 1 ? "" : "s"}`);
    } catch {
      // el error se muestra en el diálogo
    }
  };

  return (
    <Paper variant="outlined" component="section" aria-labelledby="hoja-titulo" sx={{ p: { xs: 2, sm: 3 }, borderRadius: 3 }}>
      <Box sx={{ display: "flex", alignItems: "baseline", justifyContent: "space-between", gap: 2, flexWrap: "wrap" }}>
        <Typography id="hoja-titulo" variant="h3" component="h2">Hoja para imprimir</Typography>
        <Typography color="text.secondary" aria-live="polite">
          {enHoja.length
            ? `${plural(enHoja.length, "etiqueta")} · ${plural(hojas.length, "hoja")} ${m.papel.nombre}`
            : "Vacía"}
        </Typography>
      </Box>
      <Typography color="text.secondary" sx={{ mt: 0.5 }}>
        Juntá las etiquetas de varios libros y imprimilas juntas: entran {m.porHoja} por hoja ({m.columnas} × {m.filas}).
      </Typography>

      <Stack direction={{ xs: "column", sm: "row" }} spacing={2} sx={{ mt: 2 }} useFlexGap flexWrap="wrap">
        <Box>
          <Typography id="hoja-tamano" variant="body2" fontWeight={700} sx={{ mb: 0.5 }}>Tamaño del QR</Typography>
          <ToggleButtonGroup exclusive size="small" value={opciones.tamano} onChange={opcion("tamano")} aria-labelledby="hoja-tamano">
            {TAMANOS.map((t) => <ToggleButton key={t.id} value={t.id} sx={{ px: 1.5, minHeight: 40 }}>{t.nombre} · {String(t.qr / 10).replace(".", ",")} cm</ToggleButton>)}
          </ToggleButtonGroup>
        </Box>
        <Box>
          <Typography id="hoja-papel" variant="body2" fontWeight={700} sx={{ mb: 0.5 }}>Papel</Typography>
          <ToggleButtonGroup exclusive size="small" value={opciones.papel} onChange={opcion("papel")} aria-labelledby="hoja-papel">
            {PAPELES.map((p) => <ToggleButton key={p.id} value={p.id} sx={{ px: 1.5, minHeight: 40 }}>{p.nombre}</ToggleButton>)}
          </ToggleButtonGroup>
        </Box>
      </Stack>
      <FormControlLabel
        sx={{ mt: 1 }}
        control={<Checkbox checked={opciones.conTitulo} onChange={(e) => setOpciones((o) => ({ ...o, conTitulo: e.target.checked }))} />}
        label="Con el título del libro (para saber dónde va cada una)"
      />

      {local && enHoja.length > 0 && (
        <Alert severity="warning" sx={{ mt: 2 }}>
          Los QR abren {base}, que desde el celular no funciona. Poné la dirección de la compu en el sello antes de imprimir.
        </Alert>
      )}

      <Typography variant="body2" fontWeight={700} sx={{ mt: 3, mb: 1 }}>Agregar a la hoja</Typography>
      <Stack direction={{ xs: "column", sm: "row" }} spacing={1} useFlexGap flexWrap="wrap">
        <Button variant="outlined" startIcon={<PlaylistAddIcon />} disabled={!sinEtiqueta.length || agregarEstado.isLoading}
          onClick={() => sumar(sinEtiqueta)}>
          Los que no tienen etiqueta ({sinEtiqueta.length})
        </Button>
        <Button variant="outlined" startIcon={<ShelvesIcon />} endIcon={<ExpandMoreIcon />} disabled={!bibliotecas.length}
          onClick={(e) => setMenuBib(e.currentTarget)} aria-haspopup="menu">
          Los de una biblioteca
        </Button>
        <Menu anchorEl={menuBib} open={Boolean(menuBib)} onClose={() => setMenuBib(null)}>
          {bibliotecas.map((b) => {
            const faltan = disponibles.filter((l) => l.ubicacion?.idBiblioteca === b.idBiblioteca);
            return (
              <MenuItem key={b.idBiblioteca} disabled={!faltan.length}
                onClick={() => { setMenuBib(null); sumar(faltan, `${plural(faltan.length, "etiqueta")} de ${b.nombre} en la hoja`); }}>
                {b.nombre} <Typography component="span" color="text.secondary" sx={{ ml: 1 }}>({faltan.length})</Typography>
              </MenuItem>
            );
          })}
        </Menu>
      </Stack>
      <Autocomplete
        sx={{ mt: 1.5 }}
        options={disponibles} value={buscado}
        onChange={(_, l) => { if (l) { sumar([l], `«${l.titulo}» en la hoja`); setBuscado(null); } }}
        getOptionLabel={(l) => l.titulo} isOptionEqualToValue={(a, b) => a.idLibro === b.idLibro}
        renderOption={({ key, ...props }, l) => (
          <li key={key} {...props}>
            <Box sx={{ minWidth: 0 }}>
              <Typography noWrap>{l.titulo}</Typography>
              <Typography variant="body2" color="text.secondary" noWrap>{autoresTexto(l)}{estado.get(l.idLibro)?.impresa ? " · ya tiene etiqueta" : ""}</Typography>
            </Box>
          </li>
        )}
        noOptionsText="No hay más libros para agregar"
        renderInput={(params) => <TextField {...params} label="Buscar un libro para agregar" />}
      />
      {error && <Alert severity="error" sx={{ mt: 2 }} onClose={() => setError(null)}>{error.message}</Alert>}

      <Divider sx={{ my: 3 }} />

      {enHoja.length === 0 ? (
        <EmptyState icon={<QrCode2Icon />} title="La hoja está vacía">
          Sumá libros con los botones de arriba, o desde la ficha de cada libro con «Etiqueta QR».
        </EmptyState>
      ) : (
        <>
          <Alert severity="info" sx={{ mb: 2 }}>
            Al imprimir elegí <b>tamaño real (escala 100 %)</b>, no «Ajustar a la página». Antes de pegar todas, probá escanear una con el celular.
          </Alert>
          <Stack direction={{ xs: "column", sm: "row" }} spacing={1} useFlexGap flexWrap="wrap">
            <Button variant="contained" startIcon={<PrintOutlinedIcon />} onClick={imprimir}>
              Imprimir {plural(hojas.length, "hoja")}
            </Button>
            <Button variant="outlined" startIcon={<DoneAllIcon />} onClick={() => setConfirmar(true)}>
              Ya las imprimí
            </Button>
          </Stack>

          <Box sx={{ mt: 2.5, display: "grid", gap: 2, gridTemplateColumns: { xs: "minmax(0, 1fr)", sm: "repeat(2, minmax(0, 1fr))" } }}>
            {hojas.map((items, i) => (
              <Box key={i} sx={{ containerType: "inline-size" }} role="group" aria-label={`Vista previa de la hoja ${i + 1} de ${hojas.length}`}>
                <HojaEtiquetas
                  items={items} m={m} u={unidadHoja(m.papel.ancho)} sello={sello} base={base} conTitulo={opciones.conTitulo} urlDe={urlEtiqueta}
                  sx={{ borderRadius: 1, boxShadow: "0 1px 2px rgba(0,0,0,.18), 0 10px 26px -18px rgba(0,0,0,.6)" }}
                />
                <Typography variant="body2" color="text.secondary" sx={{ mt: 0.75, textAlign: "center" }}>Hoja {i + 1}</Typography>
              </Box>
            ))}
          </Box>

          <Button sx={{ mt: 2 }} onClick={() => setVerLista((v) => !v)} endIcon={<ExpandMoreIcon sx={{ transform: verLista ? "rotate(180deg)" : "none", transition: "transform .2s" }} />} aria-expanded={verLista}>
            {verLista ? "Ocultar la lista" : `Ver la lista (${enHoja.length})`}
          </Button>
          <Collapse in={verLista} unmountOnExit>
            <Box component="ol" sx={{ m: 0, mt: 1, p: 0, listStyle: "none", display: "grid", gap: 0.5 }}>
              {enHoja.map((l) => (
                <Box component="li" key={l.idLibro} sx={{ display: "flex", alignItems: "center", gap: 1, pl: 1.5, borderRadius: 2, bgcolor: "action.hover" }}>
                  <Box sx={{ width: 28, flexShrink: 0 }}><SelloQr url={urlEtiqueta(base, l.idLibro)} sello={sello} titulo={l.titulo} /></Box>
                  <Typography component={RouterLink} to={`/libros/${l.idLibro}`} noWrap sx={{ flex: 1, minWidth: 0, color: "text.primary" }}>{l.titulo}</Typography>
                  <Tooltip title="Quitar de la hoja">
                    <IconButton aria-label={`Quitar «${l.titulo}» de la hoja`} onClick={() => quitar(l.idLibro)}><CloseIcon /></IconButton>
                  </Tooltip>
                </Box>
              ))}
            </Box>
          </Collapse>

          <Impresion hojas={hojas} m={m} sello={sello} base={base} conTitulo={opciones.conTitulo} />
        </>
      )}

      <ConfirmDialog
        open={confirmar}
        title="¿Ya imprimiste las etiquetas?"
        confirmLabel="Sí, marcarlas como impresas"
        busy={marcarEstado.isLoading}
        error={marcarEstado.isError ? toApiError(marcarEstado.error) : null}
        onConfirm={marcarTodas}
        onClose={() => { setConfirmar(false); marcarEstado.reset(); }}
      >
        Las {plural(enHoja.length, "etiqueta")} salen de la hoja y esos libros dejan de aparecer en «Los que no tienen etiqueta». Si alguna salió mal, la podés volver a agregar desde su ficha.
      </ConfirmDialog>
      <Snackbar open={Boolean(aviso)} autoHideDuration={5000} onClose={() => setAviso(null)} anchorOrigin={{ vertical: "bottom", horizontal: "center" }} sx={{ bottom: { xs: 88, md: 24 } }}>
        <Alert severity="success" variant="filled" onClose={() => setAviso(null)}>{aviso}</Alert>
      </Snackbar>
    </Paper>
  );
}

/**
 * Lo que sale por la impresora: las hojas en milímetros reales, fuera de la
 * app (que se oculta al imprimir). Página sin márgenes del navegador: el
 * margen lo pone cada hoja, y así no se imprimen la URL ni la fecha.
 */
function Impresion({ hojas, m, sello, base, conTitulo }) {
  return (
    <>
      <GlobalStyles styles={{
        "@page": { size: `${m.papel.ancho}mm ${m.papel.alto}mm`, margin: 0 },
        "#impresion-etiquetas": { display: "none" },
        "@media print": {
          "html, body": { background: "#FFFFFF !important", margin: "0 !important", padding: "0 !important" },
          "body > *:not(#impresion-etiquetas)": { display: "none !important" },
          "#impresion-etiquetas": { display: "block !important" },
        },
      }} />
      {createPortal(
        <div id="impresion-etiquetas">
          {hojas.map((items, i) => (
            <HojaEtiquetas key={i} items={items} m={m} u={unidadPapel} sello={sello} base={base} conTitulo={conTitulo} urlDe={urlEtiqueta} ultima={i === hojas.length - 1} />
          ))}
        </div>,
        document.body,
      )}
    </>
  );
}
