import { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "./useAuth";
import { createObjeto, getCategorias, toObjetoRequest, uploadObjetoImage } from "../services/objetosService";
import "../styles/registrar-objeto.css";

const initial = { titulo: "", descripcion: "", lugarHallazgo: "", fechaHallazgo: "", categoriaId: "", imagenUrl: "" };
const limits = { titulo: 120, descripcion: 600, lugarHallazgo: 150, imagenUrl: 500 };

export default function RegistrarObjeto() {
  const navigate = useNavigate(); const { token, logout } = useAuth(); const inputRef = useRef(null);
  const [form, setForm] = useState(initial); const [errors, setErrors] = useState({}); const [apiError, setApiError] = useState("");
  const [categories, setCategories] = useState([]); const [categoryError, setCategoryError] = useState("");
  const [photo, setPhoto] = useState(null); const [photoPreview, setPhotoPreview] = useState(""); const [dragging, setDragging] = useState(false); const [submitting, setSubmitting] = useState(false); const [success, setSuccess] = useState(false);

  useEffect(() => { getCategorias().then((rows) => { setCategories(rows); if (rows.length === 1) setForm((prev) => ({ ...prev, categoriaId: String(rows[0].id) })); }).catch((error) => setCategoryError(error.message)); }, []);
  useEffect(() => () => { if (photoPreview) URL.revokeObjectURL(photoPreview); }, [photoPreview]);
  const update = (event) => { const { name, value } = event.target; setForm((prev) => ({ ...prev, [name]: value })); setErrors((prev) => ({ ...prev, [name]: "" })); setApiError(""); };
  const setFile = (file) => {
    if (!file) return;
    if (!file.type.startsWith("image/")) { setErrors((prev) => ({ ...prev, photo: "Selecciona un archivo de imagen." })); return; }
    setErrors((prev) => ({ ...prev, photo: "" })); setPhoto(file); setPhotoPreview(URL.createObjectURL(file));
  };
  const validate = () => {
    const next = {};
    [["titulo", "Escribe el nombre del objeto."], ["descripcion", "Añade una descripción."], ["lugarHallazgo", "Indica dónde lo encontraste."], ["fechaHallazgo", "Selecciona la fecha del hallazgo."], ["categoriaId", "Selecciona una categoría."]].forEach(([key, message]) => { if (!String(form[key]).trim()) next[key] = message; });
    Object.entries(limits).forEach(([key, max]) => { if (form[key].length > max) next[key] = `El máximo permitido es ${max} caracteres.`; });
    if (form.fechaHallazgo && form.fechaHallazgo > new Date().toISOString().slice(0, 10)) next.fechaHallazgo = "La fecha no puede ser futura.";
    setErrors(next); return Object.keys(next).length === 0;
  };
  const submit = async (event) => {
    event.preventDefault(); setApiError(""); if (!validate()) return;
    setSubmitting(true);
    try { const imagenUrl = photo ? await uploadObjetoImage(photo, token) : form.imagenUrl; await createObjeto(toObjetoRequest({ ...form, imagenUrl }), token); setSuccess(true); window.setTimeout(() => navigate("/objetos", { state: { notice: "Objeto publicado correctamente." } }), 900); }
    catch (error) { setApiError(error.message || "No se pudo conectar con el servidor. Revisa tu conexión e inténtalo de nuevo."); }
    finally { setSubmitting(false); }
  };
  const field = (name, label, placeholder, type = "text") => <label className="register-field"><span>{label} <b>*</b></span><input className={errors[name] ? "has-error" : ""} name={name} type={type} value={form[name]} onChange={update} placeholder={placeholder} maxLength={limits[name]} aria-invalid={Boolean(errors[name])} />{errors[name] && <small className="register-error">{errors[name]}</small>}</label>;

  return <div className="catalog-shell register-shell">
    <header className="catalog-nav"><div className="catalog-nav-inner"><Link to="/objetos" className="catalog-brand"><span>Findly</span><i>/</i><small>Objetos que vuelven</small></Link><nav className="catalog-tabs" aria-label="Secciones"><Link className="selected" to="/objetos">Objetos</Link><Link to="/entregados">Entregados</Link><Link to="/reservas">Reservas</Link></nav><div className="catalog-actions"><Link to="/gestion" className="management-link">Vista de gestión</Link><button className="logout-button" type="button" onClick={logout}>Salir</button></div></div></header>
    <main className="register-main"><Link to="/objetos" className="register-back">← Volver a objetos</Link><header className="register-heading"><p className="catalog-eyebrow">UN LUGAR PARA REENCONTRAR</p><h1>Un hallazgo. Un nuevo comienzo.</h1><p>Registra lo que encontraste y ayuda a alguien a recuperarlo.</p></header>
      {success && <div className="register-success" role="status">Objeto publicado correctamente. Te llevamos al catálogo…</div>}
      {apiError && <div className="register-alert" role="alert">{apiError}</div>}
      <div className="register-layout"><section><form onSubmit={submit} noValidate><div className="register-card"><div className="register-card-head"><h2>Datos del objeto</h2><span>* Campos obligatorios</span></div>
        {field("titulo", "Nombre del objeto", "Paraguas plegable")}
        <label className="register-field register-description"><span>Descripción <b>*</b></span><textarea className={errors.descripcion ? "has-error" : ""} name="descripcion" value={form.descripcion} onChange={update} maxLength={limits.descripcion} placeholder="Paraguas azul marino con mango de madera. Tiene una pequeña etiqueta blanca en el interior." aria-invalid={Boolean(errors.descripcion)} />{errors.descripcion && <small className="register-error">{errors.descripcion}</small>}<small className="register-counter">{form.descripcion.length}/{limits.descripcion}</small></label>
        <div className="register-row">{field("lugarHallazgo", "Lugar donde lo encontraste", "Entrada del edificio A")}{field("fechaHallazgo", "Fecha del hallazgo", "", "date")}</div>
        <label className="register-field register-category"><span>Categoría <b>*</b></span><select name="categoriaId" value={form.categoriaId} onChange={update} className={errors.categoriaId ? "has-error" : ""}><option value="">Selecciona una categoría</option>{categories.map((category) => <option key={category.id} value={category.id}>{category.nombre}</option>)}</select>{errors.categoriaId && <small className="register-error">{errors.categoriaId}</small>}{categoryError && <small className="register-error">{categoryError}</small>}</label>
        <div className="register-field"><span>Fotografía del objeto</span><div className={`photo-drop ${dragging ? "is-dragging" : ""} ${photo ? "has-photo" : ""}`} onDragOver={(event) => { event.preventDefault(); setDragging(true); }} onDragLeave={() => setDragging(false)} onDrop={(event) => { event.preventDefault(); setDragging(false); setFile(event.dataTransfer.files[0]); }}>
          {photo ? <><img className="photo-thumb" src={photoPreview} alt="Vista previa de la fotografía"/><div className="photo-details"><strong>{photo.name}</strong><small>Fotografía añadida · {(photo.size / (1024 * 1024)).toLocaleString("es-PE", { maximumFractionDigits: 1 })} MB</small></div><button type="button" className="photo-action" onClick={() => inputRef.current?.click()}>Cambiar</button><button type="button" className="photo-action remove-photo" onClick={() => { setPhoto(null); setPhotoPreview(""); if (inputRef.current) inputRef.current.value = ""; }}>Quitar</button></> : <button type="button" className="photo-empty" onClick={() => inputRef.current?.click()}><span className="upload-icon">↑</span><span><strong>Arrastra una imagen o <u>selecciona un archivo</u></strong><small>PNG, JPG o WEBP</small></span></button>}
          <input ref={inputRef} type="file" accept="image/jpeg,image/png,image/webp,image/gif" capture="environment" hidden onChange={(event) => setFile(event.target.files[0])}/></div>{errors.photo && <small className="register-error">{errors.photo}</small>}<small className="register-hint">Opcional. JPG, PNG, WEBP o GIF · máximo 5 MB. Puedes tomar una foto o elegirla desde tu dispositivo.</small></div>
        <p className="register-footnote">{categoryError ? "Verifica la conexión para cargar las categorías." : "Datos de ejemplo listos para publicar."}</p>
      </div><div className="register-actions"><button type="button" className="register-cancel" onClick={() => navigate("/objetos")}>Cancelar</button><button type="submit" className="catalog-primary" disabled={submitting || !categories.length}>{submitting ? "Publicando…" : "Publicar objeto"}</button></div></form></section>
      <aside className="register-aside"><section className="register-tip-card"><span className="lost-pill">Perdido</span><h2>Pequeños detalles, grandes reencuentros.</h2><div className="tip-row"><b>01</b><p><strong>Sé específico</strong><em>Describe el color, la marca y las señales que lo hacen único.</em></p></div><div className="tip-row"><b>02</b><p><strong>Protege la información</strong><em>No publiques datos personales ni el contenido de documentos.</em></p></div></section><section className="register-community"><h3>Visible para tu comunidad</h3><p>Al publicarlo, el objeto aparecerá con estado Perdido y podrá reservarse por 24 horas.</p></section><p className="register-aside-note">Comparte solo información del objeto.</p></aside></div>
    </main><footer className="catalog-footer"><span>Catálogo conectado con Findly API</span><span>¿Encontraste algo? Ayuda a que vuelva a casa.</span></footer>
  </div>;
}
