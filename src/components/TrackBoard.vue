<script setup lang="ts">
import { computed, watch } from 'vue';
import { RoomState } from '../types';
import { soundEngine } from '../services/sound';
import { Eye, EyeOff, Sparkles } from 'lucide-vue-next';
import DecisionControls from './DecisionControls.vue';

const props = defineProps<{
  room: RoomState;
  myPlayerId: string;
}>();

const myPlayer = computed(() => props.room.players[props.myPlayerId]);
const myRole = computed(() => myPlayer.value?.role);
const guesserPlayer = computed(() => props.room.players[props.room.guesserId]);
const dropperPlayer = computed(() => props.room.players[props.room.dropperId]);
const currentStep = computed(() => props.room.currentStep);
const handkerchiefPos = computed(() => props.room.handkerchiefPos);
const lastResult = computed(() => props.room.lastStepResult);
const settlement = computed(() => lastResult.value?.settlement);

function isHandkerchiefVisibleOnNode(nodeIndex: number): boolean {
  // 1. In settlement phase (Guesser opened eyes):
  if (props.room.state === 'ROUND_SETTLEMENT') {
    const droppedPos = settlement.value?.handkerchiefPos ?? props.room.handkerchiefPos;
    // Show handkerchief ONLY IF it was actually dropped at this node
    return droppedPos !== null && droppedPos === nodeIndex;
  }

  // 2. During decisions or step transition phase (Guesser blindfolded):
  // ONLY Dropper can see where they dropped it
  if (props.room.state === 'WAITING_FOR_DECISIONS' || props.room.state === 'STEP_RESOLVED') {
    if (myRole.value === 'DROPPER') {
      return props.room.handkerchiefPos === nodeIndex;
    }
    // Guesser cannot see handkerchief drop before opening eyes
    return false;
  }

  return false;
}

const handkerchiefStatusText = computed(() => {
  if (props.room.state === 'ROUND_SETTLEMENT') {
    const droppedPos = settlement.value?.handkerchiefPos ?? props.room.handkerchiefPos;
    if (droppedPos === null) return 'Not Dropped This Round';
    return `Dropped at Node ${droppedPos}`;
  }

  if (myRole.value === 'GUESSER') {
    return 'Eyes Closed (Hidden)';
  }

  if (props.room.handkerchiefPos === null) return 'Not Dropped Yet';
  return `Dropped at Node ${props.room.handkerchiefPos}`;
});

// Sound trigger effects on step or drop updates
watch(() => props.room.currentStep, (newStep, oldStep) => {
  if (newStep !== oldStep && props.room.state === 'WAITING_FOR_DECISIONS') {
    soundEngine.playStep();
  }
});

watch(() => props.room.handkerchiefPos, (newPos, oldPos) => {
  if (newPos !== null && oldPos === null && myRole.value === 'DROPPER') {
    soundEngine.playDrop();
  }
});

watch(() => props.room.state, (newState) => {
  if (newState === 'ROUND_SETTLEMENT') {
    soundEngine.playReveal();
    if (settlement.value && (settlement.value.damageToDropper > 0 || settlement.value.damageToGuesser > 0)) {
      setTimeout(() => soundEngine.playDamage(), 300);
    }
  }
});

// Helper for node position percentage (1 to 10 nodes mapped to 5% to 95%)
function getNodePercent(nodeIndex: number): number {
  return 5 + ((nodeIndex - 1) / 9) * 90;
}
</script>

