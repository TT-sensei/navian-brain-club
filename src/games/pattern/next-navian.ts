import { DIFFICULTY_CONFIGS } from '../../core/difficulty';
import {
  ATTR_LABELS,
  COLOR_LABELS,
  createNavianImg,
  getAllNavians,
  getEvolutionFamily,
  getFamilies,
  getFamilyId,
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
        'abab' | 'abc' | 'aab' | 'size-ab' | 'wings-ab' | 'shape-ab' | 'color-abc' | 'evo-up' | 'evo-cycle'
      > =
        tier === 1
          ? ['abab', 'size-ab', 'abab', 'evo-up']
          : tier === 2
            ? ['abc', 'aab', 'size-ab', 'wings-ab', 'evo-up']
            : tier === 3
              ? ['abc', 'aab', 'wings-ab', 'shape-ab', 'color-abc', 'evo-up', 'evo-cycle']
              : ['aab', 'wings-ab', 'shape-ab', 'color-abc', 'evo-cycle', 'evo-up'];

      // 同じ型の問題が続かないようにする
      let family = ctx.rng.pick(families);
      for (let i = 0; i < 6 && family === lastFamily; i++) family = ctx.rng.pick(families);
      lastFamily = family;

      if (family === 'evo-up' || family === 'evo-cycle') {
        // 進化の順番: しんかまえ→エボル→ラスエボ（evo-cycleは次の系統へつづく）
        const fams = ctx.rng.shuffle(getFamilies());
        const famA = fams[0];
        const famB = fams[1];
        const seqNavians =
          family === 'evo-up'
            ? [famA[0], famA[1]]
            : [famA[0], famA[1], famA[2], famB[0], famB[1]];
        const answerNavian = family === 'evo-up' ? famA[2] : famB[2];
        const seq: PatternItem[] = seqNavians.map((navian) => ({ navian }));
        const answer: PatternItem = { navian: answerNavian };
        // まぎらわしい選択肢: 同じ系統の前の段階＋別の系統のラスエボ
        const decoyPool = [
          ...getEvolutionFamily(answerNavian).filter((n) => n.id !== answerNavian.id),
          ...fams.slice(2).map((f) => f[2]),
        ];
        const decoys = ctx.rng
          .sample(decoyPool, cfg.choiceCount - 1)
          .map((navian) => ({ navian }));
        return {
          sequence: seq,
          answer,
          choices: ctx.rng.shuffle([answer, ...decoys]),
          ruleHint:
            family === 'evo-up'
              ? 'しんかまえ→エボル→ラスエボの じゅんばんだよ！'
              : 'しんかの じゅんばんが くりかえしているよ！',
        };
      }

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
            (getFamilyId(n) === getFamilyId(answer.navian) ||
              n.attribute === answer.navian.attribute),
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
        // Round / Triangle alternating using distinct Navians
        const rounds = ctx.rng.shuffle(allNavians.filter((n) => n.features.shape === 'round'));
        const tris = ctx.rng.shuffle(allNavians.filter((n) => n.features.shape === 'triangle'));
        const nonRounds = ctx.rng.shuffle(allNavians.filter((n) => n.features.shape !== 'round'));
        const seq: PatternItem[] = [
          { navian: rounds[0] },
          { navian: tris[0] },
          { navian: rounds[1] },
          { navian: tris[1] },
        ];
        const answer: PatternItem = { navian: rounds[2] };
        const decoys = nonRounds
          .filter((n) => n.id !== tris[0].id && n.id !== tris[1].id)
          .slice(0, cfg.choiceCount - 1)
          .map((n) => ({ navian: n }));
        return {
          sequence: seq,
          answer,
          choices: ctx.rng.shuffle([answer, ...decoys]),
          ruleHint: `「${SHAPE_LABELS.round}・${SHAPE_LABELS.triangle}」が こうごに ならんでいるよ！`,
        };
      }

      // color-abc: 3 attributes/colors repeating using distinct Navians of each attribute
      const attrOrder = ctx.rng.sample(['fire', 'water', 'grass', 'light', 'dark', 'wind'] as const, 3);
      const byAttr = attrOrder.map((a) =>
        ctx.rng.shuffle(allNavians.filter((n) => n.attribute === a)),
      );
      const seq: PatternItem[] = [
        { navian: byAttr[0][0] },
        { navian: byAttr[1][0] },
        { navian: byAttr[2][0] },
        { navian: byAttr[0][1] },
        { navian: byAttr[1][1] },
      ];
      const answer: PatternItem = { navian: byAttr[2][1] };
      const targetAttr = attrOrder[2];
      const decoys = ctx.rng
        .sample(
          allNavians.filter((n) => n.attribute !== targetAttr),
          cfg.choiceCount - 1,
        )
        .map((n) => ({ navian: n }));
      return {
        sequence: seq,
        answer,
        choices: ctx.rng.shuffle([answer, ...decoys]),
        ruleHint: `${COLOR_LABELS[byAttr[0][0].features.color]}・${COLOR_LABELS[byAttr[1][0].features.color]}・${COLOR_LABELS[byAttr[2][0].features.color]}（${ATTR_LABELS[targetAttr].label}）の じゅんばんだよ！`,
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
