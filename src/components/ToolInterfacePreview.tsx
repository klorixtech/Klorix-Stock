import { useEffect, useState } from 'react';
import { Check, Clapperboard, Film, Image as ImageIcon, ScanSearch, VolumeX } from 'lucide-react';

interface ToolInterfacePreviewProps {
  itemId: string;
  title: string;
  customImageUrl?: string;
  /** When false and no customImageUrl exists, renders nothing (used for optional service banners). */
  showDefaultInterface?: boolean;
  className?: string;
}

export function ToolInterfacePreview({
  itemId,
  title,
  customImageUrl,
  showDefaultInterface = true,
  className = '',
}: ToolInterfacePreviewProps) {
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    setImgFailed(false);
  }, [customImageUrl]);

  const hasValidCustomImage = Boolean(customImageUrl && customImageUrl.trim() && !imgFailed);

  if (!hasValidCustomImage && !showDefaultInterface) {
    return null;
  }

  return (
    <div
      className={`relative aspect-[16/9] w-full overflow-hidden border-b border-white/10 bg-[#09051d] ${className}`}
    >
      {hasValidCustomImage ? (
        <>
          <img
            src={customImageUrl}
            alt={title}
            referrerPolicy="no-referrer"
            onError={() => setImgFailed(true)}
            className="w-full h-full object-cover object-center transition-transform duration-300 group-hover:scale-[1.03]"
          />
          <div className="pointer-events-none absolute inset-x-0 bottom-0 h-14 bg-gradient-to-t from-[#0d0822]/90 via-[#0d0822]/30 to-transparent" />
        </>
      ) : (
        <DefaultToolInterface itemId={itemId} />
      )}
    </div>
  );
}

