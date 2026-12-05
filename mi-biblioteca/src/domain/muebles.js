// ── Lugares y la forma de cada mueble ────────────────────────────────────────
// Un lugar (biblioteca, mesa, caja, pila) tiene partes (estantes) ubicadas en
// una grilla: columna desde la izquierda y fila desde abajo, ancho y alto en
// celdas. Mismo modelo que el backend: el número de estante sale de la
// posición (1 = abajo a la izquierda).

export const MAX_COLUMNAS = 12;
export const MAX_FILAS = 40;
export const MAX_ESTANTES = 40;
/** Ancho de un estante de una columna clásica: más ancho que alto. */
export const ANCHO_CLASICO = 2;
/** Proporción ancho/alto de una celda en el dibujo. */
export const CELDA = 1.4;
/** Un mueble de una sola fila (cajas, una mesa) no se dibuja más chato que esto. */
export const PROPORCION_MAX = 3.2;

export const TIPOS = {
  BIBLIOTECA: {
    nombre: "Biblioteca", descripcion: "Biblioteca o estantería", parte: "estante", partes: "estantes", una: "Un estante", femenino: false,
    ejemplo: "Por ejemplo: Living, Cuarto de Ana…",
  },
  MESA: {
    nombre: "Mesa", descripcion: "Mesa, escritorio o mesa de luz", parte: "nivel", partes: "niveles", una: "Una superficie", femenino: false,
    ejemplo: "Por ejemplo: Mesa ratona, Mesa de luz de Ana…",
  },
  CAJA: {
    nombre: "Caja", descripcion: "Caja, cajón o canasto", parte: "caja", partes: "cajas", una: "Una caja", femenino: true,
    ejemplo: "Por ejemplo: Cajas del garaje, Cajonera…",
  },
  PILA: {
    nombre: "Pila", descripcion: "En el piso, un sillón o donde sea", parte: "pila", partes: "pilas", una: "Una pila", femenino: true,
    ejemplo: "Por ejemplo: Al lado del sillón…",
  },
};

export const tipoDe = (b) => TIPOS[b?.tipo] ?? TIPOS.BIBLIOTECA;

/** La forma del lugar en pocas palabras: «6 estantes», «3 pilas», «Una superficie». */
export function formaTexto(b) {
  const t = tipoDe(b);
  const n = b?.estantes?.length ?? 0;
  return n === 1 ? t.una : `${n} ${n === 1 ? t.parte : t.partes}`;
}

/** Terminaciones de mueble frecuentes. null = la madera del tema (cambia con el modo oscuro). */
export const COLORES = [
  { color: null, nombre: "Madera (la de la app)" },
  { color: "#E2C08D", nombre: "Pino" },
  { color: "#C9A06A", nombre: "Roble" },
  { color: "#8A5A35", nombre: "Cedro" },
  { color: "#5B3A24", nombre: "Nogal" },
  { color: "#3B2A20", nombre: "Wengué" },
  { color: "#F2EFE8", nombre: "Blanco" },
  { color: "#9A9C9E", nombre: "Gris" },
  { color: "#2B2B2B", nombre: "Negro" },
  { color: "#8FA68E", nombre: "Verde salvia" },
  { color: "#3E5C76", nombre: "Azul" },
  { color: "#A23B2E", nombre: "Rojo" },
  { color: "#D9A441", nombre: "Mostaza" },
];

export const nombreColor = (c) => COLORES.find((x) => x.color?.toUpperCase() === c?.toUpperCase())?.nombre ?? (c ? "Color propio" : COLORES[0].nombre);

/**
 * Colores para dibujar un mueble: el marco, un tono claro (cantos), uno
 * oscuro (sombra de la tabla) y el fondo de cada estante. Sin color se usa
 * la madera del tema tal como antes.
 */
export function paleta(color, colorEstante) {
  const base = color ?? "var(--mui-palette-madera-main)";
  const marco = base;
  const claro = color ? `color-mix(in srgb, ${base} 55%, white)` : "var(--mui-palette-madera-light)";
  const oscuro = color ? `color-mix(in srgb, ${base} 65%, black)` : "var(--mui-palette-madera-dark)";
  // El fondo es un tinte del mueble sobre el papel: con muebles oscuros los lomos se siguen viendo
  let fondo = color ? `color-mix(in srgb, ${base} 58%, var(--mui-palette-background-paper))` : "var(--mui-palette-madera-fondo)";
  if (colorEstante) fondo = colorEstante;
  return { marco, claro, oscuro, fondo };
}

