import { useState } from "react";
import { Link as RouterLink, useLocation, useNavigate, useSearchParams } from "react-router-dom";
import {
  AppBar, BottomNavigation, BottomNavigationAction, Box, Button, Container, InputAdornment, Paper,
  TextField, Toolbar, Typography, useMediaQuery,
} from "@mui/material";
import SearchIcon from "@mui/icons-material/Search";
import AddIcon from "@mui/icons-material/Add";
import AutoStoriesOutlinedIcon from "@mui/icons-material/AutoStoriesOutlined";
import ShelvesIcon from "@mui/icons-material/Shelves";
import AddCircleIcon from "@mui/icons-material/AddCircle";

function Brand() {
  return (
    <Box component={RouterLink} to="/" aria-label="Mi Biblioteca: inicio" sx={{ display: "flex", alignItems: "center", gap: 1, color: "text.primary", textDecoration: "none", borderRadius: 1 }}>
      <Box component="img" src="/favicon.svg" alt="" sx={{ width: 32, height: 32 }} />
      <Typography sx={{ fontFamily: (t) => t.typography.h1.fontFamily, fontWeight: 650, fontSize: "1.3rem" }}>
        Mi Biblioteca
      </Typography>
    </Box>
  );
}

/** Buscador del encabezado (escritorio, fuera de la pantalla de libros). Lleva a /?q=… */
function HeaderSearch() {
  const navigate = useNavigate();
  const [q, setQ] = useState("");
  return (
    <Box component="form" role="search" onSubmit={(e) => { e.preventDefault(); navigate(q.trim() ? `/?q=${encodeURIComponent(q.trim())}` : "/"); }} sx={{ flex: 1, maxWidth: 420 }}>
      <TextField
        size="small" value={q} onChange={(e) => setQ(e.target.value)}
        placeholder="Buscar un libro…"
        slotProps={{ htmlInput: { "aria-label": "Buscar un libro" }, input: { startAdornment: <InputAdornment position="start"><SearchIcon aria-hidden /></InputAdornment> } }}
      />
    </Box>
  );
}

const NAV = [
  { to: "/", label: "Libros", icon: <AutoStoriesOutlinedIcon /> },
  { to: "/estantes", label: "Estantes", icon: <ShelvesIcon /> },
];

function section(pathname) {
  if (pathname.startsWith("/agregar")) return "/agregar";
  if (pathname.startsWith("/estantes")) return "/estantes";
  return "/";
}

export default function AppShell({ children }) {
  const { pathname } = useLocation();
  const [params] = useSearchParams();
  const desktop = useMediaQuery((t) => t.breakpoints.up("md"));
  const current = section(pathname);
  const onBooksHome = pathname === "/";
  const enFormulario = pathname.startsWith("/agregar") || pathname.endsWith("/editar");

  return (
    <Box sx={{ minHeight: "100dvh", bgcolor: "background.default", display: "flex", flexDirection: "column" }}>
      <Box
        component="a" href="#contenido"
        sx={{ position: "absolute", left: 8, top: -48, zIndex: 2000, bgcolor: "primary.main", color: "primary.contrastText", px: 2, py: 1, borderRadius: 1, "&:focus": { top: 8 } }}
      >
        Saltar al contenido
      </Box>

      <AppBar position="sticky" color="inherit" elevation={0} sx={{ bgcolor: "background.default", borderBottom: "1px solid", borderColor: "divider", pt: "env(safe-area-inset-top)" }}>
        <Container maxWidth="lg">
          <Toolbar disableGutters sx={{ gap: 2, minHeight: { xs: 56, md: 68 } }}>
            <Brand />
            {desktop && (
              <>
                <Box component="nav" aria-label="Secciones" sx={{ display: "flex", gap: 0.5, ml: 2 }}>
                  {NAV.map((n) => (
                    <Button
                      key={n.to} component={RouterLink} to={n.to} startIcon={n.icon}
                      aria-current={current === n.to ? "page" : undefined}
                      color={current === n.to ? "primary" : "inherit"}
                      sx={{ bgcolor: current === n.to ? "action.selected" : "transparent" }}
                    >
                      {n.label}
                    </Button>
                  ))}
                </Box>
                <Box sx={{ flex: 1, display: "flex", justifyContent: "flex-end" }}>
                  {!onBooksHome && <HeaderSearch key={params.get("q") ?? ""} />}
                </Box>
                <Button component={RouterLink} to="/agregar" variant="contained" startIcon={<AddIcon />} aria-current={current === "/agregar" ? "page" : undefined}>
                  Agregar libro
                </Button>
              </>
            )}
          </Toolbar>
        </Container>
      </AppBar>

      <Container
        component="main" id="contenido" tabIndex={-1} maxWidth="lg"
        sx={{ flex: 1, py: { xs: 2, md: 4 }, pb: { xs: enFormulario ? 4 : 12, md: 6 }, outline: "none" }}
      >
        {children}
      </Container>

      {!desktop && !enFormulario && (
        <Paper
          component="nav" aria-label="Secciones" elevation={0}
          sx={{ position: "fixed", bottom: 0, left: 0, right: 0, zIndex: 1100, borderTop: "1px solid", borderColor: "divider", pb: "env(safe-area-inset-bottom)" }}
        >
          <BottomNavigation showLabels value={current} sx={{ height: 64, bgcolor: "background.paper" }}>
            <BottomNavigationAction component={RouterLink} to="/" value="/" label="Libros" icon={<AutoStoriesOutlinedIcon />} aria-current={current === "/" ? "page" : undefined} />
            <BottomNavigationAction
              component={RouterLink} to="/agregar" value="/agregar" label="Agregar"
              icon={<AddCircleIcon sx={{ fontSize: 34, color: "primary.main" }} />}
              sx={{ "& .MuiBottomNavigationAction-label": { color: "primary.main" } }}
            />
            <BottomNavigationAction component={RouterLink} to="/estantes" value="/estantes" label="Estantes" icon={<ShelvesIcon />} aria-current={current === "/estantes" ? "page" : undefined} />
          </BottomNavigation>
        </Paper>
      )}
    </Box>
  );
}
