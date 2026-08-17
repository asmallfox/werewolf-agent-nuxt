<template>
  <div class="game-result-overlay" v-if="store.gameState?.phase === 'ended'">
    <div class="game-result-modal">
      <div class="winner-section" :class="winnerClass">
        <div class="trophy">🏆</div>
        <h1>{{ winnerText }}</h1>
        <p class="subtitle">{{ subtitle }}</p>
      </div>

      <div class="players-section">
        <h3>📋 全体玩家身份揭晓</h3>
        <div class="player-list">
          <div
            v-for="player in sortedPlayers"
            :key="player.id"
            class="player-card"
            :class="{
              'is-wolf': player.role === '狼人',
              'is-dead': !player.alive,
              'is-you': player.isHuman,
            }"
          >
            <div class="player-id">{{ player.id }}号</div>
            <div class="player-name">
              {{ player.name }}
              <span v-if="player.isHuman" class="you-tag">(你)</span>
            </div>
            <div class="player-role">
              <span class="role-icon">{{ roleIcon(player.role) }}</span>
              {{ player.role }}
            </div>
            <div class="player-status">
              <span v-if="player.alive" class="alive">✅ 存活</span>
              <span v-else class="dead">💀 出局</span>
            </div>
          </div>
        </div>
      </div>

      <div class="stats-section">
        <h3>📊 游戏统计</h3>
        <div class="stats-grid">
          <div class="stat-item">
            <span class="stat-label">总轮数</span>
            <span class="stat-value">{{ store.gameState?.round || 0 }}</span>
          </div>
          <div class="stat-item">
            <span class="stat-label">存活玩家</span>
            <span class="stat-value">{{ aliveCount }}/{{ totalCount }}</span>
          </div>
          <div class="stat-item">
            <span class="stat-label">游戏时长</span>
            <span class="stat-value">{{ gameDuration }}</span>
          </div>
          <div class="stat-item">
            <span class="stat-label">MVP</span>
            <span class="stat-value">{{ mvpPlayer }}</span>
          </div>
        </div>
      </div>

      <div class="actions">
        <button class="btn-primary" @click="playAgain">🔄 再来一局</button>
        <button class="btn-secondary" @click="backToHome">🏠 返回首页</button>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { useGameStore } from "~/stores/gameStore";
import { useSSE } from "~/composables/useSSE";
import { useSpeech } from "~/composables/useSpeech";

const store = useGameStore();
const { disconnect } = useSSE();
const speech = useSpeech(); // ★ 新增：获取语音控制

const winnerText = computed(() => {
  const winner = store.gameState?.winner;
  if (winner === "狼人阵营") return "🐺 狼人阵营获胜！";
  if (winner === "好人阵营") return "👼 好人阵营获胜！";
  return `🏆 ${winner || "游戏结束"}`;
});

const subtitle = computed(() => {
  const winner = store.gameState?.winner;
  if (winner === "狼人阵营") {
    const wolves = store.gameState?.players.filter(
      (p) => p.role === "狼人" && p.alive
    );
    return `剩余 ${wolves?.length || 0} 名狼人存活`;
  }
  if (winner === "好人阵营") {
    const good = store.gameState?.players.filter(
      (p) => p.role !== "狼人" && p.alive
    );
    return `剩余 ${good?.length || 0} 名好人存活`;
  }
  return "";
});

const winnerClass = computed(() => {
  const winner = store.gameState?.winner;
  if (winner === "狼人阵营") return "wolf-win";
  if (winner === "好人阵营") return "good-win";
  return "";
});

const sortedPlayers = computed(() => {
  if (!store.gameState?.players) return [];
  return [...store.gameState.players].sort((a, b) => {
    if (a.alive !== b.alive) return a.alive ? -1 : 1;
    return a.id - b.id;
  });
});

const totalCount = computed(() => store.gameState?.players.length || 0);
const aliveCount = computed(
  () => store.gameState?.players.filter((p) => p.alive).length || 0
);

const gameDuration = computed(() => {
  return `约 ${(store.gameState?.round || 0) * 3} 分钟`;
});

const mvpPlayer = computed(() => {
  const alivePlayers = store.gameState?.players.filter((p) => p.alive) || [];
  const specialAlive = alivePlayers.filter(
    (p) => p.role !== "村民" && p.role !== "狼人"
  );
  if (specialAlive.length > 0) {
    return `${specialAlive[0].name} (${specialAlive[0].role})`;
  }
  const wolves = alivePlayers.filter((p) => p.role === "狼人");
  if (wolves.length > 0) {
    return `${wolves[0].name} (狼人)`;
  }
  return alivePlayers[0]?.name || "无";
});

function roleIcon(role: string): string {
  const icons: Record<string, string> = {
    村民: "👤",
    狼人: "🐺",
    预言家: "🔮",
    女巫: "🧙",
    猎人: "🏹",
  };
  return icons[role] || "❓";
}

function playAgain() {
  disconnect();
  speech.stopAll(); // ★ 停止语音
  store.reset();
  setTimeout(() => {
    window.location.reload();
  }, 100);
}

// ★ 关键修复：返回首页时停止所有语音
function backToHome() {
  disconnect();
  speech.stopAll(); // ★ 先停止语音，再重置状态
  store.reset();
  window.location.href = "/";
}
</script>

