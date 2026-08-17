<template>
  <div class="container">
    <h1>🕵️ 狼人杀 Agent 游戏</h1>
    
    <!-- 选角界面 -->
    <RoleSelection v-if="!store.gameState" />

    <div v-else>
      <div class="controls">
        <button @click="disconnect" v-if="store.connected" class="stop-btn">
          ⏹️ 停止
        </button>
        <div class="human-badge" v-if="store.gameState?.humanPlayerId">
          🧑 你扮演：{{ humanRoleName }}
        </div>
      </div>

      <div class="game-layout" v-if="store.gameState && store.gameState.phase !== 'ended'">
        <div class="board-section">
          <GameBoard />
        </div>
        
        <div class="log-section">
          <div class="log-tabs">
            <button :class="{ active: activeTab === 'logs' }" @click="activeTab = 'logs'">
              📝 日志
            </button>
            <button :class="{ active: activeTab === 'thoughts' }" @click="activeTab = 'thoughts'">
              🤔 思考
            </button>
          </div>
          
          <LogView v-if="activeTab === 'logs'" />
          
          <div v-else class="thoughts-panel">
            <div v-for="(t, i) in store.thoughts" :key="i" class="thought-entry">
              <strong>{{ t.playerName }}</strong>({{ t.role }}): {{ t.thought }}
            </div>
          </div>
        </div>
      </div>

      <GameResult v-if="store.gameState?.phase === 'ended'" />
    </div>

    <!-- ★ 真人操作面板 -->
    <HumanActionPanel />

    <!-- 语音控制 -->
    <SpeechControl />
  </div>
</template>

<script setup lang="ts">
import { useGameStore } from '~/stores/gameStore'
import { useSSE } from '~/composables/useSSE'
import RoleSelection from '~/components/RoleSelection.vue'
import GameBoard from '~/components/GameBoard.vue'
import LogView from '~/components/LogView.vue'
import GameResult from '~/components/GameResult.vue'
import HumanActionPanel from '~/components/HumanActionPanel.vue'
import SpeechControl from '~/components/SpeechControl.vue'

const store = useGameStore()
const { disconnect } = useSSE()
const activeTab = ref<'logs' | 'thoughts'>('logs')

const humanRoleName = computed(() => {
  const humanId = store.gameState?.humanPlayerId
  if (!humanId) return ''
  return store.gameState?.players.find(p => p.id === humanId)?.role || ''
})
</script>

<style scoped>
.container {
  max-width: 1200px;
  margin: 0 auto;
  padding: 20px;
  font-family: system-ui, sans-serif;
  background: #0f0f23;
  min-height: 100vh;
  color: white;
}

h1 {
  text-align: center;
  color: #fff;
  margin-bottom: 20px;
  font-size: 32px;
}

.controls {
  text-align: center;
  margin-bottom: 24px;
  display: flex;
  justify-content: center;
  align-items: center;
  gap: 16px;
}

.stop-btn {
  padding: 10px 24px;
  font-size: 14px;
  background: #f44336;
  color: white;
  border: none;
  border-radius: 8px;
  cursor: pointer;
}

.stop-btn:hover {
  background: #d32f2f;
}

.human-badge {
  background: rgba(124, 77, 255, 0.3);
  border: 1px solid #7c4dff;
  padding: 6px 16px;
  border-radius: 20px;
  font-size: 14px;
}

.game-layout {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 24px;
}

.board-section {
  min-height: 400px;
}

.log-section {
  min-height: 500px;
}

.log-tabs {
  display: flex;
  gap: 8px;
  margin-bottom: 12px;
}

.log-tabs button {
  padding: 8px 16px;
  font-size: 14px;
  background: rgba(255,255,255,0.1);
  color: white;
  border: none;
  border-radius: 6px;
  cursor: pointer;
}

.log-tabs button.active {
  background: rgba(255,255,255,0.2);
  border-bottom: 2px solid #4CAF50;
}

.thoughts-panel {
  height: 500px;
  overflow-y: auto;
  background: #1a1a2e;
  border-radius: 12px;
  padding: 16px;
}

.thought-entry {
  margin-bottom: 8px;
  padding: 8px;
  background: rgba(255,255,255,0.05);
  border-radius: 6px;
  font-size: 13px;
  line-height: 1.5;
}
</style>