<script setup lang="ts">
import { ref } from 'vue';
import { soundEngine } from '../services/sound';
import { currentRoom, socketService } from '../services/socket';
import { Volume2, VolumeX, HelpCircle, LogOut, Copy, Check, ShieldAlert } from 'lucide-vue-next';

const emit = defineEmits(['open-rules']);
const isMuted = ref(soundEngine.getMuted());
const copied = ref(false);

function toggleAudio() {
  isMuted.value = soundEngine.toggleMute();
}

function copyRoomCode() {
  if (!currentRoom.value?.id) return;
  navigator.clipboard.writeText(currentRoom.value.id);
  copied.value = true;
  setTimeout(() => {
    copied.value = false;
  }, 2000);
}

function handleLeave() {
  socketService.leaveRoom();
}
</script>

<template>
  <header class="w-full bg-indigo-900/80 border-b-2 border-indigo-500/30 backdrop-blur-md sticky top-0 z-40 px-4 py-3 shadow-xl">
    <div class="max-w-7xl mx-auto flex items-center justify-between">
      <!-- Logo & Title -->
      <div class="flex items-center gap-3">
        <div class="w-10 h-10 rounded-xl bg-yellow-400 flex items-center justify-center text-indigo-950 font-black text-xl shadow-[0_0_15px_rgba(250,204,21,0.5)]">
          H
        </div>
        <div>
          <h1 class="text-lg font-black uppercase tracking-tight text-white flex items-center gap-2">
            <span>Handkerchief Duel</span>
          </h1>
          <p class="text-xs text-indigo-300 font-bold uppercase tracking-wider">10-Node Number Line Strategy • Real-time WebSocket Battle</p>
        </div>
      </div>

      <!-- Room Info & Actions -->
      <div class="flex items-center gap-3">
        <!-- Room Code Badge if in game -->
        <div v-if="currentRoom?.id" class="hidden sm:flex items-center bg-indigo-950/80 border border-indigo-500/40 rounded-full px-3.5 py-1.5 gap-2 shadow-inner">
          <span class="text-xs text-indigo-300 font-black uppercase">ROOM:</span>
          <span class="font-mono font-black text-yellow-400 tracking-wider">#{{ currentRoom.id }}</span>
          <button 
            @click="copyRoomCode"
            class="p-1 text-indigo-300 hover:text-white transition-colors"
            title="Copy Room Code"
          >
            <Check v-if="copied" class="w-3.5 h-3.5 text-emerald-400" />
            <Copy v-else class="w-3.5 h-3.5" />
          </button>
        </div>

        <!-- Rules Button -->
        <button
          @click="emit('open-rules')"
          class="flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-indigo-800 hover:bg-indigo-700 border border-indigo-400/30 text-indigo-100 text-xs font-bold tracking-wide transition-all shadow-md"
        >
          <HelpCircle class="w-4 h-4 text-yellow-400" />
          <span>Rules</span>
        </button>

        <!-- Sound Toggle -->
        <button
          @click="toggleAudio"
          class="p-2 rounded-full bg-indigo-800 hover:bg-indigo-700 border border-indigo-400/30 text-indigo-200 hover:text-white transition-colors shadow-md"
          :title="isMuted ? 'Unmute Audio' : 'Mute Audio'"
        >
          <VolumeX v-if="isMuted" class="w-4 h-4 text-rose-400" />
          <Volume2 v-else class="w-4 h-4 text-emerald-400" />
        </button>

        <!-- Leave Room -->
        <button
          v-if="currentRoom?.id"
          @click="handleLeave"
          class="flex items-center gap-1 px-3.5 py-1.5 rounded-full bg-rose-600/30 border border-rose-500/50 text-rose-200 hover:bg-rose-600/50 text-xs font-bold transition-colors shadow-md"
        >
          <LogOut class="w-3.5 h-3.5" />
          <span class="hidden md:inline">Leave</span>
        </button>
      </div>
    </div>
  </header>
</template>
