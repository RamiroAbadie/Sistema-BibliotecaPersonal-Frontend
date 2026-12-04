import { useState } from "react";
import { useSelector } from "react-redux";
import { Alert, Box, Button, Paper, Stack, Typography } from "@mui/material";
import TaskAltIcon from "@mui/icons-material/TaskAlt";
import ProfileAvatar from "./ProfileAvatar";
import { fundido } from "./motion";
import { useDesmarcarLeidoMutation, useMarcarLeidoMutation } from "../api/api";
import { toApiError } from "../api/errors";
import { loLeyo } from "../domain/estado";
import { selectPerfil } from "../sesion";

/**
 * «Quién lo leyó»: los perfiles que lo marcaron como leído (lo ve toda la
 * casa) y el «Ya lo leí» del perfil activo, que se puede deshacer.
 */
export default function BookReaders({ libro, onAviso }) {
  const perfil = useSelector(selectPerfil);
  const [marcar, marcarState] = useMarcarLeidoMutation();
  const [desmarcar, desmarcarState] = useDesmarcarLeidoMutation();
  const [error, setError] = useState(null);
  const lectores = libro.lectores ?? [];
  const yo = loLeyo(libro, perfil);
  const ocupado = marcarState.isLoading || desmarcarState.isLoading;

  const cambiar = async () => {
    setError(null);
    try {
      if (yo) {
        await desmarcar(libro.idLibro).unwrap();
        onAviso?.("Listo: ya no figura entre tus leídos");
      } else {
        await marcar(libro.idLibro).unwrap();
        onAviso?.("Anotado: lo leíste. Lo ve toda la casa");
      }
    } catch (e) {
      setError(toApiError(e));
    }
  };

  return (
    <Paper variant="outlined" component="section" aria-labelledby="lectores" sx={{ p: { xs: 2, sm: 3 }, borderRadius: 3 }}>
      <Typography id="lectores" variant="h3" component="h2">Quién lo leyó</Typography>
      {lectores.length === 0 ? (
        <Typography color="text.secondary" sx={{ mt: 1 }}>Nadie de la casa lo marcó como leído todavía.</Typography>
      ) : (
        <Box component="ul" aria-label="Lo leyeron" sx={{ listStyle: "none", m: 0, p: 0, mt: 1.5, display: "flex", flexWrap: "wrap", gap: 1 }}>
          {lectores.map((l) => (
            <Box
              component="li" key={l.idUsuario ?? l.nombre}
              sx={{ display: "flex", alignItems: "center", gap: 1, pl: 0.5, pr: 1.5, py: 0.5, borderRadius: 99, border: "1px solid", borderColor: "divider", bgcolor: "background.default", ...fundido() }}
            >
              <ProfileAvatar perfil={l} size={28} />
              <Typography component="span" fontWeight={700}>{l.idUsuario === perfil?.idUsuario ? `${l.nombre} (vos)` : l.nombre}</Typography>
            </Box>
          ))}
        </Box>
      )}

      {error && <Alert severity="error" onClose={() => setError(null)} sx={{ mt: 2 }}>{error.message}</Alert>}

      <Stack direction="row" spacing={1} useFlexGap sx={{ mt: 2, alignItems: "center", flexWrap: "wrap" }}>
        {yo ? (
          <>
            <Typography sx={{ display: "flex", alignItems: "center", gap: 0.75, color: "success.main", fontWeight: 700 }}>
              <TaskAltIcon aria-hidden /> Lo leíste
            </Typography>
            <Button onClick={cambiar} disabled={ocupado}>
              {desmarcarState.isLoading ? "Un momento…" : "Quitar de mis leídos"}
            </Button>
          </>
        ) : (
          <Button variant="outlined" startIcon={<TaskAltIcon />} onClick={cambiar} disabled={ocupado}>
            {marcarState.isLoading ? "Un momento…" : "Ya lo leí"}
          </Button>
        )}
      </Stack>
    </Paper>
  );
}
