import { memo, useEffect, useRef } from "react";
import { Box } from "@mui/material";
import { keyframes } from "@emotion/react";
import { sinReducir } from "./motion";

// La estantería «respira» muy despacio, como una cámara que se acerca
const derivaKf = keyframes`
  from { transform: scale(1.04) translate3d(-0.6%, 0.4%, 0); }
  to   { transform: scale(1.09) translate3d(0.8%, -0.5%, 0); }
`;

// ── Fondo de la pantalla de perfiles ─────────────────────────────────────────
// Una estantería dibujada en SVG (sin imágenes ni servicios externos: carga
// igual dentro de la red de la casa). Lomos con alturas, grosores e
// inclinaciones estables, luz cálida de lámpara arriba a la izquierda y una
// capa del color de fondo del tema encima, para que el texto se lea en los dos
// modos. Decorativo: aria-hidden.

const TELAS = ["#24584A", "#8C2F2B", "#2F4A6B", "#B9852F", "#5B3A5E", "#3F6B3A", "#7A4B2A", "#4A5560", "#6B2E3A", "#1F6470", "#9A6A1E", "#3E3A6B"];
const ANCHO = 1600;
const ALTO = 1000;
const FILAS = 5;
const MARCO = 36;

function prng(seed) {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function lomos() {
  const r = prng(20261203);
  const alto = (ALTO - MARCO * 2) / FILAS;
  const out = [];
  for (let f = 0; f < FILAS; f++) {
    const base = MARCO + alto * (f + 1) - 14; // apoyados sobre el estante
    let x = MARCO + 10;
    while (x < ANCHO - MARCO - 30) {
      if (r() < 0.06) { x += 20 + r() * 50; continue; } // hueco
      const w = 14 + r() * 26;
      const h = alto * (0.58 + r() * 0.32);
      const inclinado = r() < 0.05 && x > MARCO + 40;
      out.push({
        x, y: base - h, w, h, color: TELAS[Math.floor(r() * TELAS.length)],
        banda: r() < 0.55 ? 0.12 + r() * 0.12 : null, rot: inclinado ? -(6 + r() * 8) : 0, base,
      });
      x += w + (inclinado ? 8 : 1.5);
    }
  }
  return out;
}

const LOMOS = lomos();

function Estanteria() {
  const alto = (ALTO - MARCO * 2) / FILAS;
  return (
    <svg viewBox={`0 0 ${ANCHO} ${ALTO}`} preserveAspectRatio="xMidYMid slice" width="100%" height="100%" focusable="false">
      <defs>
        <linearGradient id="lb-fondo" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#3A2A1C" />
          <stop offset="1" stopColor="#24180F" />
        </linearGradient>
        <linearGradient id="lb-lomo" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#000" stopOpacity=".35" />
          <stop offset=".25" stopColor="#fff" stopOpacity=".16" />
          <stop offset=".55" stopColor="#fff" stopOpacity="0" />
          <stop offset="1" stopColor="#000" stopOpacity=".3" />
        </linearGradient>
        <linearGradient id="lb-tabla" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#B88A4E" />
          <stop offset=".35" stopColor="#8A6233" />
          <stop offset="1" stopColor="#5A3D1E" />
        </linearGradient>
        <radialGradient id="lb-luz" cx=".22" cy=".08" r=".9">
          <stop offset="0" stopColor="#FFD58A" stopOpacity=".35" />
          <stop offset=".45" stopColor="#FFB45A" stopOpacity=".1" />
          <stop offset="1" stopColor="#000" stopOpacity=".45" />
        </radialGradient>
      </defs>
      <rect width={ANCHO} height={ALTO} fill="url(#lb-fondo)" />
      {LOMOS.map((l, i) => (
        <g key={i} transform={l.rot ? `rotate(${l.rot} ${l.x} ${l.base})` : undefined}>
          <rect x={l.x} y={l.y} width={l.w} height={l.h} rx="2" fill={l.color} />
          {l.banda && <rect x={l.x} y={l.y + l.h * l.banda} width={l.w} height="5" fill="#E9C77E" opacity=".55" />}
          {l.banda && <rect x={l.x} y={l.y + l.h * (1 - l.banda)} width={l.w} height="3" fill="#E9C77E" opacity=".4" />}
          <rect x={l.x} y={l.y} width={l.w} height={l.h} rx="2" fill="url(#lb-lomo)" />
        </g>
      ))}
      {Array.from({ length: FILAS }, (_, f) => (
        <g key={f}>
          {/* sombra que proyecta el estante de arriba sobre los libros */}
          <rect x={MARCO} y={MARCO + alto * f} width={ANCHO - MARCO * 2} height="26" fill="#000" opacity=".28" />
          <rect x={MARCO - 6} y={MARCO + alto * (f + 1) - 14} width={ANCHO - MARCO * 2 + 12} height="20" fill="url(#lb-tabla)" />
          <rect x={MARCO - 6} y={MARCO + alto * (f + 1) + 6} width={ANCHO - MARCO * 2 + 12} height="8" fill="#000" opacity=".3" />
        </g>
      ))}
      <rect x="0" y="0" width={MARCO} height={ALTO} fill="url(#lb-tabla)" />
      <rect x={ANCHO - MARCO} y="0" width={MARCO} height={ALTO} fill="url(#lb-tabla)" />
      <rect width={ANCHO} height={ALTO} fill="url(#lb-luz)" />
    </svg>
  );
}

const EstanteriaMemo = memo(Estanteria);

/**
 * Paralaje con el mouse: la estantería se corre unos píxeles hacia el lado
 * contrario al puntero, como si se la mirara desde otro ángulo. Solo con
 * mouse y sin «reducir movimiento»; en el celular queda quieta.
 */
function useParalaje() {
  const capa = useRef(null);
  useEffect(() => {
    const ok = window.matchMedia?.("(hover: hover) and (prefers-reduced-motion: no-preference)").matches;
    if (!ok) return;
    let frame = 0;
    const mover = (e) => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const x = e.clientX / window.innerWidth - 0.5;
        const y = e.clientY / window.innerHeight - 0.5;
        capa.current?.style.setProperty("transform", `translate3d(${(-x * 18).toFixed(1)}px, ${(-y * 12).toFixed(1)}px, 0)`);
      });
    };
    window.addEventListener("pointermove", mover, { passive: true });
    return () => { cancelAnimationFrame(frame); window.removeEventListener("pointermove", mover); };
  }, []);
  return capa;
}

export default function LibraryBackdrop() {
  const capa = useParalaje();
  return (
    <Box aria-hidden sx={{ position: "fixed", inset: 0, zIndex: 0, overflow: "hidden", pointerEvents: "none" }}>
      <Box ref={capa} sx={{ position: "absolute", inset: -24, transition: "transform .9s cubic-bezier(.2,.7,.2,1)" }}>
        <Box sx={{
          position: "absolute", inset: 0, filter: "blur(1.5px) saturate(.9)", transform: "scale(1.04)",
          ...sinReducir({ animation: `${derivaKf} 38s ease-in-out infinite alternate` }),
        }}>
          <EstanteriaMemo />
        </Box>
      </Box>
      {/* Capa de contraste: el color del tema, más densa donde va el contenido */}
      <Box sx={{
        position: "absolute", inset: 0,
        background: `radial-gradient(ellipse 70% 62% at 50% 50%,
            color-mix(in srgb, var(--mui-palette-background-default) 93%, transparent) 0%,
            color-mix(in srgb, var(--mui-palette-background-default) 84%, transparent) 55%,
            color-mix(in srgb, var(--mui-palette-background-default) 62%, transparent) 100%)`,
      }} />
    </Box>
  );
}
