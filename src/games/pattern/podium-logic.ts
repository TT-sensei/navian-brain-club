import { DIFFICULTY_CONFIGS } from '../../core/difficulty';
import type { Rng } from '../../core/rng';
import { createNavianImg, getAllNavians } from '../../data/navian-data';
import type { NavianColor } from '../../types';
import type { NavianCharacter } from '../../types';
import {
  createBanner,
  spawnSparkles,
  TimerBag,
  type MinigameContext,
  type MinigameModule,
} from '../base';

type ClueKind =
  | 'faster'
  | 'slower'
  | 'exactFirst'
  | 'exactLast'
  | 'exactRank'
  | 'notFirst'
  | 'notLast'
  | 'rightAfter'
  | 'between';

interface LogicClue {
  kind: ClueKind;
  a: number;
  b?: number;
  c?: number;
  rank?: number;
  isDirect: boolean;
}

interface PodiumPuzzle {
  contestants: NavianCharacter[];
  /** solution[rank] = contestant index (rank 0 = 1い, rank N-1 = last) */
  solution: number[];
  clues: LogicClue[];
}

const RANK_MEDALS = ['👑', '🥈', '🥉', '⭐', '🌸'] as const;

/** チップの色は見た目の色に合わせる（設定上の分類は使わない） */
const COLOR_CHIP: Record<NavianColor, { bg: string; accent: string }> = {
  red: { bg: '#FFE2D8', accent: '#EF553F' },
  blue: { bg: '#D9F0FF', accent: '#3999E8' },
  green: { bg: '#DCF7DF', accent: '#48A85B' },
  yellow: { bg: '#FFF2C2', accent: '#E5B83E' },
  purple: { bg: '#EFE0FF', accent: '#7B5EA7' },
  pink: { bg: '#FFE0EC', accent: '#E56B9F' },
  white: { bg: '#F1F3F5', accent: '#868E96' },
};

/** Generate all permutations of [0 .. n-1]. For n <= 5, n! <= 120. */
function generatePermutations(n: number): number[][] {
  const result: number[][] = [];
  const current: number[] = [];
  const used = new Array<boolean>(n).fill(false);

  const backtrack = () => {
    if (current.length === n) {
      result.push([...current]);
      return;
    }
    for (let i = 0; i < n; i++) {
      if (used[i]) continue;
      used[i] = true;
      current.push(i);
      backtrack();
      current.pop();
      used[i] = false;
    }
  };
  backtrack();
  return result;
}

function testClue(perm: readonly number[], clue: LogicClue): boolean {
  const n = perm.length;
  const rA = perm.indexOf(clue.a);
  if (rA < 0) return false;

  switch (clue.kind) {
    case 'faster': {
      const rB = perm.indexOf(clue.b!);
      return rB >= 0 && rA < rB;
    }
    case 'slower': {
      const rB = perm.indexOf(clue.b!);
      return rB >= 0 && rA > rB;
    }
    case 'exactFirst':
      return rA === 0;
    case 'exactLast':
      return rA === n - 1;
    case 'exactRank':
      return rA === clue.rank!;
    case 'notFirst':
      return rA !== 0;
    case 'notLast':
      return rA !== n - 1;
    case 'rightAfter': {
      const rB = perm.indexOf(clue.b!);
      return rB >= 0 && rA === rB + 1;
    }
    case 'between': {
      const rB = perm.indexOf(clue.b!);
      const rC = perm.indexOf(clue.c!);
      if (rB < 0 || rC < 0) return false;
      return (rB < rA && rA < rC) || (rC < rA && rA < rB);
    }
  }
}

function solveClues(allPerms: readonly number[][], clues: readonly LogicClue[]): number[][] {
  return allPerms.filter((perm) => clues.every((c) => testClue(perm, c)));
}

function pickDistinctColorNavians(
  all: readonly NavianCharacter[],
  count: number,
  rng: Rng,
): NavianCharacter[] {
  const shuffled = rng.shuffle(all);
  const picked: NavianCharacter[] = [];
  const usedColors = new Set<string>();

  for (const n of shuffled) {
    if (!usedColors.has(n.features.color)) {
      picked.push(n);
      usedColors.add(n.features.color);
      if (picked.length === count) return picked;
    }
  }
  for (const n of shuffled) {
    if (!picked.some((p) => p.id === n.id)) {
      picked.push(n);
      if (picked.length === count) return picked;
    }
  }
  return picked;
}

