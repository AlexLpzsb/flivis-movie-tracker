import { useEffect, useState, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { useForm, useWatch } from "react-hook-form";
import { toast } from "sonner";
import { useAuth } from "../../hooks/useAuth";
import { authService } from "../../services/authService";
import { userMovieService } from "../../services/userMovieService";
import { ProfileStats } from "../../components/profile/ProfileStats";
import "./Profile.css";

const FALLBACK_AVATAR = "/flivis_logo.png";
const MAX_AVATAR_SIZE_MB = 5;
const MAX_AVATAR_SIZE_BYTES = MAX_AVATAR_SIZE_MB * 1024 * 1024;
const MAX_BIO_LENGTH = 250;

export const Profile = () => {
  const { user, updateUserState, logout } = useAuth();
  const navigate = useNavigate();
  const avatarInputRef = useRef(null);

  const [stats, setStats] = useState(null);
  const [retryCount, setRetryCount] = useState(0);
  const [loadedRetry, setLoadedRetry] = useState(-1);
  const [statsError, setStatsError] = useState(null);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [failedAvatarUrl, setFailedAvatarUrl] = useState(null);

  const loadingStats = loadedRetry !== retryCount;

  const {
    register,
    handleSubmit,
    reset,
    control,
    formState: { errors },
  } = useForm({
    defaultValues: {
      username: user?.username || "",
      bio: user?.bio || "",
      avatar: undefined,
    },
  });

  const bioValue = useWatch({
    control,
    name: "bio",
    defaultValue: user?.bio || "",
  });

  const { ref: avatarRegisterRef, ...avatarRegisterProps } = register(
    "avatar",
    {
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
    }
  );

  useEffect(() => {
    if (user) {
      reset({
        username: user.username || "",
        bio: user.bio || "",
        avatar: undefined,
      });
    }
  }, [user, reset]);

  useEffect(() => {
    const controller = new AbortController();

    const loadStats = async () => {
      try {
        const data = await userMovieService.getStats({
          signal: controller.signal,
        });
        if (controller.signal.aborted) return;
        setStats(data);
        setStatsError(null);
      } catch (error) {
        if (error.name === "AbortError" || controller.signal.aborted) return;
        setStatsError(error.message);
        toast.error(error.message);
      } finally {
        if (!controller.signal.aborted) {
          setLoadedRetry(retryCount);
        }
      }
    };

    loadStats();
    return () => controller.abort();
  }, [retryCount]);

  const onUpdateProfile = async (values) => {
    setSaving(true);
    try {
      const formData = new FormData();
      formData.append("username", values.username.trim());
      formData.append("bio", (values.bio || "").trim());
      if (values.avatar?.[0]) {
        formData.append("avatar", values.avatar[0]);
      }

      const data = await authService.updateProfile(user._id, formData);
      updateUserState(data.user);

      reset({
        username: data.user.username || "",
        bio: data.user.bio || "",
        avatar: undefined,
      });
      if (avatarInputRef.current) {
        avatarInputRef.current.value = "";
      }

      toast.success("Perfil actualizado correctamente");
    } catch (error) {
      toast.error(error.message);
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteAccount = async () => {
    if (deleting) return;

    const confirmed = window.confirm(
      "¿Seguro que deseas eliminar tu cuenta y todo tu historial de películas? Esta acción no se puede deshacer."
    );
    if (!confirmed) return;

    setDeleting(true);
    try {
      await authService.deleteAccount(user._id);
      navigate("/", { replace: true });
      logout();
      toast.info("Cuenta eliminada");
    } catch (error) {
      toast.error(error.message);
      setDeleting(false);
    }
  };

  if (!user) return null;

  const hasAvatarError = !user.avatar || failedAvatarUrl === user.avatar;

  return (
    <main className="container profile-page">
      <section className="profile-card" aria-label="Información de tu perfil">
        <div className="profile-identity">
          <img
            src={hasAvatarError ? FALLBACK_AVATAR : user.avatar}
            alt={user.username ? "" : "Avatar de usuario"}
            className={
              hasAvatarError
                ? "profile-avatar profile-avatar-fallback"
                : "profile-avatar"
            }
            onError={() => {
              if (!hasAvatarError) setFailedAvatarUrl(user.avatar);
            }}
          />
          <div className="profile-identity-info">
            <h1>{user.username}</h1>
            <p className="profile-email">{user.email}</p>
            {user.bio && <p className="profile-bio">{user.bio}</p>}
            <span className="profile-role-badge">Rol: {user.role}</span>
          </div>
        </div>

        <button
          type="button"
          className="btn btn-danger"
          disabled={deleting || saving}
          onClick={handleDeleteAccount}
        >
          {deleting ? "Eliminando..." : "Eliminar cuenta"}
        </button>
      </section>

      {loadingStats ? (
        <div className="loader-wrapper" role="status" aria-live="polite">
          Calculando estadísticas...
        </div>
      ) : statsError ? (
        <div className="empty-state" role="alert">
          <p>{statsError}</p>
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => setRetryCount((prev) => prev + 1)}
          >
            Reintentar
          </button>
        </div>
      ) : (
        <ProfileStats stats={stats} />
      )}

      <section
        className="profile-edit-box"
        aria-labelledby="profile-edit-title"
      >
        <h2 id="profile-edit-title">Editar perfil</h2>
        <form
          onSubmit={(e) => handleSubmit(onUpdateProfile)(e)}
          className="auth-form"
          noValidate
        >
          <div className="profile-edit-grid">
            <div className="form-group">
              <label htmlFor="username">Nombre de usuario</label>
              <input
                id="username"
                autoComplete="username"
                className="form-control"
                aria-invalid={Boolean(errors.username)}
                aria-describedby={
                  errors.username ? "profile-username-error" : undefined
                }
                {...register("username", {
                  required: "El nombre de usuario es obligatorio",
                  validate: (v) =>
                    (v?.trim().length || 0) >= 3 || "Mínimo 3 caracteres",
                })}
              />
              {errors.username && (
                <span
                  id="profile-username-error"
                  className="form-error"
                  role="alert"
                >
                  {errors.username.message}
                </span>
              )}
            </div>

            <div className="form-group">
              <label htmlFor="avatar">Cambiar avatar (Cloudinary)</label>
              <input
                id="avatar"
                type="file"
                accept="image/*"
                className="form-control"
                aria-invalid={Boolean(errors.avatar)}
                aria-describedby={
                  errors.avatar ? "profile-avatar-error" : undefined
                }
                {...avatarRegisterProps}
                ref={(el) => {
                  avatarRegisterRef(el);
                  avatarInputRef.current = el;
                }}
              />
              {errors.avatar && (
                <span
                  id="profile-avatar-error"
                  className="form-error"
                  role="alert"
                >
                  {errors.avatar.message}
                </span>
              )}
            </div>
          </div>

          <div className="form-group">
            <label htmlFor="bio">
              Biografía ({(bioValue || "").length}/{MAX_BIO_LENGTH})
            </label>
            <input
              id="bio"
              maxLength={MAX_BIO_LENGTH}
              className="form-control"
              aria-invalid={Boolean(errors.bio)}
              aria-describedby={errors.bio ? "profile-bio-error" : undefined}
              {...register("bio", {
                maxLength: {
                  value: MAX_BIO_LENGTH,
                  message: `Máximo ${MAX_BIO_LENGTH} caracteres`,
                },
              })}
            />
            {errors.bio && (
              <span id="profile-bio-error" className="form-error" role="alert">
                {errors.bio.message}
              </span>
            )}
          </div>

          <div>
            <button
              type="submit"
              className="btn btn-primary"
              disabled={saving || deleting}
            >
              {saving ? "Guardando cambios..." : "Guardar perfil"}
            </button>
          </div>
        </form>
      </section>
    </main>
  );
};