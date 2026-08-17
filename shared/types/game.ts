export interface Player {
  id: number;
  name: string;
  role: "村民" | "狼人" | "预言家" | "女巫" | "猎人";
  alive: boolean;
  avatar: string;
  isHuman?: boolean;
}

export interface GameState {
  phase: "intro" | "night" | "day" | "vote" | "ended";
  round: number;
  players: Player[];
  killedTonight: number | null;
  votedOut: number | null;
  winner: string | null;
  logs: GameLog[];
  humanPlayerId: number | null;
  waitingForHuman: boolean;
  humanAction: string | null;
}

export interface GameLog {
  id: number;
  round: number;
  phase: string;
  playerId?: number;
  playerName?: string;
  role?: string;
  content: string;
  type: "system" | "speech" | "action" | "vote" | "death" | "thought";
  thought?: string;
}

export interface AgentThought {
  playerId: number;
  playerName: string;
  role: string;
  thought: string;
  timestamp: number;
}

export interface HumanActionRequest {
  action:
    | "speak"
    | "vote"
    | "kill"
    | "investigate"
    | "save"
    | "poison"
    | "shoot";
  prompt: string;
  options?: Array<{ id: number; name: string; role?: string }>;
  context: string;
}
