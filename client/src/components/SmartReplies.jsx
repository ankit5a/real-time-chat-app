import { useState, useEffect } from "react";
import { Sparkles } from "lucide-react";
import axios from "../config/axios";

const SmartReplies = ({ lastMessage, onSelectReply, conversationId }) => {
  const [suggestions, setSuggestions] = useState([]);
  const [loading, setLoading] = useState(false);
  const [lastProcessedMessage, setLastProcessedMessage] = useState(null);

  useEffect(() => {
    // Only fetch suggestions for new incoming messages
    if (
      lastMessage &&
      lastMessage.content &&
      lastMessage._id !== lastProcessedMessage
    ) {
      fetchSuggestions(lastMessage.content);
      setLastProcessedMessage(lastMessage._id);
    }
  }, [lastMessage]);

  const fetchSuggestions = async (message) => {
    // Skip if message is from AI or too short
    if (message.startsWith("🤖 AI:") || message.length < 5) {
      setSuggestions([]);
      return;
    }

    setLoading(true);
    try {
      const response = await axios.post("/api/ai/smart-replies", {
        message,
        context: `Conversation ID: ${conversationId}`,
      });
      setSuggestions(response.data.suggestions || []);
    } catch (error) {
      console.error("Error fetching smart replies:", error);
      // Use fallback suggestions on error
      setSuggestions(["Got it!", "Thanks!", "Sounds good"]);
    } finally {
      setLoading(false);
    }
  };

  const handleSelectSuggestion = (suggestion) => {
    onSelectReply(suggestion);
    setSuggestions([]);
  };

  if (loading) {
    return (
      <div className="flex items-center gap-2 px-4 py-2">
        <Sparkles className="w-4 h-4 text-primary-500 animate-pulse" />
        <span className="text-sm text-gray-500">Thinking of replies...</span>
      </div>
    );
  }

  if (suggestions.length === 0) {
    return null;
  }

  return (
    <div className="flex items-center gap-2 px-4 py-2 bg-gray-50 border-t border-gray-100">
      <Sparkles className="w-4 h-4 text-primary-500" />
      <div className="flex gap-2 overflow-x-auto">
        {suggestions.map((suggestion, index) => (
          <button
            key={index}
            onClick={() => handleSelectSuggestion(suggestion)}
            className="px-3 py-1.5 text-sm bg-white border border-gray-200 rounded-full 
                     hover:bg-primary-50 hover:border-primary-300 hover:text-primary-600
                     transition-all duration-200 whitespace-nowrap shadow-sm"
          >
            {suggestion}
          </button>
        ))}
      </div>
    </div>
  );
};

export default SmartReplies;
