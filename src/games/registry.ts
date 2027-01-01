import type { GameId } from '../types';
import type { MinigameModule } from './base';
import { changedGame } from './find/changed';
import { searchGame } from './find/search';
import { transformGame } from './find/transform';
import { hideAndSeekGame } from './memory/hide-and-seek';
import { lineUpGame } from './memory/line-up';
import { positionGridGame } from './memory/position-grid';
import { rhythmStepGame } from './memory/rhythm-step';
import { silhouetteGame } from './memory/silhouette';
import { nextNavianGame } from './pattern/next-navian';
import { oddOneOutGame } from './pattern/odd-one-out';
import { podiumLogicGame } from './pattern/podium-logic';

const MODULES: Record<GameId, MinigameModule> = {
  'line-up': lineUpGame,
  'hide-and-seek': hideAndSeekGame,
  'position-grid': positionGridGame,
  silhouette: silhouetteGame,
  'rhythm-step': rhythmStepGame,
  'next-navian': nextNavianGame,
  'odd-one-out': oddOneOutGame,
  'podium-logic': podiumLogicGame,
  changed: changedGame,
  search: searchGame,
  transform: transformGame,
};

export function getMinigameModule(id: GameId): MinigameModule {
  return MODULES[id];
}
