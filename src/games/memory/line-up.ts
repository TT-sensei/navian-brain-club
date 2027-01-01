import { DIFFICULTY_CONFIGS } from '../../core/difficulty';
import { createNavianImg, getAllNavians, getFamilyId } from '../../data/navian-data';
import type { NavianCharacter } from '../../types';
import { createBanner, spawnSparkles, TimerBag, type MinigameContext, type MinigameModule } from '../base';

/**
 * MEMORY 01: ナビアンならべ (line-up)
 * Navians appear one by one in sequence; player taps them in the exact same order.
 */
export const lineUpGame: MinigameModule = {
  id: 'line-up',
  mount(ctx: MinigameContext) {
    const timers = new TimerBag();
    const cfg = DIFFICULTY_CONFIGS[ctx.difficulty].lineUp;
    const allNavians = getAllNavians();

    let round = 0;
    let correctCount = 0;
    let streak = 0;
    let maxStreak = 0;

    const startRound = () => {
      if (timers.isDestroyed()) return;
      round += 1;
      ctx.onProgress(round, ctx.totalRounds);

      // Scale count gently across rounds within [minCount, maxCount]
      const span = cfg.maxCount - cfg.minCount;
      const seqLen = Math.min(
        allNavians.length,
        cfg.minCount + Math.floor(((round - 1) / Math.max(1, ctx.totalRounds - 1)) * (span + 0.5)),
      );

      // しょきゅうは似たすがたを避けて見分けやすく、上では似たすがたも混ぜる
      let sequence: NavianCharacter[] = ctx.rng.sample(allNavians, seqLen);
      if (cfg.decoys <= 1) {
        for (let i = 0; i < 20; i++) {
          const fams = new Set(sequence.map((n) => getFamilyId(n)));
          if (fams.size === sequence.length) break;
          sequence = ctx.rng.sample(allNavians, seqLen);
        }
      }
      sequence.forEach((n) => ctx.onNavianSeen(n.id));

      // Decoys for the selection tray (capped at available)
      const seqIds = new Set(sequence.map((n) => n.id));
      const remaining = allNavians.filter((n) => !seqIds.has(n.id));
      const similarDecoys = remaining.filter((n) =>
        sequence.some(
          (x) => getFamilyId(x) === getFamilyId(n) || x.features.color === n.features.color,
        ),
      );
      const decoys = ctx.rng.sample(
        cfg.decoys >= 2 && similarDecoys.length >= cfg.decoys ? similarDecoys : remaining,
        Math.min(cfg.decoys, remaining.length),
      );
      const choices = ctx.rng.shuffle([...sequence, ...decoys]);

      let phase: 'watch' | 'answer' | 'done' = 'watch';
      let cursor = 0;
      let hadMistake = false;
      let locked = false;

      ctx.container.innerHTML = '';
      const root = document.createElement('div');
      root.className = 'mg-layout mg-lineup';

      const banner = createBanner('でてくる じゅんばんを おぼえよう！', `${seqLen}たい でてくるよ`);
      root.appendChild(banner);

      const stage = document.createElement('div');
      stage.className = 'mg-stage lineup-stage';

      // Progress dots for watching phase
      const dotsRow = document.createElement('div');
      dotsRow.className = 'lineup-dots';
      const dotEls: HTMLElement[] = [];
      for (let i = 0; i < seqLen; i++) {
        const dot = document.createElement('div');
        dot.className = 'lineup-dot';
        dot.textContent = String(i + 1);
        dotsRow.appendChild(dot);
        dotEls.push(dot);
      }
      stage.appendChild(dotsRow);

      // Spotlight box for showing Navian one-by-one
      const spotlight = document.createElement('div');
      spotlight.className = 'lineup-spotlight';
      stage.appendChild(spotlight);

      // Answer slots strip (shown during answer phase)
      const answerStrip = document.createElement('div');
      answerStrip.className = 'lineup-answer-strip hidden';
      const slotEls: HTMLElement[] = [];
      for (let i = 0; i < seqLen; i++) {
        const slot = document.createElement('div');
        slot.className = 'lineup-slot';
        const num = document.createElement('span');
        num.className = 'lineup-slot-num';
        num.textContent = String(i + 1);
        slot.appendChild(num);
        answerStrip.appendChild(slot);
        slotEls.push(slot);
      }
      stage.appendChild(answerStrip);

      const feedbackEl = document.createElement('div');
      feedbackEl.className = 'mg-feedback';
      stage.appendChild(feedbackEl);

      root.appendChild(stage);

      // Choice tray (hidden during watch phase)
      const tray = document.createElement('div');
      tray.className = 'mg-choice-tray lineup-tray hidden';
      root.appendChild(tray);

      ctx.container.appendChild(root);

      const showNextInSequence = (idx: number) => {
        if (timers.isDestroyed()) return;
        if (idx >= seqLen) {
          // Transition to answer phase
          phase = 'answer';
          spotlight.classList.add('hidden');
          dotsRow.classList.add('hidden');
          answerStrip.classList.remove('hidden');
          tray.classList.remove('hidden');
          slotEls[0]?.classList.add('is-active');
          banner.querySelector('.question-banner-main')!.textContent =
            'おなじ じゅんばんで タップしよう！';
          const sub = banner.querySelector('.question-banner-sub');
          if (sub) sub.textContent = `1ばんめから じゅんに えらんでね`;
          return;
        }

        const navian = sequence[idx];
        dotEls.forEach((d, i) => {
          d.classList.toggle('is-current', i === idx);
          d.classList.toggle('is-done', i < idx);
        });

        spotlight.innerHTML = '';
        const card = document.createElement('div');
        card.className = 'lineup-spotlight-card anim-pop-in';
        const badge = document.createElement('div');
        badge.className = 'lineup-order-badge';
        badge.textContent = `${idx + 1}ばんめ`;
        card.appendChild(badge);
        card.appendChild(createNavianImg(navian, { className: 'lineup-spotlight-img' }));
        spotlight.appendChild(card);

        ctx.playSfx('pop', idx);

        timers.setTimeout(() => {
          spotlight.innerHTML = '';
          timers.setTimeout(() => showNextInSequence(idx + 1), cfg.gapMs);
        }, cfg.showMs);
      };

      // Build choice buttons
      const choiceBtns = new Map<string, HTMLButtonElement>();
      for (const navian of choices) {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'navian-choice-btn';
        btn.dataset.navianId = navian.id;
        btn.appendChild(createNavianImg(navian));

        btn.addEventListener('click', () => {
          if (phase !== 'answer' || locked || btn.disabled) return;
          const expected = sequence[cursor];
          if (navian.id === expected.id) {
            ctx.playSfx('tap', cursor);
            btn.disabled = true;
            btn.classList.add('is-used');

            const slot = slotEls[cursor];
            slot.classList.remove('is-active');
            slot.classList.add('is-filled');
            slot.innerHTML = '';
            const num = document.createElement('span');
            num.className = 'lineup-slot-num';
            num.textContent = String(cursor + 1);
            slot.appendChild(num);
            slot.appendChild(createNavianImg(navian, { className: 'lineup-slot-img' }));
            spawnSparkles(slot, 6);

            cursor += 1;
            if (cursor < seqLen) {
              slotEls[cursor].classList.add('is-active');
              feedbackEl.textContent = '';
            } else {
              // Round cleared!
              phase = 'done';
              locked = true;
              const perfectRound = !hadMistake;
              if (perfectRound) {
                correctCount += 1;
                streak += 1;
                maxStreak = Math.max(maxStreak, streak);
              } else {
                streak = 0;
              }
              ctx.onAnswer(perfectRound);
              ctx.playSfx('correct');
              feedbackEl.textContent = perfectRound
                ? 'すごい！ ぴったり せいかい！'
                : 'よく できたね！ つぎも がんばろう！';
              feedbackEl.className = 'mg-feedback is-good';
              spawnSparkles(answerStrip, 12);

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
            // Gentle retry prompt
            hadMistake = true;
            ctx.playSfx('wrong');
            btn.classList.remove('anim-shake');
            void btn.offsetWidth;
            btn.classList.add('anim-shake');
            feedbackEl.textContent = `おしい！ ${cursor + 1}ばんめは だれだったかな？`;
            feedbackEl.className = 'mg-feedback is-try';
          }
        });

        choiceBtns.set(navian.id, btn);
        tray.appendChild(btn);
      }

      // Kick off watching sequence after a short beat
      timers.setTimeout(() => showNextInSequence(0), 500);
    };

    startRound();

    return {
      destroy() {
        timers.destroy();
      },
    };
  },
};