// ── Grilla ───────────────────────────────────────────────────────────────────

export function dimensiones(estantes) {
  let columnas = 0, filas = 0;
  for (const e of estantes ?? []) {
    columnas = Math.max(columnas, e.columna + e.ancho);
    filas = Math.max(filas, e.fila + e.alto);
  }
  return { columnas, filas };
}

/** Estantes de un backend anterior (sin grilla): una columna, de abajo hacia arriba. */
export function conGrilla(estantes) {
  if ((estantes ?? []).every((e) => e.columna != null)) return estantes ?? [];
  return [...estantes].sort((a, b) => a.estante - b.estante)
    .map((e, i) => ({ ...e, columna: 0, fila: i, ancho: ANCHO_CLASICO, alto: 1 }));
}

/** Ubicación CSS grid de un estante (las filas de CSS cuentan desde arriba). */
export function areaCss(e, filas) {
  return {
    gridColumn: `${e.columna + 1} / span ${e.ancho}`,
    gridRow: `${filas - e.fila - e.alto + 1} / span ${e.alto}`,
  };
}

/** Orden de lectura: de arriba hacia abajo y de izquierda a derecha. */
export function ordenLectura(estantes) {
  return [...(estantes ?? [])].sort((a, b) => (b.fila + b.alto) - (a.fila + a.alto) || a.columna - b.columna);
}

/** Orden del número de estante: de abajo hacia arriba y de izquierda a derecha. */
export function ordenNumero(estantes) {
  return [...(estantes ?? [])].sort((a, b) => a.fila - b.fila || a.columna - b.columna);
}

/** Una sola columna de estantes del mismo ancho, uno arriba del otro (sin huecos). */
export function esColumnaSimple(estantes) {
  const { columnas } = dimensiones(estantes);
  const orden = ordenNumero(estantes);
  return orden.every((e, i) => e.columna === 0 && e.ancho === columnas && (i === 0 ? e.fila === 0 : e.fila === orden[i - 1].fila + orden[i - 1].alto));
}

const ocupa = (e, c, f) => c >= e.columna && c < e.columna + e.ancho && f >= e.fila && f < e.fila + e.alto;
const seEncima = (a, b) => a.columna < b.columna + b.ancho && b.columna < a.columna + a.ancho && a.fila < b.fila + b.alto && b.fila < a.fila + a.alto;

export function estanteEn(estantes, columna, fila) {
  return estantes.find((e) => ocupa(e, columna, fila)) ?? null;
}

/** ¿Entra este rectángulo sin encimarse con otro (salvo los indicados)? */
export function hayLugar(estantes, rect, ignorar = []) {
  if (rect.columna < 0 || rect.fila < 0 || rect.ancho < 1 || rect.alto < 1) return false;
  if (rect.columna + rect.ancho > MAX_COLUMNAS || rect.fila + rect.alto > MAX_FILAS) return false;
  return estantes.every((e) => ignorar.includes(e) || !seEncima(e, rect));
}

/** Corre todo para que no queden márgenes vacíos abajo ni a la izquierda. */
export function normalizar(estantes) {
  if (!estantes.length) return estantes;
  const dx = Math.min(...estantes.map((e) => e.columna));
  const dy = Math.min(...estantes.map((e) => e.fila));
  if (!dx && !dy) return estantes;
  return estantes.map((e) => ({ ...e, columna: e.columna - dx, fila: e.fila - dy }));
}

/** Etiqueta que va a tener cada parte, como la calcula el backend. */
export function etiquetaPrevista(e, numero, total, tipo) {
  const nombre = e.nombre?.trim();
  if (nombre) return nombre;
  if (total <= 1) return null;
  const parte = (TIPOS[tipo] ?? TIPOS.BIBLIOTECA).parte;
  return `${parte[0].toUpperCase()}${parte.slice(1)} ${numero}`;
}

/** { clave → número } según la posición actual (1 = abajo a la izquierda). */
export function numeros(estantes) {
  const map = new Map();
  ordenNumero(estantes).forEach((e, i) => map.set(e.clave, i + 1));
  return map;
}

// ── Modelos para empezar ─────────────────────────────────────────────────────

const rect = (columna, fila, ancho = 1, alto = 1) => ({ columna, fila, ancho, alto });

