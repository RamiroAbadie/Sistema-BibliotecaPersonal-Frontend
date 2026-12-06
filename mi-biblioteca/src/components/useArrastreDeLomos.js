import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { SEPARADOR, esEspacio, indiceDestino, insertarEn } from "../domain/ordenEstante";

/** En pantalla táctil, cuánto hay que mantener apretado un lomo para levantarlo. */
export const ESPERA_TACTIL = 320;
/** Si el dedo se mueve más que esto antes de levantarlo, es un deslizamiento de la fila. */
const TOLERANCIA_TACTIL = 8;
/** Con el mouse, cuánto hay que moverlo para que deje de ser un clic. */
const UMBRAL_MOUSE = 5;
/** Cerca de los bordes de la fila, la fila se desliza sola. */
const BORDE = 48;

/**
 * Arrastrar lomos dentro de un estante dibujado, sin librerías:
 *  - con el mouse (o un lápiz), se arrastra; un clic sin moverlo sigue
 *    abriendo la tarjeta;
 *  - con el dedo, se mantiene apretado y después se mueve, así deslizar la
 *    fila y tocar un lomo siguen funcionando como siempre.
 * Mientras se arrastra, el lomo sigue al puntero y los demás se corren para
 * hacerle lugar. La fila se desliza sola cerca de los bordes.
 *
 * secuencia: la de la fila (secuenciaDeFila). Al soltar, si se movió algo,
 * onSoltar(secuenciaNueva, id) (id: el libro o el espacio arrastrado). Devuelve { arrastre, filaRef,
 * separadorRef, lomo(id) }: lomo(id) son las props del contenedor de cada lomo.
 */
export function useArrastreDeLomos({ secuencia, acostados, habilitado, onSoltar }) {
  const [arrastre, setArrastre] = useState(null); // { id, secuencia }
  const filaRef = useRef(null);
  const separadorRef = useRef(null);
  const elementos = useRef(new Map());
  const props = useRef({ secuencia, acostados, habilitado, onSoltar });
  useLayoutEffect(() => { props.current = { secuencia, acostados, habilitado, onSoltar }; });

  // Los manejadores se crean una vez: solo usan refs (las props, al día, en props.current)
  const [gesto] = useState(() => crearGesto({ filaRef, separadorRef, elementos, props, setArrastre }));

  // Mientras se arrastra con el dedo, la página no se desplaza
  useEffect(() => {
    const fila = filaRef.current;
    if (!fila) return undefined;
    const frenar = (e) => { if (gesto.activo()) e.preventDefault(); };
    fila.addEventListener("touchmove", frenar, { passive: false });
    return () => { fila.removeEventListener("touchmove", frenar); gesto.terminar(false); };
  }, [gesto]);

  // Después de cada reordenamiento, el lomo levantado vuelve a quedar bajo el puntero
  useLayoutEffect(() => { if (arrastre) gesto.trasladar(); });

  const lomo = (id) => ({
    ref: (el) => { if (el) elementos.current.set(id, el); else elementos.current.delete(id); },
    onPointerDown: (e) => gesto.apretar(e, id),
    onTouchStart: gesto.tocar,
    onClickCapture: gesto.filtrarClick,
    onContextMenu: (e) => { if (gesto.enCurso()) e.preventDefault(); },
  });

  return { arrastre, filaRef, separadorRef, lomo };
}

