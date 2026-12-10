import { API_BASE_URL } from "../api/apiUtil";
import { mapObjeto } from "../mappers/objetoMapper";

export async function getObjetos({ nombre = "", estado = "Todos" } = {}) {
  const params = new URLSearchParams();
  if (nombre.trim()) params.set("texto", nombre.trim());
  if (estado && estado !== "Todos") params.set("estado", estado);
  const path = `/api/v1/objetos${params.size ? `?${params}` : ""}`;
  const response = await fetch(`${API_BASE_URL}${path}`, { headers: { Accept: "application/json" } });
  if (!response.ok) throw new Error(`La API respondió con el error ${response.status}.`);
  const payload = await response.json();
  if (payload?.success === false || payload?.Success === false) throw new Error(payload?.message ?? payload?.Message ?? "La API no pudo consultar los objetos.");
  const root = payload?.data ?? payload?.Data ?? payload;
  const rows = Array.isArray(root) ? root : root?.items ?? root?.Items ?? root?.content ?? root?.Content ?? root?.data ?? root?.Data ?? [];
  if (!Array.isArray(rows)) throw new Error("La API devolvió una lista de objetos con formato inesperado.");
  return { items: rows.map(mapObjeto), total: root?.total ?? root?.Total ?? rows.length, summary: payload?.summary ?? payload?.Summary ?? root?.summary ?? root?.Summary ?? null };
}
