import { getAllNavians } from '../data/navian-data';
import type { DifficultyLevel, GameId, GameRunResult, SaveData } from '../types';

const DIFF_MULTIPLIER: Record<DifficultyLevel, number> = {
  BEGINNER: 1.0,
  NORMAL: 1.25,
  ADVANCED: 1.5,
  MASTER: 1.85,
};

export function finalizeGameRun(
  save: SaveData,
  params: {
    gameId: GameId;
    difficulty: DifficultyLevel;
    correctCount: number;
    totalQuestions: number;
    maxStreak: number;
    elapsedSeconds: number;
    seenNavianIds: string[];
    isDaily?: boolean;
    todayKey?: string;
  },
): GameRunResult {
  const {
    gameId,
    difficulty,
    correctCount,
    totalQuestions,
    maxStreak,
    elapsedSeconds,
    seenNavianIds,
    isDaily,
    todayKey,
  } = params;

  const accuracy =
    totalQuestions > 0 ? Math.round((correctCount / totalQuestions) * 100) : 0;

  // Reward accuracy and calm careful thinking rather than rushing
  const basePoints = correctCount * 100;
  const accuracyBonus = accuracy === 100 ? 150 : accuracy >= 80 ? 80 : accuracy >= 60 ? 30 : 0;
  const streakBonus = maxStreak * 25;
  const calmBonus = accuracy >= 80 && elapsedSeconds >= totalQuestions * 3 ? 50 : 0;
  const score = Math.round(
    (basePoints + accuracyBonus + streakBonus + calmBonus) * DIFF_MULTIPLIER[difficulty],
  );
  const clubPointsEarned = Math.max(15, Math.round(score / 10));

  // Register newly encountered Navians into the Zukan
  const existingSet = new Set(save.discoveredNavians);
  const newlyDiscoveredIds: string[] = [];
  for (const id of seenNavianIds) {
    if (!existingSet.has(id)) {
      existingSet.add(id);
      save.discoveredNavians.push(id);
      newlyDiscoveredIds.push(id);
    }
  }

  // Update aggregate stats
  save.clubPoints += clubPointsEarned;
  save.stats.totalPlays += 1;
  save.stats.totalCorrect += correctCount;
  save.stats.totalQuestions += totalQuestions;
  save.stats.bestStreak = Math.max(save.stats.bestStreak, maxStreak);

  const prev = save.stats.perGame[gameId] ?? { plays: 0, bestScore: 0, bestAccuracy: 0 };
  save.stats.perGame[gameId] = {
    plays: prev.plays + 1,
    bestScore: Math.max(prev.bestScore, score),
    bestAccuracy: Math.max(prev.bestAccuracy, accuracy),
  };

  if (isDaily && todayKey && !save.dailyCompletedDates.includes(todayKey)) {
    save.dailyCompletedDates.push(todayKey);
  }

  // Check badge unlocks
  const newlyUnlockedBadges: string[] = [];
  const grantBadge = (badgeId: string) => {
    if (!save.badges.includes(badgeId)) {
      save.badges.push(badgeId);
      newlyUnlockedBadges.push(badgeId);
    }
  };

  if (save.stats.totalPlays >= 1) grantBadge('first-play');
  if (accuracy === 100 && totalQuestions > 0) grantBadge('perfect-round');
  if (save.stats.bestStreak >= 5) grantBadge('streak-5');
  if (save.stats.bestStreak >= 10) grantBadge('streak-10');
  if (save.discoveredNavians.length >= Math.ceil(getAllNavians().length / 2)) grantBadge('zukan-half');
  if (save.discoveredNavians.length >= getAllNavians().length) grantBadge('zukan-all');
  if (isDaily) grantBadge('daily-clear');
  if (save.clubPoints >= 500) grantBadge('points-500');

  return {
    gameId,
    difficulty,
    correctCount,
    totalQuestions,
    accuracy,
    maxStreak,
    elapsedSeconds,
    score,
    clubPointsEarned,
    calmBonus,
    newlyDiscoveredIds,
    newlyUnlockedBadges,
    isDaily,
  };
}
