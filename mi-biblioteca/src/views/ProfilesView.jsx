import { useEffect, useRef } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useNavigate, useSearchParams } from "react-router-dom";
import { Alert, Box, Button, ButtonBase, CircularProgress, Stack, Typography } from "@mui/material";
import { useGetPerfilesQuery } from "../api/api";
import { toApiError } from "../api/errors";
import { entrarComo } from "../api/perfil";
import LibraryBackdrop from "../components/LibraryBackdrop";
import ProfileAvatar from "../components/ProfileAvatar";
import { destinoSeguro } from "../domain/navegacion";
import { selectAvisoSesion, selectPerfil } from "../sesion";
import { keyframes } from "@emotion/react";
import { EASE, EASE_REBOTE, entrada } from "../components/motion";

// Cada perfil «cae» sobre el estante, uno detrás de otro
const caerKf = keyframes`
  0%   { opacity: 0; transform: translateY(-34px) rotate(-5deg); }
  60%  { opacity: 1; transform: translateY(4px) rotate(1deg); }
  100% { opacity: 1; transform: none; }
`;

/**
 * «¿Quién está usando la biblioteca?». Lo primero que se ve al abrir la app.
 * Elegir un perfil abre el catálogo compartido (o el enlace que se había
 * abierto, si se llegó con uno directo a un libro o estante).
 */
export default function ProfilesView() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const actual = useSelector(selectPerfil);
  const aviso = useSelector(selectAvisoSesion);
  const perfiles = useGetPerfilesQuery();
  const titulo = useRef(null);
  const volver = destinoSeguro(params.get("volver"));

  useEffect(() => {
    document.title = "¿Quién está usando la biblioteca? · Mi Biblioteca";
    titulo.current?.focus({ preventScroll: true });
  }, []);

  const elegir = (p) => {
    dispatch(entrarComo(p));
    navigate(volver, { replace: true });
  };

  return (
    <Box component="main" sx={{ position: "relative", minHeight: "100dvh", display: "flex", flexDirection: "column", alignItems: "center", px: 2, py: { xs: 4, md: 6 }, pt: "max(32px, env(safe-area-inset-top))" }}>
      <LibraryBackdrop />
      <Stack spacing={{ xs: 3, md: 4 }} alignItems="center" sx={{ position: "relative", zIndex: 1, width: "100%", maxWidth: 900, my: "auto" }}>
        <Box sx={{ display: "flex", alignItems: "center", gap: 1, ...entrada(0) }}>
          <Box component="img" src="/favicon.svg" alt="" sx={{ width: 32, height: 32 }} />
          <Typography sx={{ fontFamily: (t) => t.typography.h1.fontFamily, fontWeight: 650, fontSize: "1.2rem" }}>Mi Biblioteca</Typography>
        </Box>
        <Typography
          ref={titulo} tabIndex={-1} variant="h1"
          sx={{ textAlign: "center", fontSize: { xs: "2rem", md: "2.8rem" }, outline: "none", textWrap: "balance", ...entrada(1, 0.5) }}
        >
          ¿Quién está usando la biblioteca?
        </Typography>

        {aviso && <Alert severity="warning" sx={{ maxWidth: 560, ...entrada(1) }}>{aviso}</Alert>}

        {perfiles.isLoading ? (
          <Box role="status" sx={{ display: "flex", gap: 2, alignItems: "center", py: 6 }}>
            <CircularProgress size={28} aria-hidden /> <Typography>Cargando perfiles…</Typography>
          </Box>
        ) : perfiles.isError ? (
          <Alert severity="error" action={<Button color="inherit" onClick={perfiles.refetch}>Reintentar</Button>} sx={{ maxWidth: 560 }}>
            {toApiError(perfiles.error).message}
          </Alert>
        ) : perfiles.data.length === 0 ? (
          <SinPerfiles />
        ) : (
          <Box component="ul" aria-label="Perfiles" sx={{
            listStyle: "none", m: 0, p: 0, display: "grid", gap: { xs: 2.5, md: 4 }, justifyContent: "center",
            gridTemplateColumns: { xs: "repeat(2, minmax(120px, 160px))", sm: "repeat(auto-fit, minmax(140px, 170px))" },
            width: "100%",
          }}>
            {perfiles.data.map((p, i) => (
              <Box component="li" key={p.idUsuario} sx={{ animation: `${caerKf} .6s ${EASE} both`, animationDelay: `${180 + i * 90}ms` }}>
                <ButtonBase
                  focusRipple
                  onClick={() => elegir(p)}
                  aria-label={actual?.idUsuario === p.idUsuario ? `${p.nombre} (perfil actual)` : p.nombre}
                  sx={{
                    width: "100%", display: "flex", flexDirection: "column", gap: 1.5, p: 1.5, borderRadius: 3,
                    transition: "transform .18s ease, background-color .18s ease",
                    "& .tapa": { transition: `transform .35s ${EASE_REBOTE}, filter .25s`, transformOrigin: "50% 100%" },
                    "& .nombre": { transition: `transform .3s ${EASE}` },
                    "&:hover, &.Mui-focusVisible": { bgcolor: "color-mix(in srgb, var(--mui-palette-background-paper) 70%, transparent)" },
                    // como sacar un libro del estante: se levanta y se inclina; el reflejo cruza la tapa
                    "&:hover .tapa, &.Mui-focusVisible .tapa": { transform: "translateY(-10px) rotate(-3deg) scale(1.04)" },
                    "&:hover .brillo, &.Mui-focusVisible .brillo": { backgroundPosition: "-30% 0" },
                    "&:hover .nombre, &.Mui-focusVisible .nombre": { transform: "translateY(-3px)" },
                    "&:active .tapa": { transform: "translateY(-2px) scale(.95)", transitionDuration: ".1s" },
                    "&.Mui-focusVisible": { outline: "3px solid var(--mui-palette-primary-main)", outlineOffset: 2 },
                  }}
                >
                  <Box className="tapa"><ProfileAvatar perfil={p} variant="tapa" size={112} /></Box>
                  <Typography className="nombre" component="span" sx={{ fontSize: "1.2rem", fontWeight: 700, textAlign: "center", wordBreak: "break-word", lineHeight: 1.2 }}>
                    {p.nombre}
                  </Typography>
                  {actual?.idUsuario === p.idUsuario && (
                    <Typography component="span" variant="caption" color="text.secondary" sx={{ mt: -1 }}>Perfil actual</Typography>
                  )}
                </ButtonBase>
              </Box>
            ))}
          </Box>
        )}

        {perfiles.isSuccess && perfiles.data.length > 0 && (
          <Typography variant="body2" color="text.secondary" sx={{ textAlign: "center", maxWidth: 520, ...entrada(6) }}>
            Sin contraseñas: el perfil sirve para que todos sepan quién sacó, movió o devolvió cada libro.
          </Typography>
        )}
      </Stack>
    </Box>
  );
}

