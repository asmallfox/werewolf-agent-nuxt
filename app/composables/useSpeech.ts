export function useSpeech() {
  const enabled = ref(true);
  const speaking = ref(false);
  const voices = ref<SpeechSynthesisVoice[]>([]);
  const currentVoice = ref<SpeechSynthesisVoice | null>(null);
  const queue: string[] = [];
  let isPlaying = false;
  let activeAudioContexts: AudioContext[] = [];

  onMounted(() => {
    const loadVoices = () => {
      voices.value = window.speechSynthesis.getVoices();
      const zhVoice =
        voices.value.find(
          (v) =>
            v.lang.includes("zh") &&
            (v.name.includes("Female") ||
              v.name.includes("女") ||
              v.name.includes("晓"))
        ) || voices.value.find((v) => v.lang.includes("zh"));

      currentVoice.value = zhVoice || voices.value[0] || null;
    };

    loadVoices();
    window.speechSynthesis.onvoiceschanged = loadVoices;
  });

  // ★ 增强：彻底停止所有语音和音效
  function stopAll() {
    // 停止 TTS
    if (window.speechSynthesis) {
      window.speechSynthesis.cancel();
    }
    queue.length = 0;
    isPlaying = false;
    speaking.value = false;

    // 停止所有 Web Audio API 音效
    activeAudioContexts.forEach((ctx) => {
      try {
        ctx.close();
      } catch (e) {
        /* ignore */
      }
    });
    activeAudioContexts = [];
  }

  function cleanText(text: string): string {
    return text
      .replace(/[\u{1F300}-\u{1F9FF}]/gu, "")
      .replace(/[\u{2600}-\u{27BF}]/gu, "")
      .replace(/[\u{1F000}-\u{1F02F}]/gu, "")
      .replace(/[\u{1F0A0}-\u{1F0FF}]/gu, "")
      .replace(/[\u{1F100}-\u{1F1FF}]/gu, "")
      .replace(/[\u{1F200}-\u{1F2FF}]/gu, "")
      .replace(/[*_~`#]/g, "")
      .replace(/\s+/g, " ")
      .trim();
  }

  function speak(text: string, options?: Partial<SpeechSynthesisUtterance>) {
    if (!enabled.value) return;
    if (!window.speechSynthesis) return;

    const clean = cleanText(text);
    if (!clean) return;

    queue.push(clean);
    playNext(options);
  }

  function playNext(options?: Partial<SpeechSynthesisUtterance>) {
    if (isPlaying) return;
    if (queue.length === 0) return;

    isPlaying = true;
    speaking.value = true;

    const text = queue.shift()!;
    const utterance = new SpeechSynthesisUtterance(text);

    if (currentVoice.value) {
      utterance.voice = currentVoice.value;
    }

    utterance.lang = "zh-CN";
    utterance.rate = options?.rate || 1.0;
    utterance.pitch = options?.pitch || 1.0;
    utterance.volume = options?.volume || 0.8;

    Object.assign(utterance, options);

    utterance.onend = () => {
      isPlaying = false;
      speaking.value = false;
      if (queue.length > 0) {
        setTimeout(() => playNext(options), 300);
      }
    };

    utterance.onerror = () => {
      isPlaying = false;
      speaking.value = false;
      if (queue.length > 0) {
        setTimeout(() => playNext(options), 100);
      }
    };

    window.speechSynthesis.speak(utterance);
  }

  function speakAsRole(role: string, name: string, text: string) {
    const configs: Record<string, { rate: number; pitch: number }> = {
      系统: { rate: 0.9, pitch: 0.7 },
      狼人: { rate: 0.85, pitch: 0.6 },
      预言家: { rate: 0.95, pitch: 1.2 },
      女巫: { rate: 0.9, pitch: 1.5 },
      猎人: { rate: 0.88, pitch: 0.8 },
      村民: { rate: 1.0, pitch: 1.0 },
    };

    const config = configs[role] || { rate: 1.0, pitch: 1.0 };
    const clean = cleanText(text);
    speak(clean, { rate: config.rate, pitch: config.pitch });
  }

  // ★ 增强：更丰富的音效系统
  function playSound(
    type:
      | "kill"
      | "vote"
      | "win"
      | "night"
      | "day"
      | "death"
      | "speak"
      | "click"
      | "warning"
  ) {
    if (!enabled.value) return;
    if (!window.AudioContext && !(window as any).webkitAudioContext) return;

    const ctx = new (window.AudioContext ||
      (window as any).webkitAudioContext)();
    activeAudioContexts.push(ctx);

    const configs: Record<
      string,
      { freq: number; duration: number; type: OscillatorType; volume: number }
    > = {
      kill: { freq: 80, duration: 0.5, type: "sawtooth", volume: 0.15 },
      vote: { freq: 400, duration: 0.2, type: "square", volume: 0.08 },
      win: { freq: 600, duration: 1.0, type: "sine", volume: 0.12 },
      night: { freq: 120, duration: 0.8, type: "sine", volume: 0.1 },
      day: { freq: 500, duration: 0.6, type: "triangle", volume: 0.1 },
      death: { freq: 60, duration: 1.0, type: "sawtooth", volume: 0.18 },
      speak: { freq: 300, duration: 0.1, type: "sine", volume: 0.05 },
      click: { freq: 800, duration: 0.05, type: "square", volume: 0.06 },
      warning: { freq: 200, duration: 0.3, type: "sawtooth", volume: 0.1 },
    };

    const cfg = configs[type];
    const oscillator = ctx.createOscillator();
    const gainNode = ctx.createGain();

    oscillator.connect(gainNode);
    gainNode.connect(ctx.destination);

    oscillator.type = cfg.type;
    oscillator.frequency.value = cfg.freq;
    gainNode.gain.value = cfg.volume;

    // 淡出效果
    gainNode.gain.exponentialRampToValueAtTime(
      0.001,
      ctx.currentTime + cfg.duration
    );

    oscillator.start();
    oscillator.stop(ctx.currentTime + cfg.duration);

    // 清理
    setTimeout(() => {
      try {
        ctx.close();
      } catch (e) {
        /* ignore */
      }
      activeAudioContexts = activeAudioContexts.filter((c) => c !== ctx);
    }, cfg.duration * 1000 + 100);
  }

  function toggle() {
    enabled.value = !enabled.value;
    if (!enabled.value) stopAll();
  }

  return {
    enabled,
    speaking,
    voices,
    currentVoice,
    speak,
    speakAsRole,
    playSound,
    stopAll, // ★ 新增
    stop: stopAll, // 别名
    toggle,
  };
}
