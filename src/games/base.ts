import type { SfxKind } from '../core/audio';
import type { Rng } from '../core/rng';
import type { DifficultyLevel, GameId } from '../types';

export interface MinigameContext {
  container: HTMLElement;
  difficulty: DifficultyLevel;
  rng: Rng;
  totalRounds: number;
  isDaily: boolean;
  onProgress(currentRound: number, totalRounds: number): void;
  onNavianSeen(navianId: string): void;
  onAnswer(correct: boolean): void;
  onComplete(summary: {
    correctCount: number;
    totalQuestions: number;
    maxStreak: number;
  }): void;
  playSfx(kind: SfxKind, pitchOffset?: number): void;
}

export interface MinigameInstance {
  destroy(): void;
}

export interface MinigameModule {
  id: GameId;
  mount(ctx: MinigameContext): MinigameInstance;
}

/**
 * Helper to manage timeouts safely so every minigame cleans up cleanly on unmount.
 */
export class TimerBag {
  private timers = new Set<number>();
  private destroyed = false;

  setTimeout(fn: () => void, ms: number): number {
    if (this.destroyed) return -1;
    const id = window.setTimeout(() => {
      this.timers.delete(id);
      if (!this.destroyed) fn();
    }, ms);
    this.timers.add(id);
    return id;
  }

  clear(id: number): void {
    window.clearTimeout(id);
    this.timers.delete(id);
  }

  clearAll(): void {
    for (const id of this.timers) {
      window.clearTimeout(id);
    }
    this.timers.clear();
  }

  destroy(): void {
    this.destroyed = true;
    this.clearAll();
  }

  isDestroyed(): boolean {
    return this.destroyed;
  }
}

export function spawnSparkles(targetEl: HTMLElement, count = 8): void {
  const rect = targetEl.getBoundingClientRect();
  const cx = rect.left + rect.width / 2;
  const cy = rect.top + rect.height / 2;
  const colors = ['#FFD43B', '#FF6B6B', '#4DABF7', '#51CF66', '#F783AC'];

  for (let i = 0; i < count; i++) {
    const dot = document.createElement('div');
    dot.className = 'sparkle-particle';
    const angle = (Math.PI * 2 * i) / count + Math.random() * 0.4;
    const dist = 34 + Math.random() * 34;
    dot.style.left = `${cx}px`;
    dot.style.top = `${cy}px`;
    dot.style.setProperty('--dx', `${Math.cos(angle) * dist}px`);
    dot.style.setProperty('--dy', `${Math.sin(angle) * dist}px`);
    dot.style.background = colors[i % colors.length];
    document.body.appendChild(dot);
    window.setTimeout(() => dot.remove(), 580);
  }
}

export function createBanner(text: string, sub?: string): HTMLElement {
  const wrap = document.createElement('div');
  wrap.className = 'question-banner';
  const main = document.createElement('div');
  main.className = 'question-banner-main';
  main.textContent = text;
  wrap.appendChild(main);
  if (sub) {
    const subEl = document.createElement('div');
    subEl.className = 'question-banner-sub';
    subEl.textContent = sub;
    wrap.appendChild(subEl);
  }
  return wrap;
}
