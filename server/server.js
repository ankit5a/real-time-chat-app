const express = require("express");
const http = require("http");
const socketIo = require("socket.io");
const mongoose = require("mongoose");
const cors = require("cors");
require("dotenv").config();

const authRoutes = require("./routes/auth");
const conversationRoutes = require("./routes/conversations");
const messageRoutes = require("./routes/messages");
const uploadRoutes = require("./routes/upload");
const aiRoutes = require("./routes/ai");
const User = require("./models/User");
const Message = require("./models/Message");
const Conversation = require("./models/Conversation");
const aiService = require("./services/aiService");

const app = express();
const server = http.createServer(app);
const io = socketIo(server, {
  cors: {
    origin: process.env.CLIENT_URL || "http://localhost:5173",
    methods: ["GET", "POST"],
  },
});

// Middleware
app.use(cors());
app.use(express.json({ limit: "10mb" }));

// Routes
app.use("/api/auth", authRoutes);
app.use("/api/conversations", conversationRoutes);
app.use("/api/messages", messageRoutes);
app.use("/api/upload", uploadRoutes);
app.use("/api/ai", aiRoutes);

// MongoDB connection
const MONGODB_URI =
  process.env.MONGODB_URI || "mongodb://localhost:27017/chatapp";

mongoose
  .connect(MONGODB_URI)
  .then(() => console.log("Connected to MongoDB"))
  .catch((err) => console.error("MongoDB connection error:", err));

// Socket.io connection handling
const userSockets = new Map(); // userId -> socketId mapping

io.on("connection", (socket) => {
  console.log("New client connected:", socket.id);

  // User authentication and setup
  socket.on("user-connected", async (userId) => {
    try {
      userSockets.set(userId, socket.id);
      socket.userId = userId;

      // Update user status
      await User.findByIdAndUpdate(userId, {
        status: "online",
        lastSeen: new Date(),
      });

      // Notify all users about online status
      io.emit("user-status-change", { userId, status: "online" });

      console.log(`User ${userId} connected`);
    } catch (error) {
      console.error("Error in user-connected:", error);
    }
  });

  // Join conversation room
  socket.on("join-conversation", (conversationId) => {
    socket.join(conversationId);
    console.log(`Socket ${socket.id} joined conversation ${conversationId}`);
  });

  // Leave conversation room
  socket.on("leave-conversation", (conversationId) => {
    socket.leave(conversationId);
    console.log(`Socket ${socket.id} left conversation ${conversationId}`);
  });

  // Send message
  socket.on("send-message", async (data) => {
    try {
      const { conversationId, content, senderId, messageType, fileUrl } = data;

      const message = new Message({
        conversation: conversationId,
        sender: senderId,
        content,
        messageType: messageType || "text",
        fileUrl,
      });

      await message.save();
      await message.populate("sender", "username avatar");

      // Update conversation's last message
      await Conversation.findByIdAndUpdate(conversationId, {
        lastMessage: message._id,
        updatedAt: new Date(),
      });

      // Emit to all users in the conversation
      io.to(conversationId).emit("new-message", message);

      // Emit conversation update
      const conversation = await Conversation.findById(conversationId)
        .populate("participants", "username avatar status")
        .populate("lastMessage")
        .populate({
          path: "lastMessage",
          populate: { path: "sender", select: "username" },
        });

      conversation.participants.forEach((participant) => {
        const participantSocketId = userSockets.get(participant._id.toString());
        if (participantSocketId) {
          io.to(participantSocketId).emit("conversation-updated", conversation);
        }
      });
    } catch (error) {
      console.error("Error sending message:", error);
      socket.emit("message-error", { error: error.message });
    }
  });

  // Typing indicator
  socket.on("typing-start", async (data) => {
    const { conversationId, userId } = data;
    socket.to(conversationId).emit("user-typing", { conversationId, userId });
  });

  socket.on("typing-stop", async (data) => {
    const { conversationId, userId } = data;
    socket
      .to(conversationId)
      .emit("user-stop-typing", { conversationId, userId });
  });

  // Message read receipt
  socket.on("message-read", async (data) => {
    try {
      const { messageId, userId } = data;

      const message = await Message.findById(messageId);
      if (message) {
        const alreadyRead = message.readBy.some(
          (read) => read.user.toString() === userId.toString(),
        );

        if (!alreadyRead) {
          message.readBy.push({ user: userId });
          await message.save();

          io.to(message.conversation.toString()).emit("message-read-update", {
            messageId,
            userId,
          });
        }
      }
    } catch (error) {
      console.error("Error marking message as read:", error);
    }
  });

  // AI Chat - handle @AI mentions
  socket.on("ai-chat", async (data) => {
    console.log("Received ai-chat event:", JSON.stringify(data, null, 2));
    try {
      const { conversationId, message, userId, history } = data;

      if (!aiService.isConfigured()) {
        console.log("AI service not configured - missing GEMINI_API_KEY");
        socket.emit("ai-response", {
          conversationId,
          error: "AI service is not configured. Please add GEMINI_API_KEY to your .env file.",
        });
        return;
      }

      console.log("AI service configured, processing request...");

      // Emit typing indicator
      socket.emit("ai-typing", { conversationId, isTyping: true });

      // Get AI response
      const aiResponse = await aiService.chatWithAI(message, history || []);
      console.log("AI response received:", aiResponse.substring(0, 100) + "...");

      // Stop typing indicator
      socket.emit("ai-typing", { conversationId, isTyping: false });

      // Create AI message in database
      const aiMessage = new Message({
        conversation: conversationId,
        sender: userId, // AI message tagged with user who triggered it
        content: `🤖 AI: ${aiResponse}`,
        messageType: "text",
      });

      await aiMessage.save();
      await aiMessage.populate("sender", "username avatar");

      // Update conversation's last message
      await Conversation.findByIdAndUpdate(conversationId, {
        lastMessage: aiMessage._id,
        updatedAt: new Date(),
      });

      // Emit the AI response to all users in conversation
      io.to(conversationId).emit("new-message", aiMessage);

      // Send AI response event
      socket.emit("ai-response", {
        conversationId,
        response: aiResponse,
        messageId: aiMessage._id,
      });
      
      console.log("AI chat complete - message saved and emitted");
    } catch (error) {
      console.error("Error in AI chat:", error.message || error);
      socket.emit("ai-typing", { conversationId: data.conversationId, isTyping: false });
      socket.emit("ai-response", {
        conversationId: data.conversationId,
        error: `Failed to get AI response: ${error.message || "Unknown error"}`,
      });
    }
  });

  // Disconnect
  socket.on("disconnect", async () => {
    try {
      if (socket.userId) {
        userSockets.delete(socket.userId);

        // Update user status
        await User.findByIdAndUpdate(socket.userId, {
          status: "offline",
          lastSeen: new Date(),
        });

        // Notify all users about offline status
        io.emit("user-status-change", {
          userId: socket.userId,
          status: "offline",
          lastSeen: new Date(),
        });

        console.log(`User ${socket.userId} disconnected`);
      }
    } catch (error) {
      console.error("Error in disconnect:", error);
    }
  });
});

const PORT = process.env.PORT || 5000;
server.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
