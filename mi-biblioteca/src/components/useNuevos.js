import { useEffect, useRef } from "react";

/**
 * Qué elementos de una lista llegaron después de que se vio por primera vez
 * (un evento recién registrado, un libro que acaba de salir). Lo que estaba
 * en la primera carga no cuenta como nuevo, ni lo que estaba oculto y se
 * despliega después. `clave` tiene que ser estable (definida fuera del componente).
 */
export function useNuevos(lista, clave) {
  const conocidos = useRef(null);
  useEffect(() => {
    if (!lista) return;
    if (!conocidos.current) conocidos.current = new Set();
    for (const x of lista) conocidos.current.add(clave(x));
  }, [lista, clave]);
  return (x) => conocidos.current != null && !conocidos.current.has(clave(x));
}
