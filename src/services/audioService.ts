/**
 * 语音交互音效服务
 * 使用 Web Audio API 生成简单的提示音，无需外部音频文件
 */

export class AudioService {
  private ctx: AudioContext | null = null;

  private getContext(): AudioContext {
    if (!this.ctx) {
      this.ctx = new AudioContext();
    }
    return this.ctx;
  }

  /** 开始聆听的提示音 */
  playStartListening(): void {
    this.playTone(880, 0.08, 'sine', 0.3);
    setTimeout(() => this.playTone(1100, 0.1, 'sine', 0.3), 100);
  }

  /** 指令执行成功的提示音 */
  playSuccess(): void {
    this.playTone(660, 0.1, 'sine', 0.25);
    setTimeout(() => this.playTone(880, 0.1, 'sine', 0.25), 100);
    setTimeout(() => this.playTone(1100, 0.15, 'sine', 0.25), 200);
  }

  /** 指令解析失败的提示音 */
  playError(): void {
    this.playTone(300, 0.15, 'square', 0.15);
    setTimeout(() => this.playTone(250, 0.2, 'square', 0.15), 150);
  }

  /** 停止聆听的提示音 */
  playStopListening(): void {
    this.playTone(550, 0.12, 'sine', 0.2);
  }

  /** 清空的提示音 */
  playClear(): void {
    this.playTone(440, 0.12, 'sawtooth', 0.15);
    setTimeout(() => this.playTone(350, 0.12, 'sawtooth', 0.15), 120);
    setTimeout(() => this.playTone(250, 0.15, 'sawtooth', 0.15), 240);
  }

  /** 基础音调生成 */
  private playTone(
    freq: number,
    duration: number,
    type: OscillatorType,
    volume: number
  ): void {
    try {
      const ctx = this.getContext();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = type;
      osc.frequency.value = freq;
      gain.gain.value = volume;
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.start(ctx.currentTime);
      osc.stop(ctx.currentTime + duration);
    } catch {
      // 音效非关键功能，静默失败
    }
  }
}
