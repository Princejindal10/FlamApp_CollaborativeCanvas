const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const path = require('path');
const { RoomManager } = require('./rooms');
const { DrawingState } = require('./drawing-state');

const app = express();
const server = http.createServer(app);
const io = new Server(server, {
  cors: {
    origin: "*",
    methods: ["GET", "POST"]
  }
});

const PORT = process.env.PORT || 3000;

// Serve static files from client directory
app.use(express.static(path.join(__dirname, '../client')));

// Serve index.html for root route
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, '../client/index.html'));
});

const roomManager = new RoomManager();
const drawingStates = new Map(); // roomId -> DrawingState

// Initialize default room
const defaultRoomId = 'default';
drawingStates.set(defaultRoomId, new DrawingState());

io.on('connection', (socket) => {
  console.log(`User connected: ${socket.id}`);

  let currentRoom = defaultRoomId;
  let userInfo = {
    id: socket.id,
    color: generateUserColor(),
    name: `User ${socket.id.substring(0, 6)}`
  };

  // Join default room
  roomManager.joinRoom(socket.id, currentRoom, userInfo);
  socket.join(currentRoom);

  // Send current canvas state to new user
  const drawingState = drawingStates.get(currentRoom);
  socket.emit('canvas-state', {
    strokes: drawingState.getStrokes(),
    users: roomManager.getRoomUsers(currentRoom)
  });

  // Broadcast new user joined
  io.to(currentRoom).emit('user-joined', {
    user: userInfo,
    users: roomManager.getRoomUsers(currentRoom)
  });

  // Handle drawing events
  socket.on('draw-start', (data) => {
    const { x, y, color, lineWidth, tool } = data;
    const strokeId = drawingStates.get(currentRoom).startStroke(
      socket.id,
      { x, y, color, lineWidth, tool }
    );
    
    io.to(currentRoom).emit('draw-start', {
      ...data,
      userId: socket.id,
      strokeId,
      userColor: userInfo.color
    });
  });

  socket.on('draw-point', (data) => {
    const { x, y, strokeId } = data;
    drawingStates.get(currentRoom).addPoint(strokeId, { x, y });
    
    io.to(currentRoom).emit('draw-point', {
      ...data,
      userId: socket.id,
      userColor: userInfo.color
    });
  });

  socket.on('draw-end', (data) => {
    const { strokeId } = data;
    drawingStates.get(currentRoom).endStroke(strokeId);
    
    io.to(currentRoom).emit('draw-end', {
      ...data,
      userId: socket.id
    });
  });

  // Handle cursor movement
  socket.on('cursor-move', (data) => {
    socket.to(currentRoom).emit('cursor-move', {
      ...data,
      userId: socket.id,
      userColor: userInfo.color,
      userName: userInfo.name
    });
  });

  // Handle undo/redo
  socket.on('undo', () => {
    const drawingState = drawingStates.get(currentRoom);
    const undoneStroke = drawingState.undo();
    
    if (undoneStroke) {
      // Send updated canvas state to all clients
      io.to(currentRoom).emit('canvas-update', {
        strokes: drawingState.getStrokes(),
        action: 'undo',
        strokeId: undoneStroke.id,
        userId: socket.id
      });
    }
  });

  socket.on('redo', () => {
    const drawingState = drawingStates.get(currentRoom);
    const redoneStroke = drawingState.redo();
    
    if (redoneStroke) {
      // Send updated canvas state to all clients
      io.to(currentRoom).emit('canvas-update', {
        strokes: drawingState.getStrokes(),
        action: 'redo',
        strokeId: redoneStroke.id,
        userId: socket.id
      });
    }
  });

  // Handle clear canvas
  socket.on('clear-canvas', () => {
    drawingStates.get(currentRoom).clear();
    io.to(currentRoom).emit('canvas-update', {
      strokes: [],
      action: 'clear',
      userId: socket.id
    });
  });

  // Handle disconnection
  socket.on('disconnect', () => {
    roomManager.leaveRoom(socket.id, currentRoom);
    io.to(currentRoom).emit('user-left', {
      userId: socket.id,
      users: roomManager.getRoomUsers(currentRoom)
    });
    console.log(`User disconnected: ${socket.id}`);
  });
});

function generateUserColor() {
  const colors = [
    '#FF6B6B', '#4ECDC4', '#45B7D1', '#FFA07A',
    '#98D8C8', '#F7DC6F', '#BB8FCE', '#85C1E2'
  ];
  return colors[Math.floor(Math.random() * colors.length)];
}

server.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});
