import { Link } from "react-router-dom";
import { useAuth } from "./useAuth";

export default function Topbar() {
  const { user, logout } = useAuth();
  return (
    <header className="topbar">
      <div className="topbar-inner">
        <div className="brand">
          <span className="brand-mark">F</span>
          <span className="brand-name">Findly</span>
          <span className="brand-tagline">Objetos que vuelven</span>
        </div>
        <div className="topbar-context"><span className="context-dot" />Panel de administración</div>
        <div className="topbar-user">
          <span>{user?.nombreCompleto || user?.correo}</span>
          <Link className="topbar-home" to="/objetos">← Inicio</Link>
          <button type="button" onClick={logout}>Cerrar sesión</button>
        </div>
      </div>
    </header>
  );
}
