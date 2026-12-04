import { useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { Link as RouterLink, useLocation, useNavigate, useSearchParams } from "react-router-dom";
import {
  AppBar, BottomNavigation, BottomNavigationAction, Box, Button, ButtonBase, Container, Fab, IconButton, InputAdornment, Paper,
  TextField, Toolbar, Tooltip, Typography, useMediaQuery, useScrollTrigger, Zoom,
} from "@mui/material";
import { keyframes } from "@emotion/react";
import KeyboardArrowUpIcon from "@mui/icons-material/KeyboardArrowUp";
import SearchIcon from "@mui/icons-material/Search";
import AddIcon from "@mui/icons-material/Add";
import AutoStoriesOutlinedIcon from "@mui/icons-material/AutoStoriesOutlined";
import ShelvesIcon from "@mui/icons-material/Shelves";
import AddCircleIcon from "@mui/icons-material/AddCircle";
import HistoryIcon from "@mui/icons-material/History";
import InsightsIcon from "@mui/icons-material/Insights";
import { salirDelPerfil } from "../api/perfil";
import { selectPerfil } from "../sesion";
import ProfileAvatar from "./ProfileAvatar";
import { EASE, EASE_REBOTE, fundido, sinReducir } from "./motion";

// El encabezado, a medida que se scrollea: de papel liso a una franja
// translúcida con sombra (scroll-driven: sin JS; donde no hay soporte, queda liso)
const encabezadoKf = keyframes`
  from { background-color: var(--mui-palette-background-default); box-shadow: 0 0 0 transparent; border-bottom-color: var(--mui-palette-divider); }
  to   { background-color: color-mix(in srgb, var(--mui-palette-background-default) 82%, transparent);
         box-shadow: 0 8px 22px -16px rgba(0,0,0,.55); border-bottom-color: transparent; }
`;

// Ícono de la barra inferior al elegirlo: un saltito
const saltitoKf = keyframes`
  0%   { transform: translateY(0) scale(1); }
  40%  { transform: translateY(-4px) scale(1.14); }
  100% { transform: translateY(0) scale(1); }
`;

function Brand() {
  return (
    <Box component={RouterLink} to="/" aria-label="Mi Biblioteca: inicio" sx={{
      display: "flex", alignItems: "center", gap: 1, color: "text.primary", textDecoration: "none", borderRadius: 1,
      "& img": { transition: `transform .35s ${EASE_REBOTE}` },
      "@media (hover: hover)": { "&:hover img": { transform: "rotate(-8deg) scale(1.08)" } },
      "&:active img": { transform: "scale(.9)" },
    }}>
      <Box component="img" src="/favicon.svg" alt="" sx={{ width: 32, height: 32 }} />
      <Typography sx={{ fontFamily: (t) => t.typography.h1.fontFamily, fontWeight: 650, fontSize: { xs: "1.1rem", sm: "1.3rem" }, whiteSpace: "nowrap" }}>
        Mi Biblioteca
      </Typography>
    </Box>
  );
}

/**
 * Buscador del encabezado (escritorio, fuera de la pantalla de libros). Lleva a /?q=…
 * Cerrado es una lupa; al abrirlo ocupa el lugar del menú, así entra siempre
 * completo. Se cierra con Escape o al salir sin haber escrito nada.
 */
function HeaderSearch({ abierto, onAbrir, onCerrar }) {
  const navigate = useNavigate();
  const [q, setQ] = useState("");
  if (!abierto) {
    return (
      <Tooltip title="Buscar un libro">
        <IconButton aria-label="Buscar un libro" onClick={onAbrir}><SearchIcon /></IconButton>
      </Tooltip>
    );
  }
  return (
    <Box component="form" role="search" sx={{ flex: 1, maxWidth: 520 }} onSubmit={(e) => {
      e.preventDefault();
      navigate(q.trim() ? `/?q=${encodeURIComponent(q.trim())}` : "/");
      onCerrar();
    }}>
      <TextField
        size="small" value={q} onChange={(e) => setQ(e.target.value)} autoFocus
        onBlur={() => { if (!q.trim()) onCerrar(); }}
        onKeyDown={(e) => { if (e.key === "Escape") onCerrar(); }}
        placeholder="Buscar un libro…"
        slotProps={{ htmlInput: { "aria-label": "Buscar un libro" }, input: { startAdornment: <InputAdornment position="start"><SearchIcon aria-hidden /></InputAdornment> } }}
      />
    </Box>
  );
}

const NAV = [
  { to: "/", label: "Libros", icon: <AutoStoriesOutlinedIcon /> },
  { to: "/estantes", label: "Estantes", icon: <ShelvesIcon /> },
  { to: "/actividad", label: "Actividad", icon: <HistoryIcon /> },
  { to: "/estadisticas", label: "Números", icon: <InsightsIcon /> },
];

function section(pathname) {
  if (pathname.startsWith("/agregar")) return "/agregar";
  if (pathname.startsWith("/estantes") || pathname.startsWith("/etiquetas")) return "/estantes";
  if (pathname.startsWith("/actividad")) return "/actividad";
  if (pathname.startsWith("/estadisticas")) return "/estadisticas";
  return "/";
}

/**
 * Quién está usando la app, siempre a la vista, y cómo cambiar de perfil.
 * Cambiar cierra el perfil (y borra lo que se cargó con él): el selector
 * vuelve después a esta misma pantalla.
 */
function PerfilActivo({ compacto }) {
  const dispatch = useDispatch();
  const perfil = useSelector(selectPerfil);
  if (!perfil) return null;
  return (
    <ButtonBase
      focusRipple
      onClick={() => dispatch(salirDelPerfil())}
      aria-label={`Usando la biblioteca como ${perfil.nombre}. Cambiar de perfil`}
      sx={{
        display: "flex", alignItems: "center", gap: 1, borderRadius: 999, pl: 0.5, pr: compacto ? 1.25 : 1.75, py: 0.5, minHeight: 44,
        border: "1px solid", borderColor: "divider", bgcolor: "background.paper", maxWidth: compacto ? 150 : 240, minWidth: 0, flexShrink: compacto ? 1 : 0,
        transition: `border-color .2s, box-shadow .2s, transform .14s ${EASE}`,
        "& .sello": { transition: `transform .4s ${EASE_REBOTE}` },
        "@media (hover: hover)": {
          "&:hover": { borderColor: "primary.light", boxShadow: "0 4px 12px -8px rgba(0,0,0,.4)" },
          "&:hover .sello": { transform: "rotate(-12deg) scale(1.06)" },
        },
        "&:active": { transform: "scale(.97)" },
      }}
    >
      <Box className="sello" sx={{ display: "grid" }}><ProfileAvatar perfil={perfil} size={32} /></Box>
      <Box sx={{ minWidth: 0, textAlign: "left", lineHeight: 1.15 }}>
        <Typography component="span" sx={{ display: "block", fontWeight: 700, fontSize: "0.95rem" }} noWrap>{perfil.nombre}</Typography>
        <Typography component="span" sx={{ display: "block", fontSize: "0.75rem", color: "primary.main", fontWeight: 700 }} noWrap>
          Cambiar de perfil
        </Typography>
      </Box>
    </ButtonBase>
  );
}

export default function AppShell({ children }) {
  const { pathname } = useLocation();
  const [params] = useSearchParams();
  const desktop = useMediaQuery((t) => t.breakpoints.up("md"));
  // Entre md y lg el encabezado es justo: el menú va sin íconos y el botón de agregar, corto
  const amplio = useMediaQuery((t) => t.breakpoints.up("lg"));
  const current = section(pathname);
  const onBooksHome = pathname === "/";
  const enFormulario = pathname.startsWith("/agregar") || pathname.endsWith("/editar");
  const [buscando, setBuscando] = useState(false);

  return (
    <Box sx={{ minHeight: "100dvh", bgcolor: "background.default", display: "flex", flexDirection: "column" }}>
      <Box
        component="a" href="#contenido"
        sx={{ position: "absolute", left: 8, top: -48, zIndex: 2000, bgcolor: "primary.main", color: "primary.contrastText", px: 2, py: 1, borderRadius: 1, "&:focus": { top: 8 } }}
      >
        Saltar al contenido
      </Box>

      <AppBar position="sticky" color="inherit" elevation={0} sx={{
        bgcolor: "background.default", borderBottom: "1px solid", borderColor: "divider", pt: "env(safe-area-inset-top)",
        backdropFilter: "saturate(1.4) blur(10px)",
        "@supports (animation-timeline: scroll())": {
          animation: `${encabezadoKf} linear both`, animationTimeline: "scroll(root)", animationRange: "0px 140px",
        },
      }}>
        <Container maxWidth="lg">
          <Toolbar disableGutters sx={{ gap: { xs: 2, md: 0.75, lg: 2 }, minHeight: { xs: 56, md: 68 } }}>
            <Brand />
            {desktop && (
              <>
                <Box component="nav" aria-label="Secciones" sx={{ display: buscando && !onBooksHome ? "none" : "flex", gap: 0.5, ml: { md: 0.5, lg: 2 } }}>
                  {NAV.map((n) => (
                    <Button
                      key={n.to} component={RouterLink} to={n.to} startIcon={amplio ? n.icon : undefined}
                      aria-current={current === n.to ? "page" : undefined}
                      color={current === n.to ? "primary" : "inherit"}
                      sx={{
                        position: "relative", bgcolor: current === n.to ? "action.selected" : "transparent", whiteSpace: "nowrap",
                        ...(amplio ? {} : { px: 1.25 }),
                        // subrayado que crece desde el centro al pasar el mouse
                        "&::after": {
                          content: '""', position: "absolute", left: 18, right: 18, bottom: 5, height: 2, borderRadius: 1,
                          bgcolor: "currentColor", opacity: 0.45, transform: "scaleX(0)", transition: `transform .25s ${EASE}`,
                        },
                        "@media (hover: hover)": { "&:hover::after": { transform: current === n.to ? "scaleX(0)" : "scaleX(1)" } },
                      }}
                    >
                      {n.label}
                    </Button>
                  ))}
                </Box>
                <Box sx={{ flex: 1, display: "flex", justifyContent: "flex-end" }}>
                  {!onBooksHome && (
                    <HeaderSearch key={params.get("q") ?? ""} abierto={buscando} onAbrir={() => setBuscando(true)} onCerrar={() => setBuscando(false)} />
                  )}
                </Box>
                <Button component={RouterLink} to="/agregar" variant="contained" startIcon={<AddIcon />} aria-current={current === "/agregar" ? "page" : undefined}
                  aria-label="Agregar libro" sx={{ whiteSpace: "nowrap", flexShrink: 0, ...(amplio ? {} : { px: 1.75 }) }}>
                  {amplio ? "Agregar libro" : "Agregar"}
                </Button>
                <PerfilActivo />
              </>
            )}
            {!desktop && <Box sx={{ ml: "auto" }}><PerfilActivo compacto /></Box>}
          </Toolbar>
        </Container>
      </AppBar>

      <Container
        component="main" id="contenido" tabIndex={-1} maxWidth="lg"
        sx={{ flex: 1, py: { xs: 2, md: 4 }, pb: { xs: enFormulario ? 4 : 12, md: 6 }, outline: "none" }}
      >
        {/* Cada pantalla entra con un fundido corto (solo opacidad: no afecta a lo fijo de adentro) */}
        <Box key={pathname} sx={fundido()}>
          {children}
        </Box>
      </Container>

      {!enFormulario && <VolverArriba sobreBarra={!desktop} />}

      {!desktop && !enFormulario && (
        <Paper
          component="nav" aria-label="Secciones" elevation={0}
          sx={{ position: "fixed", bottom: 0, left: 0, right: 0, zIndex: 1100, borderTop: "1px solid", borderColor: "divider", pb: "env(safe-area-inset-bottom)" }}
        >
          <BottomNavigation showLabels value={current} sx={{
            height: 64, bgcolor: "background.paper",
            "& .MuiBottomNavigationAction-root": {
              // cinco secciones: que entren también en un celular de 360 px
              position: "relative", minWidth: 0, px: 0.5,
              "& .MuiSvgIcon-root": { position: "relative", zIndex: 1, transition: `transform .14s ${EASE}` },
              // Píldora detrás del ícono de la sección actual: se estira al elegirla
              "&::before": {
                content: '""', position: "absolute", top: 7, left: "50%", width: 60, height: 30, ml: "-30px", borderRadius: 999,
                bgcolor: "action.selected", transform: "scaleX(.3)", opacity: 0, transition: `transform .35s ${EASE_REBOTE}, opacity .2s`,
              },
              "&.Mui-selected::before": { transform: "scaleX(1)", opacity: 1 },
              "&.Mui-selected .MuiSvgIcon-root": sinReducir({ animation: `${saltitoKf} .45s ${EASE_REBOTE}` }),
              "&:active .MuiSvgIcon-root": { transform: "scale(.86)" },
            },
          }}>
            <BottomNavigationAction component={RouterLink} to="/" value="/" label="Libros" icon={<AutoStoriesOutlinedIcon />} aria-current={current === "/" ? "page" : undefined} />
            <BottomNavigationAction
              component={RouterLink} to="/agregar" value="/agregar" label="Agregar"
              icon={<AddCircleIcon sx={{ fontSize: 34, color: "primary.main" }} />}
              sx={{ "& .MuiBottomNavigationAction-label": { color: "primary.main" } }}
            />
            <BottomNavigationAction component={RouterLink} to="/estantes" value="/estantes" label="Estantes" icon={<ShelvesIcon />} aria-current={current === "/estantes" ? "page" : undefined} />
            <BottomNavigationAction component={RouterLink} to="/actividad" value="/actividad" label="Actividad" icon={<HistoryIcon />} aria-current={current === "/actividad" ? "page" : undefined} />
            <BottomNavigationAction component={RouterLink} to="/estadisticas" value="/estadisticas" label="Números" icon={<InsightsIcon />} aria-current={current === "/estadisticas" ? "page" : undefined} />
          </BottomNavigation>
        </Paper>
      )}
    </Box>
  );
}

/**
 * «Volver arriba»: aparece después de bajar bastante (listas largas) y sube
 * suave (o de golpe, si se prefiere menos movimiento). Lleva el foco al
 * contenido para que el teclado siga desde arriba.
 */
function VolverArriba({ sobreBarra }) {
  const bajo = useScrollTrigger({ disableHysteresis: true, threshold: 900 });
  const subir = () => {
    const suave = !window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    window.scrollTo({ top: 0, behavior: suave ? "smooth" : "auto" });
    document.getElementById("contenido")?.focus({ preventScroll: true });
  };
  return (
    <Zoom in={bajo} unmountOnExit>
      <Fab
        size="medium" color="primary" aria-label="Volver arriba" onClick={subir}
        sx={{ position: "fixed", right: 16, bottom: sobreBarra ? "calc(80px + env(safe-area-inset-bottom))" : 24, zIndex: 1050 }}
      >
        <KeyboardArrowUpIcon />
      </Fab>
    </Zoom>
  );
}
