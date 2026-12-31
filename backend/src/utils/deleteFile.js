const { cloudinary } = require("../config/cloudinary");

const deleteFile = async (publicId) => {
  if (!publicId) return;
  try {
    await cloudinary.uploader.destroy(publicId);
  } catch (error) {
    console.error("Error al eliminar archivo en Cloudinary:", error.message);
  }
};

module.exports = { deleteFile };