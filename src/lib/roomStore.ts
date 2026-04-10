import { questionBank, QuizQuestion } from "../data/questions";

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

const questionBuckets: Record<QuizQuestion["difficulty"], QuizQuestion[]> = {
  easy: questionBank.filter((item) => item.difficulty === "easy"),
  medium: questionBank.filter((item) => item.difficulty === "medium"),
  hard: questionBank.filter((item) => item.difficulty === "hard"),
};

function pickRandom<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

function shuffleQuestion(question: QuizQuestion): QuizQuestion {
  const correctAnswer = question.options[question.answerIndex];
  const shuffledOptions = [...question.options];
  for (let i = shuffledOptions.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffledOptions[i], shuffledOptions[j]] = [shuffledOptions[j], shuffledOptions[i]];
  }
  const newAnswerIndex = shuffledOptions.indexOf(correctAnswer);
  return { ...question, options: shuffledOptions, answerIndex: newAnswerIndex };
}

export function buildLevels(totalLevels: number, questionsPerLevel: number): QuizQuestion[][] {
  const pattern: QuizQuestion["difficulty"][] = ["easy", "easy", "medium", "medium", "hard"];
  const levels: QuizQuestion[][] = [];
  for (let lvl = 0; lvl < totalLevels; lvl++) {
    const q: QuizQuestion[] = [];
    for (let idx = 0; idx < questionsPerLevel; idx++) {
      const diff = pattern[idx % pattern.length];
      q.push(shuffleQuestion(pickRandom(questionBuckets[diff])));
    }
    levels.push(q);
  }
  return levels;
}
