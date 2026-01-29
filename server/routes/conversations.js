const express = require("express");
const router = express.Router();
const conversationController = require("../controllers/conversationController");
const authMiddleware = require("../middleware/auth");

router.use(authMiddleware);

router.get("/", conversationController.getConversations);
router.post("/", conversationController.createConversation);
router.delete("/:conversationId", conversationController.deleteConversation);
router.get("/users/search", conversationController.searchUsers);

module.exports = router;
