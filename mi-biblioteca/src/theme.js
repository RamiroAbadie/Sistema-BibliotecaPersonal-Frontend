import { createTheme } from "@mui/material/styles";
import "@fontsource-variable/fraunces";
import "@fontsource-variable/atkinson-hyperlegible-next";

// ── Identidad visual ─────────────────────────────────────────────────────────
// Papel, tinta y tela de encuadernación. Títulos en Fraunces (serif con
// carácter de libro), texto en Atkinson Hyperlegible Next (pensada para
// máxima legibilidad: la usa toda la familia, también desde el celular).
// Las fuentes van empaquetadas: la app funciona sin internet.
// Contrastes verificados (WCAG AA ≥ 4.5:1 para texto) en ambos modos.

const serif = '"Fraunces Variable", Georgia, "Times New Roman", serif';
const sans = '"Atkinson Hyperlegible Next Variable", system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';

export const theme = createTheme({
  cssVariables: { colorSchemeSelector: "media" },
  colorSchemes: {
    light: {
      palette: {
        primary: { main: "#24584A", dark: "#1A4237", light: "#3D7A68", contrastText: "#FFFFFF" },
        secondary: { main: "#8C2F2B", contrastText: "#FFFFFF" },
        error: { main: "#B3261E" },
        warning: { main: "#8A5A00" },
        success: { main: "#2E6B3A" },
        background: { default: "#F6F1E7", paper: "#FFFDF8" },
        text: { primary: "#1F1B16", secondary: "#5A5146" },
        divider: "#E2D8C6",
        madera: { main: "#B9852F", light: "#E9D6B0", dark: "#7A5518", fondo: "#EFE6D6" },
      },
    },
    dark: {
      palette: {
        primary: { main: "#8CCFB9", dark: "#5FA894", light: "#B5E3D3", contrastText: "#0E201A" },
        secondary: { main: "#F0A79C", contrastText: "#2A0E0B" },
        error: { main: "#F2B8B5" },
        warning: { main: "#F5C463" },
        success: { main: "#9AD3A4" },
        background: { default: "#16130F", paper: "#211D18" },
        text: { primary: "#F2EBDD", secondary: "#BFB4A3" },
        divider: "#3A332B",
        madera: { main: "#D9A653", light: "#4A3B24", dark: "#F0CC8E", fondo: "#2A241D" },
      },
    },
  },
  shape: { borderRadius: 12 },
  typography: {
    fontFamily: sans,
    fontSize: 15,
    h1: { fontFamily: serif, fontWeight: 600, fontSize: "2.1rem", lineHeight: 1.15, letterSpacing: "-0.01em" },
    h2: { fontFamily: serif, fontWeight: 600, fontSize: "1.65rem", lineHeight: 1.2 },
    h3: { fontFamily: serif, fontWeight: 600, fontSize: "1.3rem", lineHeight: 1.25 },
    h4: { fontFamily: serif, fontWeight: 600, fontSize: "1.15rem" },
    subtitle1: { fontWeight: 600 },
    button: { textTransform: "none", fontWeight: 700, letterSpacing: 0 },
    overline: { fontWeight: 700, letterSpacing: "0.08em" },
  },
  components: {
    MuiCssBaseline: {
      styleOverrides: {
        body: { WebkitTapHighlightColor: "transparent" },
        "::selection": { background: "rgba(36, 88, 74, 0.25)" },
        // Foco visible y consistente para navegación con teclado
        ":focus-visible": { outline: "3px solid var(--mui-palette-primary-main)", outlineOffset: 2 },
        "@media (prefers-reduced-motion: reduce)": {
          "*, *::before, *::after": { animationDuration: "0.01ms !important", transitionDuration: "0.01ms !important", scrollBehavior: "auto !important" },
        },
      },
    },
    MuiButton: {
      defaultProps: { disableElevation: true },
      styleOverrides: { root: { borderRadius: 999, minHeight: 44, paddingInline: 18 }, sizeSmall: { minHeight: 36 } },
    },
    MuiIconButton: { styleOverrides: { root: { minWidth: 44, minHeight: 44 } } },
    MuiPaper: { defaultProps: { elevation: 0 } },
    MuiCard: {
      styleOverrides: { root: { border: "1px solid var(--mui-palette-divider)" } },
    },
    MuiTextField: { defaultProps: { fullWidth: true } },
    MuiOutlinedInput: {
      styleOverrides: {
        root: { backgroundColor: "var(--mui-palette-background-paper)" },
        // 16px evita el zoom automático de iOS al enfocar un campo
        input: { fontSize: 16 },
      },
    },
    MuiChip: { styleOverrides: { root: { fontWeight: 600 } } },
    MuiAlert: { styleOverrides: { root: { borderRadius: 12, alignItems: "flex-start" } } },
    MuiTooltip: { defaultProps: { arrow: true } },
    MuiBottomNavigationAction: { styleOverrides: { label: { fontWeight: 700, fontSize: "0.8rem", "&.Mui-selected": { fontSize: "0.8rem" } } } },
  },
});
