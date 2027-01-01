import type { SfxKind } from '../../core/audio';
import { DIFFICULTY_CONFIGS } from '../../core/difficulty';
import { createNavianImg, getAllNavians } from '../../data/navian-data';
import {
  createBanner,
  spawnSparkles,
  TimerBag,
  type MinigameContext,
  type MinigameModule,
} from '../base';

type StepAction = 'left' | 'right' | 'jump' | 'pose';

interface StepDef {
  id: StepAction;
  label: string;
  icon: string;
  sfx: SfxKind;
  color: string;
  bg: string;
}

const ALL_STEPS: readonly StepDef[] = [
  {
    id: 'left',
    label: 'ひだり',
    icon: '⬅️',
    sfx: 'step-left',
    color: '#1C7ED6',
    bg: '#E7F5FF',
  },
  {
    id: 'right',
    label: 'みぎ',
    icon: '➡️',
    sfx: 'step-right',
    color: '#2B8A3E',
    bg: '#EBFBEE',
  },
  {
    id: 'jump',
    label: 'ジャンプ',
    icon: '⬆️',
    sfx: 'step-jump',
    color: '#E8590C',
    bg: '#FFF4E6',
  },
  {
    id: 'pose',
    label: 'ポーズ',
    icon: '⭐',
    sfx: 'step-pose',
    color: '#C2255C',
    bg: '#FFF0F6',
  },
];

const STEP_MAP = new Map<StepAction, StepDef>(ALL_STEPS.map((s) => [s.id, s]));

/**
 * MEMORY 05: ナビアンステップ (rhythm-step)
 * Watch a Navian perform cute steps on the beat, then tap the matching step
 * buttons in the same order and rhythm. Forgiving timing feedback for kids!
 */
