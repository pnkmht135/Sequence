// server.js — runs in Node, manages all connected browsers
const express = require('express');
const http = require('http');
const { Server } = require('socket.io');

const app = express();
const server = http.createServer(app);
const io = new Server(server);

// Serve everything in 'public/' as a normal website
app.use(express.static('public'));

// Track who's connected. Map<socketId, username>
const users = new Map(); //why is it const?

io.on('connection', (socket) => {
  console.log('A user connected:', socket.id);

  // A new browser announces its username
  socket.on('set username', (username) => {
    users.set(socket.id, username);

    // Tell EVERYONE the new user list
    io.emit('user list', Array.from(users.values()));

    // Tell everyone else someone joined (the joiner already sees the chat empty)
    socket.broadcast.emit('chat message', {
      name: 'System',
      text: `${username} joined the chat`,
      isSystem: true
    });
  });

  // Someone sent a chat message
  socket.on('chat message', (text) => {
    const name = users.get(socket.id) || 'Anonymous';
    io.emit('chat message', { name, text, isSystem: false });
  });

  // Someone closed their browser
  socket.on('disconnect', () => {
    const name = users.get(socket.id);
    users.delete(socket.id);
    if (name) {
      io.broadcast.emit('chat message', {
        name: 'System',
        text: `${name} left the chat`,
        isSystem: true
      });
    }
    io.emit('user list', Array.from(users.values()));
    console.log('❌ A user disconnected:', socket.id);
  });
});

server.listen(3000, () => {
  console.log('🚀 Server running at http://localhost:3000');
});