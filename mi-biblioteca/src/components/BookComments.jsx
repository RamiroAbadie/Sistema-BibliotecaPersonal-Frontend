import { useState } from "react";
import { useSelector } from "react-redux";
import {
  Alert, Box, Button, Checkbox, Chip, FormControlLabel, IconButton, Paper, Stack, TextField, Tooltip, Typography,
} from "@mui/material";
import EditOutlinedIcon from "@mui/icons-material/EditOutlined";
import DeleteOutlineIcon from "@mui/icons-material/DeleteOutline";
import VisibilityOutlinedIcon from "@mui/icons-material/VisibilityOutlined";
import ConfirmDialog from "./ConfirmDialog";
import ProfileAvatar from "./ProfileAvatar";
import { fundido } from "./motion";
import {
  useBorrarComentarioMutation, useCrearComentarioMutation, useEditarComentarioMutation, useGetComentariosQuery,
} from "../api/api";
import { toApiError } from "../api/errors";
import { useOperacion } from "../api/useOperacion";
import { fechaCompleta, loLeyo } from "../domain/estado";
import { haceCuanto } from "../domain/text";
import { selectPerfil } from "../sesion";

export const MAX_COMENTARIO = 2000;

/**
 * Comentarios del libro para el resto de la casa, por ejemplo para leer antes
 * de arrancarlo. Los que cuentan la trama (spoiler) se muestran tapados,
 * salvo a quien ya lo leyó o al que lo escribió.
 */
export default function BookComments({ libro }) {
  const perfil = useSelector(selectPerfil);
  const comentarios = useGetComentariosQuery(libro.idLibro);
  const lista = comentarios.data ?? [];
  const leido = loLeyo(libro, perfil);
  const lectores = new Set((libro.lectores ?? []).map((l) => l.idUsuario));

  return (
    <Paper variant="outlined" component="section" aria-labelledby="comentarios" sx={{ p: { xs: 2, sm: 3 }, borderRadius: 3 }}>
      <Typography id="comentarios" variant="h3" component="h2">
        Comentarios{lista.length > 0 && <Typography component="span" color="text.secondary"> ({lista.length})</Typography>}
      </Typography>
      <Typography color="text.secondary" sx={{ mt: 0.5 }}>
        Lo que la casa dejó escrito sobre este libro, para leer antes de arrancarlo.
      </Typography>

      {comentarios.isLoading ? (
        <Typography color="text.secondary" sx={{ mt: 2 }}>Cargando…</Typography>
      ) : comentarios.isError ? (
        <Alert severity="error" sx={{ mt: 2 }} action={<Button color="inherit" size="small" onClick={comentarios.refetch}>Reintentar</Button>}>
          {toApiError(comentarios.error).message}
        </Alert>
      ) : lista.length === 0 ? (
        <Typography sx={{ mt: 2 }}>Todavía nadie dejó comentarios.</Typography>
      ) : (
        <Box component="ul" aria-label="Comentarios de la casa" sx={{ listStyle: "none", m: 0, p: 0, mt: 1 }}>
          {lista.map((c) => (
            <Comentario
              key={c.idComentario} comentario={c} idLibro={libro.idLibro}
              mio={c.autor?.idUsuario != null && c.autor.idUsuario === perfil?.idUsuario}
              autorLoLeyo={lectores.has(c.autor?.idUsuario)}
              verSpoilers={leido}
            />
          ))}
        </Box>
      )}

      <NuevoComentario idLibro={libro.idLibro} />
    </Paper>
  );
}

