import {useState} from 'react';

interface ProgressionTierSpec {
  tier: number;
  code: string;
  title: string;
  defenseNote: string;
  summary: string;
  wallWidth: number;
  keepHeight: number;
  sideTowers: boolean;
  outerBastions: boolean;
  battlementRings: number;
}

const PROGRESSION_TIERS: readonly ProgressionTierSpec[] = [
  {
    tier: 1,
    code: '01',
    title: 'Tier 1 — Timber Outpost',
    defenseNote: 'Gate Oil Vat active',
    summary:
      'The initial watch perimeter. A modest frontier settlement defended by the central gate, the overhead oil vat, and a small frontline garrison.',
    wallWidth: 280,
    keepHeight: 54,
    sideTowers: false,
    outerBastions: false,
    battlementRings: 1,
  },
  {
    tier: 2,
    code: '02',
    title: 'Tier 2 — Stone Watch',
    defenseNote: 'First paired ballistas unlock',
    summary:
      'Fortifications move past the earliest stage as the first paired inner ballistas come online along the south parapet to assist the guard.',
    wallWidth: 320,
    keepHeight: 68,
    sideTowers: false,
    outerBastions: false,
    battlementRings: 1,
  },
  {
    tier: 3,
    code: '03',
    title: 'Tier 3 — Fortified Keep',
    defenseNote: 'Reinforced perimeter stage',
    summary:
      'An intermediate growth stage expanding the kingdom footprint, strengthening the gatehouse structure, and sustaining a larger garrison.',
    wallWidth: 368,
    keepHeight: 82,
    sideTowers: true,
    outerBastions: false,
    battlementRings: 2,
  },
  {
    tier: 4,
    code: '04',
    title: 'Tier 4 — Twin Bastion',
    defenseNote: 'Second paired ballistas unlock',
    summary:
      'The outer flank defense matures with the second paired bastion arbalests, creating full four-turret coverage across the south wall approach.',
    wallWidth: 416,
    keepHeight: 96,
    sideTowers: true,
    outerBastions: true,
    battlementRings: 2,
  },
  {
    tier: 5,
    code: '05',
    title: 'Tier 5 — Grand Citadel',
    defenseNote: 'Expanded citadel stage',
    summary:
      'A high-tier expansion stage broadening the walled grounds and reinforcing overall structural resilience against escalated raids.',
    wallWidth: 460,
    keepHeight: 112,
    sideTowers: true,
    outerBastions: true,
    battlementRings: 2,
  },
  {
    tier: 6,
    code: '06',
    title: 'Tier 6 — Royal Metropolis',
    defenseNote: 'Late-stage fortification',
    summary:
      'Near-peak autonomous development, supporting greater population density and stronger gate endurance through extended seasonal campaigns.',
    wallWidth: 500,
    keepHeight: 126,
    sideTowers: true,
    outerBastions: true,
    battlementRings: 3,
  },
  {
    tier: 7,
    code: '07',
    title: 'Tier 7 — Imperial Capital',
    defenseNote: 'Full seven-tier progression',
    summary:
      'The seventh and highest stage of fortress progression in Myrenthia, representing the full footprint and defensive maturity of the realm.',
    wallWidth: 536,
    keepHeight: 140,
    sideTowers: true,
    outerBastions: true,
    battlementRings: 3,
  },
] as const;

