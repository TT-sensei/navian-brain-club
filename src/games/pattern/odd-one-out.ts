import { DIFFICULTY_CONFIGS } from '../../core/difficulty';
import {
  COLOR_LABELS,
  createNavianImg,
  getAllNavians,
  PATTERN_LABELS,
  SHAPE_LABELS,
} from '../../data/navian-data';
import type { NavianCharacter } from '../../types';
import { createBanner, spawnSparkles, TimerBag, type MinigameContext, type MinigameModule } from '../base';

interface RuleSpec {
  id: string;
  label: string;
  test: (n: NavianCharacter) => boolean;
}

const RULES: readonly RuleSpec[] = [
  { id: 'wings-yes', label: 'はねがある', test: (n) => n.features.hasWings },
  { id: 'wings-no', label: 'はねがない', test: (n) => !n.features.hasWings },
  { id: 'shape-round', label: SHAPE_LABELS.round, test: (n) => n.features.shape === 'round' },
  { id: 'shape-triangle', label: SHAPE_LABELS.triangle, test: (n) => n.features.shape === 'triangle' },
  { id: 'shape-star', label: SHAPE_LABELS.star, test: (n) => n.features.shape === 'star' },
  { id: 'shape-square', label: SHAPE_LABELS.square, test: (n) => n.features.shape === 'square' },
  { id: 'horns-0', label: 'ツノがない', test: (n) => n.features.hornCount === 0 },
  { id: 'horns-yes', label: 'ツノがある', test: (n) => n.features.hornCount > 0 },
  { id: 'horns-2', label: 'ツノが 2ほん', test: (n) => n.features.hornCount === 2 },
  { id: 'horns-1', label: 'ツノが 1ぽん', test: (n) => n.features.hornCount === 1 },
  { id: 'pat-plain', label: PATTERN_LABELS.plain, test: (n) => n.features.pattern === 'plain' },
  { id: 'pat-stripes', label: PATTERN_LABELS.stripes, test: (n) => n.features.pattern === 'stripes' },
  { id: 'pat-spots', label: PATTERN_LABELS.spots, test: (n) => n.features.pattern === 'spots' },
  { id: 'pat-star', label: PATTERN_LABELS.star, test: (n) => n.features.pattern === 'star' },
  { id: 'color-red', label: COLOR_LABELS.red, test: (n) => n.features.color === 'red' },
  { id: 'color-blue', label: COLOR_LABELS.blue, test: (n) => n.features.color === 'blue' },
  { id: 'color-green', label: COLOR_LABELS.green, test: (n) => n.features.color === 'green' },
  { id: 'color-yellow', label: COLOR_LABELS.yellow, test: (n) => n.features.color === 'yellow' },
  { id: 'color-purple', label: COLOR_LABELS.purple, test: (n) => n.features.color === 'purple' },
  { id: 'color-pink', label: COLOR_LABELS.pink, test: (n) => n.features.color === 'pink' },
  { id: 'color-white', label: COLOR_LABELS.white, test: (n) => n.features.color === 'white' },
];

// じょうきゅう以上: 2つの見た目を組み合わせたルール
const COMPOUND_RULES: readonly RuleSpec[] = [
  { id: 'wings-horns', label: 'はねがあって、ツノがある', test: (n) => n.features.hasWings && n.features.hornCount > 0 },
  { id: 'wings-nohorns', label: 'はねがあって、ツノがない', test: (n) => n.features.hasWings && n.features.hornCount === 0 },
  { id: 'nowings-horns', label: 'はねがなくて、ツノがある', test: (n) => !n.features.hasWings && n.features.hornCount > 0 },
  { id: 'round-wings', label: 'まるい形で、はねがある', test: (n) => n.features.shape === 'round' && n.features.hasWings },
  { id: 'triangle-wings', label: 'さんかくの形で、はねがある', test: (n) => n.features.shape === 'triangle' && n.features.hasWings },
  { id: 'starpat-wings', label: 'ほしもようで、はねがある', test: (n) => n.features.pattern === 'star' && n.features.hasWings },
  { id: 'spots-nowings', label: 'みずたまもようで、はねがない', test: (n) => n.features.pattern === 'spots' && !n.features.hasWings },
  { id: 'white-wings', label: 'しろくて、はねがある', test: (n) => n.features.color === 'white' && n.features.hasWings },
  { id: 'purple-wings', label: 'むらさきで、はねがある', test: (n) => n.features.color === 'purple' && n.features.hasWings },
  { id: 'pink-nowings', label: 'ピンクで、はねがない', test: (n) => n.features.color === 'pink' && !n.features.hasWings },
];

/**
 * PATTERN 02: ちがうナビアン (odd-one-out)
 * All Navians except ONE share a clear visual rule; verifies no competing accidental rule.
 */
