import { useEffect, useMemo, useState } from "react";
import { createRecord, deleteRecord, getRecords, updateRecord } from "../api/catalogApi";

const emptyForm = { code: "", name: "", description: "" };

export default function CrudPage({ config, records, setRecords }) {
  const [screen, setScreen] = useState("list");
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [search, setSearch] = useState("");
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [apiError, setApiError] = useState("");

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setApiError("");
    getRecords(config.apiPath, config.codePrefix)
      .then((items) => {
        if (!cancelled) setRecords(items);
      })
      .catch((error) => {
        if (!cancelled) setApiError(error.message);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => { cancelled = true; };
  }, [config.apiPath, config.codePrefix, setRecords]);

  const filteredRecords = useMemo(() => {
    const term = search.trim().toLowerCase();
    return records.filter((item) => {
      const matchesSearch = !term || `${item.code} ${item.name} ${item.description}`.toLowerCase().includes(term);
      return matchesSearch;
    });
  }, [records, search]);

  const startCreate = () => {
    setEditingId(null);
    setForm({ ...emptyForm });
    setErrors({});
    setScreen("form");
  };

  const startEdit = (record) => {
    setEditingId(record.id);
    setForm({ code: record.code, name: record.name, description: record.description });
    setErrors({});
    setScreen("form");
  };

  const updateField = (field, value) => {
    setForm((previous) => ({ ...previous, [field]: value }));
    setErrors((previous) => ({ ...previous, [field]: "" }));
  };

  const save = async (event) => {
    event.preventDefault();
    const nextErrors = {};
    if (!form.name.trim()) nextErrors.name = "El nombre es obligatorio.";
    if (!form.description.trim()) nextErrors.description = "La descripción es obligatoria.";
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length) return;

    setSaving(true);
    setApiError("");
    try {
      if (editingId) {
        await updateRecord(config.apiPath, editingId, form);
        setRecords((previous) => previous.map((record) => record.id === editingId
          ? { ...record, name: form.name.trim(), description: form.description.trim() }
          : record));
      } else {
        const createdRecord = await createRecord(config.apiPath, form, config.codePrefix);
        setRecords((previous) => [...previous, createdRecord]);
      }
      setScreen("list");
    } catch (error) {
      setApiError(error.message);
    } finally {
      setSaving(false);
    }
  };

  const removeRecord = async (record) => {
    if (window.confirm(`¿Seguro que deseas eliminar "${record.name}"?`)) {
      setApiError("");
      try {
        await deleteRecord(config.apiPath, record.id);
        setRecords((previous) => previous.filter((item) => item.id !== record.id));
      } catch (error) {
        setApiError(error.message);
      }
    }
  };

  if (screen === "form") {
    const isEditing = Boolean(editingId);
    return (
      <main className="page">
        <button onClick={() => setScreen("list")} className="back-button">
          ← Volver a {config.plural.toLowerCase()}
        </button>

        <div className="form-heading">
          <p className="eyebrow">Administración · Maestras</p>
          <h1>
            {isEditing ? `Editar ${config.singular.toLowerCase()}` : config.createLabel}
          </h1>
          <p className="page-subtitle">Define el nombre y la descripción del registro.</p>
        </div>

        <div className="form-layout">
          <form onSubmit={save} className="panel form-panel">
            {apiError && <div className="api-alert" role="alert">{apiError}</div>}
            <div className="form-panel-head">
              <h2>Datos {config.article}</h2>
              <span className="required-note">* Campos obligatorios</span>
            </div>

            <div className="form-grid">
              <label className="form-label">
                Código asignado por el sistema
                <input value={form.code} readOnly className="field-input readonly-input" placeholder="Se asigna al guardar" />
              </label>
              <label className="form-label">
                Nombre {config.article} *
                <input value={form.name} onChange={(e) => updateField("name", e.target.value)} className="field-input" placeholder={`Nombre ${config.singular.toLowerCase()}`} />
                {errors.name && <span className="field-error">{errors.name}</span>}
              </label>
            </div>

            <label className="form-label description-field">
              Descripción *
              <textarea value={form.description} onChange={(e) => updateField("description", e.target.value)} className="field-input" placeholder="Escribe una descripción..." />
              {errors.description && <span className="field-error">{errors.description}</span>}
            </label>

            <div className="form-actions">
              <button type="button" onClick={() => setScreen("list")} className="secondary-button">
                Cancelar
              </button>
              <button type="submit" disabled={saving} className="primary-button">
                {saving ? "Guardando…" : isEditing ? "Guardar cambios" : `Guardar ${config.singular.toLowerCase()}`}
              </button>
            </div>
          </form>

          <aside className="form-aside">
            <div className="panel preview-panel">
              <p className="preview-label">Vista previa</p>
              <h3 className="preview-name">{form.name || `Nombre ${config.singular.toLowerCase()}`}</h3>
              <p className="preview-description">{form.description || "La descripción aparecerá aquí."}</p>
              <div className="preview-meta">
                <span className="code-pill">{form.code || "Código asignado al guardar"}</span>
              </div>
            </div>
            <div className="tip-panel">
              <h3>Todo empieza por un buen nombre.</h3>
              <p>
                Utiliza términos claros para identificar la situación del objeto. Mantén la descripción breve y evita crear registros duplicados.
              </p>
            </div>
          </aside>
        </div>
      </main>
    );
  }

  return (
    <main className="page">
      <div className="module-switch">
        <button className={`module-tab ${config.key === "states" ? "active" : ""}`} onClick={() => config.onSwitch("states")}>Estados de objeto</button>
        <button className={`module-tab ${config.key === "categories" ? "active" : ""}`} onClick={() => config.onSwitch("categories")}>Categorías de objeto</button>
      </div>

      <div className="page-heading">
        <div>
          <p className="eyebrow">Administración · Maestras</p>
          <h1>{config.plural}</h1>
          <p className="page-subtitle">{config.subtitle}</p>
        </div>
        <button onClick={startCreate} className="primary-button">
          <span className="plus-icon">+</span>
          {config.createLabel}
        </button>
      </div>

      {apiError && <div className="api-alert page-alert" role="alert">{apiError}</div>}

      <section className="panel filter-panel">
        <div className="filter-heading"><span className="filter-icon">⌕</span><h2>Filtros de búsqueda</h2></div>
        <div className="filter-grid">
          <label className="field-label">
            Nombre {config.article}
            <input value={search} onChange={(e) => setSearch(e.target.value)} className="field-input" placeholder={`Buscar ${config.singular.toLowerCase()} por nombre`} />
          </label>
          <button onClick={() => setSearch("")} className="clear-button">
            Limpiar filtros
          </button>
        </div>
      </section>

      <section>
        <div className="records-heading">
          <h2>{config.plural} registrados</h2>
          <span className="record-count">{loading ? "Cargando…" : `${filteredRecords.length} registros`}</span>
        </div>

        <div className="panel table-panel">
          <div className="table-scroll">
            <table>
              <thead>
                <tr>
                  <th>Código</th>
                  <th>{config.singular}</th>
                  <th>Descripción</th>
                  <th style={{ textAlign: "right" }}>Acciones</th>
                </tr>
              </thead>
              <tbody>
                {!loading && filteredRecords.map((record) => (
                  <tr key={record.id}>
                    <td><span className="code-pill">{record.code}</span></td>
                    <td><span className="record-name">{record.name}</span></td>
                    <td><span className="record-description">{record.description}</span></td>
                    <td>
                      <div className="actions">
                        <button onClick={() => startEdit(record)} className="action-button edit">Editar</button>
                        <button onClick={() => removeRecord(record)} className="action-button delete">Eliminar</button>
                      </div>
                    </td>
                  </tr>
                ))}
                {!loading && filteredRecords.length === 0 && !apiError && (
                  <tr><td colSpan="4" className="table-empty">No se encontraron registros con esos criterios.</td></tr>
                )}
                {loading && (
                  <tr><td colSpan="4" className="table-empty">Cargando registros desde la API…</td></tr>
                )}
              </tbody>
            </table>
          </div>
          <div className="table-meta">
            <span>Mostrando {filteredRecords.length} de {records.length} registros</span>
            <span>Sincronizado con Findly API</span>
          </div>
        </div>
      </section>
    </main>
  );
}
