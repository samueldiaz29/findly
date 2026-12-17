import { useEffect, useState } from "react";
import { getObjetoById } from "../services/objetosService";

export default function useObjetoDetalle(id, token, revision = 0) {
  const clave = `${id}:${revision}`;
  const [resultado, setResultado] = useState(null);

  useEffect(() => {
    const controller = new AbortController();
    getObjetoById(id, token, controller.signal)
      .then((objeto) => {
        if (!controller.signal.aborted) setResultado({ clave, objeto, error: "" });
      })
      .catch((error) => {
        if (!controller.signal.aborted) setResultado({ clave, objeto: null, error: error.message });
      });
    return () => controller.abort();
  }, [clave, id, token]);

  const actual = resultado?.clave === clave ? resultado : null;
  return { objeto: actual?.objeto, error: actual?.error, cargando: !actual };
}
