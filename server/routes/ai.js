const express = require("express");
const router = express.Router();
const authMiddleware = require("../middleware/auth");
const aiService = require("../services/aiService");
const Message = require("../models/Message");

router.use(authMiddleware);

/**
 * POST /api/ai/smart-replies
 * Generate smart reply suggestions for a message
 */
router.post("/smart-replies", async (req, res) => {
  try {
    if (!aiService.isConfigured()) {
      return res.status(503).json({ 
        error: "AI service not configured",
        suggestions: ["Got it!", "Thanks!", "Sounds good"]
      });
    }

    const { message, context } = req.body;
    
    if (!message) {
      return res.status(400).json({ error: "Message is required" });
    }

    const suggestions = await aiService.generateSmartReplies(message, context);
    res.json({ suggestions });
  } catch (error) {
    console.error("Smart replies error:", error);
    res.status(500).json({ 
      error: "Failed to generate suggestions",
      suggestions: ["Got it!", "Thanks!", "Sounds good"]
    });
  }
});

/**
 * POST /api/ai/summarize
 * Summarize a conversation
 */
router.post("/summarize", async (req, res) => {
  try {
    if (!aiService.isConfigured()) {
      return res.status(503).json({ error: "AI service not configured" });
    }

    const { conversationId } = req.body;
    
    if (!conversationId) {
      return res.status(400).json({ error: "Conversation ID is required" });
    }

    // Fetch messages from the conversation
    const messages = await Message.find({ 
      conversation: conversationId,
      deleted: false 
    })
      .populate("sender", "username")
      .sort({ createdAt: 1 })
      .limit(50); // Limit to last 50 messages for summarization

    if (messages.length === 0) {
      return res.json({ summary: "No messages to summarize." });
    }

    const summary = await aiService.summarizeChat(messages);
    res.json({ summary });
  } catch (error) {
    console.error("Summarize error:", error);
    res.status(500).json({ error: "Failed to summarize conversation" });
  }
});

/**
 * POST /api/ai/chat
 * Chat with AI (for REST-based interactions)
 */
router.post("/chat", async (req, res) => {
  try {
    if (!aiService.isConfigured()) {
      return res.status(503).json({ error: "AI service not configured" });
    }

    const { message, history } = req.body;
    
    if (!message) {
      return res.status(400).json({ error: "Message is required" });
    }

    const response = await aiService.chatWithAI(message, history || []);
    res.json({ response });
  } catch (error) {
    console.error("AI chat error:", error);
    res.status(500).json({ error: "Failed to get AI response" });
  }
});

module.exports = router;
