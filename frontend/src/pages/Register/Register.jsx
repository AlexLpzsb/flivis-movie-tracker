import { useState } from "react";
import { Link, Navigate, useNavigate, useLocation } from "react-router-dom";
import { useForm, useWatch } from "react-hook-form";
import { toast } from "sonner";
import { useAuth } from "../../hooks/useAuth";
import "./Register.css";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MAX_AVATAR_SIZE_MB = 5;
const MAX_AVATAR_SIZE_BYTES = MAX_AVATAR_SIZE_MB * 1024 * 1024;
const MAX_BIO_LENGTH = 250;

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

export const Register = () => {
  const { register: registerUser, isAuthenticated, loading } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [submitting, setSubmitting] = useState(false);

  const {
    register,
    handleSubmit,
    control,
    formState: { errors },
  } = useForm();

  const bioValue = useWatch({
    control,
    name: "bio",
    defaultValue: "",
  });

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
      const formData = new FormData();
      formData.append("username", values.username.trim());
      formData.append("email", values.email.trim().toLowerCase());
      formData.append("password", values.password);
      if (values.bio?.trim()) formData.append("bio", values.bio.trim());
      if (values.avatar?.[0]) formData.append("avatar", values.avatar[0]);

      await registerUser(formData);
      toast.success("Cuenta creada con éxito");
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
          <h1>Crear cuenta</h1>
          <p>Empieza a registrar tus películas y comparte tus reseñas.</p>
        </div>

        <form className="auth-form" onSubmit={handleSubmit(onSubmit)} noValidate>
          <div className="form-group">
            <label htmlFor="username">Nombre de usuario *</label>
            <input
              id="username"
              autoComplete="username"
              className="form-control"
              aria-invalid={Boolean(errors.username)}
              aria-describedby={errors.username ? "username-error" : undefined}
              {...register("username", {
                required: "El nombre de usuario es obligatorio",
                validate: (v) =>
                  (v?.trim().length || 0) >= 3 || "Mínimo 3 caracteres",
              })}
            />
            {errors.username && (
              <span id="username-error" className="form-error" role="alert">
                {errors.username.message}
              </span>
            )}
          </div>

          <div className="form-group">
            <label htmlFor="email">Correo electrónico *</label>
            <input
              id="email"
              type="email"
              autoComplete="email"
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
            <label htmlFor="password">Contraseña *</label>
            <input
              id="password"
              type="password"
              autoComplete="new-password"
              className="form-control"
              aria-invalid={Boolean(errors.password)}
              aria-describedby={errors.password ? "password-error" : undefined}
              {...register("password", {
                required: "La contraseña es obligatoria",
                minLength: { value: 6, message: "Mínimo 6 caracteres" },
              })}
            />
            {errors.password && (
              <span id="password-error" className="form-error" role="alert">
                {errors.password.message}
              </span>
            )}
          </div>

          <div className="form-group">
            <label htmlFor="bio">
              Biografía (opcional, {(bioValue || "").length}/{MAX_BIO_LENGTH})
            </label>
            <input
              id="bio"
              maxLength={MAX_BIO_LENGTH}
              placeholder="Amante del cine de ciencia ficción..."
              className="form-control"
              aria-invalid={Boolean(errors.bio)}
              aria-describedby={errors.bio ? "bio-error" : undefined}
              {...register("bio", {
                maxLength: {
                  value: MAX_BIO_LENGTH,
                  message: `Máximo ${MAX_BIO_LENGTH} caracteres`,
                },
              })}
            />
            {errors.bio && (
              <span id="bio-error" className="form-error" role="alert">
                {errors.bio.message}
              </span>
            )}
          </div>

          <div className="form-group">
            <label htmlFor="avatar">Avatar (opcional)</label>
            <input
              id="avatar"
              type="file"
              accept="image/*"
              className="form-control"
              aria-invalid={Boolean(errors.avatar)}
              aria-describedby={errors.avatar ? "avatar-error" : undefined}
              {...register("avatar", {
                validate: (files) => {
                  const file = files?.[0];
                  if (!file) return true;
                  if (!file.type.startsWith("image/")) {
                    return "El archivo debe ser una imagen válida";
                  }
                  if (file.size > MAX_AVATAR_SIZE_BYTES) {
                    return `La imagen no puede superar los ${MAX_AVATAR_SIZE_MB} MB`;
                  }
                  return true;
                },
              })}
            />
            {errors.avatar && (
              <span id="avatar-error" className="form-error" role="alert">
                {errors.avatar.message}
              </span>
            )}
          </div>

          <button type="submit" className="btn btn-primary" disabled={submitting}>
            {submitting ? "Creando cuenta..." : "Registrarse"}
          </button>
        </form>

        <p className="auth-footer">
          ¿Ya tienes cuenta?{" "}
          <Link to="/login" state={location.state}>
            Inicia sesión
          </Link>
        </p>
      </div>
    </main>
  );
};