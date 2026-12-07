interface TechCircuitBackdropProps {
  /** Render slow-drifting glassmorphic Adobe Stock creative icons in peripheral canvas */
  showFloatingIcons?: boolean;
  /** Stronger hero circuit geometry for Landing/Auth, calmer for Dashboard/Admin */
  variant?: 'hero' | 'ambient';
}

export function TechCircuitBackdrop({
  showFloatingIcons = false,
  variant = 'ambient',
}: TechCircuitBackdropProps) {
  const lineOpacity = variant === 'hero' ? 'opacity-85' : 'opacity-45';

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden select-none"
    >
      {/* Subtle Architectural Micro-Grid */}
      <div
        className="absolute inset-0 opacity-[0.06]"
        style={{
          backgroundImage:
            'linear-gradient(to right, rgba(148,163,184,0.35) 1px, transparent 1px), linear-gradient(to bottom, rgba(148,163,184,0.35) 1px, transparent 1px)',
          backgroundSize: '64px 64px',
          maskImage: 'radial-gradient(ellipse 80% 70% at 50% 25%, #000 35%, transparent 100%)',
        }}
      />

      {/* Left Geometric High-Tech Circuit Traces (inspired by HITECH Minimal Tech visual language) */}
      <svg
        viewBox="0 0 640 820"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className={`absolute -left-12 top-0 h-[820px] w-[640px] max-w-[85vw] ${lineOpacity}`}
      >
        <defs>
          <linearGradient id="klorix-circuit-blue" x1="0" y1="0" x2="540" y2="760" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#3b4cff" stopOpacity="0.8" />
            <stop offset="55%" stopColor="#6366f1" stopOpacity="0.45" />
            <stop offset="100%" stopColor="#38bdf8" stopOpacity="0.08" />
          </linearGradient>
          <linearGradient id="klorix-circuit-magenta" x1="40" y1="80" x2="460" y2="660" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#ff1a75" stopOpacity="0.72" />
            <stop offset="100%" stopColor="#818cf8" stopOpacity="0.12" />
          </linearGradient>
          <linearGradient id="klorix-poly-fill" x1="0" y1="0" x2="360" y2="540" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#2e1065" stopOpacity="0.34" />
            <stop offset="100%" stopColor="#1e1b4b" stopOpacity="0.04" />
          </linearGradient>
        </defs>

        {/* Subtle Geometric Facet Planes */}
        <polygon points="0,120 190,310 190,460 64,586 0,520" fill="url(#klorix-poly-fill)" />
        <polygon points="88,40 278,230 220,288 30,98" fill="#312e81" fillOpacity="0.16" />

        {/* Primary Cobalt / Indigo Circuit Paths */}
        <path
          d="M 48 92 L 48 214 L 184 350 L 184 486 L 266 568"
          stroke="url(#klorix-circuit-blue)"
          strokeWidth="1.75"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M 118 60 L 118 176 L 252 310 L 310 310 L 396 396 L 396 510 L 494 608"
          stroke="url(#klorix-circuit-blue)"
          strokeWidth="1.35"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M 24 316 L 138 430 L 138 690"
          stroke="url(#klorix-circuit-blue)"
          strokeWidth="1.5"
          strokeLinecap="round"
        />
        <path
          d="M 294 188 L 368 262 L 368 330 L 444 406"
          stroke="url(#klorix-circuit-magenta)"
          strokeWidth="1.25"
          strokeLinecap="round"
        />

        {/* Crisp Orbital Ring Accent */}
        <circle
          cx="266"
          cy="432"
          r="46"
          stroke="#ff1a75"
          strokeOpacity="0.5"
          strokeWidth="1.4"
          className="animate-circuit-pulse"
        />
        <circle cx="266" cy="432" r="32" stroke="#6366f1" strokeOpacity="0.28" strokeWidth="1" strokeDasharray="4 6" />

        {/* Terminal PCB Nodes */}
        <circle cx="48" cy="92" r="4" fill="#3b4cff" />
        <circle cx="266" cy="568" r="4" fill="#ff1a75" />
        <circle cx="494" cy="608" r="4.5" fill="#4f46e5" />
        <circle cx="294" cy="188" r="3.5" fill="#ff1a75" />
        <circle cx="138" cy="690" r="3.5" fill="#38bdf8" />

        {/* Diagonal Micro-Hatch Details */}
        <g stroke="#6366f1" strokeOpacity="0.32" strokeWidth="1.2">
          <line x1="176" y1="112" x2="196" y2="92" />
          <line x1="186" y1="118" x2="206" y2="98" />
          <line x1="196" y1="124" x2="216" y2="104" />
          <line x1="206" y1="130" x2="226" y2="110" />
        </g>
      </svg>

      {/* Right Mirror Subtle Circuit Trace */}
      <svg
        viewBox="0 0 460 640"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className={`hidden md:block absolute -right-10 top-10 h-[640px] w-[460px] ${
          variant === 'hero' ? 'opacity-65' : 'opacity-30'
        }`}
      >
        <path
          d="M 430 60 L 310 180 L 310 300 L 210 400 L 210 540"
          stroke="#4f46e5"
          strokeOpacity="0.45"
          strokeWidth="1.4"
          strokeLinecap="round"
        />
        <path
          d="M 380 220 L 290 310 L 140 310"
          stroke="#ff1a75"
          strokeOpacity="0.35"
          strokeWidth="1.2"
          strokeLinecap="round"
        />
        <circle cx="140" cy="310" r="3.5" fill="#ff1a75" fillOpacity="0.7" />
        <circle cx="210" cy="540" r="4" fill="#6366f1" fillOpacity="0.75" />
      </svg>

      {/* Subtle Floating Animated Adobe Stock Ecosystem Glass Tiles */}
      {showFloatingIcons && (
        <div className="hidden xl:block">
          {/* Top-Left: Adobe Stock "St" Glass Tile */}
          <div
            className="animate-float-slow absolute left-[3.5%] top-[18%] w-14 h-14 rounded-2xl border border-[#ff1a75]/30 bg-[#170b35]/65 backdrop-blur-xl flex flex-col items-center justify-center shadow-2xl"
            style={{ animationDelay: '0s' }}
          >
            <span className="text-base font-extrabold tracking-tight text-[#ff4d94] leading-none">
              St
            </span>
            <span className="text-[8px] font-mono text-indigo-200/75 mt-1">STOCK</span>
          </div>

          {/* Mid-Left: Vector Bezier Pen Nib Tile */}
          <div
            className="animate-float-reverse absolute left-[6%] top-[58%] w-12 h-12 rounded-xl border border-indigo-400/25 bg-[#120c30]/65 backdrop-blur-xl flex items-center justify-center shadow-xl"
            style={{ animationDelay: '1.8s' }}
          >
            <svg viewBox="0 0 24 24" className="w-5 h-5 text-indigo-300" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
              <path d="M12 19l7-7 3 3-7 7-3-3z" />
              <path d="M18 13l-1.5-7.5L2 2l3.5 14.5L13 18l5-5z" />
              <path d="M2 2l7.586 7.586" />
              <circle cx="11" cy="11" r="2" />
            </svg>
          </div>

          {/* Top-Right: 4K Cinema Motion Frame Tile */}
          <div
            className="animate-float-reverse absolute right-[3.5%] top-[20%] w-14 h-14 rounded-2xl border border-sky-400/25 bg-[#120c30]/65 backdrop-blur-xl flex flex-col items-center justify-center shadow-2xl"
            style={{ animationDelay: '0.9s' }}
          >
            <span className="text-sm font-extrabold font-mono text-sky-300 leading-none">
              4K
            </span>
            <span className="text-[8px] font-mono text-slate-300/75 mt-1">60FPS</span>
          </div>

          {/* Bottom-Right: XMP Metadata Tag Tile */}
          <div
            className="animate-float-slow absolute right-[5.5%] top-[62%] w-12 h-12 rounded-xl border border-[#ff1a75]/25 bg-[#190c36]/65 backdrop-blur-xl flex flex-col items-center justify-center shadow-xl"
            style={{ animationDelay: '2.6s' }}
          >
            <span className="text-[11px] font-bold font-mono text-pink-300 leading-none">
              XMP
            </span>
            <span className="text-[8px] font-mono text-indigo-200/70 mt-0.5">SEO</span>
          </div>
        </div>
      )}
    </div>
  );
}
