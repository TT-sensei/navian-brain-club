import { DIFFICULTY_CONFIGS } from '../../core/difficulty';
import { createNavianImg, getAllNavians, getEvolutionFamily, getEvolutionStage } from '../../data/navian-data';
import type { NavianCharacter } from '../../types';
import {
  createBanner,
  spawnSparkles,
  TimerBag,
  type MinigameContext,
  type MinigameModule,
} from '../base';

type TransformPart = 'color' | 'pattern' | 'horns' | 'wings' | 'size' | 'sugata';

interface PartDef {
  id: TransformPart;
  label: string;
  icon: string;
  desc: string;
}

const PART_DEFS: readonly PartDef[] = [
  { id: 'color', label: 'いろ', icon: '🎨', desc: 'からだの いろが かわったよ！' },
  { id: 'pattern', label: 'もよう', icon: '🌟', desc: 'おなかの もようが かわったよ！' },
  { id: 'horns', label: 'ツノ', icon: '👑', desc: 'あたまの ツノが かわったよ！' },
  { id: 'wings', label: 'はね', icon: '🦋', desc: 'せなかの はねが かわったよ！' },
  { id: 'size', label: 'おおきさ', icon: '📏', desc: 'おおきさが かわったよ！' },
  { id: 'sugata', label: 'すがた', icon: '✨', desc: 'すがたが まるごと かわったよ！' },
];

const PART_MAP = new Map<TransformPart, PartDef>(PART_DEFS.map((p) => [p.id, p]));

interface NavianVisualState {
  hueDeg: number;
  patternKind: 'none' | 'stars' | 'hearts' | 'stripes';
  hornStyle: 'none' | 'gold' | 'crystal';
  wingStyle: 'none' | 'fairy' | 'angel';
  sizeMode: 'normal' | 'small' | 'big';
}

function createHornsSvg(style: 'gold' | 'crystal'): string {
  const fill = style === 'gold' ? '#FFD43B' : '#74C0FC';
  const shine = style === 'gold' ? '#FFF3BF' : '#D0EBFF';
  return `
    <svg class="tf-overlay tf-horns" viewBox="0 0 160 64" aria-hidden="true">
      <path d="M46 58 C34 36, 30 16, 44 8 C54 18, 60 36, 62 56 Z"
            fill="${fill}" stroke="#3D2817" stroke-width="5" stroke-linejoin="round"/>
      <path d="M45 18 C42 26, 43 36, 48 46" stroke="${shine}" stroke-width="4" stroke-linecap="round" fill="none"/>
      <path d="M114 58 C126 36, 130 16, 116 8 C106 18, 100 36, 98 56 Z"
            fill="${fill}" stroke="#3D2817" stroke-width="5" stroke-linejoin="round"/>
      <path d="M115 18 C118 26, 117 36, 112 46" stroke="${shine}" stroke-width="4" stroke-linecap="round" fill="none"/>
    </svg>
  `;
}

function createWingsSvg(style: 'fairy' | 'angel'): string {
  const fill = style === 'fairy' ? '#F783AC' : '#FFF9DB';
  const accent = style === 'fairy' ? '#FCC2D7' : '#FFE066';
  return `
    <svg class="tf-overlay tf-wings" viewBox="0 0 240 140" aria-hidden="true">
      <path d="M84 72 C46 18, 8 24, 14 66 C18 94, 48 112, 84 92 Z"
            fill="${fill}" stroke="#3D2817" stroke-width="5" stroke-linejoin="round"/>
      <ellipse cx="44" cy="64" rx="14" ry="10" fill="${accent}" opacity="0.85"/>
      <path d="M156 72 C194 18, 232 24, 226 66 C222 94, 192 112, 156 92 Z"
            fill="${fill}" stroke="#3D2817" stroke-width="5" stroke-linejoin="round"/>
      <ellipse cx="196" cy="64" rx="14" ry="10" fill="${accent}" opacity="0.85"/>
    </svg>
  `;
}

