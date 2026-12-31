import { useState } from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { useAuth } from "../../../hooks/useAuth";
import "./Navbar.css";

const FALLBACK_AVATAR = "/flivis_logo.png";

export const Navbar = () => {
  const { user, isAuthenticated, isAdmin, loading, logout } = useAuth();
  const [failedAvatarUrl, setFailedAvatarUrl] = useState(null);
  const navigate = useNavigate();

  const handleLogout = () => {
    navigate("/", { replace: true });
    logout();
    toast.info("Sesión cerrada");
  };

  const hasAvatarError = !user?.avatar || failedAvatarUrl === user.avatar;

  return (
    <header className="navbar">
      <div className="container navbar-inner">
        <Link to="/" className="navbar-brand">
          <img
            src="/flivis_logo.png"
            alt="Logo de Flivis"
            className="navbar-logo"
          />
          <span>Flivis</span>
        </Link>

        <nav className="navbar-links" aria-label="Navegación principal">
          <NavLink
            to="/"
            end
            className={({ isActive }) => `nav-link ${isActive ? "active" : ""}`}
          >
            Inicio
          </NavLink>

          <NavLink
            to="/explore"
            className={({ isActive }) => `nav-link ${isActive ? "active" : ""}`}
          >
            Explorar
          </NavLink>

          {isAuthenticated && (
            <NavLink
              to="/watchlist"
              className={({ isActive }) =>
                `nav-link ${isActive ? "active" : ""}`
              }
            >
              Mi Biblioteca
            </NavLink>
          )}

          {isAdmin && (
            <NavLink
              to="/admin"
              className={({ isActive }) =>
                `nav-link ${isActive ? "active" : ""}`
              }
            >
              Admin
            </NavLink>
          )}
        </nav>

        <div className="navbar-actions">
          {loading ? null : isAuthenticated ? (
            <>
              <Link to="/profile" className="navbar-user">
                <img
                  src={hasAvatarError ? FALLBACK_AVATAR : user.avatar}
                  alt={user?.username ? "" : "Perfil de usuario"}
                  className={
                    hasAvatarError
                      ? "navbar-avatar navbar-avatar-fallback"
                      : "navbar-avatar"
                  }
                  onError={() => {
                    if (!hasAvatarError) setFailedAvatarUrl(user.avatar);
                  }}
                />
                <span className="navbar-username">{user?.username}</span>
              </Link>
              <button
                type="button"
                onClick={handleLogout}
                className="btn btn-secondary"
              >
                Salir
              </button>
            </>
          ) : (
            <>
              <Link to="/login" className="btn btn-secondary">
                Entrar
              </Link>
              <Link to="/register" className="btn btn-primary">
                Registro
              </Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
};