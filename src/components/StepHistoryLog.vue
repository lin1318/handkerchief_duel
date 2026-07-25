<script setup lang="ts">
import { ref } from 'vue';
import { RoomState } from '../types';
import { ScrollText, Cpu, ListCheck, Activity } from 'lucide-vue-next';

const props = defineProps<{
  room: RoomState;
  myPlayerId?: string;
}>();

const activeTab = ref<'logs' | 'matrix' | 'fsm'>('logs');
</script>

<template>
  <div class="bg-indigo-900 border-4 border-indigo-500/20 rounded-[32px] p-6 shadow-2xl space-y-4">
    <!-- Tab Controls -->
    <div class="flex items-center justify-between border-b-2 border-indigo-500/20 pb-3">
      <div class="flex items-center gap-2">
        <button
          @click="activeTab = 'logs'"
          :class="[
            'px-3.5 py-1.5 rounded-full text-xs font-black uppercase transition-all flex items-center gap-1.5',
            activeTab === 'logs'
              ? 'bg-yellow-400 text-indigo-950 shadow-md'
              : 'text-indigo-200 hover:bg-indigo-800'
          ]"
        >
          <ScrollText class="w-3.5 h-3.5" />
          <span>Realtime Battle Logs</span>
        </button>

        <button
          @click="activeTab = 'matrix'"
          :class="[
            'px-3.5 py-1.5 rounded-full text-xs font-black uppercase transition-all flex items-center gap-1.5',
            activeTab === 'matrix'
              ? 'bg-yellow-400 text-indigo-950 shadow-md'
              : 'text-indigo-200 hover:bg-indigo-800'
          ]"
        >
          <ListCheck class="w-3.5 h-3.5" />
          <span>Step Matrix</span>
        </button>

        <button
          @click="activeTab = 'fsm'"
          :class="[
            'px-3.5 py-1.5 rounded-full text-xs font-black uppercase transition-all flex items-center gap-1.5',
            activeTab === 'fsm'
              ? 'bg-yellow-400 text-indigo-950 shadow-md'
              : 'text-indigo-200 hover:bg-indigo-800'
          ]"
        >
          <Cpu class="w-3.5 h-3.5" />
          <span>FSM State Machine</span>
        </button>
      </div>

      <div class="text-xs text-indigo-300 font-mono font-bold hidden sm:block">
        ROOM: #{{ room.id }}
      </div>
    </div>

    <!-- Tab 1: Realtime Log Stream -->
    <div v-if="activeTab === 'logs'" class="h-48 overflow-y-auto space-y-2 pr-2 font-mono text-xs">
      <div
        v-for="log in room.logs"
        :key="log.id"
        :class="[
          'p-2.5 rounded-xl border flex items-start gap-2.5 transition-all font-bold',
          log.type === 'damage'
            ? 'bg-rose-900/40 border-rose-500/50 text-rose-200'
            : log.type === 'system'
            ? 'bg-yellow-400/20 border-yellow-400/40 text-yellow-200'
            : log.type === 'action'
            ? 'bg-indigo-950/80 border-indigo-500/40 text-indigo-100'
            : 'bg-indigo-950/50 border-indigo-500/20 text-indigo-300'
        ]"
      >
        <span class="text-[10px] text-indigo-400 shrink-0 select-none pt-0.5 font-mono">[{{ log.time }}]</span>
        <span class="leading-relaxed">{{ typeof log.text === 'object' ? JSON.stringify(log.text) : log.text }}</span>
      </div>
    </div>

    <!-- Tab 2: Node Matrix -->
    <div v-else-if="activeTab === 'matrix'" class="overflow-x-auto bg-indigo-950/80 rounded-2xl border border-indigo-500/30 p-2">
      <table class="w-full text-left text-xs border-collapse">
        <thead>
          <tr class="border-b-2 border-indigo-500/30 text-indigo-300 bg-indigo-900/40 font-black uppercase">
            <th class="p-2.5">NODE</th>
            <th class="p-2.5">DROPPER ACTION</th>
            <th class="p-2.5">GUESSER ACTION</th>
            <th class="p-2.5">HANDKERCHIEF POS</th>
            <th class="p-2.5">SETTLEMENT OUTCOME</th>
          </tr>
        </thead>
        <tbody class="divide-y divide-indigo-500/20 font-bold">
          <tr v-for="res in room.stepHistory" :key="res.stepNumber" class="hover:bg-indigo-900/40 font-mono">
            <td class="p-2.5 font-black text-yellow-400">Node {{ res.stepNumber }}</td>
            <td class="p-2.5">
              <span v-if="room.state === 'ROUND_SETTLEMENT' || room.players[myPlayerId]?.role === 'DROPPER'" :class="res.dropperAction === 'DROP' ? 'text-rose-400 font-black' : 'text-indigo-300'">
                {{ res.dropperAction === 'DROP' ? '🧣 DROPPED' : 'SKIP (NO DROP)' }}
              </span>
              <span v-else class="text-indigo-400/80 italic font-normal">
                🔒 Hidden (Eyes Closed)
              </span>
            </td>
            <td class="p-2.5">
              <span :class="res.guesserAction === 'OPEN_EYES' ? 'text-sky-300 font-black' : 'text-indigo-300'">
                {{ res.guesserAction === 'OPEN_EYES' ? '👁️ OPEN EYES' : 'SKIP' }}
              </span>
            </td>
            <td class="p-2.5 text-indigo-200">
              <span v-if="room.state === 'ROUND_SETTLEMENT' || room.players[myPlayerId]?.role === 'DROPPER'">
                {{ res.handkerchiefPosAtEnd !== null ? `Node ${res.handkerchiefPosAtEnd}` : 'Not Dropped' }}
              </span>
              <span v-else class="text-indigo-400/80 italic font-normal">
                🔒 Hidden
              </span>
            </td>
            <td class="p-2.5">
              <span v-if="res.settlement" class="text-rose-300 font-black">
                {{ res.settlement.ruleApplied }} (Damage: Guesser {{ res.settlement.damageToGuesser }} / Dropper {{ res.settlement.damageToDropper }})
              </span>
              <span v-else class="text-indigo-400">Continuous Move</span>
            </td>
          </tr>
        </tbody>
      </table>
    </div>

    <!-- Tab 3: State Machine Visualization -->
    <div v-else-if="activeTab === 'fsm'" class="p-4 bg-indigo-950/80 rounded-2xl border border-indigo-500/30 space-y-4">
      <div class="text-xs font-black text-yellow-400 uppercase tracking-wider flex items-center justify-between">
        <span>FINITE STATE MACHINE (FSM) TRACKER:</span>
        <span class="font-mono text-emerald-400 bg-emerald-950 px-2 py-0.5 rounded border border-emerald-500/40">
          CURRENT: {{ room.fsmState || room.state }}
        </span>
      </div>

      <div class="grid grid-cols-2 sm:grid-cols-3 gap-2.5 text-xs">
        <!-- 1. WaitingForPlayers -->
        <div
          :class="[
            'p-3 rounded-2xl border-2 flex flex-col gap-1 items-center justify-center text-center font-black transition-all',
            (room.fsmState === 'WaitingForPlayers' || room.state === 'WAITING_FOR_PLAYER' || room.state === 'LOBBY')
              ? 'bg-yellow-400 border-yellow-300 text-indigo-950 shadow-lg ring-4 ring-yellow-400/30 animate-pulse'
              : 'bg-indigo-900/60 border-indigo-500/30 text-indigo-300'
          ]"
        >
          <span class="text-[10px] opacity-70 font-mono">STATE 1</span>
          <span>WaitingForPlayers</span>
          <span class="text-[10px] font-normal opacity-80">Lobby & Opponent Join</span>
        </div>

        <!-- 2. Player1Turn / Player2Turn -->
        <div
          :class="[
            'p-3 rounded-2xl border-2 flex flex-col gap-1 items-center justify-center text-center font-black transition-all',
            (room.state === 'ROUND_START')
              ? 'bg-yellow-400 border-yellow-300 text-indigo-950 shadow-lg ring-4 ring-yellow-400/30 animate-pulse'
              : 'bg-indigo-900/60 border-indigo-500/30 text-indigo-300'
          ]"
        >
          <span class="text-[10px] opacity-70 font-mono">STATE 2 & 3</span>
          <span>Player1Turn / Player2Turn</span>
          <span class="text-[10px] font-normal opacity-80">Role Swap & Init Round</span>
        </div>

        <!-- 3. Dropping -->
        <div
          :class="[
            'p-3 rounded-2xl border-2 flex flex-col gap-1 items-center justify-center text-center font-black transition-all',
            (room.fsmState === 'Dropping' || (room.state === 'WAITING_FOR_DECISIONS' && !room.currentStepDecisions.dropperAction))
              ? 'bg-yellow-400 border-yellow-300 text-indigo-950 shadow-lg ring-4 ring-yellow-400/30 animate-pulse'
              : 'bg-indigo-900/60 border-indigo-500/30 text-indigo-300'
          ]"
        >
          <span class="text-[10px] opacity-70 font-mono">STATE 4</span>
          <span>Dropping</span>
          <span class="text-[10px] font-normal opacity-80">Hider Move / Drop / Force Node 10</span>
        </div>

        <!-- 4. Guessing -->
        <div
          :class="[
            'p-3 rounded-2xl border-2 flex flex-col gap-1 items-center justify-center text-center font-black transition-all',
            (room.fsmState === 'Guessing' || (room.state === 'WAITING_FOR_DECISIONS' && !room.currentStepDecisions.guesserAction))
              ? 'bg-yellow-400 border-yellow-300 text-indigo-950 shadow-lg ring-4 ring-yellow-400/30 animate-pulse'
              : 'bg-indigo-900/60 border-indigo-500/30 text-indigo-300'
          ]"
        >
          <span class="text-[10px] opacity-70 font-mono">STATE 5</span>
          <span>Guessing</span>
          <span class="text-[10px] font-normal opacity-80">Guesser Open Eyes or Skip</span>
        </div>

        <!-- 5. RoundSettlement -->
        <div
          :class="[
            'p-3 rounded-2xl border-2 flex flex-col gap-1 items-center justify-center text-center font-black transition-all',
            (room.fsmState === 'RoundSettlement' || room.state === 'ROUND_SETTLEMENT')
              ? 'bg-yellow-400 border-yellow-300 text-indigo-950 shadow-lg'
              : 'bg-indigo-900/60 border-indigo-500/30 text-indigo-300'
          ]"
        >
          <span class="text-[10px] opacity-70 font-mono">STATE 6</span>
          <span>RoundSettlement</span>
          <span class="text-[10px] font-normal opacity-80">Damage Matrix Calculation</span>
        </div>

        <!-- 6. GameOver -->
        <div
          :class="[
            'p-3 rounded-2xl border-2 flex flex-col gap-1 items-center justify-center text-center font-black transition-all',
            (room.fsmState === 'GameOver' || room.state === 'GAME_OVER')
              ? 'bg-rose-600 border-rose-500 text-white shadow-lg'
              : 'bg-indigo-900/60 border-indigo-500/30 text-indigo-300'
          ]"
        >
          <span class="text-[10px] opacity-70 font-mono">STATE 7</span>
          <span>GameOver</span>
          <span class="text-[10px] font-normal opacity-80">Victory & Reset</span>
        </div>
      </div>
    </div>
  </div>
</template>