function enumerateTrueClues(
  truth: readonly number[],
  opts: {
    allowNegation: boolean;
    allowNextTo: boolean;
    allowBetween: boolean;
  },
): LogicClue[] {
  const n = truth.length;
  const rankOf = new Array<number>(n);
  for (let r = 0; r < n; r++) {
    rankOf[truth[r]] = r;
  }

  const clues: LogicClue[] = [];

  // Relative speed clues (A faster than B; also slower for variety when n >= 4)
  for (let a = 0; a < n; a++) {
    for (let b = 0; b < n; b++) {
      if (a === b) continue;
      if (rankOf[a] < rankOf[b]) {
        clues.push({ kind: 'faster', a, b, isDirect: false });
      } else if (n >= 4 && rankOf[a] > rankOf[b]) {
        clues.push({ kind: 'slower', a, b, isDirect: false });
      }
    }
  }

  // Direct anchor clues
  clues.push({ kind: 'exactFirst', a: truth[0], isDirect: true });
  clues.push({ kind: 'exactLast', a: truth[n - 1], isDirect: true });
  for (let r = 1; r < n - 1; r++) {
    clues.push({ kind: 'exactRank', a: truth[r], rank: r, isDirect: true });
  }

  // Negation clues
  if (opts.allowNegation) {
    for (let i = 0; i < n; i++) {
      if (rankOf[i] !== 0) {
        clues.push({ kind: 'notFirst', a: i, isDirect: false });
      }
      if (rankOf[i] !== n - 1) {
        clues.push({ kind: 'notLast', a: i, isDirect: false });
      }
    }
  }

  // Immediately-after clues
  if (opts.allowNextTo) {
    for (let r = 1; r < n; r++) {
      clues.push({ kind: 'rightAfter', a: truth[r], b: truth[r - 1], isDirect: false });
    }
  }

  // Between clues
  if (opts.allowBetween && n >= 4) {
    for (let r = 1; r < n - 1; r++) {
      for (let left = 0; left < r; left++) {
        for (let right = r + 1; right < n; right++) {
          clues.push({
            kind: 'between',
            a: truth[r],
            b: truth[left],
            c: truth[right],
            isDirect: false,
          });
        }
      }
    }
  }

  return clues;
}

