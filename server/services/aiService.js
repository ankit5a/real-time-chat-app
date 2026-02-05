const { GoogleGenerativeAI } = require("@google/generative-ai");

// Initialize Google Generative AI client
const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);

const SYSTEM_PROMPT = `You are a helpful AI assistant integrated into a chat application. 
You help users with questions, provide information, and assist with various tasks.
Keep your responses concise and friendly. Use emojis sparingly to keep the conversation engaging.`;

/**
 * Chat with AI - handles @AI mentions and direct AI conversations
 * @param {string} userMessage - The user's message
 * @param {Array} conversationHistory - Recent messages for context
 * @returns {Promise<string>} AI response
 */
async function chatWithAI(userMessage, conversationHistory = []) {
  try {
    const model = genAI.getGenerativeModel({ model: "gemini-pro" });

    // Build conversation history for context
    let contextPrompt = SYSTEM_PROMPT + "\n\n";
    
    // Add conversation history for context (last 10 messages)
    const recentHistory = conversationHistory.slice(-10);
    if (recentHistory.length > 0) {
      contextPrompt += "Recent conversation:\n";
      for (const msg of recentHistory) {
        const role = msg.isAI ? "Assistant" : "User";
        contextPrompt += `${role}: ${msg.content}\n`;
      }
      contextPrompt += "\n";
    }

    contextPrompt += `User: ${userMessage}\n\nAssistant:`;

    const result = await model.generateContent(contextPrompt);
    const response = await result.response;
    return response.text();
  } catch (error) {
    console.error("Error in chatWithAI:", error);
    throw new Error("Failed to get AI response. Please try again.");
  }
}

/**
 * Generate smart reply suggestions based on the last message
 * @param {string} lastMessage - The last message received
 * @param {string} context - Brief conversation context
 * @returns {Promise<string[]>} Array of 2-3 suggested replies
 */
async function generateSmartReplies(lastMessage, context = "") {
  try {
    const model = genAI.getGenerativeModel({ model: "gemini-pro" });

    const prompt = `Based on this message in a chat conversation, generate exactly 3 short, natural reply suggestions.
Each reply should be 2-8 words. Make them varied in tone (casual, formal, inquisitive).
Return ONLY a JSON array of strings, nothing else. No markdown, no code blocks.

${context ? `Context: ${context}\n` : ""}
Message: "${lastMessage}"

Example output: ["Sounds good!", "What time works?", "Let me check"]`;

    const result = await model.generateContent(prompt);
    const response = await result.response;
    const content = response.text().trim();
    
    // Parse the JSON array
    try {
      // Remove any markdown code blocks if present
      const cleanContent = content.replace(/```json\n?|\n?```/g, "").trim();
      const suggestions = JSON.parse(cleanContent);
      if (Array.isArray(suggestions) && suggestions.length > 0) {
        return suggestions.slice(0, 3);
      }
    } catch (parseError) {
      // If parsing fails, extract suggestions manually
      const matches = content.match(/"([^"]+)"/g);
      if (matches) {
        return matches.map(m => m.replace(/"/g, "")).slice(0, 3);
      }
    }

    // Fallback responses
    return ["Got it!", "Thanks!", "Sounds good"];
  } catch (error) {
    console.error("Error generating smart replies:", error);
    return ["Got it!", "Thanks!", "Sounds good"];
  }
}

/**
 * Summarize a conversation
 * @param {Array} messages - Array of message objects with content and sender info
 * @returns {Promise<string>} Summary of the conversation
 */
async function summarizeChat(messages) {
  try {
    if (!messages || messages.length === 0) {
      return "No messages to summarize.";
    }

    const model = genAI.getGenerativeModel({ model: "gemini-pro" });

    // Format messages for the prompt
    const formattedMessages = messages.map(msg => {
      const senderName = msg.sender?.username || "User";
      return `${senderName}: ${msg.content}`;
    }).join("\n");

    const prompt = `Summarize this chat conversation in 2-3 concise bullet points. 
Focus on key topics, decisions, and action items. Keep it brief and scannable.

Conversation:
${formattedMessages}

Summary:`;

    const result = await model.generateContent(prompt);
    const response = await result.response;
    return response.text().trim();
  } catch (error) {
    console.error("Error summarizing chat:", error);
    throw new Error("Failed to summarize conversation. Please try again.");
  }
}

/**
 * Check if AI service is properly configured
 * @returns {boolean}
 */
function isConfigured() {
  return !!process.env.GEMINI_API_KEY;
}

module.exports = {
  chatWithAI,
  generateSmartReplies,
  summarizeChat,
  isConfigured,
};
