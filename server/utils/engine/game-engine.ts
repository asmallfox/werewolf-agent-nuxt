import { Player, GameState, GameLog } from "#shared/types/game";

export class GameEngine {
  state: GameState;
  private logId = 0;
  private witchHasAntidote = true;
  private witchHasPoison = true;
  private poisonTarget: number | null = null;

  constructor(
    playerNames: string[],
    humanConfig?: { role: string; name: string } | undefined
  ) {
    const roles = this.assignRoles(playerNames.length, humanConfig);

    this.state = {
      phase: "intro",
      round: 0,
      players: playerNames.map((name, i) => ({
        id: i + 1,
        name,
        role: roles[i],
        alive: true,
        avatar: this.getAvatar(roles[i]),
        isHuman: humanConfig ? name === humanConfig.name : false,
      })),
      killedTonight: null,
      votedOut: null,
      winner: null,
      logs: [],
      humanPlayerId: humanConfig
        ? playerNames.indexOf(humanConfig.name) + 1
        : null,
      waitingForHuman: false,
      humanAction: null,
    };
  }

  // ★ 新增：获取真人玩家 ID
  get humanPlayerId(): number | null {
    return this.state.humanPlayerId;
  }

  // ★ 新增：检查某个玩家是否是真人
  isHumanPlayer(playerId: number): boolean {
    return this.state.humanPlayerId === playerId;
  }

  // ★ 修复：保证真人玩家得到他选择的角色
  private assignRoles(
    count: number,
    humanConfig?: { role: string; name: string }
  ): Array<Player["role"]> {
    // 基础角色池
    let roles: Array<Player["role"]> = [];

    // 根据人数决定角色配置
    if (count >= 6) {
      roles = ["狼人", "狼人", "预言家", "女巫"];
    } else if (count === 5) {
      roles = ["狼人", "预言家", "女巫"];
    } else if (count === 4) {
      roles = ["狼人", "预言家"];
    } else {
      roles = ["狼人"];
    }

    // 填充村民
    while (roles.length < count) {
      roles.push("村民");
    }

    // ★ 如果有真人玩家指定角色，把他的角色固定到最后一位
    if (humanConfig) {
      const humanIndex = roles.indexOf(humanConfig.role as Player["role"]);

      if (humanIndex !== -1) {
        // 把真人选择的角色交换到最后
        const lastIndex = roles.length - 1;
        [roles[humanIndex], roles[lastIndex]] = [
          roles[lastIndex],
          roles[humanIndex],
        ];

        // 打乱除了最后一个之外的其他角色
        const otherRoles = roles.slice(0, -1);
        this.shuffle(otherRoles);

        // 重组：打乱的其他角色 + 真人指定的角色
        roles = [...otherRoles, humanConfig.role as Player["role"]];
      } else {
        // 如果角色池中没有真人选择的角色（比如选了猎人但还没实现）
        // 随机分配，但尽量保证真人得到特殊角色
        this.shuffle(roles);
      }
    } else {
      // 没有真人玩家，正常打乱
      this.shuffle(roles);
    }

    return roles;
  }

  private shuffle<T>(array: T[]): T[] {
    const arr = [...array];
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    return arr;
  }

  private getAvatar(role: string): string {
    const avatars: Record<string, string> = {
      村民: "👤",
      狼人: "🐺",
      预言家: "🔮",
      女巫: "🧙",
    };
    return avatars[role] || "👤";
  }

  addLog(log: Omit<GameLog, "id">): GameLog {
    const fullLog = { ...log, id: this.logId++ };
    this.state.logs.push(fullLog);
    return fullLog;
  }

  getAlivePlayers(): Player[] {
    return this.state.players.filter((p) => p.alive);
  }

  getWolves(): Player[] {
    return this.state.players.filter((p) => p.alive && p.role === "狼人");
  }

  getSeer(): Player | undefined {
    return this.state.players.find((p) => p.alive && p.role === "预言家");
  }

  getWitch(): Player | undefined {
    return this.state.players.find((p) => p.alive && p.role === "女巫");
  }

  // 狼人选择击杀目标
  killPlayer(playerId: number): void {
    const player = this.state.players.find((p) => p.id === playerId);
    if (player && player.alive) {
      this.state.killedTonight = playerId;
    }
  }

  // 女巫用解药救人
  witchSave(): boolean {
    if (this.witchHasAntidote && this.state.killedTonight) {
      this.witchHasAntidote = false;
      this.state.killedTonight = null;
      return true;
    }
    return false;
  }

  // 女巫用毒药
  witchPoison(targetId: number): boolean {
    if (this.witchHasPoison) {
      const target = this.state.players.find((p) => p.id === targetId);
      if (target && target.alive) {
        this.witchHasPoison = false;
        target.alive = false;
        this.poisonTarget = targetId;
        return true;
      }
    }
    return false;
  }

  // 预言家查验
  seerInvestigate(targetId: number): string {
    const target = this.state.players.find((p) => p.id === targetId);
    return target ? target.role : "未知";
  }

  // 真实投票统计
  tallyVotes(votes: Map<number, number>): number | null {
    const counts = new Map<number, number>();

    for (const [, targetId] of votes) {
      counts.set(targetId, (counts.get(targetId) || 0) + 1);
    }

    // 找最高票
    let maxVotes = 0;
    let eliminated: number | null = null;
    let tie = false;

    for (const [playerId, count] of counts) {
      if (count > maxVotes) {
        maxVotes = count;
        eliminated = playerId;
        tie = false;
      } else if (count === maxVotes) {
        tie = true;
      }
    }

    // 平票则无人出局
    if (tie) return null;

    const player = this.state.players.find((p) => p.id === eliminated);
    if (player) {
      player.alive = false;
      this.state.votedOut = eliminated;
    }

    return eliminated;
  }

  checkWinner(): string | null {
    const aliveWolves = this.getWolves().length;
    const aliveGood = this.getAlivePlayers().filter(
      (p) => p.role !== "狼人"
    ).length;

    if (aliveWolves === 0) return "好人阵营";
    if (aliveWolves >= aliveGood) return "狼人阵营";

    return null;
  }

  nextRound(): void {
    this.state.round++;
    this.state.phase = "night";
    this.state.killedTonight = null;
    this.state.votedOut = null;
  }

  toJSON(): GameState {
    return JSON.parse(JSON.stringify(this.state));
  }

  // 获取游戏统计（用于复盘）
  getStats() {
    const players = this.state.players;
    return {
      totalRounds: this.state.round,
      winner: this.state.winner,
      finalRoles: players.map((p) => ({
        name: p.name,
        role: p.role,
        survived: p.alive,
      })),
      wolfCount: players.filter((p) => p.role === "狼人").length,
      villagerCount: players.filter((p) => p.role === "村民").length,
      specialRoles: players.filter(
        (p) => p.role === "预言家" || p.role === "女巫"
      ).length,
    };
  }
}