function buildUniquePuzzle(
  allNavians: readonly NavianCharacter[],
  cfg: {
    navianCount: 3 | 4 | 5;
    maxClues: number;
    allowNegation: boolean;
    allowNextTo: boolean;
    allowBetween: boolean;
    preferIndirect: boolean;
  },
  rng: Rng,
): PodiumPuzzle {
  const n = cfg.navianCount;
  const contestants = pickDistinctColorNavians(allNavians, n, rng);
  const allPerms = generatePermutations(n);
  const truth = rng.shuffle(Array.from({ length: n }, (_, i) => i));
  const pool = enumerateTrueClues(truth, cfg);

  let bestClues: LogicClue[] | null = null;

  for (let attempt = 0; attempt < 28; attempt++) {
    let remaining = allPerms;
    const chosen: LogicClue[] = [];
    let directCount = 0;
    const maxDirect = cfg.preferIndirect ? 1 : n === 3 ? 1 : 2;
    const candidates = rng.shuffle(pool);

    while (remaining.length > 1 && chosen.length < cfg.maxClues + 2) {
      // Score candidates that strictly shrink remaining solutions
      const useful: Array<{ clue: LogicClue; nextRemaining: number[][]; score: number }> = [];

      for (const clue of candidates) {
        if (chosen.includes(clue)) continue;
        if (clue.isDirect && directCount >= maxDirect && remaining.length > 2) continue;
        // Avoid duplicate pair comparisons (e.g. both A faster B and B slower A)
        if (
          (clue.kind === 'faster' || clue.kind === 'slower') &&
          chosen.some(
            (c) =>
              (c.kind === 'faster' || c.kind === 'slower') &&
              ((c.a === clue.a && c.b === clue.b) || (c.a === clue.b && c.b === clue.a)),
          )
        ) {
          continue;
        }

        const nextRem = remaining.filter((p) => testClue(p, clue));
        if (nextRem.length === remaining.length || nextRem.length === 0) continue;

        const reduction = remaining.length - nextRem.length;
        let weight = reduction * 2;
        if (clue.kind === 'faster') weight += 4;
        if (clue.kind === 'rightAfter') weight += 3.5;
        if (clue.kind === 'between') weight += 4;
        if (clue.kind === 'notFirst' || clue.kind === 'notLast') weight += 2.5;
        if (clue.isDirect) weight += cfg.preferIndirect ? -5 : 1;
        if (clue.kind === 'exactRank') weight -= 3;
        // Add small randomness for rich variety across rounds
        weight += rng.next() * 3.5;

        useful.push({ clue, nextRemaining: nextRem, score: weight });
      }

      if (useful.length === 0) break;
      useful.sort((x, y) => y.score - x.score);
      const topK = Math.min(3, useful.length);
      const picked = useful[rng.int(0, topK - 1)];
      chosen.push(picked.clue);
      if (picked.clue.isDirect) directCount += 1;
      remaining = picked.nextRemaining;
    }

    if (remaining.length !== 1) continue;

    // Prune any redundant clues so every displayed clue is meaningful
    const pruned = [...chosen];
    for (let i = pruned.length - 1; i >= 0; i--) {
      const without = pruned.filter((_, idx) => idx !== i);
      if (without.length > 0 && solveClues(allPerms, without).length === 1) {
        pruned.splice(i, 1);
      }
    }

    // Verify uniqueness and exact match with truth
    const solved = solveClues(allPerms, pruned);
    if (
      solved.length === 1 &&
      solved[0].every((v, idx) => v === truth[idx])
    ) {
      const hasRelative = pruned.some((c) => !c.isDirect);
      if (pruned.length <= cfg.maxClues && hasRelative) {
        bestClues = rng.shuffle(pruned);
        break;
      }
      if (!bestClues || pruned.length < bestClues.length) {
        bestClues = rng.shuffle(pruned);
      }
    }
  }

  // Deterministic guaranteed-unique fallback chain (truth[0] > truth[1] > ... > truth[n-1])
  if (!bestClues) {
    const chain: LogicClue[] = [];
    for (let r = 0; r < n - 1; r++) {
      chain.push({ kind: 'faster', a: truth[r], b: truth[r + 1], isDirect: false });
    }
    bestClues = rng.shuffle(chain);
  }

  return {
    contestants,
    solution: truth,
    clues: bestClues,
  };
}

function createInlineNavianChip(navian: NavianCharacter): HTMLElement {
  const chip = document.createElement('span');
  chip.className = 'podium-clue-chip';
  const chipColor = COLOR_CHIP[navian.features.color];
  chip.style.setProperty('--chip-bg', chipColor.bg);
  chip.style.setProperty('--chip-accent', chipColor.accent);

  const img = createNavianImg(navian, { className: 'podium-clue-icon' });
  const name = document.createElement('span');
  name.className = 'podium-clue-name';
  name.textContent = navian.name;

  chip.appendChild(img);
  chip.appendChild(name);
  return chip;
}

function createTextSpan(text: string, emphasize = false): HTMLElement {
  const span = document.createElement('span');
  span.className = emphasize ? 'podium-clue-em' : 'podium-clue-txt';
  span.textContent = text;
  return span;
}

