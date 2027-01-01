import { sfx } from './core/audio';
import { DIFFICULTY_CONFIGS, suggestNextDifficulty } from './core/difficulty';
import { createRng, getTodayKey } from './core/rng';
import { finalizeGameRun } from './core/score-manager';
import { bindClubAutoSave, createDefaultSave, loadClubSave, saveClubSave } from './core/storage';
import {
  BADGE_DEFS,
  CATEGORIES,
  DIFFICULTY_INFO,
  GAMES,
  getGameMeta,
  getGamesByCategory,
} from './data/game-data';
import {
  ATTR_LABELS,
  COLOR_LABELS,
  createNavianImg,
  getAllNavians,
  getEvolutionFamily,
  getEvolutionStage,
  getNavianById,
  PATTERN_LABELS,
  preloadNavianImages,
  SHAPE_LABELS,
  STAGE_LABELS,
} from './data/navian-data';
import type { MinigameInstance } from './games/base';
import { preloadSearchFieldAssets } from './games/find/search';
import { getMinigameModule } from './games/registry';
import type {
  DifficultyLevel,
  GameCategory,
  GameId,
  GameRunResult,
  SaveData,
  ScreenName,
} from './types';
import { mountScratchCardModal } from './ui/scratch-card';

class NavianBrainClubApp {
  private root: HTMLElement;
  private save: SaveData = createDefaultSave();
  private view: ScreenName = 'title';
  private activeCategory: GameCategory = 'memory';
  private activeGameId: GameId | null = null;
  private activeMinigame: MinigameInstance | null = null;
  private lastResult: GameRunResult | null = null;
  private currentScore = 0;
  private currentStreak = 0;
  private paused = false;
  private selectedZukanId: string | null = null;

  constructor(root: HTMLElement) {
    this.root = root;
  }

  async init(): Promise<void> {
    preloadNavianImages();
    preloadSearchFieldAssets();
    this.save = await loadClubSave();
    sfx.setMuted(this.save.muted);
    bindClubAutoSave(() => this.save);

    // Unlock Web Audio on first user interaction
    const unlockOnce = () => {
      sfx.unlock();
      window.removeEventListener('pointerdown', unlockOnce);
    };
    window.addEventListener('pointerdown', unlockOnce, { passive: true });

    this.registerWindowHandle();
    this.renderLobby();
  }

  private registerWindowHandle(): void {
    const self = this;
    window.game = {
      get state() {
        const mappedScreen: 'title' | 'playing' | 'gameover' =
          self.view === 'playing'
            ? 'playing'
            : self.view === 'result'
              ? 'gameover'
              : 'title';
        return {
          screen: mappedScreen,
          view: self.view,
          score: self.currentScore,
          lives: 3,
          clubPoints: self.save.clubPoints,
          difficulty: self.save.difficulty,
          activeGame: self.activeGameId,
          discoveredCount: self.save.discoveredNavians.length,
          totalNavians: getAllNavians().length,
          player: { x: 0, y: 0 },
        };
      },
      sim(_seconds: number) {
        // Turn-based / DOM-driven puzzle collection; no physics step needed
      },
      pause() {
        self.paused = true;
      },
      resume() {
        self.paused = false;
      },
      startGame(gameId: GameId) {
        self.startMinigame(gameId, { isDaily: false });
      },
      openView(view: ScreenName) {
        if (view === 'title') self.renderLobby();
        else if (view === 'collection') self.renderCollection();
        else if (view === 'records') self.renderRecords();
        else if (view === 'settings') self.renderSettings();
        else if (view === 'daily') self.renderDailyChallenge();
      },
    };
  }

  private unmountMinigame(): void {
    if (this.activeMinigame) {
      this.activeMinigame.destroy();
      this.activeMinigame = null;
    }
  }

  private persist(): void {
    void saveClubSave(this.save);
  }

