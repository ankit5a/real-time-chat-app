import { useState, useEffect } from "react";
import { useAuth } from "../context/AuthContext";
import { useSocket } from "../context/SocketContext";
import Sidebar from "../components/Sidebar";
import ChatArea from "../components/ChatArea";
import axios from "axios";

const Chat = () => {
  const { user } = useAuth();
  const { socket } = useSocket();
  const [conversations, setConversations] = useState([]);
  const [selectedConversation, setSelectedConversation] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchConversations();
  }, []);

  useEffect(() => {
    if (socket) {
      socket.on("conversation-updated", (updatedConversation) => {
        setConversations((prev) => {
          const index = prev.findIndex(
            (c) => c._id === updatedConversation._id,
          );
          if (index !== -1) {
            const newConversations = [...prev];
            newConversations[index] = updatedConversation;
            return newConversations.sort(
              (a, b) => new Date(b.updatedAt) - new Date(a.updatedAt),
            );
          }
          return [updatedConversation, ...prev];
        });

        // Update selected conversation if it's the one that was updated
        if (selectedConversation?._id === updatedConversation._id) {
          setSelectedConversation(updatedConversation);
        }
      });

      socket.on("user-status-change", ({ userId, status, lastSeen }) => {
        setConversations((prev) =>
          prev.map((conversation) => ({
            ...conversation,
            participants: conversation.participants.map((participant) =>
              participant._id === userId
                ? { ...participant, status, lastSeen }
                : participant,
            ),
          })),
        );

        if (selectedConversation) {
          setSelectedConversation((prev) => ({
            ...prev,
            participants: prev.participants.map((participant) =>
              participant._id === userId
                ? { ...participant, status, lastSeen }
                : participant,
            ),
          }));
        }
      });

      return () => {
        socket.off("conversation-updated");
        socket.off("user-status-change");
      };
    }
  }, [socket, selectedConversation]);

  const fetchConversations = async () => {
    try {
      const response = await axios.get("/api/conversations");
      setConversations(response.data);
    } catch (error) {
      console.error("Error fetching conversations:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleSelectConversation = (conversation) => {
    setSelectedConversation(conversation);
  };

  const handleNewConversation = (conversation) => {
    setConversations((prev) => [conversation, ...prev]);
    setSelectedConversation(conversation);
  };

  if (loading) {
    return (
      <div className="h-screen flex items-center justify-center bg-gray-50">
        <div className="text-center">
          <div className="w-16 h-16 border-4 border-primary-500 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-gray-600">Loading conversations...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="h-screen flex overflow-hidden">
      <Sidebar
        conversations={conversations}
        selectedConversation={selectedConversation}
        onSelectConversation={handleSelectConversation}
        onNewConversation={handleNewConversation}
        currentUser={user}
      />
      <ChatArea conversation={selectedConversation} currentUser={user} />
    </div>
  );
};

export default Chat;
