const cloudinary = require("cloudinary").v2;

const REQUIRED_CLOUDINARY_VARS = [
  "CLOUDINARY_CLOUD_NAME",
  "CLOUDINARY_API_KEY",
  "CLOUDINARY_API_SECRET",
];

const connectCloudinary = () => {
  const missingVars = REQUIRED_CLOUDINARY_VARS.filter((name) => !process.env[name]);

  if (missingVars.length > 0) {
    console.warn(
      `Cloudinary sin configurar. Faltan variables de entorno: ${missingVars.join(", ")}`
    );
    return;
  }

  cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET,
    secure: true,
  });

  console.log("Cloudinary configurado correctamente");
};

module.exports = { connectCloudinary, cloudinary };