<template>
  <div class="log-view-container">
    <div class="log-header">
      <h3>📜 游戏日志</h3>
      <button class="clear-btn" @click="scrollToBottom">⬇ 最新</button>
    </div>

    <div class="log-list" ref="logListRef">
      <div
        v-for="log in store.logs"
        :key="log.id"
        class="log-entry"
        :class="[
          `log-type-${log.type}`,
          { 'is-system': log.type === 'system' },
          { 'is-speech': log.type === 'speech' },
          { 'is-action': log.type === 'action' },
          { 'is-vote': log.type === 'vote' },
          { 'is-death': log.type === 'death' },
          { 'is-thought': log.type === 'thought' },
        ]"
      >
        <!-- 系统消息 -->
        <div v-if="log.type === 'system'" class="system-message">
          {{ log.content }}
        </div>

        <!-- 发言（带发言人高亮） -->
        <div v-else-if="log.type === 'speech'" class="speech-message">
          <template v-if="hasSpeaker(log.content)">
            <span class="speaker-tag">{{ extractSpeaker(log.content) }}</span>
            <span class="speech-text">{{ extractMessage(log.content) }}</span>
          </template>
          <template v-else>
            <span class="speech-text">{{ log.content }}</span>
          </template>
        </div>

        <!-- 行动（带发言人高亮） -->
        <div v-else-if="log.type === 'action'" class="action-message">
          <template v-if="hasSpeaker(log.content)">
            <span class="speaker-tag">{{ extractSpeaker(log.content) }}</span>
            <span class="action-text">{{ extractMessage(log.content) }}</span>
          </template>
          <template v-else>
            {{ log.content }}
          </template>
        </div>

        <!-- 投票 -->
        <div v-else-if="log.type === 'vote'" class="vote-message">
          {{ log.content }}
        </div>

        <!-- 死亡 -->
        <div v-else-if="log.type === 'death'" class="death-message">
          <span class="death-icon">💀</span>
          {{ log.content }}
        </div>

        <!-- 思维 -->
        <div v-else-if="log.type === 'thought'" class="thought-message">
          💭 {{ log.content }}
        </div>

        <!-- 默认 -->
        <div v-else class="default-message">
          {{ log.content }}
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { useGameStore } from "~/stores/gameStore";

const store = useGameStore();
const logListRef = ref<HTMLElement | null>(null);

watch(
  () => store.logs.length,
  () => {
    nextTick(() => {
      if (logListRef.value) {
        logListRef.value.scrollTop = logListRef.value.scrollHeight;
      }
    });
  }
);

function scrollToBottom() {
  if (logListRef.value) {
    logListRef.value.scrollTop = logListRef.value.scrollHeight;
  }
}

// 判断内容是否包含发言人标记 【XXX】
function hasSpeaker(content: string): boolean {
  return content.startsWith("【") && content.includes("】");
}

// 提取发言人名称
function extractSpeaker(content: string): string {
  const match = content.match(/^【(.*?)】/);
  return match ? match[1] : "";
}

// 提取发言内容（去掉发言人标记）
function extractMessage(content: string): string {
  return content.replace(/^【.*?】/, "");
}
</script>

<style scoped>
.log-view-container {
  height: 440px;
  display: flex;
  flex-direction: column;
  background: #1a1a2e;
  border-radius: 12px;
  overflow: hidden;
}

.log-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 10px 14px;
  border-bottom: 1px solid rgba(255, 255, 255, 0.08);
}

.log-header h3 {
  margin: 0;
  font-size: 13px;
  color: rgba(255, 255, 255, 0.8);
}

.clear-btn {
  background: rgba(255, 255, 255, 0.08);
  border: none;
  color: rgba(255, 255, 255, 0.5);
  padding: 3px 8px;
  border-radius: 6px;
  cursor: pointer;
  font-size: 10px;
  transition: all 0.2s;
}

.clear-btn:hover {
  background: rgba(255, 255, 255, 0.15);
  color: white;
}

.log-list {
  flex: 1;
  overflow-y: auto;
  padding: 6px 10px;
  display: flex;
  flex-direction: column;
  gap: 3px;
}

.log-entry {
  padding: 5px 8px;
  border-radius: 6px;
  font-size: 12px;
  line-height: 1.5;
  animation: fadeIn 0.2s ease;
}

@keyframes fadeIn {
  from {
    opacity: 0;
    transform: translateY(4px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

/* 系统消息 */
.log-type-system {
  text-align: center;
  color: rgba(255, 193, 7, 0.85);
  font-weight: bold;
  font-size: 11px;
  background: rgba(255, 193, 7, 0.06);
}

/* 发言 - 带发言人高亮 */
.log-type-speech {
  background: rgba(255, 255, 255, 0.035);
  border-left: 2px solid rgba(128, 91, 246, 0.378);
}

.speaker-tag {
  color: #ffd740;
  font-weight: bold;
  margin-right: 4px;
  font-size: 12px;
}

.speech-text {
  color: rgba(254, 251, 255, 0.849);
}

/* 行动 - 带发言人高亮 */
.log-type-action {
  background: rgba(155, 34, 101, 0.064);
  border-left: 2px solid rgba(158, 35, 105, 0.295);
}

.action-text {
  color: rgba(248, 161, 196, 0.837);
}

/* 投票 */
.log-type-vote {
  background: rgba(58, 104, 164, 0.088);
  border-left: 2px solid rgba(88, 152, 226, 0.347);
  color: rgba(161, 204, 249, 0.857);
  font-size: 11px;
}

/* 死亡 */
.log-type-death {
  background: rgba(149, 30, 36, 0.141);
  border-left: 3px solid #a5232a;
  color: #eb989b;
  font-weight: bold;
  animation: deathPulse 1s ease;
}

@keyframes deathPulse {
  0% {
    background: rgba(147, 27, 33, 0.266);
  }
  100% {
    background: rgba(146, 29, 34, 0.137);
  }
}

.death-icon {
  margin-right: 4px;
  animation: shake 0.3s ease 2;
}

@keyframes shake {
  0%,
  100% {
    transform: translateX(0);
  }
  25% {
    transform: translateX(-2px);
  }
  75% {
    transform: translateX(2px);
  }
}

/* 思维 */
.log-type-thought {
  background: rgba(126, 46, 121, 0.057);
  border-left: 2px solid rgba(183, 111, 181, 0.282);
  color: rgba(202, 143, 201, 0.661);
  font-size: 11px;
  font-style: italic;
}

/* 默认 */
.default-message {
  color: rgba(256, 257, 258, 0.663);
}

.log-list::-webkit-scrollbar {
  width: 3px;
}

.log-list::-webkit-scrollbar-track {
  background: transparent;
}

.log-list::-webkit-scrollbar-thumb {
  background: rgba(259, 261, 264, 0.11);
  border-radius: 2px;
}
</style>
