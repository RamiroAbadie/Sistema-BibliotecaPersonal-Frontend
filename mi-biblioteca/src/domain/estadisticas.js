// ── Estadísticas: cuentas y frases para la pantalla de Números ───────────────
// Los números llegan calculados del backend (/api/estadisticas). Acá viven las
// equivalencias divertidas (cuánto miden o pesan los libros, cuánto lleva
// leerlos), las banderas de los países y algunas frases.

import { normalize } from "./text";

const numero = new Intl.NumberFormat("es-AR");
const numero1 = new Intl.NumberFormat("es-AR", { maximumFractionDigits: 1 });

/** 12096 → «12.096». */
export const formatoNumero = (n) => numero.format(Math.round(Number(n) || 0));

/** Porcentaje entero de a sobre b (0 si b es 0). */
export const porcentaje = (a, b) => (b > 0 ? Math.round((100 * a) / b) : 0);

// ── Equivalencias ────────────────────────────────────────────────────────────
// Aproximaciones de un libro común de bolsillo o tapa blanda.

/** Milímetros de lomo por página (papel de ~0,11 mm por hoja) y por las tapas. */
export const MM_POR_PAGINA = 0.055;
export const MM_TAPAS = 3;
/** Gramos por página y por las tapas. */
export const GRAMOS_POR_PAGINA = 1;
export const GRAMOS_TAPAS = 50;
/** Minutos por página leyendo de corrido. */
export const MINUTOS_POR_PAGINA = 1.2;
/** Para los libros sin páginas cargadas, si no hay ninguno con páginas. */
const PAGINAS_POR_DEFECTO = 200;

/**
 * Páginas totales estimadas: las cargadas, más el promedio por cada libro sin
 * páginas (así una biblioteca a medio cargar no parece más chica).
 */
export function paginasEstimadas({ libros, paginas, librosConPaginas }) {
  const promedio = librosConPaginas > 0 ? paginas / librosConPaginas : PAGINAS_POR_DEFECTO;
  return paginas + promedio * Math.max(0, libros - librosConPaginas);
}

const ALTURAS = [ // cm
  { valor: 10, uno: "una taza", varios: "tazas" },
  { valor: 25, uno: "un gato sentado", varios: "gatos sentados" },
  { valor: 100, uno: "una guitarra", varios: "guitarras" },
  { valor: 200, uno: "una puerta", varios: "puertas" },
  { valor: 550, uno: "una jirafa", varios: "jirafas" },
  { valor: 6750, uno: "el Obelisco", varios: "Obeliscos" },
  { valor: 33000, uno: "la Torre Eiffel", varios: "Torres Eiffel" },
];

const PESOS = [ // kg
  { valor: 1, uno: "un paquete de yerba", varios: "paquetes de yerba" },
  { valor: 4, uno: "un gato", varios: "gatos" },
  { valor: 15, uno: "un perro mediano", varios: "perros medianos" },
  { valor: 70, uno: "una persona", varios: "personas" },
  { valor: 600, uno: "una vaca", varios: "vacas" },
  { valor: 1300, uno: "un auto", varios: "autos" },
];

/**
 * «como una guitarra», «como 3 jirafas»: la referencia más grande que la
 * cantidad alcanza (con un margen, para decir «como una guitarra» con 93 cm).
 */
export function comparar(cantidad, referencias) {
  if (!(cantidad > 0)) return null;
  const ref = [...referencias].reverse().find((r) => cantidad >= r.valor * 0.8) ?? referencias[0];
  const veces = cantidad / ref.valor;
  if (veces < 1.25) return veces < 0.8 ? `casi ${ref.uno}` : `como ${ref.uno}`;
  const n = veces < 10 ? Math.round(veces * 2) / 2 : Math.round(veces);
  return `como ${numero1.format(n)} ${ref.varios}`;
}

/** «93 cm», «2,4 m», «1,2 km». */
export function formatoAltura(cm) {
  if (cm < 100) return `${Math.round(cm)} cm`;
  if (cm < 100000) return `${numero1.format(cm / 100)} m`;
  return `${numero1.format(cm / 100000)} km`;
}

/** «850 g», «16,6 kg», «1,3 toneladas». */
export function formatoPeso(kg) {
  if (kg < 1) return `${Math.round(kg * 1000)} g`;
  if (kg < 1000) return `${numero1.format(kg)} kg`;
  return `${numero1.format(kg / 1000)} toneladas`;
}

/** «45 minutos», «8 horas», «3 días», «2 meses», «1 año y 4 meses». */
export function formatoDuracion(horas) {
  if (horas < 1) return `${Math.max(1, Math.round(horas * 60))} minutos`;
  if (horas < 48) {
    const h = Math.round(horas);
    return `${h} ${h === 1 ? "hora" : "horas"}`;
  }
  return formatoDias(horas / 24);
}

/** «5 días», «3 semanas», «2 meses», «1 año y 4 meses». */
export function formatoDias(dias) {
  const d = Math.max(1, Math.round(dias));
  if (d < 14) return `${d} ${d === 1 ? "día" : "días"}`;
  if (d < 60) return `${Math.round(d / 7)} semanas`;
  const meses = Math.round(d / 30.44);
  if (meses < 12) return `${meses} meses`;
  const anios = Math.floor(meses / 12);
  const resto = meses % 12;
  const a = `${anios} ${anios === 1 ? "año" : "años"}`;
  return resto ? `${a} y ${resto} ${resto === 1 ? "mes" : "meses"}` : a;
}

/**
 * Las tres curiosidades del encabezado: cuánto miden apilados, cuánto pesan y
 * cuánto lleva leerlos. null si no hay libros.
 */
