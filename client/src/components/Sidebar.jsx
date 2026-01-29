import { useState, useEffect } from "react";
import { Search, Plus, LogOut, X, Users, Settings } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { formatMessageTime } from "../utils/dateUtils";
import axios from "../config/axios";

const Sidebar = ({
  conversations,
  selectedConversation,
  onSelectConversation,
  onNewConversation,
  currentUser,
  onViewProfile,
}) => {
  const { logout } = useAuth();
  const [showNewChat, setShowNewChat] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [users, setUsers] = useState([]);
  const [searching, setSearching] = useState(false);

  useEffect(() => {
    if (searchQuery.trim()) {
      searchUsers();
    } else {
      setUsers([]);
    }
  }, [searchQuery]);

  const searchUsers = async () => {
    setSearching(true);
    try {
      const response = await axios.get(
        `/api/conversations/users/search?query=${searchQuery}`,
      );
      setUsers(response.data);
    } catch (error) {
      console.error("Error searching users:", error);
    } finally {
      setSearching(false);
    }
  };

  const handleStartChat = async (userId) => {
    try {
      const response = await axios.post("/api/conversations", {
        participantId: userId,
      });
      onNewConversation(response.data);
      setShowNewChat(false);
      setSearchQuery("");
      setUsers([]);
    } catch (error) {
      console.error("Error creating conversation:", error);
    }
  };

  const getConversationName = (conversation) => {
    if (conversation.isGroup) {
      return conversation.groupName;
    }
    const otherUser = conversation.participants.find(
      (p) => p._id !== currentUser.id,
    );
    return otherUser?.username || "Unknown User";
  };

  const getConversationAvatar = (conversation) => {
    if (conversation.isGroup) {
      return conversation.groupAvatar;
    }
    const otherUser = conversation.participants.find(
      (p) => p._id !== currentUser.id,
    );
    return otherUser?.avatar || "";
  };

  const getOtherUser = (conversation) => {
    if (conversation.isGroup) return null;
    return conversation.participants.find((p) => p._id !== currentUser.id);
  };

  const getLastMessagePreview = (conversation) => {
    if (!conversation.lastMessage) return "No messages yet";
    const content = conversation.lastMessage.content;
    return content.length > 40 ? content.substring(0, 40) + "..." : content;
  };

  const handleAvatarClick = (e, conversation) => {
    e.stopPropagation();
    const otherUser = getOtherUser(conversation);
    if (otherUser && onViewProfile) {
      onViewProfile(otherUser);
    }
  };

  const handleCurrentUserAvatarClick = () => {
    if (onViewProfile) {
      onViewProfile(currentUser);
    }
  };

  return (
    <div className="w-full md:w-80 lg:w-96 bg-white border-r border-gray-200 flex flex-col h-full">
      {/* Header */}
      <div className="p-4 border-b border-gray-200 bg-gradient-to-r from-primary-500 to-primary-600">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center space-x-3">
            {/* Current user avatar - clickable */}
            <img
              src={currentUser?.avatar}
              alt={currentUser?.username}
              className="w-10 h-10 rounded-full object-cover cursor-pointer border-2 border-white/50 hover:border-white transition"
              onClick={handleCurrentUserAvatarClick}
              title="View your profile"
            />
            <h1 className="text-xl font-bold text-white">Messages</h1>
          </div>
          <div className="flex items-center space-x-1">
            <button
              onClick={handleCurrentUserAvatarClick}
              className="p-2 hover:bg-white/10 rounded-lg transition"
              title="Settings"
            >
              <Settings className="w-5 h-5 text-white" />
            </button>
            <button
              onClick={logout}
              className="p-2 hover:bg-white/10 rounded-lg transition"
              title="Logout"
            >
              <LogOut className="w-5 h-5 text-white" />
            </button>
          </div>
        </div>

        <div className="flex items-center space-x-2">
          <div className="flex-1 relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
            <input
              type="text"
              placeholder="Search conversations..."
              className="w-full pl-9 pr-4 py-2 bg-white rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-white/50"
            />
          </div>
          <button
            onClick={() => setShowNewChat(true)}
            className="p-2 bg-white text-primary-500 rounded-lg hover:bg-gray-100 transition"
          >
            <Plus className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* Conversations List */}
      <div className="flex-1 overflow-y-auto">
        {conversations.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full text-gray-400 p-8">
            <Users className="w-16 h-16 mb-4 opacity-50" />
            <p className="text-center">No conversations yet</p>
            <p className="text-sm text-center mt-2">
              Start a new chat to get started
            </p>
          </div>
        ) : (
          conversations.map((conversation) => (
            <div
              key={conversation._id}
              onClick={() => onSelectConversation(conversation)}
              className={`p-4 border-b border-gray-100 cursor-pointer hover:bg-gray-50 transition ${
                selectedConversation?._id === conversation._id
                  ? "bg-primary-50 border-l-4 border-l-primary-500"
                  : ""
              }`}
            >
              <div className="flex items-center space-x-3">
                <div 
                  className="relative"
                  onClick={(e) => handleAvatarClick(e, conversation)}
                >
                  <img
                    src={getConversationAvatar(conversation)}
                    alt={getConversationName(conversation)}
                    className="w-12 h-12 rounded-full object-cover cursor-pointer hover:opacity-80 transition"
                  />
                  {!conversation.isGroup && (
                    <div
                      className={`absolute bottom-0 right-0 w-3 h-3 rounded-full border-2 border-white ${
                        conversation.participants.find(
                          (p) => p._id !== currentUser.id,
                        )?.status === "online"
                          ? "bg-green-500"
                          : "bg-gray-400"
                      }`}
                    ></div>
                  )}
                </div>

                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between">
                    <h3 className="font-semibold text-gray-800 truncate">
                      {getConversationName(conversation)}
                    </h3>
                    {conversation.lastMessage && (
                      <span className="text-xs text-gray-500">
                        {formatMessageTime(conversation.lastMessage.createdAt)}
                      </span>
                    )}
                  </div>
                  <p className="text-sm text-gray-600 truncate">
                    {getLastMessagePreview(conversation)}
                  </p>
                </div>
              </div>
            </div>
          ))
        )}
      </div>

      {/* New Chat Modal */}
      {showNewChat && (
        <div className="absolute inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg w-full max-w-md m-4 p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl font-bold text-gray-800">New Chat</h2>
              <button
                onClick={() => {
                  setShowNewChat(false);
                  setSearchQuery("");
                  setUsers([]);
                }}
                className="p-2 hover:bg-gray-100 rounded-lg transition"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="relative mb-4">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
              <input
                type="text"
                placeholder="Search users..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-9 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent outline-none"
              />
            </div>

            <div className="max-h-96 overflow-y-auto">
              {searching ? (
                <div className="text-center py-8 text-gray-500">
                  Searching...
                </div>
              ) : users.length === 0 ? (
                <div className="text-center py-8 text-gray-500">
                  {searchQuery
                    ? "No users found"
                    : "Search for users to start chatting"}
                </div>
              ) : (
                users.map((user) => (
                  <div
                    key={user._id}
                    onClick={() => handleStartChat(user._id)}
                    className="flex items-center space-x-3 p-3 hover:bg-gray-50 rounded-lg cursor-pointer transition"
                  >
                    <img
                      src={user.avatar}
                      alt={user.username}
                      className="w-10 h-10 rounded-full object-cover"
                    />
                    <div>
                      <h3 className="font-medium text-gray-800">
                        {user.username}
                      </h3>
                      <p className="text-sm text-gray-600">{user.email}</p>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Sidebar;
