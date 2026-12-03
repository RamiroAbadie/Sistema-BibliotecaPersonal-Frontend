import { useRef } from "react";
import { Box } from "@mui/material";
import { keyframes } from "@emotion/react";
import { inkFor, spineColor, spineDepth } from "../domain/spines";
import { autoresTexto } from "../domain/bookForm";
import { sinReducir } from "./motion";

// ── El libro de la ficha, con volumen ────────────────────────────────────────
// Una caja CSS 3D (sin librerías ni WebGL): tapa, lomo, canto superior de
// páginas y, al pasar el mouse o enfocarlo, gira para mostrar el canto de
// páginas del frente (o lo sigue: con el mouse encima, o arrastrando el dedo
// de costado en el celular, el libro gira hacia donde apunta). El grosor sale de las páginas (spineDepth, con límites);
// sin páginas, un grosor neutro. No hay fotos de tapas en el catálogo: la tapa
// se construye con el título, los autores y los colores de la app.
// Decorativo (aria-hidden): título y autores están en el encabezado de la ficha.

// Al abrir la ficha desde un lomo: el libro sale del estante y gira hasta mostrar la tapa.
const sacarDelEstante = keyframes`
  from { transform: translateZ(-60px) rotateX(0deg) rotateY(88deg); }
  to   { transform: translateZ(0) rotateX(-9deg) rotateY(26deg); }
`;

// Flota apenas, como apoyado en la palma de la mano (y su sombra se achica al subir)
const flotarKf = keyframes`
  from { transform: translateY(0); }
  to   { transform: translateY(-5px); }
`;
const sombraKf = keyframes`
  from { transform: scaleX(1); opacity: 1; }
  to   { transform: scaleX(.86); opacity: .7; }
`;

const REPOSO = { rx: -9, ry: 26 };

