const express = require('express');
const http = require('http');
const WebSocket = require('ws');
const path = require('path');
const crypto = require('crypto');

const app = express();
const server = http.createServer(app);
const wss = new WebSocket.Server({ server });

const PORT = process.env.PORT || 8080;

// Store rooms and their participants
const rooms = new Map();

// Track active WebSocket connections
let activeConnections = 0;
let keepAliveInterval = null;

// Keep-alive mechanism to prevent Cloud Run from scaling to 0
function startKeepAlive() {
  if (keepAliveInterval) return; // Already running
  
  console.log('Starting keep-alive mechanism');
  keepAliveInterval = setInterval(() => {
    if (activeConnections > 0) {
      // Make a self-request to keep the instance alive
      http.get(`http://localhost:${PORT}/health`, (res) => {
        console.log(`Keep-alive ping: ${activeConnections} active connections`);
      }).on('error', (err) => {
        console.error('Keep-alive ping failed:', err.message);
      });
    }
  }, 4 * 60 * 1000); // Ping every 4 minutes (Cloud Run timeout is typically 5 minutes)
}

function stopKeepAlive() {
  if (keepAliveInterval) {
    console.log('Stopping keep-alive mechanism');
    clearInterval(keepAliveInterval);
    keepAliveInterval = null;
  }
}

function updateConnectionCount(delta) {
  activeConnections += delta;
  console.log(`Active connections: ${activeConnections}`);
  
  if (activeConnections > 0) {
    startKeepAlive();
  } else if (activeConnections === 0) {
    stopKeepAlive();
  }
}

// Generate a unique room ID
function generateRoomId() {
  return crypto.randomBytes(8).toString('hex');
}

// Broadcast to all clients in a room
function broadcastToRoom(roomId, data) {
  const room = rooms.get(roomId);
  if (!room) return;

  const message = JSON.stringify(data);
  room.participants.forEach(participant => {
    if (participant.ws.readyState === WebSocket.OPEN) {
      participant.ws.send(message);
    }
  });
}

// Get room state for broadcasting
function getRoomState(roomId) {
  const room = rooms.get(roomId);
  if (!room) return null;

  return {
    type: 'state',
    participants: room.participants.map(p => ({
      name: p.name,
      voted: p.vote !== null,
      vote: room.revealed ? p.vote : null
    })),
    revealed: room.revealed
  };
}

// Serve static files
app.use(express.static('public'));

// Serve the frontend
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// Health check endpoint for Cloud Run
app.get('/health', (req, res) => {
  res.status(200).send('OK');
});

// WebSocket connection handling
wss.on('connection', (ws) => {
  // Track connection for keep-alive
  updateConnectionCount(1);
  
  let currentRoom = null;
  let currentParticipant = null;

  ws.on('message', (message) => {
    try {
      const data = JSON.parse(message);

      switch (data.type) {
        case 'create_room':
          const roomId = generateRoomId();
          rooms.set(roomId, {
            id: roomId,
            participants: [],
            revealed: false
          });
          ws.send(JSON.stringify({
            type: 'room_created',
            roomId: roomId
          }));
          break;

        case 'join_room':
          const { roomId: joinRoomId, name } = data;
          
          if (!rooms.has(joinRoomId)) {
            ws.send(JSON.stringify({
              type: 'error',
              message: 'Room not found'
            }));
            break;
          }

          const room = rooms.get(joinRoomId);
          
          // Check if name is already taken in this room
          const nameTaken = room.participants.some(p => p.name === name);
          if (nameTaken) {
            ws.send(JSON.stringify({
              type: 'error',
              message: 'Name already taken in this room'
            }));
            break;
          }

          currentRoom = joinRoomId;
          currentParticipant = {
            ws: ws,
            name: name,
            vote: null
          };
          
          room.participants.push(currentParticipant);

          ws.send(JSON.stringify({
            type: 'joined',
            roomId: joinRoomId
          }));

          // Broadcast updated state to all participants
          broadcastToRoom(joinRoomId, getRoomState(joinRoomId));
          break;

        case 'vote':
          if (!currentRoom || !currentParticipant) {
            ws.send(JSON.stringify({
              type: 'error',
              message: 'Not in a room'
            }));
            break;
          }

          currentParticipant.vote = data.vote;
          broadcastToRoom(currentRoom, getRoomState(currentRoom));
          break;

        case 'reveal':
          if (!currentRoom) {
            ws.send(JSON.stringify({
              type: 'error',
              message: 'Not in a room'
            }));
            break;
          }

          const revealRoom = rooms.get(currentRoom);
          revealRoom.revealed = true;
          broadcastToRoom(currentRoom, getRoomState(currentRoom));
          break;

        case 'reset':
          if (!currentRoom) {
            ws.send(JSON.stringify({
              type: 'error',
              message: 'Not in a room'
            }));
            break;
          }

          const resetRoom = rooms.get(currentRoom);
          resetRoom.revealed = false;
          resetRoom.participants.forEach(p => p.vote = null);
          broadcastToRoom(currentRoom, getRoomState(currentRoom));
          break;
      }
    } catch (error) {
      console.error('Error handling message:', error);
      ws.send(JSON.stringify({
        type: 'error',
        message: 'Invalid message format'
      }));
    }
  });

  ws.on('close', () => {
    // Track disconnection for keep-alive
    updateConnectionCount(-1);
    
    if (currentRoom && currentParticipant) {
      const room = rooms.get(currentRoom);
      if (room) {
        room.participants = room.participants.filter(p => p !== currentParticipant);
        
        // Clean up empty rooms
        if (room.participants.length === 0) {
          rooms.delete(currentRoom);
        } else {
          broadcastToRoom(currentRoom, getRoomState(currentRoom));
        }
      }
    }
  });

  // Send initial connection success
  ws.send(JSON.stringify({
    type: 'connected'
  }));
});

server.listen(PORT, () => {
  console.log(`Poker Planning server running on port ${PORT}`);
});
