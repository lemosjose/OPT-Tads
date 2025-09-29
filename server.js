const express = require('express');
const http = require('http');
const socketIo = require('socket.io');
const cors = require('cors');

const app = express();
const server = http.createServer(app);
const io = socketIo(server, {
  cors: {
    origin: "*",
    methods: ["GET", "POST"]
  }
});

app.use(cors());
app.use(express.static('public'));

// Estrutura de dados das partidas (rooms)
const matches = new Map();

// Dimensões do campo (em metros)
const FIELD = {
  width: 68,
  height: 105
};

// Classe para gerenciar uma partida
class Match {
  constructor(matchId) {
    this.matchId = matchId;
    this.players = new Map();
    this.updateInterval = null;
    this.startTime = Date.now();
  }

  addPlayer(playerId, playerData) {
    this.players.set(playerId, {
      id: playerId,
      name: playerData.name || `Jogador ${playerId}`,
      team: playerData.team || 'A',
      position: { x: Math.random() * FIELD.width, y: Math.random() * FIELD.height },
      velocity: { x: 0, y: 0 },
      speed: 0,
      bpm: 60 + Math.random() * 40,
      points: 0,
      collisions: 0,
      lastUpdate: Date.now()
    });
  }

  removePlayer(playerId) {
    this.players.delete(playerId);
  }

  updatePlayerData() {
    const now = Date.now();
    
    this.players.forEach((player, playerId) => {
      // Simular movimento realista
      const acceleration = (Math.random() - 0.5) * 2;
      player.velocity.x += acceleration;
      player.velocity.y += acceleration;
      
      // Limitar velocidade máxima (0-36 km/h = 0-10 m/s)
      const maxSpeed = 10;
      const currentSpeed = Math.sqrt(player.velocity.x ** 2 + player.velocity.y ** 2);
      if (currentSpeed > maxSpeed) {
        player.velocity.x = (player.velocity.x / currentSpeed) * maxSpeed;
        player.velocity.y = (player.velocity.y / currentSpeed) * maxSpeed;
      }

      // Atualizar posição
      player.position.x += player.velocity.x * 0.2;
      player.position.y += player.velocity.y * 0.2;

      // Manter dentro do campo
      player.position.x = Math.max(0, Math.min(FIELD.width, player.position.x));
      player.position.y = Math.max(0, Math.min(FIELD.height, player.position.y));

      // Rebater nas bordas
      if (player.position.x <= 0 || player.position.x >= FIELD.width) {
        player.velocity.x *= -0.8;
      }
      if (player.position.y <= 0 || player.position.y >= FIELD.height) {
        player.velocity.y *= -0.8;
      }

      // Calcular velocidade em km/h
      player.speed = Math.sqrt(player.velocity.x ** 2 + player.velocity.y ** 2) * 3.6;

      // Simular BPM baseado na velocidade
      const targetBpm = 60 + (player.speed / 36) * 120; // 60-180 BPM
      player.bpm += (targetBpm - player.bpm) * 0.1;

      // Adicionar variação natural
      player.bpm += (Math.random() - 0.5) * 2;
      player.bpm = Math.max(50, Math.min(200, player.bpm));

      player.lastUpdate = now;
    });

    // Detectar colisões
    this.detectCollisions();
  }

