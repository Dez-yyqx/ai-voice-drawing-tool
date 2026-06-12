/**
 * 浏览器语音识别服务
 * 封装 Web Speech API 的 SpeechRecognition
 */

export type SpeechCallback = (text: string, isFinal: boolean) => void;
export type StateCallback = (state: 'idle' | 'listening' | 'processing' | 'error', error?: string) => void;

export class SpeechService {
  private recognition: SpeechRecognition | null = null;
  private isSupported: boolean = false;
  private onResult: SpeechCallback | null = null;
  private onStateChange: StateCallback | null = null;
  private silenceTimer: ReturnType<typeof setTimeout> | null = null;
  private lastSpeechTime = 0;
  private readonly SILENCE_TIMEOUT = 2000; // 2秒静音自动提交

  constructor() {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (SpeechRecognition) {
      this.recognition = new SpeechRecognition();
      this.recognition.lang = 'zh-CN';
      this.recognition.continuous = true;
      this.recognition.interimResults = true;
      this.isSupported = true;
      this.setupListeners();
    }
  }

  private setupListeners(): void {
    if (!this.recognition) return;

    this.recognition.onresult = (event: SpeechRecognitionEvent) => {
      // 有语音输入时重置静音计时器
      this.lastSpeechTime = Date.now();
      this.resetSilenceTimer();

      // 拼接所有识别结果
      let finalText = '';
      let interimText = '';

      for (let i = event.resultIndex; i < event.results.length; i++) {
        const result = event.results[i];
        if (result.isFinal) {
          finalText += result[0].transcript;
        } else {
          interimText += result[0].transcript;
        }
      }

      const displayText = finalText || interimText;
      if (displayText && this.onResult) {
        this.onResult(displayText, !!finalText);
      }
    };

    this.recognition.onerror = (event: SpeechRecognitionErrorEvent) => {
      // no-speech 不视为致命错误，可能用户还在思考
      if (event.error === 'no-speech') {
        if (this.onStateChange) this.onStateChange('listening');
        return;
      }
      if (event.error === 'aborted') return;

      const errorMsg = this.getErrorMessage(event.error);
      let state: 'idle' | 'error' = 'error';
      if (event.error === 'network') {
        state = 'idle';
      }
      if (this.onStateChange) this.onStateChange(state, errorMsg);

      // 尝试自动重启
      if (event.error !== 'not-allowed') {
        setTimeout(() => this.tryRestart(), 1000);
      }
    };

    this.recognition.onend = () => {
      // 如果不是手动停止，尝试自动重启
      if (this.onStateChange) this.onStateChange('idle');
    };

    this.recognition.onaudiostart = () => {
      if (this.onStateChange) this.onStateChange('listening');
    };
  }

  private resetSilenceTimer(): void {
    if (this.silenceTimer) clearTimeout(this.silenceTimer);
    this.silenceTimer = setTimeout(() => {
      // 静音超时：停止当前识别并重新开始，让当前结果作为final
      this.restartListening();
    }, this.SILENCE_TIMEOUT);
  }

  private getErrorMessage(error: string): string {
    const map: Record<string, string> = {
      'not-allowed': '麦克风权限被拒绝，请在浏览器设置中允许麦克风访问',
      'no-speech': '未检测到语音输入',
      'audio-capture': '未找到麦克风设备',
      'network': '网络连接失败',
      'service-not-allowed': '语音识别服务不可用',
      'bad-grammar': '语法错误',
      'language-not-supported': '不支持的语言',
    };
    return map[error] || `语音识别错误: ${error}`;
  }

  private tryRestart(): void {
    if (this.recognition) {
      try {
        this.recognition.stop();
      } catch { /* ignore */ }
      setTimeout(() => {
        try {
          this.recognition?.start();
        } catch { /* ignore */ }
      }, 300);
    }
  }

  private restartListening(): void {
    try {
      this.recognition?.stop();
    } catch { /* ignore */ }
    setTimeout(() => {
      try {
        this.recognition?.start();
      } catch { /* ignore */ }
    }, 200);
  }

  /** 开始监听 */
  start(onResult: SpeechCallback, onStateChange: StateCallback): void {
    if (!this.isSupported || !this.recognition) {
      onStateChange('error', '您的浏览器不支持语音识别，请使用 Chrome 浏览器');
      return;
    }

    this.onResult = onResult;
    this.onStateChange = onStateChange;

    try {
      this.recognition.start();
      if (this.onStateChange) this.onStateChange('listening');
    } catch (e) {
      // 可能已经在运行中
      try {
        this.recognition.stop();
        setTimeout(() => {
          this.recognition?.start();
        }, 200);
      } catch {
        onStateChange('error', '无法启动语音识别');
      }
    }
  }

  /** 停止监听 */
  stop(): void {
    this.onResult = null;
    if (this.silenceTimer) {
      clearTimeout(this.silenceTimer);
      this.silenceTimer = null;
    }
    try {
      this.recognition?.stop();
    } catch { /* ignore */ }
    if (this.onStateChange) this.onStateChange('idle');
  }

  /** 检查浏览器是否支持 */
  checkSupport(): boolean {
    return this.isSupported;
  }

  /** 获取推荐浏览器提示 */
  getBrowserHint(): string {
    if (this.isSupported) return '';
    return '请使用 Chrome 浏览器打开本应用以获得最佳语音识别体验。Edge 和 Safari 也部分支持。';
  }
}