export function CastleProgressionShowcase() {
  const [selectedTier, setSelectedTier] = useState<number>(1);
  const current = PROGRESSION_TIERS[selectedTier - 1] ?? PROGRESSION_TIERS[0];

  const wallX = 320 - current.wallWidth / 2;
  const keepX = 276;
  const keepW = 88;
  const keepY = 200 - current.keepHeight;

  return (
    <div className="border-y border-[var(--color-border)] py-12 sm:py-16">
      <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="font-mono text-[11px] font-semibold tracking-[0.1em] text-[#9A6B12] uppercase">
            Progression / Tiers 01–07
          </p>
          <h2 className="mt-2 font-[var(--font-display)] text-[clamp(1.65rem,3vw,2.25rem)] font-bold leading-[1.12] tracking-[-0.025em] text-[var(--color-navy)] text-balance">
            The Fortress Evolves
          </h2>
          <p className="mt-2 max-w-[52ch] text-[15px] leading-[1.65] text-[var(--color-text-secondary)]">
            Seven tiers of castle development and defensive progression.
          </p>
        </div>

        {/* Seven selectable tier indicators */}
        <div
          className="flex flex-wrap items-center gap-1"
          role="tablist"
          aria-label="Select castle progression tier"
        >
          {PROGRESSION_TIERS.map((item) => {
            const active = item.tier === selectedTier;
            return (
              <button
                key={item.tier}
                type="button"
                role="tab"
                aria-selected={active}
                aria-label={`Tier ${item.tier}: ${item.title}`}
                onClick={() => setSelectedTier(item.tier)}
                className={`min-h-[42px] min-w-[42px] cursor-pointer border font-mono text-xs font-semibold tabular-nums transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-amber)] ${
                  active
                    ? 'border-[var(--color-navy)] bg-[var(--color-navy)] text-[var(--color-linen)]'
                    : 'border-[var(--color-border)] bg-[var(--color-surface)] text-[var(--color-navy)] hover:border-[var(--color-navy)]/55'
                }`}
              >
                {item.code}
              </button>
            );
          })}
        </div>
      </div>

      {/* Elevation SVG + Compact Description Panel */}
      <div className="mt-8 grid grid-cols-1 items-stretch border border-[var(--color-border-strong)] bg-[var(--color-surface)] lg:grid-cols-[minmax(0,1.45fr)_minmax(280px,1fr)]">
        {/* Lightweight Architectural Elevation SVG */}
        <div className="border-b border-[var(--color-border)] p-4 sm:p-6 lg:border-r lg:border-b-0">
          <svg
            viewBox="0 0 640 240"
            className="block h-auto w-full select-none"
            role="img"
            aria-label={`Architectural elevation schematic for Castle Tier ${current.tier}`}
          >
            <defs>
              <pattern
                id="myr-elev-grid"
                width="20"
                height="20"
                patternUnits="userSpaceOnUse"
              >
                <path
                  d="M 20 0 L 0 0 0 20"
                  fill="none"
                  stroke="rgba(20, 33, 61, 0.055)"
                  strokeWidth="0.7"
                />
              </pattern>
            </defs>
            <rect x="0" y="0" width="640" height="240" fill="#F7F4EE" />
            <rect x="0" y="0" width="640" height="240" fill="url(#myr-elev-grid)" />

            {/* Ground baseline */}
            <line x1="24" y1="200" x2="616" y2="200" stroke="#14213D" strokeWidth="1.6" />
            <line
              x1="24"
              y1="206"
              x2="616"
              y2="206"
              stroke="rgba(20, 33, 61, 0.2)"
              strokeWidth="0.9"
              strokeDasharray="4 4"
            />

            {/* Rear secondary spires at higher tiers */}
            {current.battlementRings >= 2 && (
              <g
                fill="#EFEAE0"
                stroke="#14213D"
                strokeWidth="1.2"
                className="transition-opacity duration-200"
              >
                <rect x="218" y={200 - Math.round(current.keepHeight * 0.72)} width="34" height={Math.round(current.keepHeight * 0.72)} />
                <polygon
                  points={`214,${200 - Math.round(current.keepHeight * 0.72)} 235,${200 - Math.round(current.keepHeight * 0.72) - 18} 256,${200 - Math.round(current.keepHeight * 0.72)}`}
                  fill="#E8E1D4"
                />
                <rect x="388" y={200 - Math.round(current.keepHeight * 0.72)} width="34" height={Math.round(current.keepHeight * 0.72)} />
                <polygon
                  points={`384,${200 - Math.round(current.keepHeight * 0.72)} 405,${200 - Math.round(current.keepHeight * 0.72) - 18} 426,${200 - Math.round(current.keepHeight * 0.72)}`}
                  fill="#E8E1D4"
                />
              </g>
            )}

            {/* Central Keep silhouette */}
            <g className="transition-opacity duration-200">
              <rect
                x={keepX}
                y={keepY}
                width={keepW}
                height={current.keepHeight}
                fill="#ECE6DA"
                stroke="#14213D"
                strokeWidth="1.6"
              />
              {/* Keep pitched cap / crown */}
              <polygon
                points={`${keepX - 6},${keepY} 320,${keepY - (current.battlementRings >= 3 ? 30 : 20)} ${keepX + keepW + 6},${keepY}`}
                fill={current.tier >= 5 ? 'rgba(255, 176, 32, 0.24)' : '#E4DCD0'}
                stroke="#14213D"
                strokeWidth="1.5"
              />
              {/* Standard pennant */}
              <line
                x1="320"
                y1={keepY - (current.battlementRings >= 3 ? 30 : 20)}
                x2="320"
                y2={keepY - (current.battlementRings >= 3 ? 48 : 36)}
                stroke="#14213D"
                strokeWidth="1.2"
              />
              <polygon
                points={`320,${keepY - (current.battlementRings >= 3 ? 48 : 36)} 338,${keepY - (current.battlementRings >= 3 ? 43 : 31)} 320,${keepY - (current.battlementRings >= 3 ? 38 : 26)}`}
                fill="#FFB020"
                stroke="#14213D"
                strokeWidth="0.9"
              />
            </g>

            {/* Front Curtain Wall */}
            <rect
              x={wallX}
              y="150"
              width={current.wallWidth}
              height="50"
              fill="#F1ECE3"
              stroke="#14213D"
              strokeWidth="1.6"
            />
            {/* Wall crenellations */}
            {Array.from({length: Math.max(6, Math.floor(current.wallWidth / 28))}).map((_, idx, arr) => {
              const step = current.wallWidth / arr.length;
              const mx = wallX + idx * step + step * 0.25;
              return (
                <rect
                  key={idx}
                  x={mx}
                  y="142"
                  width={step * 0.5}
                  height="8"
                  fill="#F1ECE3"
                  stroke="#14213D"
                  strokeWidth="1.2"
                />
              );
            })}

            {/* Central Gatehouse & Oil Vat indicator (Tier 1+) */}
            <rect
              x="294"
              y="158"
              width="52"
              height="42"
              fill="#E6DFD3"
              stroke="#14213D"
              strokeWidth="1.5"
            />
            <path
              d="M 308 200 L 308 180 A 12 12 0 0 1 332 180 L 332 200"
              fill="#14213D"
              opacity="0.88"
            />
            <rect x="313" y="160" width="14" height="5" fill="#FFB020" stroke="#14213D" strokeWidth="0.9" />

            {/* Tier 2+ Inner Ballista pair markers */}
            {current.tier >= 2 && (
              <g>
                <circle cx="240" cy="144" r="5" fill="#FFB020" stroke="#14213D" strokeWidth="1.2" />
                <circle cx="400" cy="144" r="5" fill="#FFB020" stroke="#14213D" strokeWidth="1.2" />
              </g>
            )}

            {/* Tier 3+ Flanking Curtain Towers */}
            {current.sideTowers && (
              <g fill="#E8E1D4" stroke="#14213D" strokeWidth="1.5">
                <rect x={wallX - 18} y="128" width="26" height="72" />
                <rect x={wallX + current.wallWidth - 8} y="128" width="26" height="72" />
              </g>
            )}

            {/* Tier 4+ Outer Bastion Arbalest markers */}
            {current.outerBastions && (
              <g>
                <circle cx={wallX + 46} cy="144" r="5" fill="#FFB020" stroke="#14213D" strokeWidth="1.2" />
                <circle cx={wallX + current.wallWidth - 46} cy="144" r="5" fill="#FFB020" stroke="#14213D" strokeWidth="1.2" />
              </g>
            )}

            {/* Footprint width dimension */}
            <line x1={wallX} y1="222" x2={wallX + current.wallWidth} y2="222" stroke="rgba(20, 33, 61, 0.35)" strokeWidth="0.9" />
            <line x1={wallX} y1="216" x2={wallX} y2="228" stroke="rgba(20, 33, 61, 0.45)" strokeWidth="0.9" />
            <line x1={wallX + current.wallWidth} y1="216" x2={wallX + current.wallWidth} y2="228" stroke="rgba(20, 33, 61, 0.45)" strokeWidth="0.9" />
            <text
              x="320"
              y="235"
              textAnchor="middle"
              fill="rgba(20, 33, 61, 0.58)"
              fontSize="9"
              fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
              letterSpacing="0.8"
            >
              SCHEMATIC ELEVATION · TIER {current.code} OF 07
            </text>
          </svg>
        </div>

        {/* Compact Tier Information Panel */}
        <div
          className="flex flex-col justify-between p-5 sm:p-6"
          role="tabpanel"
          aria-live="polite"
        >
          <div>
            <div className="flex items-center justify-between gap-3">
              <span className="font-mono text-xs font-semibold tracking-[0.06em] text-[#8F630E] tabular-nums">
                TIER {current.code} / 07
              </span>
              <span className="text-[11px] font-medium text-[var(--color-text-muted)]">
                {current.defenseNote}
              </span>
            </div>

            <h3 className="mt-3 font-[var(--font-display)] text-[1.2rem] font-bold leading-snug tracking-[-0.02em] text-[var(--color-navy)]">
              {current.title}
            </h3>

            <p className="mt-3 text-[14.5px] leading-[1.7] text-[var(--color-text-secondary)]">
              {current.summary}
            </p>
          </div>

          <div className="mt-6 border-t border-[var(--color-border)] pt-4">
            <p className="font-mono text-[10px] font-semibold tracking-[0.08em] text-[var(--color-text-muted)] uppercase">
              Active South Wall Defenses
            </p>
            <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-[var(--color-navy)]">
              <span>Gate Oil Vat (T1)</span>
              <span className={current.tier >= 2 ? 'font-semibold' : 'text-[var(--color-text-muted)] line-through decoration-[var(--color-border-strong)]'}>
                Inner Ballistas (T2)
              </span>
              <span className={current.tier >= 4 ? 'font-semibold' : 'text-[var(--color-text-muted)] line-through decoration-[var(--color-border-strong)]'}>
                Bastion Arbalests (T4)
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
