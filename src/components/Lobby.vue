<script setup lang="ts">
import { ref } from 'vue';
import { socketService, errorMessage } from '../services/socket';
import { GameMode, PlayerRole } from '../types';
import { Bot, Users, Eye, Flag, Shield, Sparkles, ArrowRight, Dices, HelpCircle } from 'lucide-vue-next';

const playerName = ref('Player_' + Math.floor(1000 + Math.random() * 9000));
const mode = ref<GameMode>('VS_AI');
const preferredRole = ref<PlayerRole>('GUESSER');
const roomCodeInput = ref('');
const maxHp = ref(50);

function handleCreateGame() {
  if (!playerName.value.trim()) {
    alert('Please enter your player name');
    return;
  }
  socketService.createRoom({
    playerName: playerName.value.trim(),
    mode: mode.value,
    playerRolePreference: preferredRole.value,
    maxHp: maxHp.value,
  });
}

function handleJoinRoom() {
  if (!playerName.value.trim()) {
    alert('Please enter your player name');
    return;
  }
  if (!roomCodeInput.value.trim()) {
    alert('Please enter a 4-digit room code');
    return;
  }
  socketService.joinRoom({
    roomId: roomCodeInput.value.trim(),
    playerName: playerName.value.trim(),
  });
}
</script>

