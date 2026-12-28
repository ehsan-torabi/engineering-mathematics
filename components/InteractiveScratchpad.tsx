'use client';

import React, { useState, useRef, useEffect, useCallback } from 'react';
import {
  PenTool,
  Highlighter,
  Eraser,
  Minus,
  Undo2,
  Redo2,
  Trash2,
  Download,
  X,
  Grid,
  MousePointerClick,
  PlusSquare,
  Minimize2,
  Maximize2,
} from 'lucide-react';
import {
  ScratchpadTool,
  ScratchpadBackdrop,
  Point2D,
  StrokeRecord,
  createInitialHistory,
  pushStroke,
  undoStroke,
  redoStroke,
  clearStrokes,
  createCoordinateAxisStrokes,
} from '@/lib/scratchpad-utils';

interface InteractiveScratchpadProps {
  externalOpen?: boolean;
  onExternalToggle?: (open: boolean) => void;
}

const INK_COLORS = [
  { id: 'slate', value: 'var(--chart-axis)', label: 'مشکی' },
  { id: 'blue', value: 'var(--chart-accent)', label: 'آبی مهندسی' },
  { id: 'red', value: 'var(--chart-danger)', label: 'قرمز' },
  { id: 'emerald', value: 'var(--chart-ok)', label: 'سبز' },
  { id: 'amber', value: 'var(--chart-warn)', label: 'نارنجی' },
];

const STROKE_SIZES = [
  { size: 2.5, label: 'ظریف' },
  { size: 4.5, label: 'متوسط' },
  { size: 8, label: 'ضخیم' },
];

