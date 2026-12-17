import { Link } from "react-router-dom";
import { useAuth } from "./useAuth";

const exitIcon = (
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <path d="M10 17l5-5-5-5M15 12H3" />
    <path d="M12 3h7a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-7" />
  </svg>
);

export default function CatalogNavbar() {
  const { user, logout, isAdmin, isCliente, isGuest } = useAuth();

  return (
    <header className="catalog-nav">
      <div className="catalog-nav-inner">
        <Link to="/" className="catalog-brand">
          <span>Findly</span>
          <i>/</i>
          <small>Objetos que vuelven</small>
        </Link>
        <nav className="catalog-tabs" aria-label="Secciones">
          <Link className="selected" to="/">
            Objetos
          </Link>
          {(isAdmin || isCliente) && <Link to="/reservas">{isAdmin ? "Reservas" : "Mis reservas"}</Link>}
          {isAdmin && <Link to="/entregados">Entregados</Link>}
        </nav>
        <div className="catalog-actions">
          {isAdmin && (
            <Link to="/gestion" className="management-link">
              Vista de gestión
            </Link>
          )}
          <span className="catalog-user">
            {isGuest ? "Invitado" : user?.nombreCompleto || user?.correo}
          </span>
          <button className="logout-button" type="button" onClick={logout}>
            {exitIcon}
            <span>Salir</span>
          </button>
        </div>
      </div>
    </header>
  );
}
