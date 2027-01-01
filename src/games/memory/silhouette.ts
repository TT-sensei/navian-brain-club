import { DIFFICULTY_CONFIGS } from '../../core/difficulty';
import { createNavianImg, getAllNavians, getEvolutionFamily } from '../../data/navian-data';
import type { NavianCharacter } from '../../types';
import {
  createBanner,
  spawnSparkles,
  TimerBag,
  type MinigameContext,
  type MinigameModule,
} from '../base';

function similarityScore(a: NavianCharacter, b: NavianCharacter): number {
  let score = 0;
  if (a.features.shape === b.features.shape) score += 3;
  if (a.features.hasWings === b.features.hasWings) score += 2;
  if (a.features.hornCount === b.features.hornCount) score += 2;
  if (a.features.size === b.features.size) score += 1;
  return score;
}

/**
 * MEMORY 04: ナビアンシルエット (silhouette)
 * Identify the Navian from its dark silhouette among multiple choices.
 * Reveals the full-color Navian with sparkle celebration upon correct answer.
 */
export const silhouetteGame: MinigameModule = {
  id: 'silhouette',
  mount(ctx: MinigameContext) {
    const timers = new TimerBag();
    const cfg = DIFFICULTY_CONFIGS[ctx.difficulty].silhouette;
    const allNavians = getAllNavians();

    let round = 0;
    let correctCount = 0;
    let streak = 0;
    let maxStreak = 0;
    const recentTargetIds: string[] = [];

    const startRound = () => {
      if (timers.isDestroyed()) return;
      round += 1;
      ctx.onProgress(round, ctx.totalRounds);

      // Avoid repeating the same target consecutively
      const targetPool = allNavians.filter((n) => !recentTargetIds.includes(n.id));
      const target = ctx.rng.pick(targetPool.length > 0 ? targetPool : allNavians);
      recentTargetIds.push(target.id);
      if (recentTargetIds.length > 3) recentTargetIds.shift();

      ctx.onNavianSeen(target.id);

      const others = allNavians.filter((n) => n.id !== target.id);
      const neededDistractors = Math.min(cfg.choiceCount - 1, others.length);

      let distractors: NavianCharacter[];
      const familyOthers = getEvolutionFamily(target).filter((n) => n.id !== target.id);
      if (cfg.similarDistractors) {
        // 同じ系統の進化系を先に入れて、進化の見分けを問う
        const ranked = ctx.rng
          .shuffle(others.filter((n) => !familyOthers.some((f) => f.id === n.id)))
          .sort((a, b) => similarityScore(b, target) - similarityScore(a, target));
        distractors = [...ctx.rng.shuffle(familyOthers), ...ranked].slice(0, neededDistractors);
      } else if (cfg.choiceCount >= 4) {
        // ふつう: 同じ系統を1たいだけ混ぜる
        const rest = ctx.rng.sample(
          others.filter((n) => !familyOthers.some((f) => f.id === n.id)),
          neededDistractors - 1,
        );
        distractors = [ctx.rng.pick(familyOthers), ...rest];
      } else {
        // しょきゅう: 同じ系統は入れず、見分けやすく
        distractors = ctx.rng.sample(
          others.filter((n) => !familyOthers.some((f) => f.id === n.id)),
          neededDistractors,
        );
      }

      const choices = ctx.rng.shuffle([target, ...distractors]);
      choices.forEach((n) => ctx.onNavianSeen(n.id));

      // Optional subtle playful rotation/flip on MASTER
      const angle = cfg.rotated ? ctx.rng.pick([-16, -10, 10, 16]) : 0;
      const flipX = cfg.rotated && ctx.rng.next() < 0.45 ? -1 : 1;

      let answered = false;
      let hadMistake = false;

      ctx.container.innerHTML = '';
      const root = document.createElement('div');
      root.className = 'mg-layout mg-silhouette';

      const banner = createBanner(
        'この シルエットは だれかな？',
        'かたち・ツノ・はねを よく みて えらんでね！',
      );
      root.appendChild(banner);

      const stage = document.createElement('div');
      stage.className = 'mg-stage silhouette-stage';

      const card = document.createElement('div');
      card.className = 'silhouette-spotlight-card anim-pop-in';

      const silImg = createNavianImg(target, {
        silhouette: true,
        className: 'silhouette-main-img',
      });
      if (angle !== 0 || flipX !== 1) {
        silImg.style.transform = `scaleX(${flipX}) rotate(${angle}deg)`;
      }
      card.appendChild(silImg);

      const revealName = document.createElement('div');
      revealName.className = 'silhouette-name-pill hidden';
      revealName.textContent = `${target.name} だったよ！`;
      card.appendChild(revealName);

      stage.appendChild(card);

      const feedbackEl = document.createElement('div');
      feedbackEl.className = 'mg-feedback';
      stage.appendChild(feedbackEl);

      root.appendChild(stage);

      const tray = document.createElement('div');
      tray.className = 'mg-choice-tray silhouette-tray';

      for (const navian of choices) {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'navian-choice-btn silhouette-choice-btn';
        btn.appendChild(createNavianImg(navian));

        btn.addEventListener('click', () => {
          if (answered || btn.disabled) return;

          if (navian.id === target.id) {
            answered = true;
            btn.classList.add('is-correct');

            // Reveal the true Navian!
            silImg.classList.remove('is-silhouette');
            silImg.style.transform = '';
            card.classList.add('is-revealed');
            revealName.classList.remove('hidden');
            revealName.classList.add('anim-pop-in');

            const perfect = !hadMistake;
            if (perfect) {
              correctCount += 1;
              streak += 1;
              maxStreak = Math.max(maxStreak, streak);
            } else {
              streak = 0;
            }
            ctx.onAnswer(perfect);
            ctx.playSfx('reveal');
            spawnSparkles(card, 14);
            spawnSparkles(btn, 8);

            feedbackEl.textContent = perfect
              ? `せいかい！ 「${target.name}」だったよ！`
              : `みつけたね！ 「${target.name}」だよ！`;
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
            btn.disabled = true;
            btn.classList.add('is-used');
            ctx.playSfx('wrong');
            btn.classList.remove('anim-shake');
            void btn.offsetWidth;
            btn.classList.add('anim-shake');
            feedbackEl.textContent = 'おしい！ ツノや はねの かたちを よく みてね！';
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
