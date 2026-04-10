import { customAlphabet } from "nanoid";
import { questionBank, QuizQuestion } from "./questions";

export type RoomPhase = "lobby" | "active" | "level-complete" | "ended";

export type PlayerProfile = {
  id: string;
  socketId: string;
  displayName: string;
  score: number;
  joinedAt: number;
};

export type AnswerSnapshot = {
  playerId: string;
  questionId: string;
  chosenIndex: number;
  correctIndex: number;
  isCorrect: boolean;
};

export type RevealSnapshot = {
  correctIndex: number;
  choices: { playerId: string; chosenIndex: number }[];
};

export type RoomSnapshot = {
  code: string;
  phase: RoomPhase;
  hostId: string;
  players: PlayerProfile[];
  turnId: string | null;
  activeQuestion: QuizQuestion | null;
  levelIndex: number;
  totalLevels: number;
  questionInLevel: number;
  questionsPerLevel: number;
  lastAnswer: AnswerSnapshot | null;
  selectedLevelIndex: number | null;
  answeredCount: number;
  reveal: RevealSnapshot | null;
};

type RoomRecord = {
  data: RoomSnapshot;
  levels: QuizQuestion[][];
  answers: Map<string, number>;
};

const codeGenerator = customAlphabet("ABCDEFGHJKLMNPQRSTUVWXYZ23456789", 5);

const PLAYER_LIMIT = 4;
const MIN_PLAYERS = 2;
const DEFAULT_LEVELS = 25;
const DEFAULT_QUESTIONS_PER_LEVEL = 5;

export type JoinOutcome =
  | { ok: true; snapshot: RoomSnapshot }
  | { ok: false; reason: "room-not-found" | "room-full" | "room-started" };

export type StartOutcome =
  | { ok: true; snapshot: RoomSnapshot }
  | { ok: false; reason: "room-not-found" | "not-host" | "missing-players" | "not-active" };

export type AnswerOutcome =
  | { ok: true; snapshot: RoomSnapshot }
  | { ok: false; reason: "room-not-found" | "not-active" | "not-your-turn" | "unknown-player" };

export type LevelSelectOutcome =
  | { ok: true; snapshot: RoomSnapshot }
  | { ok: false; reason: "room-not-found" | "not-host" | "invalid-level" };

export type LeaveOutcome =
  | { code: string; snapshot: RoomSnapshot }
  | { code: string; snapshot: null }
  | null;

const questionBuckets: Record<QuizQuestion["difficulty"], QuizQuestion[]> = {
  easy: questionBank.filter((q) => q.difficulty === "easy"),
  medium: questionBank.filter((q) => q.difficulty === "medium"),
  hard: questionBank.filter((q) => q.difficulty === "hard"),
};

function pickRandom<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

function shuffleQuestion(q: QuizQuestion): QuizQuestion {
  const correct = q.options[q.answerIndex];
  const opts = [...q.options];
  for (let i = opts.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [opts[i], opts[j]] = [opts[j], opts[i]];
  }
  return { ...q, options: opts, answerIndex: opts.indexOf(correct) };
}

function buildLevels(total: number, perLevel: number): QuizQuestion[][] {
  const pattern: QuizQuestion["difficulty"][] = ["easy", "easy", "medium", "medium", "hard"];
  const levels: QuizQuestion[][] = [];
  for (let lvl = 0; lvl < total; lvl++) {
    const qs: QuizQuestion[] = [];
    for (let i = 0; i < perLevel; i++) {
      qs.push(shuffleQuestion(pickRandom(questionBuckets[pattern[i % pattern.length]])));
    }
    levels.push(qs);
  }
  return levels;
}

function rotateTurn(room: RoomRecord): string | null {
  const ids = room.data.players.map((p) => p.id);
  if (ids.length === 0) return null;
  if (!room.data.turnId) return ids[0];
  const idx = ids.indexOf(room.data.turnId);
  return ids[(idx + 1) % ids.length] ?? ids[0];
}

export class RoomStore {
  private rooms = new Map<string, RoomRecord>();

