const express = require('express');
const http = require('http');
const socketIO = require('socket.io');
const cors = require('cors');

const app = express();
//mantenha cors instalado ou terá os clássicos erros de permissão
app.use(cors());

const server = http.createServer(app);
const io = socketIO(server, {
  cors: {
    origin: "*",
    methods: ["GET", "POST"]
  }
});

const PORT = 3000;

const activePlayers = new Map();


class Player {
  constructor(id, name) {
    this.id = id;
    this.name = name;
    this.position = { x: 50, y: 50 }; // Starting position (percentage of field)
    this.speed = 0;
    this.bpm = 70;
    this.lastUpdate = Date.now();
  }
}

function simulateSensorData(player) {
  player.position.x += (Math.random()) * 2;
  player.position.y += (Math.random()) * 2;

  //mantém o 0-100
  player.position.x = Math.max(0, Math.min(100, player.position.x));
  player.position.y = Math.max(0, Math.min(100, player.position.y));
  
  // Random speed (0-35 km/h)
  player.speed = Math.random() * 35;
  
  // Random BPM (60-190)
  player.bpm = 60 + Math.random() * 130;
  
  player.lastUpdate = Date.now();
}

io.on('connection', (socket) => {
  console.log(`Client connected: ${socket.id}`);


  socket.emit('players:list', Array.from(activePlayers.values()));


  socket.on('player:register', (data) => {
    const player = new Player(socket.id, data.name);
    activePlayers.set(socket.id, player);
    
    
    socket.join(`player:${socket.id}`);
    
    console.log(`Player registered: ${data.name} (${socket.id})`);
    

    io.emit('player:joined', player);
    

    socket.emit('player:registered', player);
  });

  
  socket.on('room:subscribe', (playerId) => {
    socket.join(`player:${playerId}`);
    console.log(`Client ${socket.id} subscribed to player ${playerId}`);
    socket.emit('room:subscribed', playerId);
  });


  socket.on('room:unsubscribe', (playerId) => {
    socket.leave(`player:${playerId}`);
    console.log(`Client ${socket.id} unsubscribed from player ${playerId}`);
  });

  socket.on('disconnect', () => {
    if (activePlayers.has(socket.id)) {
      const player = activePlayers.get(socket.id);
      console.log(`Player disconnected: ${player.name}`);
      activePlayers.delete(socket.id);
      io.emit('player:left', socket.id);
    }
  });
});


setInterval(() => {
  activePlayers.forEach((player) => {
    simulateSensorData(player);
    
    // Emit to player's room
    io.to(`player:${player.id}`).emit('sensor:update', {
      playerId: player.id,
      name: player.name,
      position: player.position,
      speed: player.speed,
      bpm: player.bpm,
      timestamp: player.lastUpdate
    });
  });
}, 300); 
//atualiza a cada 3s
server.listen(PORT, () => {
  console.log(`Socket.IO server running on port ${PORT}`);
  console.log(`Waiting for connections...`);
});