export function equivalencias(totales) {
  if (!totales?.libros) return null;
  const paginas = paginasEstimadas(totales);
  const alturaCm = (paginas * MM_POR_PAGINA + totales.libros * MM_TAPAS) / 10;
  const pesoKg = (paginas * GRAMOS_POR_PAGINA + totales.libros * GRAMOS_TAPAS) / 1000;
  const horas = (paginas * MINUTOS_POR_PAGINA) / 60;
  const peliculas = Math.round(horas / 2);
  return {
    estimado: totales.librosConPaginas < totales.libros,
    altura: { valor: formatoAltura(alturaCm), comparacion: comparar(alturaCm, ALTURAS) },
    peso: { valor: formatoPeso(pesoKg), comparacion: comparar(pesoKg, PESOS) },
    lectura: {
      valor: formatoDuracion(horas),
      comparacion: horas >= 48
        ? `${formatoNumero(Math.round(horas))} horas sin dormir`
        : peliculas >= 2 ? `como ver ${peliculas} películas seguidas` : "una tarde larga de lectura",
    },
  };
}

/** Páginas por día del ritmo de lectura que se usa para la pila de pendientes. */
export const PAGINAS_POR_DIA = 30;

/** «A 30 páginas por día, terminás en 1 año y 2 meses». null si no hay páginas pendientes. */
export function ritmoPendientes(paginasSinLeer, porDia = PAGINAS_POR_DIA) {
  if (!(paginasSinLeer > 0)) return null;
  return `A ${porDia} páginas por día, se lee toda en ${formatoDias(paginasSinLeer / porDia)}.`;
}

// ── Familia ──────────────────────────────────────────────────────────────────

/** El perfil con más acciones registradas (null si nadie hizo nada todavía). */
export function masMovedizo(perfiles) {
  return (perfiles ?? []).reduce((mejor, p) => (p.movimientos > (mejor?.movimientos ?? 0) ? p : mejor), null);
}

/** Los tres perfiles que más leyeron, para el podio (sin los que no leyeron nada). */
export function podio(perfiles) {
  return [...(perfiles ?? [])]
    .filter((p) => p.leidos > 0)
    .sort((a, b) => b.leidos - a.leidos || b.paginasLeidas - a.paginasLeidas)
    .slice(0, 3);
}

// ── Abecedario ───────────────────────────────────────────────────────────────

/** Las letras (sin el «#») con las que no empieza ningún título. */
export function letrasFaltantes(abecedario) {
  return (abecedario ?? []).filter((l) => l.letra !== "#" && l.libros === 0).map((l) => l.letra);
}

/** «K, Ñ y X». */
export function enumerar(items) {
  if (items.length <= 1) return items.join("");
  return `${items.slice(0, -1).join(", ")} y ${items.at(-1)}`;
}

// ── Banderas ─────────────────────────────────────────────────────────────────

const PAISES = {
  AR: ["argentina"], UY: ["uruguay"], CL: ["chile"], BR: ["brasil", "brazil"], PY: ["paraguay"], BO: ["bolivia"],
  PE: ["peru"], CO: ["colombia"], VE: ["venezuela"], EC: ["ecuador"], MX: ["mexico"], CU: ["cuba"],
  GT: ["guatemala"], HN: ["honduras"], SV: ["el salvador"], NI: ["nicaragua"], CR: ["costa rica"], PA: ["panama"],
  DO: ["republica dominicana"], PR: ["puerto rico"], ES: ["espana"], PT: ["portugal"],
  US: ["estados unidos", "eeuu", "ee uu", "usa", "estados unidos de america"], CA: ["canada"],
  GB: ["reino unido", "inglaterra", "escocia", "gales", "gran bretana", "irlanda del norte"], IE: ["irlanda"],
  FR: ["francia"], IT: ["italia"], DE: ["alemania"], AT: ["austria"], CH: ["suiza"], BE: ["belgica"],
  NL: ["paises bajos", "holanda"], LU: ["luxemburgo"], SE: ["suecia"], NO: ["noruega"], DK: ["dinamarca"],
  FI: ["finlandia"], IS: ["islandia"], PL: ["polonia"], CZ: ["republica checa", "chequia"], SK: ["eslovaquia"],
  HU: ["hungria"], RO: ["rumania"], BG: ["bulgaria"], GR: ["grecia"], HR: ["croacia"], RS: ["serbia"],
  SI: ["eslovenia"], BA: ["bosnia", "bosnia y herzegovina"], AL: ["albania"], EE: ["estonia"], LV: ["letonia"],
  LT: ["lituania"], UA: ["ucrania"], RU: ["rusia"], BY: ["bielorrusia"], TR: ["turquia"], IL: ["israel"],
  PS: ["palestina"], LB: ["libano"], SY: ["siria"], IQ: ["irak", "iraq"], IR: ["iran"], AF: ["afganistan"],
  PK: ["pakistan"], IN: ["india"], CN: ["china"], JP: ["japon"], KR: ["corea del sur", "corea"], VN: ["vietnam"],
  TH: ["tailandia"], PH: ["filipinas"], ID: ["indonesia"], AU: ["australia"], NZ: ["nueva zelanda"],
  EG: ["egipto"], MA: ["marruecos"], DZ: ["argelia"], NG: ["nigeria"], KE: ["kenia"], ZA: ["sudafrica"],
  SN: ["senegal"], ET: ["etiopia"],
};

const CODIGO_DE = Object.fromEntries(Object.entries(PAISES).flatMap(([codigo, nombres]) => nombres.map((n) => [n, codigo])));

/** Emoji de la bandera de un país por su nombre en español; null si no se conoce. */
export function banderaDe(nombre) {
  const codigo = CODIGO_DE[normalize(nombre)];
  if (!codigo) return null;
  return String.fromCodePoint(...[...codigo].map((c) => 0x1f1e6 + c.charCodeAt(0) - 65));
}
