const notFound = (req, res, next) => {
  const error = new Error(`Ruta no encontrada: ${req.originalUrl}`);
  error.status = 404;
  next(error);
};

const errorHandler = (err, req, res, next) => {
  if (res.headersSent) {
    return next(err);
  }

  console.error("ERROR EN SERVIDOR:", err);

  if (err.type === "entity.parse.failed") {
    return res.status(400).json({ message: "El JSON enviado no es válido" });
  }

  if (err.name === "MulterError") {
    const message =
      err.code === "LIMIT_FILE_SIZE"
        ? "La imagen supera el tamaño máximo permitido (5 MB)"
        : `Error al subir el archivo: ${err.message}`;
    return res.status(400).json({ message });
  }

  if (err.name === "CastError") {
    return res.status(400).json({ message: "El identificador proporcionado no es válido" });
  }

  if (err.name === "ValidationError") {
    const messages = Object.values(err.errors || {})
      .map((e) => e.message)
      .filter(Boolean);
    return res.status(400).json({
      message: messages.join(". ") || "Datos de entrada no válidos",
    });
  }

  if (err.code === 11000) {
    const duplicatedField = Object.keys(err.keyValue || err.keyPattern || {})[0];
    const fieldMessages = {
      email: "Ya existe un usuario con ese email",
      username: "Ya existe un usuario con ese nickname",
      slug: "Ya existe una película con ese identificador",
    };
    const message =
      fieldMessages[duplicatedField] || "Ya existe un registro con esos datos";
    return res.status(409).json({ message });
  }

  if (
    err.name === "JsonWebTokenError" ||
    err.name === "TokenExpiredError" ||
    err.name === "NotBeforeError"
  ) {
    return res.status(401).json({ message: "Token inválido o expirado" });
  }

  const statusCode = err.status || err.statusCode || 500;
  const isServerError = statusCode >= 500;
  const message =
    isServerError && process.env.NODE_ENV === "production"
      ? "Error interno del servidor"
      : err.message || "Error interno del servidor";

  return res.status(statusCode).json({ message });
};

module.exports = { notFound, errorHandler };