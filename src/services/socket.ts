import { io, Socket } from 'socket.io-client';
import { ref } from 'vue';
import {
  RoomState,
  CreateRoomPayload,
  JoinRoomPayload,
  SubmitDecisionPayload,
  DropperAction,
  GuesserAction,
} from '../types';

export const socket: Socket = io({
  autoConnect: true,
  transports: ['websocket', 'polling'],
});

export const currentRoom = ref<RoomState | null>(null);
export const myPlayerId = ref<string>('');
export const errorMessage = ref<string | null>(null);
export const isConnected = ref<boolean>(socket.connected);

socket.on('connect', () => {
  isConnected.value = true;
});

socket.on('disconnect', () => {
  isConnected.value = false;
});

socket.on('s2c_joined_room', (data: { roomId: string; playerId: string }) => {
  myPlayerId.value = data.playerId;
});

socket.on('s2c_room_updated', (room: RoomState) => {
  if (myPlayerId.value) {
    currentRoom.value = room;
  }
});

socket.on('s2c_error', (data: { message: string }) => {
  errorMessage.value = data.message;
  setTimeout(() => {
    errorMessage.value = null;
  }, 4000);
});

export const socketService = {
  createRoom(payload: CreateRoomPayload) {
    socket.emit('c2s_create_room', payload);
  },

  joinRoom(payload: JoinRoomPayload) {
    socket.emit('c2s_join_room', payload);
  },

  submitDecision(roomId: string, action: DropperAction | GuesserAction) {
    socket.emit('c2s_submit_decision', { roomId, action } as SubmitDecisionPayload);
  },

  startNextRound(roomId: string) {
    socket.emit('c2s_start_next_round', roomId);
  },

  restartGame(roomId: string) {
    socket.emit('c2s_restart_game', roomId);
  },

  leaveRoom() {
    if (currentRoom.value?.id) {
      socket.emit('c2s_leave_room', { roomId: currentRoom.value.id });
    }
    currentRoom.value = null;
    myPlayerId.value = '';
  },
};