function DefaultToolInterface({ itemId }: { itemId: string }) {
  if (itemId === 'vector-video-generator') {
    return (
      <div className="w-full h-full p-3.5 sm:p-4 flex flex-col justify-between bg-gradient-to-br from-[#130a38] via-[#0d0724] to-[#080417] select-none">
        {/* Mini Window Header */}
        <div className="flex items-center justify-between text-[10px] font-mono text-slate-300 border-b border-white/10 pb-2">
          <span className="inline-flex items-center gap-1.5 font-semibold text-white">
            <Film className="w-3.5 h-3.5 text-[#ff4d94]" />
            <span>Vector Video Studio · 4K</span>
          </span>
          <span className="text-emerald-400 tabular-nums">60 Mbps · H.264</span>
        </div>

        {/* Chroma Stage + Side Inspector */}
        <div className="grid grid-cols-12 gap-2.5 my-2 flex-1 min-h-0">
          <div className="col-span-8 rounded-lg border border-emerald-400/25 bg-gradient-to-br from-[#065f46] via-[#059669] to-[#047857] relative flex items-center justify-center overflow-hidden p-2">
            <div className="w-24 sm:w-28 h-14 sm:h-16 rounded-xl bg-[#0e0826] border-2 border-slate-950 p-2 flex flex-col justify-between shadow-lg">
              <div className="flex items-center justify-between">
                <span className="w-7 h-1.5 rounded-full bg-[#ff4d94]" />
                <span className="w-3 h-3 rounded-full bg-indigo-400" />
              </div>
              <div className="flex items-end gap-1 h-6">
                <span className="w-2 h-3 bg-sky-400 rounded-xs" />
                <span className="w-2 h-5 bg-[#ff4d94] rounded-xs" />
                <span className="w-2 h-4 bg-indigo-400 rounded-xs" />
                <span className="w-2 h-6 bg-amber-400 rounded-xs" />
                <span className="w-2 h-4 bg-emerald-400 rounded-xs" />
              </div>
            </div>
            <span className="absolute bottom-1.5 left-1.5 text-[9px] font-mono bg-slate-950/75 text-white px-1.5 py-0.5 rounded">
              #00FF00 Chroma
            </span>
          </div>

          <div className="col-span-4 rounded-lg border border-white/10 bg-white/[0.03] p-2 flex flex-col justify-between text-[9px] font-mono">
            <div className="space-y-1">
              <div className="text-slate-400">Category</div>
              <div className="text-indigo-300 truncate">#19 Tech</div>
            </div>
            <div className="space-y-1">
              <div className="text-slate-400">Keywords</div>
              <div className="text-emerald-400 tabular-nums">48 / 49 XMP</div>
            </div>
            <div className="h-1.5 w-full rounded-full bg-white/10 overflow-hidden">
              <div className="h-full w-4/5 bg-gradient-to-r from-indigo-500 to-[#ff1a75]" />
            </div>
          </div>
        </div>

        {/* Mini Timeline Bar */}
        <div className="flex items-center gap-2 text-[9px] font-mono text-slate-400">
          <span>00:00</span>
          <div className="flex-1 h-1.5 rounded-full bg-white/10 overflow-hidden">
            <div className="h-full w-2/3 rounded-full bg-gradient-to-r from-indigo-400 via-[#ff1a75] to-amber-400" />
          </div>
          <span className="tabular-nums">00:10 · 60fps</span>
        </div>
      </div>
    );
  }

  if (itemId === 'ai-image-generator') {
    return (
      <div className="w-full h-full p-3.5 sm:p-4 flex flex-col justify-between bg-gradient-to-br from-[#170b3d] via-[#0d0726] to-[#080417] select-none">
        <div className="flex items-center justify-between text-[10px] font-mono text-slate-300 border-b border-white/10 pb-2">
          <span className="inline-flex items-center gap-1.5 font-semibold text-white">
            <ImageIcon className="w-3.5 h-3.5 text-[#ff4d94]" />
            <span>Vector Image Studio · 16MP</span>
          </span>
          <span className="text-indigo-300 tabular-nums">5333×3000 px</span>
        </div>

        <div className="grid grid-cols-12 gap-2.5 my-2 flex-1 min-h-0">
          <div className="col-span-2 rounded-lg border border-white/10 bg-white/[0.03] flex flex-col items-center justify-around py-1.5 text-[9px] font-mono text-slate-400">
            <span className="text-[#ff4d94] font-bold">V</span>
            <span>P</span>
            <span>S</span>
            <span>T</span>
          </div>

          <div className="col-span-6 rounded-lg border border-indigo-400/25 bg-[#120b34] relative flex items-center justify-center overflow-hidden">
            <svg viewBox="0 0 180 100" className="w-full h-full p-2" aria-hidden="true">
              <rect x="18" y="18" width="56" height="62" rx="10" fill="#4f46e5" fillOpacity="0.35" stroke="#818cf8" strokeWidth="1.5" />
              <circle cx="114" cy="48" r="28" fill="#ff1a75" fillOpacity="0.28" stroke="#ff4d94" strokeWidth="1.5" />
              <path d="M 46 64 Q 84 18 142 68" fill="none" stroke="#38bdf8" strokeWidth="2" strokeLinecap="round" />
              <circle cx="46" cy="64" r="3" fill="#ffffff" />
              <circle cx="142" cy="68" r="3" fill="#ffffff" />
            </svg>
            <span className="absolute bottom-1.5 right-1.5 text-[9px] font-mono bg-[#080417]/80 text-indigo-200 px-1.5 py-0.5 rounded">
              SVG + JPG
            </span>
          </div>

          <div className="col-span-4 rounded-lg border border-white/10 bg-white/[0.03] p-2 flex flex-col justify-between text-[9px] font-mono">
            <div>
              <div className="text-slate-400">Output</div>
              <div className="text-white font-semibold">16MP Ultra</div>
            </div>
            <div>
              <div className="text-slate-400">Metadata</div>
              <div className="text-emerald-400">XMP Ready</div>
            </div>
            <div className="text-[#ff4d94]">49 Keywords</div>
          </div>
        </div>

        <div className="flex items-center justify-between text-[9px] font-mono text-slate-400">
          <span>Vector Artboard · Clean Paths</span>
          <span className="text-emerald-400">Commercial Safe</span>
        </div>
      </div>
    );
  }

  if (itemId === 'stock-image-tagger') {
    return (
      <div className="w-full h-full p-3.5 sm:p-4 flex flex-col justify-between bg-gradient-to-br from-[#130d38] via-[#0c0723] to-[#080417] select-none">
        <div className="flex items-center justify-between text-[10px] font-mono text-slate-300 border-b border-white/10 pb-2">
          <span className="inline-flex items-center gap-1.5 font-semibold text-white">
            <ScanSearch className="w-3.5 h-3.5 text-[#ff4d94]" />
            <span>Image Tagger Pro · Vision AI</span>
          </span>
          <span className="text-emerald-400 tabular-nums">95% Accept Est.</span>
        </div>

        <div className="grid grid-cols-12 gap-2.5 my-2 flex-1 min-h-0">
          <div className="col-span-5 rounded-lg border border-white/10 bg-gradient-to-br from-indigo-950/90 to-[#1e1148] p-2 flex flex-col justify-between">
            <div className="flex items-center justify-between text-[9px] font-mono">
              <span className="text-indigo-300">SCAN</span>
              <span className="text-emerald-400 tabular-nums">100%</span>
            </div>
            <div className="h-1.5 w-full rounded-full bg-white/10 overflow-hidden">
              <div className="h-full w-full bg-gradient-to-r from-indigo-500 via-[#ff1a75] to-emerald-400" />
            </div>
            <div className="text-[9px] font-mono text-slate-300 truncate">
              08_Graphic_Asset.jpg
            </div>
          </div>

          <div className="col-span-7 rounded-lg border border-white/10 bg-white/[0.03] p-2 flex flex-col justify-between text-[9px] font-mono">
            <div className="text-white truncate font-sans font-semibold text-[10px]">
              Modern isometric 3D commercial icon...
            </div>
            <div className="flex items-center gap-2 text-emerald-300">
              <Check className="w-3 h-3 shrink-0" />
              <span className="truncate">GenAI Checkbox · XMP + IPTC</span>
            </div>
            <div className="flex items-center justify-between text-slate-400">
              <span>49 SEO Keywords</span>
              <span className="text-[#ff4d94]">CSV Ready</span>
            </div>
          </div>
        </div>

        <div className="flex items-center justify-between text-[9px] font-mono text-slate-400">
          <span>Dual APP1 XMP + APP13 IPTC</span>
          <span className="text-indigo-300">Single / Select All</span>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full h-full p-3.5 sm:p-4 flex flex-col justify-between bg-gradient-to-br from-[#190a36] via-[#0d0724] to-[#080417] select-none">
      <div className="flex items-center justify-between text-[10px] font-mono text-slate-300 border-b border-white/10 pb-2">
        <span className="inline-flex items-center gap-1.5 font-semibold text-white">
          <Clapperboard className="w-3.5 h-3.5 text-[#ff4d94]" />
          <span>Video Tagger Pro · 4-Frame AI</span>
        </span>
        <span className="text-emerald-400 tabular-nums">92% Accept Est.</span>
      </div>

      <div className="space-y-2 my-2 flex-1 flex flex-col justify-center">
        {/* 4-Keyframe Strip */}
        <div className="grid grid-cols-4 gap-1.5">
          {['01s', '03s', '06s', '09s'].map((t, idx) => (
            <div
              key={t}
              className="rounded-md border border-indigo-400/20 bg-gradient-to-br from-indigo-950/90 to-[#230e47] py-2 px-1.5 flex flex-col items-center justify-center"
            >
              <span className="text-[9px] font-mono text-indigo-200">F{idx + 1}</span>
              <span className="text-[8px] font-mono text-slate-400 tabular-nums">{t}</span>
            </div>
          ))}
        </div>

        <div className="rounded-lg border border-white/10 bg-white/[0.03] px-2.5 py-1.5 flex items-center justify-between text-[9px] font-mono">
          <span className="inline-flex items-center gap-1 text-emerald-300">
            <VolumeX className="w-3 h-3" />
            <span>Auto Mute Audio</span>
          </span>
          <span className="text-[#ff4d94] tabular-nums">48 Keywords · XMP</span>
        </div>
      </div>

      <div className="flex items-center justify-between text-[9px] font-mono text-slate-400">
        <span>35–60 Mbps H.264 Optimizer</span>
        <span className="text-indigo-300">Adobe Upload Guide</span>
      </div>
    </div>
  );
}
