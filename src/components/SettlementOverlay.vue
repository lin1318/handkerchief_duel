<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import { RoomState } from '../types';
import { socketService } from '../services/socket';
import { ShieldAlert, ArrowRight, Trophy } from 'lucide-vue-next';

const props = defineProps<{
  room: RoomState;
  myPlayerId: string;
}>();

const settlement = computed(() => props.room.lastStepResult?.settlement);
const isVisible = ref(false);
let timer: ReturnType<typeof setTimeout> | null = null;

const guesserPlayer = computed(() => props.room.players[props.room.guesserId]);
const dropperPlayer = computed(() => props.room.players[props.room.dropperId]);

const isMatchOver = computed(() => {
  return (guesserPlayer.value && guesserPlayer.value.hp <= 0) || (dropperPlayer.value && dropperPlayer.value.hp <= 0);
});

const damageTargetText = computed(() => {
  if (!settlement.value) return '';
  if (settlement.value.damageToGuesser > 0) {
    const name = guesserPlayer.value?.name || 'Guesser';
    const isMe = guesserPlayer.value?.id === props.myPlayerId;
    return `💥 ${name}${isMe ? ' (YOU)' : ''} took -${settlement.value.damageToGuesser} HP Damage!`;
  }
  if (settlement.value.damageToDropper > 0) {
    const name = dropperPlayer.value?.name || 'Dropper';
    const isMe = dropperPlayer.value?.id === props.myPlayerId;
    return `💥 ${name}${isMe ? ' (YOU)' : ''} took -${settlement.value.damageToDropper} HP Damage!`;
  }
  return '🛡️ No damage taken this round!';
});

watch(
  () => [props.room.state, props.room.currentRound, props.room.currentStep],
  () => {
    if (timer) {
      clearTimeout(timer);
      timer = null;
    }

    if (props.room.state === 'ROUND_SETTLEMENT' && settlement.value) {
      // 1.6 second pause/delay so player can view the track board reveal first
      timer = setTimeout(() => {
        isVisible.value = true;
      }, 1600);
    } else {
      isVisible.value = false;
    }
  },
  { immediate: true }
);

function handleNextRound() {
  isVisible.value = false;
  socketService.startNextRound(props.room.id);
}
</script>

<template>
  <div v-if="isVisible && room.state === 'ROUND_SETTLEMENT' && settlement" class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-indigo-950/90 backdrop-blur-md animate-in fade-in duration-300">
    <div class="relative w-full max-w-lg bg-indigo-900 border-4 border-yellow-400/80 rounded-[36px] p-6 sm:p-8 shadow-2xl space-y-6 text-center animate-in zoom-in-95 duration-300">
      <div class="w-20 h-20 rounded-3xl bg-yellow-400 text-indigo-950 flex items-center justify-center mx-auto shadow-[0_0_20px_rgba(250,204,21,0.5)]">
        <ShieldAlert class="w-10 h-10" />
      </div>

      <div class="space-y-2">
        <div class="text-xs font-black text-yellow-400 uppercase tracking-widest font-mono">
          ROUND {{ room.currentRound }} SETTLEMENT
        </div>
        <h2 class="text-3xl font-black text-white uppercase">
          {{ settlement.ruleApplied === 'CAUGHT_IN_ACT' ? 'CAUGHT IN THE ACT!' : settlement.ruleApplied === 'GUESSER_LATE' ? 'LATE EYE OPEN!' : 'FALSE ALARM (BLUFFED)!' }}
        </h2>
        <p class="text-sm font-bold text-indigo-200 leading-relaxed px-2">
          {{ settlement.description }}
        </p>

        <!-- Clear Damage Outcome Banner -->
        <div class="mt-3 p-3 rounded-2xl bg-rose-950/80 border-2 border-rose-500/60 text-rose-200 font-black text-sm shadow-md">
          {{ damageTargetText }}
        </div>
      </div>

      <!-- Damage Math Detail Box -->
      <div class="p-4 bg-indigo-950/80 rounded-2xl border-2 border-indigo-500/40 space-y-2 text-xs">
        <div class="flex items-center justify-around font-black text-indigo-100">
          <div>
            <div class="text-indigo-400 text-[11px] uppercase">HANDKERCHIEF POS</div>
            <div class="text-yellow-400 text-base font-mono font-black">{{ settlement.handkerchiefPos ?? 'Not Dropped' }}</div>
          </div>
          <div class="text-indigo-500 text-lg">➔</div>
          <div>
            <div class="text-indigo-400 text-[11px] uppercase">EYE OPEN POS</div>
            <div class="text-sky-300 text-base font-mono font-black">{{ settlement.eyeOpenPos }}</div>
          </div>
          <div class="text-indigo-500 text-lg">➔</div>
          <div>
            <div class="text-indigo-400 text-[11px] uppercase">DISTANCE GAP</div>
            <div class="text-rose-400 text-base font-mono font-black">{{ settlement.distance }}</div>
          </div>
        </div>
      </div>

      <!-- Button Actions -->
      <div class="pt-2">
        <button
          @click="handleNextRound"
          :class="[
            'w-full py-4 rounded-2xl font-black text-base transition-all shadow-xl border-b-4 active:translate-y-1 flex items-center justify-center gap-2 group uppercase tracking-wider',
            isMatchOver
              ? 'bg-amber-400 hover:bg-yellow-300 text-indigo-950 border-amber-600'
              : 'bg-yellow-400 hover:bg-white text-indigo-950 border-yellow-600'
          ]"
        >
          <Trophy v-if="isMatchOver" class="w-5 h-5 text-indigo-950 animate-bounce" />
          <span>{{ isMatchOver ? 'VIEW MATCH RESULTS' : 'NEXT ROUND (SWAP ROLES)' }}</span>
          <ArrowRight class="w-5 h-5 group-hover:translate-x-1 transition-transform" />
        </button>
      </div>
    </div>
  </div>
</template>
