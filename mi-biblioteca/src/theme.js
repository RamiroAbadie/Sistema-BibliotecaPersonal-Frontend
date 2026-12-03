import { createTheme } from "@mui/material/styles";
import { keyframes } from "@emotion/react";
import "@fontsource-variable/fraunces";
import "@fontsource-variable/atkinson-hyperlegible-next";

// ── Identidad visual ─────────────────────────────────────────────────────────
// Papel, tinta y tela de encuadernación. Títulos en Fraunces (serif con
// carácter de libro), texto en Atkinson Hyperlegible Next (pensada para
// máxima legibilidad: la usa toda la familia, también desde el celular).
// Las fuentes van empaquetadas: la app funciona sin internet.
// Contrastes verificados (WCAG AA ≥ 4.5:1 para texto) en ambos modos.

// Diálogos: crecen desde el centro (escritorio) o suben como una hoja (celular)
const dialogoKf = keyframes`
  from { opacity: 0; transform: translateY(10px) scale(.96); }
  to   { opacity: 1; transform: none; }
`;
const hojaQueSubeKf = keyframes`
  from { transform: translateY(28px); }
  to   { transform: none; }
`;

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
      styleOverrides: {
        root: {
          borderRadius: 999, minHeight: 44, paddingInline: 18,
          // Al tocarlo se hunde un poco: respuesta inmediata, también en el celular
          transition: "background-color .25s, box-shadow .25s, border-color .25s, color .25s, transform .14s cubic-bezier(.2,.7,.2,1)",
          "&:active:not(.Mui-disabled)": { transform: "scale(.965)" },
          "& .MuiButton-startIcon, & .MuiButton-endIcon": { transition: "transform .25s cubic-bezier(.34,1.56,.64,1)" },
          "@media (hover: hover)": { "&:hover .MuiButton-startIcon": { transform: "translateX(-1px) rotate(-8deg) scale(1.08)" } },
        },
        sizeSmall: { minHeight: 36 },
      },
    },
    MuiIconButton: {
      styleOverrides: {
        root: { minWidth: 44, minHeight: 44, transition: "background-color .2s, transform .14s", "&:active:not(.Mui-disabled)": { transform: "scale(.9)" } },
      },
    },
    MuiFab: { styleOverrides: { root: { transition: "background-color .25s, box-shadow .25s, transform .14s", "&:active": { transform: "scale(.92)" } } } },
    MuiDialog: {
      styleOverrides: {
        // El diálogo llega desde donde se lo espera: al centro, creciendo; en el celular (pantalla completa), subiendo
        paper: { animation: `${dialogoKf} .26s cubic-bezier(.2,.7,.2,1) both` },
        paperFullScreen: { animation: `${hojaQueSubeKf} .32s cubic-bezier(.2,.7,.2,1) both` },
      },
    },
    MuiFormControlLabel: { styleOverrides: { root: { transition: "background-color .2s, border-color .2s, color .2s, box-shadow .2s" } } },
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
    MuiChip: {
      styleOverrides: {
        root: { fontWeight: 600, transition: "background-color .2s, transform .18s cubic-bezier(.2,.7,.2,1), box-shadow .2s" },
        clickable: { "@media (hover: hover)": { "&:hover": { transform: "translateY(-1px)" } }, "&:active": { transform: "scale(.95)" } },
      },
    },
    MuiAlert: { styleOverrides: { root: { borderRadius: 12, alignItems: "flex-start" } } },
    MuiTooltip: { defaultProps: { arrow: true } },
    MuiBottomNavigationAction: { styleOverrides: { label: { fontWeight: 700, fontSize: "0.8rem", "&.Mui-selected": { fontSize: "0.8rem" } } } },
  },
});
