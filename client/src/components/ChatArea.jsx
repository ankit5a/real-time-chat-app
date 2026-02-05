import { useState, useEffect, useRef } from "react";
import {
  Send,
  Paperclip,
  MoreVertical,
  Phone,
  Video,
  Smile,
  X,
  Image as ImageIcon,
  FileText,
  Sparkles,
} from "lucide-react";
import EmojiPicker from "emoji-picker-react";
import { useSocket } from "../context/SocketContext";
import { formatMessageTime, formatLastSeen } from "../utils/dateUtils";
import axios from "../config/axios";
import { toast } from "react-toastify";
import SmartReplies from "./SmartReplies";
import ChatSummary from "./ChatSummary";

const ChatArea = ({ conversation, currentUser, onViewProfile }) => {
  const [messages, setMessages] = useState([]);
  const [newMessage, setNewMessage] = useState("");
  const [typing, setTyping] = useState(false);
  const [isTyping, setIsTyping] = useState(false);
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [previewImage, setPreviewImage] = useState(null);
  const [showSummary, setShowSummary] = useState(false);
  const [aiTyping, setAiTyping] = useState(false);
  const [lastIncomingMessage, setLastIncomingMessage] = useState(null);
  const messagesEndRef = useRef(null);
  const typingTimeoutRef = useRef(null);
  const fileInputRef = useRef(null);
  const emojiPickerRef = useRef(null);
  const { socket } = useSocket();

  useEffect(() => {
    if (conversation) {
      fetchMessages();

      if (socket) {
        socket.emit("join-conversation", conversation._id);
      }
    }

    return () => {
      if (socket && conversation) {
        socket.emit("leave-conversation", conversation._id);
      }
    };
  }, [conversation, socket]);

  useEffect(() => {
    if (socket) {
      socket.on("new-message", (message) => {
        if (message.conversation === conversation?._id) {
          setMessages((prev) => [...prev, message]);
          scrollToBottom();
          // Track last incoming message for smart replies (not from current user and not AI)
          if (message.sender._id !== currentUser.id && !message.content.startsWith("🤖 AI:")) {
            setLastIncomingMessage(message);
          }
        }
      });

      socket.on("user-typing", ({ conversationId, userId }) => {
        if (conversationId === conversation?._id && userId !== currentUser.id) {
          setIsTyping(true);
        }
      });

      socket.on("user-stop-typing", ({ conversationId }) => {
        if (conversationId === conversation?._id) {
          setIsTyping(false);
        }
      });

      // AI typing indicator
      socket.on("ai-typing", ({ conversationId, isTyping }) => {
        if (conversationId === conversation?._id) {
          setAiTyping(isTyping);
        }
      });

      // AI response handler
      socket.on("ai-response", ({ conversationId, error }) => {
        if (conversationId === conversation?._id && error) {
          toast.error(error);
        }
      });

      return () => {
        socket.off("new-message");
        socket.off("user-typing");
        socket.off("user-stop-typing");
        socket.off("ai-typing");
        socket.off("ai-response");
      };
    }
  }, [socket, conversation, currentUser]);

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  // Close emoji picker when clicking outside
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (
        emojiPickerRef.current &&
        !emojiPickerRef.current.contains(event.target)
      ) {
        setShowEmojiPicker(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const fetchMessages = async () => {
    try {
      const response = await axios.get(`/api/messages/${conversation._id}`);
      setMessages(response.data);
    } catch (error) {
      console.error("Error fetching messages:", error);
    }
  };

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  const handleTyping = () => {
    if (!typing && socket) {
      setTyping(true);
      socket.emit("typing-start", {
        conversationId: conversation._id,
        userId: currentUser.id,
      });
    }

    clearTimeout(typingTimeoutRef.current);
    typingTimeoutRef.current = setTimeout(() => {
      setTyping(false);
      if (socket) {
        socket.emit("typing-stop", {
          conversationId: conversation._id,
          userId: currentUser.id,
        });
      }
    }, 1000);
  };

  const handleSendMessage = async (e) => {
    e.preventDefault();

    if (!newMessage.trim() || !socket) return;

    const trimmedMessage = newMessage.trim();
    
    // Check for @AI mention (case-insensitive, handles @AI, @ai, @Ai etc.)
    // Matches: "@AI question" or "@ai question" anywhere in the message
    const aiMentionMatch = trimmedMessage.match(/@ai\s+(.+)/i);
    
    const messageData = {
      conversationId: conversation._id,
      content: trimmedMessage,
      senderId: currentUser.id || currentUser._id,
      messageType: "text",
    };

    socket.emit("send-message", messageData);
    setNewMessage("");
    setTyping(false);
    setShowEmojiPicker(false);

    // If @AI was mentioned, send to AI
    if (aiMentionMatch) {
      const aiQuery = aiMentionMatch[1];
      const recentHistory = messages.slice(-10).map((msg) => ({
        content: msg.content,
        isAI: msg.content?.startsWith("🤖 AI:") || false,
      }));

      console.log("Sending AI chat request:", aiQuery);
      
      socket.emit("ai-chat", {
        conversationId: conversation._id,
        message: aiQuery,
        userId: currentUser.id || currentUser._id,
        history: recentHistory,
      });
    }
  };

  // Handle smart reply selection
  const handleSmartReplySelect = (reply) => {
    // Auto-send the reply directly without setting in text box
    if (socket) {
      const messageData = {
        conversationId: conversation._id,
        content: reply,
        senderId: currentUser.id || currentUser._id,
        messageType: "text",
      };
      socket.emit("send-message", messageData);
      setLastIncomingMessage(null);
      setNewMessage(""); // Clear any existing text
    }
  };

  const handleEmojiClick = (emojiData) => {
    setNewMessage((prev) => prev + emojiData.emoji);
  };

  const handleImageSelect = async (e) => {
    const file = e.target.files[0];
    if (!file || !file.type.startsWith("image/")) {
      toast.error("Please select a valid image file");
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      toast.warning("Image size must be less than 5MB");
      return;
    }

    setUploading(true);
    try {
      const formData = new FormData();
      formData.append("image", file);

      const response = await axios.post("/api/upload/image", formData, {
        headers: { "Content-Type": "multipart/form-data" },
      });

      // Send image message
      if (socket) {
        socket.emit("send-message", {
          conversationId: conversation._id,
          content: "📷 Image",
          senderId: currentUser.id || currentUser._id,
          messageType: "image",
          fileUrl: response.data.url,
        });
      }
      toast.success("Image sent successfully 🚀");
    } catch (error) {
      console.error("Error uploading image:", error);
      toast.error("Failed to upload image. Please try again");
    } finally {
      setUploading(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
    }
  };

  const getConversationName = () => {
    if (conversation.isGroup) {
      return conversation.groupName;
    }
    const otherUser = conversation.participants.find(
      (p) => p._id !== currentUser.id,
    );
    return otherUser?.username || "Unknown User";
  };

  const getConversationAvatar = () => {
    if (conversation.isGroup) {
      return conversation.groupAvatar;
    }
    const otherUser = conversation.participants.find(
      (p) => p._id !== currentUser.id,
    );
    return otherUser?.avatar || "";
  };

  const getOtherUser = () => {
    if (conversation.isGroup) return null;
    return conversation.participants.find((p) => p._id !== currentUser.id);
  };

  const getOtherUserStatus = () => {
    const otherUser = getOtherUser();
    return otherUser?.status;
  };

  const getOtherUserLastSeen = () => {
    const otherUser = getOtherUser();
    return otherUser?.lastSeen;
  };

  const handleAvatarClick = () => {
    const otherUser = getOtherUser();
    if (otherUser && onViewProfile) {
      onViewProfile(otherUser);
    }
  };

  const handleMessageAvatarClick = (sender) => {
    if (onViewProfile && sender._id !== currentUser.id) {
      onViewProfile(sender);
    }
  };

  const renderMessage = (message) => {
    if (message.messageType === "image" && message.fileUrl) {
      return (
        <div className="max-w-xs">
          <img
            src={message.fileUrl}
            alt="Shared image"
            className="rounded-lg cursor-pointer hover:opacity-90 transition"
            onClick={() => setPreviewImage(message.fileUrl)}
          />
        </div>
      );
    }
    return <p className="break-words">{message.content}</p>;
  };

  if (!conversation) {
    return (
      <div className="flex-1 flex items-center justify-center bg-gray-50">
        <div className="text-center">
          <div className="w-24 h-24 bg-primary-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <Send className="w-12 h-12 text-primary-500" />
          </div>
          <h2 className="text-2xl font-semibold text-gray-800 mb-2">
            Welcome to Chat
          </h2>
          <p className="text-gray-600">
            Select a conversation to start messaging
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex-1 flex flex-col bg-gray-50 h-full">
      {/* Chat Header */}
      <div className="bg-white border-b border-gray-200 p-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div
              className="relative cursor-pointer"
              onClick={handleAvatarClick}
            >
              <img
                src={getConversationAvatar()}
                alt={getConversationName()}
                className="w-10 h-10 rounded-full object-cover hover:opacity-80 transition"
              />
              {!conversation.isGroup && getOtherUserStatus() === "online" && (
                <div className="absolute bottom-0 right-0 w-3 h-3 bg-green-500 rounded-full border-2 border-white"></div>
              )}
            </div>
            <div>
              <h2 className="font-semibold text-gray-800">
                {getConversationName()}
              </h2>
              <p className="text-sm text-gray-600">
                {!conversation.isGroup &&
                  (getOtherUserStatus() === "online"
                    ? "Online"
                    : `Last seen ${formatLastSeen(getOtherUserLastSeen())}`)}
                {conversation.isGroup &&
                  `${conversation.participants.length} members`}
              </p>
            </div>
          </div>

          <div className="flex items-center space-x-2">
            <button 
              onClick={() => setShowSummary(true)}
              className="p-2 hover:bg-gray-100 rounded-lg transition group"
              title="Summarize conversation"
            >
              <FileText className="w-5 h-5 text-gray-600 group-hover:text-primary-500" />
            </button>
            <button className="p-2 hover:bg-gray-100 rounded-lg transition">
              <Phone className="w-5 h-5 text-gray-600" />
            </button>
            <button className="p-2 hover:bg-gray-100 rounded-lg transition">
              <Video className="w-5 h-5 text-gray-600" />
            </button>
            <button className="p-2 hover:bg-gray-100 rounded-lg transition">
              <MoreVertical className="w-5 h-5 text-gray-600" />
            </button>
          </div>
        </div>
      </div>

      {/* Messages Area */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {messages.map((message, index) => {
          const isOwn = message.sender._id === currentUser.id;
          const showAvatar =
            index === 0 ||
            messages[index - 1].sender._id !== message.sender._id;

          return (
            <div
              key={message._id}
              className={`flex items-end space-x-2 ${isOwn ? "flex-row-reverse space-x-reverse" : ""}`}
            >
              {showAvatar && !isOwn && (
                <img
                  src={message.sender.avatar}
                  alt={message.sender.username}
                  className="w-8 h-8 rounded-full object-cover cursor-pointer hover:opacity-80 transition"
                  onClick={() => handleMessageAvatarClick(message.sender)}
                />
              )}
              {!showAvatar && !isOwn && <div className="w-8"></div>}

              <div
                className={`flex flex-col ${isOwn ? "items-end" : "items-start"} max-w-xs lg:max-w-md`}
              >
                {showAvatar && !isOwn && (
                  <span className="text-xs text-gray-600 mb-1 ml-2">
                    {message.sender.username}
                  </span>
                )}
                <div
                  className={`px-4 py-2 rounded-2xl ${
                    isOwn
                      ? "bg-primary-500 text-white rounded-br-none"
                      : "bg-white text-gray-800 rounded-bl-none shadow-sm"
                  }`}
                >
                  {renderMessage(message)}
                </div>
                <span className="text-xs text-gray-500 mt-1 mx-2">
                  {formatMessageTime(message.createdAt)}
                </span>
              </div>
            </div>
          );
        })}

        {isTyping && (
          <div className="flex items-center space-x-2">
            <div className="bg-gray-200 rounded-full px-4 py-2">
              <div className="flex space-x-1">
                <div className="w-2 h-2 bg-gray-500 rounded-full animate-bounce"></div>
                <div
                  className="w-2 h-2 bg-gray-500 rounded-full animate-bounce"
                  style={{ animationDelay: "0.1s" }}
                ></div>
                <div
                  className="w-2 h-2 bg-gray-500 rounded-full animate-bounce"
                  style={{ animationDelay: "0.2s" }}
                ></div>
              </div>
            </div>
          </div>
        )}

        {/* AI Typing Indicator */}
        {aiTyping && (
          <div className="flex items-center space-x-2">
            <div className="bg-gradient-to-r from-purple-100 to-primary-100 rounded-full px-4 py-2 flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-primary-500 animate-pulse" />
              <span className="text-sm text-gray-600">AI is thinking</span>
              <div className="flex space-x-1">
                <div className="w-1.5 h-1.5 bg-primary-500 rounded-full animate-bounce"></div>
                <div
                  className="w-1.5 h-1.5 bg-primary-500 rounded-full animate-bounce"
                  style={{ animationDelay: "0.1s" }}
                ></div>
                <div
                  className="w-1.5 h-1.5 bg-primary-500 rounded-full animate-bounce"
                  style={{ animationDelay: "0.2s" }}
                ></div>
              </div>
            </div>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Image Preview Modal */}
      {previewImage && (
        <div
          className="fixed inset-0 bg-black/80 flex items-center justify-center z-50 p-4"
          onClick={() => setPreviewImage(null)}
        >
          <button
            className="absolute top-4 right-4 p-2 bg-white/10 hover:bg-white/20 rounded-full transition"
            onClick={() => setPreviewImage(null)}
          >
            <X className="w-6 h-6 text-white" />
          </button>
          <img
            src={previewImage}
            alt="Preview"
            className="max-w-full max-h-full object-contain rounded-lg"
            onClick={(e) => e.stopPropagation()}
          />
        </div>
      )}

      {/* Chat Summary Modal */}
      {showSummary && (
        <ChatSummary
          conversationId={conversation._id}
          onClose={() => setShowSummary(false)}
        />
      )}

      {/* Smart Replies */}
      <SmartReplies
        lastMessage={lastIncomingMessage}
        onSelectReply={handleSmartReplySelect}
        conversationId={conversation._id}
      />

      {/* Message Input */}
      <div className="bg-white border-t border-gray-200 p-4">
        {/* Emoji Picker */}
        {showEmojiPicker && (
          <div ref={emojiPickerRef} className="absolute bottom-20 left-4 z-50">
            <EmojiPicker
              onEmojiClick={handleEmojiClick}
              theme="light"
              emojiStyle="native"
              height={350}
              width={300}
            />
          </div>
        )}

        <form
          onSubmit={handleSendMessage}
          className="flex items-center space-x-2"
        >
          {/* Hidden file input */}
          <input
            type="file"
            ref={fileInputRef}
            onChange={handleImageSelect}
            accept="image/*"
            className="hidden"
          />

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            disabled={uploading}
            className="p-2 hover:bg-gray-100 rounded-lg transition disabled:opacity-50"
            title="Send image"
          >
            {uploading ? (
              <div className="w-5 h-5 border-2 border-primary-500 border-t-transparent rounded-full animate-spin"></div>
            ) : (
              <Paperclip className="w-5 h-5 text-gray-600" />
            )}
          </button>

          <button
            type="button"
            onClick={() => setShowEmojiPicker(!showEmojiPicker)}
            className={`p-2 hover:bg-gray-100 rounded-lg transition ${showEmojiPicker ? "bg-gray-100" : ""}`}
            title="Add emoji"
          >
            <Smile className="w-5 h-5 text-gray-600" />
          </button>

          <input
            type="text"
            value={newMessage}
            onChange={(e) => {
              setNewMessage(e.target.value);
              handleTyping();
            }}
            placeholder="Type a message... (use @AI to chat with AI)"
            className="flex-1 px-4 py-2 border border-gray-300 rounded-full focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent"
          />

          <button
            type="submit"
            disabled={!newMessage.trim()}
            className="p-2 bg-primary-500 text-white rounded-full hover:bg-primary-600 transition disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <Send className="w-5 h-5" />
          </button>
        </form>
      </div>
    </div>
  );
};

export default ChatArea;