function renderClueContent(
  clue: LogicClue,
  contestants: readonly NavianCharacter[],
): DocumentFragment {
  const frag = document.createDocumentFragment();
  const navA = contestants[clue.a];
  const navB = clue.b !== undefined ? contestants[clue.b] : undefined;
  const navC = clue.c !== undefined ? contestants[clue.c] : undefined;

  frag.appendChild(createInlineNavianChip(navA));

  switch (clue.kind) {
    case 'faster':
      frag.appendChild(createTextSpan('は'));
      frag.appendChild(createInlineNavianChip(navB!));
      frag.appendChild(createTextSpan('より'));
      frag.appendChild(createTextSpan('はやい', true));
      break;
    case 'slower':
      frag.appendChild(createTextSpan('は'));
      frag.appendChild(createInlineNavianChip(navB!));
      frag.appendChild(createTextSpan('より'));
      frag.appendChild(createTextSpan('おそい', true));
      break;
    case 'exactFirst':
      frag.appendChild(createTextSpan('は'));
      frag.appendChild(createTextSpan('1ばん はやい（1い）', true));
      break;
    case 'exactLast':
      frag.appendChild(createTextSpan('は'));
      frag.appendChild(createTextSpan('いちばん おそい（さいご）', true));
      break;
    case 'exactRank':
      frag.appendChild(createTextSpan('は'));
      frag.appendChild(createTextSpan(`${clue.rank! + 1}い`, true));
      frag.appendChild(createTextSpan('だよ'));
      break;
    case 'notFirst':
      frag.appendChild(createTextSpan('は'));
      frag.appendChild(createTextSpan('1い じゃない', true));
      break;
    case 'notLast':
      frag.appendChild(createTextSpan('は'));
      frag.appendChild(createTextSpan('さいご じゃない', true));
      break;
    case 'rightAfter':
      frag.appendChild(createTextSpan('は'));
      frag.appendChild(createInlineNavianChip(navB!));
      frag.appendChild(createTextSpan('の'));
      frag.appendChild(createTextSpan('すぐ つぎ', true));
      break;
    case 'between':
      frag.appendChild(createTextSpan('は'));
      frag.appendChild(createInlineNavianChip(navB!));
      frag.appendChild(createTextSpan('と'));
      frag.appendChild(createInlineNavianChip(navC!));
      frag.appendChild(createTextSpan('の'));
      frag.appendChild(createTextSpan('あいだ', true));
      break;
  }

  return frag;
}

/**
 * PATTERN 03: だれがいちばん？ (podium-logic)
 * Deduce the exact race ranking from clues and place Navians on the podium.
 */
