import type { DifficultyLevel } from '../types';

export interface DifficultyConfig {
  rounds: number;
  lineUp: {
    minCount: number;
    maxCount: number;
    showMs: number;
    gapMs: number;
    decoys: number;
  };
  hideAndSeek: {
    totalShown: number;
    hiddenCount: number;
    observeMs: number;
    choiceCount: number;
  };
  positionGrid: {
    cols: number;
    rows: number;
    navianCount: number;
    observeMs: number;
  };
  silhouette: {
    choiceCount: number;
    similarDistractors: boolean;
    rotated: boolean;
  };
  rhythmStep: {
    minSteps: number;
    maxSteps: number;
    beatMs: number;
    stepTypes: 3 | 4;
    complexity: 1 | 2 | 3 | 4;
  };
  nextNavian: {
    seqLength: number;
    choiceCount: number;
    tier: 1 | 2 | 3 | 4;
  };
  oddOneOut: {
    cardCount: number;
    tier: 1 | 2 | 3 | 4;
  };
  podiumLogic: {
    navianCount: 3 | 4 | 5;
    maxClues: number;
    allowNegation: boolean;
    allowNextTo: boolean;
    allowBetween: boolean;
    preferIndirect: boolean;
  };
  changed: {
    navianCount: number;
    gridSlots: number;
    changeCount: number;
    observeMs: number;
  };
  search: {
    totalCount: number;
    compound: boolean;
    fieldWidth: number;
    fieldHeight: number;
    propCount: number;
    minTargets: number;
    maxTargets: number;
  };
  transform: {
    changeCount: 1 | 2;
    choiceCount: number;
    observeMs: number;
    includeSize: boolean;
    preDecorate: boolean;
  };
}