export default function Book3D({ libro, width = 150, desdeLomo = false }) {
  const libroRef = useRef(null);
  // El giro sigue al puntero: variables CSS, sin re-render
  const seguir = (e) => {
    const el = libroRef.current;
    if (!el || window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;
    const r = e.currentTarget.getBoundingClientRect();
    const x = Math.max(-0.5, Math.min(0.5, (e.clientX - r.left) / r.width - 0.5));
    const y = Math.max(-0.5, Math.min(0.5, (e.clientY - r.top) / r.height - 0.5));
    el.dataset.siguiendo = "1";
    el.style.setProperty("--ry", `${(REPOSO.ry - 30 - x * 80).toFixed(1)}deg`);
    el.style.setProperty("--rx", `${(REPOSO.rx - y * 18).toFixed(1)}deg`);
  };
  const soltar = () => {
    const el = libroRef.current;
    if (!el) return;
    delete el.dataset.siguiendo;
    el.style.removeProperty("--ry");
    el.style.removeProperty("--rx");
  };

  const W = width;
  const H = Math.round(width * 1.48);
  const D = spineDepth(libro.paginas, Math.round(width * 0.17));
  const tela = spineColor(libro.titulo);
  const tinta = inkFor(tela);
  const largo = libro.titulo.length;
  const tamTitulo = W * (largo > 60 ? 0.095 : largo > 30 ? 0.115 : largo > 14 ? 0.14 : 0.165);

  const cara = { position: "absolute", backfaceVisibility: "hidden" };
  const papel = "repeating-linear-gradient(90deg, #F4ECDC 0 1px, #E6DCC6 1px 2px)";

  return (
    <Box
      aria-hidden
      onPointerMove={seguir} onPointerLeave={soltar} onPointerUp={soltar} onPointerCancel={soltar}
      sx={{
        width: W + D, height: H + 24, perspective: "1100px", display: "grid", placeItems: "center", flexShrink: 0,
        // arrastrar de costado gira el libro; arrastrar hacia arriba o abajo sigue scrolleando la página
        touchAction: "pan-y", cursor: "grab", "&:active": { cursor: "grabbing" },
      }}
    >
      <Box sx={{ transformStyle: "preserve-3d", ...sinReducir({ animation: `${flotarKf} 3.2s ease-in-out infinite alternate` }) }}>
      <Box
        ref={libroRef}
        className="libro3d"
        sx={{
          position: "relative", width: W, height: H, transformStyle: "preserve-3d",
          transform: `rotateX(var(--rx, ${REPOSO.rx}deg)) rotateY(var(--ry, ${REPOSO.ry}deg))`,
          transition: "transform .7s cubic-bezier(.2,.7,.2,1)",
          "&[data-siguiendo]": { transition: "transform .12s ease-out" },
          // backwards (no both): al terminar, el giro vuelve a depender del puntero
          animation: desdeLomo ? `${sacarDelEstante} .55s cubic-bezier(.2,.7,.2,1) backwards` : "none",
        }}
      >
        {/* Tapa */}
        <Box sx={{
          ...cara, inset: 0, transform: `translateZ(${D / 2}px)`, borderRadius: "2px 7px 7px 2px", overflow: "hidden",
          bgcolor: tela, color: tinta, display: "flex", flexDirection: "column", justifyContent: "space-between",
          p: `${W * 0.12}px ${W * 0.1}px ${W * 0.1}px ${W * 0.16}px`,
          backgroundImage: `linear-gradient(90deg, rgba(0,0,0,.32) 0, rgba(0,0,0,.08) 7%, rgba(255,255,255,.14) 9%, transparent 13%),
            linear-gradient(155deg, rgba(255,255,255,.2), transparent 40%, rgba(0,0,0,.25)),
            repeating-linear-gradient(45deg, rgba(255,255,255,.035) 0 2px, transparent 2px 4px)`,
          boxShadow: "inset 0 0 0 1px rgba(0,0,0,.15)",
          "&::before": {
            content: '""', position: "absolute", inset: `${W * 0.06}px ${W * 0.06}px ${W * 0.06}px ${W * 0.13}px`,
            border: "1.5px solid", borderColor: tinta === "#1F1B16" ? "rgba(31,27,22,.45)" : "rgba(255,236,190,.6)", borderRadius: "2px",
          },
        }}>
          <Box sx={{
            position: "relative", fontFamily: (t) => t.typography.h1.fontFamily, fontWeight: 650, fontSize: tamTitulo, lineHeight: 1.12,
            overflowWrap: "anywhere", display: "-webkit-box", WebkitLineClamp: 6, WebkitBoxOrient: "vertical", overflow: "hidden",
          }}>
            {libro.titulo}
          </Box>
          <Box sx={{ position: "relative", fontSize: W * 0.075, fontWeight: 700, letterSpacing: "0.04em", textTransform: "uppercase", opacity: 0.92, overflowWrap: "anywhere", display: "-webkit-box", WebkitLineClamp: 2, WebkitBoxOrient: "vertical", overflow: "hidden" }}>
            {autoresTexto(libro)}
          </Box>
        </Box>

        {/* Contratapa */}
        <Box sx={{ ...cara, inset: 0, transform: `rotateY(180deg) translateZ(${D / 2}px)`, borderRadius: "7px 2px 2px 7px", bgcolor: tela, filter: "brightness(.7)" }} />

        {/* Lomo (izquierda) */}
        <Box sx={{
          ...cara, top: 0, left: (W - D) / 2, width: D, height: H, transform: `rotateY(-90deg) translateZ(${W / 2}px)`,
          bgcolor: tela, color: tinta, display: "grid", placeItems: "center", overflow: "hidden",
          backgroundImage: `linear-gradient(90deg, rgba(0,0,0,.35), rgba(255,255,255,.12) 40%, rgba(0,0,0,.3)),
            linear-gradient(transparent 9%, rgba(233,199,126,.75) 9%, rgba(233,199,126,.75) 11%, transparent 11%, transparent 89%, rgba(233,199,126,.75) 89%, rgba(233,199,126,.75) 91%, transparent 91%)`,
        }}>
          <Box sx={{ writingMode: "vertical-rl", transform: "rotate(180deg)", fontFamily: (t) => t.typography.h1.fontFamily, fontWeight: 650, fontSize: Math.min(D * 0.55, 13), whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis", maxHeight: H * 0.7 }}>
            {libro.titulo}
          </Box>
        </Box>

        {/* Canto de páginas (frente) */}
        <Box sx={{
          ...cara, top: 3, left: (W - D) / 2, width: D - 2, height: H - 6, transform: `rotateY(90deg) translateZ(${W / 2 - 3}px)`,
          background: papel, boxShadow: "inset 0 0 6px rgba(0,0,0,.25)",
        }} />

        {/* Canto superior */}
        <Box sx={{
          ...cara, left: 2, top: (H - D) / 2, width: W - 5, height: D, transform: `rotateX(90deg) translateZ(${H / 2 - 2}px)`,
          background: `linear-gradient(90deg, ${tela} 0 3px, transparent 3px), repeating-linear-gradient(0deg, #F4ECDC 0 1px, #E2D7C0 1px 2px)`,
        }} />
      </Box>
      </Box>
      {/* Sombra en la mesa */}
      <Box sx={{
        width: W * 0.9, height: 14, mt: -2.5, borderRadius: "50%", background: "radial-gradient(closest-side, rgba(0,0,0,.28), transparent)",
        ...sinReducir({ animation: `${sombraKf} 3.2s ease-in-out infinite alternate` }),
      }} />
    </Box>
  );
}