export const podiumLogicGame: MinigameModule = {
  id: 'podium-logic',
  mount(ctx: MinigameContext) {
    const timers = new TimerBag();
    const cfg = DIFFICULTY_CONFIGS[ctx.difficulty].podiumLogic;
    const allNavians = getAllNavians();

    let round = 0;
    let lastContestantKey = '';
    let correctCount = 0;
    let streak = 0;
    let maxStreak = 0;

    const startRound = () => {
      if (timers.isDestroyed()) return;
      round += 1;
      ctx.onProgress(round, ctx.totalRounds);

      let puzzle = buildUniquePuzzle(allNavians, cfg, ctx.rng);
      for (let i = 0; i < 8; i++) {
        const key = puzzle.contestants.map((c) => c.id).sort().join(',');
        if (key !== lastContestantKey) {
          lastContestantKey = key;
          break;
        }
        puzzle = buildUniquePuzzle(allNavians, cfg, ctx.rng);
      }
      const n = puzzle.contestants.length;
      puzzle.contestants.forEach((nav) => ctx.onNavianSeen(nav.id));

      const placements: Array<number | null> = new Array(n).fill(null);
      let selectedRank: number | null = 0;
      let locked = false;
      let hadMistake = false;
      let clueStates: Array<'neutral' | 'ok' | 'mismatch'> = puzzle.clues.map(() => 'neutral');

      ctx.container.innerHTML = '';
      const root = document.createElement('div');
      root.className = 'mg-layout mg-podium';

      const banner = createBanner(
        'だれが 1ばん はやいかな？',
        'ヒントを せいりして、1いから じゅんに ひょうしょうだいに のせよう！',
      );
      root.appendChild(banner);

      const stage = document.createElement('div');
      stage.className = 'mg-stage podium-stage';

      const arena = document.createElement('div');
      arena.className = `podium-arena count-${n}`;

      const cluesWrap = document.createElement('div');
      cluesWrap.className = `podium-clues count-${puzzle.clues.length}`;

      const feedbackEl = document.createElement('div');
      feedbackEl.className = 'mg-feedback';

      const stageMain = document.createElement('div');
      stageMain.className = 'podium-stage-main';
      stageMain.appendChild(arena);
      stageMain.appendChild(cluesWrap);

      stage.appendChild(stageMain);
      stage.appendChild(feedbackEl);
      root.appendChild(stage);

      const trayBar = document.createElement('div');
      trayBar.className = 'podium-tray-bar';

      const trayCandidates = document.createElement('div');
      trayCandidates.className = 'podium-candidates';

      const trayActions = document.createElement('div');
      trayActions.className = 'podium-actions';

      const resetBtn = document.createElement('button');
      resetBtn.type = 'button';
      resetBtn.className = 'podium-reset-btn';
      resetBtn.textContent = 'やりなおす';

      const checkBtn = document.createElement('button');
      checkBtn.type = 'button';
      checkBtn.className = 'podium-check-btn';
      checkBtn.textContent = 'けってい！';

      trayActions.appendChild(resetBtn);
      trayActions.appendChild(checkBtn);
      trayBar.appendChild(trayCandidates);
      trayBar.appendChild(trayActions);
      root.appendChild(trayBar);

      ctx.container.appendChild(root);

      const findNextEmptyRank = (from: number): number | null => {
        for (let offset = 1; offset <= n; offset++) {
          const idx = (from + offset) % n;
          if (placements[idx] === null) return idx;
        }
        return null;
      };

      const clearClueHighlights = () => {
        if (clueStates.some((s) => s !== 'neutral')) {
          clueStates = puzzle.clues.map(() => 'neutral');
        }
      };

      const slotEls: HTMLButtonElement[] = [];
      const clueEls: HTMLElement[] = [];

      const render = (celebrate = false) => {
        // Render Podium Slots
        arena.innerHTML = '';
        slotEls.length = 0;

        for (let rank = 0; rank < n; rank++) {
          const placedIdx = placements[rank];
          const isSelected = !locked && selectedRank === rank;

          const col = document.createElement('button');
          col.type = 'button';
          col.className = [
            'podium-col',
            `rank-${rank + 1}`,
            isSelected ? 'is-selected' : '',
            placedIdx !== null ? 'is-filled' : 'is-empty',
            celebrate ? 'is-celebrating' : '',
          ]
            .filter(Boolean)
            .join(' ');
          col.setAttribute('aria-label', `${rank + 1}いの ばしょ`);

          const figureBox = document.createElement('div');
          figureBox.className = 'podium-figure-box';
          if (placedIdx !== null) {
            const nav = puzzle.contestants[placedIdx];
            const img = createNavianImg(nav, { className: 'podium-figure-img' });
            figureBox.appendChild(img);
            const tag = document.createElement('div');
            tag.className = 'podium-placed-name';
            tag.textContent = nav.name;
            figureBox.appendChild(tag);
          } else {
            const q = document.createElement('span');
            q.className = 'podium-empty-mark';
            q.textContent = isSelected ? 'ここにのせる' : '？';
            figureBox.appendChild(q);
          }

          const step = document.createElement('div');
          step.className = 'podium-step';
          step.innerHTML = `
            <span class="podium-medal">${RANK_MEDALS[rank] ?? '⭐'}</span>
            <span class="podium-rank-label">${rank + 1}い</span>
          `;

          col.appendChild(figureBox);
          col.appendChild(step);

          col.addEventListener('click', () => {
            if (locked) return;
            clearClueHighlights();
            if (placements[rank] !== null) {
              // Tap a filled podium slot to return that Navian to tray & select this slot
              placements[rank] = null;
              selectedRank = rank;
              ctx.playSfx('tap', -1);
              feedbackEl.textContent = `${rank + 1}いの ナビアンを もどしたよ！`;
              feedbackEl.className = 'mg-feedback';
            } else {
              selectedRank = rank;
              ctx.playSfx('tap');
              feedbackEl.textContent = `${rank + 1}いに のせる ナビアンを タップしてね！`;
              feedbackEl.className = 'mg-feedback';
            }
            render();
          });

          slotEls.push(col);
          arena.appendChild(col);
        }

        // Render Clue Cards
        cluesWrap.innerHTML = '';
        clueEls.length = 0;

        puzzle.clues.forEach((clue, idx) => {
          const card = document.createElement('div');
          const state = clueStates[idx];
          card.className = [
            'podium-clue-card',
            state === 'ok' ? 'is-clue-ok' : '',
            state === 'mismatch' ? 'is-clue-mismatch anim-shake' : '',
          ]
            .filter(Boolean)
            .join(' ');

          const numBadge = document.createElement('span');
          numBadge.className = 'podium-clue-num';
          numBadge.textContent = state === 'ok' ? '⭕' : state === 'mismatch' ? '❌' : `${idx + 1}`;

          const body = document.createElement('div');
          body.className = 'podium-clue-body';
          body.appendChild(renderClueContent(clue, puzzle.contestants));

          card.appendChild(numBadge);
          card.appendChild(body);
          clueEls.push(card);
          cluesWrap.appendChild(card);
        });

        // Render Candidate Tray
        trayCandidates.innerHTML = '';
        puzzle.contestants.forEach((nav, idx) => {
          const isPlaced = placements.includes(idx);
          const btn = document.createElement('button');
          btn.type = 'button';
          btn.className = `podium-candidate-btn ${isPlaced ? 'is-used' : ''}`;
          btn.disabled = locked || isPlaced;

          btn.style.setProperty('--cand-bg', COLOR_CHIP[nav.features.color].bg);

          btn.appendChild(createNavianImg(nav, { className: 'podium-candidate-img' }));
          const label = document.createElement('span');
          label.className = 'podium-candidate-name';
          label.textContent = nav.name;
          btn.appendChild(label);

          btn.addEventListener('click', () => {
            if (locked || isPlaced) return;
            clearClueHighlights();

            const targetRank =
              selectedRank !== null
                ? selectedRank
                : placements.findIndex((p) => p === null);
            if (targetRank < 0) return;

            placements[targetRank] = idx;
            ctx.playSfx('pop', n - targetRank);
            selectedRank = findNextEmptyRank(targetRank);

            const allFilled = placements.every((p) => p !== null);
            if (allFilled) {
              feedbackEl.textContent = 'みんな のったよ！「けってい！」を おそう！';
              feedbackEl.className = 'mg-feedback';
            } else {
              feedbackEl.textContent = '';
              feedbackEl.className = 'mg-feedback';
            }
            render();
          });

          trayCandidates.appendChild(btn);
        });

        const placedCount = placements.filter((p) => p !== null).length;
        const allFilled = placedCount === n;
        resetBtn.disabled = locked || placedCount === 0;
        checkBtn.disabled = locked || !allFilled;
        checkBtn.classList.toggle('is-ready', !locked && allFilled);
      };

      resetBtn.addEventListener('click', () => {
        if (locked) return;
        for (let i = 0; i < n; i++) placements[i] = null;
        selectedRank = 0;
        clearClueHighlights();
        ctx.playSfx('tap', -2);
        feedbackEl.textContent = 'もういちど 1いから ならべてみよう！';
        feedbackEl.className = 'mg-feedback';
        render();
      });

      checkBtn.addEventListener('click', () => {
        if (locked) return;
        if (placements.some((p) => p === null)) return;

        const guess = placements as number[];
        const results = puzzle.clues.map((c) => testClue(guess, c));
        const allMatch = results.every(Boolean);

        if (allMatch) {
          locked = true;
          clueStates = puzzle.clues.map(() => 'ok');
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

          feedbackEl.textContent = `せいかい！ 1いは「${puzzle.contestants[guess[0]].name}」だよ！`;
          feedbackEl.className = 'mg-feedback is-good';
          render(true);

          slotEls.forEach((el, idx) => {
            timers.setTimeout(() => spawnSparkles(el, 8), idx * 90);
          });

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
          }, 1550);
        } else {
          hadMistake = true;
          clueStates = results.map((ok) => (ok ? 'ok' : 'mismatch'));
          ctx.playSfx('wrong');
          feedbackEl.textContent = 'おしい！ ❌の ヒントを もういちど みて、タップで いれかえよう！';
          feedbackEl.className = 'mg-feedback is-try';
          render();
        }
      });

      render();
    };

    startRound();

    return {
      destroy() {
        timers.destroy();
      },
    };
  },
};
