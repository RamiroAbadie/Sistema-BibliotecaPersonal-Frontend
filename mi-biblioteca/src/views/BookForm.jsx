import { useEffect, useRef } from "react";
import {
  Alert, AlertTitle, Box, Button, Checkbox, FormControlLabel, Link, Paper, Stack, TextField, Typography,
} from "@mui/material";
import AutoAwesomeOutlinedIcon from "@mui/icons-material/AutoAwesomeOutlined";
import EntityField from "../components/EntityField";
import ShelfPicker from "../components/ShelfPicker";
import { errorsFor, firstErrorField } from "../domain/bookForm";

const LABELS = { titulo: "Título", autores: "Autores", editoriales: "Editorial", paginas: "Páginas", generos: "Géneros", ubicacionId: "Ubicación" };
const FIELD_IDS = { titulo: "campo-titulo", autores: "campo-autores", editoriales: "campo-editoriales", paginas: "campo-paginas", generos: "campo-generos", ubicacionId: "campo-ubicacionId" };

/**
 * Formulario único para alta manual, alta desde foto y edición.
 * El padre maneja el guardado; acá solo se edita y se muestran errores.
 */
export default function BookForm({
  form, onChange, errors, showErrors, focusToken, catalogs, saving, apiError, submitLabel = "Guardar libro",
  onSubmit, onCancel, detectados = {}, lastUsedId, onCreateBiblioteca, top, ubicacionBloqueada,
}) {
  const visibles = showErrors ? errors : {};
  const summaryRef = useRef(null);
  const set = (field) => (value) => onChange({ ...form, [field]: value });

  // Tras un intento de guardado con errores, foco en el resumen (lo anuncia el
  // lector de pantalla) y scroll al primer campo con problema.
  useEffect(() => {
    if (!focusToken) return;
    const first = firstErrorField(errors);
    if (!first) return;
    summaryRef.current?.focus();
    document.getElementById(FIELD_IDS[first])?.scrollIntoView({ block: "center" });
  }, [focusToken]); // eslint-disable-line react-hooks/exhaustive-deps

  const resumen = summarize(visibles);
  const ayudaPaginas = detectados.paginas === "internet"
    ? "Buscada en internet: revisala, puede variar según la edición."
    : detectados.paginas ? "Leído de la foto: revisalo." : null;

  return (
    <Box component="form" noValidate onSubmit={(e) => { e.preventDefault(); onSubmit(); }} aria-busy={saving}>
      <Stack spacing={3}>
        {top}

        {(resumen.length > 0 || apiError) && (
          <Alert severity="error" ref={summaryRef} tabIndex={-1} role="alert">
            <AlertTitle>{apiError && !resumen.length ? "No se pudo guardar" : "Revisá estos datos antes de guardar"}</AlertTitle>
            {apiError && <Typography variant="body2" sx={{ mb: resumen.length ? 1 : 0 }}>{apiError.message} Tus datos siguen acá: podés corregir y volver a intentar.</Typography>}
            {resumen.length > 0 && (
              <Box component="ul" sx={{ m: 0, pl: 2.5 }}>
                {resumen.map(({ campo, mensaje }) => (
                  <li key={campo + mensaje}>
                    <Link
                      href={`#${FIELD_IDS[campo]}`} color="inherit"
                      onClick={(e) => { e.preventDefault(); focusField(campo); }}
                    >
                      {LABELS[campo]}
                    </Link>: {mensaje}
                  </li>
                ))}
              </Box>
            )}
          </Alert>
        )}

        <Section titulo="Datos del libro">
          <TextField
            id={FIELD_IDS.titulo}
            label="Título"
            value={form.titulo}
            onChange={(e) => set("titulo")(e.target.value)}
            required
            disabled={saving}
            error={Boolean(visibles.titulo)}
            helperText={visibles.titulo ?? (detectados.titulo ? "Leído de la foto: revisalo." : null)}
            slotProps={{ htmlInput: { maxLength: 300, autoCapitalize: "sentences" } }}
          />
          <Box>
            <EntityField
              entity="autores" id={FIELD_IDS.autores} items={form.autores} onChange={set("autores")}
              catalog={catalogs.autores} paises={catalogs.paises} errors={errorsFor(visibles, "autores")}
              disabled={saving || form.sinAutor}
            />
            <SinAutor
              checked={Boolean(form.sinAutor)}
              disabled={saving}
              detectadoIa={detectados.sinAutor}
              // Marcarlo quita los autores elegidos: un libro sin autor no tiene ninguno
              onChange={(sinAutor) => onChange({ ...form, sinAutor, autores: sinAutor ? [] : form.autores })}
            />
          </Box>
          <EntityField
            entity="editoriales" id={FIELD_IDS.editoriales} items={form.editoriales} onChange={set("editoriales")}
            catalog={catalogs.editoriales} paises={catalogs.paises} errors={errorsFor(visibles, "editoriales")} disabled={saving}
          />
          <TextField
            id={FIELD_IDS.paginas}
            label="Páginas"
            value={form.paginas}
            onChange={(e) => set("paginas")(e.target.value.replace(/[^\d]/g, ""))}
            required
            disabled={saving}
            error={Boolean(visibles.paginas)}
            helperText={visibles.paginas ?? ayudaPaginas}
            slotProps={{ htmlInput: { inputMode: "numeric", pattern: "[0-9]*", maxLength: 5 } }}
            sx={{ maxWidth: { sm: 220 } }}
          />
        </Section>

        <Section titulo="Géneros">
          <EntityField
            entity="generos" id={FIELD_IDS.generos} items={form.generos} onChange={set("generos")}
            catalog={catalogs.generos} paises={[]} errors={errorsFor(visibles, "generos")} disabled={saving}
          />
        </Section>

        <Section titulo="¿Dónde va?" subtitulo={ubicacionBloqueada ? null : "Elegí la biblioteca y el estante donde vas a guardar el libro."}>
          {ubicacionBloqueada ? (
            <Alert severity="info" id={FIELD_IDS.ubicacionId} tabIndex={-1}>{ubicacionBloqueada}</Alert>
          ) : (
          <ShelfPicker
            id={FIELD_IDS.ubicacionId}
            bibliotecas={catalogs.bibliotecas}
            value={form.ubicacionId}
            onChange={set("ubicacionId")}
            error={visibles.ubicacionId}
            lastUsedId={lastUsedId}
            onCreateBiblioteca={onCreateBiblioteca}
          />
          )}
        </Section>

        {/* Barra de acciones: fija abajo en el celular, al alcance del pulgar */}
        <Paper
          elevation={0}
          sx={{
            position: { xs: "sticky", md: "static" }, bottom: 0, zIndex: 10,
            mx: { xs: -2, sm: -3, md: 0 }, px: { xs: 2, sm: 3, md: 0 }, py: 1.5,
            pb: { xs: "calc(12px + env(safe-area-inset-bottom))", md: 1.5 },
            borderTop: { xs: "1px solid", md: "none" }, borderColor: "divider",
            bgcolor: { xs: "background.paper", md: "transparent" },
            display: "flex", gap: 1.5, justifyContent: { md: "flex-start" }, flexDirection: { xs: "row-reverse", md: "row" },
          }}
        >
          <Button type="submit" variant="contained" size="large" disabled={saving} sx={{ flex: { xs: 1, md: "0 0 auto" }, minWidth: 180 }}>
            {saving ? "Guardando…" : submitLabel}
          </Button>
          <Button size="large" onClick={onCancel} disabled={saving} sx={{ flex: { xs: "0 0 auto" } }}>Cancelar</Button>
        </Paper>
      </Stack>
    </Box>
  );
}

