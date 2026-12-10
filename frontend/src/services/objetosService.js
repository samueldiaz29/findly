import { API_BASE_URL } from "../api/apiUtil";
import { mapObjeto } from "../mappers/objetoMapper";

export function toObjetoRequest({ titulo, descripcion, lugarHallazgo, fechaHallazgo, imagenUrl, categoriaId }) {
  return {
    Titulo: titulo.trim(),
    Descripcion: descripcion.trim(),
    LugarHallazgo: lugarHallazgo.trim(),
    FechaHallazgo: `${fechaHallazgo}T00:00:00`,
    ImagenUrl: imagenUrl?.trim() || null,
    CategoriaId: Number(categoriaId),
  };
}

async function readApiMessage(response) {
  const payload = await response.json().catch(() => null);
  if (payload) {
    const errors = payload.errors ?? payload.Errors;
    if (errors) {
      const messages = Object.values(errors).flat().filter(Boolean);
      if (messages.length) return messages.join(" ");
    }
    return payload.message ?? payload.Message ?? payload.title ?? `No se pudo registrar el objeto (${response.status}).`;
  }
  return `No se pudo registrar el objeto (${response.status}).`;
}

export async function getCategorias() {
  const response = await fetch(`${API_BASE_URL}/api/v1/ObjetoCategoria/all`, { headers: { Accept: "application/json" } });
  if (!response.ok) throw new Error(`No se pudieron cargar las categorías (${response.status}).`);
  const payload = await response.json();
  const root = payload?.data ?? payload?.Data ?? payload;
  const rows = Array.isArray(root) ? root : root?.items ?? root?.Items ?? [];
  return rows.map((item) => ({ id: item.id ?? item.Id ?? item.categoriaId ?? item.CategoriaId, nombre: item.nombre ?? item.Nombre })).filter((item) => item.id && item.nombre);
}

export async function getEstados() {
  const response = await fetch(`${API_BASE_URL}/api/v1/ObjetoEstado/all`, { headers: { Accept: "application/json" } });
  if (!response.ok) throw new Error(`No se pudieron cargar los estados (${response.status}).`);
  const payload = await response.json();
  const root = payload?.data ?? payload?.Data ?? payload;
  const rows = Array.isArray(root) ? root : root?.items ?? root?.Items ?? [];
  return rows.map((item) => ({
    id: item.id ?? item.Id ?? item.estadoId ?? item.EstadoId,
    nombre: item.nombre ?? item.Nombre,
  })).filter((item) => item.id && item.nombre);
}

export async function createObjeto(request, token) {
  const response = await fetch(`${API_BASE_URL}/api/v1/objetos`, {
    method: "POST",
    headers: { Accept: "application/json", "Content-Type": "application/json", Authorization: `Bearer ${token}` },
    body: JSON.stringify(request),
  });
  if (!response.ok) throw new Error(await readApiMessage(response));
  return response.status === 204 ? null : response.json().catch(() => null);
}

export async function uploadObjetoImage(file, token) {
  const body = new FormData();
  body.append("imagen", file);
  const response = await fetch(`${API_BASE_URL}/api/v1/objetos/imagenes`, {
    method: "POST",
    headers: { Accept: "application/json", Authorization: `Bearer ${token}` },
    body,
  });
  if (!response.ok) throw new Error(await readApiMessage(response));
  const payload = await response.json();
  const data = payload?.data ?? payload?.Data ?? payload;
  return data?.imagenUrl ?? data?.ImagenUrl ?? "";
}

export async function getObjetos({ nombre = "", estado = "Todos", categoriaId = "Todos" } = {}) {
  const params = new URLSearchParams();
  if (nombre.trim()) params.set("texto", nombre.trim());
  if (categoriaId && categoriaId !== "Todos") params.set("categoriaId", categoriaId);
  if (estado && estado !== "Todos") params.set("estadoId", estado);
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

// El backend actual no ofrece GET /objetos/{id}; consulta su catálogo disponible y resuelve el ID.
export async function getObjetoById(id) {
  if (!/^\d+$/.test(String(id))) throw new Error("El identificador del objeto no es válido.");
  const { items } = await getObjetos();
  const objeto = items.find((item) => String(item.id) === String(id));
  if (!objeto) throw new Error("No encontramos este objeto. Puede que ya no esté disponible en el catálogo.");
  return objeto;
}

// Reservas y entregas aún no tienen endpoints en la API; se conservan estas entradas para conectarlas cuando exista el contrato.
export async function reservarObjeto() {
  throw new Error("La API todavía no ofrece un endpoint para reservar objetos.");
}

export async function registrarEntrega() {
  throw new Error("La API todavía no ofrece un endpoint para registrar entregas.");
}
