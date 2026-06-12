import React, { useRef, useEffect, useCallback } from 'react';
import { DrawingEngine } from '../engine/drawingEngine';

interface CanvasProps {
  engineRef: React.MutableRefObject<DrawingEngine>;
  modeRef: React.MutableRefObject<'draw' | 'freehand'>;
  onFreehandEnd?: (points: { x: number; y: number }[]) => void;
}

const Canvas: React.FC<CanvasProps> = ({ engineRef, modeRef, onFreehandEnd }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const isDrawing = useRef(false);
  const points: { x: number; y: number }[] = [];

  const render = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    engineRef.current.render(ctx, canvas.width, canvas.height);
  }, [engineRef]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const resize = () => {
      const parent = canvas.parentElement;
      if (!parent) return;
      const w = parent.clientWidth;
      const h = parent.clientHeight;
      canvas.width = w;
      canvas.height = h;
      render();
    };

    resize();
    window.addEventListener('resize', resize);
    return () => window.removeEventListener('resize', resize);
  }, [render]);

  const getPos = (e: React.MouseEvent | React.TouchEvent): { x: number; y: number } => {
    const canvas = canvasRef.current!;
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;

    let clientX: number, clientY: number;
    if ('touches' in e) {
      clientX = e.touches[0].clientX;
      clientY = e.touches[0].clientY;
    } else {
      clientX = e.clientX;
      clientY = e.clientY;
    }
    return { x: (clientX - rect.left) * scaleX, y: (clientY - rect.top) * scaleY };
  };

  const handleStart = (e: React.MouseEvent | React.TouchEvent) => {
    if (modeRef.current === 'freehand') {
      isDrawing.current = true;
      const pos = getPos(e);
      points.length = 0;
      points.push(pos);
    }
  };

  const handleMove = (e: React.MouseEvent | React.TouchEvent) => {
    if (!isDrawing.current || modeRef.current !== 'freehand') return;
    const pos = getPos(e);
    points.push(pos);

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.strokeStyle = '#000';
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(points[points.length - 2]?.x ?? pos.x, points[points.length - 2]?.y ?? pos.y);
    ctx.lineTo(pos.x, pos.y);
    ctx.stroke();
  };

  const handleEnd = () => {
    if (isDrawing.current && modeRef.current === 'freehand') {
      isDrawing.current = false;
      if (points.length > 1 && onFreehandEnd) {
        onFreehandEnd([...points]);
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