export const MODELOS = {
  BIBLIOTECA: [
    { id: "columna", nombre: "Estantes uno arriba del otro", param: "estantes", def: 5, max: 20,
      armar: (n) => Array.from({ length: n }, (_, i) => rect(0, i, ANCHO_CLASICO)) },
    { id: "dos", nombre: "Dos cuerpos", param: "estantes por lado", def: 4, max: 20,
      armar: (n) => Array.from({ length: n }, (_, i) => [rect(0, i, ANCHO_CLASICO), rect(ANCHO_CLASICO, i, ANCHO_CLASICO)]).flat() },
    { id: "cubos", nombre: "Cubos", param: "por lado", def: 3, max: 6,
      armar: (n) => Array.from({ length: n * n }, (_, i) => rect(i % n, Math.floor(i / n))) },
    { id: "escalera", nombre: "Escalera", param: "escalones", def: 4, max: 6,
      // cada estante es una celda más angosto que el de abajo, apoyado a la izquierda
      armar: (n) => Array.from({ length: n }, (_, i) => rect(0, i, n - i)) },
    { id: "alto", nombre: "Con un estante alto abajo", param: "estantes", def: 5, max: 20,
      armar: (n) => [rect(0, 0, ANCHO_CLASICO, 2), ...Array.from({ length: Math.max(0, n - 1) }, (_, i) => rect(0, i + 2, ANCHO_CLASICO))] },
  ],
  MESA: [
    { id: "una", nombre: "Una superficie", armar: () => [rect(0, 0, 3)] },
    { id: "niveles", nombre: "Con niveles abajo", param: "niveles", def: 2, max: 4,
      armar: (n) => Array.from({ length: n }, (_, i) => rect(0, i, 3)) },
  ],
  CAJA: [
    { id: "una", nombre: "Una caja", armar: () => [rect(0, 0, 2)] },
    { id: "fila", nombre: "Cajas una al lado de la otra", param: "cajas", def: 3, max: 8,
      armar: (n) => Array.from({ length: n }, (_, i) => rect(i * 2, 0, 2)) },
    { id: "cajonera", nombre: "Cajonera", param: "cajones", def: 3, max: 10,
      armar: (n) => Array.from({ length: n }, (_, i) => rect(0, i, 2)) },
  ],
  PILA: [
    { id: "una", nombre: "Una pila", armar: () => [rect(0, 0, 1)] },
    { id: "varias", nombre: "Varias pilas", param: "pilas", def: 3, max: 8,
      armar: (n) => Array.from({ length: n }, (_, i) => rect(i, 0, 1)) },
  ],
};

/**
 * Aplica un modelo conservando los estantes que ya existen (y sus libros):
 * se reparten en orden de número sobre las posiciones nuevas. Devuelve
 * también los que quedan afuera, para avisar si alguno tiene libros.
 */
export function aplicarModelo(actuales, posiciones) {
  const viejos = ordenNumero(actuales);
  const nuevos = ordenNumero(posiciones).map((p, i) => {
    const v = viejos[i];
    return v ? { ...v, ...p } : { ...p, clave: nuevaClave(), idUbicacion: null, nombre: "", color: null, cantidadLibros: 0, cantidadFuera: 0 };
  });
  return { estantes: nuevos, quitados: viejos.slice(posiciones.length) };
}

let secuencia = 0;
export const nuevaClave = () => `n${++secuencia}`;

/** Estantes del backend → estado del editor (con una clave estable). */
export function paraEditar(estantes) {
  return conGrilla(estantes).map((e) => ({
    clave: `u${e.idUbicacion}`, idUbicacion: e.idUbicacion,
    columna: e.columna, fila: e.fila, ancho: e.ancho, alto: e.alto,
    nombre: e.nombre ?? "", color: e.color ?? null,
    cantidadLibros: e.cantidadLibros ?? 0, cantidadFuera: e.cantidadFuera ?? 0,
  }));
}

/** Estado del editor → lo que espera el backend. */
export function paraGuardar(estantes) {
  return estantes.map((e) => ({
    idUbicacion: e.idUbicacion ?? null, columna: e.columna, fila: e.fila, ancho: e.ancho, alto: e.alto,
    nombre: e.nombre?.trim() || null, color: e.color ?? null,
  }));
}

export const tieneLibros = (e) => (e.cantidadLibros ?? 0) + (e.cantidadFuera ?? 0) > 0;

// ── Edición de un estante ────────────────────────────────────────────────────
// Cada operación devuelve la lista nueva, o null si no se puede.

