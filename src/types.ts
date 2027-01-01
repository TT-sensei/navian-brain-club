export type NavianAttribute = 'fire' | 'water' | 'grass' | 'light' | 'dark' | 'wind';
export type NavianColor = 'red' | 'blue' | 'green' | 'yellow' | 'purple' | 'pink' | 'white';
export type NavianShape = 'round' | 'square' | 'triangle' | 'star';
export type NavianPattern = 'plain' | 'stripes' | 'spots' | 'star';
export type NavianSize = 'small' | 'medium' | 'large';

export interface NavianFeatures {
  color: NavianColor;
  shape: NavianShape;
  hasWings: boolean;
  hornCount: 0 | 1 | 2;
  pattern: NavianPattern;
  size: NavianSize;
}

export interface NavianCharacter {
  id: string;
  name: string;
  attribute: NavianAttribute;
  image: string;
  silhouette?: string;
  features: NavianFeatures;
  bio: string;
}

export type DifficultyLevel = 'BEGINNER' | 'NORMAL' | 'ADVANCED' | 'MASTER';
export type GameCategory = 'memory' | 'pattern' | 'find';

export type GameId =
  | 'line-up'
  | 'hide-and-seek'
  | 'position-grid'
  | 'silhouette'
  | 'rhythm-step'
  | 'next-navian'
  | 'odd-one-out'
  | 'podium-logic'
  | 'changed'
  | 'search'
  | 'transform';

export interface GameMeta {
  id: GameId;
  code: string;
  category: GameCategory;
  title: string;
  subtitle: string;
  description: string;
  iconNavianId: string;
  accentColor: string;
}

export interface PerGameRecord {
  plays: number;
  bestScore: number;
  bestAccuracy: number;
}

export interface SaveData {
  schemaVersion: number;
  difficulty: DifficultyLevel;
  autoAdjustDifficulty: boolean;
  muted: boolean;
  clubPoints: number;
  discoveredNavians: string[];
  stats: {
    totalPlays: number;
    totalCorrect: number;
    totalQuestions: number;
    bestStreak: number;
    currentStreak: number;
    perGame: Partial<Record<GameId, PerGameRecord>>;
  };
  badges: string[];
  dailyCompletedDates: string[];
  scratchClaimedDates: string[];
}

export interface GameRunResult {
  gameId: GameId;
  difficulty: DifficultyLevel;
  correctCount: number;
  totalQuestions: number;
  accuracy: number;
  maxStreak: number;
  elapsedSeconds: number;
  score: number;
  clubPointsEarned: number;
  calmBonus: number;
  newlyDiscoveredIds: string[];
  newlyUnlockedBadges: string[];
  isDaily?: boolean;
}

export type ScreenName =
  | 'title'
  | 'category'
  | 'playing'
  | 'result'
  | 'collection'
  | 'records'
  | 'settings'
  | 'daily';

export interface GameHandle {
  state: {
    screen: 'title' | 'playing' | 'gameover';
    view: ScreenName;
    score: number;
    lives: number;
    clubPoints: number;
    difficulty: DifficultyLevel;
    activeGame: GameId | null;
    discoveredCount: number;
    totalNavians: number;
    player: { x: number; y: number };
  };
  sim(seconds: number): void;
  pause(): void;
  resume(): void;
  startGame(gameId: GameId): void;
  openView(view: ScreenName): void;
}

declare global {
  interface Window {
    game?: GameHandle;
  }
}