  detectCollisions() {
    const playerArray = Array.from(this.players.values());
    const collisionRadius = 1.5; // metros

    for (let i = 0; i < playerArray.length; i++) {
      for (let j = i + 1; j < playerArray.length; j++) {
        const p1 = playerArray[i];
        const p2 = playerArray[j];

        const dx = p1.position.x - p2.position.x;
        const dy = p1.position.y - p2.position.y;
        const distance = Math.sqrt(dx ** 2 + dy ** 2);

        if (distance < collisionRadius) {
          // Colisão detectada
          p1.collisions++;
          p2.collisions++;

          // Troca de velocidades (física básica)
          const tempVx = p1.velocity.x;
          const tempVy = p1.velocity.y;
          p1.velocity.x = p2.velocity.x * 0.8;
          p1.velocity.y = p2.velocity.y * 0.8;
          p2.velocity.x = tempVx * 0.8;
          p2.velocity.y = tempVy * 0.8;

          // Separar jogadores
          const angle = Math.atan2(dy, dx);
          const separation = (collisionRadius - distance) / 2;
          p1.position.x += Math.cos(angle) * separation;
          p1.position.y += Math.sin(angle) * separation;
          p2.position.x -= Math.cos(angle) * separation;
          p2.position.y -= Math.sin(angle) * separation;

          // Pontos por colisão bem-sucedida
          if (p1.speed > 15) p1.points += 1;
          if (p2.speed > 15) p2.points += 1;
        }
      }
    }
  }

  getMatchData() {
    return {
      matchId: this.matchId,
      timestamp: Date.now(),
      elapsedTime: Date.now() - this.startTime,
      players: Array.from(this.players.values()),
      field: FIELD
    };
  }

  start() {
    if (this.updateInterval) return;

    this.updateInterval = setInterval(() => {
      this.updatePlayerData();
      const data = this.getMatchData();
      io.to(this.matchId).emit('match:update', data);
    }, 200); // Atualização a cada 200ms
  }

  stop() {
    if (this.updateInterval) {
      clearInterval(this.updateInterval);
      this.updateInterval = null;
    }
  }
}

// Socket.IO eventos
io.on('connection', (socket) => {
  console.log(`Cliente conectado: ${socket.id}`);

  // Entrar em uma partida
  socket.on('match:join', (data) => {
    const { matchId, playerData } = data;
    
    socket.join(matchId);

    // Criar partida se não existir
    if (!matches.has(matchId)) {
      matches.set(matchId, new Match(matchId));
    }

    const match = matches.get(matchId);
    match.addPlayer(socket.id, playerData);

    // Iniciar atualizações se for o primeiro jogador
    if (match.players.size === 1) {
      match.start();
    }

    socket.emit('match:joined', {
      matchId,
      playerId: socket.id,
      message: 'Conectado à partida com sucesso'
    });

    // Enviar estado atual
    io.to(matchId).emit('match:update', match.getMatchData());

    console.log(`Jogador ${socket.id} entrou na partida ${matchId}`);
  });

  // Sair de uma partida
  socket.on('match:leave', () => {
    const rooms = Array.from(socket.rooms).filter(r => r !== socket.id);
    
    rooms.forEach(matchId => {
      const match = matches.get(matchId);
      if (match) {
        match.removePlayer(socket.id);
        socket.leave(matchId);

        // Parar partida se não houver jogadores
        if (match.players.size === 0) {
          match.stop();
          matches.delete(matchId);
        } else {
          io.to(matchId).emit('match:update', match.getMatchData());
        }
      }
    });
  });

  // Atualizar pontos manualmente
  socket.on('player:addPoints', (data) => {
    const { matchId, points } = data;
    const match = matches.get(matchId);
    
    if (match && match.players.has(socket.id)) {
      const player = match.players.get(socket.id);
      player.points += points || 1;
      io.to(matchId).emit('match:update', match.getMatchData());
    }
  });

  // Desconexão
  socket.on('disconnect', () => {
    console.log(`Cliente desconectado: ${socket.id}`);
    
    const rooms = Array.from(socket.rooms).filter(r => r !== socket.id);
    rooms.forEach(matchId => {
      const match = matches.get(matchId);
      if (match) {
        match.removePlayer(socket.id);
        
        if (match.players.size === 0) {
          match.stop();
          matches.delete(matchId);
        } else {
          io.to(matchId).emit('match:update', match.getMatchData());
        }
      }
    });
  });
});

const PORT = process.env.PORT || 3000;

server.listen(PORT, () => {
  console.log(`Servidor rodando na porta ${PORT}`);
  console.log(`Interface disponível em http://localhost:${PORT}`);
});