function createPatternSvg(kind: 'stars' | 'hearts' | 'stripes'): string {
  if (kind === 'stars') {
    return `
      <svg class="tf-overlay tf-pattern" viewBox="0 0 120 70" aria-hidden="true">
        <polygon points="60,8 67,26 86,26 71,37 76,55 60,44 44,55 49,37 34,26 53,26"
                 fill="#FFD43B" stroke="#3D2817" stroke-width="4" stroke-linejoin="round"/>
        <circle cx="24" cy="40" r="8" fill="#74C0FC" stroke="#3D2817" stroke-width="3"/>
        <circle cx="96" cy="40" r="8" fill="#74C0FC" stroke="#3D2817" stroke-width="3"/>
      </svg>
    `;
  }
  if (kind === 'hearts') {
    return `
      <svg class="tf-overlay tf-pattern" viewBox="0 0 120 70" aria-hidden="true">
        <path d="M60 56 C38 40, 32 22, 46 14 C54 10, 60 18, 60 22 C60 18, 66 10, 74 14 C88 22, 82 40, 60 56 Z"
              fill="#FF6B6B" stroke="#3D2817" stroke-width="4" stroke-linejoin="round"/>
        <circle cx="24" cy="36" r="7" fill="#FFE066" stroke="#3D2817" stroke-width="3"/>
        <circle cx="96" cy="36" r="7" fill="#FFE066" stroke="#3D2817" stroke-width="3"/>
      </svg>
    `;
  }
  return `
    <svg class="tf-overlay tf-pattern" viewBox="0 0 120 70" aria-hidden="true">
      <rect x="20" y="14" width="80" height="12" rx="6" fill="#4DABF7" stroke="#3D2817" stroke-width="3.5"/>
      <rect x="14" y="32" width="92" height="12" rx="6" fill="#FFD43B" stroke="#3D2817" stroke-width="3.5"/>
      <rect x="24" y="50" width="72" height="12" rx="6" fill="#69DB7C" stroke="#3D2817" stroke-width="3.5"/>
    </svg>
  `;
}

function renderNavianStage(
  navian: NavianCharacter,
  state: NavianVisualState,
  extraClass = '',
): HTMLElement {
  const wrap = document.createElement('div');
  wrap.className = `tf-navian-box size-${state.sizeMode} ${extraClass}`.trim();

  if (state.wingStyle !== 'none') {
    wrap.insertAdjacentHTML('beforeend', createWingsSvg(state.wingStyle));
  }

  const img = createNavianImg(navian, { className: 'tf-navian-img' });
  if (state.hueDeg !== 0) {
    img.style.filter = `hue-rotate(${state.hueDeg}deg) saturate(1.25) drop-shadow(0 4px 5px rgba(61, 40, 23, 0.18))`;
  }
  wrap.appendChild(img);

  if (state.hornStyle !== 'none') {
    wrap.insertAdjacentHTML('beforeend', createHornsSvg(state.hornStyle));
  }

  if (state.patternKind !== 'none') {
    wrap.insertAdjacentHTML('beforeend', createPatternSvg(state.patternKind));
  }

  return wrap;
}

/**
 * FIND 04: へんしんナビアン (transform)
 * Observe a Navian carefully; in a flash it transforms 1 or 2 parts
 * (color, pattern, horns, wings, or size). Tap the changed part(s)!
 */
