import { useCallback, useRef } from "react";
import { toApiError } from "./errors";
import { newId } from "../domain/ids";

/**
 * Envuelve una mutación que registra un evento (sacar, devolver, mover) para
 * que un doble toque o un reintento no la repitan:
 *  - mientras hay un envío en curso, los toques extra se ignoran;
 *  - cada acción lleva un clientRequestId; si falló la red (no se sabe si el
 *    servidor llegó a guardarla) el reintento reusa el mismo y el servidor no
 *    registra otro evento. Si el servidor respondió, la próxima es otra acción.
 * Devuelve [ejecutar(args) → Promise<resultado>, estado]; rechaza con ApiError.
 */
export function useOperacion(useMutation) {
  const [trigger, state] = useMutation();
  const clave = useRef(null);
  const enCurso = useRef(false);

  const ejecutar = useCallback(async (args) => {
    if (enCurso.current) return null;
    enCurso.current = true;
    clave.current ??= newId();
    try {
      const r = await trigger({ ...args, clientRequestId: clave.current }).unwrap();
      clave.current = null;
      return r;
    } catch (e) {
      const err = toApiError(e);
      if (err.status !== 0) clave.current = null;
      throw err;
    } finally {
      enCurso.current = false;
    }
  }, [trigger]);

  return [ejecutar, state];
}
