import { useState } from "react";
import { Link } from "react-router-dom";
import useObjetos from "../hooks/useObjetos";
import CatalogNavbar from "./CatalogNavbar";
import { useAuth } from "./useAuth";
import "../styles/objetos.css";

const Icons = {
  search: (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <circle cx="10.8" cy="10.8" r="6.8" />
      <path d="m16 16 5 5" />
    </svg>
  ),
  pin: (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 1 1 16 0Z" />
      <circle cx="12" cy="10" r="2.5" />
    </svg>
  ),
};

export default function ObjetosCatalogo() {
  const catalog = useObjetos();
  const { isAdmin, isGuest, logout } = useAuth();
  const [showAuthModal, setShowAuthModal] = useState(false);

  const blockIfGuest = (event) => {
    if (!isGuest) return false;
    if (event) event.preventDefault();
    setShowAuthModal(true);
    return true;
  };

  return (
    <div className="catalog-shell">
      <CatalogNavbar />
      <main className="catalog-main">
        <section className="catalog-hero">
          <div>
            <p className="catalog-eyebrow">UN LUGAR PARA REENCONTRAR</p>
            <h1>
              Encuentra lo que
              <br className="desktop-break" /> te hace falta.
            </h1>
            <p className="catalog-subtitle">
              Busca, reconoce y recupera. Tu próximo reencuentro empieza aquí.
            </p>
          </div>
          {isAdmin && (
            <Link className="catalog-primary register-button" to="/objetos/nuevo">
              <b>+</b> Registrar objeto
            </Link>
          )}
        </section>

        {isAdmin && (
          <section className="stats-bar" aria-label="Resumen de objetos">
            {[
              ["perdido", "Perdidos", "Disponibles para reservar"],
              ["reservado", "Reservados", "En espera de recogida"],
              ["entregado", "Entregados", "De vuelta con su dueño"],
              ["eliminado", "Eliminados", "Fuera del catálogo activo"],
            ].map(([key, label, desc]) => (
              <div className={`stat stat-${key}`} key={key}>
                <strong>{catalog.counts[key] ?? 0}</strong>
                <div>
                  <b>{label}</b>
                  <small>{desc}</small>
                </div>
              </div>
            ))}
          </section>
        )}

        <section className="explore" id="objetos">
          <div className="explore-title">
            <h2>Explora los objetos</h2>
            <span>{isGuest ? "Modo solo lectura · Invitado" : "Objetos de la comunidad"}</span>
          </div>

          <form
            className="catalog-filter"
            onSubmit={(e) => {
              if (blockIfGuest(e)) return;
              catalog.search(e);
            }}
          >
            <label className="catalog-field name-field">
              <span>Nombre del objeto</span>
              <div className="input-wrap">
                {Icons.search}
                <input
                  value={catalog.nombre}
                  onChange={(e) => catalog.setNombre(e.target.value)}
                  placeholder="¿Qué estás buscando?"
                  readOnly={isGuest}
                  onClick={() => isGuest && setShowAuthModal(true)}
                />
              </div>
            </label>
            {isAdmin && (
              <label className="catalog-field">
                <span>Estado</span>
                <select
                  value={catalog.estadoSeleccionado}
                  onChange={(e) => {
                    const nextEstado = e.target.value;
                    catalog.setEstadoSeleccionado(nextEstado);
                    catalog.search(null, { estado: nextEstado });
                  }}
                >
                  <option value="Todos">Todos los estados</option>
                  {catalog.estados.map((estado) => (
                    <option key={estado.id} value={estado.id}>
                      {estado.nombre}
                    </option>
                  ))}
                </select>
              </label>
            )}
            <button className="catalog-primary search-button" type="submit">
              {Icons.search} Buscar
            </button>
          </form>

          <div className="quick-filters" aria-label="Filtrar por categoría">
            <button
              className={catalog.categoriaSeleccionada === "Todos" ? "active" : ""}
              onClick={(e) => {
                if (blockIfGuest(e)) return;
                catalog.setCategoriaSeleccionada("Todos");
                catalog.search(null, { categoriaId: "Todos" });
              }}
            >
              Todas
            </button>
            {catalog.categorias.map((categoria) => (
              <button
                key={categoria.id}
                className={
                  String(catalog.categoriaSeleccionada) === String(categoria.id)
                    ? "active"
                    : ""
                }
                onClick={(e) => {
                  if (blockIfGuest(e)) return;
                  catalog.setCategoriaSeleccionada(String(categoria.id));
                  catalog.search(null, { categoriaId: String(categoria.id) });
                }}
              >
                {categoria.nombre}
              </button>
            ))}
          </div>

          {catalog.error && (
            <div className="connection-note" role="alert">
              No se pudo cargar el catálogo desde el backend: {catalog.error}
            </div>
          )}

          {catalog.loading ? (
            <div className="objetos-grid">
              {[1, 2, 3].map((key) => (
                <article className="obj-card skeleton-card" key={key}>
                  <div className="skeleton-image" />
                  <div className="skeleton-line long" />
                  <div className="skeleton-line short" />
                  <div className="skeleton-line footer-line" />
                </article>
              ))}
            </div>
          ) : catalog.items.length ? (
            <div className="objetos-grid">
              {catalog.items.map((item) => (
                <article className="obj-card" key={item.id}>
                  <div className="obj-image">
                    {item.imagenUrl && (
                      <img
                        src={item.imagenUrl}
                        alt={item.nombre}
                        loading="lazy"
                        onError={(event) => {
                          event.currentTarget.remove();
                        }}
                      />
                    )}
                    <span className={`obj-status status-${item.estado}`}>
                      {item.estadoNombre}
                    </span>
                  </div>
                  <div className="obj-info">
                    <h3>{item.nombre}</h3>
                    <p className="obj-location">
                      {Icons.pin}
                      {item.ubicacion}
                    </p>
                    <div className="obj-card-footer">
                      <time>{item.fecha}</time>
                      {isGuest ? (
                        <button
                          type="button"
                          className="guest-detail-btn"
                          onClick={() => setShowAuthModal(true)}
                        >
                          Ver detalle <span>→</span>
                        </button>
                      ) : (
                        <Link to={`/objetos/${item.id}`}>
                          Ver detalle <span>→</span>
                        </Link>
                      )}
                    </div>
                  </div>
                </article>
              ))}
            </div>
          ) : (
            <div className="catalog-empty">
              <h3>No encontramos objetos con esos filtros.</h3>
              <p>
                {isAdmin
                  ? "Prueba con otro nombre, estado o categoría."
                  : "Prueba con otro nombre o categoría."}
              </p>
              <button
                onClick={(e) => {
                  if (blockIfGuest(e)) return;
                  catalog.clear();
                }}
              >
                Limpiar filtros
              </button>
            </div>
          )}
        </section>
      </main>

      {showAuthModal && (
        <div
          className="guest-modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-labelledby="guest-modal-title"
          onClick={() => setShowAuthModal(false)}
        >
          <div className="guest-modal" onClick={(e) => e.stopPropagation()}>
            <p className="catalog-eyebrow">MODO INVITADO</p>
            <h2 id="guest-modal-title">Inicia sesión para continuar</h2>
            <p>
              Como invitado solo puedes visualizar el inventario de objetos
              perdidos. Inicia sesión o crea una cuenta para usar esta opción.
            </p>
            <div className="guest-modal-actions">
              <button type="button" className="catalog-primary" onClick={logout}>
                Iniciar sesión / Crear cuenta
              </button>
              <button
                type="button"
                className="guest-modal-cancel"
                onClick={() => setShowAuthModal(false)}
              >
                Seguir viendo
              </button>
            </div>
          </div>
        </div>
      )}

      <footer className="catalog-footer">
        <span>Catálogo conectado con Findly API</span>
        <span>¿Encontraste algo? Ayuda a que vuelva a casa.</span>
      </footer>
    </div>
  );
}