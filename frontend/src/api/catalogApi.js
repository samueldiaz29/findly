const API_BASE_URL = (import.meta.env.VITE_API_URL || "").replace(/\/$/, "");

async function request(path, options = {}) {
  let response;

  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      ...options,
      headers: {
        ...(options.body ? { "Content-Type": "application/json" } : {}),
        ...options.headers,
      },
    });
  } catch {
    throw new Error("No se pudo conectar con la API. Verifica que el backend esté ejecutándose.");
  }

  if (response.status === 204) return null;

  const result = await response.json().catch(() => null);
  if (!response.ok) {
    throw new Error(result?.message || result?.Message || result?.title || `La API respondió con el error ${response.status}.`);
  }

  return result;
}

function unwrap(result) {
  return result?.data ?? result?.Data ?? result;
}

function normalizeRecord(record, codePrefix) {
  return {
    id: record.id ?? record.Id,
    code: `${codePrefix}${String(record.id ?? record.Id).padStart(3, "0")}`,
    name: record.nombre ?? record.Nombre ?? "",
    description: record.descripcion ?? record.Descripcion ?? "",
  };
}

export async function getRecords(apiPath, codePrefix) {
  const result = unwrap(await request(`${apiPath}/all`));
  if (!Array.isArray(result)) throw new Error("La API devolvió una lista con un formato inesperado.");
  return result.map((record) => normalizeRecord(record, codePrefix));
}

export async function createRecord(apiPath, form, codePrefix) {
  const result = unwrap(await request(`${apiPath}/create`, {
    method: "POST",
    body: JSON.stringify({ nombre: form.name.trim(), descripcion: form.description.trim() }),
  }));
  return normalizeRecord(result, codePrefix);
}

export async function updateRecord(apiPath, id, form) {
  return unwrap(await request(`${apiPath}/${id}/update`, {
    method: "PUT",
    body: JSON.stringify({ nombre: form.name.trim(), descripcion: form.description.trim() }),
  }));
}

export async function deleteRecord(apiPath, id) {
  return request(`${apiPath}/${id}/delete`, { method: "DELETE" });
}
