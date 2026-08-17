import { defineStore } from "pinia";
import type {
  GameState,
  GameLog,
  AgentThought,
  HumanActionRequest,
} from "~/shared/types/game";

export const useGameStore = defineStore("game", () => {
  const gameState = ref<GameState | null>(null);
  const logs = ref<GameLog[]>([]);
  const thoughts = ref<AgentThought[]>([]);
  const loading = ref(false);
  const connected = ref(false);

  const waitingForHuman = ref(false);
  const humanAction = ref<HumanActionRequest | null>(null);
  const humanResponse = ref("");
  const selectedTarget = ref<number | null>(null);

  function addLog(log: GameLog) {
    logs.value.push(log);
  }

  function addThought(thought: AgentThought) {
    thoughts.value.push(thought);
  }

  function updateGameState(state: GameState) {
    gameState.value = state;
    if (state.waitingForHuman) {
      waitingForHuman.value = true;
    }
  }

  function setHumanAction(action: HumanActionRequest) {
    humanAction.value = action;
    waitingForHuman.value = true;
    humanResponse.value = "";
    selectedTarget.value = null;
  }

  function clearHumanAction() {
    humanAction.value = null;
    waitingForHuman.value = false;
    humanResponse.value = "";
    selectedTarget.value = null;
  }

  function reset() {
    gameState.value = null;
    logs.value = [];
    thoughts.value = [];
    loading.value = false;
    connected.value = false;
    waitingForHuman.value = false;
    humanAction.value = null;
    humanResponse.value = "";
    selectedTarget.value = null;
  }

  return {
    gameState,
    logs,
    thoughts,
    loading,
    connected,
    waitingForHuman,
    humanAction,
    humanResponse,
    selectedTarget,
    addLog,
    addThought,
    updateGameState,
    setHumanAction,
    clearHumanAction,
    reset,
  };
});
