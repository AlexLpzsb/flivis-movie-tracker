const User = require("../api/models/user");
const { verifyToken } = require("../utils/jwt");

const JWT_ERROR_NAMES = new Set([
  "JsonWebTokenError",
  "TokenExpiredError",
  "NotBeforeError",
]);

const isAuth = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return res.status(401).json({ message: "No autorizado: token no proporcionado" });
    }

    const token = authHeader.slice(7).trim();
    if (!token) {
      return res.status(401).json({ message: "No autorizado: token no proporcionado" });
    }

    const decoded = verifyToken(token);
    if (!decoded?.id) {
      return res.status(401).json({ message: "Token inválido o expirado" });
    }

    const user = await User.findById(decoded.id).select("-password");
    if (!user) {
      return res.status(401).json({ message: "No autorizado: usuario no encontrado" });
    }

    req.user = user;
    return next();
  } catch (error) {
    if (JWT_ERROR_NAMES.has(error.name) || error.name === "CastError") {
      return res.status(401).json({ message: "Token inválido o expirado" });
    }
    return next(error);
  }
};

const isAdmin = (req, res, next) => {
  if (!req.user || req.user.role !== "admin") {
    return res.status(403).json({ message: "Acceso denegado: se requiere rol de administrador" });
  }
  return next();
};

module.exports = { isAuth, isAdmin };