  createRoom(hostSocketId: string, hostName: string, preferredCode?: string): RoomSnapshot {
    const requested = (preferredCode || "").trim().toUpperCase();
    const code = requested && !this.rooms.has(requested) ? requested : this.generateCode();
    const host: PlayerProfile = {
      id: hostSocketId, socketId: hostSocketId, displayName: hostName, score: 0, joinedAt: Date.now(),
    };
    const levels = buildLevels(DEFAULT_LEVELS, DEFAULT_QUESTIONS_PER_LEVEL);
    const room: RoomRecord = {
      data: {
        code, phase: "lobby", hostId: hostSocketId, players: [host],
        turnId: null, activeQuestion: null, levelIndex: 0, totalLevels: levels.length,
        questionInLevel: 0, questionsPerLevel: DEFAULT_QUESTIONS_PER_LEVEL,
        lastAnswer: null, selectedLevelIndex: null, answeredCount: 0, reveal: null,
      },
      levels, answers: new Map(),
    };
    this.rooms.set(code, room);
    return room.data;
  }

  joinRoom(code: string, socketId: string, name: string): JoinOutcome {
    const c = code.trim().toUpperCase();
    const r = this.rooms.get(c);
    if (!r) return { ok: false, reason: "room-not-found" };

    // Allow reconnecting player to reclaim their slot by display name
    const returning = r.data.players.find(
      (p) => p.displayName === name && p.socketId !== socketId
    );
    if (returning) {
      const oldId = returning.id;
      returning.socketId = socketId;
      returning.id = socketId;
      if (r.data.hostId === oldId) r.data.hostId = socketId;
      if (r.data.turnId === oldId) r.data.turnId = socketId;
      // Migrate any pending answer to the new socket id
      const pendingAnswer = r.answers.get(oldId);
      if (pendingAnswer !== undefined) {
        r.answers.delete(oldId);
        r.answers.set(socketId, pendingAnswer);
      }
      return { ok: true, snapshot: r.data };
    }

    const existingSocket = r.data.players.find((p) => p.socketId === socketId);
    if (existingSocket) { existingSocket.displayName = name; return { ok: true, snapshot: r.data }; }

    if (r.data.phase !== "lobby") return { ok: false, reason: "room-started" };
    if (r.data.players.length >= PLAYER_LIMIT) return { ok: false, reason: "room-full" };
    r.data.players.push({ id: socketId, socketId, displayName: name, score: 0, joinedAt: Date.now() });
    r.data.players.sort((a, b) => a.joinedAt - b.joinedAt);
    return { ok: true, snapshot: r.data };
  }

  leaveRoom(socketId: string): LeaveOutcome {
    for (const [code, r] of this.rooms.entries()) {
      const idx = r.data.players.findIndex((p) => p.socketId === socketId);
      if (idx === -1) continue;
      const [removed] = r.data.players.splice(idx, 1);
      if (r.data.hostId === removed.id) r.data.hostId = r.data.players[0]?.id ?? "";
      if (r.data.players.length === 0) { this.rooms.delete(code); return { code, snapshot: null }; }
      if (r.data.turnId === removed.id) r.data.turnId = rotateTurn(r);
      if (r.data.phase === "active" && r.data.players.length < MIN_PLAYERS) {
        r.data.phase = "ended"; r.data.turnId = null; r.data.activeQuestion = null;
      }
      return { code, snapshot: r.data };
    }
    return null;
  }

  startGame(code: string, initiatorId: string): StartOutcome {
    const r = this.rooms.get(code);
    if (!r) return { ok: false, reason: "room-not-found" };
    if (r.data.hostId !== initiatorId) return { ok: false, reason: "not-host" };
    if (r.data.players.length < MIN_PLAYERS) return { ok: false, reason: "missing-players" };
    r.data.phase = "active";
    r.data.levelIndex = r.data.selectedLevelIndex ?? 0;
    r.data.questionInLevel = 0;
    r.data.lastAnswer = null;
    r.data.turnId = null;
    r.data.activeQuestion = r.levels[r.data.levelIndex]?.[0] || null;
    r.answers.clear();
    r.data.answeredCount = 0;
    r.data.players = r.data.players.map((p) => ({ ...p, score: 0 }));
    return { ok: true, snapshot: r.data };
  }

