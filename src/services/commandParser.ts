import type { DrawingCommand, ShapeType, DrawColor, Position, SizeLevel } from '../types';

/** 颜色中文映射 */
const COLOR_MAP: Record<string, DrawColor> = {
  '红': 'red', '红色': 'red', '紅': 'red',
  '蓝': 'blue', '蓝色': 'blue', '藍': 'blue',
  '绿': 'green', '绿色': 'green', '綠': 'green',
  '黄': 'yellow', '黄色': 'yellow', '黃': 'yellow',
  '黑': 'black', '黑色': 'black',
  '白': 'white', '白色': 'white',
  '紫': 'purple', '紫色': 'purple',
  '橙': 'orange', '橙色': 'orange', '橘': 'orange', '橘色': 'orange', '桔黄色': 'orange',
  '粉': 'pink', '粉色': 'pink', '粉红': 'pink', '粉红色': 'pink', '粉紅色': 'pink',
  '灰': 'gray', '灰色': 'gray', '深灰': 'gray', '浅灰': 'gray',
  '棕': 'brown', '棕色': 'brown', '咖啡': 'brown', '咖啡色': 'brown',
  '青': 'cyan', '青色': 'cyan', '天蓝': 'cyan', '天蓝色': 'cyan', '浅蓝': 'cyan', '浅蓝色': 'cyan',
};

/** 形状中文映射 */
const SHAPE_MAP: Record<string, ShapeType> = {
  '圆': 'circle', '圆形': 'circle', '圆圈': 'circle',
  '椭圆': 'circle', '椭圆形': 'circle',
  '矩形': 'rectangle', '长方形': 'rectangle', '方形': 'rectangle', '方块': 'rectangle', '正方形': 'rectangle', '矩形框': 'rectangle',
  '三角': 'triangle', '三角形': 'triangle',
  '直线': 'line', '线': 'line', '线条': 'line', '线段': 'line',
};

/** 位置中文映射 */
const POSITION_MAP: Record<string, Position> = {
  '中间': 'center', '中央': 'center', '中心': 'center', '正中': 'center', '正中间': 'center', '最中间': 'center',
  '左边': 'left', '左侧': 'left', '左面': 'left', '最左边': 'left', '左手边': 'left',
  '右边': 'right', '右侧': 'right', '右面': 'right', '最右边': 'right', '右手边': 'right',
  '上边': 'top', '上方': 'top', '上面': 'top', '顶部': 'top', '最上面': 'top', '正上方': 'top',
  '下边': 'bottom', '下方': 'bottom', '下面': 'bottom', '底部': 'bottom', '最下面': 'bottom', '正下方': 'bottom',
  '左上': 'topLeft', '左上角': 'topLeft', '左上方': 'topLeft',
  '右上': 'topRight', '右上角': 'topRight', '右上方': 'topRight',
  '左下': 'bottomLeft', '左下角': 'bottomLeft', '左下方': 'bottomLeft',
  '右下': 'bottomRight', '右下角': 'bottomRight', '右下方': 'bottomRight',
};

/** 大小中文映射 */
const SIZE_MAP: Record<string, SizeLevel> = {
  '小': 'small', '小的': 'small', '小小': 'small', '很小': 'small', '比较小': 'small',
  '中': 'medium', '中等': 'medium', '不大不小': 'medium', '一般大': 'medium', '普通大小': 'medium',
  '大': 'large', '大的': 'large', '大大': 'large', '巨大': 'large', '很大': 'large', '比较大': 'large',
};

/** 前置填充词，从文本中去除 */
const FILLER_WORDS = [
  '我想要画', '我想画', '请画', '请帮我画', '帮我画', '给我画',
  '画一个', '画个', '画', '绘制', '帮我', '请',
  '来一个', '来', '一个', '这个',
];

/** 编辑指令类型 */
export type EditCommand =
  | { type: 'undo' }
  | { type: 'clear' }
  | { type: 'unknown'; text: string };

/**
 * 在文本中匹配第一个命中的键
 */
function matchFirst(text: string, map: Record<string, string>): string | null {
  let bestKey: string | null = null;
  let bestLen = 0;
  for (const key of Object.keys(map)) {
    if (text.includes(key) && key.length > bestLen) {
      bestKey = key;
      bestLen = key.length;
    }
  }
  return bestKey;
}

/**
 * 前置处理：去除填充词和标点，保留核心指令
 */
function preprocess(text: string): string {
  let result = text.replace(/[，。！？、；：,\.!\?;\s]+/g, '');
  // 按长度降序去除填充词（先匹配长的，避免误删）
  const sorted = [...FILLER_WORDS].sort((a, b) => b.length - a.length);
  for (const filler of sorted) {
    result = result.replace(filler, '');
  }
  return result;
}

/**
 * 解析编辑指令（撤销、清空等）
 */
export function parseEditCommand(text: string): EditCommand {
  const clean = text.replace(/[，。！？、,\.!\?\s]+/g, '').toLowerCase();

  if (/撤销|撤回|后退|返回|取消|undo|删掉上一个|删除上一个/i.test(clean)) {
    return { type: 'undo' };
  }
  if (/清空|清除|全部删除|全部擦除|重来|重新开始|全部清空|擦掉|擦掉全部|都删了|clear/i.test(clean)) {
    return { type: 'clear' };
  }
  return { type: 'unknown', text };
}

/**
 * 解析绘图指令：从中文语音文本中提取 形状、颜色、位置、大小
 * 返回 DrawingCommand 或 null
 */
export function parseDrawingCommand(text: string): DrawingCommand | null {
  const clean = preprocess(text);
  if (!clean) return null;

  // 1. 匹配形状
  const shapeKey = matchFirst(clean, SHAPE_MAP as Record<string, string>);
  if (!shapeKey) return null;
  const shape = SHAPE_MAP[shapeKey];

  // 2. 匹配颜色
  const colorKey = matchFirst(clean, COLOR_MAP as Record<string, string>);
  const color: DrawColor = colorKey ? COLOR_MAP[colorKey] : 'black';

  // 3. 匹配位置
  const posKey = matchFirst(clean, POSITION_MAP as Record<string, string>);
  const position: Position = posKey ? POSITION_MAP[posKey] : 'center';

  // 4. 匹配大小
  const sizeKey = matchFirst(clean, SIZE_MAP as Record<string, string>);
  const size: SizeLevel = sizeKey ? SIZE_MAP[sizeKey] : 'medium';

  // 5. 计算置信度
  const matchedParts = [shapeKey, colorKey, posKey, sizeKey].filter(Boolean).length;
  const confidence = Math.min(1, 0.5 + matchedParts * 0.125);

  return {
    shape,
    color,
    position,
    size,
    confidence,
    rawText: text,
  };
}

/**
 * 主解析入口：区分编辑指令和绘图指令
 */
export type ParseResult =
  | { type: 'drawing'; command: DrawingCommand }
  | { type: 'edit'; command: EditCommand }
  | { type: 'unknown'; text: string };

export function parseCommand(text: string): ParseResult {
  // 先检查编辑指令
  const editCmd = parseEditCommand(text);
  if (editCmd.type !== 'unknown') {
    return { type: 'edit', command: editCmd };
  }

  // 再检查绘图指令
  const drawCmd = parseDrawingCommand(text);
  if (drawCmd) {
    return { type: 'drawing', command: drawCmd };
  }

  return { type: 'unknown', text };
}

