import { DIFFICULTY_CONFIGS } from '../../core/difficulty';
import { createNavianImg, getAllNavians } from '../../data/navian-data';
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
      // わかりやすさ重視: 同じ絵のくり返しと、大きさのくり返しだけ。
      // 色・形・もよう等の特徴ラベルで判断する規則は使わない。
      const families: Array<'abab' | 'abc' | 'aab' | 'size-ab'> =
        tier === 1
          ? ['abab', 'size-ab', 'abab']
          : tier === 2
            ? ['abab', 'abc', 'aab', 'size-ab']
            : ['abc', 'aab', 'abab', 'size-ab'];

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

      // ここには来ない（上の型で必ず返る）
      const [a, b] = ctx.rng.sample(allNavians, 2);
      return {
        sequence: [{ navian: a }, { navian: b }, { navian: a }, { navian: b }],
        answer: { navian: a },
        choices: ctx.rng.shuffle([{ navian: a }, { navian: b }]),
        ruleHint: '2しゅるいが こうごに ならんでいるよ！',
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
