<template>
  <div class="role-selection" v-if="!store.connected && !store.loading">
    <h2>🎭 选择你的角色</h2>
    <p class="subtitle">你想扮演哪个角色？</p>

    <div class="role-cards">
      <div
        v-for="role in availableRoles"
        :key="role.name"
        class="role-card"
        :class="{ selected: selectedRole === role.name }"
        @click="selectedRole = role.name"
      >
        <div class="role-icon">{{ role.icon }}</div>
        <div class="role-name">{{ role.name }}</div>
        <div class="role-desc">{{ role.desc }}</div>
      </div>
    </div>

    <div class="player-name-input">
      <label>你的名字：</label>
      <input 
        v-model="playerName" 
        placeholder="输入你的名字"
        maxlength="10"
      />
    </div>

    <button 
      class="start-btn"
      :disabled="!selectedRole || !playerName.trim()"
      @click="startWithRole"
    >
      🎮 开始游戏（你扮演{{ selectedRole }}）
    </button>

    <div class="or-divider">— 或者 —</div>

    <button class="auto-btn" @click="startAuto">
      🤖 纯AI对局（观战模式）
    </button>
  </div>
</template>

<script setup lang="ts">
import { useGameStore } from '~/stores/gameStore'
import { useSSE } from '~/composables/useSSE'

const store = useGameStore()
const { connect } = useSSE()

const selectedRole = ref<string>('')
const playerName = ref('')

const availableRoles = [
  { name: '村民', icon: '👤', desc: '没有特殊能力，靠推理找出狼人' },
  { name: '狼人', icon: '🐺', desc: '夜晚杀戮，白天伪装好人' },
  { name: '预言家', icon: '🔮', desc: '每晚查验一人身份' },
  { name: '女巫', icon: '🧙', desc: '解药救人、毒药杀人' },
  { name: '猎人', icon: '🔫', desc: '死亡时可开枪带走一人' }
]

async function startWithRole() {
  if (!selectedRole.value || !playerName.value.trim()) return
  
  await connect({
    action: 'start',
    playerCount: 6,
    humanRole: selectedRole.value,
    humanName: playerName.value.trim()
  })
}

async function startAuto() {
  await connect({
    action: 'start',
    playerCount: 6,
    humanRole: null
  })
}
</script>

<style scoped>
.role-selection {
  max-width: 800px;
  margin: 40px auto;
  padding: 30px;
  background: linear-gradient(135deg, #1a1a2e 0%, #16213e 100%);
  border-radius: 20px;
  color: white;
  text-align: center;
}

h2 {
  font-size: 28px;
  margin-bottom: 8px;
}

.subtitle {
  opacity: 0.7;
  margin-bottom: 30px;
}

.role-cards {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(140px, 1fr));
  gap: 16px;
  margin-bottom: 30px;
}

.role-card {
  background: rgba(255,255,255,0.05);
  border: 2px solid transparent;
  border-radius: 12px;
  padding: 20px 12px;
  cursor: pointer;
  transition: all 0.3s;
}

.role-card:hover {
  transform: translateY(-4px);
  background: rgba(255,255,255,0.1);
}

.role-card.selected {
  border-color: #7c4dff;
  background: rgba(124, 77, 255, 0.2);
  box-shadow: 0 4px 20px rgba(124, 77, 255, 0.3);
}

.role-icon {
  font-size: 40px;
  margin-bottom: 8px;
}

.role-name {
  font-size: 16px;
  font-weight: bold;
  margin-bottom: 6px;
}

.role-desc {
  font-size: 12px;
  opacity: 0.7;
  line-height: 1.4;
}

.player-name-input {
  margin-bottom: 24px;
}

.player-name-input label {
  font-size: 14px;
  margin-right: 8px;
}

.player-name-input input {
  padding: 8px 16px;
  border-radius: 8px;
  border: 1px solid rgba(255,255,255,0.2);
  background: rgba(255,255,255,0.05);
  color: white;
  font-size: 14px;
  width: 200px;
}

.player-name-input input:focus {
  outline: none;
  border-color: #7c4dff;
}

.start-btn {
  width: 100%;
  padding: 14px;
  font-size: 16px;
  font-weight: bold;
  border: none;
  border-radius: 10px;
  background: #7c4dff;
  color: white;
  cursor: pointer;
  transition: all 0.2s;
}

.start-btn:hover:not(:disabled) {
  background: #651fff;
  box-shadow: 0 4px 20px rgba(124, 77, 255, 0.4);
}

.start-btn:disabled {
  opacity: 0.4;
  cursor: not-allowed;
}

.or-divider {
  margin: 24px 0;
  opacity: 0.4;
  font-size: 14px;
}

.auto-btn {
  padding: 10px 24px;
  font-size: 14px;
  border: 1px solid rgba(255,255,255,0.2);
  border-radius: 8px;
  background: transparent;
  color: white;
  cursor: pointer;
}

.auto-btn:hover {
  background: rgba(255,255,255,0.05);
}
</style>