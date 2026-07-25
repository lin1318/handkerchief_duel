<script setup lang="ts">
import { X, ShieldCheck, Eye, EyeOff, Flag, ArrowRight, Zap } from 'lucide-vue-next';

defineProps<{
  isOpen: boolean;
}>();

const emit = defineEmits(['close']);
</script>

<template>
  <div v-if="isOpen" class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-indigo-950/90 backdrop-blur-md">
    <div class="relative w-full max-w-2xl bg-indigo-900 border-4 border-indigo-500/30 rounded-[32px] shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
      <!-- Modal Header -->
      <div class="flex items-center justify-between px-6 py-4 border-b-2 border-indigo-500/20 bg-indigo-950">
        <div class="flex items-center gap-3">
          <div class="w-9 h-9 rounded-xl bg-yellow-400 text-indigo-950 flex items-center justify-center font-black">
            <ShieldCheck class="w-5 h-5" />
          </div>
          <h2 class="text-lg font-black uppercase text-white">Handkerchief Duel • Detailed Rules</h2>
        </div>
        <button
          @click="emit('close')"
          class="p-2 rounded-xl text-indigo-300 hover:text-white hover:bg-indigo-800 transition-colors"
        >
          <X class="w-5 h-5" />
        </button>
      </div>

      <!-- Modal Body -->
      <div class="p-6 overflow-y-auto space-y-6 text-sm text-indigo-100">
        <!-- Overview -->
        <div class="bg-indigo-950/80 border-2 border-indigo-500/30 rounded-2xl p-4 space-y-2">
          <h3 class="font-black text-yellow-400 flex items-center gap-2 uppercase tracking-wider">
            <Zap class="w-4 h-4 text-yellow-400" /> CORE CONCEPT
          </h3>
          <p class="leading-relaxed font-bold">
            Two players move synchronously on a 10-node number line (Nodes 1 to 10). One acts as the <span class="text-rose-400 font-black">【Dropper】</span> and the other as the <span class="text-sky-300 font-black">【Guesser】</span>. Each step, both players advance forward by 1 node.
          </p>
        </div>

        <!-- Role Decision & Flow -->
        <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
          <!-- Dropper -->
          <div class="bg-rose-950/40 border-2 border-rose-500/40 rounded-2xl p-4 space-y-2">
            <div class="flex items-center gap-2 text-rose-300 font-black uppercase">
              <Flag class="w-4 h-4" /> Dropper Role
            </div>
            <ul class="list-disc list-inside space-y-1 text-xs text-indigo-100 font-bold leading-relaxed">
              <li>Before dropping, choose <span class="text-white font-black">Drop Handkerchief</span> or <span class="text-white font-black">Skip (Don't Drop)</span> at each node.</li>
              <li>Once dropped, you cannot drop again for the rest of the round.</li>
              <li><span class="text-yellow-400 font-black">Mandatory Rule:</span> If Node 10 is reached without dropping, you are forced to drop at Node 10.</li>
            </ul>
          </div>

          <!-- Guesser -->
          <div class="bg-sky-950/40 border-2 border-sky-500/40 rounded-2xl p-4 space-y-2">
            <div class="flex items-center gap-2 text-sky-300 font-black uppercase">
              <Eye class="w-4 h-4" /> Guesser Role
            </div>
            <ul class="list-disc list-inside space-y-1 text-xs text-indigo-100 font-bold leading-relaxed">
              <li>At each node, choose <span class="text-white font-black">Open Eyes</span> or <span class="text-white font-black">Skip</span>.</li>
              <li>Choose <span class="text-yellow-300">【Skip】</span>: Both players advance to the next node.</li>
              <li>Choose <span class="text-sky-300">【Open Eyes】</span>: Triggers immediate resolution and ends the current round.</li>
            </ul>
          </div>
        </div>

        <!-- Settlement Rules -->
        <div class="space-y-3">
          <h3 class="font-black text-white flex items-center gap-2 text-base border-b-2 border-indigo-500/20 pb-2 uppercase tracking-wider">
            ⚖️ SETTLEMENT FORMULAS
          </h3>

          <!-- Rule 1 -->
          <div class="p-3 bg-indigo-950/80 border-l-4 border-emerald-400 rounded-r-2xl space-y-1">
            <div class="text-emerald-300 font-black text-xs flex items-center gap-1.5 uppercase">
              <span>Rule 1: Caught in the Act</span>
              <span class="bg-emerald-500 text-indigo-950 px-2 py-0.5 rounded font-black text-[10px]">Dropper -10 HP</span>
            </div>
            <p class="text-xs text-indigo-100 font-bold">
              If the Dropper dropped at the <span class="text-white font-black">current node</span> and the Guesser opens eyes:
              <span class="text-emerald-300 font-black">Dropper loses 10 HP!</span>
            </p>
          </div>

          <!-- Rule 2 -->
          <div class="p-3 bg-indigo-950/80 border-l-4 border-yellow-400 rounded-r-2xl space-y-1">
            <div class="text-yellow-400 font-black text-xs flex items-center gap-1.5 uppercase">
              <span>Rule 2: Late Eye Opening</span>
              <span class="bg-yellow-400 text-indigo-950 px-2 py-0.5 rounded font-black text-[10px]">Guesser -|X - Y| HP</span>
            </div>
            <p class="text-xs text-indigo-100 font-bold">
              If the Dropper dropped at an <span class="text-white font-black">earlier node Y</span>, and the Guesser opens eyes at current node X:
              Guesser loses <span class="text-yellow-300 font-black">distance gap |X - Y| HP</span> as damage.
            </p>
          </div>

          <!-- Rule 3 -->
          <div class="p-3 bg-indigo-950/80 border-l-4 border-rose-500 rounded-r-2xl space-y-1">
            <div class="text-rose-300 font-black text-xs flex items-center gap-1.5 uppercase">
              <span>Rule 3: False Alarm (Bluffed)</span>
              <span class="bg-rose-500 text-white px-2 py-0.5 rounded font-black text-[10px]">Guesser -10 HP</span>
            </div>
            <p class="text-xs text-indigo-100 font-bold">
              If the Dropper <span class="text-white font-black">has not dropped anywhere</span>, and the Guesser opens eyes:
              <span class="text-rose-300 font-black">Guesser loses 10 HP!</span>
            </p>
          </div>
        </div>

        <!-- Strategy Matrix -->
        <div class="bg-indigo-950/80 border-2 border-indigo-500/30 rounded-2xl p-4 space-y-2">
          <h4 class="font-black text-yellow-400 text-xs uppercase tracking-wider">💡 STRATEGY TIP</h4>
          <p class="text-xs text-indigo-200 font-bold leading-relaxed">
            If the Dropper drops early (e.g. Node 2), and the Guesser waits until Node 8 to open eyes, the Guesser takes <span class="text-yellow-300 font-black">|8 - 2| = 6 HP damage</span>! But dropping too early risks getting caught immediately at Node 2 for -10 HP. Balancing risk and bluffing is the key to victory!
          </p>
        </div>
      </div>

      <!-- Footer -->
      <div class="p-4 border-t-2 border-indigo-500/20 bg-indigo-950 text-right">
        <button
          @click="emit('close')"
          class="px-6 py-3 rounded-xl bg-yellow-400 hover:bg-white text-indigo-950 font-black text-xs transition-all shadow-lg border-b-4 border-yellow-600 uppercase tracking-wider"
        >
          I UNDERSTAND, LET'S PLAY!
        </button>
      </div>
    </div>
  </div>
</template>