<style scoped>
.game-result-overlay {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(0, 0, 0, 0.75);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 9999;
  animation: fadeIn 0.3s ease;
}

@keyframes fadeIn {
  from {
    opacity: 0;
  }
  to {
    opacity: 1;
  }
}

.game-result-modal {
  width: 92%;
  max-width: 520px;
  max-height: 86vh;
  overflow-y: auto;
  background: linear-gradient(145deg, #1a1a2e 0%, #16213e 100%);
  border: 2px solid rgba(255, 215, 64, 0.3);
  border-radius: 28px;
  padding: 24px 26px;
  color: white;
  box-shadow: 0 20px 70px rgba(0, 0, 0, 0.7);
  animation: modalIn 0.4s ease-out;
}

@keyframes modalIn {
  from {
    transform: scale(0.85) translateY(20px);
    opacity: 0;
  }
  to {
    transform: scale(1) translateY(0);
    opacity: 1;
  }
}

.winner-section {
  text-align: center;
  padding: 16px 0 14px;
  border-radius: 16px;
  margin-bottom: 16px;
  animation: winnerGlow 2s ease infinite;
}

@keyframes winnerGlow {
  0%,
  100% {
    box-shadow: 0 0 20px rgba(255, 215, 64, 0.1);
  }
  50% {
    box-shadow: 0 0 40px rgba(255, 215, 64, 0.25);
  }
}

.winner-section.wolf-win {
  background: linear-gradient(
    135deg,
    rgba(139, 39, 38, 0.5),
    rgba(183, 56, 53, 0.3)
  );
  border: 1px solid rgba(239, 83, 79, 0.4);
}

.winner-section.good-win {
  background: linear-gradient(
    135deg,
    rgba(46, 125, 49, 0.4),
    rgba(102, 187, 106, 0.2)
  );
  border: 1px solid rgba(129, 198, 132, 0.4);
}

.trophy {
  font-size: 60px;
  margin-bottom: 4px;
  animation: bounce 1s infinite;
}

@keyframes bounce {
  0%,
  100% {
    transform: translateY(0);
  }
  50% {
    transform: translateY(-6px);
  }
}

.winner-section h1 {
  font-size: 22px;
  margin: 0 0 3px;
}

.subtitle {
  font-size: 12px;
  opacity: 0.6;
  margin: 0;
}

.players-section {
  margin-bottom: 14px;
}
.players-section h3 {
  font-size: 13px;
  margin: 0 0 8px;
  color: rgba(255, 255, 255, 0.6);
}

.player-list {
  display: flex;
  flex-direction: column;
  gap: 5px;
}

.player-card {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 7px 10px;
  background: rgba(255, 255, 255, 0.03);
  border-radius: 8px;
  border: 1px solid rgba(255, 255, 255, 0.05);
  font-size: 12px;
  transition: all 0.2s;
}

.player-card:hover {
  background: rgba(255, 255, 255, 0.06);
}

.player-card.is-wolf {
  border-left: 3px solid #ef5350;
}
.player-card.is-dead {
  opacity: 0.4;
}
.player-card.is-you {
  background: rgba(124, 77, 255, 0.1);
  border-color: rgba(124, 77, 255, 0.2);
}

.player-id {
  color: rgba(255, 255, 255, 0.3);
  min-width: 26px;
  font-size: 11px;
}
.player-name {
  flex: 1;
}
.you-tag {
  color: #7c4dff;
  font-size: 10px;
}
.player-role {
  font-size: 11px;
}
.role-icon {
  margin-right: 2px;
}
.alive {
  color: #81c784;
  font-size: 11px;
}
.dead {
  color: #ef9a9a;
  font-size: 11px;
}

.stats-section {
  margin-bottom: 16px;
}
.stats-section h3 {
  font-size: 13px;
  margin: 0 0 8px;
  color: rgba(255, 255, 255, 0.6);
}

.stats-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 6px;
}

.stat-item {
  background: rgba(255, 255, 255, 0.04);
  padding: 8px 10px;
  border-radius: 8px;
  display: flex;
  flex-direction: column;
  gap: 2px;
  transition: transform 0.2s;
}

.stat-item:hover {
  transform: scale(1.02);
}

.stat-label {
  font-size: 10px;
  color: rgba(255, 255, 255, 0.3);
}
.stat-value {
  font-size: 16px;
  font-weight: bold;
  color: #ffd740;
}

.actions {
  display: flex;
  gap: 10px;
}

.btn-primary,
.btn-secondary {
  flex: 1;
  padding: 11px;
  border-radius: 11px;
  border: none;
  font-size: 14px;
  font-weight: bold;
  cursor: pointer;
  transition: all 0.2s;
}

.btn-primary {
  background: linear-gradient(135deg, #4caf50, #388e3c);
  color: white;
}

.btn-primary:hover {
  background: linear-gradient(135deg, #45a049, #2e7d32);
  transform: translateY(-1px);
  box-shadow: 0 4px 16px rgba(76, 175, 80, 0.3);
}

.btn-secondary {
  background: rgba(255, 255, 255, 0.07);
  color: rgba(255, 255, 255, 0.6);
  border: 1px solid rgba(255, 255, 255, 0.1);
}

.btn-secondary:hover {
  background: rgba(255, 255, 255, 0.13);
  color: white;
}
</style>
