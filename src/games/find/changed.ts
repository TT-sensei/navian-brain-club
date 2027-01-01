import { DIFFICULTY_CONFIGS } from '../../core/difficulty';
import {
  createNavianImg,
  getAllNavians,
  getEvolutionFamily,
  getEvolutionStage,
  getFamilyId,
} from '../../data/navian-data';
import type { NavianCharacter } from '../../types';
import { createBanner, spawnSparkles, TimerBag, type MinigameContext, type MinigameModule } from '../base';

interface SceneSlot {
  navian: NavianCharacter | null;
  flipped?: boolean;
  upsideDown?: boolean;
  big?: boolean;
  changed?: boolean;
  changeLabel?: string;
}

/**
 * FIND 01: どこがかわった？ (changed)
 * Observe a scene of Navians; after a brief transition, 1 or 2 slots change
 * (different Navian, orientation flip/tilt, size change, or new Navian appearing).
 */
export const changedGame: MinigameModule = {
  id: 'changed',
  mount(ctx: MinigameContext) {
    const timers = new TimerBag();
    const cfg = DIFFICULTY_CONFIGS[ctx.difficulty].changed;
    const allNavians = getAllNavians();

    let round = 0;
    let correctCount = 0;
    let streak = 0;
    let maxStreak = 0;

    const startRound = () => {
      if (timers.isDestroyed()) return;
      round += 1;
      ctx.onProgress(round, ctx.totalRounds);

      const picked = ctx.rng.sample(allNavians, cfg.navianCount);
      picked.forEach((n) => ctx.onNavianSeen(n.id));
      const unused = allNavians.filter((n) => !picked.some((p) => p.id === n.id));

      // Place picked Navians into gridSlots
      const slotIndices = ctx.rng.shuffle(Array.from({ length: cfg.gridSlots }, (_, i) => i));
      const beforeSlots: SceneSlot[] = Array.from({ length: cfg.gridSlots }, () => ({
        navian: null,
      }));
      picked.forEach((n, idx) => {
        beforeSlots[slotIndices[idx]] = { navian: n };
      });

      // Build afterSlots with cfg.changeCount distinct, super-clear changes
      const afterSlots: SceneSlot[] = beforeSlots.map((s) => ({ ...s }));
      const occupiedIndices = beforeSlots
        .map((s, i) => (s.navian ? i : -1))
        .filter((i) => i >= 0);
      const emptyIndices = beforeSlots
        .map((s, i) => (!s.navian ? i : -1))
        .filter((i) => i >= 0);

      const targetOccupied = ctx.rng.sample(
        occupiedIndices,
        Math.min(cfg.changeCount, occupiedIndices.length),
      );

      let unusedCursor = 0;
      const changeTypes: Array<'swap' | 'upside' | 'big' | 'add' | 'evolve'> = ['swap', 'upside', 'big', 'evolve'];
      if (emptyIndices.length > 0 && unused.length > 0) changeTypes.push('add');

      const changedSlotIndices = new Set<number>();

      for (let c = 0; c < cfg.changeCount; c++) {
        const kind = ctx.rng.pick(changeTypes);
        if (kind === 'add' && emptyIndices.length > 0 && unusedCursor < unused.length) {
          const emptyIdx = emptyIndices.pop()!;
          const newcomer = unused[unusedCursor++];
          ctx.onNavianSeen(newcomer.id);
          afterSlots[emptyIdx] = {
            navian: newcomer,
            changed: true,
            changeLabel: 'あたらしい なかまが ふえたよ！',
          };
          changedSlotIndices.add(emptyIdx);
          continue;
        }

        const idx = targetOccupied[c];
        if (idx === undefined) continue;
        const slot = afterSlots[idx];

        if (kind === 'evolve' && slot.navian && getEvolutionStage(slot.navian) < 2) {
          const evolved = getEvolutionFamily(slot.navian)[getEvolutionStage(slot.navian) + 1];
          // 変わった先のすがたが既に場面にいると紛らわしいので、その場合は通常の入れ替えへ
          if (!afterSlots.some((x) => x.navian?.id === evolved.id)) {
            ctx.onNavianSeen(evolved.id);
            slot.navian = evolved;
            slot.changed = true;
            slot.changeLabel = 'すがたが かわったよ！';
            changedSlotIndices.add(idx);
            continue;
          }
        }

        if ((kind === 'swap' || kind === 'evolve') && unusedCursor < unused.length) {
          // 入れ替え先は「似ているけど違う子」にして見比べを楽しくする。
          // 似ている度合い（色・形・はね・ツノ・もようの一致数）で並べ、
          // 難易度が上がるほど似た子を選ぶ。同じ系統の別段階は「すがたがかわった」
          // と紛れるので入れ替え先にはしない。
          const orig = slot.navian;
          const similarity = (u: NavianCharacter): number => {
            if (!orig) return 0;
            let score = 0;
            if (u.features.color === orig.features.color) score += 2;
            if (u.features.shape === orig.features.shape) score += 2;
            if (u.features.hasWings === orig.features.hasWings) score += 1;
            if (u.features.hornCount === orig.features.hornCount) score += 1;
            if (u.features.pattern === orig.features.pattern) score += 1;
            return score;
          };
          const rest = unused
            .slice(unusedCursor)
            .filter((u) => !orig || getFamilyId(u) !== getFamilyId(orig))
            .sort((a, b) => similarity(b) - similarity(a));
          // しょきゅうは似ていない子（分かりやすい）、上ほど似た子を選ぶ
          const pool =
            ctx.difficulty === 'BEGINNER'
              ? rest.slice(Math.floor(rest.length / 2))
              : ctx.difficulty === 'NORMAL'
                ? rest.slice(0, Math.max(1, Math.floor(rest.length / 4)))
                : rest.slice(0, Math.min(6, rest.length));
          const replacement =
            pool.length > 0 ? ctx.rng.pick(pool) : unused[unusedCursor];
          const repIdx = unused.indexOf(replacement, unusedCursor);
          if (repIdx > unusedCursor) {
            [unused[unusedCursor], unused[repIdx]] = [unused[repIdx], unused[unusedCursor]];
          }
          unusedCursor++;
          ctx.onNavianSeen(replacement.id);
          slot.navian = replacement;
          slot.changed = true;
          slot.changeLabel = 'べつの ナビアンに かわったよ！';
          changedSlotIndices.add(idx);
        } else if (kind === 'upside') {
          slot.upsideDown = true;
          slot.changed = true;
          slot.changeLabel = 'さかさまに なったよ！';
          changedSlotIndices.add(idx);
        } else {
          slot.big = true;
          slot.changed = true;
          slot.changeLabel = 'おおきさが かわったよ！';
          changedSlotIndices.add(idx);
        }
      }

      let phase: 'observe' | 'curtain' | 'answer' | 'done' = 'observe';
      const foundSet = new Set<number>();
      let hadMistake = false;
      let observeTimerId = -1;

      ctx.container.innerHTML = '';
      const root = document.createElement('div');
      root.className = 'mg-layout mg-changed';

      const banner = createBanner(
        'いまの ばめんを よく おぼえてね！',
        'ばしょ・かたち・おおきさ・かずを みておこう',
      );
      root.appendChild(banner);

      const stage = document.createElement('div');
      stage.className = 'mg-stage changed-stage';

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

      const grid = document.createElement('div');
      grid.className = `changed-grid slots-${cfg.gridSlots}`;

      const renderGrid = (slots: SceneSlot[], interactive: boolean) => {
        grid.innerHTML = '';
        slots.forEach((slot, idx) => {
          const cell = document.createElement('button');
          cell.type = 'button';
          cell.className = `changed-cell ${slot.navian ? 'has-navian' : 'is-empty'}`;
          if (!interactive) cell.disabled = true;

          if (slot.navian) {
            const img = createNavianImg(slot.navian, {
              className: [
                slot.upsideDown ? 'is-upside-down' : '',
                slot.big ? 'is-enlarged' : '',
              ]
                .filter(Boolean)
                .join(' '),
            });
            cell.appendChild(img);
          }

          if (interactive) {
            cell.addEventListener('click', () => {
              if (phase !== 'answer' || foundSet.has(idx)) return;
              if (changedSlotIndices.has(idx)) {
                foundSet.add(idx);
                cell.classList.add('is-correct');
                ctx.playSfx('tap', foundSet.size);
                spawnSparkles(cell, 10);

                const left = changedSlotIndices.size - foundSet.size;
                if (left > 0) {
                  feedbackEl.textContent = `${slot.changeLabel ?? 'みつけた！'} あと ${left}かしょ さがそう！`;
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
                  feedbackEl.textContent = `せいかい！ ${slot.changeLabel ?? ''}`;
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
                  }, 1300);
                }
              } else {
                hadMistake = true;
                ctx.playSfx('wrong');
                cell.classList.remove('anim-shake');
                void cell.offsetWidth;
                cell.classList.add('anim-shake');
                feedbackEl.textContent = 'ここは かわっていないみたい！ ほかを よくみてね';
                feedbackEl.className = 'mg-feedback is-try';
              }
            });
          }

          grid.appendChild(cell);
        });
      };

      renderGrid(beforeSlots, false);
      stage.appendChild(grid);

      const curtain = document.createElement('div');
      curtain.className = 'stage-curtain hidden';
      curtain.innerHTML = '<div class="curtain-text">どこかが かわるよ…！</div>';
      stage.appendChild(curtain);

      const feedbackEl = document.createElement('div');
      feedbackEl.className = 'mg-feedback';
      stage.appendChild(feedbackEl);

      root.appendChild(stage);
      ctx.container.appendChild(root);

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
          renderGrid(afterSlots, true);

          banner.querySelector('.question-banner-main')!.textContent =
            changedSlotIndices.size === 1
              ? 'どこが かわったかな？ タップしよう！'
              : `かわった ${changedSlotIndices.size}かしょを タップしよう！`;
          const sub = banner.querySelector('.question-banner-sub');
          if (sub) sub.textContent = 'かわった ナビアンを みつけてね';
        }, 720);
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