const reemplazar = (estantes, viejo, ...nuevos) => estantes.flatMap((e) => (e === viejo ? nuevos : [e]));

/** Duplica la resolución de la grilla en un eje (para poder partir un estante de 1 celda). */
function refinar(estantes, eje) {
  return estantes.map((e) => (eje === "x"
    ? { ...e, columna: e.columna * 2, ancho: e.ancho * 2 }
    : { ...e, fila: e.fila * 2, alto: e.alto * 2 }));
}

/**
 * Parte un estante en dos: "lado" = uno al lado del otro, "arriba" = uno
 * arriba del otro. El de la izquierda (o el de abajo) se queda con los libros.
 */
export function dividir(estantes, clave, como) {
  let lista = estantes;
  let e = lista.find((x) => x.clave === clave);
  if (!e || lista.length >= MAX_ESTANTES) return null;
  const eje = como === "lado" ? "x" : "y";
  const medida = eje === "x" ? e.ancho : e.alto;
  if (medida < 2) {
    const { columnas, filas } = dimensiones(lista);
    if ((eje === "x" ? columnas : filas) * 2 > (eje === "x" ? MAX_COLUMNAS : MAX_FILAS)) return null;
    lista = refinar(lista, eje);
    e = lista.find((x) => x.clave === clave);
  }
  const nuevo = { clave: nuevaClave(), idUbicacion: null, nombre: "", color: e.color, cantidadLibros: 0, cantidadFuera: 0 };
  if (eje === "x") {
    const a = Math.ceil(e.ancho / 2);
    return reemplazar(lista, e, { ...e, ancho: a }, { ...nuevo, columna: e.columna + a, fila: e.fila, ancho: e.ancho - a, alto: e.alto });
  }
  const a = Math.ceil(e.alto / 2);
  return reemplazar(lista, e, { ...e, alto: a }, { ...nuevo, columna: e.columna, fila: e.fila + a, ancho: e.ancho, alto: e.alto - a });
}

const LADOS = {
  izquierda: { dx: -1, dy: 0 }, derecha: { dx: 1, dy: 0 }, arriba: { dx: 0, dy: 1 }, abajo: { dx: 0, dy: -1 },
};

/** El vecino con el que se puede unir por ese lado: comparte el borde completo. */
export function vecinoParaUnir(estantes, clave, lado) {
  const e = estantes.find((x) => x.clave === clave);
  if (!e) return null;
  return estantes.find((o) => {
    if (o === e) return false;
    if (lado === "derecha") return o.columna === e.columna + e.ancho && o.fila === e.fila && o.alto === e.alto;
    if (lado === "izquierda") return o.columna + o.ancho === e.columna && o.fila === e.fila && o.alto === e.alto;
    if (lado === "arriba") return o.fila === e.fila + e.alto && o.columna === e.columna && o.ancho === e.ancho;
    return o.fila + o.alto === e.fila && o.columna === e.columna && o.ancho === e.ancho;
  }) ?? null;
}

/**
 * Une un estante con su vecino de ese lado. Si los dos tienen libros no se
 * puede (no sabríamos dónde van); se conserva el que tiene libros.
 */
export function unir(estantes, clave, lado) {
  const e = estantes.find((x) => x.clave === clave);
  const o = vecinoParaUnir(estantes, clave, lado);
  if (!e || !o) return null;
  if (tieneLibros(e) && tieneLibros(o)) return { error: "Los dos tienen libros: mové los de uno antes de unirlos." };
  const queda = tieneLibros(o) || (!e.idUbicacion && o.idUbicacion) ? o : e;
  const unido = {
    ...queda,
    columna: Math.min(e.columna, o.columna), fila: Math.min(e.fila, o.fila),
    ancho: LADOS[lado].dx ? e.ancho + o.ancho : e.ancho,
    alto: LADOS[lado].dy ? e.alto + o.alto : e.alto,
    nombre: queda.nombre || (queda === o ? e.nombre : o.nombre),
  };
  return { estantes: estantes.filter((x) => x !== e && x !== o).concat(unido), clave: unido.clave };
}

