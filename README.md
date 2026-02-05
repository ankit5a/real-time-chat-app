# 💬 AI Powered Real-Time Chat Application

A modern, full-featured real-time chat application built with MERN stack (MongoDB, Express, React, Node.js) and Socket.io for instant messaging.

![MERN](https://img.shields.io/badge/Stack-MERN-green)
![Socket.io](https://img.shields.io/badge/Socket.io-Real--time-blue)
![License](https://img.shields.io/badge/License-MIT-yellow)

## ✨ Features

### Core Features

- ⚡ **Real-time messaging** - Instant message delivery using Socket.io
- 🔐 **Secure authentication** - JWT-based login and registration
- 👥 **User search** - Find and connect with any user
- 💬 **Private chats** - One-on-one conversations
- 👪 **Group chats** - Create and manage group conversations
- 📱 **Responsive design** - Works on mobile, tablet, and desktop

### Rich Messaging

- 😊 **Emoji picker** - 350+ emojis to express yourself
- 📷 **Image sharing** - Send and receive images in chat
- ⌨️ **Typing indicators** - See when someone is typing
- ✅ **Read receipts** - Track message read status
- 🕒 **Timestamps** - Track conversation history
- 🗑️ **Message deletion** - Delete unwanted messages

### User Profiles

- 🖼️ **Profile pictures** - Upload and change avatars
- ✍️ **Status messages** - Set personal bio (150 chars)
- 📊 **Profile info** - Username, email, join date
- 🟢 **Online status** - Real-time online/offline indicators
- 👁️ **Profile viewing** - View your and others' profiles

### UI/UX

- 🎨 **Beautiful interface** - Modern design with Tailwind CSS
- 🔔 **Toast notifications** - User-friendly alerts with react-toastify
- 🌈 **Gradient themes** - Attractive color schemes
- 🔄 **Auto-scroll** - Smooth scrolling to latest messages
- ⚡ **Fast & responsive** - Optimized performance

### 🤖 AI-Powered Features (NEW!)

- **@AI Chatbot** - Type `@AI [question]` in any chat to get AI responses
- **Smart Replies** - AI-generated quick reply suggestions appear automatically
- **Chat Summarization** - One-click AI summary of entire conversations
- **Powered by Google Gemini** - Free, fast, and high-quality AI

## 🛠️ Tech Stack

### Frontend

| Technology         | Purpose                 |
| ------------------ | ----------------------- |
| React              | UI Library              |
| Vite               | Build Tool              |
| Tailwind CSS       | Styling Framework       |
| Socket.io Client   | Real-time Communication |
| Axios              | HTTP Requests           |
| React Router DOM   | Navigation              |
| Emoji Picker React | Emoji Support           |
| React Toastify     | Notifications           |
| Lucide React       | Icon Library            |
| date-fns           | Date Formatting         |

### Backend

| Technology           | Purpose               |
| -------------------- | --------------------- |
| Node.js              | Runtime Environment   |
| Express.js           | Web Framework         |
| MongoDB              | Database              |
| Mongoose             | ODM for MongoDB       |
| Socket.io            | Real-time Engine      |
| JWT                  | Authentication        |
| bcryptjs             | Password Hashing      |
| Google Generative AI | AI Features (Gemini)  |
| CORS                 | Cross-Origin Support  |
| dotenv               | Environment Variables |

## 📦 Installation

### Prerequisites

- **Node.js** v14 or higher - [Download](https://nodejs.org/)
- **MongoDB** - Local installation or [MongoDB Atlas](https://www.mongodb.com/cloud/atlas) (free cloud database)
- **npm** or **yarn** package manager

### Step-by-Step Setup

#### 1️⃣ Clone Repository

```bash
git clone https://github.com/yourusername/chat-app.git
cd chat-app
```

#### 2️⃣ Backend Setup

```bash
cd server

# Install dependencies
npm install

# Create environment file
cp .env.example .env

# Edit .env file with your configurations
# See Environment Variables section below
```

#### 3️⃣ Frontend Setup

```bash
cd ../client

# Install dependencies
npm install

# Create environment file
cp .env.example .env
```

#### 4️⃣ Start MongoDB

**Option A - Local MongoDB:**

```bash
# Windows
"C:\Program Files\MongoDB\Server\6.0\bin\mongod.exe"

# macOS (Homebrew)
brew services start mongodb-community

# Linux
sudo systemctl start mongod
```

**Option B - MongoDB Atlas (Recommended):**

- Create free account at [MongoDB Atlas](https://www.mongodb.com/cloud/atlas)
- Create a cluster
- Get connection string
- Add to server/.env file

#### 5️⃣ Run Application

```bash
# Terminal 1 - Start Backend
cd server
npm run dev

# Terminal 2 - Start Frontend
cd client
npm run dev
```

#### 6️⃣ Open Browser

Navigate to: **http://localhost:5173**

🎉 Start chatting!

## ⚙️ Environment Variables

### Server Configuration (`server/.env`)

```env
PORT=5000
MONGODB_URI=mongodb://localhost:27017/chatapp
# For MongoDB Atlas use:
# MONGODB_URI=mongodb+srv://username:password@cluster.mongodb.net/chatapp

JWT_SECRET=your-super-secret-jwt-key-change-in-production
CLIENT_URL=http://localhost:5173

# AI Features - Get FREE API key at: https://aistudio.google.com/apikey
GEMINI_API_KEY=your-gemini-api-key
```

### Client Configuration (`client/.env`)

```env
VITE_API_URL=http://localhost:5000
```

## 🚀 Usage Guide

### Creating Account

1. Open **http://localhost:5173**
2. Click **"Sign up"**
3. Enter username, email, password
4. Click **"Create Account"**
5. You're logged in automatically!

### Starting Conversations

1. Click the **"+"** button in sidebar
2. Search for users by username or email
3. Click on user to start chatting
4. Type message and press Enter or click Send

### Using Features

- **Send Emoji**: Click 😊 icon, select emoji
- **Send Image**: Click 📷 icon, select image, send
- **View Profile**: Click user icon in top-left corner
- **Change Avatar**: Open profile → click camera icon
- **Set Status**: Open profile → click edit → save

### Keyboard Shortcuts

- `Enter` - Send message
- `Esc` - Close emoji picker/modal
- `Ctrl + /` - Focus message input

## 📝 API Endpoints

### Authentication Routes

```
POST   /api/auth/register          Register new user
POST   /api/auth/login             Login user
GET    /api/auth/profile           Get current user profile
PATCH  /api/auth/profile           Update user profile
```

### Conversation Routes

```
GET    /api/conversations                    Get all conversations
POST   /api/conversations                    Create new conversation
DELETE /api/conversations/:id               Delete conversation
GET    /api/conversations/users/search      Search users
```

### Message Routes

```
GET    /api/messages/:conversationId        Get conversation messages
POST   /api/messages                         Send new message
DELETE /api/messages/:messageId             Delete message
PATCH  /api/messages/:messageId/read        Mark message as read
```

### AI Routes

```
POST   /api/ai/smart-replies               Get AI-suggested quick replies
POST   /api/ai/summarize                   Get AI summary of conversation
POST   /api/ai/chat                        Send message to AI chatbot
```

## 🔌 Socket Events

### Client → Server

- `user-connected` - User connects with ID
- `join-conversation` - Join chat room
- `send-message` - Send new message
- `typing-start` - User starts typing
- `typing-stop` - User stops typing
- `ai-chat` - Send @AI message to get AI response

### Server → Client

- `new-message` - Receive new message
- `user-typing` - Someone is typing
- `user-status-change` - User online/offline
- `conversation-updated` - Conversation update
- `message-read-update` - Message read status
- `ai-typing` - AI is generating response
- `ai-response` - AI response received

## 🎯 Project Structure

```
chat-app/
│
├── client/                          # React Frontend
│   ├── public/                      # Static files
│   ├── src/
│   │   ├── components/              # React components
│   │   │   ├── ChatArea.jsx         # Main chat interface
│   │   │   ├── Sidebar.jsx          # Conversations list
│   │   │   └── UserProfile.jsx      # Profile modal
│   │   ├── context/                 # Context providers
│   │   │   ├── AuthContext.jsx      # Auth state management
│   │   │   └── SocketContext.jsx    # Socket connection
│   │   ├── pages/                   # Page components
│   │   │   ├── Chat.jsx             # Main chat page
│   │   │   ├── Login.jsx            # Login page
│   │   │   └── Register.jsx         # Registration page
│   │   ├── utils/                   # Utility functions
│   │   │   └── dateUtils.js         # Date formatting
│   │   ├── App.jsx                  # Root component
│   │   ├── main.jsx                 # Entry point
│   │   └── index.css                # Global styles
│   ├── index.html
│   ├── package.json
│   ├── tailwind.config.js           # Tailwind configuration
│   ├── vite.config.js               # Vite configuration
│   └── .env.example
│
├── server/                          # Node.js Backend
│   ├── controllers/                 # Business logic
│   │   ├── authController.js        # Auth operations
│   │   ├── conversationController.js
│   │   └── messageController.js
│   ├── middleware/                  # Custom middleware
│   │   └── auth.js                  # JWT verification
│   ├── models/                      # Database models
│   │   ├── User.js                  # User schema
│   │   ├── Conversation.js          # Conversation schema
│   │   └── Message.js               # Message schema
│   ├── routes/                      # API routes
│   │   ├── auth.js                  # Auth routes
│   │   ├── conversations.js         # Conversation routes
│   │   └── messages.js              # Message routes
│   ├── server.js                    # Main server file
│   ├── package.json
│   └── .env.example
│
├── README.md                        # This file
├── QUICKSTART.md                   # Quick setup guide
├── FEATURES.md                     # Detailed features
└── .gitignore
```

## 🐛 Troubleshooting

### MongoDB Connection Error

**Problem:** Cannot connect to MongoDB  
**Solution:**

- Ensure MongoDB is running: `mongod --version`
- Check connection string in `.env`
- For Atlas: Whitelist IP address (use 0.0.0.0/0 for development)

### Port Already in Use

**Problem:** Port 5000 or 5173 already in use  
**Solution:**

```bash
# Kill process on port
# macOS/Linux:
lsof -ti:5000 | xargs kill -9

# Windows:
netstat -ano | findstr :5000
taskkill /PID <PID> /F

# Or change port in .env
```

### Socket Connection Failed

**Problem:** Real-time features not working  
**Solution:**

- Check both servers are running
- Verify VITE_API_URL in client .env
- Clear browser cache
- Check browser console for errors

### Messages Not Sending

**Problem:** Can't send messages  
**Solution:**

- Clear localStorage: `localStorage.clear()`
- Logout and login again
- Check if user ID is properly set
- Verify Socket.io connection in console

### Images Not Uploading

**Problem:** Images won't upload/display  
**Solution:**

- Check image size (keep under 1MB)
- Verify image format (jpg, png, gif)
- Check browser console
- For production: use Cloudinary or ImgBB

## 🎨 Customization

### Change Primary Colors

Edit `client/tailwind.config.js`:

```javascript
theme: {
  extend: {
    colors: {
      primary: {
        500: '#0ea5e9',  // Your primary color
        600: '#0284c7',  // Darker shade
      },
    },
  },
}
```

### Add Custom Font

Edit `client/src/index.css`:

```css
@import url("https://fonts.googleapis.com/css2?family=Inter:wght@400;600;700&display=swap");

body {
  font-family: "Inter", sans-serif;
}
```

## 🚀 Deployment

### Frontend (Vercel/Netlify)

```bash
cd client
npm run build

# Deploy to Vercel
vercel deploy

# Or Netlify
netlify deploy --prod
```

Set environment variable:

```
VITE_API_URL=https://your-backend-url.com
```

### Backend (Heroku/Railway/Render)

Set environment variables:

```
PORT=5000
MONGODB_URI=your_mongodb_atlas_connection_string
JWT_SECRET=your_secret_key
CLIENT_URL=https://your-frontend-url.com
```

## 🔒 Security Features

- ✅ Password hashing with bcrypt (10 rounds)
- ✅ JWT token authentication
- ✅ Protected API routes with middleware
- ✅ CORS configuration
- ✅ Input validation
- ✅ XSS protection (React default)
- ✅ MongoDB injection prevention (Mongoose)

## 🤝 Contributing

Contributions welcome! Follow these steps:

1. Fork the repository
2. Create feature branch: `git checkout -b feature/AmazingFeature`
3. Commit changes: `git commit -m 'Add AmazingFeature'`
4. Push to branch: `git push origin feature/AmazingFeature`
5. Open Pull Request

## 📄 License

This project is licensed under the MIT License - free for personal and commercial use.

## 👨‍💻 Author

**Your Name**

- GitHub: [@ankit5a](https://github.com/ankit5a)
- Email: ankit.anand4n@gmail.com

## 🙏 Acknowledgments

- [React](https://reactjs.org/)
- [Node.js](https://nodejs.org/)
- [MongoDB](https://www.mongodb.com/)
- [Socket.io](https://socket.io/)
- [Tailwind CSS](https://tailwindcss.com/)
- [React Toastify](https://fkhadra.github.io/react-toastify/)

## 📞 Support

- 📧 Email: ankit.anand4n@gmail.com
- 🐛 Issues: [GitHub Issues](https://github.com/ankit5a/real-time-chat-app/issues)
- 📖 Docs: Check QUICKSTART.md for quick setup

---

**⭐ If you like this project, please give it a star on GitHub!**

Made with ❤️ using MERN Stack + Socket.io
