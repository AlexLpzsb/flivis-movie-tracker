const User = require("../models/user");
const UserMovie = require("../models/userMovie");
const { deleteFile } = require("../../utils/deleteFile");
const { recalculateMovieRating } = require("./userMovie");

const cleanupUploadedFile = async (file) => {
  if (file?.filename) {
    await deleteFile(file.filename);
  }
};

const updateUser = async (req, res, next) => {
  let userSaved = false;

  try {
    const { id } = req.params;
    const user = await User.findById(id);

    if (!user) {
      await cleanupUploadedFile(req.file);
      return res.status(404).json({ message: "Usuario no encontrado" });
    }

    const { username, bio } = req.body || {};

    if (username !== undefined) {
      if (typeof username !== "string" || !username.trim()) {
        await cleanupUploadedFile(req.file);
        return res
          .status(400)
          .json({ message: "El nombre de usuario no puede estar vacío" });
      }
      user.username = username.trim();
    }

    if (bio !== undefined) {
      if (typeof bio !== "string") {
        await cleanupUploadedFile(req.file);
        return res
          .status(400)
          .json({ message: "La biografía debe ser un texto válido" });
      }
      user.bio = bio.trim();
    }

    const previousAvatarPublicId = user.avatarPublicId;
    if (req.file) {
      user.avatar = req.file.path;
      user.avatarPublicId = req.file.filename;
    }

    const updatedUser = await user.save();
    userSaved = true;

    if (
      req.file &&
      previousAvatarPublicId &&
      previousAvatarPublicId !== req.file.filename
    ) {
      await deleteFile(previousAvatarPublicId);
    }

    return res.status(200).json({
      message: "Perfil actualizado correctamente",
      user: updatedUser,
    });
  } catch (error) {
    if (!userSaved) {
      await cleanupUploadedFile(req.file);
    }
    return next(error);
  }
};

const deleteUser = async (req, res, next) => {
  try {
    const { id } = req.params;
    const user = await User.findById(id);

    if (!user) {
      return res.status(404).json({ message: "Usuario no encontrado" });
    }

    const ratedMovieIds = await UserMovie.distinct("movie", {
      user: id,
      rating: { $ne: null },
    });

    await UserMovie.deleteMany({ user: id });
    await User.findByIdAndDelete(id);

    if (user.avatarPublicId) {
      await deleteFile(user.avatarPublicId);
    }

    await Promise.all(
      ratedMovieIds.map((movieId) => recalculateMovieRating(movieId))
    );

    return res
      .status(200)
      .json({ message: "Usuario y registros asociados eliminados" });
  } catch (error) {
    return next(error);
  }
};

module.exports = { updateUser, deleteUser };