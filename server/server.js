const express = require('express');
const http = require('http');
const cors = require('cors');
const { Server } = require('socket.io');

const PORT = process.env.PORT || 5000;
const app = express();
const server = http.createServer(app);

app.use(cors({ origin: '*' }));
app.use(express.json());

const io = new Server(server, {
  cors: { origin: '*', methods: ['GET', 'POST'] }
});

const users = new Map();
const rooms = new Map();

app.get('/', (_req, res) => {
  res.json({ status: 'ok', message: 'Chat server is running' });
});

app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', users: users.size, rooms: rooms.size });
});

function cleanName(value) {
  return String(value || 'Guest').trim().slice(0, 24) || 'Guest';
}

function cleanRoom(value) {
  return String(value || 'general').trim().slice(0, 30).toLowerCase() || 'general';
}

function getRoomUsers(roomId) {
  const userList = [];
  for (const [socketId, user] of users.entries()) {
    if (user.roomId === roomId) userList.push({ id: socketId, name: user.name });
  }
  return userList;
}

function getHistory(roomId) {
  return rooms.get(roomId)?.messages || [];
}

io.on('connection', (socket) => {
  socket.on('join-room', ({ name, roomId }) => {
    const safeName = cleanName(name);
    const safeRoom = cleanRoom(roomId);

    users.set(socket.id, { name: safeName, roomId: safeRoom });
    socket.join(safeRoom);

    if (!rooms.has(safeRoom)) rooms.set(safeRoom, { messages: [] });

    socket.emit('chat-history', getHistory(safeRoom));
    socket.emit('joined-room', { roomId: safeRoom, name: safeName });

    socket.to(safeRoom).emit('system-message', {
      id: `system-${Date.now()}`,
      text: `${safeName} joined the chat`,
      timestamp: new Date().toISOString()
    });

    io.to(safeRoom).emit('room-users', getRoomUsers(safeRoom));
  });

  socket.on('send-message', ({ text }) => {
    const user = users.get(socket.id);
    if (!user) return;

    const messageText = String(text || '').trim().slice(0, 500);
    if (!messageText) return;

    const message = {
      id: `${socket.id}-${Date.now()}-${Math.random().toString(16).slice(2)}`,
      senderId: socket.id,
      senderName: user.name,
      text: messageText,
      timestamp: new Date().toISOString()
    };

    const room = rooms.get(user.roomId) || { messages: [] };
    room.messages.push(message);
    if (room.messages.length > 100) room.messages.shift();
    rooms.set(user.roomId, room);

    io.to(user.roomId).emit('receive-message', message);
  });

  socket.on('typing', (isTyping) => {
    const user = users.get(socket.id);
    if (!user) return;
    socket.to(user.roomId).emit('typing', { name: user.name, isTyping: Boolean(isTyping) });
  });

  socket.on('disconnect', () => {
    const user = users.get(socket.id);
    if (!user) return;

    users.delete(socket.id);
    socket.to(user.roomId).emit('system-message', {
      id: `system-${Date.now()}`,
      text: `${user.name} left the chat`,
      timestamp: new Date().toISOString()
    });
    io.to(user.roomId).emit('room-users', getRoomUsers(user.roomId));
  });
});

server.listen(PORT, () => {
  console.log(`Chat server running on http://localhost:${PORT}`);
});
