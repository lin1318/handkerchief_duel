<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import { PlayerInfo, PlayerRole } from '../types';
import { Heart, Bot, CheckCircle, Clock } from 'lucide-vue-next';

const props = defineProps<{
  player: PlayerInfo;
  isMe: boolean;
  isTurnSubmitted?: boolean;
  role: PlayerRole;
}>();

const recentDamage = ref<number | null>(null);
const isFlashing = ref(false);

watch(() => [props.player.id, props.player.hp], ([newId, newHp], [oldId, oldHp]) => {
  if (oldId === newId && oldHp !== undefined && (newHp as number) < (oldHp as number)) {
    const loss = (oldHp as number) - (newHp as number);
    recentDamage.value = loss;
    isFlashing.value = true;
    setTimeout(() => {
      isFlashing.value = false;
    }, 800);
    setTimeout(() => {
      recentDamage.value = null;
    }, 2500);
  }
});

const hpPercent = computed(() => {
  return Math.max(0, Math.min(100, (props.player.hp / props.player.maxHp) * 100));
});
</script>

<template>
  <div
    :class="[
      'relative p-3 sm:p-3.5 rounded-2xl shadow-lg flex flex-col justify-between gap-2 border-b-4 transition-all text-white overflow-visible',
      role === 'DROPPER' ? 'bg-rose-600 border-rose-800' : 'bg-sky-500 border-sky-700',
      isFlashing ? 'ring-4 ring-rose-400 bg-rose-700 animate-pulse' : ''
    ]"
  >
    <!-- Floating Damage Pop-up -->
    <div
      v-if="recentDamage !== null"
      class="absolute -top-3 right-3 bg-rose-950 text-rose-300 font-mono font-black text-xs px-2.5 py-1 rounded-full border border-rose-400 shadow-xl animate-bounce z-20"
    >
      💥 -{{ recentDamage }} HP
    </div>

    <!-- Header Badge -->
    <div class="flex items-center justify-between">
      <div class="flex items-center gap-1.5">
        <span
          :class="[
            'px-2.5 py-0.5 rounded-md text-[11px] font-black uppercase tracking-wider text-white shadow-sm',
            role === 'DROPPER'
              ? 'bg-rose-900/40'
              : 'bg-sky-900/40'
          ]"
        >
          {{ role === 'DROPPER' ? 'DROPPER' : 'GUESSER' }}
        </span>
        <span v-if="isMe" class="px-2 py-0.5 rounded-full text-[10px] font-black uppercase bg-yellow-400 text-indigo-950 shadow">
          YOU
        </span>
      </div>

      <!-- Decision State Badge -->
      <div v-if="isTurnSubmitted" class="flex items-center gap-1 text-white text-[11px] font-black bg-emerald-950/40 px-2.5 py-0.5 rounded-full border border-emerald-400/30">
        <CheckCircle class="w-3.5 h-3.5 text-emerald-300" />
        <span>Action Ready</span>
      </div>
      <div v-else class="flex items-center gap-1 text-yellow-200 text-[11px] font-black bg-black/30 px-2.5 py-0.5 rounded-full border border-yellow-400/30 animate-pulse">
        <Clock class="w-3.5 h-3.5 text-yellow-300" />
        <span>Thinking...</span>
      </div>
    </div>

    <!-- Player Profile -->
    <div class="flex items-center gap-2.5">
      <div class="w-9 h-9 rounded-xl bg-white/20 border border-white/40 flex items-center justify-center text-xl shadow-inner relative shrink-0">
        <span>{{ player.avatar }}</span>

        <span v-if="player.isAi" class="absolute -bottom-1 -right-1 bg-yellow-400 text-indigo-950 rounded-full p-0.5 shadow-md">
          <Bot class="w-3 h-3" />
        </span>
      </div>

      <div class="flex-1 min-w-0">
        <div class="font-black text-white text-base truncate flex items-center gap-1">
          <span>{{ player.name }}</span>
        </div>
        <div class="text-[11px] text-white/90 flex items-center gap-1 mt-0.5 font-bold">
          <Heart class="w-3 h-3 text-white fill-white" />
          <span class="font-mono text-xs font-black text-white">{{ player.hp }}</span>
          <span class="text-white/70">/ {{ player.maxHp }} HP</span>
        </div>
      </div>
    </div>

    <!-- HP Progress Bar -->
    <div class="space-y-0.5">
      <div :class="['w-full h-2.5 rounded-full p-0.5 shadow-inner', role === 'DROPPER' ? 'bg-rose-900' : 'bg-sky-900']">
        <div
          class="bg-white h-full rounded-full transition-all duration-500 shadow"
          :style="{ width: `${hpPercent}%` }"
        ></div>
      </div>
    </div>
  </div>
</template>
