const bcrypt = require("bcrypt");
const User = require("../models/user");
const { generateToken } = require("../../utils/jwt");
const { deleteFile } = require("../../utils/deleteFile");

const cleanupUploadedFile = async (file) => {
  if (file?.filename) {
    await deleteFile(file.filename);
  }
};

const register = async (req, res, next) => {
  let userSaved = false;

  try {
    const { username, email, password, bio } = req.body || {};

    const normalizedUsername = typeof username === "string" ? username.trim() : "";
    const normalizedEmail =
      typeof email === "string" ? email.trim().toLowerCase() : "";
    const rawPassword = typeof password === "string" ? password : "";

    if (!normalizedUsername || !normalizedEmail || !rawPassword) {
      await cleanupUploadedFile(req.file);
      return res
        .status(400)
        .json({ message: "Todos los campos obligatorios deben completarse" });
    }

    if (bio !== undefined && typeof bio !== "string") {
      await cleanupUploadedFile(req.file);
      return res
        .status(400)
        .json({ message: "La biografía debe ser un texto válido" });
    }

    const existingUser = await User.findOne({
      $or: [{ email: normalizedEmail }, { username: normalizedUsername }],
    });

    if (existingUser) {
      await cleanupUploadedFile(req.file);
      return res
        .status(409)
        .json({ message: "El email o nombre de usuario ya está en uso" });
    }

    const newUser = new User({
      username: normalizedUsername,
      email: normalizedEmail,
      password: rawPassword,
      bio: bio !== undefined ? bio.trim() : "",
      role: "user",
    });

    if (req.file) {
      newUser.avatar = req.file.path;
      newUser.avatarPublicId = req.file.filename;
    }

    const savedUser = await newUser.save();
    userSaved = true;

    const token = generateToken(savedUser._id);
    const userResponse = savedUser.toObject();
    delete userResponse.password;

    return res.status(201).json({
      message: "Usuario registrado con éxito",
      token,
      user: userResponse,
    });
  } catch (error) {
    if (!userSaved) {
      await cleanupUploadedFile(req.file);
    }
    return next(error);
  }
};

const login = async (req, res, next) => {
  try {
    const { email, password } = req.body || {};
    const normalizedEmail =
      typeof email === "string" ? email.trim().toLowerCase() : "";

    if (!normalizedEmail || typeof password !== "string" || !password) {
      return res
        .status(400)
        .json({ message: "Debes introducir email y contraseña" });
    }

    const user = await User.findOne({ email: normalizedEmail }).select("+password");
    if (!user) {
      return res.status(401).json({ message: "Credenciales incorrectas" });
    }

    const isPasswordValid = await bcrypt.compare(password, user.password);
    if (!isPasswordValid) {
      return res.status(401).json({ message: "Credenciales incorrectas" });
    }

    const token = generateToken(user._id);
    const userResponse = user.toObject();
    delete userResponse.password;

    return res.status(200).json({
      message: "Inicio de sesión correcto",
      token,
      user: userResponse,
    });
  } catch (error) {
    return next(error);
  }
};

const getMe = async (req, res, next) => {
  try {
    return res.status(200).json({ user: req.user });
  } catch (error) {
    return next(error);
  }
};

module.exports = { register, login, getMe };