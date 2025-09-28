const express = require('express');
const http = require('http');
const socketIo = require('socket.io');
const cors = require('cors');
const path = require('path');
const { v4: uuidv4 } = require('uuid');

const app = express();
const server = http.createServer(app);
const io = socketIo(server, {
  cors: {
    origin: "*",
    methods: ["GET", "POST"]
  }
});

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname)));

// Almacén en memoria para las partidas activas
const activeGames = new Map();

// Función para generar códigos de partida únicos
function generateGameCode() {
  const characters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  let result = '';
  for (let i = 0; i < 5; i++) {
    result += characters.charAt(Math.floor(Math.random() * characters.length));
  }
  
  // Asegurar que el código sea único
  if (activeGames.has(result)) {
    return generateGameCode();
  }
  
  return result;
}

// Estructura inicial del estado del juego
function createInitialGameState(players, gameCode, moderatorId) {
  return {
    gameCode,
    moderatorId,
    players,
    currentMission: 1,
    currentProposal: 1,
    missionHistory: [],
    status: 'active',
    createdAt: new Date(),
    connectedPlayers: new Set([moderatorId])
  };
}

// Rutas HTTP
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'index.html'));
});

app.get('/game.html', (req, res) => {
  res.sendFile(path.join(__dirname, 'game.html'));
});

app.get('/setup.html', (req, res) => {
  res.sendFile(path.join(__dirname, 'setup.html'));
});

// API endpoint para validar código de partida
app.post('/api/validate-game', (req, res) => {
  const { gameCode } = req.body;
  
  if (!gameCode) {
    return res.status(400).json({ error: 'Código de partida requerido' });
  }
  
  const game = activeGames.get(gameCode.toUpperCase());
  
  if (game) {
    res.json({ 
      valid: true, 
      gameCode: gameCode.toUpperCase(),
      players: game.players.map(p => ({ name: p.name, color: p.color }))
    });
  } else {
    res.status(404).json({ 
      valid: false, 
      error: 'Código de partida no encontrado' 
    });
  }
});

// API endpoint para obtener información del juego
app.get('/api/game/:gameCode', (req, res) => {
  const { gameCode } = req.params;
  const game = activeGames.get(gameCode.toUpperCase());
  
  if (game) {
    // No enviar información sensible como el moderatorId
    const safeGameData = {
      gameCode: game.gameCode,
      players: game.players,
      currentMission: game.currentMission,
      currentProposal: game.currentProposal,
      missionHistory: game.missionHistory,
      status: game.status
    };
    res.json(safeGameData);
  } else {
    res.status(404).json({ error: 'Juego no encontrado' });
  }
});

