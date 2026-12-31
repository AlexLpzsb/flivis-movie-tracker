const express = require("express");
const { register, login, getMe } = require("../controllers/auth");
const { isAuth } = require("../../middlewares/auth");
const { upload } = require("../../middlewares/file");

const authRouter = express.Router();

authRouter.post("/register", upload.single("avatar"), register);
authRouter.post("/login", login);
authRouter.get("/me", isAuth, getMe);

module.exports = authRouter;