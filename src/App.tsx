import React, { useState, useRef, useCallback, useEffect } from 'react';
import Canvas from './components/Canvas';
import VoicePanel from './components/VoicePanel';
import { DrawingEngine } from './engine/drawingEngine';
import { SpeechService } from './services/speechRecognition';
import { AudioService } from './services/audioService';
import { parseCommand } from './services/commandParser';
import type { VoiceState, CommandFeedback } from './types';

const App: React.FC = () => {
  const engineRef = useRef(new DrawingEngine());
  const speechRef = useRef(new SpeechService());
  const audioRef = useRef(new AudioService());
  const modeRef = useRef<'draw' | 'freehand'>('draw');

  const [voiceState, setVoiceState] = useState<VoiceState>('idle');
  const [currentText, setCurrentText] = useState('');
  const [feedback, setFeedback] = useState<CommandFeedback[]>([]);
  const [freehandActive, setFreehandActive] = useState(false);
  const [isSupported] = useState(() => speechRef.current.checkSupport());
  const [browserHint] = useState(() => speechRef.current.getBrowserHint());
  const [canvasVersion, setCanvasVersion] = useState(0);

  // 添加反馈
  const addFeedback = useCallback((success: boolean, message: string) => {
    setFeedback(prev => {
      const next = [...prev, { success, message, timestamp: Date.now() }];
      return next.slice(-50); // 最多保留50条
    });
  }, []);

  // 处理解析后的指令
  const handleCommand = useCallback((text: string) => {
    const result = parseCommand(text);

    if (result.type === 'unknown') {
      addFeedback(false, `未能识别: "${text}"`);
      audioRef.current.playError();
      return;
    }

    if (result.type === 'edit') {
      const cmd = result.command;
      if (cmd.type === 'undo') {
        const undone = engineRef.current.undo();
        if (undone) {
          addFeedback(true, `已撤销: ${undone.command.rawText}`);
          audioRef.current.playSuccess();
        } else {
          addFeedback(false, '没有可撤销的操作');
          audioRef.current.playError();
        }
        setCanvasVersion(v => v + 1);
      } else if (cmd.type === 'clear') {
        engineRef.current.clear();
        addFeedback(true, '已清空所有图形');
        audioRef.current.playClear();
        setCanvasVersion(v => v + 1);
      }
      return;
    }

    if (result.type === 'drawing') {
      const cmd = result.command;
      const canvasEl = document.querySelector('canvas');
      const rect = canvasEl?.getBoundingClientRect();
      const w = rect?.width || 800;
      const h = rect?.height || 600;
      engineRef.current.addShape(cmd, w, h);
      const confidenceText = cmd.confidence < 1 ? ` (置信度: ${(cmd.confidence * 100).toFixed(0)}%)` : '';
      addFeedback(true, `已绘制: ${cmd.rawText}${confidenceText}`);
      audioRef.current.playSuccess();
      setCanvasVersion(v => v + 1);
    }
  }, [addFeedback]);

  // 切换语音状态
  const toggleVoice = useCallback(() => {
    const speech = speechRef.current;

    if (voiceState === 'listening' || voiceState === 'processing') {
      speech.stop();
      audioRef.current.playStopListening();
      return;
    }

    if (modeRef.current === 'freehand') {
      addFeedback(false, '请先退出自由绘制模式再使用语音指令');
      return;
    }

    speech.start(
      (text, isFinal) => {
        setCurrentText(text);
        if (isFinal && text.trim()) {
          setVoiceState('processing');
          handleCommand(text.trim());
          // 1.5秒后恢复空闲
          setTimeout(() => setVoiceState('idle'), 1500);
        }
      },
      (state, error) => {
        if (state === 'idle') setVoiceState('idle');
        else if (state === 'listening') {
          setVoiceState('listening');
          audioRef.current.playStartListening();
        }
        else if (state === 'processing') setVoiceState('processing');
        else if (state === 'error') {
          setVoiceState('error');
          audioRef.current.playError();
          if (error) addFeedback(false, error);
          // 错误3秒后恢复
          setTimeout(() => setVoiceState('idle'), 3000);
        }
      }
    );
  }, [voiceState, handleCommand, addFeedback]);

  // 自由绘制切换
  const toggleFreehand = useCallback(() => {
    if (voiceState === 'listening' || voiceState === 'processing') {
      speechRef.current.stop();
    }
    setFreehandActive(prev => {
      const next = !prev;
      modeRef.current = next ? 'freehand' : 'draw';
      return next;
    });
  }, [voiceState]);

  // 自由绘制完成后添加图形
  const handleFreehandEnd = useCallback((points: { x: number; y: number }[]) => {
    const canvasEl = document.querySelector('canvas');
    if (!canvasEl) return;
    const rect = canvasEl.getBoundingClientRect();
    const w = rect.width;
    const h = rect.height;
    engineRef.current.addShape({
      shape: 'freehand',
      color: 'black',
      position: 'center',
      size: 'medium',
      points,
      confidence: 1,
      rawText: '自由绘制',
    }, w, h);
    addFeedback(true, '自由绘制路径已保存');
    setCanvasVersion(v => v + 1);
  }, [addFeedback]);

  // 键盘快捷键支持（开发调试用，不影响语音纯控特性）
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.ctrlKey && e.key === 'z') {
        e.preventDefault();
        engineRef.current.undo();
        addFeedback(true, '已撤销(Ctrl+Z)');
        setCanvasVersion(v => v + 1);
      }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [addFeedback]);

  return (
    <div style={styles.layout}>
      {/* 顶部标题栏 */}
      <header style={styles.header}>
        <div style={styles.logo}>
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="var(--primary-light)" strokeWidth="2">
            <path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z" />
            <path d="M19 10v2a7 7 0 0 1-14 0v-2" />
            <line x1="12" y1="19" x2="12" y2="23" />
            <line x1="8" y1="23" x2="16" y2="23" />
          </svg>
          <span>AI 语音绘图工具</span>
        </div>
        <div style={styles.headerHint}>
          纯语音控制 · 无需鼠标键盘
        </div>
      </header>

      {/* 主体区域 */}
      <div style={styles.main}>
        {/* 左侧画布区 */}
        <div style={styles.canvasArea}>
          <Canvas
            engineRef={engineRef}
            modeRef={modeRef}
            onFreehandEnd={handleFreehandEnd}
            renderTrigger={canvasVersion}
          />
        </div>

        {/* 右侧控制面板 */}
        <aside style={styles.sidebar}>
          <VoicePanel
            voiceState={voiceState}
            isSupported={isSupported}
            browserHint={browserHint}
            currentText={currentText}
            feedback={feedback}
            onToggle={toggleVoice}
            onClearFeedback={() => setFeedback([])}
            freehandActive={freehandActive}
            onFreehandToggle={toggleFreehand}
          />
        </aside>
      </div>
    </div>
  );
};

const styles: Record<string, React.CSSProperties> = {
  layout: {
    height: '100vh',
    display: 'flex',
    flexDirection: 'column',
    overflow: 'hidden',
  },
  header: {
    height: '52px',
    background: 'var(--surface)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: '0 20px',
    borderBottom: '1px solid rgba(255,255,255,0.06)',
    flexShrink: 0,
  },
  logo: {
    display: 'flex',
    alignItems: 'center',
    gap: '10px',
    fontSize: '16px',
    fontWeight: 700,
    color: 'var(--text)',
  },
  headerHint: {
    fontSize: '12px',
    color: 'var(--text-dim)',
    opacity: 0.6,
  },
  main: {
    flex: 1,
    display: 'flex',
    overflow: 'hidden',
  },
  canvasArea: {
    flex: 1,
    padding: '16px',
    display: 'flex',
    minWidth: 0,
  },
  sidebar: {
    width: '300px',
    flexShrink: 0,
    padding: '16px 16px 16px 0',
  },
};

export default App;
