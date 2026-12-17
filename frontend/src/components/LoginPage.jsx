import { useState } from "react";
import { useAuth } from "./useAuth";

export default function LoginPage() {
  const { login, register, enterAsGuest, loading } = useAuth();
  const [isRegistering, setIsRegistering] = useState(false);
  const [nombreCompleto, setNombreCompleto] = useState("");
  const [correo, setCorreo] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");
    const result = isRegistering
      ? await register({ nombreCompleto, correo, password })
      : await login({ correo, password });
    if (!result.ok) setError(result.message);
  }

  return (
    <main className="auth-page">
      <section className="auth-card" aria-labelledby="auth-title">
        <div className="auth-brand">
          <span className="brand-mark">F</span>
          <span>Findly</span>
        </div>
        <p className="auth-eyebrow">OBJETOS QUE VUELVEN</p>
        <h1 id="auth-title">
          {isRegistering ? "Crea tu cuenta" : "Te damos la bienvenida"}
        </h1>
        <p className="auth-description">
          {isRegistering
            ? "Regístrate para comenzar a usar Findly."
            : "Inicia sesión para continuar al panel de Findly."}
        </p>
        <form className="auth-form" onSubmit={handleSubmit}>
          {isRegistering && (
            <label className="auth-label">
              Nombre completo
              <input
                autoComplete="name"
                required
                maxLength={150}
                value={nombreCompleto}
                onChange={(event) => setNombreCompleto(event.target.value)}
              />
            </label>
          )}
          <label className="auth-label">
            Correo electrónico
            <input
              type="email"
              autoComplete="email"
              required
              value={correo}
              onChange={(event) => setCorreo(event.target.value)}
            />
          </label>
          <label className="auth-label">
            Contraseña
            <input
              type="password"
              autoComplete={isRegistering ? "new-password" : "current-password"}
              required
              minLength={6}
              value={password}
              onChange={(event) => setPassword(event.target.value)}
            />
          </label>
          {error && (
            <p className="auth-error" role="alert">
              {error}
            </p>
          )}
          <button className="auth-submit" type="submit" disabled={loading}>
            {loading
              ? "Un momento…"
              : isRegistering
                ? "Crear cuenta"
                : "Iniciar sesión"}
          </button>

          {!isRegistering && (
            <button
              className="auth-guest-btn"
              type="button"
              onClick={enterAsGuest}
              disabled={loading}
            >
              Ingresar como invitado
            </button>
          )}
        </form>
        <p className="auth-switch">
          {isRegistering ? "¿Ya tienes cuenta?" : "¿Todavía no tienes cuenta?"}{" "}
          <button
            type="button"
            onClick={() => {
              setIsRegistering((value) => !value);
              setError("");
            }}
          >
            {isRegistering ? "Inicia sesión" : "Regístrate"}
          </button>
        </p>
      </section>
      <p className="auth-footer">Findly · Administración de objetos encontrados</p>
    </main>
  );
}