<template>
  <div class="relative w-full bg-indigo-900/30 rounded-3xl border-2 border-indigo-500/20 p-4 md:p-5 shadow-2xl overflow-hidden space-y-4">
    <!-- Track Header State -->
    <div class="flex items-center justify-between border-b-2 border-indigo-500/20 pb-2.5">
      <div class="flex items-center gap-3">
        <span class="px-3.5 py-1 rounded-full bg-yellow-400 text-indigo-950 text-xs font-black font-mono shadow-[0_0_10px_rgba(250,204,21,0.4)]">
          ROUND {{ room.currentRound }}
        </span>
        <span class="text-sm font-black text-indigo-100 uppercase tracking-tight">
          POSITION: <span class="text-yellow-400 font-mono text-xl">NODE {{ currentStep }}</span> / 10
        </span>
      </div>

      <!-- State Indicator -->
      <div class="flex items-center gap-2">
        <span v-if="room.state === 'WAITING_FOR_DECISIONS'" class="flex items-center gap-1.5 text-xs font-black text-sky-300 bg-sky-500/20 border border-sky-400/40 px-3.5 py-1 rounded-full animate-pulse shadow">
          <EyeOff class="w-3.5 h-3.5" /> Guesser Blindfolded (Deciding)
        </span>
        <span v-else-if="room.state === 'ROUND_SETTLEMENT'" class="flex items-center gap-1.5 text-xs font-black text-rose-300 bg-rose-600/30 border border-rose-500/50 px-3.5 py-1 rounded-full shadow">
          <Eye class="w-3.5 h-3.5" /> Guesser Opened Eyes! Resolution
        </span>
      </div>
    </div>

    <!-- 10-Node Number Line Canvas Area -->
    <div class="relative pt-14 pb-4 px-4 sm:px-8 bg-indigo-950/80 rounded-3xl border-2 border-indigo-500/30 min-h-[260px] flex flex-col justify-between items-center gap-6">
      <div class="relative w-full my-auto pt-4 pb-6">
        <!-- Distance Beam Highlight (if Guesser Opened Eyes and Handkerchief was dropped at Y < X) -->
        <div
          v-if="room.state === 'ROUND_SETTLEMENT' && settlement && settlement.handkerchiefPos !== null && settlement.handkerchiefPos !== settlement.eyeOpenPos"
          class="absolute top-1/2 -translate-y-1/2 h-3.5 rounded-full bg-gradient-to-r from-yellow-400 via-rose-500 to-yellow-400 animate-pulse shadow-lg shadow-rose-500/60 z-10 transition-all duration-500"
          :style="{
            left: `${getNodePercent(Math.min(settlement.handkerchiefPos, settlement.eyeOpenPos))}%`,
            width: `${Math.abs(getNodePercent(settlement.eyeOpenPos) - getNodePercent(settlement.handkerchiefPos))}%`
          }"
        >
          <div class="absolute -top-8 left-1/2 -translate-x-1/2 bg-yellow-400 text-indigo-950 font-black text-xs px-2.5 py-0.5 rounded-full shadow-lg whitespace-nowrap border border-indigo-950">
            Distance Gap |{{ settlement.eyeOpenPos }} - {{ settlement.handkerchiefPos }}| = {{ settlement.distance }}
          </div>
        </div>

        <!-- Main Axis Line -->
        <div class="relative w-full h-3 bg-indigo-400/20 rounded-full overflow-hidden">
          <!-- Progress Fill -->
          <div
            class="h-full bg-yellow-400 transition-all duration-500 ease-out shadow-[0_0_12px_rgba(250,204,21,0.6)]"
            :style="{ width: `${getNodePercent(currentStep)}%` }"
          ></div>
        </div>

        <!-- 10 Track Nodes (1 to 10) -->
        <div class="relative w-full">
          <div
            v-for="i in 10"
            :key="i"
            class="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 flex flex-col items-center group cursor-default transition-transform"
            :style="{ left: `${getNodePercent(i)}%` }"
          >
            <!-- Node Circle -->
            <div
              :class="[
                'w-10 h-10 rounded-full flex items-center justify-center font-mono font-black text-sm border-4 transition-all duration-300 z-10 shadow-md',
                i === currentStep
                  ? 'bg-yellow-400 border-white text-indigo-950 scale-125 shadow-lg shadow-yellow-400/50 ring-4 ring-yellow-400/30'
                  : i < currentStep
                  ? 'bg-indigo-900 border-indigo-400 text-indigo-100'
                  : 'bg-indigo-950 border-indigo-600/50 text-indigo-400'
              ]"
            >
              {{ i }}
            </div>

            <!-- Node Label -->
            <span class="absolute top-12 text-xs font-mono font-black text-indigo-300">
              {{ i }}
            </span>

            <!-- Handkerchief Icon on Node if Dropped -->
            <div
              v-if="isHandkerchiefVisibleOnNode(i)"
              class="absolute -top-14 flex flex-col items-center animate-bounce z-20"
            >
              <div class="w-10 h-10 rounded-full bg-rose-500 text-white flex items-center justify-center shadow-lg shadow-rose-500/70 ring-4 ring-yellow-400/80 text-xl animate-pulse">
                🧣
              </div>
              <span class="text-[10px] font-black text-rose-100 bg-rose-950/90 px-2 py-0.5 rounded-md border border-rose-400/60 whitespace-nowrap shadow-md mt-0.5">
                DROPPED AT {{ i }}
              </span>
            </div>
          </div>
        </div>

        <!-- Moving Players Avatars Container at Current Node -->
        <div
          class="absolute -top-11 -translate-x-1/2 flex items-center gap-2 z-30 transition-all duration-500 ease-out"
          :style="{ left: `${getNodePercent(currentStep)}%` }"
        >
          <!-- Guesser Avatar -->
          <div class="relative flex flex-col items-center">
            <div class="w-8 h-8 rounded-xl bg-sky-500 border-2 border-white flex items-center justify-center text-base shadow-md shadow-sky-500/50 font-sans">
              {{ guesserPlayer?.avatar || '🦊' }}
            </div>
            <div class="bg-sky-950 text-sky-200 text-[9px] font-black px-1.5 py-0.5 rounded-full border border-sky-400/50 whitespace-nowrap mt-0.5 shadow flex items-center gap-0.5">
              <span>GUESSER</span>
              <span v-if="guesserPlayer?.id === myPlayerId" class="text-yellow-300 font-bold">(YOU)</span>
            </div>

            <!-- Damage Callout text -->
            <div
              v-if="settlement && settlement.damageToGuesser > 0"
              class="absolute -top-11 text-rose-300 font-black text-xs animate-bounce drop-shadow-[0_2px_4px_rgba(0,0,0,0.8)] whitespace-nowrap bg-rose-950/95 border border-rose-400 px-2 py-0.5 rounded-lg shadow-xl flex items-center gap-0.5 z-40"
            >
              💥 -{{ settlement.damageToGuesser }} HP!
            </div>
          </div>

          <!-- Dropper Avatar -->
          <div class="relative flex flex-col items-center">
            <div class="w-8 h-8 rounded-xl bg-rose-600 border-2 border-white flex items-center justify-center text-base shadow-md shadow-rose-500/50 font-sans">
              {{ dropperPlayer?.avatar || '🐱' }}
            </div>
            <div class="bg-rose-950 text-rose-200 text-[9px] font-black px-1.5 py-0.5 rounded-full border border-rose-400/50 whitespace-nowrap mt-0.5 shadow flex items-center gap-0.5">
              <span>DROPPER</span>
              <span v-if="dropperPlayer?.id === myPlayerId" class="text-yellow-300 font-bold">(YOU)</span>
            </div>

            <!-- Damage Callout text -->
            <div
              v-if="settlement && settlement.damageToDropper > 0"
              class="absolute -top-11 text-rose-300 font-black text-xs animate-bounce drop-shadow-[0_2px_4px_rgba(0,0,0,0.8)] whitespace-nowrap bg-rose-950/95 border border-rose-400 px-2 py-0.5 rounded-lg shadow-xl flex items-center gap-0.5 z-40"
            >
              💥 -{{ settlement.damageToDropper }} HP!
            </div>
          </div>
        </div>
      </div>

      <!-- Action Buttons directly inside TrackBoard area -->
      <div class="w-full flex justify-center pt-2 border-t border-indigo-500/20">
        <DecisionControls :room="room" :my-player-id="myPlayerId" />
      </div>
    </div>

    <!-- Step Log / Info Footer -->
    <div class="p-3.5 rounded-2xl bg-indigo-950/70 border border-indigo-500/30 text-xs text-indigo-200 flex items-center justify-between">
      <div class="flex items-center gap-2">
        <Sparkles class="w-4 h-4 text-yellow-400" />
        <span class="text-indigo-300 font-bold">
          Handkerchief Status:
          <span
            :class="[
              'font-black ml-1',
              room.state === 'ROUND_SETTLEMENT' && (settlement?.handkerchiefPos !== null)
                ? 'text-rose-400'
                : 'text-yellow-300'
            ]"
          >
            {{ handkerchiefStatusText }}
          </span>
        </span>
      </div>
      <div class="text-[11px] text-indigo-300/80 font-mono font-bold hidden sm:block">
        If Node 10 is reached without dropping and Guesser skips, Dropper takes 10 HP damage.
      </div>
    </div>
  </div>
</template>
