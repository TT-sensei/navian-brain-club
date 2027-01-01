/**
 * 記録の保存（端末内 localStorage のみ）
 * ---------------------------------------------------------
 * 外部サーバーへは送信しません。保存キーは
 * 'navian_memory_club_save_v1' です。
 */
import type { DifficultyLevel, GameId, SaveData } from '../types';
import { NAVIAN_REGISTRY } from '../data/navian-data';

const SAVE_KEY = 'navian_memory_club_save_v1';

const VALID_DIFFICULTIES: readonly DifficultyLevel[] = [
  'BEGINNER',
  'NORMAL',
  'ADVANCED',
  'MASTER',
];

export function createDefaultSave(): SaveData {
  return {
    schemaVersion: 1,
    difficulty: 'BEGINNER',
    autoAdjustDifficulty: true,
    muted: false,
    clubPoints: 0,
    discoveredNavians: ['hinoko-ember-newt', 'purun-little-magic-slime', 'lantern-firefly'],
    stats: {
      totalPlays: 0,
      totalCorrect: 0,
      totalQuestions: 0,
      bestStreak: 0,
      currentStreak: 0,
      perGame: {},
    },
    badges: [],
    dailyCompletedDates: [],
    scratchClaimedDates: [],
  };
}

function hydrateSave(raw: unknown): SaveData {
  const def = createDefaultSave();
  if (!raw || typeof raw !== 'object') return def;
  const r = raw as Partial<SaveData>;
  const rawStats = r.stats && typeof r.stats === 'object' ? r.stats : ({} as SaveData['stats']);

  const difficulty: DifficultyLevel =
    typeof r.difficulty === 'string' && VALID_DIFFICULTIES.includes(r.difficulty as DifficultyLevel)
      ? (r.difficulty as DifficultyLevel)
      : def.difficulty;

  const perGame: SaveData['stats']['perGame'] = {};
  if (rawStats.perGame && typeof rawStats.perGame === 'object') {
    for (const [k, v] of Object.entries(rawStats.perGame)) {
      if (v && typeof v === 'object') {
        perGame[k as GameId] = {
          plays: Number.isFinite(v.plays) ? Math.max(0, v.plays) : 0,
          bestScore: Number.isFinite(v.bestScore) ? Math.max(0, v.bestScore) : 0,
          bestAccuracy: Number.isFinite(v.bestAccuracy)
            ? Math.min(100, Math.max(0, v.bestAccuracy))
            : 0,
        };
      }
    }
  }

  return {
    schemaVersion: 1,
    difficulty,
    autoAdjustDifficulty:
      typeof r.autoAdjustDifficulty === 'boolean'
        ? r.autoAdjustDifficulty
        : def.autoAdjustDifficulty,
    muted: typeof r.muted === 'boolean' ? r.muted : def.muted,
    clubPoints: Number.isFinite(r.clubPoints) ? Math.max(0, Math.floor(r.clubPoints!)) : 0,
    // 旧版の架空ナビアンID等、今の図鑑にないIDは取り除く（記録自体は壊さない）
    discoveredNavians: Array.isArray(r.discoveredNavians)
      ? Array.from(
          new Set(
            r.discoveredNavians.filter(
              (x): x is string =>
                typeof x === 'string' && NAVIAN_REGISTRY.some((n) => n.id === x),
            ),
          ),
        )
      : def.discoveredNavians,
    stats: {
      totalPlays: Number.isFinite(rawStats.totalPlays) ? Math.max(0, rawStats.totalPlays) : 0,
      totalCorrect: Number.isFinite(rawStats.totalCorrect) ? Math.max(0, rawStats.totalCorrect) : 0,
      totalQuestions: Number.isFinite(rawStats.totalQuestions)
        ? Math.max(0, rawStats.totalQuestions)
        : 0,
      bestStreak: Number.isFinite(rawStats.bestStreak) ? Math.max(0, rawStats.bestStreak) : 0,
      currentStreak: Number.isFinite(rawStats.currentStreak)
        ? Math.max(0, rawStats.currentStreak)
        : 0,
      perGame,
    },
    badges: Array.isArray(r.badges)
      ? Array.from(new Set(r.badges.filter((x): x is string => typeof x === 'string')))
      : [],
    dailyCompletedDates: Array.isArray(r.dailyCompletedDates)
      ? r.dailyCompletedDates.filter((x): x is string => typeof x === 'string').slice(-60)
      : [],
    scratchClaimedDates: Array.isArray(r.scratchClaimedDates)
      ? r.scratchClaimedDates.filter((x): x is string => typeof x === 'string').slice(-60)
      : [],
  };
}

export async function loadClubSave(): Promise<SaveData> {
  try {
    const rawText = window.localStorage.getItem(SAVE_KEY);
    if (!rawText) return createDefaultSave();
    return hydrateSave(JSON.parse(rawText) as unknown);
  } catch {
    return createDefaultSave();
  }
}

export async function saveClubSave(data: SaveData): Promise<void> {
  try {
    window.localStorage.setItem(SAVE_KEY, JSON.stringify(data));
  } catch {
    // 保存できない環境では、そのまま遊べるようにする
  }
}

/**
 * 15秒ごと＋画面を閉じる／隠すタイミングで自動保存する。
 * 戻り値を呼ぶと自動保存を止める。
 */
export function bindClubAutoSave(getSave: () => SaveData): () => void {
  const saveNow = () => {
    void saveClubSave(getSave());
  };
  const timer = window.setInterval(saveNow, 15000);
  const onVisibility = () => {
    if (document.visibilityState === 'hidden') saveNow();
  };
  window.addEventListener('beforeunload', saveNow);
  document.addEventListener('visibilitychange', onVisibility);
  return () => {
    window.clearInterval(timer);
    window.removeEventListener('beforeunload', saveNow);
    document.removeEventListener('visibilitychange', onVisibility);
  };
}
