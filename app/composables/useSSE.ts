import { useGameStore } from "~/stores/gameStore";
import { useSpeech } from "./useSpeech";

export function useSSE() {
  const store = useGameStore();
  const speech = useSpeech();
  let abortController: AbortController | null = null;

  async function connect(body: object) {
    store.reset();
    store.loading = true;

    abortController = new AbortController();

    try {
      const response = await fetch("/api/game", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
        signal: abortController.signal,
      });

      store.connected = true;
      const reader = response.body!.getReader();
      const decoder = new TextDecoder();
      let buffer = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        const text = decoder.decode(value, { stream: true });
        buffer += text;

        const lines = buffer.split("\n");
        buffer = lines.pop() || "";

        for (const line of lines) {
          const trimmed = line.trim();
          if (!trimmed || !trimmed.startsWith("data: ")) continue;

          try {
            const jsonStr = trimmed.slice(6);
            const data = JSON.parse(jsonStr);

            switch (data.type) {
              case "log":
                store.addLog(data.log);
                handleSpeech(data.log);
                break;
              case "thought":
                store.addThought(data.thought);
                break;
              case "state":
                store.updateGameState(data.state);
                break;
              case "stats":
                speech.playSound("win");
                break;
              case "human-action":
                if (data.action) {
                  store.setHumanAction(data.action);
                  speech.playSound("click");
                }
                break;
            }
          } catch (e) {
            console.error("解析事件失败:", e);
          }
        }
      }
    } catch (err: any) {
      if (err.name !== "AbortError") {
        console.error("SSE 连接错误:", err);
      }
    } finally {
      store.loading = false;
      store.connected = false;
    }
  }

  async function sendHumanResponse(response: string, targetId?: number) {
    try {
      const res = await fetch("/api/human-action", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ response, targetId: targetId || null }),
      });

      if (res.ok) {
        setTimeout(() => {
          store.clearHumanAction();
        }, 200);
      }
    } catch (err) {
      console.error("发送操作失败:", err);
    }
  }

  function handleSpeech(log: any) {
    if (log.type === "system") {
      if (log.content.includes("天黑")) {
        speech.playSound("night");
        speech.speak(log.content, { rate: 0.8, pitch: 0.7 });
      } else if (log.content.includes("天亮")) {
        speech.playSound("day");
        speech.speak(log.content, { rate: 0.9, pitch: 0.8 });
      } else if (log.content.includes("获胜")) {
        speech.playSound("win");
        speech.speak(log.content, { rate: 0.7, pitch: 0.6 });
      } else if (log.content.includes("投票")) {
        speech.playSound("warning");
        speech.speak(log.content, { rate: 0.9, pitch: 0.8 });
      } else {
        speech.speak(log.content, { rate: 0.9, pitch: 0.8 });
      }
      return;
    }

    if (log.type === "death") {
      speech.playSound("death");
      return;
    }

    if (log.type === "vote") {
      speech.playSound("vote");
    }

    if (log.type === "speech" && log.playerName && log.role) {
      // 只播报非系统的发言
      const name = log.playerName.replace("（你）", "");
      speech.speakAsRole(log.role, name, log.content.replace(/^【.*?】/, ""));
    }

    if (log.type === "action" && log.playerName) {
      speech.playSound("click");
    }
  }

  // ★ 关键修复：disconnect 时停止所有语音
  function disconnect() {
    if (abortController) {
      abortController.abort();
      abortController = null;
    }
    speech.stopAll(); // ★ 彻底停止语音和音效
  }

  return { connect, disconnect, sendHumanResponse };
}