export default function InteractiveScratchpad({
  externalOpen,
  onExternalToggle,
}: InteractiveScratchpadProps) {
  const [internalOpen, setInternalOpen] = useState(false);
  const isOpen = externalOpen !== undefined ? externalOpen : internalOpen;

  const setOpen = (next: boolean) => {
    setInternalOpen(next);
    onExternalToggle?.(next);
  };

  const [tool, setTool] = useState<ScratchpadTool>('pen');
  const [color, setColor] = useState<string>('var(--chart-accent)');
  const [strokeSize, setStrokeSize] = useState<number>(2.5);
  const [backdrop, setBackdrop] = useState<ScratchpadBackdrop>('transparent');
  const [passThroughMode, setPassThroughMode] = useState<boolean>(false);
  const [isToolbarCollapsed, setIsToolbarCollapsed] = useState<boolean>(false);
  const [history, setHistory] = useState(createInitialHistory);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const activeStrokeRef = useRef<StrokeRecord | null>(null);
  const isDrawingRef = useRef<boolean>(false);

  // Render a single stroke onto a 2D canvas context
  const drawStrokeOnCtx = useCallback(
    (ctx: CanvasRenderingContext2D, stroke: StrokeRecord) => {
      if (stroke.points.length === 0) return;

      ctx.save();
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';

      if (stroke.tool === 'eraser') {
        ctx.globalCompositeOperation = 'destination-out';
        ctx.strokeStyle = 'rgba(0,0,0,1)';
        ctx.lineWidth = stroke.size * 5;
      } else if (stroke.tool === 'highlighter') {
        ctx.globalCompositeOperation = 'source-over';
        ctx.strokeStyle = stroke.color;
        ctx.globalAlpha = 0.32;
        ctx.lineWidth = stroke.size * 4.5;
      } else {
        ctx.globalCompositeOperation = 'source-over';
        ctx.strokeStyle = stroke.color;
        ctx.globalAlpha = 1;
        ctx.lineWidth = stroke.size;
      }

      const pts = stroke.points;
      ctx.beginPath();

      if (pts.length === 1) {
        ctx.arc(pts[0].x, pts[0].y, ctx.lineWidth / 2, 0, Math.PI * 2);
        ctx.fillStyle =
          stroke.tool === 'eraser' ? 'rgba(0,0,0,1)' : stroke.color;
        ctx.fill();
      } else if (stroke.tool === 'line') {
        const first = pts[0];
        const last = pts[pts.length - 1];
        ctx.moveTo(first.x, first.y);
        ctx.lineTo(last.x, last.y);
        ctx.stroke();
      } else {
        ctx.moveTo(pts[0].x, pts[0].y);
        for (let i = 1; i < pts.length - 1; i++) {
          const midX = (pts[i].x + pts[i + 1].x) / 2;
          const midY = (pts[i].y + pts[i + 1].y) / 2;
          ctx.quadraticCurveTo(pts[i].x, pts[i].y, midX, midY);
        }
        const last = pts[pts.length - 1];
        ctx.lineTo(last.x, last.y);
        ctx.stroke();
      }

      ctx.restore();
    },
    []
  );

  // Full redraw of canvas including optional grid/whiteboard backdrop and all committed + active strokes
  const redrawCanvas = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = window.devicePixelRatio || 1;
    const width = canvas.width / dpr;
    const height = canvas.height / dpr;

    ctx.save();
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, width, height);

    // Draw all committed strokes first
    for (const st of history.present) {
      drawStrokeOnCtx(ctx, st);
    }

    // Draw currently active stroke
    if (activeStrokeRef.current) {
      drawStrokeOnCtx(ctx, activeStrokeRef.current);
    }

    ctx.restore();
  }, [history.present, drawStrokeOnCtx]);

  // Resize canvas to match viewport size with devicePixelRatio sharpness
  useEffect(() => {
    if (!isOpen) return;

    const updateCanvasSize = () => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const dpr = window.devicePixelRatio || 1;
      const w = window.innerWidth;
      const h = window.innerHeight;
      if (canvas.width !== w * dpr || canvas.height !== h * dpr) {
        canvas.width = w * dpr;
        canvas.height = h * dpr;
        canvas.style.width = `${w}px`;
        canvas.style.height = `${h}px`;
      }
      redrawCanvas();
    };

    updateCanvasSize();
    window.addEventListener('resize', updateCanvasSize);
    return () => window.removeEventListener('resize', updateCanvasSize);
  }, [isOpen, redrawCanvas]);

  useEffect(() => {
    if (isOpen) {
      redrawCanvas();
    }
  }, [isOpen, history.present, backdrop, redrawCanvas]);

  const getPointerPoint = (
    e: React.PointerEvent<HTMLCanvasElement>
  ): Point2D => {
    const rect = e.currentTarget.getBoundingClientRect();
    return {
      x: e.clientX - rect.left,
      y: e.clientY - rect.top,
    };
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (passThroughMode) return;
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);

    const pt = getPointerPoint(e);
    isDrawingRef.current = true;
    activeStrokeRef.current = {
      id: `stroke-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      tool,
      color,
      size: strokeSize,
      points: [pt],
    };
    redrawCanvas();
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!isDrawingRef.current || !activeStrokeRef.current || passThroughMode)
      return;
    e.preventDefault();
    const pt = getPointerPoint(e);

    if (tool === 'line') {
      activeStrokeRef.current.points = [
        activeStrokeRef.current.points[0],
        pt,
      ];
    } else {
      activeStrokeRef.current.points.push(pt);
    }
    redrawCanvas();
  };

  const finishStroke = () => {
    if (!isDrawingRef.current || !activeStrokeRef.current) return;
    const finished = activeStrokeRef.current;
    isDrawingRef.current = false;
    activeStrokeRef.current = null;
    setHistory((prev) => pushStroke(prev, finished));
  };

  const handleStampAxes = () => {
    const cx = window.innerWidth / 2;
    const cy = window.innerHeight / 2;
    const axisStrokes = createCoordinateAxisStrokes(cx, cy, 120, 'var(--chart-axis)');
    setHistory((prev) => {
      let next = prev;
      for (const st of axisStrokes) {
        next = pushStroke(next, st);
      }
      return next;
    });
  };

  const handleDownloadImage = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    // Create an export canvas with white background so exported notes are legible anywhere
    const exportCanvas = document.createElement('canvas');
    exportCanvas.width = canvas.width;
    exportCanvas.height = canvas.height;
    const eCtx = exportCanvas.getContext('2d');
    if (!eCtx) return;

    eCtx.fillStyle = '#FFFFFF';
    eCtx.fillRect(0, 0, exportCanvas.width, exportCanvas.height);
    eCtx.drawImage(canvas, 0, 0);

    const dataUrl = exportCanvas.toDataURL('image/png');
    const link = document.createElement('a');
    link.download = `math-scratchpad-${Date.now()}.png`;
    link.href = dataUrl;
    link.click();
  };

  return (
    <>
      {/* Floating Launcher Button — compact icon on mobile so it never covers content/navigation */}
      {!isOpen && (
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="fixed bottom-[calc(1rem+env(safe-area-inset-bottom))] left-4 z-30 flex h-12 w-12 items-center justify-center gap-2 rounded-full border border-accent bg-accent-solid text-xs font-bold text-white shadow-lg transition hover:bg-accent-deep sm:bottom-5 sm:left-6 sm:h-auto sm:w-auto sm:rounded-xl sm:px-4 sm:py-3"
          aria-label="باز کردن تخته یادداشت و حل دستی (Scratchpad)"
        >
          <PenTool className="h-4.5 w-4.5 sm:h-4 sm:w-4" />
          <span className="hidden sm:inline">تخته یادداشت و حل دستی</span>
          {history.present.length > 0 && (
            <span className="absolute -end-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-danger-solid px-1 font-mono text-[10px] text-white sm:static sm:h-auto sm:min-w-0 sm:rounded-md sm:bg-white/20 sm:px-1.5 sm:py-0.5">
              {history.present.length}
            </span>
          )}
        </button>
      )}

      {/* Active Floating Overlay & Canvas */}
      {isOpen && (
        <div
          className={`fixed inset-0 z-40 ${
            passThroughMode ? 'pointer-events-none' : 'pointer-events-auto'
          }`}
          role="region"
          aria-label="تخته یادداشت و حل دستی ریاضیات"
        >
          {/* Optional Backdrop Layer */}
          <div
            className={`absolute inset-0 transition-colors ${
              backdrop === 'whiteboard'
                ? 'bg-panel/95'
                : backdrop === 'grid'
                ? 'bg-panel/75'
                : 'bg-transparent'
            }`}
            style={
              backdrop === 'grid' || backdrop === 'whiteboard'
                ? {
                    backgroundImage:
                      'linear-gradient(to right, rgba(148, 163, 184, 0.22) 1px, transparent 1px), linear-gradient(to bottom, rgba(148, 163, 184, 0.22) 1px, transparent 1px)',
                    backgroundSize: '28px 28px',
                  }
                : undefined
            }
          />

          {/* Drawing HTML5 Canvas */}
          <canvas
            ref={canvasRef}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={finishStroke}
            onPointerCancel={finishStroke}
            className={`relative z-10 block h-full w-full touch-none ${
              passThroughMode
                ? 'pointer-events-none cursor-default'
                : tool === 'eraser'
                ? 'cursor-cell'
                : 'cursor-crosshair'
            }`}
          />

          {/* Floating Control Dock (Always interactive even when passThroughMode is true) */}
          <div className="pointer-events-auto fixed inset-x-3 bottom-[calc(0.75rem+env(safe-area-inset-bottom))] z-50 mx-auto max-w-4xl rounded-2xl border border-line-strong bg-surface/95 p-2.5 shadow-xl backdrop-blur-md sm:inset-x-auto sm:bottom-5 sm:left-1/2 sm:w-[95vw] sm:-translate-x-1/2 sm:p-3">
            {/* Top Status & Collapse Bar */}
            <div className="flex items-center justify-between gap-2 border-b border-line pb-2">
              <div className="flex min-w-0 items-center gap-2">
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-accent-solid text-white">
                  <PenTool className="h-3.5 w-3.5" />
                </span>
                <div className="min-w-0">
                  <span className="block truncate text-xs font-bold text-ink">
                    تخته یادداشت تعاملی
                  </span>
                  <span className="hidden text-[11px] text-ink-4 sm:inline">
                    با ماوس یا قلم لمسی روابط و مشتقات را مستقیماً روی صفحه بنویسید
                  </span>
                </div>
              </div>

              <div className="flex shrink-0 items-center gap-1.5">
                {/* Toggle between Drawing and Interacting with underlying UI */}
                <button
                  type="button"
                  onClick={() => setPassThroughMode((p) => !p)}
                  className={`flex min-h-[36px] items-center gap-1.5 rounded-lg border px-2.5 py-1 text-[11px] font-bold transition sm:text-xs ${
                    passThroughMode
                      ? 'border-ok bg-ok-soft text-ok-ink'
                      : 'border-line-strong bg-panel text-ink-2 hover:bg-muted'
                  }`}
                  title="در حالت تعامل با صفحه، دست‌خط شما باقی می‌ماند اما می‌توانید اسلایدرها و دکمه‌های زیر صفحه را تغییر دهید"
                >
                  <MousePointerClick className="h-3.5 w-3.5 shrink-0" />
                  <span className="hidden sm:inline">
                    {passThroughMode
                      ? 'حالت تعامل با صفحه زیرین (فعال)'
                      : 'تعامل با صفحه زیرین'}
                  </span>
                  <span className="sm:hidden">
                    {passThroughMode ? 'تعامل فعال' : 'تعامل'}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => setIsToolbarCollapsed((c) => !c)}
                  className="flex h-9 w-9 items-center justify-center rounded-lg border border-line-strong bg-surface text-ink-3 hover:bg-muted"
                  title={isToolbarCollapsed ? 'باز کردن ابزارها' : 'کوچک کردن نوار ابزار'}
                  aria-label="تغییر اندازه نوار ابزار"
                >
                  {isToolbarCollapsed ? (
                    <Maximize2 className="h-3.5 w-3.5" />
                  ) : (
                    <Minimize2 className="h-3.5 w-3.5" />
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  className="flex min-h-[36px] items-center gap-1 rounded-lg border border-danger/30 bg-danger-soft px-2.5 py-1 text-xs font-bold text-danger-ink hover:bg-danger-tint"
                  aria-label="بستن تخته یادداشت"
                >
                  <X className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">بستن</span>
                </button>
              </div>
            </div>

            {!isToolbarCollapsed && (
              <div className="no-scrollbar mt-2 flex items-center gap-2 overflow-x-auto pb-0.5 sm:mt-2.5 sm:flex-wrap sm:justify-between sm:gap-3 sm:overflow-visible sm:pb-0">
                {/* Tool Selection */}
                <div className="flex shrink-0 items-center gap-1 rounded-xl border border-line bg-panel p-1">
                  {[
                    { id: 'pen', label: 'قلم', icon: PenTool },
                    { id: 'highlighter', label: 'هایلایت', icon: Highlighter },
                    { id: 'line', label: 'خط‌کش', icon: Minus },
                    { id: 'eraser', label: 'پاک‌کن', icon: Eraser },
                  ].map((item) => {
                    const Icon = item.icon;
                    const active = tool === item.id && !passThroughMode;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => {
                          setPassThroughMode(false);
                          setTool(item.id as ScratchpadTool);
                        }}
                        className={`flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-bold transition ${
                          active
                            ? 'bg-accent-solid text-white'
                            : 'text-ink-3 hover:bg-surface hover:text-ink'
                        }`}
                      >
                        <Icon className="h-3.5 w-3.5" />
                        <span>{item.label}</span>
                      </button>
                    );
                  })}

                  <button
                    type="button"
                    onClick={handleStampAxes}
                    className="flex items-center gap-1 rounded-lg border border-line-strong bg-surface px-2.5 py-1.5 text-xs font-semibold text-ink-2 hover:border-accent hover:text-accent"
                    title="درج محور مختصات (x,y) در مرکز صفحه"
                  >
                    <PlusSquare className="h-3.5 w-3.5" />
                    محور (x,y)
                  </button>
                </div>

                {/* Color & Stroke Thickness */}
                <div className="flex shrink-0 items-center gap-2.5 sm:gap-3">
                  <div
                    className="flex items-center gap-1.5"
                    role="group"
                    aria-label="رنگ قلم"
                  >
                    {INK_COLORS.map((c) => (
                      <button
                        key={c.id}
                        type="button"
                        onClick={() => {
                          setPassThroughMode(false);
                          if (tool === 'eraser') setTool('pen');
                          setColor(c.value);
                        }}
                        className={`h-6 w-6 rounded-full border-2 transition-transform ${
                          color === c.value && tool !== 'eraser'
                            ? 'scale-110 border-ink ring-2 ring-accent/40'
                            : 'border-white shadow-2xs'
                        }`}
                        style={{ backgroundColor: c.value }}
                        title={c.label}
                        aria-label={c.label}
                      />
                    ))}
                  </div>

                  <div className="flex items-center gap-1 rounded-lg border border-line bg-panel p-1">
                    {STROKE_SIZES.map((s) => (
                      <button
                        key={s.label}
                        type="button"
                        onClick={() => setStrokeSize(s.size)}
                        className={`rounded px-2 py-1 text-[11px] font-bold transition ${
                          strokeSize === s.size
                            ? 'bg-ink-solid text-white'
                            : 'text-ink-3 hover:bg-surface'
                        }`}
                      >
                        {s.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Backdrop Mode & History Controls */}
                <div className="flex shrink-0 items-center gap-1.5">
                  <div className="flex items-center gap-1 rounded-lg border border-line bg-panel p-1">
                    {[
                      { id: 'transparent', label: 'شفاف' },
                      { id: 'grid', label: 'شطرنجی' },
                      { id: 'whiteboard', label: 'تخته سفید' },
                    ].map((b) => (
                      <button
                        key={b.id}
                        type="button"
                        onClick={() =>
                          setBackdrop(b.id as ScratchpadBackdrop)
                        }
                        className={`flex items-center gap-1 rounded px-2 py-1 text-[11px] font-bold transition ${
                          backdrop === b.id
                            ? 'bg-accent-solid text-white'
                            : 'text-ink-3 hover:bg-surface'
                        }`}
                      >
                        {b.id === 'grid' && <Grid className="h-3 w-3" />}
                        {b.label}
                      </button>
                    ))}
                  </div>

                  <button
                    type="button"
                    disabled={history.past.length === 0}
                    onClick={() => setHistory((prev) => undoStroke(prev))}
                    className="rounded-lg border border-line-strong bg-surface p-1.5 text-ink-2 hover:bg-muted disabled:opacity-40"
                    title="بازگشت (Undo)"
                    aria-label="بازگشت (Undo)"
                  >
                    <Undo2 className="h-4 w-4" />
                  </button>

                  <button
                    type="button"
                    disabled={history.future.length === 0}
                    onClick={() => setHistory((prev) => redoStroke(prev))}
                    className="rounded-lg border border-line-strong bg-surface p-1.5 text-ink-2 hover:bg-muted disabled:opacity-40"
                    title="انجام مجدد (Redo)"
                    aria-label="انجام مجدد (Redo)"
                  >
                    <Redo2 className="h-4 w-4" />
                  </button>

                  <button
                    type="button"
                    disabled={history.present.length === 0}
                    onClick={() => setHistory((prev) => clearStrokes(prev))}
                    className="flex items-center gap-1 rounded-lg border border-line-strong bg-surface px-2.5 py-1.5 text-xs font-semibold text-danger-ink hover:bg-danger-soft disabled:opacity-40"
                    title="پاک کردن کل صفحه"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    پاک‌سازی
                  </button>

                  <button
                    type="button"
                    disabled={history.present.length === 0}
                    onClick={handleDownloadImage}
                    className="flex items-center gap-1 rounded-lg border border-accent/30 bg-accent-soft px-2.5 py-1.5 text-xs font-bold text-accent-deep hover:bg-accent-tint disabled:opacity-40"
                    title="ذخیره یادداشت‌ها به صورت تصویر PNG"
                  >
                    <Download className="h-3.5 w-3.5" />
                    ذخیره تصویر
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
}