function SinAutor({ checked, disabled, detectadoIa, onChange }) {
  return (
    <Box sx={{ mt: 0.5 }}>
      <FormControlLabel
        control={<Checkbox checked={checked} disabled={disabled} onChange={(e) => onChange(e.target.checked)} />}
        label={
          <span>
            Sin autor
            <Typography component="span" variant="body2" color="text.secondary" sx={{ display: "block" }}>
              Anónimo, institucional (una constitución, una ley) u obra colectiva (una enciclopedia)
            </Typography>
          </span>
        }
        sx={{ alignItems: "flex-start", "& .MuiCheckbox-root": { mt: -0.75 } }}
      />
      {checked && detectadoIa && (
        <Typography variant="body2" color="text.secondary" sx={{ display: "flex", alignItems: "center", gap: 0.5, ml: 4 }}>
          <AutoAwesomeOutlinedIcon fontSize="small" aria-hidden />
          La IA lo identificó como un libro sin autor: revisalo.
        </Typography>
      )}
    </Box>
  );
}

function Section({ titulo, subtitulo, children }) {
  return (
    <Box component="fieldset" sx={{ border: 0, m: 0, p: 0, minWidth: 0 }}>
      <Typography component="legend" variant="h3" sx={{ mb: subtitulo ? 0.5 : 2, p: 0 }}>{titulo}</Typography>
      {subtitulo && <Typography color="text.secondary" sx={{ mb: 2 }}>{subtitulo}</Typography>}
      <Stack spacing={2.5}>{children}</Stack>
    </Box>
  );
}

function focusField(campo) {
  const root = document.getElementById(FIELD_IDS[campo]);
  if (!root) return;
  root.scrollIntoView({ block: "center" });
  const focusable = root.matches("input, textarea, [tabindex]") ? root : root.querySelector("input, textarea, button, [tabindex]");
  focusable?.focus({ preventScroll: true });
}

/** Un mensaje por campo, en el orden de la pantalla. */
function summarize(errors) {
  const out = [];
  for (const campo of Object.keys(LABELS)) {
    const propios = Object.entries(errors).filter(([k]) => k === campo || k.startsWith(`${campo}[`));
    if (!propios.length) continue;
    const general = errors[campo];
    if (general) out.push({ campo, mensaje: general });
    else {
      const extra = propios.length > 1 ? ` (y ${propios.length - 1} más)` : "";
      out.push({ campo, mensaje: propios[0][1] + extra });
    }
  }
  return out;
}

