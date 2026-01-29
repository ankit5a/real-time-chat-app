import { useState, useEffect, useRef } from "react";
import {
  Send,
  Paperclip,
  MoreVertical,
  Phone,
  Video,
  Smile,
} from "lucide-react";
import { useSocket } from "../context/SocketContext";
import { formatMessageTime, formatLastSeen } from "../utils/dateUtils";
import axios from "axios";

const ChatArea = ({ conversation, currentUser }) => {
  const [messages, setMessages] = useState([]);
  const [newMessage, setNewMessage] = useState("");
  const [typing, setTyping] = useState(false);
  const [isTyping, setIsTyping] = useState(false);
  const messagesEndRef = useRef(null);
  const typingTimeoutRef = useRef(null);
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

      return () => {
        socket.off("new-message");
        socket.off("user-typing");
        socket.off("user-stop-typing");
      };
    }
  }, [socket, conversation, currentUser]);

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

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

    console.log("Sending message with currentUser:", currentUser); // Debug log

    const messageData = {
      conversationId: conversation._id,
      content: newMessage.trim(),
      senderId: currentUser.id || currentUser._id, // Fix: handle both id formats
      messageType: "text",
    };

    console.log("Message data being sent:", messageData); // Debug log

    socket.emit("send-message", messageData);
    setNewMessage("");
    setTyping(false);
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

  const getOtherUserStatus = () => {
    if (conversation.isGroup) return null;
    const otherUser = conversation.participants.find(
      (p) => p._id !== currentUser.id,
    );
    return otherUser?.status;
  };

  const getOtherUserLastSeen = () => {
    if (conversation.isGroup) return null;
    const otherUser = conversation.participants.find(
      (p) => p._id !== currentUser.id,
    );
    return otherUser?.lastSeen;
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
            <div className="relative">
              <img
                src={getConversationAvatar()}
                alt={getConversationName()}
                className="w-10 h-10 rounded-full object-cover"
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
                  className="w-8 h-8 rounded-full object-cover"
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
                  <p className="break-words">{message.content}</p>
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

        <div ref={messagesEndRef} />
      </div>

      {/* Message Input */}
      <div className="bg-white border-t border-gray-200 p-4">
        <form
          onSubmit={handleSendMessage}
          className="flex items-center space-x-2"
        >
          <button
            type="button"
            className="p-2 hover:bg-gray-100 rounded-lg transition"
          >
            <Paperclip className="w-5 h-5 text-gray-600" />
          </button>

          <button
            type="button"
            className="p-2 hover:bg-gray-100 rounded-lg transition"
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
            placeholder="Type a message..."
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
