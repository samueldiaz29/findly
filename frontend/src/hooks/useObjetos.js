import { useCallback, useEffect, useMemo, useState } from "react";
import { getObjetos } from "../services/objetosService";

export default function useObjetos() {
  const [items, setItems] = useState([]); const [sourceItems, setSourceItems] = useState([]);
  const [nombre, setNombre] = useState(""); const [estadoSeleccionado, setEstadoSeleccionado] = useState("Todos");
  const [, setQuery] = useState({ nombre: "", estado: "Todos" });
  const [loading, setLoading] = useState(true); const [error, setError] = useState("");
  const load = useCallback(async (filters = { nombre: "", estado: "Todos" }) => {
    setLoading(true); setError("");
    const applyFilters = (rows) => rows.filter((item) =>
      (!filters.nombre || item.nombre.toLocaleLowerCase().includes(filters.nombre.trim().toLocaleLowerCase())) &&
      (filters.estado === "Todos" || item.estado === filters.estado.toLowerCase())
    );
    try {
      const result = await getObjetos(filters);
      setSourceItems(result.items);
      setItems(applyFilters(result.items));
    } catch (err) {
      setError(err.message || "No se pudo conectar con el backend.");
      setSourceItems([]);
      setItems([]);
    }
    finally { setLoading(false); }
  }, []);
  useEffect(() => { Promise.resolve().then(() => load()); }, [load]);
  const search = useCallback((event, overrides = {}) => { event?.preventDefault(); const next = { nombre: overrides.nombre ?? nombre, estado: overrides.estado ?? estadoSeleccionado }; setQuery(next); load(next); }, [nombre, estadoSeleccionado, load]);
  const counts = useMemo(() => Object.fromEntries(["perdido", "reservado", "entregado", "eliminado"].map((status) => [status, sourceItems.filter((item) => item.estado === status).length])), [sourceItems]);
  const clear = useCallback(() => { setNombre(""); setEstadoSeleccionado("Todos"); const next = { nombre: "", estado: "Todos" }; setQuery(next); load(next); }, [load]);
  return { items, counts, nombre, setNombre, estadoSeleccionado, setEstadoSeleccionado, loading, error, search, clear };
}
