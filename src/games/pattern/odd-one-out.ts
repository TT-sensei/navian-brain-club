import { DIFFICULTY_CONFIGS } from '../../core/difficulty';
import {
  ATTR_LABELS,
  createNavianImg,
  getAllNavians,
  getFamilies,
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
  { id: 'horns-0', label: 'ツノがない', test: (n) => n.features.hornCount === 0 },
  { id: 'horns-yes', label: 'ツノがある', test: (n) => n.features.hornCount > 0 },
  { id: 'horns-2', label: 'ツノが 2ほん', test: (n) => n.features.hornCount === 2 },
  { id: 'pat-plain', label: PATTERN_LABELS.plain, test: (n) => n.features.pattern === 'plain' },
  { id: 'pat-stripes', label: PATTERN_LABELS.stripes, test: (n) => n.features.pattern === 'stripes' },
  { id: 'pat-spots', label: PATTERN_LABELS.spots, test: (n) => n.features.pattern === 'spots' },
  { id: 'pat-star', label: PATTERN_LABELS.star, test: (n) => n.features.pattern === 'star' },
  { id: 'attr-fire', label: `${ATTR_LABELS.fire.label}の なかま`, test: (n) => n.attribute === 'fire' },
  { id: 'attr-water', label: `${ATTR_LABELS.water.label}の なかま`, test: (n) => n.attribute === 'water' },
  { id: 'attr-grass', label: `${ATTR_LABELS.grass.label}の なかま`, test: (n) => n.attribute === 'grass' },
  { id: 'attr-light', label: `${ATTR_LABELS.light.label}の なかま`, test: (n) => n.attribute === 'light' },
  { id: 'attr-dark', label: `${ATTR_LABELS.dark.label}の なかま`, test: (n) => n.attribute === 'dark' },
  { id: 'attr-wind', label: `${ATTR_LABELS.wind.label}の なかま`, test: (n) => n.attribute === 'wind' },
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

    const hasCompetingOddOne = (cards: NavianCharacter[], oddId: string): boolean => {
      for (const r of RULES) {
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

      // 進化ファミリー問題: 3たいは同じ系統の進化、1たいだけ別の系統
      if (cfg.tier >= 2 && targetCount === 4 && lastRuleId !== 'family' && ctx.rng.next() < 0.35) {
        const fam = ctx.rng.pick(getFamilies());
        const oddPool = getAllNavians().filter(
          (n) => !fam.some((f) => f.id === n.id),
        );
        for (let attempt = 0; attempt < 40; attempt++) {
          const odd = ctx.rng.pick(oddPool);
          const cards = ctx.rng.shuffle([...fam, odd]);
          if (!hasCompetingOddOne(cards, odd.id)) {
            lastRuleId = 'family';
            return {
              cards,
              odd,
              reason: 'ほかは みんな おなじ なかまの しんかだよ！',
            };
          }
        }
      }
      const eligibleRules = RULES.filter((r) => {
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
        'かたち・はね・ツノ・もようを よく くらべてみよう！',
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
