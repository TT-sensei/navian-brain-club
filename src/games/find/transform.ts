import { DIFFICULTY_CONFIGS } from '../../core/difficulty';
import {
  createNavianImg,
  EVOLUTION_CHANGES,
  getFamilies,
  type EvolutionChangeTag,
} from '../../data/navian-data';
import type { NavianCharacter } from '../../types';
import {
  createBanner,
  spawnSparkles,
  TimerBag,
  type MinigameContext,
  type MinigameModule,
} from '../base';

/**
 * FIND 04: へんしんナビアン (transform)
 * 飾り（SVG等）を足して変化を作るのではなく、同じ系統の進化前後の
 * 絵そのものの違い（はねがはえた／いろがかわった／ツノがふえた等）を当てる。
 * 選択肢は、絵を見て記録した EVOLUTION_CHANGES の changed（実際に変わった部分）と
 * unchanged（変わっていないことが絵で分かる部分）から作る。
 * 予備知識ゼロ・画像だけで判断できる形にするため、「しんか」等の言葉は使わない。
 */

interface TagDef {
  label: string;
  icon: string;
  desc: string;
}

const TAG_DEFS: Record<EvolutionChangeTag, TagDef> = {
  'wings-grew': { label: 'はねがはえた', icon: '🦋', desc: 'せなかに はねが はえたよ！' },
  'wings-bigger': { label: 'はねがおおきくなった', icon: '🪽', desc: 'はねが おおきく なったよ！' },
  'color-changed': { label: 'いろがかわった', icon: '🎨', desc: 'からだの いろが かわったよ！' },
  'pattern-changed': { label: 'もようがかわった', icon: '🌟', desc: 'もようが かわったよ！' },
  'horns-grew': { label: 'ツノがふえた', icon: '👑', desc: 'あたまの ツノが ふえたよ！' },
  'horns-bigger': { label: 'ツノがおおきくなった', icon: '🦄', desc: 'ツノが おおきく なったよ！' },
  'tail-longer': { label: 'しっぽがながくなった', icon: '〰️', desc: 'しっぽが ながく なったよ！' },
  'ears-bigger': { label: 'みみがおおきくなった', icon: '👂', desc: 'みみが おおきく なったよ！' },
  'head-decor': { label: 'あたまのかざりがふえた', icon: '🎀', desc: 'あたまの かざりが ふえたよ！' },
  'decor-more': { label: 'かざりがふえた', icon: '✨', desc: 'かざりが ふえて きらきらに なったよ！' },
  'flower-more': { label: 'はながふえた', icon: '🌸', desc: 'はなが ふえたよ！' },
  bigger: { label: 'からだがおおきくなった', icon: '📏', desc: 'からだが おおきく なったよ！' },
};

function renderNavianStage(navian: NavianCharacter, extraClass = ''): HTMLElement {
  const wrap = document.createElement('div');
  wrap.className = `tf-navian-box ${extraClass}`.trim();
  wrap.appendChild(createNavianImg(navian, { className: 'tf-navian-img' }));
  return wrap;
}

