export function ArchitecturalFrame() {
  return (
    <figure className="relative overflow-hidden rounded-sm border border-stone-line bg-surface p-6 sm:p-8">
      <div className="flex items-center justify-between border-b border-stone-line pb-3 text-[11px] font-medium tracking-[0.14em] text-concrete uppercase">
        <span>Skemë teknike — Diti Ndërtim</span>
        <span>01 / Struktura &amp; Finitura</span>
      </div>

      <div className="relative my-6 aspect-[4/3] w-full border border-stone-line bg-stone-bg/60">
        <svg
          viewBox="0 0 480 360"
          className="h-full w-full text-charcoal"
          role="img"
          aria-label="Vizatim teknik arkitekturor me vija të holla konstruktive"
        >
          <defs>
            <pattern
              id="arch-grid"
              width="24"
              height="24"
              patternUnits="userSpaceOnUse"
            >
              <path
                d="M 24 0 L 0 0 0 24"
                fill="none"
                stroke="#D9D7CF"
                strokeWidth="0.75"
              />
            </pattern>
          </defs>

          <rect width="480" height="360" fill="url(#arch-grid)" />

          {/* Dimension lines */}
          <line x1="56" y1="48" x2="424" y2="48" stroke="#747771" strokeWidth="1" />
          <line x1="56" y1="42" x2="56" y2="54" stroke="#747771" strokeWidth="1" />
          <line x1="424" y1="42" x2="424" y2="54" stroke="#747771" strokeWidth="1" />

          {/* Main elevation outline */}
          <rect
            x="72"
            y="84"
            width="336"
            height="216"
            fill="#FFFFFF"
            fillOpacity="0.65"
            stroke="#242724"
            strokeWidth="1.75"
          />

          {/* Ground slab */}
          <line x1="44" y1="300" x2="436" y2="300" stroke="#242724" strokeWidth="2" />
          <line x1="72" y1="286" x2="408" y2="286" stroke="#242724" strokeWidth="1" />

          {/* Structural bays */}
          <line x1="184" y1="84" x2="184" y2="286" stroke="#D9D7CF" strokeWidth="1.25" />
          <line x1="296" y1="84" x2="296" y2="286" stroke="#D9D7CF" strokeWidth="1.25" />
          <line x1="72" y1="186" x2="408" y2="186" stroke="#242724" strokeWidth="1.25" />

          {/* Openings */}
          <rect
            x="96"
            y="108"
            width="64"
            height="56"
            fill="none"
            stroke="#242724"
            strokeWidth="1.25"
          />
          <rect
            x="208"
            y="108"
            width="64"
            height="56"
            fill="none"
            stroke="#242724"
            strokeWidth="1.25"
          />
          <rect
            x="320"
            y="108"
            width="64"
            height="56"
            fill="none"
            stroke="#242724"
            strokeWidth="1.25"
          />

          {/* Ground level entrance & glazing */}
          <rect
            x="96"
            y="206"
            width="64"
            height="80"
            fill="none"
            stroke="#B94F32"
            strokeWidth="1.5"
          />
          <rect
            x="208"
            y="206"
            width="176"
            height="58"
            fill="none"
            stroke="#242724"
            strokeWidth="1.25"
          />

          {/* Thermal facade hatch accent */}
          <line
            x1="64"
            y1="84"
            x2="64"
            y2="300"
            stroke="#B94F32"
            strokeWidth="1.5"
            strokeDasharray="4 4"
          />
        </svg>
      </div>

      <figcaption className="flex flex-col gap-1 border-t border-stone-line pt-3 text-xs text-concrete sm:flex-row sm:items-center sm:justify-between">
        <span>Faza: Muraturë · Izolim · Finiturë</span>
        <span className="font-medium text-charcoal">
          Fotografi reale e kompanisë — për t&apos;u shtuar
        </span>
      </figcaption>
    </figure>
  );
}