  /* =========================================================
   * HOME / CLUB LOBBY
   * ========================================================= */
  private renderLobby(): void {
    this.unmountMinigame();
    this.view = 'title';
    this.activeGameId = null;

    const today = getTodayKey();
    const scratchReady = !this.save.scratchClaimedDates.includes(today);
    const dailyDone = this.save.dailyCompletedDates.includes(today);
    const diffInfo = DIFFICULTY_INFO[this.save.difficulty];

    this.root.innerHTML = '';
    const page = document.createElement('div');
    page.className = 'lobby-screen';

    // Top status strip
    const topBar = document.createElement('header');
    topBar.className = 'lobby-topbar';

    const leftStatus = document.createElement('div');
    leftStatus.className = 'lobby-status-pills';
    leftStatus.innerHTML = `
      <span class="status-pill is-points">💎 ${this.save.clubPoints} pt</span>
      <span class="status-pill is-diff" style="--diff-color:${diffInfo.color}">
        ${diffInfo.label}（${diffInfo.jaLabel}）
      </span>
    `;

    const rightControls = document.createElement('div');
    rightControls.className = 'lobby-top-actions';

    const scratchBtn = document.createElement('button');
    scratchBtn.type = 'button';
    scratchBtn.className = `scratch-pill-btn ${scratchReady ? 'is-ready' : ''}`;
    scratchBtn.innerHTML = scratchReady
      ? '✨ ラッキースクラッチ！'
      : '🎫 スクラッチずみ';
    scratchBtn.addEventListener('click', () => {
      sfx.play('tap');
      this.openScratchCard();
    });

    const muteBtn = document.createElement('button');
    muteBtn.type = 'button';
    muteBtn.className = 'icon-round-btn';
    muteBtn.setAttribute('aria-label', 'おとの オン・オフ');
    muteBtn.textContent = this.save.muted ? '🔇' : '🔊';
    muteBtn.addEventListener('click', () => {
      this.save.muted = !this.save.muted;
      sfx.setMuted(this.save.muted);
      if (!this.save.muted) sfx.play('tap');
      muteBtn.textContent = this.save.muted ? '🔇' : '🔊';
      this.persist();
    });

    rightControls.appendChild(scratchBtn);
    rightControls.appendChild(muteBtn);
    topBar.appendChild(leftStatus);
    topBar.appendChild(rightControls);
    page.appendChild(topBar);

    // Central Logo
    const hero = document.createElement('div');
    hero.className = 'lobby-hero';
    hero.innerHTML = `
      <div class="club-logo-badge">
        <div class="club-logo-en">NAVIAN BRAIN CLUB</div>
        <div class="club-logo-ja">ナビアンブレインクラブ</div>
        <div class="club-logo-sub">きおく・リズム・パターン・かんさつ 脳トレゲームセンター</div>
      </div>
    `;
    page.appendChild(hero);

    // 3 Large Category Cards
    const catGrid = document.createElement('main');
    catGrid.className = 'category-grid';

    for (const cat of CATEGORIES) {
      const card = document.createElement('button');
      card.type = 'button';
      card.className = `category-card cat-${cat.id}`;
      card.style.setProperty('--cat-accent', cat.accent);
      card.style.background = cat.bgGradient;

      const mascotsWrap = document.createElement('div');
      mascotsWrap.className = 'category-mascots';
      for (const mId of cat.mascots) {
        const img = createNavianImg(getNavianById(mId), { className: 'category-mascot-img' });
        mascotsWrap.appendChild(img);
      }

      const info = document.createElement('div');
      info.className = 'category-info';
      const gameCount = getGamesByCategory(cat.id).length;
      info.innerHTML = `
        <div class="category-en">${cat.enTitle}</div>
        <div class="category-ja">${cat.jaTitle}</div>
        <div class="category-tagline">${cat.tagline}</div>
        <div class="category-count-pill">${gameCount}ゲーム あそべる！</div>
      `;

      card.appendChild(mascotsWrap);
      card.appendChild(info);

      card.addEventListener('click', () => {
        sfx.play('tap');
        this.activeCategory = cat.id;
        this.renderCategoryPicker(cat.id);
      });

      catGrid.appendChild(card);
    }
    page.appendChild(catGrid);

    // Bottom Navigation Bar
    const bottomNav = document.createElement('nav');
    bottomNav.className = 'lobby-bottom-nav';
    bottomNav.setAttribute('aria-label', 'クラブメニュー');

    const navItems: Array<{
      icon: string;
      label: string;
      badge?: string;
      action: () => void;
    }> = [
      {
        icon: '📅',
        label: '今日のチャレンジ',
        badge: dailyDone ? 'クリア!' : 'NEW',
        action: () => this.renderDailyChallenge(),
      },
      {
        icon: '📖',
        label: 'コレクション',
        badge: `${this.save.discoveredNavians.length}/${getAllNavians().length}`,
        action: () => this.renderCollection(),
      },
      {
        icon: '🏆',
        label: '記録',
        action: () => this.renderRecords(),
      },
      {
        icon: '⚙️',
        label: '設定',
        action: () => this.renderSettings(),
      },
    ];

    for (const item of navItems) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'bottom-nav-btn';
      btn.innerHTML = `
        <span class="bottom-nav-icon">${item.icon}</span>
        <span class="bottom-nav-label">${item.label}</span>
        ${item.badge ? `<span class="bottom-nav-badge">${item.badge}</span>` : ''}
      `;
      btn.addEventListener('click', () => {
        sfx.play('tap');
        item.action();
      });
      bottomNav.appendChild(btn);
    }