export const transformGame: MinigameModule = {
  id: 'transform',
  mount(ctx: MinigameContext) {
    const timers = new TimerBag();
    const cfg = DIFFICULTY_CONFIGS[ctx.difficulty].transform;
    const families = getFamilies().filter((f) => EVOLUTION_CHANGES[f[0].id]);

    let round = 0;
    let correctCount = 0;
    let streak = 0;
    let maxStreak = 0;
    let lastFamilyId = '';

    const startRound = () => {
      if (timers.isDestroyed()) return;
      round += 1;
      ctx.onProgress(round, ctx.totalRounds);

      // 系統と段階（0->1 / 1->2）を選ぶ。同じ系統は続けない
      let family = ctx.rng.pick(families);
      for (let i = 0; i < 6 && family[0].id === lastFamilyId; i++) family = ctx.rng.pick(families);
      lastFamilyId = family[0].id;
      const stage = ctx.rng.next() < 0.5 ? 0 : 1;
      const beforeNavian = family[stage];
      const afterNavian = family[stage + 1];
      const info = EVOLUTION_CHANGES[family[0].id][stage];

      ctx.onNavianSeen(beforeNavian.id);
      ctx.onNavianSeen(afterNavian.id);

      // 正解は実際に変わった部分から、難易度の数だけ
      const changedTags = ctx.rng.sample(
        info.changed,
        Math.min(cfg.changeCount, info.changed.length),
      );
      const changedSet = new Set<EvolutionChangeTag>(changedTags);
      // 不正解は「変わっていないことが絵で分かる部分」だけから
      const distractors = ctx.rng.sample(
        info.unchanged,
        Math.max(0, cfg.choiceCount - changedTags.length),
      );
      const choiceTags = ctx.rng.shuffle([...changedTags, ...distractors]);

      let phase: 'observe' | 'flash' | 'answer' | 'done' = 'observe';
      const foundTags = new Set<EvolutionChangeTag>();
      let hadMistake = false;
      let observeTimerId = -1;

      ctx.container.innerHTML = '';
      const root = document.createElement('div');
      root.className = 'mg-layout mg-transform';

      const banner = createBanner(
        'この ナビアンを よく おぼえてね！',
        'はね・いろ・ツノ・もよう・かざりを しっかり みておこう',
      );
      root.appendChild(banner);

      const stageEl = document.createElement('div');
      stageEl.className = 'mg-stage transform-stage';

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
      stageEl.appendChild(timerRow);

      const displayWrap = document.createElement('div');
      displayWrap.className = 'tf-display-wrap';
      displayWrap.appendChild(renderNavianStage(beforeNavian, 'anim-pop-in'));
      stageEl.appendChild(displayWrap);

      const curtain = document.createElement('div');
      curtain.className = 'stage-curtain tf-flash-curtain hidden';
      curtain.innerHTML = '<div class="curtain-text">✨ へんしん！！ ✨</div>';
      stageEl.appendChild(curtain);

      const feedbackEl = document.createElement('div');
      feedbackEl.className = 'mg-feedback';
      stageEl.appendChild(feedbackEl);

      root.appendChild(stageEl);

      const tray = document.createElement('div');
      tray.className = 'tf-choice-tray hidden';

      for (const tag of choiceTags) {
        const def = TAG_DEFS[tag];
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'tf-part-btn';
        btn.innerHTML = `
          <span class="tf-part-icon">${def.icon}</span>
          <span class="tf-part-label">${def.label}</span>
        `;

        btn.addEventListener('click', () => {
          if (phase !== 'answer' || btn.disabled) return;

          if (changedSet.has(tag)) {
            btn.disabled = true;
            btn.classList.add('is-correct');
            foundTags.add(tag);
            ctx.playSfx('tap', foundTags.size);
            spawnSparkles(btn, 8);

            const left = changedTags.length - foundTags.size;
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

              // まえ -> へんしんご を並べて見比べる
              displayWrap.innerHTML = '';
              const compare = document.createElement('div');
              compare.className = 'tf-compare-row anim-pop-in';

              const beforeCol = document.createElement('div');
              beforeCol.className = 'tf-compare-col';
              beforeCol.innerHTML = '<div class="tf-compare-tag">まえ</div>';
              beforeCol.appendChild(renderNavianStage(beforeNavian, 'is-mini'));

              const arrow = document.createElement('div');
              arrow.className = 'tf-compare-arrow';
              arrow.textContent = '➡';

              const afterCol = document.createElement('div');
              afterCol.className = 'tf-compare-col';
              afterCol.innerHTML = '<div class="tf-compare-tag is-after">へんしんご</div>';
              afterCol.appendChild(renderNavianStage(afterNavian, 'is-mini'));

              compare.appendChild(beforeCol);
              compare.appendChild(arrow);
              compare.appendChild(afterCol);
              displayWrap.appendChild(compare);

              const names = changedTags.map((t) => TAG_DEFS[t].label).join('・');
              feedbackEl.textContent = `せいかい！ ${names}！`;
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
              }, 1600);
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
          displayWrap.appendChild(renderNavianStage(afterNavian, 'anim-pop-in'));
          tray.classList.remove('hidden');

          banner.querySelector('.question-banner-main')!.textContent =
            changedTags.length === 1
              ? 'どこが へんしんしたかな？'
              : `かわった ${changedTags.length}つを えらんでね！`;
          const sub = banner.querySelector('.question-banner-sub');
          if (sub) {
            sub.textContent =
              changedTags.length === 1
                ? 'まえの すがたと くらべて、かわった ところを タップしよう！'
                : `まえの すがたと くらべて、かわった ところを ${changedTags.length}つ タップしよう！`;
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
