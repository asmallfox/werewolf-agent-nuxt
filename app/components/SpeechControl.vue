<template>
  <div class="speech-control-wrapper" @mouseenter="expanded = true" @mouseleave="expanded = false">
    <!-- 折叠状态 -->
    <div v-if="!expanded" class="speech-collapsed">
      <span class="speech-icon">{{ speech.enabled.value ? '🔊' : '🔇' }}</span>
    </div>

    <!-- 展开状态 -->
    <div v-else class="speech-panel">
      <div class="speech-header">
        <span class="speech-icon">{{ speech.enabled.value ? '🔊' : '🔇' }}</span>
        <span class="speech-label">语音</span>
        <button class="toggle-btn" @click="toggle">
          {{ speech.enabled.value ? '开' : '关' }}
        </button>
      </div>

      <!-- 音量条 -->
      <div class="volume-section" v-if="speech.enabled.value">
        <span class="volume-label">音量</span>
        <input 
          type="range" 
          min="0" 
          max="100" 
          v-model="volume" 
          @input="updateVolume"
          class="volume-slider"
        />
      </div>

      <!-- 当前播放状态 -->
      <div class="now-playing" v-if="speech.speaking.value">
        <span class="playing-dot"></span>
        正在播放...
      </div>

      <!-- 停止按钮 -->
      <button class="stop-btn" @click="stopAll" v-if="speech.speaking.value">
        ⏹️ 停止播放
      </button>
    </div>
  </div>
</template>

<script setup lang="ts">
import { useSpeech } from '~/composables/useSpeech'

const speech = useSpeech()
const expanded = ref(false)
const volume = ref(80)

function toggle() {
  speech.toggle()
}

function stopAll() {
  speech.stopAll()
}

function updateVolume() {
  // 通过修改 utterance volume 来实现
  // 由于 Web Speech API 不支持动态修改正在播放的 volume
  // 这里只是预留接口
  if (window.speechSynthesis) {
    // 取消当前并重新设置默认音量
    const utterances = (window.speechSynthesis as any)._utterances || []
  }
}
</script>

<style scoped>
.speech-control-wrapper {
  position: fixed;
  bottom: 20px;
  right: 20px;
  z-index: 2000;
  pointer-events: auto;
}

.speech-collapsed {
  width: 40px;
  height: 40px;
  border-radius: 50%;
  background: rgba(124, 77, 255, 0.3);
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  transition: all 0.2s;
  backdrop-filter: blur(6px);
  border: 1px solid rgba(124, 77, 255, 0.2);
}

.speech-collapsed:hover {
  background: rgba(124, 77, 255, 0.5);
  transform: scale(1.1);
}

.speech-icon {
  font-size: 18px;
}

.speech-panel {
  background: rgba(26, 26, 46, 0.95);
  border: 1px solid rgba(124, 77, 255, 0.3);
  border-radius: 14px;
  padding: 12px 14px;
  min-width: 180px;
  backdrop-filter: blur(8px);
  animation: panelIn 0.2s ease;
  box-shadow: 0 4px 20px rgba(0,0,0,0.3);
}

@keyframes panelIn {
  from { opacity: 0; transform: translateY(10px); }
  to { opacity: 1; transform: translateY(0); }
}

.speech-header {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 8px;
}

.speech-label {
  font-size: 12px;
  color: rgba(255,255,255,0.6);
  flex: 1;
}

.toggle-btn {
  padding: 3px 10px;
  border-radius: 6px;
  border: none;
  background: rgba(124, 77, 255, 0.3);
  color: white;
  font-size: 11px;
  cursor: pointer;
  transition: all 0.2s;
}

.toggle-btn:hover {
  background: rgba(124, 77, 255, 0.5);
}

.volume-section {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 8px;
}

.volume-label {
  font-size: 10px;
  color: rgba(255,255,255,0.4);
}

.volume-slider {
  flex: 1;
  height: 4px;
  -webkit-appearance: none;
  appearance: none;
  background: rgba(255,255,255,0.1);
  border-radius: 2px;
  outline: none;
}

.volume-slider::-webkit-slider-thumb {
  -webkit-appearance: none;
  width: 12px;
  height: 12px;
  border-radius: 50%;
  background: #7c4dff;
  cursor: pointer;
}

.now-playing {
  font-size: 10px;
  color: #81c784;
  display: flex;
  align-items: center;
  gap: 4px;
  margin-bottom: 6px;
}

.playing-dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: #81c784;
  animation: dotPulse 1s ease infinite;
}

@keyframes dotPulse {
  0%, 100% { opacity: 1; }
  50% { opacity: 0.3; }
}

.stop-btn {
  width: 100%;
  padding: 6px;
  border-radius: 8px;
  border: none;
  background: rgba(239, 83, 79, 0.2);
  color: #ef9a9a;
  font-size: 11px;
  cursor: pointer;
  transition: all 0.2s;
}

.stop-btn:hover {
  background: rgba(239, 83, 79, 0.35);
}
</style>