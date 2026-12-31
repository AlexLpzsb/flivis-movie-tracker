require("dotenv").config();
const express = require("express");
const cors = require("cors");

const { connectDB } = require("./src/config/db");
const { connectCloudinary } = require("./src/config/cloudinary");
const { notFound, errorHandler } = require("./src/middlewares/error");

const authRouter = require("./src/api/routes/auth");
const userRouter = require("./src/api/routes/user");
const movieRouter = require("./src/api/routes/movie");
const userMovieRouter = require("./src/api/routes/userMovie");

const app = express();
const PORT = process.env.PORT || 3000;

connectCloudinary();

const allowedOrigins = process.env.CLIENT_URL
  ? process.env.CLIENT_URL.split(",")
      .map((origin) => origin.trim().replace(/\/$/, ""))
      .filter(Boolean)
  : [];

app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin || allowedOrigins.length === 0 || allowedOrigins.includes(origin)) {
        return callback(null, true);
      }
      return callback(null, false);
    },
  })
);

app.use(express.json());

app.get("/", (req, res) => {
  res.status(200).json({
    status: "OK",
    app: "Flivis API",
    health: "/api/v1/health",
  });
});

app.get("/api/v1/health", (req, res) => {
  res.status(200).json({ status: "OK", app: "Flivis API" });
});

app.use("/api/v1/auth", authRouter);
app.use("/api/v1/users", userRouter);
app.use("/api/v1/movies", movieRouter);
app.use("/api/v1/user-movies", userMovieRouter);

app.use(notFound);
app.use(errorHandler);

const startServer = async () => {
  try {
    await connectDB();
    app.listen(PORT, () => {
      console.log(`Servidor Flivis corriendo en el puerto ${PORT}`);
    });
  } catch (error) {
    console.error("No se pudo iniciar el servidor:", error.message);
    process.exit(1);
  }
};

startServer();