/** Instalación sin perfiles: cómo cargarlos (no hay registro desde la app). */
function SinPerfiles() {
  return (
    <Box sx={{ ...entrada(2), maxWidth: 600, p: { xs: 2.5, md: 3 }, borderRadius: 3, bgcolor: "background.paper", border: "1px solid", borderColor: "divider" }}>
      <Typography variant="h3" component="h2">Todavía no hay perfiles</Typography>
      <Typography sx={{ mt: 1 }}>
        Los perfiles de la casa se cargan desde la configuración de la instalación, no desde la app. En la compu donde corre la biblioteca:
      </Typography>
      <Box component="ol" sx={{ pl: 2.5, my: 1.5, "& li": { mb: 1 } }}>
        <li>
          Abrí el archivo <Box component="code" sx={codigo}>.env</Box> del repo del backend y agregá los nombres separados por comas, en el orden en que querés verlos:
          <Box component="pre" sx={{ ...codigo, display: "block", mt: 1, p: 1.5, whiteSpace: "pre-wrap" }}>PERFILES=Ana,Bruno,Carla</Box>
        </li>
        <li>
          Reiniciá el backend: <Box component="code" sx={codigo}>docker compose up -d</Box>
        </li>
        <li>Volvé a abrir esta página.</li>
      </Box>
      <Typography variant="body2" color="text.secondary">
        Repetirlo no duplica a nadie: los perfiles que ya existen conservan sus datos. Está explicado en el README del backend («Perfiles de la casa»).
      </Typography>
    </Box>
  );
}

const codigo = { fontFamily: "ui-monospace, SFMono-Regular, Menlo, monospace", fontSize: "0.95em", bgcolor: "action.hover", px: 0.75, py: 0.25, borderRadius: 1 };