function crearGesto({ filaRef, separadorRef, elementos, props, setArrastre }) {
  let g = null; // el gesto en curso
  let actual = null; // { id, secuencia } mientras se arrastra
  let suprimirClick = false;

  const trasladar = () => {
    const el = g?.activo && elementos.current.get(g.id);
    const fila = filaRef.current;
    if (!el || !fila) return;
    // offsetLeft/Top no cuentan el translate: es el lugar que le tocó en la fila
    const dx = (g.x + fila.scrollLeft) - (g.x0 + g.scroll0) - (el.offsetLeft - g.left0);
    let dy = g.y - g.y0 - (el.offsetTop - g.top0);
    if (!props.current.acostados) dy = Math.max(-40, Math.min(12, dy)); // de pie, apenas se levanta
    el.style.translate = `${dx}px ${dy}px`;
  };

  const recalcular = () => {
    if (!g?.activo || !actual) return;
    const otros = actual.secuencia.filter((t) => t !== g.id);
    const cajas = [];
    for (const t of otros) {
      const el = t === SEPARADOR ? separadorRef.current : elementos.current.get(t);
      if (!el) return; // todavía no se dibujó: en el próximo movimiento
      const r = el.getBoundingClientRect();
      cajas.push({ cx: r.left + r.width / 2, cy: r.top + r.height / 2, separador: t === SEPARADOR || esEspacio(t) });
    }
    const nueva = insertarEn(actual.secuencia, g.id, indiceDestino(cajas, { x: g.x, y: g.y }, props.current.acostados));
    if (nueva.some((t, i) => t !== actual.secuencia[i])) {
      actual = { ...actual, secuencia: nueva };
      setArrastre(actual);
    }
  };

  const bucle = () => {
    if (!g?.activo) return;
    const fila = filaRef.current;
    if (fila) {
      const r = fila.getBoundingClientRect();
      const v = g.x < r.left + BORDE ? -(r.left + BORDE - g.x) : g.x > r.right - BORDE ? g.x - (r.right - BORDE) : 0;
      if (v) {
        fila.scrollLeft += Math.max(-14, Math.min(14, Math.round(v / 3)));
        recalcular();
        trasladar();
      }
    }
    g.raf = requestAnimationFrame(bucle);
  };

  const empezar = () => {
    const el = elementos.current.get(g.id);
    const fila = filaRef.current;
    if (!el || !fila || !props.current.habilitado) { terminar(false); return; }
    g.activo = true;
    g.left0 = el.offsetLeft;
    g.top0 = el.offsetTop;
    g.scroll0 = fila.scrollLeft;
    g.inicial = props.current.secuencia;
    actual = { id: g.id, secuencia: props.current.secuencia, tactil: g.tactil };
    setArrastre(actual);
    navigator.vibrate?.(12);
    g.raf = requestAnimationFrame(bucle);
  };

  const posicionar = (x, y, e) => {
    g.x = x;
    g.y = y;
    if (!g.activo) {
      const d = Math.hypot(g.x - g.x0, g.y - g.y0);
      if (g.tactil) { if (d > TOLERANCIA_TACTIL) terminar(false); return; } // es un deslizamiento: lo hace el navegador
      if (d <= UMBRAL_MOUSE) return;
      empezar();
      if (!g?.activo) return;
    }
    if (e.cancelable) e.preventDefault();
    recalcular();
    trasladar();
  };

  // Mouse y lápiz: eventos de puntero
  const mover = (e) => { if (g && e.pointerId === g.pointerId) posicionar(e.clientX, e.clientY, e); };
  const soltar = (e) => { if (g && e.pointerId === g.pointerId) terminar(true); };
  const cancelar = (e) => { if (g && e.pointerId === g.pointerId) terminar(false); };

  // Dedo: eventos táctiles. Siguen llegando aunque el navegador haya tomado el
  // gesto (pointercancel), y mientras se arrastra la fila no se desliza con el
  // dedo (overflow hidden): así anda aunque el touchmove no se pueda cancelar.
  // Se escuchan en el nodo donde empezó el toque: los eventos van siempre ahí,
  // aunque React lo haya sacado de la página al reordenar (y ya no suban a window).
  const dedo = (e) => [...e.changedTouches].find((t) => t.identifier === g?.toque) ?? null;
  const moverDedo = (e) => { const t = dedo(e); if (t) posicionar(t.clientX, t.clientY, e); };
  const soltarDedo = (e) => { if (dedo(e)) terminar(true); };
  const cancelarDedo = (e) => { if (dedo(e)) terminar(false); };

  function terminar(guardar) {
    if (!g) return;
    const fin = g;
    g = null;
    clearTimeout(fin.timer);
    cancelAnimationFrame(fin.raf);
    window.removeEventListener("pointermove", mover);
    window.removeEventListener("pointerup", soltar);
    window.removeEventListener("pointercancel", cancelar);
    fin.nodo?.removeEventListener("touchmove", moverDedo);
    fin.nodo?.removeEventListener("touchend", soltarDedo);
    fin.nodo?.removeEventListener("touchcancel", cancelarDedo);
    if (!fin.activo) return;
    const el = elementos.current.get(fin.id);
    if (el) el.style.translate = "";
    // El clic que sigue al soltar no abre la tarjeta del libro
    suprimirClick = true;
    setTimeout(() => { suprimirClick = false; }, 0); // el clic, si llega, llega antes
    const resultado = actual;
    actual = null;
    setArrastre(null);
    // Si se movió algo (aunque sea entre los sin lugar: quien lo recibe decide si cambia el orden)
    const movido = resultado && resultado.secuencia.some((t, i) => t !== fin.inicial[i]);
    if (guardar && movido) props.current.onSoltar(resultado.secuencia, fin.id);
  }

  return {
    activo: () => Boolean(g?.activo),
    enCurso: () => Boolean(g),
    trasladar,
    terminar,
    apretar(e, id) {
      if (!props.current.habilitado || g || (e.pointerType === "mouse" && e.button !== 0)) return;
      const tactil = e.pointerType === "touch";
      g = { id, pointerId: e.pointerId, tactil, toque: null, x0: e.clientX, y0: e.clientY, x: e.clientX, y: e.clientY, activo: false };
      if (tactil) {
        const este = g;
        g.timer = setTimeout(() => { if (g === este) empezar(); }, ESPERA_TACTIL);
      } else {
        window.addEventListener("pointermove", mover, { passive: false });
        window.addEventListener("pointerup", soltar);
        window.addEventListener("pointercancel", cancelar);
      }
    },
    /** El touchstart llega justo después del pointerdown: de ahí salen qué dedo seguir y dónde escucharlo. */
    tocar(e) {
      if (!g?.tactil || g.toque != null) return;
      const t = e.changedTouches[0];
      if (!t) return;
      g.toque = t.identifier;
      g.nodo = e.target;
      g.nodo.addEventListener("touchmove", moverDedo, { passive: false });
      g.nodo.addEventListener("touchend", soltarDedo);
      g.nodo.addEventListener("touchcancel", cancelarDedo);
    },
    filtrarClick(e) {
      if (!suprimirClick) return;
      suprimirClick = false;
      e.preventDefault();
      e.stopPropagation();
    },
  };
}
