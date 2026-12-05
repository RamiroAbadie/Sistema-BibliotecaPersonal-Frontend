import { keyframes } from "@emotion/react";

// ── Movimiento compartido ────────────────────────────────────────────────────
// Todo en CSS: nada espera a una animación para dejar leer, tocar o navegar.
// Con «reducir movimiento» del sistema, la regla global del tema (theme.js)
// deja las animaciones y transiciones en ~0 ms. Lo que se mueve por sí solo
// (en bucle o atado al scroll) va además dentro de `sinReducir`, porque esa
// regla no lo frena.

export const EASE = "cubic-bezier(.2,.7,.2,1)";
export const EASE_REBOTE = "cubic-bezier(.34,1.56,.64,1)";

/** Solo si el sistema no pide reducir el movimiento. */
export const sinReducir = (estilos) => ({ "@media (prefers-reduced-motion: no-preference)": estilos });

const aparecerKf = keyframes`
  from { opacity: 0; transform: translateY(12px); }
  to   { opacity: 1; transform: none; }
`;

const fundidoKf = keyframes`
  from { opacity: 0; }
  to   { opacity: 1; }
`;

const revelarKf = keyframes`
  from { opacity: 0; transform: translateY(22px) scale(.97); }
  to   { opacity: 1; transform: none; }
`;

const destelloKf = keyframes`
  0%, 35% { background-color: color-mix(in srgb, var(--mui-palette-secondary-main) 18%, transparent); }
  100%    { background-color: var(--mui-palette-background-paper); }
`;

const pulsoKf = keyframes`
  0%   { box-shadow: 0 0 0 0 color-mix(in srgb, var(--mui-palette-primary-main) 55%, transparent); }
  100% { box-shadow: 0 0 0 14px transparent; }
`;

const asomarKf = keyframes`
  from { opacity: 0; transform: translateY(45%); }
  to   { opacity: 1; transform: none; }
`;

/**
 * Entrada al montar, escalonada por índice (i). Termina en `transform: none`,
 * así no rompe los `position: fixed` de adentro una vez que terminó.
 */
export const entrada = (i = 0, dur = 0.42) => ({
  animation: `${aparecerKf} ${dur}s ${EASE} both`,
  animationDelay: `${Math.min(i, 8) * 60}ms`,
});

/** Fundido sin desplazamiento: para envolver pantallas enteras (no crea contexto para fixed). */
export const fundido = (dur = 0.24) => ({ animation: `${fundidoKf} ${dur}s ease-out both` });

/**
 * Aparece mientras entra en pantalla al scrollear (scroll-driven animations).
 * Donde el navegador no lo soporta, simplemente está.
 * Ojo: pisa el `transform` del elemento: usarlo en un contenedor, no en algo
 * que se mueve al pasar el mouse.
 */
export const alScrollear = sinReducir({
  "@supports (animation-timeline: view())": {
    animation: `${revelarKf} linear both`,
    animationTimeline: "view()",
    animationRange: "entry 0% entry 85%",
  },
});

/** Lomo que asoma desde el estante cuando la fila (timeline --fila) entra en pantalla. */
export const asomarEnFila = (i) => sinReducir({
  "@supports (animation-timeline: view())": {
    animation: `${asomarKf} linear both`,
    animationTimeline: "--fila",
    // todo dentro de «entry»: cuando la fila terminó de entrar, todos los lomos están en su lugar
    animationRange: `entry ${Math.min(i, 12) * 4}% entry ${Math.min(100, 52 + Math.min(i, 12) * 4)}%`,
  },
});

/** Algo recién llegado (un evento nuevo, un libro que acaba de salir): un destello que se apaga. */
export const destello = { animation: `${destelloKf} 2.4s ease-out` };

/** Anillo que se expande dos veces: «acá está». Sin fill: al terminar vuelve la sombra propia. */
export const pulso = { animation: `${pulsoKf} 1.1s ${EASE} .25s 2` };

/** El mismo anillo, unas veces más: para el libro que se vino a buscar. */
export const pulsoLargo = { animation: `${pulsoKf} 1.1s ${EASE} .5s 4` };

const apagadoKf = keyframes`
  0%, 55% { opacity: .35; }
  100%    { opacity: 1; }
`;

/** Los demás se apagan un rato y vuelven: así el que se busca salta a la vista. */
export const apagadoUnRato = { animation: `${apagadoKf} 3.2s ease-out backwards` };

/**
 * Tarjeta que se levanta al pasar el mouse y se hunde al tocarla.
 * El hover solo en dispositivos con mouse: en el celular no queda «pegado».
 */
export const levantar = {
  transition: `transform .22s ${EASE}, box-shadow .22s ${EASE}, border-color .2s`,
  "@media (hover: hover)": {
    "&:hover": { transform: "translateY(-3px)", boxShadow: "0 10px 22px -14px rgba(0,0,0,.45)", borderColor: "var(--mui-palette-primary-light)" },
  },
  "&:active": { transform: "translateY(0) scale(.985)", transitionDuration: ".08s" },
};