export const rhythmStepGame: MinigameModule = {
  id: 'rhythm-step',
  mount(ctx: MinigameContext) {
    const timers = new TimerBag();
    const cfg = DIFFICULTY_CONFIGS[ctx.difficulty].rhythmStep;
    const allNavians = getAllNavians();

    let round = 0;
    let lastDancerId = '';
    let lastSeqKey = '';
    let correctCount = 0;
    let streak = 0;
    let maxStreak = 0;

    const availableSteps = ALL_STEPS.slice(0, cfg.stepTypes);

    const buildSequence = (len: number): StepAction[] => {
      const seq: StepAction[] = [];
      const ids = availableSteps.map((s) => s.id);

      for (let i = 0; i < len; i++) {
        if (cfg.complexity === 1) {
          // Gentle, musical pattern: avoid triple repeats, favor clear alternations
          const prev = seq[i - 1];
          const pool = prev ? ids.filter((id) => id !== prev) : ids;
          seq.push(ctx.rng.pick(pool));
        } else if (cfg.complexity === 2) {
          // Occasional friendly double-tap, otherwise varied
          const prev = seq[i - 1];
          const prev2 = seq[i - 2];
          const pool =
            prev && prev === prev2 ? ids.filter((id) => id !== prev) : ids;
          seq.push(ctx.rng.pick(pool));
        } else {
          // Higher difficulties: lively combos (pairs + jumps + poses), no >2 identical in a row
          const prev = seq[i - 1];
          const prev2 = seq[i - 2];
          if (prev && prev === prev2) {
            seq.push(ctx.rng.pick(ids.filter((id) => id !== prev)));
          } else {
            seq.push(ctx.rng.pick(ids));
          }
        }
      }
      return seq;
    };

    const startRound = () => {
      if (timers.isDestroyed()) return;
      round += 1;
      ctx.onProgress(round, ctx.totalRounds);

      let dancer = ctx.rng.pick(allNavians);
      for (let i = 0; i < 8 && dancer.id === lastDancerId; i++) dancer = ctx.rng.pick(allNavians);
      lastDancerId = dancer.id;
      ctx.onNavianSeen(dancer.id);

      const span = cfg.maxSteps - cfg.minSteps;
      const stepCount =
        cfg.minSteps +
        Math.floor(((round - 1) / Math.max(1, ctx.totalRounds - 1)) * (span + 0.5));
      let sequence = buildSequence(stepCount);
      for (let i = 0; i < 12; i++) {
        const kinds = new Set(sequence).size;
        const needKinds = stepCount >= 6 ? 3 : 2;
        if (kinds >= needKinds && sequence.join(',') !== lastSeqKey) break;
        sequence = buildSequence(stepCount);
      }
      lastSeqKey = sequence.join(',');

      let phase: 'countin' | 'demo' | 'player' | 'done' = 'countin';
      let cursor = 0;
      let hadMistake = false;
      let beatTimerId = -1;
      let lastBeatAt = performance.now();
      let beatCount = 0;

      ctx.container.innerHTML = '';
      const root = document.createElement('div');
      root.className = 'mg-layout mg-rhythm';

      const banner = createBanner(
        'おてほんの リズムを よく みてね！',
        `${dancer.name}と ${stepCount}かい ステップするよ`,
      );
      root.appendChild(banner);

      const stage = document.createElement('div');
      stage.className = 'mg-stage rhythm-stage';

      // Top bar inside stage: Beat light + step sequence lamps + replay button
      const topStrip = document.createElement('div');
      topStrip.className = 'rhythm-top-strip';

      const beatLamp = document.createElement('div');
      beatLamp.className = 'rhythm-beat-lamp';
      beatLamp.innerHTML = '<span class="rhythm-beat-heart">♪</span><span class="rhythm-beat-label">リズム</span>';

      const stepLamps = document.createElement('div');
      stepLamps.className = 'rhythm-step-lamps';
      const lampEls: HTMLElement[] = [];
      for (let i = 0; i < stepCount; i++) {
        const lamp = document.createElement('div');
        lamp.className = 'rhythm-lamp';
        lamp.textContent = String(i + 1);
        stepLamps.appendChild(lamp);
        lampEls.push(lamp);
      }

      const replayBtn = document.createElement('button');
      replayBtn.type = 'button';
      replayBtn.className = 'rhythm-replay-btn hidden';
      replayBtn.textContent = '🔁 おてほん';

      topStrip.appendChild(beatLamp);
      topStrip.appendChild(stepLamps);
      topStrip.appendChild(replayBtn);
      stage.appendChild(topStrip);

      // Center dancing arena
      const danceArena = document.createElement('div');
      danceArena.className = 'rhythm-dance-arena';

      const beatRing = document.createElement('div');
      beatRing.className = 'rhythm-beat-ring';

      const actionBubble = document.createElement('div');
      actionBubble.className = 'rhythm-action-bubble';
      actionBubble.textContent = 'じゅんび…';

      const dancerWrap = document.createElement('div');
      dancerWrap.className = 'rhythm-dancer-wrap';
      dancerWrap.appendChild(createNavianImg(dancer, { className: 'rhythm-dancer-img' }));

      const floorShadow = document.createElement('div');
      floorShadow.className = 'rhythm-floor-shadow';

      danceArena.appendChild(beatRing);
      danceArena.appendChild(actionBubble);
      danceArena.appendChild(dancerWrap);
      danceArena.appendChild(floorShadow);
      stage.appendChild(danceArena);

      const feedbackEl = document.createElement('div');
      feedbackEl.className = 'mg-feedback';
      stage.appendChild(feedbackEl);

      root.appendChild(stage);

      // Step buttons tray
      const controls = document.createElement('div');
      controls.className = `rhythm-controls count-${availableSteps.length}`;

      const stepBtns = new Map<StepAction, HTMLButtonElement>();
      for (const step of availableSteps) {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'rhythm-step-btn';
        btn.style.setProperty('--step-color', step.color);
        btn.style.setProperty('--step-bg', step.bg);
        btn.disabled = true;
        btn.innerHTML = `
          <span class="rhythm-step-icon">${step.icon}</span>
          <span class="rhythm-step-label">${step.label}</span>
        `;
        stepBtns.set(step.id, btn);
        controls.appendChild(btn);
      }
      root.appendChild(controls);

      ctx.container.appendChild(root);

      const pulseBeatVisual = (accent = false) => {
        lastBeatAt = performance.now();
        beatLamp.classList.remove('is-pulse', 'is-accent');
        beatRing.classList.remove('is-pulse');
        void beatLamp.offsetWidth;
        beatLamp.classList.add('is-pulse');
        if (accent) beatLamp.classList.add('is-accent');
        beatRing.classList.add('is-pulse');
      };

      const animateDancerStep = (action: StepAction, showText = true) => {
        const def = STEP_MAP.get(action)!;
        dancerWrap.classList.remove(
          'step-left',
          'step-right',
          'step-jump',
          'step-pose',
        );
        void dancerWrap.offsetWidth;
        dancerWrap.classList.add(`step-${action}`);

        if (showText) {
          actionBubble.textContent = `${def.icon} ${def.label}！`;
          actionBubble.classList.remove('anim-pop-in');
          void actionBubble.offsetWidth;
          actionBubble.classList.add('anim-pop-in');
        }

        if (action === 'pose') {
          spawnSparkles(dancerWrap, 6);
        }

        timers.setTimeout(() => {
          dancerWrap.classList.remove(`step-${action}`);
        }, Math.min(360, Math.floor(cfg.beatMs * 0.68)));
      };

      const stopPlayerBeatLoop = () => {
        if (beatTimerId !== -1) {
          timers.clear(beatTimerId);
          beatTimerId = -1;
        }
      };

      const startPlayerBeatLoop = () => {
        stopPlayerBeatLoop();
        const tick = () => {
          if (timers.isDestroyed() || phase !== 'player') return;
          beatCount += 1;
          const isAccent = beatCount % 4 === 1;
          pulseBeatVisual(isAccent);
          ctx.playSfx(isAccent ? 'beat-accent' : 'beat');
          beatTimerId = timers.setTimeout(tick, cfg.beatMs);
        };
        beatTimerId = timers.setTimeout(tick, cfg.beatMs);
      };

      const setButtonsEnabled = (enabled: boolean) => {
        for (const btn of stepBtns.values()) {
          btn.disabled = !enabled;
          btn.classList.remove('is-demo-lit');
        }
      };

      const runDemo = (isReplay: boolean) => {
        stopPlayerBeatLoop();
        phase = 'countin';
        setButtonsEnabled(false);
        replayBtn.classList.add('hidden');
        banner.querySelector('.question-banner-main')!.textContent =
          'おてほんの リズムを よく みてね！';
        const sub = banner.querySelector('.question-banner-sub');
        if (sub) sub.textContent = `${dancer.name}の ステップを おぼえよう`;

        if (!isReplay) {
          cursor = 0;
        }
        lampEls.forEach((lamp, i) => {
          lamp.className = 'rhythm-lamp';
          lamp.textContent = String(i + 1);
        });

        // 2-beat gentle count-in: 「いち…」「に…」「スタート！」
        actionBubble.textContent = 'いち…';
        pulseBeatVisual(true);
        ctx.playSfx('beat-accent');

        timers.setTimeout(() => {
          if (timers.isDestroyed()) return;
          actionBubble.textContent = 'にー…';
          pulseBeatVisual(false);
          ctx.playSfx('beat');

          timers.setTimeout(() => {
            if (timers.isDestroyed()) return;
            phase = 'demo';
            playDemoStep(0);
          }, cfg.beatMs);
        }, cfg.beatMs);
      };

      const playDemoStep = (idx: number) => {
        if (timers.isDestroyed()) return;
        if (idx >= stepCount) {
          // Transition to player's turn!
          phase = 'player';
          cursor = 0;
          beatCount = 0;
          pulseBeatVisual(true);
          ctx.playSfx('beat-accent');

          lampEls.forEach((lamp, i) => {
            lamp.className = i === 0 ? 'rhythm-lamp is-current' : 'rhythm-lamp';
            lamp.textContent = String(i + 1);
          });

          actionBubble.textContent = 'きみの ばん！';
          banner.querySelector('.question-banner-main')!.textContent =
            'きみの ばん！ リズムに あわせて タップ！';
          const sub = banner.querySelector('.question-banner-sub');
          if (sub) sub.textContent = `1ばんめから じゅんに ステップしよう`;

          setButtonsEnabled(true);
          replayBtn.classList.remove('hidden');
          startPlayerBeatLoop();
          return;
        }

        const action = sequence[idx];
        const def = STEP_MAP.get(action)!;
        pulseBeatVisual(idx % 4 === 0);
        animateDancerStep(action, true);
        ctx.playSfx(def.sfx);

        // Highlight lamp and matching button gently
        lampEls.forEach((lamp, i) => {
          lamp.classList.toggle('is-current', i === idx);
          lamp.classList.toggle('is-demo-done', i < idx);
          if (i === idx) lamp.textContent = def.icon;
        });

        for (const [id, btn] of stepBtns.entries()) {
          btn.classList.toggle('is-demo-lit', id === action);
        }

        timers.setTimeout(() => {
          const btn = stepBtns.get(action);
          if (btn) btn.classList.remove('is-demo-lit');
        }, Math.floor(cfg.beatMs * 0.62));

        timers.setTimeout(() => playDemoStep(idx + 1), cfg.beatMs);
      };

      replayBtn.addEventListener('click', () => {
        if (phase !== 'player') return;
        hadMistake = true;
        ctx.playSfx('tap');
        feedbackEl.textContent = 'もういちど おてほんを みるよ！';
        feedbackEl.className = 'mg-feedback';
        runDemo(true);
      });

      for (const step of availableSteps) {
        const btn = stepBtns.get(step.id)!;
        btn.addEventListener('click', () => {
          if (phase !== 'player') return;

          const expected = sequence[cursor];
          if (step.id === expected) {
            ctx.playSfx(step.sfx);
            animateDancerStep(step.id, true);

            // Forgiving rhythm timing check relative to nearest beat pulse
            const elapsedSinceBeat = (performance.now() - lastBeatAt) % cfg.beatMs;
            const distToBeat = Math.min(elapsedSinceBeat, cfg.beatMs - elapsedSinceBeat);
            const isPerfectTiming = distToBeat <= cfg.beatMs * 0.34;

            const lamp = lampEls[cursor];
            lamp.classList.remove('is-current');
            lamp.classList.add('is-done');
            lamp.textContent = step.icon;

            spawnSparkles(btn, isPerfectTiming ? 8 : 5);
            feedbackEl.textContent = isPerfectTiming ? '✨ ぴったり！' : '👍 いいね！';
            feedbackEl.className = 'mg-feedback is-good';

            cursor += 1;
            if (cursor < stepCount) {
              lampEls[cursor].classList.add('is-current');
            } else {
              // Round cleared!
              phase = 'done';
              stopPlayerBeatLoop();
              setButtonsEnabled(false);
              replayBtn.classList.add('hidden');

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
              actionBubble.textContent = '🎉 じょうず！';
              feedbackEl.textContent = perfect
                ? 'パーフェクト！ リズムばっちりだね！'
                : 'よく できたね！ つぎの ダンスも がんばろう！';
              feedbackEl.className = 'mg-feedback is-good';
              spawnSparkles(danceArena, 14);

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
              }, 1250);
            }
          } else {
            hadMistake = true;
            ctx.playSfx('wrong');
            btn.classList.remove('anim-shake');
            void btn.offsetWidth;
            btn.classList.add('anim-shake');
            feedbackEl.textContent = `おしい！ ${cursor + 1}ばんめは べつの ステップだよ！`;
            feedbackEl.className = 'mg-feedback is-try';
          }
        });
      }

      // Start count-in after a brief moment
      timers.setTimeout(() => runDemo(false), 380);
    };

    startRound();

    return {
      destroy() {
        timers.destroy();
      },
    };
  },
};
