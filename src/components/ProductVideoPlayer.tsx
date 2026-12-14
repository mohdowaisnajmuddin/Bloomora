import { Pause, Play, Volume2, VolumeX } from 'lucide-react';
import { useState } from 'react';
import { PRODUCT_IMAGES } from '../data/defaults';

interface ProductVideoPlayerProps {
  videoUrl?: string;
  posterUrl?: string;
}

export function ProductVideoPlayer({ videoUrl, posterUrl }: ProductVideoPlayerProps) {
  const [previewPlaying, setPreviewPlaying] = useState(true);
  const [muted, setMuted] = useState(true);

  if (videoUrl && videoUrl.trim().length > 0 && /^https?:\/\//i.test(videoUrl.trim())) {
    return (
      <div className="rounded-2xl overflow-hidden bg-[#100B21] border border-[#C9BDD9]/15">
        <div className="aspect-video bg-[#080611]">
          <video
            src={videoUrl.trim()}
            poster={posterUrl || PRODUCT_IMAGES.heroStudio}
            controls
            playsInline
            muted={muted}
            className="w-full h-full object-cover"
          >
            Your browser does not support embedded product videos.
          </video>
        </div>
        <div className="px-5 py-3.5 border-t border-[#C9BDD9]/10 flex items-center justify-between text-xs text-[#C9BDD9]">
          <span>Product demonstration video</span>
          <button
            type="button"
            onClick={() => setMuted((m) => !m)}
            className="inline-flex items-center gap-1.5 text-[#E8C6F5] hover:text-white cursor-pointer"
          >
            {muted ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
            <span>{muted ? 'Muted' : 'Sound On'}</span>
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="rounded-2xl overflow-hidden bg-[#100B21] border border-[#C9BDD9]/15">
      <div className="relative aspect-video bg-[#080611] overflow-hidden flex items-center justify-center">
        {/* Atmospheric animated cosmic ambient preview */}
        <img
          src={posterUrl || PRODUCT_IMAGES.bedroomAfter}
          alt="Bloomora GalaxyGlow ambient light preview"
          loading="lazy"
          referrerPolicy="no-referrer"
          className={`w-full h-full object-cover transition-transform duration-[4000ms] ease-out ${
            previewPlaying ? 'scale-105' : 'scale-100'
          }`}
        />
        <div
          className={`absolute inset-0 bg-gradient-to-tr from-[#080611]/80 via-[#4169E1]/20 to-[#9671C7]/35 transition-opacity duration-700 ${
            previewPlaying ? 'opacity-90' : 'opacity-60'
          }`}
          aria-hidden="true"
        />

        {/* Center Play/Pause Affordance */}
        <button
          type="button"
          onClick={() => setPreviewPlaying((p) => !p)}
          aria-label={previewPlaying ? 'Pause ambient preview' : 'Play ambient preview'}
          className="relative z-10 inline-flex items-center gap-2.5 px-5 py-3 rounded-xl bg-[#080611]/85 hover:bg-[#100B21] border border-[#E8C6F5]/35 text-white text-sm font-medium backdrop-blur-md transition-colors cursor-pointer"
        >
          {previewPlaying ? (
            <>
              <Pause className="w-4 h-4 text-[#E8C6F5]" aria-hidden="true" />
              <span>Pause Ambient Preview</span>
            </>
          ) : (
            <>
              <Play className="w-4 h-4 text-[#E8C6F5]" aria-hidden="true" />
              <span>Play Ambient Preview</span>
            </>
          )}
        </button>
      </div>
      <div className="px-5 py-3.5 border-t border-[#C9BDD9]/10 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-[#C9BDD9]">
        <span>Pre-launch ambient demonstration preview</span>
        <span className="text-[#C9BDD9]/75">
          Supplier product video can be attached via Admin Dashboard
        </span>
      </div>
    </div>
  );
}
