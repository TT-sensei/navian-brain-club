import { DIFFICULTY_CONFIGS } from '../../core/difficulty';
import { createNavianImg, getFamilies, getFamilyId } from '../../data/navian-data';
import type { NavianCharacter } from '../../types';
import { createBanner, spawnSparkles, TimerBag, type MinigameContext, type MinigameModule } from '../base';

/**
 * PATTERN 02: ちがうナビアン (odd-one-out)
 * わかりやすさ重視: 4枚のうち3枚は同じ家族（進化3段階のすがた）、
 * 1枚だけ別の家族の子。色・形などの特徴ラベルでは判断させず、
 * 「3たいは おなじ なかま」という見た目だけで分かる形にする。
 * 難易度は、別の子の似通い具合（似ていない→似ている）で調整する。
 * 特徴データは似た子の選定（内部の難易度調整）にだけ使う。
 */
export const oddOneOutGame: MinigameModule = {
  id: 'odd-one-out',
  mount(ctx: MinigameContext) {
    const timers = new TimerBag();
    const cfg = DIFFICULTY_CONFIGS[ctx.difficulty].oddOneOut;
    const families = getFamilies().filter((f) => f.length === 3);
    const allNavians = families.flat();

    let round = 0;
    let lastFamilyId = '';
    let correctCount = 0;
    let streak = 0;
    let maxStreak = 0;

    // 家族への似通い具合（内部の難易度調整用。お題の言葉には出さない）
    const similarityToFamily = (n: NavianCharacter, family: NavianCharacter[]): number => {
      let best = 0;
      for (const m of family) {
        let score = 0;
        if (n.features.color === m.features.color) score += 2;
        if (n.features.shape === m.features.shape) score += 2;
        if (n.features.hasWings === m.features.hasWings) score += 1;
        if (n.features.hornCount === m.features.hornCount) score += 1;
        if (n.features.pattern === m.features.pattern) score += 1;
        best = Math.max(best, score);
      }
      return best;
    };

    const generateQuestion = (): { cards: NavianCharacter[]; odd: NavianCharacter } => {
      let family = ctx.rng.pick(families);
      for (let i = 0; i < 6 && getFamilyId(family[0]) === lastFamilyId; i++) {
        family = ctx.rng.pick(families);
      }
      lastFamilyId = getFamilyId(family[0]);

      const others = allNavians
        .filter((n) => getFamilyId(n) !== lastFamilyId)
        .map((n) => ({ n, score: similarityToFamily(n, family) }))
        .sort((a, b) => a.score - b.score);

      // しょきゅうは似ていない子、上ほど似た子。ただし一番似た子までは
      // 寄せすぎない（モヤモヤ回避のため上位の少し手前まで）
      const len = others.length;
      const pool =
        cfg.tier === 1
          ? others.slice(0, Math.max(4, Math.floor(len / 4)))
          : cfg.tier === 2
            ? others.slice(Math.floor(len / 4), Math.floor(len / 2))
            : cfg.tier === 3
              ? others.slice(Math.floor(len / 2), Math.floor((len * 3) / 4))
              : others.slice(Math.floor((len * 3) / 4), Math.max(Math.floor((len * 3) / 4) + 1, len - 4));
      const odd = ctx.rng.pick(pool.length > 0 ? pool : others).n;

      return { cards: ctx.rng.shuffle([...family, odd]), odd };
    };

    const startRound = () => {
      if (timers.isDestroyed()) return;
      round += 1;
      ctx.onProgress(round, ctx.totalRounds);

      const { cards, odd } = generateQuestion();
      cards.forEach((n) => ctx.onNavianSeen(n.id));

      let locked = false;
      let hadMistake = false;

      ctx.container.innerHTML = '';
      const root = document.createElement('div');
      root.className = 'mg-layout mg-odd';

      const banner = createBanner(
        'なかまはずれは どれ？',
        '3たいは おなじ なかまだよ。ちがう子を タップしよう！',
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
            feedbackEl.textContent = 'せいかい！ ほかは みんな おなじ なかまだよ！';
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
            feedbackEl.textContent = 'ちがうみたい！ この子は なかまだよ';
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