<template>
  <div class="w-full max-w-4xl mx-auto py-8 px-4 flex flex-col gap-8">
    <!-- Hero Banner -->
    <div class="relative overflow-hidden rounded-[36px] bg-indigo-900/60 border-4 border-indigo-500/30 p-8 shadow-2xl text-center space-y-4">
      <div class="absolute -top-12 -left-12 w-48 h-48 bg-yellow-400/20 rounded-full blur-3xl pointer-events-none"></div>
      <div class="absolute -bottom-12 -right-12 w-48 h-48 bg-rose-500/20 rounded-full blur-3xl pointer-events-none"></div>

      <div class="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-yellow-400 text-indigo-950 text-xs font-black uppercase tracking-wider shadow">
        <Sparkles class="w-4 h-4 text-indigo-950" />
        <span>1v1 Competitive Number Line Strategy</span>
      </div>

      <h1 class="text-3xl sm:text-5xl font-black uppercase tracking-tight text-white">
        Handkerchief Duel
      </h1>

      <p class="max-w-xl mx-auto text-sm text-indigo-200 font-bold leading-relaxed">
        Choose to move or conceal on a 10-node number line. The dropper finds the optimal node to drop, while the guesser picks the perfect moment to open eyes in a duel of game theory strategy!
      </p>
    </div>

    <!-- Error Toast -->
    <div v-if="errorMessage" class="p-4 rounded-2xl bg-rose-600 border-2 border-white text-white text-xs font-black flex items-center justify-between shadow-lg animate-bounce">
      <span>{{ errorMessage }}</span>
    </div>

    <!-- Configuration Card -->
    <div class="grid grid-cols-1 md:grid-cols-3 gap-6">
      <!-- Player Profile & Settings -->
      <div class="md:col-span-1 bg-indigo-900/80 border-2 border-indigo-500/30 rounded-3xl p-6 space-y-6 shadow-xl">
        <h2 class="text-base font-black text-white flex items-center gap-2 border-b-2 border-indigo-500/20 pb-3 uppercase tracking-wider">
          <Shield class="w-4 h-4 text-yellow-400" /> Player Profile
        </h2>

        <!-- Player Name -->
        <div class="space-y-2">
          <label class="text-xs font-black text-indigo-200 uppercase tracking-wider">Player Name</label>
          <input
            v-model="playerName"
            type="text"
            placeholder="Enter nickname"
            class="w-full px-4 py-3 rounded-2xl bg-indigo-950 border-2 border-indigo-500/40 text-white placeholder-indigo-400/60 text-sm font-bold focus:outline-none focus:border-yellow-400"
          />
        </div>

        <!-- Initial Role Preference (if VS AI) -->
        <div class="space-y-2">
          <label class="text-xs font-black text-indigo-200 uppercase tracking-wider">Preferred Initial Role</label>
          <div class="grid grid-cols-2 gap-2">
            <button
              @click="preferredRole = 'GUESSER'"
              :class="[
                'flex flex-col items-center justify-center p-3 rounded-2xl border-2 transition-all text-xs font-black gap-1.5',
                preferredRole === 'GUESSER'
                  ? 'bg-sky-500 border-white text-white shadow-md'
                  : 'bg-indigo-950 border-indigo-500/30 text-indigo-300 hover:border-indigo-400'
              ]"
            >
              <Eye class="w-4 h-4" />
              <span>Guesser</span>
            </button>

            <button
              @click="preferredRole = 'DROPPER'"
              :class="[
                'flex flex-col items-center justify-center p-3 rounded-2xl border-2 transition-all text-xs font-black gap-1.5',
                preferredRole === 'DROPPER'
                  ? 'bg-rose-600 border-white text-white shadow-md'
                  : 'bg-indigo-950 border-indigo-500/30 text-indigo-300 hover:border-indigo-400'
              ]"
            >
              <Flag class="w-4 h-4" />
              <span>Dropper</span>
            </button>
          </div>
          <p class="text-[11px] text-indigo-300/80 font-bold mt-1">Note: Roles automatically swap after each round</p>
        </div>

        <!-- Max HP Selection -->
        <div class="space-y-2">
          <label class="text-xs font-black text-indigo-200 uppercase tracking-wider">Health Points (HP)</label>
          <div class="grid grid-cols-3 gap-2">
            <button
              v-for="hp in [30, 50, 100]"
              :key="hp"
              @click="maxHp = hp"
              :class="[
                'py-2.5 rounded-xl border-2 text-xs font-black transition-all',
                maxHp === hp
                  ? 'bg-yellow-400 border-white text-indigo-950 shadow-md'
                  : 'bg-indigo-950 border-indigo-500/30 text-indigo-300 hover:border-indigo-400'
              ]"
            >
              {{ hp }} HP
            </button>
          </div>
        </div>
      </div>

      <!-- Mode Selector & Game Launch -->
      <div class="md:col-span-2 bg-indigo-900/80 border-2 border-indigo-500/30 rounded-3xl p-6 space-y-6 shadow-xl flex flex-col justify-between">
        <div class="space-y-4">
          <h2 class="text-base font-black text-white flex items-center gap-2 border-b-2 border-indigo-500/20 pb-3 uppercase tracking-wider">
            <Dices class="w-4 h-4 text-yellow-400" /> Select Game Mode
          </h2>

          <div class="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <!-- Mode 1: VS AI -->
            <button
              @click="mode = 'VS_AI'"
              :class="[
                'flex flex-col items-start p-4 rounded-2xl border-2 text-left transition-all gap-2',
                mode === 'VS_AI'
                  ? 'bg-yellow-400 border-white text-indigo-950 shadow-lg'
                  : 'bg-indigo-950 border-indigo-500/30 text-indigo-200 hover:border-indigo-400'
              ]"
            >
              <div :class="['p-2 rounded-xl', mode === 'VS_AI' ? 'bg-indigo-950 text-yellow-400' : 'bg-indigo-900 text-yellow-400']">
                <Bot class="w-5 h-5" />
              </div>
              <div>
                <div class="font-black text-sm uppercase">Solo vs AI</div>
                <div :class="['text-[11px] mt-0.5 font-bold', mode === 'VS_AI' ? 'text-indigo-950/80' : 'text-indigo-300']">Battle against strategic AI bot</div>
              </div>
            </button>

            <!-- Mode 2: Online PVP -->
            <button
              @click="mode = 'PVP'"
              :class="[
                'flex flex-col items-start p-4 rounded-2xl border-2 text-left transition-all gap-2',
                mode === 'PVP'
                  ? 'bg-yellow-400 border-white text-indigo-950 shadow-lg'
                  : 'bg-indigo-950 border-indigo-500/30 text-indigo-200 hover:border-indigo-400'
              ]"
            >
              <div :class="['p-2 rounded-xl', mode === 'PVP' ? 'bg-indigo-950 text-rose-400' : 'bg-indigo-900 text-rose-400']">
                <Users class="w-5 h-5" />
              </div>
              <div>
                <div class="font-black text-sm uppercase">1v1 PvP Duel</div>
                <div :class="['text-[11px] mt-0.5 font-bold', mode === 'PVP' ? 'text-indigo-950/80' : 'text-indigo-300']">Create or join room code online</div>
              </div>
            </button>

            <!-- Mode 3: AI VS AI -->
            <button
              @click="mode = 'AI_VS_AI'"
              :class="[
                'flex flex-col items-start p-4 rounded-2xl border-2 text-left transition-all gap-2',
                mode === 'AI_VS_AI'
                  ? 'bg-yellow-400 border-white text-indigo-950 shadow-lg'
                  : 'bg-indigo-950 border-indigo-500/30 text-indigo-200 hover:border-indigo-400'
              ]"
            >
              <div :class="['p-2 rounded-xl', mode === 'AI_VS_AI' ? 'bg-indigo-950 text-emerald-400' : 'bg-indigo-900 text-emerald-400']">
                <Sparkles class="w-5 h-5" />
              </div>
              <div>
                <div class="font-black text-sm uppercase">AI Spectator Mode</div>
                <div :class="['text-[11px] mt-0.5 font-bold', mode === 'AI_VS_AI' ? 'text-indigo-950/80' : 'text-indigo-300']">Watch two AI bots fight using game theory</div>
              </div>
            </button>
          </div>

          <!-- PVP Join Option -->
          <div v-if="mode === 'PVP'" class="p-4 rounded-2xl bg-indigo-950 border-2 border-indigo-500/40 space-y-3">
            <div class="text-xs font-black text-white uppercase tracking-wider">JOIN ROOM CODE</div>
            <div class="flex items-center gap-2">
              <input
                v-model="roomCodeInput"
                type="text"
                placeholder="Enter 4-digit code (e.g. A7B2)"
                class="flex-1 px-4 py-2.5 rounded-xl bg-indigo-900 border-2 border-indigo-500/40 text-white uppercase font-mono font-black tracking-wider text-sm focus:outline-none focus:border-yellow-400"
                maxlength="4"
              />
              <button
                @click="handleJoinRoom"
                class="px-5 py-2.5 rounded-xl bg-sky-500 hover:bg-sky-400 text-white font-black text-xs transition-colors shadow"
              >
                JOIN ROOM
              </button>
            </div>
          </div>
        </div>

        <!-- Start Button -->
        <div class="pt-4 border-t-2 border-indigo-500/20 flex justify-end">
          <button
            @click="handleCreateGame"
            class="w-full sm:w-auto px-10 py-4 rounded-2xl bg-yellow-400 hover:bg-white text-indigo-950 font-black text-base transition-all shadow-xl border-b-4 border-yellow-600 active:translate-y-1 flex items-center justify-center gap-2 group uppercase tracking-wider"
          >
            <span>{{ mode === 'PVP' ? 'CREATE ROOM' : mode === 'VS_AI' ? 'START GAME' : 'START AI SIMULATION' }}</span>
            <ArrowRight class="w-5 h-5 group-hover:translate-x-1 transition-transform" />
          </button>
        </div>
      </div>
    </div>
  </div>
</template>
