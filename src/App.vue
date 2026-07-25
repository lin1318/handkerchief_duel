<script setup lang="ts">
import { ref, computed } from 'vue';
import Navbar from './components/Navbar.vue';
import RulesModal from './components/RulesModal.vue';
import Lobby from './components/Lobby.vue';
import TrackBoard from './components/TrackBoard.vue';
import PlayerCard from './components/PlayerCard.vue';
import StepHistoryLog from './components/StepHistoryLog.vue';
import SettlementOverlay from './components/SettlementOverlay.vue';
import GameOverModal from './components/GameOverModal.vue';
import { currentRoom, myPlayerId, socketService } from './services/socket';
import { Users, Bot, Copy, Check, Sparkles, LogOut } from 'lucide-vue-next';

const isRulesOpen = ref(false);
const copied = ref(false);

const guesserPlayer = computed(() => {
  if (!currentRoom.value?.guesserId) return null;
  return currentRoom.value.players[currentRoom.value.guesserId] || null;
});

const dropperPlayer = computed(() => {
  if (!currentRoom.value?.dropperId) return null;
  return currentRoom.value.players[currentRoom.value.dropperId] || null;
});

const isGuesserTurnSubmitted = computed(() => {
  return !!currentRoom.value?.currentStepDecisions.guesserAction;
});

const isDropperTurnSubmitted = computed(() => {
  return !!currentRoom.value?.currentStepDecisions.dropperAction;
});

function copyRoomCode() {
  if (!currentRoom.value?.id) return;
  navigator.clipboard.writeText(currentRoom.value.id);
  copied.value = true;
  setTimeout(() => {
    copied.value = false;
  }, 2000);
}
</script>

<template>
  <div class="min-h-screen bg-indigo-950 text-white flex flex-col font-sans selection:bg-yellow-400 selection:text-indigo-950">
    <!-- Navbar -->
    <Navbar @open-rules="isRulesOpen = true" />

    <!-- Main Content Area -->
    <main class="flex-1 w-full max-w-7xl mx-auto px-4 py-3 md:py-4 flex flex-col justify-center">
      <!-- 1. LOBBY VIEW (No Active Room) -->
      <Lobby v-if="!currentRoom" />

      <!-- 2. WAITING FOR PLAYER VIEW (Online PVP Waiting Room) -->
      <div v-else-if="currentRoom.state === 'WAITING_FOR_PLAYER' || currentRoom.state === 'WaitingForPlayers'" class="max-w-xl mx-auto w-full bg-indigo-900/80 border-4 border-indigo-500/30 rounded-[36px] p-8 shadow-2xl text-center space-y-6">
        <div class="w-20 h-20 rounded-3xl bg-yellow-400 text-indigo-950 flex items-center justify-center mx-auto shadow-[0_0_20px_rgba(250,204,21,0.5)]">
          <Users class="w-10 h-10 animate-bounce" />
        </div>

        <div class="space-y-2">
          <h2 class="text-3xl font-black uppercase text-white tracking-tight">WAITING FOR OPPONENT</h2>
          <p class="text-xs text-indigo-200 font-bold">Share your 4-digit room code with a friend to begin the duel:</p>
        </div>

        <!-- Room Code Card -->
        <div class="p-5 bg-indigo-950 rounded-2xl border-2 border-indigo-500/40 flex items-center justify-between shadow-inner">
          <div class="text-left">
            <div class="text-[11px] text-indigo-300 font-black uppercase tracking-widest">ROOM CODE</div>
            <div class="text-4xl font-mono font-black text-yellow-400 tracking-widest">#{{ currentRoom.id }}</div>
          </div>
          <button
            @click="copyRoomCode"
            class="px-5 py-3 rounded-xl bg-yellow-400 hover:bg-white text-indigo-950 font-black text-xs transition-all shadow-lg flex items-center gap-2 border-b-4 border-yellow-600 active:translate-y-1"
          >
            <Check v-if="copied" class="w-4 h-4 text-emerald-600" />
            <Copy v-else class="w-4 h-4" />
            <span>{{ copied ? 'COPIED' : 'COPY CODE' }}</span>
          </button>
        </div>

        <button
          @click="socketService.leaveRoom()"
          class="w-full py-3 rounded-xl bg-indigo-950 hover:bg-indigo-800 border border-indigo-500/40 text-rose-300 hover:text-rose-200 font-bold text-xs transition-all flex items-center justify-center gap-2 uppercase tracking-wider"
        >
          <LogOut class="w-4 h-4 text-rose-400" />
          <span>Leave Room & Return to Lobby</span>
        </button>
      </div>

      <!-- 3. ACTIVE GAMEPLAY VIEW -->
      <div v-else class="space-y-3 md:space-y-4">
        <!-- Players Header Cards Grid -->
        <div class="grid grid-cols-2 gap-3 md:gap-4">
          <!-- Guesser Player Card -->
          <PlayerCard
            v-if="guesserPlayer"
            :player="guesserPlayer"
            :is-me="guesserPlayer.id === myPlayerId"
            :is-turn-submitted="isGuesserTurnSubmitted"
            role="GUESSER"
          />

          <!-- Dropper Player Card -->
          <PlayerCard
            v-if="dropperPlayer"
            :player="dropperPlayer"
            :is-me="dropperPlayer.id === myPlayerId"
            :is-turn-submitted="isDropperTurnSubmitted"
            role="DROPPER"
          />
        </div>

        <!-- Central 10-Node Number Line Track & Integrated Action Controls -->
        <TrackBoard :room="currentRoom" :my-player-id="myPlayerId" />

        <!-- Realtime Combat History Log & FSM Tracker -->
        <StepHistoryLog :room="currentRoom" :my-player-id="myPlayerId" />
      </div>
    </main>

    <!-- Modals & Overlays -->
    <RulesModal :is-open="isRulesOpen" @close="isRulesOpen = false" />
    <SettlementOverlay v-if="currentRoom" :room="currentRoom" :my-player-id="myPlayerId" />
    <GameOverModal v-if="currentRoom" :room="currentRoom" :my-player-id="myPlayerId" />
  </div>
</template>
