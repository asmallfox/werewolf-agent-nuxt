<template>
  <div v-if="store.waitingForHuman && store.humanAction" class="human-panel-overlay">
    <!-- 折叠状态 -->
    <div v-if="collapsed" class="panel-collapsed" @click="collapsed = false">
      <span class="collapse-icon">📌</span>
      <span class="collapse-text">{{ actionLabel }} 进行中...</span>
      <span class="expand-btn">+</span>
    </div>

    <!-- 展开状态 -->
    <div v-else class="human-panel">
      <div class="panel-header">
        <span class="your-turn">🎯 轮到你了！</span>
        <span class="action-type">{{ actionLabel }}</span>
        <button class="collapse-btn" @click="collapsed = true" title="缩小面板">—</button>
      </div>

      <div class="panel-body">
        <div class="prompt-box">
          <strong>📋 提示：</strong>{{ store.humanAction.prompt }}
        </div>

        <div class="context-box" v-if="store.humanAction.context">
          <strong>📖 当前局势：</strong>
          <p>{{ store.humanAction.context }}</p>
        </div>

        <div class="target-selection" v-if="hasOptions">
          <strong>🎯 选择目标：</strong>
          <div class="target-buttons">
            <button
              v-for="opt in store.humanAction.options"
              :key="opt.id"
              class="target-btn"
              :class="{ selected: store.selectedTarget === opt.id }"
              @click="selectTarget(opt.id)"
            >
              <span v-if="opt.id === -1">⏭️ {{ opt.name }}</span>
              <span v-else-if="opt.id === 0">💚 {{ opt.name }}</span>
              <span v-else>{{ opt.id }}号 - {{ opt.name }}</span>
              <span v-if="opt.role && opt.id > 0" class="opt-role">[{{ opt.role }}]</span>
            </button>
          </div>
        </div>

        <div class="selected-hint" v-if="store.selectedTarget !== null && hasOptions">
          ✅ 已选择：
          <template v-if="store.selectedTarget === -1">跳过</template>
          <template v-else-if="store.selectedTarget === 0">使用解药</template>
          <template v-else>{{ store.selectedTarget }}号</template>
        </div>

        <div class="speech-input" v-if="store.humanAction.action === 'speak'">
          <strong>💬 你的发言：</strong>
          <textarea
            v-model="store.humanResponse"
            placeholder="输入你想说的话..."
            rows="3"
            maxlength="200"
          ></textarea>
          <div class="char-count">{{ store.humanResponse.length }}/200</div>
        </div>

        <button 
          class="submit-btn"
          :disabled="!canSubmit"
          @click="submit()"
        >
          ✅ 确认提交
        </button>

        <div class="countdown" v-if="countdown > 0">
          ⏱️ {{ countdown }}秒后自动跳过
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { useGameStore } from '~/stores/gameStore'
import { useSSE } from '~/composables/useSSE'

const store = useGameStore()
const { sendHumanResponse } = useSSE()
const countdown = ref(45)
let timer: ReturnType<typeof setInterval> | null = null
const collapsed = ref(false)

const actionLabel = computed(() => {
  const map: Record<string, string> = {
    'speak': '🗣️ 公开发言',
    'vote': '🗳️ 投票',
    'kill': '🔪 选择猎物',
    'investigate': '🔍 查验身份',
    'save': '💚 使用解药',
    'poison': '☠️ 使用毒药',
    'shoot': '🔫 开枪'
  }
  return map[store.humanAction?.action || ''] || '操作'
})

const hasOptions = computed(() => {
  return store.humanAction?.options && store.humanAction.options.length > 0
})

const canSubmit = computed(() => {
  const action = store.humanAction?.action
  
  if (action === 'speak') {
    return store.humanResponse.trim().length > 0
  }
  
  if (hasOptions.value) {
    return store.selectedTarget !== null
  }
  
  return true
})

function selectTarget(id: number) {
  store.selectedTarget = id
}