export const transformGame: MinigameModule = {
  id: 'transform',
  mount(ctx: MinigameContext) {
    const timers = new TimerBag();
    const cfg = DIFFICULTY_CONFIGS[ctx.difficulty].transform;
    const allNavians = getAllNavians();

    let round = 0;
    let correctCount = 0;
    let streak = 0;
    let maxStreak = 0;

    const startRound = () => {
      if (timers.isDestroyed()) return;
      round += 1;
      ctx.onProgress(round, ctx.totalRounds);

      const baseParts: TransformPart[] = cfg.includeSize
        ? ['color', 'pattern', 'horns', 'wings', 'size']
        : ['color', 'pattern', 'horns', 'wings'];
      const candidateParts: TransformPart[] = [...baseParts, 'sugata'];

      // ときどき「すがた」問題: 別のすがたにまるごと変わる（変化はすがた1つだけ）
      const isEvolutionRound = ctx.rng.next() < 0.3;
      const changedParts = isEvolutionRound
        ? (['sugata'] as TransformPart[])
        : ctx.rng.sample(baseParts, cfg.changeCount);
      const changedSet = new Set<TransformPart>(changedParts);

      // Pick a Navian whose natural silhouette makes horn/wing changes crystal-clear
      const preferredPool = allNavians.filter((n) => {
        if (isEvolutionRound && getEvolutionStage(n) >= 2) return false;
        if (changedSet.has('wings') && n.features.hasWings) return false;
        if (changedSet.has('horns') && n.features.hornCount > 0) return false;
        return true;
      });
      const navian = ctx.rng.pick(preferredPool.length > 0 ? preferredPool : allNavians);
      ctx.onNavianSeen(navian.id);
      const afterNavian = isEvolutionRound
        ? getEvolutionFamily(navian)[getEvolutionStage(navian) + 1]
        : navian;
      if (isEvolutionRound) ctx.onNavianSeen(afterNavian.id);

      // Initial visual state (optionally pre-decorated on higher difficulties for distractors)
      const beforeState: NavianVisualState = {
        hueDeg: 0,
        patternKind: 'none',
        hornStyle: 'none',
        wingStyle: 'none',
        sizeMode: 'normal',
      };

      if (cfg.preDecorate && !isEvolutionRound) {
        // Add 1 unchanged accessory as a subtle distractor
        const unchangedPool = candidateParts.filter(
          (p) => !changedSet.has(p) && (p === 'pattern' || p === 'horns' || p === 'wings'),
        );
        if (unchangedPool.length > 0) {
          const dec = ctx.rng.pick(unchangedPool);
          if (dec === 'pattern') beforeState.patternKind = 'stars';
          else if (dec === 'horns' && navian.features.hornCount === 0) beforeState.hornStyle = 'gold';
          else if (dec === 'wings' && !navian.features.hasWings) beforeState.wingStyle = 'angel';
        }
      }

      const afterState: NavianVisualState = { ...beforeState };
      for (const part of changedParts) {
        if (part === 'color') {
          afterState.hueDeg = ctx.rng.pick([115, 165, 220]);
        } else if (part === 'pattern') {
          afterState.patternKind = ctx.rng.pick(['stars', 'hearts', 'stripes']);
        } else if (part === 'horns') {
          afterState.hornStyle = ctx.rng.pick(['gold', 'crystal']);
        } else if (part === 'wings') {
          afterState.wingStyle = ctx.rng.pick(['fairy', 'angel']);
        } else if (part === 'size') {
          afterState.sizeMode = ctx.rng.pick(['small', 'big']);
        }
      }

      // Build choices (all changed parts + remaining distractors up to choiceCount)
      // すがた問題では、絵で実際に変わって見える部分（はねがはえた等）を
      // 不正解の選択肢にしない。見た目で判断して当たっているのに外れにしないため。
      const visiblyChanged = new Set<TransformPart>();
      if (isEvolutionRound) {
        if (afterNavian.features.color !== navian.features.color) visiblyChanged.add('color');
        if (afterNavian.features.pattern !== navian.features.pattern) visiblyChanged.add('pattern');
        if (afterNavian.features.hornCount !== navian.features.hornCount) visiblyChanged.add('horns');
        if (afterNavian.features.hasWings !== navian.features.hasWings) visiblyChanged.add('wings');
      }
      const distractorParts = ctx.rng.shuffle(
        candidateParts.filter((p) => !changedSet.has(p) && !visiblyChanged.has(p)),
      );
      const choiceParts = ctx.rng.shuffle([
        ...changedParts,
        ...distractorParts.slice(0, Math.max(0, cfg.choiceCount - changedParts.length)),
      ]);

      let phase: 'observe' | 'flash' | 'answer' | 'done' = 'observe';
      const foundParts = new Set<TransformPart>();
      let hadMistake = false;
      let observeTimerId = -1;

      ctx.container.innerHTML = '';
      const root = document.createElement('div');
      root.className = 'mg-layout mg-transform';

      const banner = createBanner(
        'この ナビアンを よく おぼえてね！',
        'いろ・もよう・ツノ・はね・すがたを しっかり みておこう',
      );
      root.appendChild(banner);

      const stage = document.createElement('div');
      stage.className = 'mg-stage transform-stage';

      // Observe bar + ready button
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

      // Center display holder
      const displayWrap = document.createElement('div');
      displayWrap.className = 'tf-display-wrap';
      displayWrap.appendChild(renderNavianStage(navian, beforeState, 'anim-pop-in'));
      stage.appendChild(displayWrap);

      const curtain = document.createElement('div');
      curtain.className = 'stage-curtain tf-flash-curtain hidden';
      curtain.innerHTML = '<div class="curtain-text">✨ へんしん！！ ✨</div>';
      stage.appendChild(curtain);

      const feedbackEl = document.createElement('div');
      feedbackEl.className = 'mg-feedback';
      stage.appendChild(feedbackEl);

      root.appendChild(stage);

      // Part choice buttons
      const tray = document.createElement('div');
      tray.className = 'tf-choice-tray hidden';

      for (const part of choiceParts) {
        const def = PART_MAP.get(part)!;
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'tf-part-btn';
        btn.innerHTML = `
          <span class="tf-part-icon">${def.icon}</span>
          <span class="tf-part-label">${def.label}</span>
        `;

        btn.addEventListener('click', () => {
          if (phase !== 'answer' || btn.disabled) return;

          if (changedSet.has(part)) {
            btn.disabled = true;
            btn.classList.add('is-correct');
            foundParts.add(part);
            ctx.playSfx('tap', foundParts.size);
            spawnSparkles(btn, 8);

            const left = changedParts.length - foundParts.size;
            if (left > 0) {
              feedbackEl.textContent = `${def.desc} あと ${left}つ さがそう！`;
              feedbackEl.className = 'mg-feedback is-good';
              const sub = banner.querySelector('.question-banner-sub');
              if (sub) sub.textContent = `のこり ${left}つ えらんでね`;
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
              spawnSparkles(displayWrap, 14);

              // Show before -> after comparison briefly!
              displayWrap.innerHTML = '';
              const compare = document.createElement('div');
              compare.className = 'tf-compare-row anim-pop-in';

              const beforeCol = document.createElement('div');
              beforeCol.className = 'tf-compare-col';
              beforeCol.innerHTML = '<div class="tf-compare-tag">まえ</div>';
              beforeCol.appendChild(renderNavianStage(navian, beforeState, 'is-mini'));

              const arrow = document.createElement('div');
              arrow.className = 'tf-compare-arrow';
              arrow.textContent = '➡';

              const afterCol = document.createElement('div');
              afterCol.className = 'tf-compare-col';
              afterCol.innerHTML = '<div class="tf-compare-tag is-after">へんしんご</div>';
              afterCol.appendChild(renderNavianStage(afterNavian, afterState, 'is-mini'));

              compare.appendChild(beforeCol);
              compare.appendChild(arrow);
              compare.appendChild(afterCol);
              displayWrap.appendChild(compare);

              const names = changedParts.map((p) => PART_MAP.get(p)!.label).join('・');
              feedbackEl.textContent = `せいかい！ 「${names}」が かわったよ！`;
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
            }
          } else {
            hadMistake = true;
            btn.disabled = true;
            btn.classList.add('is-used');
            ctx.playSfx('wrong');
            btn.classList.remove('anim-shake');
            void btn.offsetWidth;
            btn.classList.add('anim-shake');
            feedbackEl.textContent = `おしい！ 「${def.label}」は かわっていないみたい`;
            feedbackEl.className = 'mg-feedback is-try';
          }
        });

        tray.appendChild(btn);
      }

      root.appendChild(tray);
      ctx.container.appendChild(root);

      const triggerTransform = () => {
        if (phase !== 'observe' || timers.isDestroyed()) return;
        phase = 'flash';
        if (observeTimerId !== -1) timers.clear(observeTimerId);
        timerRow.classList.add('hidden');
        curtain.classList.remove('hidden');
        ctx.playSfx('reveal');

        timers.setTimeout(() => {
          phase = 'answer';
          curtain.classList.add('hidden');
          displayWrap.innerHTML = '';
          displayWrap.appendChild(renderNavianStage(afterNavian, afterState, 'anim-pop-in'));
          tray.classList.remove('hidden');

          banner.querySelector('.question-banner-main')!.textContent =
            changedParts.length === 1
              ? 'どこが へんしんしたかな？'
              : `かわった ${changedParts.length}つを えらんでね！`;
          const sub = banner.querySelector('.question-banner-sub');
          if (sub) {
            sub.textContent =
              changedParts.length === 1
                ? 'かわった ぶぶんを タップしよう！'
                : `かわった ぶぶんを ${changedParts.length}つ タップしよう！`;
          }
        }, 680);
      };

      readyBtn.addEventListener('click', () => {
        ctx.playSfx('tap');
        triggerTransform();
      });

      observeTimerId = timers.setTimeout(triggerTransform, cfg.observeMs);
    };

    startRound();

    return {
      destroy() {
        timers.destroy();
      },
    };
  },
};