/** Corre un estante una celda hacia ese lado, si hay lugar. Puede salirse hacia abajo/izquierda: se renormaliza. */
export function mover(estantes, clave, lado) {
  const e = estantes.find((x) => x.clave === clave);
  if (!e) return null;
  const { dx, dy } = LADOS[lado];
  let lista = estantes;
  let destino = { ...e, columna: e.columna + dx, fila: e.fila + dy };
  if (destino.columna < 0 || destino.fila < 0) {
    // corre todo lo demás para hacerle lugar
    const sx = destino.columna < 0 ? 1 : 0, sy = destino.fila < 0 ? 1 : 0;
    lista = lista.map((x) => (x === e ? x : { ...x, columna: x.columna + sx, fila: x.fila + sy }));
    destino = { ...destino, columna: destino.columna + sx, fila: destino.fila + sy };
  }
  if (!hayLugar(lista, destino, [e])) return null;
  return normalizar(lista.map((x) => (x === e ? destino : x)));
}

/** Cambia ancho (crece hacia la derecha) o alto (crece hacia arriba). */
export function redimensionar(estantes, clave, dAncho, dAlto) {
  const e = estantes.find((x) => x.clave === clave);
  if (!e) return null;
  const nuevo = { ...e, ancho: e.ancho + dAncho, alto: e.alto + dAlto };
  if (!hayLugar(estantes, nuevo, [e])) return null;
  return normalizar(estantes.map((x) => (x === e ? nuevo : x)));
}

export function agregarEn(estantes, columna, fila) {
  if (estantes.length >= MAX_ESTANTES) return null;
  const nuevo = { clave: nuevaClave(), idUbicacion: null, columna, fila, ancho: 1, alto: 1, nombre: "", color: null, cantidadLibros: 0, cantidadFuera: 0 };
  if (!hayLugar(estantes, nuevo)) return null;
  return { estantes: normalizar([...estantes, nuevo]), clave: nuevo.clave };
}

/** Agrega uno arriba de todo, del ancho del mueble. */
export function agregarArriba(estantes) {
  const { columnas, filas } = dimensiones(estantes);
  if (filas >= MAX_FILAS || estantes.length >= MAX_ESTANTES) return null;
  const nuevo = { clave: nuevaClave(), idUbicacion: null, columna: 0, fila: filas, ancho: Math.max(1, columnas), alto: 1, nombre: "", color: null, cantidadLibros: 0, cantidadFuera: 0 };
  return { estantes: [...estantes, nuevo], clave: nuevo.clave };
}

export function quitar(estantes, clave) {
  const e = estantes.find((x) => x.clave === clave);
  if (!e || estantes.length <= 1 || tieneLibros(e)) return null;
  return normalizar(estantes.filter((x) => x !== e));
}

// ── Descripción en palabras ──────────────────────────────────────────────────

/**
 * Dónde queda un estante dentro del mueble, para leer sin mirar el dibujo:
 * «Estante 2 de 6, contando desde abajo» en una columna simple, o «Fila 2 de
 * 3 desde abajo, a la izquierda» en un mueble con otra forma.
 */
export function posicionTexto(estante, biblioteca) {
  const estantes = conGrilla(biblioteca?.estantes ?? []);
  const e = estantes.find((x) => x.idUbicacion === estante?.idUbicacion) ?? estante;
  const total = estantes.length;
  if (!e || total <= 1) return "";
  const tipo = tipoDe(biblioteca);
  const Parte = `${tipo.parte[0].toUpperCase()}${tipo.parte.slice(1)}`;
  if (esColumnaSimple(estantes)) {
    if (e.estante === 1) return `${Parte} 1 de ${total}: ${tipo.femenino ? "la" : "el"} de abajo de todo`;
    if (e.estante === total) return `${Parte} ${e.estante} de ${total}: ${tipo.femenino ? "la" : "el"} de arriba de todo`;
    return `${Parte} ${e.estante} de ${total}, contando desde abajo`;
  }
  const { columnas, filas } = dimensiones(estantes);
  // Todos en la misma fila (cajas en fila, pilas): solo importa el lado
  const vertical = filas === e.alto ? ""
    : e.fila === 0 ? "abajo de todo"
      : e.fila + e.alto === filas ? "arriba de todo"
        : `fila ${e.fila + 1} de ${filas} desde abajo`;
  const centro = (e.columna + e.ancho / 2) / columnas;
  const horizontal = e.ancho === columnas ? "" : centro < 0.4 ? "a la izquierda" : centro > 0.6 ? "a la derecha" : "al medio";
  const texto = [vertical, horizontal].filter(Boolean).join(", ");
  return texto ? `${texto[0].toUpperCase()}${texto.slice(1)}` : "";
}
