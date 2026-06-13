import type { CanvasShape, DrawingCommand, Position, SizeLevel } from '../types';

/** 位置映射到画布坐标 */
function positionToCoords(
  pos: Position,
  size: SizeLevel,
  canvasW: number,
  canvasH: number
): { x: number; y: number; w: number; h: number } {
  const sizeMap: Record<SizeLevel, number> = {
    small: 60,
    medium: 100,
    large: 160,
  };
  const s = sizeMap[size];
  const margin = 30;

  const positions: Record<Position, { x: number; y: number }> = {
    center: { x: canvasW / 2 - s / 2, y: canvasH / 2 - s / 2 },
    left: { x: margin, y: canvasH / 2 - s / 2 },
    right: { x: canvasW - s - margin, y: canvasH / 2 - s / 2 },
    top: { x: canvasW / 2 - s / 2, y: margin },
    bottom: { x: canvasW / 2 - s / 2, y: canvasH - s - margin },
    topLeft: { x: margin, y: margin },
    topRight: { x: canvasW - s - margin, y: margin },
    bottomLeft: { x: margin, y: canvasH - s - margin },
    bottomRight: { x: canvasW - s - margin, y: canvasH - s - margin },
  };

  const coord = positions[pos] || positions.center;
  return { x: coord.x, y: coord.y, w: s, h: s };
}

/** 绘图引擎：管理画布上的所有图形 */
export class DrawingEngine {
  private shapes: CanvasShape[] = [];
  private idCounter = 0;

  /** 添加图形 */
  addShape(command: DrawingCommand, canvasW: number, canvasH: number): CanvasShape {
    this.idCounter++;
    const coords = positionToCoords(command.position, command.size, canvasW, canvasH);

    const shape: CanvasShape = {
      id: `shape_${this.idCounter}`,
      command,
      x: coords.x,
      y: coords.y,
      width: coords.w,
      height: coords.h,
      radius: command.shape === 'circle' ? coords.w / 2 : undefined,
      points: command.shape === 'freehand' ? command.points : undefined,
    };

    this.shapes.push(shape);
    return shape;
  }

  /** 获取所有图形 */
  getShapes(): CanvasShape[] {
    return [...this.shapes];
  }

  /** 撤销最后一个图形 */
  undo(): CanvasShape | null {
    return this.shapes.pop() || null;
  }

  /** 清空所有图形 */
  clear(): void {
    this.shapes = [];
  }

  /** 渲染所有图形到Canvas */
  render(ctx: CanvasRenderingContext2D, canvasW: number, canvasH: number): void {
    ctx.clearRect(0, 0, canvasW, canvasH);
    // 背景
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvasW, canvasH);

    for (const shape of this.shapes) {
      ctx.fillStyle = shape.command.color;
      ctx.strokeStyle = shape.command.color;
      ctx.lineWidth = 3;

      switch (shape.command.shape) {
        case 'circle':
          ctx.beginPath();
          ctx.arc(shape.x + shape.radius!, shape.y + shape.radius!, shape.radius!, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          break;

        case 'rectangle':
          ctx.fillRect(shape.x, shape.y, shape.width, shape.height);
          ctx.strokeRect(shape.x, shape.y, shape.width, shape.height);
          break;

        case 'triangle':
          ctx.beginPath();
          ctx.moveTo(shape.x + shape.width / 2, shape.y);
          ctx.lineTo(shape.x + shape.width, shape.y + shape.height);
          ctx.lineTo(shape.x, shape.y + shape.height);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
          break;

        case 'line':
          ctx.beginPath();
          ctx.moveTo(shape.x, shape.y);
          ctx.lineTo(shape.x + shape.width, shape.y + shape.height);
          ctx.stroke();
          break;

        case 'freehand':
          if (shape.points && shape.points.length > 1) {
            ctx.beginPath();
            ctx.moveTo(shape.points[0].x, shape.points[0].y);
            for (let i = 1; i < shape.points.length; i++) {
              ctx.lineTo(shape.points[i].x, shape.points[i].y);
            }
            ctx.stroke();
          }
          break;
      }
    }
  }
}