    page.appendChild(bottomNav);
    this.root.appendChild(page);
  }

  private openScratchCard(): void {
    const today = getTodayKey();
    const modal = mountScratchCardModal({
      save: this.save,
      onClaim: (reward) => {
        if (!this.save.scratchClaimedDates.includes(today)) {
          this.save.scratchClaimedDates.push(today);
          this.save.clubPoints += reward.points;
          if (!this.save.discoveredNavians.includes(reward.bonusNavian.id)) {
            this.save.discoveredNavians.push(reward.bonusNavian.id);
          }
          this.persist();
        }
      },
      onClose: () => {
        if (this.view === 'title') this.renderLobby();
      },
    });
    document.body.appendChild(modal);
  }

  /* =========================================================
   * CATEGORY GAME PICKER
   * ========================================================= */
  private renderCategoryPicker(category: GameCategory): void {
    this.unmountMinigame();
    this.view = 'category';
    const catMeta = CATEGORIES.find((c) => c.id === category) ?? CATEGORIES[0];
    const games = getGamesByCategory(category);
    const diffInfo = DIFFICULTY_INFO[this.save.difficulty];

    this.root.innerHTML = '';
    const page = document.createElement('div');
    page.className = 'sub-screen';

    page.appendChild(
      this.createSubHeader(`${catMeta.enTitle}（${catMeta.jaTitle}）`, () => this.renderLobby()),
    );

    const body = document.createElement('div');
    body.className = 'sub-body category-picker-body';

    // Quick difficulty strip
    const diffStrip = document.createElement('div');
    diffStrip.className = 'quick-diff-strip';
    diffStrip.innerHTML = `<span class="quick-diff-label">なんいど：</span>`;
    (['BEGINNER', 'NORMAL', 'ADVANCED', 'MASTER'] as DifficultyLevel[]).forEach((lvl) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `diff-chip ${this.save.difficulty === lvl ? 'is-selected' : ''}`;
      btn.style.setProperty('--chip-color', DIFFICULTY_INFO[lvl].color);
      btn.textContent = `${DIFFICULTY_INFO[lvl].jaLabel}`;
      btn.addEventListener('click', () => {
        sfx.play('tap');
        this.save.difficulty = lvl;
        this.persist();
        this.renderCategoryPicker(category);
      });
      diffStrip.appendChild(btn);
    });
    body.appendChild(diffStrip);

    const list = document.createElement('div');
    list.className = 'game-pick-grid';

    for (const g of games) {
      const rec = this.save.stats.perGame[g.id];
      const card = document.createElement('button');
      card.type = 'button';
      card.className = 'game-pick-card';
      card.style.setProperty('--game-accent', g.accentColor);

      const iconWrap = document.createElement('div');
      iconWrap.className = 'game-pick-icon';
      iconWrap.appendChild(createNavianImg(getNavianById(g.iconNavianId)));

      const textWrap = document.createElement('div');
      textWrap.className = 'game-pick-text';
      textWrap.innerHTML = `
        <div class="game-pick-code">${g.code}</div>
        <div class="game-pick-title">${g.title}</div>
        <div class="game-pick-desc">${g.description}</div>
        <div class="game-pick-meta">
          <span>${rec ? `ベスト ${rec.bestScore}点（${rec.bestAccuracy}%）` : 'はじめて あそぶよ！'}</span>
          <span class="play-cta-pill">あそぶ ▶</span>
        </div>
      `;

      card.appendChild(iconWrap);
      card.appendChild(textWrap);
      card.addEventListener('click', () => {
        sfx.play('tap');
        this.startMinigame(g.id, { isDaily: false });
      });

      list.appendChild(card);
    }

    body.appendChild(list);

    const note = document.createElement('div');
    note.className = 'sub-footer-note';
    note.textContent = `いまの なんいど：${diffInfo.label}（${diffInfo.jaLabel}）— どのゲームも さいしょから あそべるよ！`;
    body.appendChild(note);

    page.appendChild(body);
    this.root.appendChild(page);
  }

  /* =========================================================
   * ACTIVE MINIGAME SHELL
   * ========================================================= */
  private startMinigame(
    gameId: GameId,
    opts: { isDaily: boolean; seed?: string; rounds?: number },
  ): void {
    this.unmountMinigame();
    this.view = 'playing';
    this.activeGameId = gameId;
    this.currentScore = 0;
    this.currentStreak = 0;

    const meta = getGameMeta(gameId);
    const diff = this.save.difficulty;
    const totalRounds = opts.rounds ?? DIFFICULTY_CONFIGS[diff].rounds;
    const rng = opts.seed ? createRng(opts.seed) : createRng();
    const startedAt = performance.now();
    const seenNavians = new Set<string>();

    this.root.innerHTML = '';
    const shell = document.createElement('div');
    shell.className = 'game-shell';

    // Compact zero-scroll header
    const hud = document.createElement('header');
    hud.className = 'game-hud';

    const backBtn = document.createElement('button');
    backBtn.type = 'button';
    backBtn.className = 'hud-back-btn';
    backBtn.textContent = '◀ もどる';
    backBtn.addEventListener('click', () => {
      sfx.play('tap');
      this.unmountMinigame();
      this.renderLobby();
    });

    const titleWrap = document.createElement('div');
    titleWrap.className = 'hud-title-wrap';
    titleWrap.innerHTML = `
      <span class="hud-game-title">${opts.isDaily ? '📅 今日のチャレンジ：' : ''}${meta.title}</span>
      <span class="hud-diff-tag" style="--diff-color:${DIFFICULTY_INFO[diff].color}">${DIFFICULTY_INFO[diff].jaLabel}</span>
    `;

    const statsWrap = document.createElement('div');
    statsWrap.className = 'hud-stats';
    const progressPill = document.createElement('span');
    progressPill.className = 'hud-pill is-progress';
    progressPill.textContent = `1 / ${totalRounds}`;

    const streakPill = document.createElement('span');
    streakPill.className = 'hud-pill is-streak';
    streakPill.textContent = '🔥 0';

    const muteBtn = document.createElement('button');
    muteBtn.type = 'button';
    muteBtn.className = 'icon-round-btn is-small';
    muteBtn.setAttribute('aria-label', 'おとの オン・オフ');
    muteBtn.textContent = this.save.muted ? '🔇' : '🔊';
    muteBtn.addEventListener('click', () => {
      this.save.muted = !this.save.muted;
      sfx.setMuted(this.save.muted);
      if (!this.save.muted) sfx.play('tap');
      muteBtn.textContent = this.save.muted ? '🔇' : '🔊';
      this.persist();
    });

    statsWrap.appendChild(progressPill);
    statsWrap.appendChild(streakPill);
    statsWrap.appendChild(muteBtn);

    hud.appendChild(backBtn);
    hud.appendChild(titleWrap);
    hud.appendChild(statsWrap);

    const content = document.createElement('main');
    content.className = 'game-content';

    shell.appendChild(hud);
    shell.appendChild(content);
    this.root.appendChild(shell);

    const mod = getMinigameModule(gameId);
    this.activeMinigame = mod.mount({
      container: content,
      difficulty: diff,
      rng,
      totalRounds,
      isDaily: opts.isDaily,
      onProgress: (cur, tot) => {
        progressPill.textContent = `${cur} / ${tot}`;
      },
      onNavianSeen: (id) => {
        seenNavians.add(id);
      },
      onAnswer: (correct) => {
        if (correct) {
          this.currentStreak += 1;
          this.currentScore += 100;
        } else {
          this.currentStreak = 0;
        }
        streakPill.textContent = `🔥 ${this.currentStreak}`;
      },
      onComplete: ({ correctCount, totalQuestions, maxStreak }) => {
        const elapsedSeconds = Math.max(1, Math.round((performance.now() - startedAt) / 1000));
        const result = finalizeGameRun(this.save, {
          gameId,
          difficulty: diff,
          correctCount,
          totalQuestions,
          maxStreak,
          elapsedSeconds,
          seenNavianIds: Array.from(seenNavians),
          isDaily: opts.isDaily,
          todayKey: getTodayKey(),
        });
        this.currentScore = result.score;
        this.lastResult = result;
        this.persist();
        sfx.play('clear');
        this.renderResult(result);
      },
      playSfx: (kind, pitch) => sfx.play(kind, pitch),
    });
  }

  /* =========================================================
   * RESULT SCREEN
   * ========================================================= */
  private renderResult(result: GameRunResult): void {
    this.unmountMinigame();
    this.view = 'result';
    const meta = getGameMeta(result.gameId);
    const suggested = this.save.autoAdjustDifficulty
      ? suggestNextDifficulty(result.difficulty, result.accuracy, result.maxStreak)
      : null;

    this.root.innerHTML = '';
    const page = document.createElement('div');
    page.className = 'result-screen';

    const card = document.createElement('div');
    card.className = 'result-card anim-pop-in';

    const headline =
      result.accuracy === 100
        ? 'パーフェクト クリア！！'
        : result.accuracy >= 80
          ? 'とっても よくできました！'
          : 'クリア！ よく がんばったね！';

    card.innerHTML = `
      <div class="result-badge-top">${result.isDaily ? '📅 今日のチャレンジ' : meta.title}</div>
      <h1 class="result-headline">🎉 ${headline}</h1>
      <div class="result-stats-grid">
        <div class="result-stat">
          <div class="result-stat-label">せいかい</div>
          <div class="result-stat-val">${result.correctCount} / ${result.totalQuestions}</div>
        </div>
        <div class="result-stat">
          <div class="result-stat-label">せいかいりつ</div>
          <div class="result-stat-val">${result.accuracy}%</div>
        </div>
        <div class="result-stat">
          <div class="result-stat-label">れんぞく</div>
          <div class="result-stat-val">🔥 ${result.maxStreak}</div>
        </div>
        <div class="result-stat is-highlight">
          <div class="result-stat-label">クラブポイント</div>
          <div class="result-stat-val">+${result.clubPointsEarned} pt</div>
        </div>
      </div>
      ${
        result.calmBonus > 0
          ? `<div class="calm-bonus-pill">✨ おちついて せいかくに かんがえたボーナス +${result.calmBonus}点！</div>`
          : ''
      }
    `;

    // Newly discovered Navians
    if (result.newlyDiscoveredIds.length > 0) {
      const discWrap = document.createElement('div');
      discWrap.className = 'result-discovery-box';
      discWrap.innerHTML = `<div class="result-discovery-title">📖 ナビアン図鑑に とうろく！</div>`;
      const row = document.createElement('div');
      row.className = 'result-discovery-row';
      for (const id of result.newlyDiscoveredIds) {
        const n = getNavianById(id);
        const chip = document.createElement('div');
        chip.className = 'result-discovery-chip';
        chip.appendChild(createNavianImg(n, { className: 'result-discovery-img' }));
        const nameEl = document.createElement('span');
        nameEl.textContent = n.name;
        chip.appendChild(nameEl);
        row.appendChild(chip);
      }
      discWrap.appendChild(row);
      card.appendChild(discWrap);
    }

    // Newly unlocked badges
    if (result.newlyUnlockedBadges.length > 0) {
      const badgeWrap = document.createElement('div');
      badgeWrap.className = 'result-badges-row';
      for (const bId of result.newlyUnlockedBadges) {
        const def = BADGE_DEFS.find((b) => b.id === bId);
        if (!def) continue;
        const pill = document.createElement('span');
        pill.className = 'result-new-badge';
        pill.textContent = `${def.icon} ${def.title}`;
        badgeWrap.appendChild(pill);
      }
      card.appendChild(badgeWrap);
    }

    // Gentle optional difficulty suggestion
    if (suggested) {
      const sugWrap = document.createElement('div');
      sugWrap.className = 'diff-suggest-box';
      const sugBtn = document.createElement('button');
      sugBtn.type = 'button';
      sugBtn.className = 'btn-suggest';
      sugBtn.textContent = `なんいどを「${DIFFICULTY_INFO[suggested].jaLabel}」に してみる`;
      sugBtn.addEventListener('click', () => {
        sfx.play('tap');
        this.save.difficulty = suggested;
        this.persist();
        sugWrap.innerHTML = `<span class="diff-suggest-done">なんいどを ${DIFFICULTY_INFO[suggested].jaLabel} に へんこうしました！</span>`;
      });
      sugWrap.appendChild(sugBtn);
      card.appendChild(sugWrap);
    }

    const actions = document.createElement('div');
    actions.className = 'result-actions';

    const replayBtn = document.createElement('button');
    replayBtn.type = 'button';
    replayBtn.className = 'btn-primary';
    replayBtn.textContent = 'もういちど あそぶ';
    replayBtn.addEventListener('click', () => {
      sfx.play('tap');
      this.startMinigame(result.gameId, { isDaily: false });
    });

    const lobbyBtn = document.createElement('button');
    lobbyBtn.type = 'button';
    lobbyBtn.className = 'btn-secondary';
    lobbyBtn.textContent = 'ロビーへ もどる';
    lobbyBtn.addEventListener('click', () => {
      sfx.play('tap');
      this.renderLobby();
    });

    actions.appendChild(replayBtn);
    actions.appendChild(lobbyBtn);
    card.appendChild(actions);

    page.appendChild(card);
    this.root.appendChild(page);
  }

  /* =========================================================
   * DAILY CHALLENGE (seeded by YYYY-MM-DD)
   * ========================================================= */
  private renderDailyChallenge(): void {
    this.unmountMinigame();
    this.view = 'daily';

    const today = getTodayKey();
    const dailyRng = createRng(`daily-challenge-${today}`);
    const todayGame = dailyRng.pick(GAMES);
    const doneToday = this.save.dailyCompletedDates.includes(today);
    const scratchReady = !this.save.scratchClaimedDates.includes(today);

    this.root.innerHTML = '';
    const page = document.createElement('div');
    page.className = 'sub-screen';
    page.appendChild(this.createSubHeader('📅 今日のチャレンジ', () => this.renderLobby()));

    const body = document.createElement('div');
    body.className = 'sub-body daily-body';

    const card = document.createElement('div');
    card.className = 'daily-card';

    const mascot = createNavianImg(getNavianById(todayGame.iconNavianId), {
      className: 'daily-mascot-img',
    });

    card.innerHTML = `
      <div class="daily-date-pill">${today} の おだい</div>
      <div class="daily-game-title">${todayGame.title}</div>
      <div class="daily-game-desc">${todayGame.description}</div>
      <div class="daily-status ${doneToday ? 'is-done' : ''}">
        ${doneToday ? '✅ きょうの チャレンジ クリアずみ！（なんどでも ちょうせんできるよ）' : '🌟 なんいどごとに みんなとおなじ 本日限定もんだいに チャレンジ！'}
      </div>
    `;
    card.prepend(mascot);

    const actions = document.createElement('div');
    actions.className = 'daily-actions';

    const startBtn = document.createElement('button');
    startBtn.type = 'button';
    startBtn.className = 'btn-primary';
    startBtn.textContent = 'チャレンジ スタート！';
    startBtn.addEventListener('click', () => {
      sfx.play('tap');
      this.startMinigame(todayGame.id, {
        isDaily: true,
        seed: `daily-play-${today}-${this.save.difficulty}`,
      });
    });

    const scratchBtn = document.createElement('button');
    scratchBtn.type = 'button';
    scratchBtn.className = 'btn-secondary';
    scratchBtn.textContent = scratchReady
      ? '✨ ラッキースクラッチを ひく'
      : '🎫 きょうのスクラッチを みる';
    scratchBtn.addEventListener('click', () => {
      sfx.play('tap');
      this.openScratchCard();
    });

    actions.appendChild(startBtn);
    actions.appendChild(scratchBtn);
    card.appendChild(actions);

    body.appendChild(card);
    page.appendChild(body);
    this.root.appendChild(page);
  }

  /* =========================================================
   * COLLECTION / NAVIAN ZUKAN (ナビアン図鑑・シールブック)
   * ========================================================= */
  private renderCollection(): void {
    this.unmountMinigame();
    this.view = 'collection';

    const all = getAllNavians();
    const discoveredSet = new Set(this.save.discoveredNavians);
    if (!this.selectedZukanId || !discoveredSet.has(this.selectedZukanId)) {
      this.selectedZukanId = this.save.discoveredNavians[0] ?? null;
    }

    this.root.innerHTML = '';
    const page = document.createElement('div');
    page.className = 'sub-screen';
    page.appendChild(
      this.createSubHeader(
        `📖 ナビアン図鑑（${discoveredSet.size} / ${all.length}）`,
        () => this.renderLobby(),
      ),
    );

    const body = document.createElement('div');
    body.className = 'sub-body collection-body';

    const grid = document.createElement('div');
    grid.className = 'zukan-grid';

    for (const n of all) {
      const unlocked = discoveredSet.has(n.id);
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `zukan-tile ${unlocked ? 'is-unlocked' : 'is-locked'} ${
        this.selectedZukanId === n.id ? 'is-selected' : ''
      }`;
      const stageBadge = document.createElement('span');
      stageBadge.className = `zukan-stage-badge stage-${getEvolutionStage(n)}`;
      stageBadge.textContent = STAGE_LABELS[getEvolutionStage(n)];
      btn.appendChild(stageBadge);
      btn.appendChild(createNavianImg(n, { silhouette: !unlocked, className: 'zukan-tile-img' }));
      const label = document.createElement('div');
      label.className = 'zukan-tile-name';
      label.textContent = unlocked ? n.name : '？？？';
      btn.appendChild(label);

      btn.addEventListener('click', () => {
        sfx.play('tap');
        if (unlocked) {
          this.selectedZukanId = n.id;
          this.renderCollection();
        }
      });

      grid.appendChild(btn);
    }

    const detail = document.createElement('aside');
    detail.className = 'zukan-detail-card';
    if (this.selectedZukanId && discoveredSet.has(this.selectedZukanId)) {
      const sel = getNavianById(this.selectedZukanId);
      const attr = ATTR_LABELS[sel.attribute];
      detail.appendChild(createNavianImg(sel, { className: 'zukan-detail-img' }));
      const info = document.createElement('div');
      info.className = 'zukan-detail-info';
      info.innerHTML = `
        <div class="zukan-detail-head">
          <span class="zukan-detail-name">${sel.name}</span>
          <span class="attr-badge" style="color:${attr.color};background:${attr.bg}">${attr.label}</span>
        </div>
        <p class="zukan-detail-bio">${sel.bio}</p>
        <div class="zukan-tags">
          <span class="feature-tag">${COLOR_LABELS[sel.features.color]}</span>
          <span class="feature-tag">${SHAPE_LABELS[sel.features.shape]}</span>
          <span class="feature-tag">${sel.features.hasWings ? 'はねあり' : 'はねなし'}</span>
          <span class="feature-tag">ツノ ${sel.features.hornCount}ほん</span>
          <span class="feature-tag">${PATTERN_LABELS[sel.features.pattern]}</span>
        </div>
      `;
      detail.appendChild(info);
      detail.appendChild(this.createEvolutionChain(sel, discoveredSet));
    } else {
      detail.innerHTML = `
        <div class="zukan-empty">ゲームで あそぶと ナビアンが 図鑑に とうろくされるよ！</div>
      `;
    }

    body.appendChild(grid);
    body.appendChild(detail);
    page.appendChild(body);
    this.root.appendChild(page);
  }

  /** 図鑑詳細の進化チェーン: しんかまえ → エボル → ラスエボ */
  private createEvolutionChain(
    sel: ReturnType<typeof getNavianById>,
    discoveredSet: Set<string>,
  ): HTMLElement {
    const wrap = document.createElement('div');
    wrap.className = 'zukan-evo';

    const title = document.createElement('div');
    title.className = 'zukan-evo-title';
    title.textContent = 'しんかの じゅんばん';
    wrap.appendChild(title);

    const row = document.createElement('div');
    row.className = 'zukan-evo-row';
    const family = getEvolutionFamily(sel);
    family.forEach((n, i) => {
      if (i > 0) {
        const arrow = document.createElement('span');
        arrow.className = 'zukan-evo-arrow';
        arrow.textContent = '➜';
        arrow.setAttribute('aria-hidden', 'true');
        row.appendChild(arrow);
      }
      const unlocked = discoveredSet.has(n.id);
      const isCurrent = n.id === sel.id;
      const node = document.createElement(unlocked && !isCurrent ? 'button' : 'div');
      if (node instanceof HTMLButtonElement) node.type = 'button';
      node.className = `zukan-evo-node ${isCurrent ? 'is-current' : ''} ${unlocked ? '' : 'is-locked'}`;
      node.appendChild(
        createNavianImg(n, { silhouette: !unlocked, className: 'zukan-evo-img' }),
      );
      const stage = document.createElement('span');
      stage.className = `zukan-stage-badge stage-${getEvolutionStage(n)}`;
      stage.textContent = STAGE_LABELS[getEvolutionStage(n)];
      node.appendChild(stage);
      const name = document.createElement('span');
      name.className = 'zukan-evo-name';
      name.textContent = unlocked ? n.name : '？？？';
      node.appendChild(name);
      if (unlocked && !isCurrent) {
        node.addEventListener('click', () => {
          sfx.play('tap');
          this.selectedZukanId = n.id;
          this.renderCollection();
        });
      }
      row.appendChild(node);
    });
    wrap.appendChild(row);
    return wrap;
  }

  /* =========================================================
   * RECORDS (記録 & バッジ)
   * ========================================================= */
  private renderRecords(): void {
    this.unmountMinigame();
    this.view = 'records';

    const { stats, clubPoints, badges } = this.save;
    const avgAcc =
      stats.totalQuestions > 0
        ? Math.round((stats.totalCorrect / stats.totalQuestions) * 100)
        : 0;

    this.root.innerHTML = '';
    const page = document.createElement('div');
    page.className = 'sub-screen';
    page.appendChild(this.createSubHeader('🏆 クラブの 記録', () => this.renderLobby()));

    const body = document.createElement('div');
    body.className = 'sub-body records-body';

    const summary = document.createElement('div');
    summary.className = 'records-summary-grid';
    summary.innerHTML = `
      <div class="record-kpi"><div class="kpi-label">あそんだ回数</div><div class="kpi-val">${stats.totalPlays}回</div></div>
      <div class="record-kpi"><div class="kpi-label">せいかいりつ</div><div class="kpi-val">${avgAcc}%</div></div>
      <div class="record-kpi"><div class="kpi-label">さいこう連続</div><div class="kpi-val">🔥 ${stats.bestStreak}</div></div>
      <div class="record-kpi is-points"><div class="kpi-label">クラブポイント</div><div class="kpi-val">💎 ${clubPoints}</div></div>
    `;
    body.appendChild(summary);

    const badgeSec = document.createElement('section');
    badgeSec.className = 'records-section';
    badgeSec.innerHTML = `<h2 class="records-sec-title">メダル・バッジ（${badges.length} / ${BADGE_DEFS.length}）</h2>`;
    const badgeGrid = document.createElement('div');
    badgeGrid.className = 'badges-grid';
    for (const def of BADGE_DEFS) {
      const earned = badges.includes(def.id);
      const item = document.createElement('div');
      item.className = `badge-card ${earned ? 'is-earned' : 'is-locked'}`;
      item.innerHTML = `
        <div class="badge-icon">${earned ? def.icon : '🔒'}</div>
        <div class="badge-title">${def.title}</div>
        <div class="badge-desc">${def.desc}</div>
      `;
      badgeGrid.appendChild(item);
    }
    badgeSec.appendChild(badgeGrid);
    body.appendChild(badgeSec);

    const perGameSec = document.createElement('section');
    perGameSec.className = 'records-section';
    perGameSec.innerHTML = `<h2 class="records-sec-title">ゲームごとの ベストきろく</h2>`;
    const pgGrid = document.createElement('div');
    pgGrid.className = 'pergame-grid';
    for (const g of GAMES) {
      const rec = stats.perGame[g.id];
      const row = document.createElement('div');
      row.className = 'pergame-row';
      row.innerHTML = `
        <span class="pergame-name">${g.title}</span>
        <span class="pergame-stat">${rec ? `${rec.plays}回 ／ ベスト ${rec.bestScore}点（${rec.bestAccuracy}%）` : 'まだ あそんでいないよ'}</span>
      `;
      pgGrid.appendChild(row);
    }
    perGameSec.appendChild(pgGrid);
    body.appendChild(perGameSec);

    page.appendChild(body);
    this.root.appendChild(page);
  }

  /* =========================================================
   * SETTINGS (設定)
   * ========================================================= */
  private renderSettings(): void {
    this.unmountMinigame();
    this.view = 'settings';

    this.root.innerHTML = '';
    const page = document.createElement('div');
    page.className = 'sub-screen';
    page.appendChild(this.createSubHeader('⚙️ せってい', () => this.renderLobby()));

    const body = document.createElement('div');
    body.className = 'sub-body settings-body';

    // Difficulty selector
    const diffCard = document.createElement('div');
    diffCard.className = 'settings-card';
    diffCard.innerHTML = `<h2 class="settings-title">なんいどを えらぶ</h2>`;
    const diffGrid = document.createElement('div');
    diffGrid.className = 'settings-diff-grid';

    (['BEGINNER', 'NORMAL', 'ADVANCED', 'MASTER'] as DifficultyLevel[]).forEach((lvl) => {
      const info = DIFFICULTY_INFO[lvl];
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `settings-diff-btn ${this.save.difficulty === lvl ? 'is-selected' : ''}`;
      btn.style.setProperty('--diff-color', info.color);
      btn.innerHTML = `
        <div class="sd-en">${info.label}</div>
        <div class="sd-ja">${info.jaLabel} ${'★'.repeat(info.stars)}</div>
        <div class="sd-desc">${info.desc}</div>
      `;
      btn.addEventListener('click', () => {
        sfx.play('tap');
        this.save.difficulty = lvl;
        this.persist();
        this.renderSettings();
      });
      diffGrid.appendChild(btn);
    });
    diffCard.appendChild(diffGrid);
    body.appendChild(diffCard);

    // Sound & Auto-suggest toggles
    const toggleCard = document.createElement('div');
    toggleCard.className = 'settings-card';
    toggleCard.innerHTML = `<h2 class="settings-title">おと・サポート</h2>`;

    const soundRow = document.createElement('div');
    soundRow.className = 'settings-toggle-row';
    soundRow.innerHTML = `
      <div>
        <div class="st-label">こうかおん（効果音）</div>
        <div class="st-sub">タップや せいかいの おとを ならすよ</div>
      </div>
    `;
    const soundBtn = document.createElement('button');
    soundBtn.type = 'button';
    soundBtn.className = `toggle-pill ${!this.save.muted ? 'is-on' : ''}`;
    soundBtn.textContent = this.save.muted ? 'OFF 🔇' : 'ON 🔊';
    soundBtn.addEventListener('click', () => {
      this.save.muted = !this.save.muted;
      sfx.setMuted(this.save.muted);
      if (!this.save.muted) sfx.play('tap');
      this.persist();
      this.renderSettings();
    });
    soundRow.appendChild(soundBtn);
    toggleCard.appendChild(soundRow);

    const autoRow = document.createElement('div');
    autoRow.className = 'settings-toggle-row';
    autoRow.innerHTML = `
      <div>
        <div class="st-label">なんいど おすすめ</div>
        <div class="st-sub">クリアごに つぎの なんいどを やさしく すすめるよ</div>
      </div>
    `;
    const autoBtn = document.createElement('button');
    autoBtn.type = 'button';
    autoBtn.className = `toggle-pill ${this.save.autoAdjustDifficulty ? 'is-on' : ''}`;
    autoBtn.textContent = this.save.autoAdjustDifficulty ? 'ON' : 'OFF';
    autoBtn.addEventListener('click', () => {
      sfx.play('tap');
      this.save.autoAdjustDifficulty = !this.save.autoAdjustDifficulty;
      this.persist();
      this.renderSettings();
    });
    autoRow.appendChild(autoBtn);
    toggleCard.appendChild(autoRow);

    body.appendChild(toggleCard);
    page.appendChild(body);
    this.root.appendChild(page);
  }

  private createSubHeader(title: string, onBack: () => void): HTMLElement {
    const header = document.createElement('header');
    header.className = 'sub-header';

    const back = document.createElement('button');
    back.type = 'button';
    back.className = 'hud-back-btn';
    back.textContent = '◀ ロビーへ';
    back.addEventListener('click', () => {
      sfx.play('tap');
      onBack();
    });

    const h1 = document.createElement('h1');
    h1.className = 'sub-header-title';
    h1.textContent = title;

    const spacer = document.createElement('div');
    spacer.className = 'sub-header-spacer';

    header.appendChild(back);
    header.appendChild(h1);
    header.appendChild(spacer);
    return header;
  }
}

document.addEventListener('DOMContentLoaded', () => {
  const root = document.getElementById('app');
  if (!root) return;
  const app = new NavianBrainClubApp(root);
  void app.init();
});