watch(() => store.waitingForHuman, (val) => {
  if (val) {
    countdown.value = 45
    collapsed.value = false
    timer = setInterval(() => {
      countdown.value--
      if (countdown.value <= 0) {
        if (timer) clearInterval(timer)
        submit(true)
      }
    }, 1000)
  } else {
    if (timer) {
      clearInterval(timer)
      timer = null
    }
    countdown.value = 0
  }
})

async function submit(isTimeout = false) {
  if (timer) {
    clearInterval(timer)
    timer = null
  }

  let response = ''
  let targetId: number | undefined = undefined

  if (isTimeout) {
    response = '（超时未操作）'
  } else if (store.humanAction?.action === 'speak') {
    response = store.humanResponse.trim()
  } else if (store.selectedTarget !== null) {
    targetId = store.selectedTarget
    const target = store.humanAction?.options?.find(
      o => o.id === store.selectedTarget
    )
    
    if (target) {
      const actionText: Record<string, string> = {
        'kill': '选择杀死',
        'investigate': '选择查验',
        'vote': '投票给',
        'poison': '使用毒药毒杀',
        'shoot': '开枪射杀',
        'save': '使用解药救'
      }
      const text = actionText[store.humanAction?.action || ''] || '选择'
      response = `${text} ${target.id} 号（${target.name}）`
    }
  }

  await sendHumanResponse(response, targetId)
}
</script>

<style scoped>
.human-panel-overlay {
  position: fixed;
  bottom: 0;
  left: 0;
  right: 0;
  z-index: 1900;
  display: flex;
  justify-content: center;
  pointer-events: none;
}

.human-panel {
  width: 84%;
  max-width: 540px;
  pointer-events: auto;
  background: linear-gradient(135deg, #1a1a2e 0%, #2d1b69 100%);
  border: 2px solid #7c4dff;
  border-radius: 18px 18px 0 0;
  padding: 14px 18px 18px;
  color: white;
  box-shadow: 0 -6px 30px rgba(116, 74, 226, 0.3);
  animation: slideUp 0.25s ease-out;
  max-height: 60vh;
  overflow-y: auto;
}

@keyframes slideUp {
  from { transform: translateY(100%); opacity: 0; }
  to { transform: translateY(0); opacity: 1; }
}

.panel-collapsed {
  pointer-events: auto;
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 7px 18px;
  background: rgba(109, 62, 213, 0.87);
  border-radius: 10px 10px 0 0;
  color: white;
  font-size: 13px;
  cursor: pointer;
  transition: all 0.2s;
  min-width: 168px;
  justify-content: center;
  user-select: none;
}

.panel-collapsed:hover {
  background: rgba(117, 68, 225, 0.93);
  padding-bottom: 10px;
}

.collapse-icon {
  font-size: 13px;
}

.collapse-text {
  flex: 1;
  white-space: nowrap;
}

.expand-btn {
  background: rgba(243, 241, 251, 0.21);
  border-radius: 50%;
  width: 20px;
  height: 20px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 15px;
  font-weight: bold;
  line-height: 1;
}

.panel-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 10px;
  padding-bottom: 8px;
  border-bottom: 1px solid rgba(236, 232, 252, 0.097);
}

.your-turn {
  font-size: 16px;
  font-weight: bold;
  color: #ffd740;
  animation: pulse 1.5s infinite;
}

@keyframes pulse {
  0%, 100% { opacity: 1; }
  50% { opacity: 0.59; }
}

.action-type {
  background: rgba(113, 68, 222, 0.386);
  padding: 3px 10px;
  border-radius: 16px;
  font-size: 11px;
  color: #e0def5;
}

.collapse-btn {
  background: rgba(177, 163, 219, 0.098);
  border: none;
  color: #cecae8;
  width: 24px;
  height: 24px;
  border-radius: 5px;
  cursor: pointer;
  font-size: 17px;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: background 0.2s;
  line-height: 1;
}

.collapse-btn:hover {
  background: rgba(192, 181, 227, 0.217);
  color: white;
}

