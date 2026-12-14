import { MoveHorizontal } from 'lucide-react';
import { useCallback, useRef, useState, type PointerEvent } from 'react';
import { ResilientImage } from './ResilientImage';

interface BeforeAfterSliderProps {
  beforeSrc: string;
  afterSrc: string;
}

export function BeforeAfterSlider({ beforeSrc, afterSrc }: BeforeAfterSliderProps) {
  const [position, setPosition] = useState<number>(54);
  const [isDragging, setIsDragging] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const updateFromClientX = useCallback((clientX: number) => {
    const el = containerRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    if (rect.width <= 0) return;
    const pct = ((clientX - rect.left) / rect.width) * 100;
    setPosition(Math.min(96, Math.max(4, Math.round(pct * 10) / 10)));
  }, []);

  const handlePointerDown = (e: PointerEvent<HTMLDivElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    setIsDragging(true);
    updateFromClientX(e.clientX);
  };

  const handlePointerMove = (e: PointerEvent<HTMLDivElement>) => {
    if (!isDragging) return;
    updateFromClientX(e.clientX);
  };

  const handlePointerUp = (e: PointerEvent<HTMLDivElement>) => {
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    setIsDragging(false);
  };

  return (
    <div className="space-y-4">
      <div
        ref={containerRef}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        className="relative w-full aspect-video rounded-2xl overflow-hidden border border-[#C9BDD9]/15 bg-[#100B21] select-none touch-none cursor-ew-resize"
      >
        {/* After Image (Exact Same Room With GalaxyGlow On) */}
        <ResilientImage
          src={afterSrc}
          alt="Same bedroom illuminated by Bloomora GalaxyGlow cosmic ceiling and wall projection"
          sizes="(max-width: 768px) 100vw, 1200px"
          className="absolute inset-0 w-full h-full object-cover pointer-events-none"
        />

        {/* Before Image (Exact Same Room With Projector Off) */}
        <div
          className="absolute inset-0 overflow-hidden pointer-events-none"
          style={{ clipPath: `inset(0 ${100 - position}% 0 0)` }}
        >
          <ResilientImage
            src={beforeSrc}
            alt="Same bedroom before turning on Bloomora GalaxyGlow with unlit ceiling and walls"
            sizes="(max-width: 768px) 100vw, 1200px"
            className="w-full h-full object-cover"
          />
        </div>

        {/* Clean Corner Labels */}
        <div className="pointer-events-none absolute top-2.5 left-2.5 sm:top-4 sm:left-4 max-w-[42%] truncate px-2 sm:px-3 py-1 sm:py-1.5 rounded-md bg-[#080611]/82 backdrop-blur-sm border border-[#C9BDD9]/15 text-[10px] sm:text-xs font-medium text-[#C9BDD9]">
          <span className="sm:hidden">Before</span>
          <span className="hidden sm:inline">Before · Lights Standard</span>
        </div>
        <div className="pointer-events-none absolute top-2.5 right-2.5 sm:top-4 sm:right-4 max-w-[50%] truncate px-2 sm:px-3 py-1 sm:py-1.5 rounded-md bg-[#080611]/82 backdrop-blur-sm border border-[#9671C7]/35 text-[10px] sm:text-xs font-medium text-[#E8C6F5]">
          <span className="sm:hidden">After · GalaxyGlow</span>
          <span className="hidden sm:inline">After · Illustrative GalaxyGlow Effect</span>
        </div>

        {/* Divider Line & Visual Handle */}
        <div
          className="pointer-events-none absolute top-0 bottom-0 w-0.5 bg-white/90 shadow-[0_0_16px_rgba(150,113,199,0.9)]"
          style={{ left: `${position}%` }}
          aria-hidden="true"
        >
          <div
            className={`absolute top-1/2 -translate-x-1/2 -translate-y-1/2 w-11 h-11 rounded-full bg-[#100B21]/95 border border-[#E8C6F5]/80 flex items-center justify-center text-white shadow-xl transition-transform duration-150 ${
              isDragging ? 'scale-110' : 'scale-100'
            }`}
          >
            <MoveHorizontal className="w-4 h-4" />
          </div>
        </div>

        {/* Keyboard Accessible Slider Control */}
        <input
          type="range"
          min={4}
          max={96}
          step={1}
          value={Math.round(position)}
          aria-label="Compare room lighting before and after turning on GalaxyGlow"
          aria-valuetext={`${Math.round(position)}% before image visible`}
          onChange={(e) => setPosition(Number(e.target.value))}
          onPointerDown={(e) => e.stopPropagation()}
          className="sr-only focus:not-sr-only focus:absolute focus:bottom-3 focus:left-1/2 focus:-translate-x-1/2 focus:z-20 focus:w-64 focus:accent-[#9671C7]"
        />
      </div>

      {/* Explicit Quick Compare Controls + Transparency Caption */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-[#C9BDD9]/85">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setPosition(92)}
            className="px-2.5 py-1 rounded-md border border-[#C9BDD9]/20 hover:border-[#9671C7] text-[#C9BDD9] hover:text-white transition-colors cursor-pointer"
          >
            Show Before
          </button>
          <button
            type="button"
            onClick={() => setPosition(50)}
            className="px-2.5 py-1 rounded-md border border-[#C9BDD9]/20 hover:border-[#9671C7] text-[#C9BDD9] hover:text-white transition-colors cursor-pointer"
          >
            50 / 50 Split
          </button>
          <button
            type="button"
            onClick={() => setPosition(8)}
            className="px-2.5 py-1 rounded-md border border-[#C9BDD9]/20 hover:border-[#9671C7] text-[#C9BDD9] hover:text-white transition-colors cursor-pointer"
          >
            Show After
          </button>
        </div>
        <p className="text-[#C9BDD9]/75">
          Simulated lighting effect shown for illustration only. Actual brightness and projection spread pending physical verification.
        </p>
      </div>
    </div>
  );
}
