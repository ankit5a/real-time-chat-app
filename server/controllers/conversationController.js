const Conversation = require("../models/Conversation");
const User = require("../models/User");
const Message = require("../models/Message");

exports.getConversations = async (req, res) => {
  try {
    const conversations = await Conversation.find({
      participants: req.userId,
    })
      .populate("participants", "username avatar status")
      .populate("lastMessage")
      .populate({
        path: "lastMessage",
        populate: { path: "sender", select: "username" },
      })
      .sort({ updatedAt: -1 });

    res.json(conversations);
  } catch (error) {
    res.status(500).json({ message: "Server error", error: error.message });
  }
};

exports.createConversation = async (req, res) => {
  try {
    const { participantId, isGroup, groupName, participantIds } = req.body;

    if (isGroup) {
      const conversation = new Conversation({
        participants: [req.userId, ...participantIds],
        isGroup: true,
        groupName,
        admin: req.userId,
        groupAvatar: `https://ui-avatars.com/api/?background=random&name=${groupName}`,
      });

      await conversation.save();
      await conversation.populate("participants", "username avatar status");

      return res.status(201).json(conversation);
    }

    // Check if conversation already exists
    const existingConversation = await Conversation.findOne({
      isGroup: false,
      participants: { $all: [req.userId, participantId], $size: 2 },
    }).populate("participants", "username avatar status");

    if (existingConversation) {
      return res.json(existingConversation);
    }

    // Create new conversation
    const conversation = new Conversation({
      participants: [req.userId, participantId],
      isGroup: false,
    });

    await conversation.save();
    await conversation.populate("participants", "username avatar status");

    res.status(201).json(conversation);
  } catch (error) {
    res.status(500).json({ message: "Server error", error: error.message });
  }
};

exports.deleteConversation = async (req, res) => {
  try {
    const { conversationId } = req.params;

    const conversation = await Conversation.findById(conversationId);
    if (!conversation) {
      return res.status(404).json({ message: "Conversation not found" });
    }

    // Delete all messages in conversation
    await Message.deleteMany({ conversation: conversationId });
    await Conversation.findByIdAndDelete(conversationId);

    res.json({ message: "Conversation deleted" });
  } catch (error) {
    res.status(500).json({ message: "Server error", error: error.message });
  }
};

exports.searchUsers = async (req, res) => {
  try {
    const { query } = req.query;

    const users = await User.find({
      _id: { $ne: req.userId },
      $or: [
        { username: { $regex: query, $options: "i" } },
        { email: { $regex: query, $options: "i" } },
      ],
    })
      .select("username email avatar status")
      .limit(10);

    res.json(users);
  } catch (error) {
    res.status(500).json({ message: "Server error", error: error.message });
  }
};
