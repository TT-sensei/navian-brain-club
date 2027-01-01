import { DIFFICULTY_CONFIGS } from '../../core/difficulty';
import { createNavianImg, getAllNavians, getFamilyId } from '../../data/navian-data';
import type { NavianCharacter } from '../../types';
import {
  createBanner,
  spawnSparkles,
  TimerBag,
  type MinigameContext,
  type MinigameModule,
} from '../base';

/**
 * MEMORY 03: ナビアンのいちどり (position-grid)
 * Memorize the grid positions of Navians, then tap a Navian in the tray
 * and tap its original cell to place it back (no dragging required).
 */
export const positionGridGame: MinigameModule = {
  id: 'position-grid',
  mount(ctx: MinigameContext) {
    const timers = new TimerBag();
    const cfg = DIFFICULTY_CONFIGS[ctx.difficulty].positionGrid;
    const allNavians = getAllNavians();

    let round = 0;
    let correctCount = 0;
    let streak = 0;
    let maxStreak = 0;

    const startRound = () => {
      if (timers.isDestroyed()) return;
      round += 1;
      ctx.onProgress(round, ctx.totalRounds);

      const totalCells = cfg.cols * cfg.rows;
      const count = Math.min(cfg.navianCount, totalCells, allNavians.length);
      let picked = ctx.rng.sample(allNavians, count);
      if (count <= 3) {
        for (let i = 0; i < 20; i++) {
          if (new Set(picked.map((n) => getFamilyId(n))).size === picked.length) break;
          picked = ctx.rng.sample(allNavians, count);
        }
      }
      picked.forEach((n) => ctx.onNavianSeen(n.id));

      // Assign each picked Navian to a unique cell index
      const cellOrder = ctx.rng.shuffle(Array.from({ length: totalCells }, (_, i) => i));
      const answerByCell = new Map<number, NavianCharacter>();
      const cellByNavianId = new Map<string, number>();
      picked.forEach((n, idx) => {
        const cellIdx = cellOrder[idx];
        answerByCell.set(cellIdx, n);
        cellByNavianId.set(n.id, cellIdx);
      });

      const trayOrder = ctx.rng.shuffle(picked);

      let phase: 'observe' | 'curtain' | 'answer' | 'done' = 'observe';
      let selectedNavianId: string | null = null;
      const placedIds = new Set<string>();
      const filledCells = new Set<number>();
      let hadMistake = false;
      let observeTimerId = -1;

      ctx.container.innerHTML = '';
      const root = document.createElement('div');
      root.className = 'mg-layout mg-posgrid';

      const banner = createBanner(
        'ナビアンの ばしょを よく おぼえてね！',
        `${count}たいが どの マスに いるかな？`,
      );
      root.appendChild(banner);

      const stage = document.createElement('div');
      stage.className = 'mg-stage posgrid-stage';

      // Observe countdown bar + ready button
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

      // Grid board
      const board = document.createElement('div');
      board.className = `posgrid-board cols-${cfg.cols} rows-${cfg.rows}`;
      board.style.setProperty('--grid-cols', String(cfg.cols));
      board.style.setProperty('--grid-rows', String(cfg.rows));

      const cellBtns: HTMLButtonElement[] = [];

      const renderObserveBoard = () => {
        board.innerHTML = '';
        cellBtns.length = 0;
        for (let i = 0; i < totalCells; i++) {
          const cell = document.createElement('button');
          cell.type = 'button';
          cell.className = 'posgrid-cell';
          cell.disabled = true;
          const navian = answerByCell.get(i);
          if (navian) {
            cell.classList.add('has-navian');
            cell.appendChild(createNavianImg(navian, { className: 'anim-pop-in' }));
          } else {
            cell.classList.add('is-empty');
          }
          board.appendChild(cell);
          cellBtns.push(cell);
        }
      };

      renderObserveBoard();
      stage.appendChild(board);

      const curtain = document.createElement('div');
      curtain.className = 'stage-curtain hidden';
      curtain.innerHTML = '<div class="curtain-text">ばしょを かくすよ…！</div>';
      stage.appendChild(curtain);

      const feedbackEl = document.createElement('div');
      feedbackEl.className = 'mg-feedback';
      stage.appendChild(feedbackEl);

      root.appendChild(stage);

      // Selection tray for answer phase
      const tray = document.createElement('div');
      tray.className = 'mg-choice-tray posgrid-tray hidden';
      root.appendChild(tray);

      ctx.container.appendChild(root);

      const trayBtns = new Map<string, HTMLButtonElement>();

      const updateSelectionUI = () => {
        for (const [id, btn] of trayBtns.entries()) {
          btn.classList.toggle('is-selected', id === selectedNavianId && !placedIds.has(id));
        }
        const remaining = count - placedIds.size;
        const sub = banner.querySelector('.question-banner-sub');
        if (sub && phase === 'answer') {
          if (selectedNavianId) {
            const sel = picked.find((n) => n.id === selectedNavianId);
            sub.textContent = sel
              ? `「${sel.name}」の いた マスを タップしよう！（のこり ${remaining}たい）`
              : `いた マスを タップしよう！（のこり ${remaining}たい）`;
          } else {
            sub.textContent = `したから ナビアンを タップして えらんでね`;
          }
        }
      };

      const selectFirstAvailable = () => {
        const next = trayOrder.find((n) => !placedIds.has(n.id));
        selectedNavianId = next ? next.id : null;
        updateSelectionUI();
      };

      // Build tray buttons
      for (const navian of trayOrder) {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'navian-choice-btn posgrid-tray-btn';
        btn.dataset.navianId = navian.id;
        btn.appendChild(createNavianImg(navian));

        btn.addEventListener('click', () => {
          if (phase !== 'answer' || placedIds.has(navian.id)) return;
          ctx.playSfx('tap');
          selectedNavianId = navian.id;
          feedbackEl.textContent = '';
          feedbackEl.className = 'mg-feedback';
          updateSelectionUI();
        });

        trayBtns.set(navian.id, btn);
        tray.appendChild(btn);
      }

      const setupAnswerBoard = () => {
        board.innerHTML = '';
        cellBtns.length = 0;

        for (let i = 0; i < totalCells; i++) {
          const cell = document.createElement('button');
          cell.type = 'button';
          cell.className = 'posgrid-cell is-targetable';
          cell.dataset.cellIndex = String(i);
          cell.innerHTML = '<span class="posgrid-cell-dot"></span>';

          cell.addEventListener('click', () => {
            if (phase !== 'answer' || filledCells.has(i)) return;
            if (!selectedNavianId) {
              feedbackEl.textContent = 'まず したの ナビアンを タップしてね！';
              feedbackEl.className = 'mg-feedback is-try';
              return;
            }

            const expectedCell = cellByNavianId.get(selectedNavianId);
            const selectedNavian = picked.find((n) => n.id === selectedNavianId)!;

            if (expectedCell === i) {
              placedIds.add(selectedNavianId);
              filledCells.add(i);

              cell.classList.remove('is-targetable');
              cell.classList.add('is-placed', 'anim-pop-in');
              cell.disabled = true;
              cell.innerHTML = '';
              cell.appendChild(createNavianImg(selectedNavian));
              spawnSparkles(cell, 8);

              const tBtn = trayBtns.get(selectedNavianId);
              if (tBtn) {
                tBtn.disabled = true;
                tBtn.classList.remove('is-selected');
                tBtn.classList.add('is-used');
              }

              ctx.playSfx('tap', placedIds.size);

              if (placedIds.size >= count) {
                phase = 'done';
                selectedNavianId = null;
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
                  ? 'ばっちり！ みんな もとの ばしょに もどったよ！'
                  : 'よく できたね！ つぎも がんばろう！';
                feedbackEl.className = 'mg-feedback is-good';
                spawnSparkles(board, 12);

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
                }, 1200);
              } else {
                feedbackEl.textContent = 'ぴったり！ つぎの ナビアンも おいてみよう！';
                feedbackEl.className = 'mg-feedback is-good';
                selectFirstAvailable();
              }
            } else {
              hadMistake = true;
              ctx.playSfx('wrong');
              cell.classList.remove('anim-shake');
              void cell.offsetWidth;
              cell.classList.add('anim-shake');
              feedbackEl.textContent = 'おしい！ ここじゃないみたい。べつの マスを タップしてね！';
              feedbackEl.className = 'mg-feedback is-try';
            }
          });

          board.appendChild(cell);
          cellBtns.push(cell);
        }
      };

      const enterAnswerPhase = () => {
        if (phase !== 'observe' || timers.isDestroyed()) return;
        phase = 'curtain';
        if (observeTimerId !== -1) timers.clear(observeTimerId);
        timerRow.classList.add('hidden');
        curtain.classList.remove('hidden');
        ctx.playSfx('pop', 1);

        timers.setTimeout(() => {
          phase = 'answer';
          curtain.classList.add('hidden');
          setupAnswerBoard();
          tray.classList.remove('hidden');
          banner.querySelector('.question-banner-main')!.textContent =
            'ナビアンを えらんで、いた マスを タップしよう！';
          selectFirstAvailable();
        }, 700);
      };

      readyBtn.addEventListener('click', () => {
        ctx.playSfx('tap');
        enterAnswerPhase();
      });

      observeTimerId = timers.setTimeout(enterAnswerPhase, cfg.observeMs);
    };

    startRound();

    return {
      destroy() {
        timers.destroy();
      },
    };
  },
};