export const oddOneOutGame: MinigameModule = {
  id: 'odd-one-out',
  mount(ctx: MinigameContext) {
    const timers = new TimerBag();
    const cfg = DIFFICULTY_CONFIGS[ctx.difficulty].oddOneOut;
    const allNavians = getAllNavians();

    let round = 0;
    let lastRuleId = '';
    let correctCount = 0;
    let streak = 0;
    let maxStreak = 0;

    const activeRules = cfg.tier >= 3 ? [...RULES, ...COMPOUND_RULES] : RULES;

    const hasCompetingOddOne = (cards: NavianCharacter[], oddId: string): boolean => {
      for (const r of activeRules) {
        const matching = cards.filter(r.test);
        const nonMatching = cards.filter((c) => !r.test(c));
        if (nonMatching.length === 1 && nonMatching[0].id !== oddId) return true;
        if (matching.length === 1 && matching[0].id !== oddId) return true;
      }
      return false;
    };

    const generateQuestion = (): {
      cards: NavianCharacter[];
      odd: NavianCharacter;
      reason: string;
    } => {
      const targetCount = cfg.cardCount;

      const eligibleRules = activeRules.filter((r) => {
        const matches = allNavians.filter(r.test);
        const nonMatches = allNavians.filter((n) => !r.test(n));
        return matches.length >= targetCount - 1 && nonMatches.length >= 1;
      });

      // Try up to 40 times to find a completely unambiguous set (no competing accidental odd-one-out)
      for (let attempt = 0; attempt < 60; attempt++) {
        let rule = ctx.rng.pick(eligibleRules);
        for (let i = 0; i < 6 && rule.id === lastRuleId; i++) rule = ctx.rng.pick(eligibleRules);
        const group = ctx.rng.sample(allNavians.filter(rule.test), targetCount - 1);
        const odd = ctx.rng.pick(allNavians.filter((n) => !rule.test(n)));
        const cards = ctx.rng.shuffle([...group, odd]);
        if (!hasCompetingOddOne(cards, odd.id)) {
          lastRuleId = rule.id;
          return {
            cards,
            odd,
            reason: `ほかは みんな「${rule.label}」ナビアンだよ！`,
          };
        }
      }

      // Clean fallback with wings rule
      const fallbackRule = RULES[0];
      const group = ctx.rng.sample(allNavians.filter(fallbackRule.test), targetCount - 1);
      const odd = ctx.rng.pick(allNavians.filter((n) => !fallbackRule.test(n)));
      return {
        cards: ctx.rng.shuffle([...group, odd]),
        odd,
        reason: `ほかは みんな「${fallbackRule.label}」ナビアンだよ！`,
      };
    };

    const startRound = () => {
      if (timers.isDestroyed()) return;
      round += 1;
      ctx.onProgress(round, ctx.totalRounds);

      const { cards, odd, reason } = generateQuestion();
      cards.forEach((n) => ctx.onNavianSeen(n.id));

      let locked = false;
      let hadMistake = false;

      ctx.container.innerHTML = '';
      const root = document.createElement('div');
      root.className = 'mg-layout mg-odd';

      const banner = createBanner(
        'なかまはずれの ナビアンは だれかな？',
        'いろ・かたち・はね・ツノ・もようを よく くらべてみよう！',
      );
      root.appendChild(banner);

      const stage = document.createElement('div');
      stage.className = 'mg-stage odd-stage';

      const grid = document.createElement('div');
      grid.className = `odd-grid count-${cards.length}`;

      const feedbackEl = document.createElement('div');
      feedbackEl.className = 'mg-feedback';

      for (const navian of cards) {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'odd-card-btn anim-pop-in';
        btn.appendChild(createNavianImg(navian));

        btn.addEventListener('click', () => {
          if (locked) return;
          if (navian.id === odd.id) {
            locked = true;
            btn.classList.add('is-correct');
            const perfect = !hadMistake;
            if (perfect) {
              correctCount += 1;
              streak += 1;
              maxStreak = Math.max(maxStreak, streak);
            } else {
              streak = 0;
            }
            ctx.onAnswer(perfect);
            ctx.playSfx('correct');
            spawnSparkles(btn, 12);
            feedbackEl.textContent = `せいかい！ ${reason}`;
            feedbackEl.className = 'mg-feedback is-good';

            timers.setTimeout(() => {
              if (round >= ctx.totalRounds) {
                ctx.onComplete({
                  correctCount,
                  totalQuestions: ctx.totalRounds,
                  maxStreak,
                });
              } else {
                startRound();
              }
            }, 1450);
          } else {
            hadMistake = true;
            ctx.playSfx('wrong');
            btn.classList.remove('anim-shake');
            void btn.offsetWidth;
            btn.classList.add('anim-shake');
            feedbackEl.textContent = 'ちがうみたい！ みんなに 共通する とくちょうを さがそう';
            feedbackEl.className = 'mg-feedback is-try';
          }
        });

        grid.appendChild(btn);
      }

      stage.appendChild(grid);
      stage.appendChild(feedbackEl);
      root.appendChild(stage);
      ctx.container.appendChild(root);
    };

    startRound();

    return {
      destroy() {
        timers.destroy();
      },
    };
  },
};
