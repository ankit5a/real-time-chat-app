import { createContext, useContext, useEffect, useState } from "react";
import { io } from "socket.io-client";
import { useAuth } from "./AuthContext";

const SocketContext = createContext();

export const useSocket = () => {
  const context = useContext(SocketContext);
  if (!context) {
    throw new Error("useSocket must be used within a SocketProvider");
  }
  return context;
};

export const SocketProvider = ({ children }) => {
  const [socket, setSocket] = useState(null);
  const { user } = useAuth();

  useEffect(() => {
    if (user && user.id) {
      // Add user.id check
      const newSocket = io(
        import.meta.env.VITE_API_URL || "http://localhost:5000",
        {
          transports: ["websocket", "polling"],
        },
      );

      newSocket.on("connect", () => {
        console.log("Socket connected:", newSocket.id);
        console.log("Emitting user-connected with userId:", user.id); // Debug log
        newSocket.emit("user-connected", user.id);
      });

      newSocket.on("disconnect", () => {
        console.log("Socket disconnected");
      });

      setSocket(newSocket);

      return () => {
        newSocket.close();
      };
    }
  }, [user]);

  return (
    <SocketContext.Provider value={{ socket }}>
      {children}
    </SocketContext.Provider>
  );
};
