import React from 'react';
import type { VoiceState, CommandFeedback } from '../types';

interface VoicePanelProps {
  voiceState: VoiceState;
  isSupported: boolean;
  browserHint: string;
  currentText: string;
  feedback: CommandFeedback[];
  onToggle: () => void;
  onClearFeedback: () => void;
  freehandActive: boolean;
  onFreehandToggle: () => void;
}

const stateLabels: Record<VoiceState, string> = {
  idle: '点击开始说话',
  listening: '正在聆听...',
  processing: '处理指令中...',
  error: '发生错误',
};

const stateColors: Record<VoiceState, string> = {
  idle: '#a0a0b0',
  listening: '#34d399',
  processing: '#fbbf24',
  error: '#f87171',
};

const VoicePanel: React.FC<VoicePanelProps> = ({
  voiceState,
  isSupported,
  browserHint,
  currentText,
  feedback,
  onToggle,
  onClearFeedback,
  freehandActive,
  onFreehandToggle,
}) => {
  const isActive = voiceState === 'listening' || voiceState === 'processing';

  return (
    <div style={styles.container}>
      {/* 浏览器提示 */}
      {!isSupported && (
        <div style={styles.browserWarning}>
          {browserHint}
        </div>
      )}

      {/* 主按钮区 */}
      <div style={styles.buttonRow}>
        {/* 语音按钮 */}
        <button
          onClick={onToggle}
          disabled={!isSupported}
          style={{
            ...styles.voiceBtn,
            background: isActive ? stateColors[voiceState] : 'var(--surface)',
            border: `2px solid ${isActive ? stateColors[voiceState] : 'var(--primary)'}`,
            opacity: isSupported ? 1 : 0.5,
          }}
        >
          {isActive ? (
            <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2">
              <rect x="4" y="4" width="16" height="16" rx="2" />
            </svg>
          ) : (
            <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z" />
              <path d="M19 10v2a7 7 0 0 1-14 0v-2" />
              <line x1="12" y1="19" x2="12" y2="23" />
              <line x1="8" y1="23" x2="16" y2="23" />
            </svg>
          )}
        </button>

        {/* 自由绘制按钮 */}
        <button
          onClick={onFreehandToggle}
          style={{
            ...styles.freehandBtn,
            background: freehandActive ? 'var(--warning)' : 'var(--surface)',
            border: `2px solid ${freehandActive ? 'var(--warning)' : 'var(--text-dim)'}`,
            color: freehandActive ? '#1e1e2e' : 'var(--text-dim)',
          }}
        >
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M12 20h9" />
            <path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z" />
          </svg>
          <span style={{ fontSize: '11px' }}>自由绘制</span>
        </button>
      </div>

      {/* 状态和文本 */}
      <div style={styles.statusSection}>
        <div style={{
          ...styles.stateIndicator,
          color: stateColors[voiceState],
        }}>
          {stateLabels[voiceState]}
        </div>
        {currentText && (
          <div style={styles.currentText}>
            "{currentText}"
          </div>
        )}
      </div>

      {/* 反馈历史 */}
      {feedback.length > 0 && (
        <div style={styles.feedbackSection}>
          <div style={styles.feedbackHeader}>
            <span>指令记录</span>
            <button style={styles.clearBtn} onClick={onClearFeedback}>清空</button>
          </div>
          {feedback.slice(-5).reverse().map((f, i) => (
            <div
              key={f.timestamp}
              style={{
                ...styles.feedbackItem,
                borderLeftColor: f.success ? 'var(--success)' : 'var(--error)',
              }}
            >
              {f.message}
            </div>
          ))}
        </div>
      )}

      {/* 帮助提示 */}
      <div style={styles.helpSection}>
        <div style={styles.helpTitle}>语音指令示例：</div>
        <div style={styles.helpExamples}>
          <span>"画一个红色圆形"</span>
          <span>"在左边画蓝色长方形"</span>
          <span>"右下角画大绿色三角形"</span>
          <span>"撤销" / "清空"</span>
        </div>
      </div>
    </div>
  );
};

const styles: Record<string, React.CSSProperties> = {
  container: {
    padding: '16px',
    background: 'var(--surface)',
    borderRadius: 'var(--radius)',
    display: 'flex',
    flexDirection: 'column',
    gap: '12px',
    height: '100%',
    overflow: 'auto',
  },
  browserWarning: {
    padding: '10px 12px',
    background: 'rgba(251, 191, 36, 0.15)',
    border: '1px solid var(--warning)',
    borderRadius: '8px',
    color: 'var(--warning)',
    fontSize: '13px',
    lineHeight: 1.5,
  },
  buttonRow: {
    display: 'flex',
    gap: '10px',
    alignItems: 'center',
  },
  voiceBtn: {
    width: '64px',
    height: '64px',
    borderRadius: '50%',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    cursor: 'pointer',
    color: '#fff',
    flexShrink: 0,
    transition: 'all 0.2s',
  },
  freehandBtn: {
    flex: 1,
    height: '40px',
    borderRadius: '8px',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '6px',
    cursor: 'pointer',
    fontWeight: 600,
    fontSize: '13px',
    transition: 'all 0.2s',
  },
  statusSection: {
    textAlign: 'center' as const,
  },
  stateIndicator: {
    fontSize: '14px',
    fontWeight: 500,
    transition: 'color 0.3s',
  },
  currentText: {
    marginTop: '6px',
    padding: '8px 12px',
    background: 'rgba(79, 70, 229, 0.1)',
    borderRadius: '6px',
    fontSize: '13px',
    color: 'var(--primary-light)',
    fontStyle: 'italic',
    minHeight: '20px',
  },
  feedbackSection: {
    flex: 1,
    display: 'flex',
    flexDirection: 'column' as const,
    gap: '6px',
    overflow: 'auto',
  },
  feedbackHeader: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    fontSize: '13px',
    fontWeight: 600,
    color: 'var(--text-dim)',
  },
  clearBtn: {
    background: 'none',
    border: 'none',
    color: 'var(--text-dim)',
    cursor: 'pointer',
    fontSize: '12px',
    padding: '2px 6px',
  },
  feedbackItem: {
    padding: '6px 10px',
    background: 'rgba(255,255,255,0.03)',
    borderRadius: '4px',
    fontSize: '12px',
    borderLeft: '3px solid',
    color: 'var(--text-dim)',
  },
  helpSection: {
    padding: '10px 12px',
    background: 'rgba(255,255,255,0.03)',
    borderRadius: '8px',
  },
  helpTitle: {
    fontSize: '11px',
    fontWeight: 600,
    color: 'var(--text-dim)',
    marginBottom: '6px',
  },
  helpExamples: {
    display: 'flex',
    flexDirection: 'column' as const,
    gap: '3px',
    fontSize: '11px',
    color: 'var(--text-dim)',
    opacity: 0.7,
  },
};

export default VoicePanel;
