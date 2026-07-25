<script setup lang="ts">
import { computed, watch } from 'vue';
import { RoomState } from '../types';
import { socketService } from '../services/socket';
import { soundEngine } from '../services/sound';
import confetti from 'canvas-confetti';
import { Trophy, RefreshCw, LogOut, Award } from 'lucide-vue-next';

const props = defineProps<{
  room: RoomState;
  myPlayerId: string;
}>();

const winner = computed(() => {
  if (!props.room.winnerId) return null;
  return props.room.players[props.room.winnerId] || null;
});

const isWinner = computed(() => {
  return props.room.winnerId === props.myPlayerId;
});

watch(() => props.room.state, (newState) => {
  if (newState === 'GAME_OVER') {
    soundEngine.playVictory();
    confetti({
      particleCount: 120,
      spread: 70,
      origin: { y: 0.6 },
    });
  }
});

function handleRestart() {
  socketService.restartGame(props.room.id);
}

function handleLeave() {
  socketService.leaveRoom();
}
</script>

<template>
  <div v-if="room.state === 'GAME_OVER'" class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-indigo-950/90 backdrop-blur-md">
    <div class="relative w-full max-w-lg bg-indigo-900 border-4 border-yellow-400 rounded-[36px] p-6 sm:p-8 shadow-2xl space-y-6 text-center animate-in zoom-in-95 duration-200">
      <!-- Winner Trophy Icon -->
      <div class="w-20 h-20 rounded-3xl bg-yellow-400 text-indigo-950 p-1 mx-auto shadow-[0_0_20px_rgba(250,204,21,0.5)] flex items-center justify-center">
        <Trophy class="w-10 h-10 animate-bounce" />
      </div>

      <div class="space-y-2">
        <div class="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-yellow-400 text-indigo-950 text-xs font-black uppercase tracking-wider shadow">
          <Award class="w-4 h-4" /> GAME OVER
        </div>
        <h2 class="text-3xl font-black uppercase text-white">
          {{ winner ? `🎉 ${winner.name} WINS!` : '🤝 IT\'S A DRAW!' }}
        </h2>
        <p v-if="isWinner" class="text-sm font-black text-emerald-300">
          Congratulations! You outsmarted your opponent in game theory strategy and secured the victory!
        </p>
        <p v-else-if="winner" class="text-sm font-bold text-indigo-200">
          After {{ room.currentRound }} intense strategic rounds, the battle comes to a close!
        </p>
      </div>

      <!-- Match Stats Summary -->
      <div class="grid grid-cols-2 gap-3 p-4 bg-indigo-950/80 rounded-2xl border-2 border-indigo-500/40 text-xs">
        <div class="p-3 bg-indigo-900/60 rounded-xl border border-indigo-500/30 space-y-1">
          <div class="text-indigo-300 text-[11px] font-black uppercase">ROUNDS PLAYED</div>
          <div class="font-black text-yellow-400 text-lg font-mono">{{ room.currentRound }} Rounds</div>
        </div>
        <div class="p-3 bg-indigo-900/60 rounded-xl border border-indigo-500/30 space-y-1">
          <div class="text-indigo-300 text-[11px] font-black uppercase">MAX HP SETTING</div>
          <div class="font-black text-rose-400 text-lg font-mono">{{ room.maxHp }} HP</div>
        </div>
      </div>

      <!-- Action Buttons -->
      <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <button
          @click="handleRestart"
          class="py-4 rounded-2xl bg-yellow-400 hover:bg-white text-indigo-950 font-black text-sm transition-all shadow-xl border-b-4 border-yellow-600 active:translate-y-1 flex items-center justify-center gap-2 uppercase tracking-wider"
        >
          <RefreshCw class="w-4 h-4" />
          <span>PLAY AGAIN</span>
        </button>

        <button
          @click="handleLeave"
          class="py-4 rounded-2xl bg-indigo-950 hover:bg-indigo-800 border-2 border-indigo-500/40 text-indigo-200 font-black text-sm transition-all flex items-center justify-center gap-2 uppercase tracking-wider"
        >
          <LogOut class="w-4 h-4" />
          <span>RETURN TO LOBBY</span>
        </button>
      </div>
    </div>
  </div>
</template>