export const DIFFICULTY_CONFIGS: Record<DifficultyLevel, DifficultyConfig> = {
  BEGINNER: {
    rounds: 4,
    lineUp: { minCount: 3, maxCount: 3, showMs: 950, gapMs: 320, decoys: 1 },
    hideAndSeek: { totalShown: 4, hiddenCount: 1, observeMs: 5200, choiceCount: 4 },
    positionGrid: { cols: 3, rows: 2, navianCount: 2, observeMs: 5200 },
    silhouette: { choiceCount: 3, similarDistractors: false, rotated: false },
    rhythmStep: { minSteps: 3, maxSteps: 4, beatMs: 780, stepTypes: 3, complexity: 1 },
    nextNavian: { seqLength: 4, choiceCount: 3, tier: 1 },
    oddOneOut: { cardCount: 4, tier: 1 },
    podiumLogic: {
      navianCount: 3,
      maxClues: 3,
      allowNegation: false,
      allowNextTo: false,
      allowBetween: false,
      preferIndirect: false,
    },
    changed: { navianCount: 3, gridSlots: 4, changeCount: 1, observeMs: 5200 },
    search: {
      totalCount: 6,
      compound: false,
      fieldWidth: 1360,
      fieldHeight: 820,
      propCount: 22,
      minTargets: 2,
      maxTargets: 3,
    },
    transform: { changeCount: 1, choiceCount: 3, observeMs: 4800, includeSize: false, preDecorate: false },
  },
  NORMAL: {
    rounds: 5,
    lineUp: { minCount: 4, maxCount: 5, showMs: 820, gapMs: 260, decoys: 2 },
    hideAndSeek: { totalShown: 5, hiddenCount: 1, observeMs: 4600, choiceCount: 5 },
    positionGrid: { cols: 3, rows: 2, navianCount: 3, observeMs: 4800 },
    silhouette: { choiceCount: 4, similarDistractors: false, rotated: false },
    rhythmStep: { minSteps: 4, maxSteps: 6, beatMs: 680, stepTypes: 4, complexity: 2 },
    nextNavian: { seqLength: 5, choiceCount: 4, tier: 2 },
    oddOneOut: { cardCount: 4, tier: 2 },
    podiumLogic: {
      navianCount: 4,
      maxClues: 4,
      allowNegation: true,
      allowNextTo: true,
      allowBetween: false,
      preferIndirect: false,
    },
    changed: { navianCount: 4, gridSlots: 6, changeCount: 1, observeMs: 4600 },
    search: {
      totalCount: 9,
      compound: false,
      fieldWidth: 1680,
      fieldHeight: 980,
      propCount: 32,
      minTargets: 2,
      maxTargets: 3,
    },
    transform: { changeCount: 1, choiceCount: 4, observeMs: 4200, includeSize: false, preDecorate: false },
  },
  ADVANCED: {
    rounds: 5,
    lineUp: { minCount: 6, maxCount: 7, showMs: 700, gapMs: 210, decoys: 2 },
    hideAndSeek: { totalShown: 6, hiddenCount: 2, observeMs: 4200, choiceCount: 6 },
    positionGrid: { cols: 3, rows: 3, navianCount: 4, observeMs: 4500 },
    silhouette: { choiceCount: 5, similarDistractors: true, rotated: false },
    rhythmStep: { minSteps: 6, maxSteps: 8, beatMs: 590, stepTypes: 4, complexity: 3 },
    nextNavian: { seqLength: 5, choiceCount: 4, tier: 3 },
    oddOneOut: { cardCount: 6, tier: 3 },
    podiumLogic: {
      navianCount: 4,
      maxClues: 4,
      allowNegation: true,
      allowNextTo: true,
      allowBetween: true,
      preferIndirect: true,
    },
    changed: { navianCount: 6, gridSlots: 8, changeCount: 2, observeMs: 4400 },
    search: {
      totalCount: 11,
      compound: true,
      fieldWidth: 1960,
      fieldHeight: 1140,
      propCount: 40,
      minTargets: 3,
      maxTargets: 4,
    },
    transform: { changeCount: 2, choiceCount: 4, observeMs: 3800, includeSize: false, preDecorate: true },
  },
  MASTER: {
    rounds: 5,
    lineUp: { minCount: 8, maxCount: 9, showMs: 580, gapMs: 170, decoys: 3 },
    hideAndSeek: { totalShown: 8, hiddenCount: 2, observeMs: 3800, choiceCount: 6 },
    positionGrid: { cols: 4, rows: 3, navianCount: 6, observeMs: 4200 },
    silhouette: { choiceCount: 6, similarDistractors: true, rotated: true },
    rhythmStep: { minSteps: 8, maxSteps: 10, beatMs: 510, stepTypes: 4, complexity: 4 },
    nextNavian: { seqLength: 6, choiceCount: 4, tier: 4 },
    oddOneOut: { cardCount: 6, tier: 4 },
    podiumLogic: {
      navianCount: 5,
      maxClues: 5,
      allowNegation: true,
      allowNextTo: true,
      allowBetween: true,
      preferIndirect: true,
    },
    changed: { navianCount: 7, gridSlots: 8, changeCount: 2, observeMs: 3800 },
    search: {
      totalCount: 12,
      compound: true,
      fieldWidth: 2240,
      fieldHeight: 1280,
      propCount: 48,
      minTargets: 3,
      maxTargets: 4,
    },
    transform: { changeCount: 2, choiceCount: 5, observeMs: 3200, includeSize: true, preDecorate: true },
  },
};

const ORDER: readonly DifficultyLevel[] = ['BEGINNER', 'NORMAL', 'ADVANCED', 'MASTER'];

export function suggestNextDifficulty(
  current: DifficultyLevel,
  accuracy: number,
  maxStreak: number,
): DifficultyLevel | null {
  const idx = ORDER.indexOf(current);
  if (accuracy >= 90 && maxStreak >= 3 && idx < ORDER.length - 1) {
    return ORDER[idx + 1];
  }
  if (accuracy < 45 && idx > 0) {
    return ORDER[idx - 1];
  }
  return null;
}
