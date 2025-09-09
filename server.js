import express from "express";
import http from "http";
import { Server } from "socket.io";
import cors from "cors";

const app = express();
app.use(cors());

app.get("/", (req, res) => {
  res.send("Socket.io Chat Server is running");
});

const server = http.createServer(app);
const io = new Server(server, {
  cors: {
    origin: "*",
    methods: ["GET", "POST"],
  },
});

// Store rooms and their passwords
const rooms = {};

io.on("connection", (socket) => {
  console.log("🔌 A user connected:", socket.id);

  socket.on("join", ({ username, room, password }) => {
    socket.username = username;

    // If room exists → check password
    if (rooms[room]) {
      if (rooms[room] !== password) {
      socket.emit("join-error", "❌ Wrong password for this room!");
        return;
      }
    } else {
      // If room doesn’t exist → set password
      rooms[room] = password;
    }

    // Join the room
    socket.join(room);
    console.log(`${username} (${socket.id}) joined room ${room}`);

    // Confirm join to THIS user only
    socket.emit("join-success", room);

    // Notify others in the room
    socket.to(room).emit("server-message", {
      username: "Server",
      text: `${username} joined the room!`,
    });
  });

  // Chat message
  socket.on("chat-message", ({ text, username, room }) => {
    if (room) {
      io.to(room).emit("server-message", { username, text });
    } else {
      io.emit("server-message", { username, text });
    }
  });

  // Typing indicator
  socket.on("typing", (roomOrNull) => {
    const typingUser = socket.username;
    if (roomOrNull) {
      socket.to(roomOrNull).emit("user-typing", typingUser);
    } else {
      socket.broadcast.emit("user-typing", typingUser);
    }
  });

  // Disconnect
  socket.on("disconnect", () => {
    console.log("❌ User disconnected:", socket.id);
  });
});

const PORT = process.env.PORT || 3001;
server.listen(PORT, () =>
  console.log(`🚀 Server listening on http://localhost:${PORT}`)
);