function Comentario({ comentario: c, idLibro, mio, autorLoLeyo, verSpoilers }) {
  const [revelado, setRevelado] = useState(false);
  const [editando, setEditando] = useState(false);
  const [borrando, setBorrando] = useState(false);
  const [editar, editarState] = useEditarComentarioMutation();
  const [borrar, borrarState] = useBorrarComentarioMutation();
  const tapado = c.spoiler && !mio && !verSpoilers && !revelado;
  const nombre = mio ? `${c.autor.nombre} (vos)` : c.autor?.nombre ?? "Alguien";

  const guardar = async ({ texto, spoiler }) => {
    try {
      await editar({ idLibro, idComentario: c.idComentario, texto, spoiler }).unwrap();
    } catch (e) {
      throw toApiError(e);
    }
    setEditando(false);
  };

  return (
    <Box component="li" aria-label={`Comentario de ${c.autor?.nombre ?? "alguien"}`} sx={{
      display: "flex", gap: 1.5, py: 1.75, "&:not(:first-of-type)": { borderTop: "1px solid", borderColor: "divider" }, ...fundido(),
    }}>
      <Box sx={{ pt: 0.25 }}><ProfileAvatar perfil={c.autor} size={34} /></Box>
      <Box sx={{ flex: 1, minWidth: 0 }}>
        <Box sx={{ display: "flex", alignItems: "center", gap: 1, flexWrap: "wrap" }}>
          <Typography component="span" fontWeight={700}>{nombre}</Typography>
          {autorLoLeyo && <Chip size="small" variant="outlined" label="Lo leyó" />}
          {c.spoiler && <Chip size="small" color="secondary" variant="outlined" label="Spoiler" />}
          <Box sx={{ flex: 1 }} />
          {mio && !editando && (
            <Box sx={{ display: "flex", mr: -1 }}>
              <Tooltip title="Editar"><IconButton size="small" aria-label="Editar mi comentario" onClick={() => setEditando(true)}><EditOutlinedIcon fontSize="small" /></IconButton></Tooltip>
              <Tooltip title="Borrar"><IconButton size="small" aria-label="Borrar mi comentario" onClick={() => setBorrando(true)}><DeleteOutlineIcon fontSize="small" /></IconButton></Tooltip>
            </Box>
          )}
        </Box>
        <Typography variant="caption" color="text.secondary" component="time" dateTime={c.fecha} title={fechaCompleta(c.fecha)}>
          {haceCuanto(c.fecha)}{c.editado ? ` · editado ${haceCuanto(c.editado)}` : ""}
        </Typography>

        {editando ? (
          <ComentarioForm
            inicial={c} etiqueta="Tu comentario" boton="Guardar" ocupado={editarState.isLoading}
            onSubmit={guardar} onCancel={() => setEditando(false)}
          />
        ) : tapado ? (
          <Box sx={{ mt: 1, p: 1.5, borderRadius: 2, border: "1px dashed", borderColor: "divider", bgcolor: "background.default" }}>
            <Typography variant="body2" color="text.secondary">Cuenta partes de la trama. Si todavía no lo leíste, quizás prefieras no verlo.</Typography>
            <Button size="small" startIcon={<VisibilityOutlinedIcon />} onClick={() => setRevelado(true)} sx={{ mt: 0.5, ml: -0.5 }}>
              Mostrar igual
            </Button>
          </Box>
        ) : (
          <Typography sx={{ mt: 0.75, whiteSpace: "pre-line", overflowWrap: "anywhere" }}>{c.texto}</Typography>
        )}
      </Box>

      <ConfirmDialog
        open={borrando}
        title="¿Borrar tu comentario?"
        confirmLabel="Borrar"
        danger
        busy={borrarState.isLoading}
        error={borrarState.isError ? toApiError(borrarState.error) : null}
        onConfirm={async () => {
          try {
            await borrar({ idLibro, idComentario: c.idComentario }).unwrap();
            setBorrando(false);
          } catch {
            // el error se muestra en el diálogo
          }
        }}
        onClose={() => { setBorrando(false); borrarState.reset(); }}
      >
        Nadie de la casa lo va a poder leer más.
      </ConfirmDialog>
    </Box>
  );
}

function NuevoComentario({ idLibro }) {
  const [crear, { isLoading }] = useOperacion(useCrearComentarioMutation);
  // Al publicar, el formulario vuelve a empezar vacío
  const [vuelta, setVuelta] = useState(0);
  const publicar = async ({ texto, spoiler }) => {
    const r = await crear({ idLibro, texto, spoiler });
    if (r) setVuelta((v) => v + 1);
  };
  return (
    <Box sx={{ mt: 2, pt: 2, borderTop: "1px solid", borderColor: "divider" }}>
      <ComentarioForm
        key={vuelta} etiqueta="Dejá un comentario para la casa" boton="Publicar" ocupado={isLoading}
        placeholder="¿Qué conviene saber antes de empezarlo? ¿Te gustó?"
        onSubmit={publicar}
      />
    </Box>
  );
}

/** onSubmit({ texto, spoiler }) devuelve una promesa; si rechaza (con un ApiError), el error queda a la vista. */
function ComentarioForm({ inicial, etiqueta, boton, placeholder, ocupado, onSubmit, onCancel }) {
  const [texto, setTexto] = useState(inicial?.texto ?? "");
  const [spoiler, setSpoiler] = useState(inicial?.spoiler ?? false);
  const [error, setError] = useState(null);
  const vacio = texto.trim() === "";
  const largo = texto.length;

  const submit = async (e) => {
    e.preventDefault();
    if (vacio) { setError({ fieldErrors: { texto: "Escribí el comentario" } }); return; }
    setError(null);
    try {
      await onSubmit({ texto, spoiler });
    } catch (err) {
      setError(err);
    }
  };

  const errorTexto = error?.fieldErrors?.texto;
  return (
    <Box component="form" noValidate onSubmit={submit} sx={{ mt: inicial ? 1 : 0 }}>
      <TextField
        label={etiqueta} placeholder={placeholder} value={texto} onChange={(e) => setTexto(e.target.value)}
        multiline minRows={2} maxRows={12} fullWidth
        error={Boolean(errorTexto)}
        helperText={errorTexto ?? (largo > MAX_COMENTARIO - 200 ? `${largo} de ${MAX_COMENTARIO} caracteres` : " ")}
        slotProps={{ htmlInput: { maxLength: MAX_COMENTARIO } }}
      />
      <FormControlLabel
        control={<Checkbox checked={spoiler} onChange={(e) => setSpoiler(e.target.checked)} />}
        label={<><Typography component="span" fontWeight={700}>Cuenta partes de la trama</Typography><Typography component="span" color="text.secondary"> (spoiler)</Typography></>}
        sx={{ mt: -0.5 }}
      />
      <Typography variant="body2" color="text.secondary" sx={{ ml: 4, mt: -0.75, mb: 1 }}>
        Quien todavía no lo leyó lo ve tapado y elige si mostrarlo.
      </Typography>
      {error && !errorTexto && <Alert severity="error" sx={{ mb: 1 }}>{error.message}</Alert>}
      <Stack direction="row" spacing={1}>
        <Button type="submit" variant="contained" disabled={ocupado}>{ocupado ? "Un momento…" : boton}</Button>
        {onCancel && <Button onClick={onCancel} disabled={ocupado}>Cancelar</Button>}
      </Stack>
    </Box>
  );
}


