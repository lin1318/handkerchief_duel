import express from 'express';
import http from 'http';
import path from 'path';
import { Server, Socket } from 'socket.io';
import { createServer as createViteServer } from 'vite';
import {
  GameMode,
  GameState,
  PlayerRole,
  DropperAction,
  GuesserAction,
  PlayerInfo,
  RoomState,
  StepResult,
  SettlementDetail,
  CreateRoomPayload,
  JoinRoomPayload,
  SubmitDecisionPayload,
} from './src/types';

const app = express();
const server = http.createServer(app);
const io = new Server(server, {
  cors: {
    origin: '*',
    methods: ['GET', 'POST'],
  },
});

const PORT = 3000;

// In-memory room storage
const rooms: Map<string, RoomState> = new Map();

function generateRoomId(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let result = '';
  for (let i = 0; i < 4; i++) {
    result += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return rooms.has(result) ? generateRoomId() : result;
}

function createLog(
  room: RoomState,
  text: string,
  type: 'info' | 'action' | 'damage' | 'system' = 'info'
) {
  const time = new Date().toLocaleTimeString('en-US', {
    hour12: false,
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });
  room.logs.unshift({
    id: Math.random().toString(36).substring(2, 9),
    time,
    text: String(text),
    type,
  });
  // Keep last 40 logs
  if (room.logs.length > 40) {
    room.logs = room.logs.slice(0, 40);
  }
}

function updateFsmState(room: RoomState) {
  if (room.state === 'WAITING_FOR_PLAYER' || room.state === 'LOBBY' || room.state === 'WaitingForPlayers') {
    room.fsmState = 'WaitingForPlayers';
  } else if (room.state === 'GAME_OVER' || room.state === 'GameOver') {
    room.fsmState = 'GameOver';
  } else if (room.state === 'ROUND_SETTLEMENT' || room.state === 'RoundSettlement') {
    room.fsmState = 'RoundSettlement';
  } else if (room.state === 'WAITING_FOR_DECISIONS' || room.state === 'ROUND_START') {
    if (!room.currentStepDecisions.dropperAction) {
      room.fsmState = 'Dropping';
    } else if (!room.currentStepDecisions.guesserAction) {
      room.fsmState = 'Guessing';
    } else {
      room.fsmState = 'RoundSettlement';
    }
  }
}

function broadcastRoom(roomId: string) {
  const room = rooms.get(roomId);
  if (room) {
    updateFsmState(room);
    io.to(roomId).emit('s2c_room_updated', room);
  }
}

// AI Decision helper
function makeAiDecision(room: RoomState, role: PlayerRole) {
  if (room.state !== 'WAITING_FOR_DECISIONS') return;

  const currentStep = room.currentStep;
  const hPos = room.handkerchiefPos;

  if (role === 'DROPPER') {
    // If handkerchief already dropped, dropper cannot drop again
    if (hPos !== null) {
      room.currentStepDecisions.dropperAction = 'DONT_DROP';
      return;
    }

    // Strategic AI Dropper probability:
    // Early nodes (1-3): 20% bluffing drop
    // Mid nodes (4-7): 55% strategic drop
    // Late nodes (8-10): 80% drop probability
    let dropProbability = 0.20;
    if (currentStep >= 4 && currentStep <= 7) {
      dropProbability = 0.55;
    } else if (currentStep >= 8) {
      dropProbability = 0.80;
    }

    const shouldDrop = Math.random() < dropProbability;
    room.currentStepDecisions.dropperAction = shouldDrop ? 'DROP' : 'DONT_DROP';
  } else if (role === 'GUESSER') {
    // Guesser decides whether to OPEN_EYES or SKIP
    if (currentStep === 1) {
      // Low 10% chance to open eyes at step 1 (bluff check)
      room.currentStepDecisions.guesserAction = Math.random() < 0.10 ? 'OPEN_EYES' : 'SKIP';
      return;
    }

    // Strategic AI Guesser probability:
    // Evaluates risk of accumulated distance damage if handkerchief was dropped early
    let openEyesProbability = 0.15;
    if (currentStep >= 3 && currentStep <= 6) {
      openEyesProbability = 0.35;
    } else if (currentStep >= 7) {
      openEyesProbability = 0.70; // High suspicion as end approaches
    }

    const shouldOpen = Math.random() < openEyesProbability;
    room.currentStepDecisions.guesserAction = shouldOpen ? 'OPEN_EYES' : 'SKIP';
  }
}

function checkAndTriggerAiDecisions(room: RoomState) {
  if (room.state !== 'WAITING_FOR_DECISIONS') return;

  const guesser = room.players[room.guesserId];
  const dropper = room.players[room.dropperId];

  if (!guesser || !dropper) return;

  // Auto-skip Dropper if handkerchief was already dropped
  if (room.handkerchiefPos !== null && !room.currentStepDecisions.dropperAction) {
    room.currentStepDecisions.dropperAction = 'DONT_DROP';
    broadcastRoom(room.id);
  }

  const delay = room.mode === 'AI_VS_AI' ? room.aiVsAiSpeed : 400;

  setTimeout(() => {
    if (!rooms.has(room.id)) return;
    // Check if room state is still waiting
    if (room.state !== 'WAITING_FOR_DECISIONS') return;

    let updated = false;

    if (dropper.isAi && !room.currentStepDecisions.dropperAction) {
      makeAiDecision(room, 'DROPPER');
      updated = true;
    }

    if (guesser.isAi && !room.currentStepDecisions.guesserAction) {
      makeAiDecision(room, 'GUESSER');
      updated = true;
    }

    if (updated || (room.currentStepDecisions.dropperAction && room.currentStepDecisions.guesserAction)) {
      broadcastRoom(room.id);
      checkAndResolveStep(room);
    }
  }, delay);
}

function checkAndResolveStep(room: RoomState) {
  if (room.state !== 'WAITING_FOR_DECISIONS') return;

  const dropperDone = !!room.currentStepDecisions.dropperAction;
  const guesserDone = !!room.currentStepDecisions.guesserAction;

  if (!dropperDone || !guesserDone) return;

  // Both actions submitted! Process step resolution
  const X = room.currentStep;
  const dropperAct = room.currentStepDecisions.dropperAction!;
  const guesserAct = room.currentStepDecisions.guesserAction!;
  const prevHPos = room.handkerchiefPos;

  let newHPos = prevHPos;
  if (prevHPos === null && dropperAct === 'DROP') {
    newHPos = X;
  }
  room.handkerchiefPos = newHPos;

  let settlement: SettlementDetail | null = null;
  let isSettled = false;

  // Check if Guesser chose OPEN_EYES or if it's the mandatory check at Step 10
  if (guesserAct === 'OPEN_EYES') {
    isSettled = true;
    if (prevHPos === null && dropperAct === 'DROP') {
      // Rule 1: Dropper dropped AT THIS NODE when guesser opened eyes
      settlement = {
        triggeredBy: 'OPEN_EYES',
        ruleApplied: 'CAUGHT_IN_ACT',
        damageToGuesser: 0,
        damageToDropper: 10,
        handkerchiefPos: X,
        eyeOpenPos: X,
        distance: 0,
        description: `[CAUGHT IN THE ACT] Guesser opened eyes at Node ${X}! Dropper dropped the handkerchief at this exact node. Dropper takes 10 HP damage!`,
      };
    } else if (prevHPos !== null) {
      // Rule 2: Handkerchief was ALREADY dropped at previous node Y < X
      const distance = Math.abs(X - prevHPos);
      settlement = {
        triggeredBy: 'OPEN_EYES',
        ruleApplied: 'GUESSER_LATE',
        damageToGuesser: distance,
        damageToDropper: 0,
        handkerchiefPos: prevHPos,
        eyeOpenPos: X,
        distance,
        description: `[LATE OPEN EYES] Guesser opened eyes at Node ${X}! Handkerchief was dropped earlier at Node ${prevHPos} (${distance} units away). Guesser takes ${distance} HP distance damage!`,
      };
    } else {
      // Rule 3: Dropper did NOT drop handkerchief (neither before nor now)
      settlement = {
        triggeredBy: 'OPEN_EYES',
        ruleApplied: 'DROPPER_BLUFF',
        damageToGuesser: 10,
        damageToDropper: 0,
        handkerchiefPos: null,
        eyeOpenPos: X,
        distance: 0,
        description: `[BLUFFED!] Guesser opened eyes at Node ${X}, but Dropper never dropped the handkerchief! Guesser takes 10 HP damage!`,
      };
    }
  } else if (X === 10) {
    // Guesser skipped at step 10, end of track!
    isSettled = true;
    const finalHPos = room.handkerchiefPos;

    if (finalHPos === null) {
      // Dropper never dropped the handkerchief through all 10 nodes, and Guesser skipped!
      // Dropper takes 10 HP penalty damage
      settlement = {
        triggeredBy: 'MAX_STEP',
        ruleApplied: 'DROPPER_BLUFF',
        damageToGuesser: 0,
        damageToDropper: 10,
        handkerchiefPos: null,
        eyeOpenPos: 10,
        distance: 0,
        description: `[NO DROP BY NODE 10] Reached Node 10 without dropping the handkerchief! Guesser skipped, so Dropper takes 10 HP damage!`,
      };
    } else {
      // Handkerchief was dropped at some node (1..10)
      const distance = Math.abs(10 - finalHPos);
      settlement = {
        triggeredBy: 'MAX_STEP',
        ruleApplied: 'GUESSER_LATE',
        damageToGuesser: distance,
        damageToDropper: 0,
        handkerchiefPos: finalHPos,
        eyeOpenPos: 10,
        distance,
        description: `[END OF TRACK] Reached Node 10! Handkerchief was dropped at Node ${finalHPos} (${distance} units away). Guesser takes ${distance} HP distance damage!`,
      };
    }
  }

  const stepRes: StepResult = {
    stepNumber: X,
    dropperAction: dropperAct,
    guesserAction: guesserAct,
    handkerchiefPosAtStart: prevHPos,
    handkerchiefPosAtEnd: room.handkerchiefPos,
    settlement,
  };

  room.lastStepResult = stepRes;
  room.stepHistory.push(stepRes);

  if (isSettled && settlement) {
    // Apply damage
    const guesser = room.players[room.guesserId];
    const dropper = room.players[room.dropperId];

    if (guesser && settlement.damageToGuesser > 0) {
      guesser.hp = Math.max(0, guesser.hp - settlement.damageToGuesser);
    }
    if (dropper && settlement.damageToDropper > 0) {
      dropper.hp = Math.max(0, dropper.hp - settlement.damageToDropper);
    }

    createLog(room, settlement.description, 'damage');
    room.state = 'ROUND_SETTLEMENT';

    // Auto-schedule next round if in AI_VS_AI mode
    if (room.mode === 'AI_VS_AI') {
      setTimeout(() => {
        if (!rooms.has(room.id)) return;
        if (room.state === 'ROUND_SETTLEMENT') {
          startNextRound(room);
        }
      }, room.aiVsAiSpeed + 2500);
    }
  } else {
    // No settlement yet: pause at STEP_RESOLVED state before advancing step
    room.state = 'STEP_RESOLVED';
    createLog(room, `Node ${X}: Guesser kept eyes closed (SKIPPED).`, 'action');

    const stepPauseDelay = room.mode === 'AI_VS_AI' ? Math.max(500, room.aiVsAiSpeed) : 500;
    setTimeout(() => {
      if (!rooms.has(room.id)) return;
      if (room.state !== 'STEP_RESOLVED') return;

      room.currentStep = X + 1;
      room.currentStepDecisions = {};
      if (room.handkerchiefPos !== null) {
        room.currentStepDecisions.dropperAction = 'DONT_DROP';
      }
      room.state = 'WAITING_FOR_DECISIONS';
      createLog(room, `Advancing to Node ${X + 1}...`, 'action');
      broadcastRoom(room.id);

      // Check if AI or auto-decisions need to be triggered for the new step
      checkAndTriggerAiDecisions(room);
    }, stepPauseDelay);
  }

  broadcastRoom(room.id);
}

function startNextRound(room: RoomState) {
  const guesser = room.players[room.guesserId];
  const dropper = room.players[room.dropperId];

  // Check if match is over due to HP falling to 0
  if ((guesser && guesser.hp <= 0) || (dropper && dropper.hp <= 0)) {
    room.state = 'GAME_OVER';
    if (guesser && guesser.hp > 0) {
      room.winnerId = guesser.id;
      createLog(room, `🎉 MATCH OVER! ${guesser.name} (Guesser) wins the game!`, 'system');
    } else if (dropper && dropper.hp > 0) {
      room.winnerId = dropper.id;
      createLog(room, `🎉 MATCH OVER! ${dropper.name} (Dropper) wins the game!`, 'system');
    } else {
      createLog(room, `🤝 MATCH OVER! Both players fell simultaneously - DRAW!`, 'system');
    }
    broadcastRoom(room.id);
    return;
  }

  room.currentRound += 1;
  room.currentStep = 1;
  room.handkerchiefPos = null;
  room.currentStepDecisions = {};
  room.lastStepResult = null;
  room.stepHistory = [];

  // Swap roles between players
  const oldGuesserId = room.guesserId;
  const oldDropperId = room.dropperId;

  room.guesserId = oldDropperId;
  room.dropperId = oldGuesserId;

  if (room.players[room.guesserId]) {
    room.players[room.guesserId].role = 'GUESSER';
  }
  if (room.players[room.dropperId]) {
    room.players[room.dropperId].role = 'DROPPER';
  }

  room.state = 'ROUND_START';
  createLog(
    room,
    `Round ${room.currentRound} Started! Roles swapped: ${room.players[room.guesserId]?.name} is now GUESSER, ${room.players[room.dropperId]?.name} is now DROPPER.`,
    'system'
  );

  broadcastRoom(room.id);

  setTimeout(() => {
    if (!rooms.has(room.id)) return;
    if (room.state === 'ROUND_START') {
      room.state = 'WAITING_FOR_DECISIONS';
      createLog(room, `Entering Node 1. Waiting for player decisions...`, 'info');
      broadcastRoom(room.id);
      checkAndTriggerAiDecisions(room);
    }
  }, 2000);
}

// Socket.io handlers
io.on('connection', (socket: Socket) => {
  console.log('Client connected:', socket.id);

  // Create room
  socket.on('c2s_create_room', (payload: CreateRoomPayload) => {
    const roomId = generateRoomId();
    const maxHp = payload.maxHp || 50;
    const mode = payload.mode || 'VS_AI';

    const humanPlayer: PlayerInfo = {
      id: `p_${socket.id}`,
      name: payload.playerName || 'Player 1',
      avatar: '🦊',
      hp: maxHp,
      maxHp,
      isAi: false,
      role: payload.playerRolePreference || 'GUESSER',
      connected: true,
      isReady: true,
      socketId: socket.id,
    };

    let guesserId = '';
    let dropperId = '';

    const playersMap: Record<string, PlayerInfo> = {
      [humanPlayer.id]: humanPlayer,
    };

    if (humanPlayer.role === 'GUESSER') {
      guesserId = humanPlayer.id;
    } else {
      dropperId = humanPlayer.id;
    }

    if (mode === 'VS_AI') {
      const aiRole: PlayerRole = humanPlayer.role === 'GUESSER' ? 'DROPPER' : 'GUESSER';
      const aiPlayer: PlayerInfo = {
        id: `ai_${Math.random().toString(36).substring(2, 7)}`,
        name: aiRole === 'DROPPER' ? 'Tactical AI (Dropper)' : 'Sharp AI (Guesser)',
        avatar: '🤖',
        hp: maxHp,
        maxHp,
        isAi: true,
        role: aiRole,
        connected: true,
        isReady: true,
        socketId: 'ai_socket',
      };
      playersMap[aiPlayer.id] = aiPlayer;
      if (aiRole === 'GUESSER') guesserId = aiPlayer.id;
      else dropperId = aiPlayer.id;
    } else if (mode === 'AI_VS_AI') {
      const ai1: PlayerInfo = {
        id: 'ai_1',
        name: 'AI Alpha (Guesser)',
        avatar: '🤖',
        hp: maxHp,
        maxHp,
        isAi: true,
        role: 'GUESSER',
        connected: true,
        isReady: true,
        socketId: 'ai_1',
      };
      const ai2: PlayerInfo = {
        id: 'ai_2',
        name: 'AI Beta (Dropper)',
        avatar: '👾',
        hp: maxHp,
        maxHp,
        isAi: true,
        role: 'DROPPER',
        connected: true,
        isReady: true,
        socketId: 'ai_2',
      };
      delete playersMap[humanPlayer.id];
      playersMap[ai1.id] = ai1;
      playersMap[ai2.id] = ai2;
      guesserId = ai1.id;
      dropperId = ai2.id;
    }

    const roomState: RoomState = {
      id: roomId,
      mode,
      state: mode === 'PVP' ? 'WAITING_FOR_PLAYER' : 'ROUND_START',
      fsmState: mode === 'PVP' ? 'WaitingForPlayers' : 'Dropping',
      maxHp,
      currentRound: 1,
      currentStep: 1,
      handkerchiefPos: null,
      players: playersMap,
      guesserId,
      dropperId,
      currentStepDecisions: {},
      lastStepResult: null,
      stepHistory: [],
      logs: [],
      winnerId: null,
      aiVsAiSpeed: 1000,
    };

    rooms.set(roomId, roomState);
    socket.join(roomId);

    createLog(roomState, `Room ${roomId} created (${mode === 'PVP' ? 'PVP Mode' : mode === 'VS_AI' ? 'VS AI Mode' : 'AI Simulation Mode'})`);

    if (mode === 'PVP') {
      createLog(roomState, `Waiting for Player 2 to join Room #${roomId}...`, 'system');
    } else {
      createLog(roomState, `Game starting! Round 1.`, 'system');
    }

    socket.emit('s2c_joined_room', { roomId, playerId: humanPlayer.id });
    broadcastRoom(roomId);

    if (mode !== 'PVP') {
      setTimeout(() => {
        if (roomState.state === 'ROUND_START') {
          roomState.state = 'WAITING_FOR_DECISIONS';
          createLog(roomState, `Node 1: Submit your tactical action`, 'info');
          broadcastRoom(roomId);
          checkAndTriggerAiDecisions(roomState);
        }
      }, 1500);
    }
  });

  // Join room
  socket.on('c2s_join_room', (payload: JoinRoomPayload) => {
    const roomId = payload.roomId.toUpperCase().trim();
    const room = rooms.get(roomId);

    if (!room) {
      socket.emit('s2c_error', { message: 'Room does not exist. Please verify Room Code!' });
      return;
    }

    const playerKeys = Object.keys(room.players);
    if (playerKeys.length >= 2 && !playerKeys.some(k => room.players[k].socketId === socket.id)) {
      socket.emit('s2c_error', { message: 'Room is already full!' });
      return;
    }

    const newPlayer: PlayerInfo = {
      id: `p_${socket.id}`,
      name: payload.playerName || 'Player 2',
      avatar: '🐱',
      hp: room.maxHp,
      maxHp: room.maxHp,
      isAi: false,
      role: room.guesserId ? 'DROPPER' : 'GUESSER',
      connected: true,
      isReady: true,
      socketId: socket.id,
    };

    room.players[newPlayer.id] = newPlayer;
    if (!room.guesserId) room.guesserId = newPlayer.id;
    else if (!room.dropperId) room.dropperId = newPlayer.id;

    socket.join(roomId);
    socket.emit('s2c_joined_room', { roomId, playerId: newPlayer.id });

    createLog(room, `Player ${newPlayer.name} joined Room #${roomId}!`, 'system');

    if (Object.keys(room.players).length === 2) {
      room.state = 'ROUND_START';
      createLog(room, `Both players connected! Round 1 starting.`, 'system');
      broadcastRoom(roomId);

      setTimeout(() => {
        if (room.state === 'ROUND_START') {
          room.state = 'WAITING_FOR_DECISIONS';
          createLog(room, `Node 1: Waiting for both players to submit decisions`, 'info');
          broadcastRoom(roomId);
        }
      }, 1500);
    } else {
      broadcastRoom(roomId);
    }
  });

  // Submit decision
  socket.on('c2s_submit_decision', (payload: SubmitDecisionPayload) => {
    const room = rooms.get(payload.roomId);
    if (!room || room.state !== 'WAITING_FOR_DECISIONS') return;

    // Find player by socketId
    const player = Object.values(room.players).find(p => p.socketId === socket.id);
    if (!player) return;

    if (player.role === 'DROPPER') {
      room.currentStepDecisions.dropperAction = payload.action as DropperAction;
    } else if (player.role === 'GUESSER') {
      room.currentStepDecisions.guesserAction = payload.action as GuesserAction;
    }

    broadcastRoom(room.id);
    checkAndTriggerAiDecisions(room);
    checkAndResolveStep(room);
  });

  // Start next round manually
  socket.on('c2s_start_next_round', (roomId: string) => {
    const room = rooms.get(roomId);
    if (room && room.state === 'ROUND_SETTLEMENT') {
      startNextRound(room);
    }
  });

  // Restart match
  socket.on('c2s_restart_game', (roomId: string) => {
    const room = rooms.get(roomId);
    if (!room) return;

    room.currentRound = 1;
    room.currentStep = 1;
    room.handkerchiefPos = null;
    room.currentStepDecisions = {};
    room.lastStepResult = null;
    room.stepHistory = [];
    room.winnerId = null;

    Object.values(room.players).forEach(p => {
      p.hp = room.maxHp;
    });

    room.state = 'ROUND_START';
    createLog(room, `Match restarted! Both players reset to ${room.maxHp} HP.`, 'system');
    broadcastRoom(roomId);

    setTimeout(() => {
      if (!rooms.has(room.id) || room.state !== 'ROUND_START') return;
      room.state = 'WAITING_FOR_DECISIONS';
      createLog(room, `Node 1: Submit your action`, 'info');
      broadcastRoom(roomId);
      checkAndTriggerAiDecisions(room);
    }, 1500);
  });

  // Leave room
  socket.on('c2s_leave_room', (payload: { roomId: string } | string) => {
    const roomId = typeof payload === 'string' ? payload : payload?.roomId;
    if (!roomId) return;

    socket.leave(roomId);

    const room = rooms.get(roomId);
    if (!room) return;

    // Remove leaving player
    const playerEntry = Object.entries(room.players).find(([_, p]) => p.socketId === socket.id);
    if (playerEntry) {
      const [pId, pInfo] = playerEntry;
      delete room.players[pId];
      if (room.guesserId === pId) room.guesserId = null;
      if (room.dropperId === pId) room.dropperId = null;
      createLog(room, `Player ${pInfo.name} left room #${roomId}.`, 'system');
    }

    // Count remaining human players
    const remainingHumans = Object.values(room.players).filter(p => !p.isAi);
    if (remainingHumans.length === 0 || room.mode === 'AI_VS_AI' || room.mode === 'VS_AI') {
      rooms.delete(roomId);
      console.log(`Room #${roomId} deleted as human left or room finished.`);
    } else {
      if (room.mode === 'PVP') {
        room.state = 'WAITING_FOR_PLAYER';
        createLog(room, `Opponent left. Waiting for a new player...`, 'system');
      }
      broadcastRoom(roomId);
    }
  });

  // Handle disconnect
  socket.on('disconnect', () => {
    console.log('Client disconnected:', socket.id);
    rooms.forEach((room, roomId) => {
      let playerChanged = false;
      Object.values(room.players).forEach(p => {
        if (p.socketId === socket.id) {
          p.connected = false;
          playerChanged = true;
          createLog(room, `Player ${p.name} disconnected`, 'system');
        }
      });

      if (playerChanged) {
        const connectedHumans = Object.values(room.players).filter(p => !p.isAi && p.connected);
        if (connectedHumans.length === 0) {
          rooms.delete(roomId);
          console.log(`Room #${roomId} deleted as no connected humans remain.`);
        } else {
          broadcastRoom(room.id);
        }
      }
    });
  });
});

// Vite Integration
async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  server.listen(PORT, '0.0.0.0', () => {
    console.log(`Server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer();