.prompt-box {
  background: rgba(228, 221, 253, 0.076);
  padding: 9px 12px;
  border-radius: 9px;
  margin-bottom: 8px;
  font-size: 13px;
  line-height: 1.6;
  border-left: 3px solid #876af0;
  color: #dfdcf5;
}

.prompt-box strong {
  color: #bfaff5;
}

.context-box {
  background: rgba(235, 229, 247, 0.059);
  padding: 8px 12px;
  border-radius: 9px;
  margin-bottom: 10px;
  font-size: 12px;
  border-left: 3px solid #fba339;
  color: #d6cfec;
}

.context-box strong {
  color: #fcb759;
}

.context-box p {
  margin: 4px 0 0;
  opacity: 0.89;
  white-space: pre-line;
}

.target-selection {
  margin-bottom: 8px;
}

.target-selection strong {
  display: block;
  margin-bottom: 6px;
  font-size: 13px;
  color: #dbd5f2;
}

.target-buttons {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.target-btn {
  padding: 7px 14px;
  border-radius: 10px;
  border: 2px solid rgba(198, 189, 237, 0.184);
  background: rgba(205, 195, 238, 0.045);
  color: #ded9f0;
  cursor: pointer;
  font-size: 12px;
  transition: all 0.2s;
}

.target-btn:hover {
  background: rgba(131, 88, 231, 0.242);
  border-color: #886cf0;
  transform: translateY(-1px);
}

.target-btn.selected {
  background: #785be2;
  border-color: #836bf0;
  box-shadow: 0 0 14px rgba(118, 80, 234, 0.475);
  transform: translateY(-1px);
  color: white;
}

.opt-role {
  display: inline-block;
  margin-left: 4px;
  font-size: 10px;
  opacity: 0.664;
  background: rgba(197, 185, 235, 0.115);
  padding: 1px 4px;
  border-radius: 3px;
}

.selected-hint {
  margin-bottom: 10px;
  padding: 6px 10px;
  background: rgba(103, 204, 112, 0.121);
  border-radius: 8px;
  font-size: 12px;
  color: #b2e3b6;
}

.speech-input {
  margin-bottom: 12px;
}

.speech-input strong {
  display: block;
  margin-bottom: 4px;
  font-size: 13px;
  color: #ddd7f2;
}

.speech-input textarea {
  width: 100%;
  margin-top: 4px;
  padding: 8px 10px;
  border-radius: 10px;
  border: 2px solid rgba(199, 188, 240, 0.173);
  background: rgba(213, 203, 241, 0.051);
  color: #ece9fa;
  font-size: 13px;
  resize: vertical;
  box-sizing: border-box;
  font-family: inherit;
  line-height: 1.5;
}

.speech-input textarea:focus {
  outline: none;
  border-color: #856bf0;
  box-shadow: 0 0 12px rgba(119, 83, 233, 0.262);
}

.speech-input textarea::placeholder {
  color: rgba(179, 167, 223, 0.272);
}

.char-count {
  text-align: right;
  font-size: 10px;
  opacity: 0.398;
  margin-top: 2px;
  color: #ccc6ea;
}

.submit-btn {
  width: 100%;
  padding: 10px;
  border-radius: 10px;
  border: none;
  background: linear-gradient(135deg, #459f49, #317534);
  color: white;
  font-size: 15px;
  font-weight: bold;
  cursor: pointer;
  transition: all 0.2s;
  letter-spacing: 0.6px;
}

.submit-btn:hover:not(:disabled) {
  background: linear-gradient(135deg, #3e9542, #29682c);
  box-shadow: 0 4px 18px rgba(76, 171, 73, 0.358);
  transform: translateY(-1px);
}

.submit-btn:disabled {
  background: rgba(168, 157, 215, 0.089);
  color: rgba(182, 172, 224, 0.294);
  cursor: not-allowed;
}

.countdown {
  text-align: center;
  margin-top: 8px;
  font-size: 11px;
  color: rgba(178, 166, 223, 0.374);
}
</style>