  submitAnswer(code: string, playerId: string, optionIndex: number): AnswerOutcome {
    const r = this.rooms.get(code);
    if (!r) return { ok: false, reason: "room-not-found" };
    if (r.data.phase !== "active") return { ok: false, reason: "not-active" };
    if (!r.data.players.some((p) => p.id === playerId)) return { ok: false, reason: "unknown-player" };
    const q = r.levels[r.data.levelIndex]?.[r.data.questionInLevel];
    if (!q) return { ok: false, reason: "not-active" };
    if (r.answers.has(playerId)) return { ok: true, snapshot: r.data };
    r.answers.set(playerId, optionIndex);
    r.data.answeredCount = r.answers.size;
    if (r.answers.size < r.data.players.length) return { ok: true, snapshot: r.data };
    const choices: { playerId: string; chosenIndex: number }[] = [];
    for (const [pid, choice] of r.answers.entries()) {
      choices.push({ playerId: pid, chosenIndex: choice });
      if (q.answerIndex === choice) {
        r.data.players = r.data.players.map((p) => p.id === pid ? { ...p, score: p.score + 1 } : p);
      }
    }
    r.data.reveal = { correctIndex: q.answerIndex, choices };
    r.data.lastAnswer = { playerId, questionId: q.id, chosenIndex: optionIndex, correctIndex: q.answerIndex, isCorrect: q.answerIndex === optionIndex };
    return { ok: true, snapshot: r.data };
  }

  nextQuestion(code: string, initiatorId: string): StartOutcome {
    const r = this.rooms.get(code);
    if (!r) return { ok: false, reason: "room-not-found" };
    if (r.data.hostId !== initiatorId) return { ok: false, reason: "not-host" };
    if (r.data.phase !== "active") return { ok: false, reason: "not-active" };
    const next = r.data.questionInLevel + 1;
    r.answers.clear(); r.data.answeredCount = 0; r.data.reveal = null;
    if (next >= r.data.questionsPerLevel) {
      r.data.phase = "level-complete"; r.data.turnId = null; r.data.activeQuestion = null;
      return { ok: true, snapshot: r.data };
    }
    r.data.questionInLevel = next;
    r.data.turnId = null;
    r.data.activeQuestion = r.levels[r.data.levelIndex]?.[next] ?? null;
    return { ok: true, snapshot: r.data };
  }

  nextLevel(code: string, initiatorId: string): StartOutcome {
    const r = this.rooms.get(code);
    if (!r) return { ok: false, reason: "room-not-found" };
    if (r.data.hostId !== initiatorId) return { ok: false, reason: "not-host" };
    if (r.data.phase !== "level-complete") return { ok: true, snapshot: r.data };
    const nextLvl = r.data.levelIndex + 1;
    if (nextLvl >= r.data.totalLevels) {
      r.data.phase = "ended"; r.data.turnId = null; r.data.activeQuestion = null;
      return { ok: true, snapshot: r.data };
    }
    r.data.levelIndex = nextLvl; r.data.questionInLevel = 0; r.data.phase = "active";
    r.data.turnId = null; r.data.activeQuestion = r.levels[nextLvl]?.[0] ?? null;
    r.answers.clear(); r.data.answeredCount = 0;
    return { ok: true, snapshot: r.data };
  }

  selectLevel(code: string, initiatorId: string, levelIndex: number): LevelSelectOutcome {
    const r = this.rooms.get(code);
    if (!r) return { ok: false, reason: "room-not-found" };
    if (r.data.hostId !== initiatorId) return { ok: false, reason: "not-host" };
    if (levelIndex < 0 || levelIndex >= r.data.totalLevels) return { ok: false, reason: "invalid-level" };
    r.data.selectedLevelIndex = levelIndex;
    return { ok: true, snapshot: r.data };
  }

  snapshot(code: string): RoomSnapshot | null {
    return this.rooms.get(code)?.data ?? null;
  }

  private generateCode(): string {
    let c = codeGenerator();
    while (this.rooms.has(c)) c = codeGenerator();
    return c;
  }
}

export const roomStore = new RoomStore();
