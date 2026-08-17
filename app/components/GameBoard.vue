<template>
  <div class="game-board" v-if="store.gameState">
    <!-- 阶段指示器 -->
    <div class="phase-indicator" :class="phaseClass">
      <span class="phase-icon">{{ phaseIcon }}</span>
      <span class="phase-text">{{ phaseText }}</span>
      <span class="round-text">第 {{ store.gameState.round }} 轮</span>
    </div>

    <!-- 玩家列表 -->
    <div class="players-grid">
      <div 
        v-for="player in store.gameState.players" 
        :key="player.id"
        class="player-card"
        :class="{
          'is-dead': !player.alive,
          'is-wolf': player.role === '狼人' && player.alive,
          'is-you': player.isHuman,
          'is-victim': player.id === store.gameState.killedTonight
        }"
      >
        <!-- 死亡遮罩 -->
        <div v-if="!player.alive" class="death-overlay">
          <span class="death-cross">💀</span>
        </div>

        <div class="player-avatar">
          {{ player.avatar }}
        </div>
        <div class="player-info">
          <div class="player-name">
            {{ player.name }}
            <span v-if="player.isHuman" class="you-badge">你</span>
          </div>
          <div class="player-role" v-if="player.alive">
            <span class="role-dot" :class="`dot-${player.role}`"></span>
            {{ player.role }}
          </div>
          <div class="player-role dead-role" v-else>
            {{ player.role }}
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { useGameStore } from '~/stores/gameStore'

const store = useGameStore()

const phaseIcon = computed(() => {
  const phase = store.gameState?.phase
  if (phase === 'night') return '🌙'
  if (phase === 'day') return '☀️'
  if (phase === 'vote') return '🗳️'
  return '🎮'
})

const phaseText = computed(() => {
  const phase = store.gameState?.phase
  if (phase === 'night') return '夜晚'
  if (phase === 'day') return '白天讨论'
  if (phase === 'vote') return '投票阶段'
  return '游戏中'
})

const phaseClass = computed(() => {
  const phase = store.gameState?.phase
  return `phase-${phase}`
})
</script>

<style scoped>
.game-board {
  padding: 16px;
  background: rgba(15, 15, 35, 0.6);
  border-radius: 16px;
  border: 1px solid rgba(255,255,255,0.05);
}

/* 阶段指示器 */
.phase-indicator {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 10px 16px;
  border-radius: 12px;
  margin-bottom: 16px;
  font-size: 14px;
  font-weight: bold;
  transition: all 0.5s ease;
  animation: phaseChange 0.6s ease;
}

@keyframes phaseChange {
  0% { transform: scale(0.95); opacity: 0.5; }
  50% { transform: scale(1.02); }
  100% { transform: scale(1); opacity: 1; }
}

.phase-night {
  background: linear-gradient(135deg, rgba(25, 25, 80, 0.8), rgba(10, 10, 50, 0.6));
  border: 1px solid rgba(63, 81, 181, 0.3);
  color: #9fa8da;
}

.phase-day {
  background: linear-gradient(135deg, rgba(80, 60, 20, 0.6), rgba(50, 40, 10, 0.4));
  border: 1px solid rgba(255, 193, 7, 0.3);
  color: #ffd740;
}

.phase-vote {
  background: linear-gradient(135deg, rgba(30, 60, 80, 0.6), rgba(20, 40, 60, 0.4));
  border: 1px solid rgba(33, 150, 243, 0.3);
  color: #64b5f6;
}

.phase-icon {
  font-size: 20px;
  animation: iconPulse 2s ease infinite;
}

@keyframes iconPulse {
  0%, 100% { transform: scale(1); }
  50% { transform: scale(1.15); }
}

.phase-text {
  flex: 1;
}

.round-text {
  font-size: 11px;
  opacity: 0.5;
}

/* 玩家网格 */
.players-grid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 10px;
}

.player-card {
  position: relative;
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 10px 12px;
  background: rgba(255,255,255,0.04);
  border-radius: 12px;
  border: 1px solid rgba(255,255,255,0.06);
  transition: all 0.3s ease;
}

.player-card:hover {
  background: rgba(255,255,255,0.07);
  transform: translateY(-1px);
}

/* 狼人高亮 */
.player-card.is-wolf {
  border-color: rgba(239, 83, 79, 0.3);
  background: rgba(183, 28, 28, 0.08);
}

/* 你是狼人时更明显 */
.player-card.is-wolf.is-you {
  border-color: rgba(239, 83, 79, 0.5);
  box-shadow: 0 0 12px rgba(239, 83, 79, 0.15);
}

/* 真人玩家 */
.player-card.is-you {
  border-color: rgba(124, 77, 255, 0.3);
  background: rgba(124, 77, 255, 0.06);
}

/* ★ 死亡动画 */
.player-card.is-dead {
  opacity: 0.35;
  filter: grayscale(0.8);
  animation: deathFade 1s ease;
}

@keyframes deathFade {
  0% { 
    opacity: 1; 
    transform: scale(1);
    background: rgba(183, 28, 28, 0.3);
  }
  30% {
    background: rgba(183, 28, 28, 0.5);
    transform: scale(1.05);
  }
  100% { 
    opacity: 0.35; 
    transform: scale(1);
    background: rgba(255,255,255,0.04);
  }
}

/* 本回合受害者闪烁 */
.player-card.is-victim:not(.is-dead) {
  animation: victimPulse 1s ease 3;
}

@keyframes victimPulse {
  0%, 100% { box-shadow: 0 0 0 rgba(239, 83, 79, 0); }
  50% { box-shadow: 0 0 20px rgba(239, 83, 79, 0.4); }
}

/* 死亡遮罩 */
.death-overlay {
  position: absolute;
  top: 0; left: 0; right: 0; bottom: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  background: rgba(0,0,0,0.3);
  border-radius: 12px;
  z-index: 1;
}

.death-cross {
  font-size: 24px;
  animation: skullDrop 0.5s ease;
}

@keyframes skullDrop {
  0% { transform: translateY(-20px) scale(0); opacity: 0; }
  60% { transform: translateY(2px) scale(1.2); opacity: 1; }
  100% { transform: translateY(0) scale(1); opacity: 1; }
}

.player-avatar {
  font-size: 28px;
  z-index: 0;
}

.player-info {
  flex: 1;
  z-index: 0;
}

.player-name {
  font-size: 13px;
  font-weight: bold;
  color: white;
  display: flex;
  align-items: center;
  gap: 4px;
}

.you-badge {
  font-size: 9px;
  background: #7c4dff;
  color: white;
  padding: 1px 5px;
  border-radius: 8px;
}

.player-role {
  font-size: 11px;
  color: rgba(255,255,255,0.5);
  display: flex;
  align-items: center;
  gap: 4px;
  margin-top: 2px;
}

.dead-role {
  text-decoration: line-through;
  opacity: 0.5;
}

.role-dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  display: inline-block;
}

.dot-村民 { background: #81c784; }
.dot-狼人 { background: #ef5350; }
.dot-预言家 { background: #64b5f6; }
.dot-女巫 { background: #ce93d8; }
.dot-猎人 { background: #ffb74d; }
</style>