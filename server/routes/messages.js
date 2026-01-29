const express = require("express");
const router = express.Router();
const messageController = require("../controllers/messageController");
const authMiddleware = require("../middleware/auth");

router.use(authMiddleware);

router.get("/:conversationId", messageController.getMessages);
router.post("/", messageController.sendMessage);
router.delete("/:messageId", messageController.deleteMessage);
router.patch("/:messageId/read", messageController.markAsRead);

module.exports = router;
