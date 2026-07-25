<script setup lang="ts">
import { computed } from 'vue';
import { RoomState, DropperAction, GuesserAction, PlayerRole } from '../types';
import { socketService } from '../services/socket';
import { Eye, Flag, SkipForward, AlertTriangle, Lock, CheckCircle, Clock } from 'lucide-vue-next';

const props = defineProps<{
  room: RoomState;
  myPlayerId: string;
}>();

const myPlayer = computed(() => props.room.players[props.myPlayerId]);
const isMyTurnSubmitted = computed(() => {
  if (!myPlayer.value) return false;
  if (myPlayer.value.role === 'DROPPER') return !!props.room.currentStepDecisions.dropperAction;
  if (myPlayer.value.role === 'GUESSER') return !!props.room.currentStepDecisions.guesserAction;
  return false;
});

const myRole = computed<PlayerRole | null>(() => myPlayer.value?.role || null);
const currentStep = computed(() => props.room.currentStep);
const handkerchiefPos = computed(() => props.room.handkerchiefPos);

function handleSubmitDropperAction(action: DropperAction) {
  if (isMyTurnSubmitted.value) return;
  socketService.submitDecision(props.room.id, action);
}

function handleSubmitGuesserAction(action: GuesserAction) {
  if (isMyTurnSubmitted.value) return;
  socketService.submitDecision(props.room.id, action);
}
</script>

<template>
  <div class="w-full flex flex-col items-center justify-center gap-2 z-20">
    <!-- Spectator / AI Mode Notice -->
    <div v-if="!myPlayer || myPlayer.isAi" class="px-4 py-1.5 text-center text-indigo-200 text-xs bg-indigo-900/80 rounded-full border border-indigo-500/30 font-bold shadow">
      🤖 AI Simulation running...
    </div>

    <!-- STEP RESOLVED PAUSE NOTICE -->
    <div v-else-if="room.state === 'STEP_RESOLVED'" class="flex flex-col items-center gap-1.5 px-6 py-3 rounded-2xl bg-indigo-950/90 border-2 border-amber-400/60 text-center shadow-xl animate-pulse">
      <div class="flex items-center gap-2 text-yellow-300 font-black text-xs sm:text-sm">
        <Clock class="w-4.5 h-4.5 text-yellow-400 shrink-0" />
        <span>Node {{ currentStep }}: Guesser Skipped (Kept Eyes Closed)</span>
      </div>
      <p class="text-[11px] text-indigo-200 font-bold">
        Stepping forward to Node {{ currentStep + 1 }}...
      </p>
    </div>

    <!-- Active Player Action Controls -->
    <div v-else-if="room.state === 'WAITING_FOR_DECISIONS'" class="flex flex-col items-center gap-2 w-full max-w-md">
      <!-- Waiting Badge if Submitted (Only for Guesser or Dropper before dropping) -->
      <div v-if="isMyTurnSubmitted && handkerchiefPos === null" class="flex items-center gap-1.5 text-xs text-emerald-300 font-black bg-emerald-950/90 px-4 py-1.5 rounded-full border border-emerald-400/50 shadow-md">
        <CheckCircle class="w-4 h-4 text-emerald-400" />
        <span>Decision Submitted! Waiting for opponent...</span>
      </div>

      <div v-else class="w-full flex flex-col items-center gap-2">
        <!-- DROPPER CONTROLS -->
        <template v-if="myRole === 'DROPPER'">
          <!-- If handkerchief already dropped: Auto-skipping message -->
          <div v-if="handkerchiefPos !== null" class="w-full p-3.5 rounded-2xl bg-indigo-900/90 border border-yellow-400/40 text-center flex flex-col items-center gap-1.5 shadow-xl animate-pulse">
            <div class="flex items-center gap-1.5 text-xs sm:text-sm text-yellow-300 font-black">
              <Lock class="w-4 h-4 text-yellow-400 shrink-0" />
              <span>Handkerchief Dropped at Node {{ handkerchiefPos }}</span>
            </div>
            <p class="text-[11px] text-indigo-200/90 font-medium">
              Auto-skipping Node {{ currentStep }}... Walking ahead while Guesser decides!
            </p>
          </div>

          <!-- If handkerchief not dropped yet: Buttons -->
          <div v-else class="flex items-center justify-center gap-2.5 sm:gap-3 w-full">
            <button
              @click="handleSubmitDropperAction('DROP')"
              :disabled="isMyTurnSubmitted"
              class="px-4 py-2 rounded-xl border-b-2 border-rose-800 bg-rose-600 hover:bg-rose-500 text-white font-black text-xs sm:text-sm shadow-lg active:translate-y-0.5 flex items-center justify-center gap-1.5 transition-all"
            >
              <Flag class="w-4 h-4 shrink-0" />
              <span>DROP HANDKERCHIEF</span>
            </button>

            <button
              @click="handleSubmitDropperAction('DONT_DROP')"
              :disabled="isMyTurnSubmitted"
              class="px-4 py-2 rounded-xl border-b-2 border-slate-300 bg-white hover:bg-yellow-400 text-indigo-950 font-black text-xs sm:text-sm shadow-lg active:translate-y-0.5 flex items-center justify-center gap-1.5 transition-all"
            >
              <SkipForward class="w-4 h-4 shrink-0 text-indigo-950" />
              <span>SKIP (MOVE AHEAD)</span>
            </button>
          </div>
        </template>

        <!-- GUESSER CONTROLS -->
        <template v-else-if="myRole === 'GUESSER'">
          <!-- Compact Buttons -->
          <div class="flex items-center justify-center gap-2.5 sm:gap-3 w-full">
            <!-- Open Eyes Button -->
            <button
              @click="handleSubmitGuesserAction('OPEN_EYES')"
              :disabled="isMyTurnSubmitted"
              class="px-4 py-2.5 rounded-xl border-b-2 border-yellow-600 bg-yellow-400 hover:bg-white text-indigo-950 font-black text-xs sm:text-sm shadow-lg active:translate-y-0.5 flex items-center justify-center gap-1.5 transition-all"
            >
              <Eye class="w-4.5 h-4.5 shrink-0" />
              <span>OPEN EYES</span>
            </button>

            <!-- Skip Button -->
            <button
              @click="handleSubmitGuesserAction('SKIP')"
              :disabled="isMyTurnSubmitted"
              class="px-4 py-2.5 rounded-xl border-b-2 border-slate-300 bg-white hover:bg-yellow-400 text-indigo-950 font-black text-xs sm:text-sm shadow-lg active:translate-y-0.5 flex items-center justify-center gap-1.5 transition-all"
            >
              <SkipForward class="w-4.5 h-4.5 shrink-0 text-indigo-950" />
              <span>SKIP (KEEP EYES CLOSED)</span>
            </button>
          </div>
        </template>
      </div>
    </div>
  </div>
</template>

