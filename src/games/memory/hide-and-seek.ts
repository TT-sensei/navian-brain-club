import { DIFFICULTY_CONFIGS } from '../../core/difficulty';
import { createNavianImg, getAllNavians, getFamilyId } from '../../data/navian-data';
import type { NavianCharacter } from '../../types';
import { createBanner, spawnSparkles, TimerBag, type MinigameContext, type MinigameModule } from '../base';

/**
 * MEMORY 02: ナビアンのかくれんぼ (hide-and-seek)
 * Multiple Navians appear; after observation, 1 or 2 hide. Player picks the missing Navian(s).
 */
export const hideAndSeekGame: MinigameModule = {
  id: 'hide-and-seek',
  mount(ctx: MinigameContext) {
    const timers = new TimerBag();
    const cfg = DIFFICULTY_CONFIGS[ctx.difficulty].hideAndSeek;
    const allNavians = getAllNavians();

    let round = 0;
    let correctCount = 0;
    let streak = 0;
    let maxStreak = 0;

    const startRound = () => {
      if (timers.isDestroyed()) return;
      round += 1;
      ctx.onProgress(round, ctx.totalRounds);

      let shown = ctx.rng.sample(allNavians, Math.min(cfg.totalShown, allNavians.length));
      if (cfg.choiceCount <= 4) {
        for (let i = 0; i < 20; i++) {
          if (new Set(shown.map((n) => getFamilyId(n))).size === shown.length) break;
          shown = ctx.rng.sample(allNavians, Math.min(cfg.totalShown, allNavians.length));
        }
      }
      shown.forEach((n) => ctx.onNavianSeen(n.id));

      const shuffledShown = ctx.rng.shuffle(shown);
      const hiddenList = shuffledShown.slice(0, cfg.hiddenCount);
      const remainingList = ctx.rng.shuffle(shuffledShown.slice(cfg.hiddenCount));
      const hiddenIds = new Set(hiddenList.map((n) => n.id));

      // Build choices: all hidden Navians + decoys (preferring Navians NOT in remainingList)
      const shownIds = new Set(shown.map((n) => n.id));
      const notShown = allNavians.filter((n) => !shownIds.has(n.id));
      const similarFirst = ctx.rng.shuffle(
        notShown.filter((n) =>
          hiddenList.some(
            (h) => getFamilyId(h) === getFamilyId(n) || h.features.color === n.features.color,
          ),
        ),
      );
      const decoyPool =
        cfg.choiceCount >= 5
          ? [...similarFirst, ...ctx.rng.shuffle(notShown), ...ctx.rng.shuffle(remainingList)]
          : [...ctx.rng.shuffle(notShown), ...ctx.rng.shuffle(remainingList)];
      const decoySeen = new Set<string>();
      const uniqueDecoys = decoyPool.filter((n) => {
        if (decoySeen.has(n.id)) return false;
        decoySeen.add(n.id);
        return true;
      });
      const neededDecoys = Math.max(2, cfg.choiceCount - hiddenList.length);
      const choices: NavianCharacter[] = ctx.rng.shuffle([
        ...hiddenList,
        ...uniqueDecoys.slice(0, neededDecoys),
      ]);

      let phase: 'observe' | 'curtain' | 'answer' | 'done' = 'observe';
      const foundIds = new Set<string>();
      let hadMistake = false;
      let observeTimerId = -1;

      ctx.container.innerHTML = '';
      const root = document.createElement('div');
      root.className = 'mg-layout mg-hide';

      const banner = createBanner(
        'だれが いるか よく おぼえてね！',
        `${shown.length}たいの ナビアンが あそんでいるよ`,
      );
      root.appendChild(banner);

      const stage = document.createElement('div');
      stage.className = 'mg-stage hide-stage';

      // Countdown bar + ready button
      const timerRow = document.createElement('div');
      timerRow.className = 'observe-controls';
      const barWrap = document.createElement('div');
      barWrap.className = 'observe-bar-wrap';
      const barFill = document.createElement('div');
      barFill.className = 'observe-bar-fill';
      barFill.style.animationDuration = `${cfg.observeMs}ms`;
      barWrap.appendChild(barFill);

      const readyBtn = document.createElement('button');
      readyBtn.type = 'button';
      readyBtn.className = 'pill-action-btn';
      readyBtn.textContent = 'おぼえた！';

      timerRow.appendChild(barWrap);
      timerRow.appendChild(readyBtn);
      stage.appendChild(timerRow);

      // Arena of Navians
      const arena = document.createElement('div');
      arena.className = `hide-arena count-${shown.length}`;
      for (const n of shown) {
        const card = document.createElement('div');
        card.className = 'hide-navian-card anim-pop-in';
        card.appendChild(createNavianImg(n));
        arena.appendChild(card);
      }
      stage.appendChild(arena);

      const curtain = document.createElement('div');
      curtain.className = 'stage-curtain hidden';
      curtain.innerHTML = '<div class="curtain-text">かくれんぼ スタート！</div>';
      stage.appendChild(curtain);

      const feedbackEl = document.createElement('div');
      feedbackEl.className = 'mg-feedback';
      stage.appendChild(feedbackEl);

      root.appendChild(stage);

      const tray = document.createElement('div');
      tray.className = 'mg-choice-tray hidden';
      root.appendChild(tray);

      ctx.container.appendChild(root);

      const enterAnswerPhase = () => {
        if (phase !== 'observe' || timers.isDestroyed()) return;
        phase = 'curtain';
        if (observeTimerId !== -1) timers.clear(observeTimerId);
        timerRow.classList.add('hidden');
        curtain.classList.remove('hidden');
        ctx.playSfx('pop', 2);

        timers.setTimeout(() => {
          phase = 'answer';
          curtain.classList.add('hidden');

          // Re-render only remaining Navians (plus ? mystery slots for hidden count)
          arena.innerHTML = '';
          arena.className = `hide-arena count-${remainingList.length + hiddenList.length}`;
          for (const n of remainingList) {
            const card = document.createElement('div');
            card.className = 'hide-navian-card';
            card.appendChild(createNavianImg(n));
            arena.appendChild(card);
          }
          for (let i = 0; i < hiddenList.length; i++) {
            const ghost = document.createElement('div');
            ghost.className = 'hide-navian-card is-missing-slot';
            ghost.dataset.slotIndex = String(i);
            ghost.innerHTML = '<span class="missing-q">？</span>';
            arena.appendChild(ghost);
          }

          banner.querySelector('.question-banner-main')!.textContent =
            hiddenList.length === 1
              ? 'かくれた ナビアンは だれかな？'
              : `かくれた ${hiddenList.length}たいを みつけよう！`;
          const sub = banner.querySelector('.question-banner-sub');
          if (sub) {
            sub.textContent =
              hiddenList.length === 1
                ? 'したから 1たい えらんでね'
                : `のこり ${hiddenList.length}たい えらんでね`;
          }

          tray.classList.remove('hidden');
        }, 720);
      };

      readyBtn.addEventListener('click', () => {
        ctx.playSfx('tap');
        enterAnswerPhase();
      });

      observeTimerId = timers.setTimeout(enterAnswerPhase, cfg.observeMs);

      for (const navian of choices) {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'navian-choice-btn';
        btn.appendChild(createNavianImg(navian));

        btn.addEventListener('click', () => {
          if (phase !== 'answer' || btn.disabled) return;

          if (hiddenIds.has(navian.id)) {
            btn.disabled = true;
            btn.classList.add('is-correct');
            foundIds.add(navian.id);
            ctx.playSfx('tap', foundIds.size);
            spawnSparkles(btn, 8);

            // Fill one missing slot with the found Navian
            const slot = arena.querySelector('.is-missing-slot');
            if (slot) {
              slot.classList.remove('is-missing-slot');
              slot.classList.add('is-found-slot', 'anim-pop-in');
              slot.innerHTML = '';
              slot.appendChild(createNavianImg(navian));
            }

            const left = hiddenList.length - foundIds.size;
            if (left > 0) {
              const sub = banner.querySelector('.question-banner-sub');
              if (sub) sub.textContent = `あと ${left}たい かくれているよ！`;
              feedbackEl.textContent = 'みつけた！ あと1たい さがそう！';
              feedbackEl.className = 'mg-feedback is-good';
            } else {
              phase = 'done';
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
              feedbackEl.textContent = perfect
                ? 'ばっちり！ みんな みつけたね！'
                : 'みつけたよ！ つぎも がんばろう！';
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
              }, 1150);
            }
          } else {
            hadMistake = true;
            ctx.playSfx('wrong');
            btn.classList.remove('anim-shake');
            void btn.offsetWidth;
            btn.classList.add('anim-shake');
            feedbackEl.textContent = 'ちがうみたい！ さっき いた子を おもいだしてね';
            feedbackEl.className = 'mg-feedback is-try';
          }
        });

        tray.appendChild(btn);
      }
    };

    startRound();

    return {
      destroy() {
        timers.destroy();
      },
    };
  },
};
