const express = require("express");
const { updateUser, deleteUser } = require("../controllers/user");
const { isAuth } = require("../../middlewares/auth");
const { upload } = require("../../middlewares/file");

const userRouter = express.Router();

const isSelfOrAdmin = (req, res, next) => {
  if (req.user._id.toString() !== req.params.id && req.user.role !== "admin") {
    return res
      .status(403)
      .json({ message: "No tienes permiso para modificar este perfil" });
  }
  return next();
};

userRouter.put("/:id", isAuth, isSelfOrAdmin, upload.single("avatar"), updateUser);
userRouter.delete("/:id", isAuth, isSelfOrAdmin, deleteUser);

module.exports = userRouter;