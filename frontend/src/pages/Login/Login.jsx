import { useState } from "react";
import { Link, Navigate, useNavigate, useLocation } from "react-router-dom";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { useAuth } from "../../hooks/useAuth";
import "./Login.css";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const getSafeRedirect = (fromState) => {
  const pathname = fromState?.pathname;
  if (
    typeof pathname !== "string" ||
    !pathname.startsWith("/") ||
    pathname.startsWith("//") ||
    pathname === "/login" ||
    pathname === "/register"
  ) {
    return "/";
  }
  return `${pathname}${fromState.search || ""}${fromState.hash || ""}`;
};

export const Login = () => {
  const { login, isAuthenticated, loading } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [submitting, setSubmitting] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm();

  const from = getSafeRedirect(location.state?.from);

  if (loading) {
    return (
      <div className="loader-wrapper" role="status" aria-live="polite">
        Verificando sesión...
      </div>
    );
  }

  if (isAuthenticated && !submitting) {
    return <Navigate to={from} replace />;
  }

  const onSubmit = async (values) => {
    setSubmitting(true);
    try {
      await login({
        email: values.email.trim().toLowerCase(),
        password: values.password,
      });
      toast.success("¡Bienvenido de nuevo a Flivis!");
      navigate(from, { replace: true });
    } catch (error) {
      toast.error(error.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="auth-page">
      <div className="auth-card">
        <div className="auth-header">
          <h1>Iniciar sesión</h1>
          <p>Accede a tu biblioteca personal y a tus estadísticas.</p>
        </div>

        <form className="auth-form" onSubmit={handleSubmit(onSubmit)} noValidate>
          <div className="form-group">
            <label htmlFor="email">Correo electrónico</label>
            <input
              id="email"
              type="email"
              autoComplete="email"
              placeholder="ejemplo@mail.com"
              className="form-control"
              aria-invalid={Boolean(errors.email)}
              aria-describedby={errors.email ? "email-error" : undefined}
              {...register("email", {
                required: "El email es obligatorio",
                validate: (v) => {
                  const trimmed = (v || "").trim();
                  if (!trimmed) return "El email es obligatorio";
                  return (
                    EMAIL_PATTERN.test(trimmed) || "Introduce un email válido"
                  );
                },
              })}
            />
            {errors.email && (
              <span id="email-error" className="form-error" role="alert">
                {errors.email.message}
              </span>
            )}
          </div>

          <div className="form-group">
            <label htmlFor="password">Contraseña</label>
            <input
              id="password"
              type="password"
              autoComplete="current-password"
              placeholder="••••••••"
              className="form-control"
              aria-invalid={Boolean(errors.password)}
              aria-describedby={errors.password ? "password-error" : undefined}
              {...register("password", {
                required: "La contraseña es obligatoria",
              })}
            />
            {errors.password && (
              <span id="password-error" className="form-error" role="alert">
                {errors.password.message}
              </span>
            )}
          </div>

          <button type="submit" className="btn btn-primary" disabled={submitting}>
            {submitting ? "Entrando..." : "Entrar"}
          </button>
        </form>

        <p className="auth-footer">
          ¿Aún no tienes cuenta?{" "}
          <Link to="/register" state={location.state}>
            Regístrate aquí
          </Link>
        </p>
      </div>
    </main>
  );
};