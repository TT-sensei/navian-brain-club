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

interface PatternItem {
  navian: NavianCharacter;
  visualSize?: 'small' | 'large';
}

interface PatternQuestion {
  sequence: PatternItem[];
  answer: PatternItem;
  choices: PatternItem[];
  ruleHint: string;
}

/**
 * PATTERN 01: つぎのナビアン (next-navian)
 * Generates unambiguous repeating/feature patterns where EXACTLY ONE choice fits the rule.
 */
export const nextNavianGame: MinigameModule = {
  id: 'next-navian',
  mount(ctx: MinigameContext) {
    const timers = new TimerBag();
    const cfg = DIFFICULTY_CONFIGS[ctx.difficulty].nextNavian;
    const allNavians = getAllNavians();

    let round = 0;
    let lastFamily = '';
    let correctCount = 0;
    let streak = 0;
    let maxStreak = 0;

    const buildQuestion = (): PatternQuestion => {
      const tier = cfg.tier;

      // Pick a rule family based on difficulty tier
      const families: Array<
        | 'abab'
        | 'abc'
        | 'aab'
        | 'size-ab'
        | 'wings-ab'
        | 'shape-ab'
        | 'horns-ab'
        | 'pattern-ab'
        | 'color-abc'
      > =
        tier === 1
          ? ['abab', 'size-ab', 'abab', 'wings-ab']
          : tier === 2
            ? ['abc', 'aab', 'size-ab', 'wings-ab', 'horns-ab']
            : tier === 3
              ? ['abc', 'aab', 'wings-ab', 'shape-ab', 'color-abc', 'horns-ab']
              : ['aab', 'wings-ab', 'shape-ab', 'color-abc', 'horns-ab', 'pattern-ab'];

      // 同じ型の問題が続かないようにする
      let family = ctx.rng.pick(families);
      for (let i = 0; i < 6 && family === lastFamily; i++) family = ctx.rng.pick(families);
      lastFamily = family;

      if (family === 'abab') {
        const [a, b] = ctx.rng.sample(allNavians, 2);
        const len = cfg.seqLength;
        const seq: PatternItem[] = [];
        for (let i = 0; i < len; i++) {
          seq.push({ navian: i % 2 === 0 ? a : b });
        }
        const answer: PatternItem = { navian: len % 2 === 0 ? a : b };
        const similar = allNavians.filter(
          (n) =>
            n.id !== answer.navian.id &&
            (n.features.color === answer.navian.features.color ||
              n.features.shape === answer.navian.features.shape),
        );
        const decoys = ctx.rng
          .sample(
            similar.length >= cfg.choiceCount - 1
              ? similar
              : allNavians.filter((n) => n.id !== answer.navian.id),
            cfg.choiceCount - 1,
          )
          .map((n) => ({ navian: n }));
        // Always include the other partner in choices for real thinking
        const other = answer.navian.id === a.id ? b : a;
        const finalDecoys = [
          { navian: other },
          ...decoys.filter((d) => d.navian.id !== other.id),
        ].slice(0, cfg.choiceCount - 1);
        return {
          sequence: seq,
          answer,
          choices: ctx.rng.shuffle([answer, ...finalDecoys]),
          ruleHint: '2しゅるいが こうごに ならんでいるよ！',
        };
      }

      if (family === 'abc') {
        const [a, b, c] = ctx.rng.sample(allNavians, 3);
        const unit = [a, b, c];
        const len = Math.max(5, cfg.seqLength);
        const seq: PatternItem[] = [];
        for (let i = 0; i < len; i++) {
          seq.push({ navian: unit[i % 3] });
        }
        const answer: PatternItem = { navian: unit[len % 3] };
        const others = unit.filter((n) => n.id !== answer.navian.id);
        const extra = allNavians.filter((n) => !unit.some((u) => u.id === n.id));
        const decoys = [...others, ...ctx.rng.sample(extra, 2)]
          .slice(0, cfg.choiceCount - 1)
          .map((n) => ({ navian: n }));
        return {
          sequence: seq,
          answer,
          choices: ctx.rng.shuffle([answer, ...decoys]),
          ruleHint: '3たいの じゅんばんで くりかえしているよ！',
        };
      }

      if (family === 'aab') {
        const [a, b] = ctx.rng.sample(allNavians, 2);
        const unit = [a, a, b];
        const len = Math.max(5, cfg.seqLength);
        const seq: PatternItem[] = [];
        for (let i = 0; i < len; i++) {
          seq.push({ navian: unit[i % 3] });
        }
        const answer: PatternItem = { navian: unit[len % 3] };
        const other = answer.navian.id === a.id ? b : a;
        const extra = ctx.rng.sample(
          allNavians.filter((n) => n.id !== a.id && n.id !== b.id),
          2,
        );
        const decoys = [other, ...extra].slice(0, cfg.choiceCount - 1).map((n) => ({ navian: n }));
        return {
          sequence: seq,
          answer,
          choices: ctx.rng.shuffle([answer, ...decoys]),
          ruleHint: '「おなじ2たい・ちがう1たい」の くりかえしだよ！',
        };
      }

      if (family === 'size-ab') {
        // Same Navian alternating large / small (or large / small / small on higher tier)
        const n = ctx.rng.pick(allNavians);
        const unit: Array<'large' | 'small'> =
          tier >= 3 ? ['large', 'small', 'small'] : ['large', 'small'];
        const len = Math.max(4, cfg.seqLength);
        const seq: PatternItem[] = [];
        for (let i = 0; i < len; i++) {
          seq.push({ navian: n, visualSize: unit[i % unit.length] });
        }
        const ansSize = unit[len % unit.length];
        const otherSize: 'large' | 'small' = ansSize === 'large' ? 'small' : 'large';
        const answer: PatternItem = { navian: n, visualSize: ansSize };
        const otherNavian = ctx.rng.pick(allNavians.filter((x) => x.id !== n.id));
        const decoys: PatternItem[] = [
          { navian: n, visualSize: otherSize },
          { navian: otherNavian, visualSize: ansSize },
          { navian: otherNavian, visualSize: otherSize },
        ].slice(0, cfg.choiceCount - 1);
        return {
          sequence: seq,
          answer,
          choices: ctx.rng.shuffle([answer, ...decoys]),
          ruleHint:
            tier >= 3
              ? '「おおきい・ちいさい・ちいさい」の じゅんばんだよ！'
              : 'おおきい・ちいさいが こうごに ならんでいるよ！',
        };
      }

      if (family === 'wings-ab') {
        // Feature rule: hasWings true / false alternating with different Navians
        const winged = ctx.rng.shuffle(allNavians.filter((n) => n.features.hasWings));
        const noWing = ctx.rng.shuffle(allNavians.filter((n) => !n.features.hasWings));
        const len = 4;
        const seq: PatternItem[] = [
          { navian: winged[0] },
          { navian: noWing[0] },
          { navian: winged[1] },
          { navian: noWing[1] },
        ];
        // Next must have wings (index 4 is even -> winged)
        const answer: PatternItem = { navian: winged[2] };
        // Guarantee ALL decoys do NOT have wings so answer is 100% unique
        const decoys = noWing
          .slice(2, 2 + cfg.choiceCount - 1)
          .map((n) => ({ navian: n }));
        return {
          sequence: seq,
          answer,
          choices: ctx.rng.shuffle([answer, ...decoys]),
          ruleHint: '「はねあり・はねなし」が こうごに ならんでいるよ！',
        };
      }

      if (family === 'shape-ab') {
        // 2つの形が交互に並ぶ（形の組み合わせは毎回変わる）
        const shapePairs = [
          ['round', 'triangle'],
          ['round', 'square'],
          ['triangle', 'star'],
          ['round', 'star'],
          ['square', 'triangle'],
        ] as const;
        const [shapeA, shapeB] = ctx.rng.pick(shapePairs);
        const groupA = ctx.rng.shuffle(allNavians.filter((n) => n.features.shape === shapeA));
        const groupB = ctx.rng.shuffle(allNavians.filter((n) => n.features.shape === shapeB));
        const nonA = ctx.rng.shuffle(allNavians.filter((n) => n.features.shape !== shapeA));
        const seq: PatternItem[] = [
          { navian: groupA[0] },
          { navian: groupB[0] },
          { navian: groupA[1] },
          { navian: groupB[1] },
        ];
        const answer: PatternItem = { navian: groupA[2] };
        const decoys = nonA
          .filter((n) => n.id !== groupB[0].id && n.id !== groupB[1].id)
          .slice(0, cfg.choiceCount - 1)
          .map((n) => ({ navian: n }));
        return {
          sequence: seq,
          answer,
          choices: ctx.rng.shuffle([answer, ...decoys]),
          ruleHint: `「${SHAPE_LABELS[shapeA]}・${SHAPE_LABELS[shapeB]}」が こうごに ならんでいるよ！`,
        };
      }

      if (family === 'horns-ab') {
        // Feature rule: horns / no horns alternating with different Navians
        const horned = ctx.rng.shuffle(allNavians.filter((n) => n.features.hornCount > 0));
        const noHorn = ctx.rng.shuffle(allNavians.filter((n) => n.features.hornCount === 0));
        const seq: PatternItem[] = [
          { navian: horned[0] },
          { navian: noHorn[0] },
          { navian: horned[1] },
          { navian: noHorn[1] },
        ];
        const answer: PatternItem = { navian: horned[2] };
        const decoys = noHorn
          .slice(2, 2 + cfg.choiceCount - 1)
          .map((n) => ({ navian: n }));
        return {
          sequence: seq,
          answer,
          choices: ctx.rng.shuffle([answer, ...decoys]),
          ruleHint: '「ツノあり・ツノなし」が こうごに ならんでいるよ！',
        };
      }

      if (family === 'pattern-ab') {
        // 2つのもようが交互に並ぶ（もようの組み合わせは毎回変わる）
        const patternPairs = [
          ['spots', 'plain'],
          ['star', 'plain'],
          ['stripes', 'spots'],
          ['star', 'spots'],
          ['stripes', 'plain'],
        ] as const;
        const [patA, patB] = ctx.rng.pick(patternPairs);
        const groupA = ctx.rng.shuffle(allNavians.filter((n) => n.features.pattern === patA));
        const groupB = ctx.rng.shuffle(allNavians.filter((n) => n.features.pattern === patB));
        const seq: PatternItem[] = [
          { navian: groupA[0] },
          { navian: groupB[0] },
          { navian: groupA[1] },
          { navian: groupB[1] },
        ];
        const answer: PatternItem = { navian: groupA[2] };
        const decoys = groupB
          .slice(2, 2 + cfg.choiceCount - 1)
          .map((n) => ({ navian: n }));
        return {
          sequence: seq,
          answer,
          choices: ctx.rng.shuffle([answer, ...decoys]),
          ruleHint: `「${PATTERN_LABELS[patA]}・${PATTERN_LABELS[patB]}」が こうごに ならんでいるよ！`,
        };
      }

      // color-abc: 3 colors repeating using distinct Navians of each color
      const colorOrder = ctx.rng.sample(
        ['red', 'blue', 'green', 'yellow', 'purple', 'pink', 'white'] as const,
        3,
      );
      const byColor = colorOrder.map((c) =>
        ctx.rng.shuffle(allNavians.filter((n) => n.features.color === c)),
      );
      const seq: PatternItem[] = [
        { navian: byColor[0][0] },
        { navian: byColor[1][0] },
        { navian: byColor[2][0] },
        { navian: byColor[0][1] },
        { navian: byColor[1][1] },
      ];
      const answer: PatternItem = { navian: byColor[2][1] };
      const targetColor = colorOrder[2];
      const decoys = ctx.rng
        .sample(
          allNavians.filter((n) => n.features.color !== targetColor),
          cfg.choiceCount - 1,
        )
        .map((n) => ({ navian: n }));
      return {
        sequence: seq,
        answer,
        choices: ctx.rng.shuffle([answer, ...decoys]),
        ruleHint: `${COLOR_LABELS[colorOrder[0]]}・${COLOR_LABELS[colorOrder[1]]}・${COLOR_LABELS[colorOrder[2]]}の じゅんばんだよ！`,
      };
    };

    const startRound = () => {
      if (timers.isDestroyed()) return;
      round += 1;
      ctx.onProgress(round, ctx.totalRounds);

      const q = buildQuestion();
      q.sequence.forEach((item) => ctx.onNavianSeen(item.navian.id));
      ctx.onNavianSeen(q.answer.navian.id);

      let locked = false;
      let hadMistake = false;

      ctx.container.innerHTML = '';
      const root = document.createElement('div');
      root.className = 'mg-layout mg-pattern';

      const banner = createBanner(
        '「？」にはいる ナビアンは どれかな？',
        'ならびかたの きまりを みつけよう！',
      );
      root.appendChild(banner);

      const stage = document.createElement('div');
      stage.className = 'mg-stage pattern-stage';

      const seqRow = document.createElement('div');
      seqRow.className = 'pattern-seq-row';
      for (const item of q.sequence) {
        const cell = document.createElement('div');
        cell.className = `pattern-cell anim-pop-in ${item.visualSize ? `size-${item.visualSize}` : ''}`;
        cell.appendChild(createNavianImg(item.navian));
        seqRow.appendChild(cell);
      }

      const qSlot = document.createElement('div');
      qSlot.className = 'pattern-cell is-question-slot';
      qSlot.innerHTML = '<span class="pattern-q-mark">？</span>';
      seqRow.appendChild(qSlot);
      stage.appendChild(seqRow);

      const feedbackEl = document.createElement('div');
      feedbackEl.className = 'mg-feedback';
      stage.appendChild(feedbackEl);

      root.appendChild(stage);

      const tray = document.createElement('div');
      tray.className = 'mg-choice-tray';

      const isSameItem = (a: PatternItem, b: PatternItem) =>
        a.navian.id === b.navian.id && (a.visualSize ?? 'normal') === (b.visualSize ?? 'normal');

      for (const choice of q.choices) {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = `navian-choice-btn ${choice.visualSize ? `size-${choice.visualSize}` : ''}`;
        btn.appendChild(createNavianImg(choice.navian));

        btn.addEventListener('click', () => {
          if (locked) return;
          if (isSameItem(choice, q.answer)) {
            locked = true;
            btn.classList.add('is-correct');
            qSlot.classList.remove('is-question-slot');
            qSlot.classList.add('is-answered', 'anim-pop-in');
            if (choice.visualSize) qSlot.classList.add(`size-${choice.visualSize}`);
            qSlot.innerHTML = '';
            qSlot.appendChild(createNavianImg(choice.navian));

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
            spawnSparkles(qSlot, 12);
            feedbackEl.textContent = `せいかい！ ${q.ruleHint}`;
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
            }, 1350);
          } else {
            hadMistake = true;
            ctx.playSfx('wrong');
            btn.classList.remove('anim-shake');
            void btn.offsetWidth;
            btn.classList.add('anim-shake');
            feedbackEl.textContent = 'おしい！ まえの ならびを もういちど みてみよう';
            feedbackEl.className = 'mg-feedback is-try';
          }
        });

        tray.appendChild(btn);
      }

      root.appendChild(tray);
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
