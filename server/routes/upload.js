const express = require("express");
const router = express.Router();
const uploadController = require("../controllers/uploadController");
const authMiddleware = require("../middleware/auth");

// Upload image for chat message
router.post(
  "/image",
  authMiddleware,
  uploadController.upload.single("image"),
  uploadController.uploadImage
);

// Upload avatar/profile picture
router.post(
  "/avatar",
  authMiddleware,
  uploadController.upload.single("avatar"),
  uploadController.uploadAvatar
);

module.exports = router;
