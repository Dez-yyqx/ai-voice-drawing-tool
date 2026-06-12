/** 支持的图形类型 */
export type ShapeType = 'circle' | 'rectangle' | 'triangle' | 'line' | 'freehand';

/** 支持的颜色 */
export type DrawColor =
  | 'red' | 'blue' | 'green' | 'yellow'
  | 'black' | 'white' | 'purple' | 'orange'
  | 'pink' | 'gray' | 'brown' | 'cyan';

/** 位置定义 */
export type Position =
  | 'center' | 'left' | 'right' | 'top' | 'bottom'
  | 'topLeft' | 'topRight' | 'bottomLeft' | 'bottomRight';

/** 大小等级 */
export type SizeLevel = 'small' | 'medium' | 'large';

/** 单条绘图指令 */
export interface DrawingCommand {
  shape: ShapeType;
  color: DrawColor;
  position: Position;
  size: SizeLevel;
  /** 自由绘制路径点 */
  points?: { x: number; y: number }[];
  /** 置信度 */
  confidence: number;
  /** 原始语音文本 */
  rawText: string;
}

/** 画布上的图形对象 */
export interface CanvasShape {
  id: string;
  command: DrawingCommand;
  /** 计算后的实际坐标和尺寸 */
  x: number;
  y: number;
  width: number;
  height: number;
  radius?: number;
  points?: { x: number; y: number }[];
}

/** 语音识别状态 */
export type VoiceState = 'idle' | 'listening' | 'processing' | 'error';

/** 指令反馈 */
export interface CommandFeedback {
  success: boolean;
  message: string;
  timestamp: number;
}