// Manejo de conexiones Socket.IO
io.on('connection', (socket) => {
  console.log(`Usuario conectado: ${socket.id}`);
  
  // Crear nueva partida (solo moderador)
  socket.on('create-game', (data) => {
    try {
      const { players } = data;
      
      if (!players || !Array.isArray(players) || players.length < 5 || players.length > 10) {
        socket.emit('error', { message: 'Número de jugadores inválido (5-10)' });
        return;
      }
      
      // Validar que todos los jugadores tengan nombre y color
      const validPlayers = players.every(player => player.name && player.color);
      if (!validPlayers) {
        socket.emit('error', { message: 'Todos los jugadores deben tener nombre y color' });
        return;
      }
      
      const gameCode = generateGameCode();
      const gameState = createInitialGameState(players, gameCode, socket.id);
      
      // Guardar en memoria
      activeGames.set(gameCode, gameState);
      
      // Unir al moderador a la sala
      socket.join(gameCode);
      
      console.log(`Nueva partida creada: ${gameCode} por ${socket.id}`);
      
      // Confirmar al moderador
      socket.emit('game-created', {
        gameCode,
        gameState: {
          gameCode: gameState.gameCode,
          players: gameState.players,
          currentMission: gameState.currentMission,
          currentProposal: gameState.currentProposal,
          missionHistory: gameState.missionHistory
        },
        isModerator: true
      });
      
    } catch (error) {
      console.error('Error creando partida:', error);
      socket.emit('error', { message: 'Error interno del servidor' });
    }
  });
  
  // Unirse a partida existente
  socket.on('join-game', (data) => {
    try {
      const { gameCode } = data;
      
      if (!gameCode) {
        socket.emit('error', { message: 'Código de partida requerido' });
        return;
      }
      
      const game = activeGames.get(gameCode.toUpperCase());
      
      if (!game) {
        socket.emit('error', { message: 'Partida no encontrada' });
        return;
      }
      
      // Determinar si esta conexión debería ser tratada como moderador
      // Si es la primera conexión a una nueva partida, o si es una reconexión del moderador
      let isModerator = socket.id === game.moderatorId;
      
      // Si el juego tiene moderador desconectado y no hay moderador activo,
      // la primera conexión se convierte en el nuevo moderador
      if (game.status === 'moderator-disconnected') {
        // Buscar si hay algún moderador conectado actualmente
        let hasActiveModerator = false;
        game.connectedPlayers.forEach(playerId => {
          if (playerId === game.moderatorId) {
            hasActiveModerator = true;
          }
        });
        
        if (!hasActiveModerator) {
          // Asignar este socket como el nuevo moderador
          game.moderatorId = socket.id;
          isModerator = true;
          game.status = 'active';
          console.log(`Nuevo moderador asignado ${socket.id} para partida ${gameCode.toUpperCase()}`);
        }
      }
      
      if (game.status === 'moderator-disconnected' && !isModerator) {
        console.log(`Jugador ${socket.id} se une a partida ${gameCode.toUpperCase()} con moderador desconectado`);
      }
      
      // Solo rechazar si el juego está verdaderamente inactivo (no por desconexión del moderador)
      if (game.status !== 'active' && game.status !== 'moderator-disconnected') {
        socket.emit('error', { message: 'La partida ya no está activa' });
        return;
      }
      
      // Unir a la sala
      socket.join(gameCode.toUpperCase());
      
      // Añadir a la lista de jugadores conectados
      game.connectedPlayers.add(socket.id);
      
      console.log(`Jugador ${socket.id} se unió a partida ${gameCode.toUpperCase()}`);
      
      // Enviar estado actual del juego
      socket.emit('joined-game', {
        gameCode: game.gameCode,
        gameState: {
          gameCode: game.gameCode,
          players: game.players,
          currentMission: game.currentMission,
          currentProposal: game.currentProposal,
          missionHistory: game.missionHistory
        },
        isModerator: isModerator
      });
      
      // Notificar a todos los jugadores de la sala sobre la nueva conexión
      io.to(gameCode.toUpperCase()).emit('player-connected', {
        connectedCount: game.connectedPlayers.size
      });
      
    } catch (error) {
      console.error('Error uniéndose a partida:', error);
      socket.emit('error', { message: 'Error interno del servidor' });
    }
  });
  
  // Actualizar estado del juego (solo moderador)
  socket.on('update-game', (data) => {
    try {
      const { gameCode, newMissionData } = data;
      
      if (!gameCode || !newMissionData) {
        socket.emit('error', { message: 'Datos incompletos' });
        return;
      }
      
      const game = activeGames.get(gameCode.toUpperCase());
      
      if (!game) {
        socket.emit('error', { message: 'Partida no encontrada' });
        return;
      }
      
      // Verificar que quien envía la actualización es el moderador
      if (socket.id !== game.moderatorId) {
        socket.emit('error', { message: 'Solo el moderador puede actualizar la partida' });
        return;
      }
      
      // Actualizar el estado del juego
      game.missionHistory.push(newMissionData);
      
      // Actualizar misión y propuesta actual
      if (newMissionData.voteResult === 'approved') {
        // Si la propuesta fue aprobada, pasar a la siguiente misión
        game.currentMission++;
        game.currentProposal = 1;
      } else {
        // Si fue rechazada, siguiente propuesta de la misma misión
        if (game.currentProposal >= 5) {
          // Máximo 5 propuestas por misión
          game.currentMission++;
          game.currentProposal = 1;
        } else {
          game.currentProposal++;
        }
      }
      
      console.log(`Juego ${gameCode} actualizado por moderador ${socket.id}`);
      
      // Broadcast del estado actualizado a todos los jugadores en la sala
      const updatedGameState = {
        gameCode: game.gameCode,
        players: game.players,
        currentMission: game.currentMission,
        currentProposal: game.currentProposal,
        missionHistory: game.missionHistory
      };
      
      io.to(gameCode.toUpperCase()).emit('game-state-update', updatedGameState);
      
    } catch (error) {
      console.error('Error actualizando partida:', error);
      socket.emit('error', { message: 'Error interno del servidor' });
    }
  });
  
  // Actualizar resultado de misión (solo moderador)
  socket.on('update-mission-result', (data) => {
    try {
      const { gameCode, missionIndex, missionResult } = data;
      
      const game = activeGames.get(gameCode.toUpperCase());
      
      if (!game) {
        socket.emit('error', { message: 'Partida no encontrada' });
        return;
      }
      
      if (socket.id !== game.moderatorId) {
        socket.emit('error', { message: 'Solo el moderador puede actualizar resultados' });
        return;
      }
      
      if (missionIndex >= 0 && missionIndex < game.missionHistory.length) {
        game.missionHistory[missionIndex].missionResult = missionResult;
        
        console.log(`Resultado de misión actualizado en juego ${gameCode}`);
        
        // Broadcast del estado actualizado
        const updatedGameState = {
          gameCode: game.gameCode,
          players: game.players,
          currentMission: game.currentMission,
          currentProposal: game.currentProposal,
          missionHistory: game.missionHistory
        };
        
        io.to(gameCode.toUpperCase()).emit('game-state-update', updatedGameState);
      }
      
    } catch (error) {
      console.error('Error actualizando resultado de misión:', error);
      socket.emit('error', { message: 'Error interno del servidor' });
    }
  });
  
  // Obtener estado actual (para reconexiones)
  socket.on('get-game-state', (data) => {
    try {
      const { gameCode } = data;
      const game = activeGames.get(gameCode.toUpperCase());
      
      if (game) {
        socket.emit('game-state-update', {
          gameCode: game.gameCode,
          players: game.players,
          currentMission: game.currentMission,
          currentProposal: game.currentProposal,
          missionHistory: game.missionHistory
        });
      }
    } catch (error) {
      console.error('Error obteniendo estado del juego:', error);
    }
  });
  
  // Manejo de desconexión
  socket.on('disconnect', () => {
    console.log(`Usuario desconectado: ${socket.id}`);
    
    // Remover de todas las partidas
    activeGames.forEach((game, gameCode) => {
      if (game.connectedPlayers.has(socket.id)) {
        game.connectedPlayers.delete(socket.id);
        
        // Notificar a los demás jugadores
        io.to(gameCode).emit('player-disconnected', {
          connectedCount: game.connectedPlayers.size
        });
        
        // Si era el moderador y se desconectó, marcar juego como moderador desconectado
        // pero no como completamente inactivo (para permitir reconexión)
        if (socket.id === game.moderatorId) {
          game.status = 'moderator-disconnected';
          io.to(gameCode).emit('moderator-disconnected');
          console.log(`Moderador de partida ${gameCode} desconectado, esperando reconexión...`);
          
          // Solo eliminar el juego si el moderador no se reconecta en 10 minutos
          setTimeout(() => {
            const currentGame = activeGames.get(gameCode);
            if (currentGame && currentGame.status === 'moderator-disconnected') {
              activeGames.delete(gameCode);
              console.log(`Partida ${gameCode} eliminada por desconexión prolongada del moderador`);
            }
          }, 600000); // 10 minutos
        }
        
        // Si no quedan jugadores conectados, eliminar la partida después de un tiempo más corto
        if (game.connectedPlayers.size === 0) {
          setTimeout(() => {
            if (activeGames.has(gameCode) && activeGames.get(gameCode).connectedPlayers.size === 0) {
              activeGames.delete(gameCode);
              console.log(`Partida ${gameCode} eliminada por inactividad completa`);
            }
          }, 300000); // 5 minutos
        }
      }
    });
  });
});

// Limpiar partidas inactivas cada hora
setInterval(() => {
  const now = new Date();
  activeGames.forEach((game, gameCode) => {
    // Eliminar partidas de más de 4 horas
    if (now - game.createdAt > 4 * 60 * 60 * 1000) {
      activeGames.delete(gameCode);
      console.log(`Partida ${gameCode} eliminada por expiración`);
    }
  });
}, 60 * 60 * 1000); // Cada hora

const PORT = process.env.PORT || 3000;

server.listen(PORT, () => {
  console.log(`Servidor corriendo en puerto ${PORT}`);
  console.log(`Accede a http://localhost:${PORT} para jugar`);
});