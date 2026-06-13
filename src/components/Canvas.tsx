import React, { useRef, useEffect, useCallback } from 'react';
import { DrawingEngine } from '../engine/drawingEngine';

interface CanvasProps {
  engineRef: React.MutableRefObject<DrawingEngine>;
  modeRef: React.MutableRefObject<'draw' | 'freehand'>;
  onFreehandEnd?: (points: { x: number; y: number }[]) => void;
  /** 渲染触发器：值变化时重新渲染所有图形 */
  renderTrigger: number;
}

const Canvas: React.FC<CanvasProps> = ({ engineRef, modeRef, onFreehandEnd, renderTrigger }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const isDrawing = useRef(false);
  const pointsRef = useRef<{ x: number; y: number }[]>([]);

  const render = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    engineRef.current.render(ctx, canvas.width, canvas.height);
  }, [engineRef]);

  // 初始化画布尺寸
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const resize = () => {
      const parent = canvas.parentElement;
      if (!parent) return;
      const w = parent.clientWidth;
      const h = parent.clientHeight;
      const dpr = window.devicePixelRatio || 1;
      canvas.width = w * dpr;
      canvas.height = h * dpr;
      canvas.style.width = `${w}px`;
      canvas.style.height = `${h}px`;
      const ctx = canvas.getContext('2d');
      if (ctx) ctx.scale(dpr, dpr);
      render();
    };

    resize();
    window.addEventListener('resize', resize);
    return () => window.removeEventListener('resize', resize);
  }, [render]);

  // renderTrigger 变化时重新渲染
  useEffect(() => {
    render();
  }, [renderTrigger, render]);

  const getPos = (e: React.MouseEvent | React.TouchEvent): { x: number; y: number } => {
    const canvas = canvasRef.current!;
    const rect = canvas.getBoundingClientRect();

    let clientX: number, clientY: number;
    if ('touches' in e) {
      clientX = e.touches[0].clientX;
      clientY = e.touches[0].clientY;
    } else {
      clientX = e.clientX;
      clientY = e.clientY;
    }
    // rect 尺寸为CSS像素，ctx.scale已处理DPR，故此处不需要乘DPR
    return {
      x: clientX - rect.left,
      y: clientY - rect.top,
    };
  };

  const handleStart = (e: React.MouseEvent | React.TouchEvent) => {
    if (modeRef.current === 'freehand') {
      isDrawing.current = true;
      const pos = getPos(e);
      pointsRef.current = [pos];
    }
  };

  const handleMove = (e: React.MouseEvent | React.TouchEvent) => {
    if (!isDrawing.current || modeRef.current !== 'freehand') return;
    const pos = getPos(e);
    pointsRef.current.push(pos);

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.strokeStyle = '#000';
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.beginPath();
    const prev = pointsRef.current[pointsRef.current.length - 2] ?? pos;
    ctx.moveTo(prev.x, prev.y);
    ctx.lineTo(pos.x, pos.y);
    ctx.stroke();
  };

  const handleEnd = () => {
    if (isDrawing.current && modeRef.current === 'freehand') {
      isDrawing.current = false;
      if (pointsRef.current.length > 1 && onFreehandEnd) {
        onFreehandEnd([...pointsRef.current]);
      }
    }
  };

  return (
    <canvas
      ref={canvasRef}
      style={{
        display: 'block',
        width: '100%',
        height: '100%',
        background: '#ffffff',
        borderRadius: '8px',
        cursor: modeRef.current === 'freehand' ? 'crosshair' : 'default',
        touchAction: 'none',
      }}
      onMouseDown={handleStart}
      onMouseMove={handleMove}
      onMouseUp={handleEnd}
      onMouseLeave={handleEnd}
      onTouchStart={handleStart}
      onTouchMove={handleMove}
      onTouchEnd={handleEnd}
    />
  );
};

export default Canvas;
