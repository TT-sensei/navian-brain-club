/**
 * 効果音（自作合成）
 * ---------------------------------------------------------
 * 外部ライブラリ・外部音声ファイルは使わず、Web Audio API の
 * オシレーターでその場で音を作ります。BGM はありません。
 * ミュート設定は localStorage のキー
 * 'navian_memory_club_muted' に保存します。
 */

export type SfxKind =
  | 'tap'
  | 'pop'
  | 'correct'
  | 'wrong'
  | 'clear'
  | 'scratch'
  | 'reveal'
  | 'tick'
  | 'beat'
  | 'beat-accent'
  | 'step-left'
  | 'step-right'
  | 'step-jump'
  | 'step-pose';

const MUTE_STORAGE_KEY = 'navian_memory_club_muted';

class SoundEffects {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private muted = false;

  constructor() {
    try {
      this.muted = window.localStorage.getItem(MUTE_STORAGE_KEY) === 'true';
    } catch {
      this.muted = false;
    }
  }

  setMuted(muted: boolean): void {
    this.muted = muted;
    try {
      window.localStorage.setItem(MUTE_STORAGE_KEY, muted ? 'true' : 'false');
    } catch {
      // 保存できない環境では、その場の切り替えだけ行う
    }
  }

  isMuted(): boolean {
    return this.muted;
  }

  unlock(): void {
    const ctx = this.ensureContext();
    if (ctx && ctx.state === 'suspended') {
      void ctx.resume();
    }
  }

  private ensureContext(): AudioContext | null {
    if (this.ctx) return this.ctx;
    try {
      const AudioCtor =
        window.AudioContext ??
        (window as unknown as { webkitAudioContext?: typeof AudioContext })
          .webkitAudioContext;
      if (!AudioCtor) return null;
      this.ctx = new AudioCtor();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = 0.7;
      this.masterGain.connect(this.ctx.destination);
    } catch {
      this.ctx = null;
      this.masterGain = null;
    }
    return this.ctx;
  }

  play(kind: SfxKind, pitchOffset = 0): void {
    if (this.muted) return;
    this.unlock();
    const ctx = this.ctx;
    const out = this.masterGain;
    if (!ctx || !out || ctx.state !== 'running') return;

    const now = ctx.currentTime;

    const tone = (
      freq: number,
      start: number,
      dur: number,
      type: OscillatorType = 'triangle',
      vol = 0.2,
      endFreq?: number,
    ) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, start);
      if (endFreq) {
        osc.frequency.exponentialRampToValueAtTime(endFreq, start + dur);
      }
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.linearRampToValueAtTime(vol, start + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + dur);
      osc.connect(gain);
      gain.connect(out);
      osc.start(start);
      osc.stop(start + dur + 0.02);
    };

    switch (kind) {
      case 'tap':
        tone(520 + pitchOffset * 35, now, 0.075, 'triangle', 0.16, 680 + pitchOffset * 35);
        break;
      case 'pop':
        tone(380 + pitchOffset * 48, now, 0.11, 'sine', 0.2, 620 + pitchOffset * 48);
        break;
      case 'tick':
        tone(760, now, 0.045, 'sine', 0.1, 700);
        break;
      case 'beat':
        tone(330, now, 0.055, 'sine', 0.11, 210);
        break;
      case 'beat-accent':
        tone(520, now, 0.07, 'triangle', 0.14, 340);
        break;
      case 'step-left':
        tone(523.25, now, 0.13, 'triangle', 0.22, 493.88);
        break;
      case 'step-right':
        tone(587.33, now, 0.13, 'triangle', 0.22, 659.25);
        break;
      case 'step-jump':
        tone(440, now, 0.16, 'sine', 0.24, 783.99);
        break;
      case 'step-pose':
        tone(659.25, now, 0.1, 'triangle', 0.2);
        tone(987.77, now + 0.06, 0.16, 'sine', 0.22);
        break;
      case 'correct':
        tone(523.25, now, 0.12, 'triangle', 0.22);
        tone(659.25, now + 0.08, 0.14, 'triangle', 0.22);
        tone(783.99, now + 0.16, 0.24, 'sine', 0.24);
        break;
      case 'wrong':
        tone(280, now, 0.14, 'sine', 0.18, 220);
        tone(220, now + 0.12, 0.18, 'sine', 0.14, 185);
        break;
      case 'clear':
        tone(523.25, now, 0.13, 'triangle', 0.22);
        tone(659.25, now + 0.1, 0.13, 'triangle', 0.22);
        tone(783.99, now + 0.2, 0.15, 'triangle', 0.22);
        tone(1046.5, now + 0.3, 0.35, 'sine', 0.26);
        break;
      case 'scratch':
        tone(900 + Math.random() * 400, now, 0.035, 'triangle', 0.06, 600);
        break;
      case 'reveal':
        tone(587.33, now, 0.12, 'sine', 0.2);
        tone(880, now + 0.09, 0.22, 'triangle', 0.22);
        tone(1174.66, now + 0.19, 0.32, 'sine', 0.22);
        break;
    }
  }
}

export const sfx = new SoundEffects();
