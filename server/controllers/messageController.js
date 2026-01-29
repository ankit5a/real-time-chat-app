const Message = require("../models/Message");
const Conversation = require("../models/Conversation");

exports.getMessages = async (req, res) => {
  try {
    const { conversationId } = req.params;
    const { limit = 50, skip = 0 } = req.query;

    const messages = await Message.find({
      conversation: conversationId,
      deleted: false,
    })
      .populate("sender", "username avatar")
      .sort({ createdAt: -1 })
      .limit(parseInt(limit))
      .skip(parseInt(skip));

    res.json(messages.reverse());
  } catch (error) {
    res.status(500).json({ message: "Server error", error: error.message });
  }
};

exports.sendMessage = async (req, res) => {
  try {
    const { conversationId, content, messageType = "text", fileUrl } = req.body;

    const message = new Message({
      conversation: conversationId,
      sender: req.userId,
      content,
      messageType,
      fileUrl,
    });

    await message.save();
    await message.populate("sender", "username avatar");

    // Update conversation's last message
    await Conversation.findByIdAndUpdate(conversationId, {
      lastMessage: message._id,
    });

    res.status(201).json(message);
  } catch (error) {
    res.status(500).json({ message: "Server error", error: error.message });
  }
};

exports.deleteMessage = async (req, res) => {
  try {
    const { messageId } = req.params;

    const message = await Message.findById(messageId);
    if (!message) {
      return res.status(404).json({ message: "Message not found" });
    }

    if (message.sender.toString() !== req.userId.toString()) {
      return res.status(403).json({ message: "Not authorized" });
    }

    message.deleted = true;
    message.content = "This message was deleted";
    await message.save();

    res.json({ message: "Message deleted" });
  } catch (error) {
    res.status(500).json({ message: "Server error", error: error.message });
  }
};

exports.markAsRead = async (req, res) => {
  try {
    const { messageId } = req.params;

    const message = await Message.findById(messageId);
    if (!message) {
      return res.status(404).json({ message: "Message not found" });
    }

    const alreadyRead = message.readBy.some(
      (read) => read.user.toString() === req.userId.toString(),
    );

    if (!alreadyRead) {
      message.readBy.push({ user: req.userId });
      await message.save();
    }

    res.json({ message: "Marked as read" });
  } catch (error) {
    res.status(500).json({ message: "Server error", error: error.message });
  }
};
