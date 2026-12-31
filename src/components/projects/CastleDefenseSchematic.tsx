import {useState} from 'react';
import type {KeyboardEvent} from 'react';

export type DefenseElementId =
  | 'gate'
  | 'oil-vat'
  | 'west-inner'
  | 'east-inner'
  | 'west-outer'
  | 'east-outer'
  | 'wall'
  | 'guard';

interface DefenseElementSpec {
  id: DefenseElementId;
  shortLabel: string;
  name: string;
  tierLabel: string;
  role: string;
  description: string;
  coordsLabel: string;
}

const DEFENSE_ELEMENTS: readonly DefenseElementSpec[] = [
  {
    id: 'gate',
    shortLabel: 'Gate',
    name: 'Central Castle Gate',
    tierLabel: 'Tier 1',
    role: 'Primary choke point',
    description:
      'The main southern entry road. Ground raiders and heavy siege units press here first, making gate integrity the core fail condition of every watch.',
    coordsLabel: 'South Axis · Center',
  },
  {
    id: 'oil-vat',
    shortLabel: 'Oil Vat',
    name: 'Gate Oil Vat',
    tierLabel: 'Unlocks Tier 1',
    role: 'Thermal breach deterrent',
    description:
      'Mounted directly above the central gate. Pours boiling oil over climbing and breaching raiders on a shared cooldown, auto-triggering under threat or on demand.',
    coordsLabel: 'Gatehouse · Above Arch',
  },
  {
    id: 'west-inner',
    shortLabel: 'W. Ballista I',
    name: 'West Inner Ballista',
    tierLabel: 'Unlocks Tier 2',
    role: 'Autonomous wall defense',
    description:
      'First paired west-side turret on the inner parapet. Acquires approaching fliers, ranged raiders, and wall climbers automatically without manual aiming.',
    coordsLabel: 'West Parapet · Inner Slot',
  },
  {
    id: 'east-inner',
    shortLabel: 'E. Ballista I',
    name: 'East Inner Ballista',
    tierLabel: 'Unlocks Tier 2',
    role: 'Autonomous wall defense',
    description:
      'First paired east-side turret balancing the central gate flank. Fires bolts autonomously with built-in magazine reload cycles.',
    coordsLabel: 'East Parapet · Inner Slot',
  },
  {
    id: 'west-outer',
    shortLabel: 'W. Ballista II',
    name: 'West Bastion Arbalest',
    tierLabel: 'Unlocks Tier 4',
    role: 'Heavy-target turret',
    description:
      'Second paired west-side turret positioned toward the outer flank. Prioritizes armored brutes, hulkers, bosses, and aerial threats.',
    coordsLabel: 'West Bastion · Outer Slot',
  },
  {
    id: 'east-outer',
    shortLabel: 'E. Ballista II',
    name: 'East Bastion Arbalest',
    tierLabel: 'Unlocks Tier 4',
    role: 'Heavy-target turret',
    description:
      'Second paired east-side turret completing the four-turret south wall line. Extends crossfire coverage across the outer approach.',
    coordsLabel: 'East Bastion · Outer Slot',
  },
  {
    id: 'wall',
    shortLabel: 'Castle Wall',
    name: 'South Curtain Wall',
    tierLabel: 'Tier 1–7',
    role: 'Elevated battlement line',
    description:
      'The stone perimeter walkway separating the growing town behind from the valley approach ahead. Expands outward as the castle advances through seven tiers.',
    coordsLabel: 'South Perimeter',
  },
  {
    id: 'guard',
    shortLabel: 'Guard Post',
    name: 'Player Guard Position',
    tierLabel: 'Active Role',
    role: 'Frontline marksman',
    description:
      'Your watch station atop the south battlements overlooking the gate road. From here you aim ranged weapons, target heavy weakpoints, and support automated defenses.',
    coordsLabel: 'Battlement · Gate Overlook',
  },
] as const;

const ELEMENT_BY_ID: Record<DefenseElementId, DefenseElementSpec> = DEFENSE_ELEMENTS.reduce(
  (acc, item) => {
    acc[item.id] = item;
    return acc;
  },
  {} as Record<DefenseElementId, DefenseElementSpec>,
);

export function CastleDefenseSchematic() {
  const [selectedId, setSelectedId] = useState<DefenseElementId>('oil-vat');
  const active = ELEMENT_BY_ID[selectedId];

  const handleSvgKeyDown = (id: DefenseElementId) => (e: KeyboardEvent<SVGGElement>) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      setSelectedId(id);
    }
  };

  const isSelected = (id: DefenseElementId) => selectedId === id;

  return (
    <div className="projects-schematic-frame border border-[var(--color-border-strong)] bg-[var(--color-surface)]">
      {/* Schematic Heading Strip */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--color-border)] px-4 py-3 sm:px-5">
        <div className="flex items-center gap-2.5">
          <span aria-hidden="true" className="h-[2px] w-3.5 bg-[var(--color-amber)]" />
          <p className="font-mono text-[10.5px] font-semibold tracking-[0.1em] text-[var(--color-navy)] uppercase">
            Defensive Systems / Schematic View
          </p>
        </div>
        <span className="font-mono text-[10.5px] text-[var(--color-text-muted)] tabular-nums">
          South Wall Plan
        </span>
      </div>

      {/* Architectural SVG Plan */}
      <div className="projects-schematic-canvas relative border-b border-[var(--color-border)] p-3 sm:p-5">
        <svg
          viewBox="0 0 600 320"
          className="block h-auto w-full select-none"
          role="group"
          aria-label="Interactive top-down schematic of Myrenthia's south castle wall defenses"
        >
          <defs>
            <pattern
              id="myr-plan-grid"
              width="24"
              height="24"
              patternUnits="userSpaceOnUse"
            >
              <path
                d="M 24 0 L 0 0 0 24"
                fill="none"
                stroke="rgba(20, 33, 61, 0.065)"
                strokeWidth="0.75"
              />
            </pattern>
          </defs>

          {/* Paper background with fine drafting grid */}
          <rect x="0" y="0" width="600" height="320" fill="#F7F4EE" />
          <rect x="0" y="0" width="600" height="320" fill="url(#myr-plan-grid)" />

          {/* Faint architectural registration marks */}
          <g stroke="rgba(20, 33, 61, 0.22)" strokeWidth="0.9">
            <line x1="12" y1="12" x2="24" y2="12" />
            <line x1="12" y1="12" x2="12" y2="24" />
            <line x1="588" y1="12" x2="576" y2="12" />
            <line x1="588" y1="12" x2="588" y2="24" />
            <line x1="12" y1="308" x2="24" y2="308" />
            <line x1="12" y1="308" x2="12" y2="296" />
            <line x1="588" y1="308" x2="576" y2="308" />
            <line x1="588" y1="308" x2="588" y2="296" />
          </g>

          {/* Faint interior town direction label & approach road */}
          <text
            x="300"
            y="34"
            textAnchor="middle"
            fill="rgba(20, 33, 61, 0.45)"
            fontSize="9.5"
            fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
            letterSpacing="1.6"
          >
            TOWN &amp; KEEP INTERIOR (NORTH)
          </text>

          {/* Approach road leading south */}
          <path
            d="M 262 178 L 262 302 M 338 178 L 338 302"
            stroke="rgba(20, 33, 61, 0.22)"
            strokeWidth="1"
            strokeDasharray="4 4"
            fill="none"
          />
          <text
            x="300"
            y="296"
            textAnchor="middle"
            fill="rgba(20, 33, 61, 0.48)"
            fontSize="9.5"
            fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
            letterSpacing="1.4"
          >
            APPROACH ROAD / ENEMY ADVANCE (SOUTH)
          </text>

          {/* Subtle firing arc guides (dashed technical lines) */}
          <g fill="none" stroke="rgba(20, 33, 61, 0.14)" strokeWidth="0.9" strokeDasharray="3 4">
            <path d="M 74 202 A 76 76 0 0 0 184 228" />
            <path d="M 150 202 A 84 84 0 0 0 282 222" />
            <path d="M 450 202 A 84 84 0 0 1 318 222" />
            <path d="M 526 202 A 76 76 0 0 1 416 228" />
          </g>

          {/* CASTLE WALL (Main structural body) */}
          <g
            role="button"
            tabIndex={0}
            aria-label="Castle Wall — Tier 1 to 7"
            aria-pressed={isSelected('wall')}
            onClick={() => setSelectedId('wall')}
            onKeyDown={handleSvgKeyDown('wall')}
            className="projects-schematic-node cursor-pointer focus:outline-none"
          >
            {/* Outer parapet body */}
            <rect
              x="44"
              y="128"
              width="512"
              height="48"
              fill={isSelected('wall') ? 'rgba(255, 176, 32, 0.2)' : '#EFEAE0'}
              stroke={isSelected('wall') ? '#9A6B12' : '#14213D'}
              strokeWidth={isSelected('wall') ? 2 : 1.5}
            />
            {/* Inner battlement line */}
            <line
              x1="44"
              y1="142"
              x2="556"
              y2="142"
              stroke="rgba(20, 33, 61, 0.35)"
              strokeWidth="0.9"
              strokeDasharray="6 4"
            />
            {/* West & East Bastion corner towers */}
            <rect
              x="28"
              y="118"
              width="32"
              height="68"
              fill={isSelected('wall') ? 'rgba(255, 176, 32, 0.22)' : '#E8E1D4'}
              stroke={isSelected('wall') ? '#9A6B12' : '#14213D'}
              strokeWidth={isSelected('wall') ? 2 : 1.5}
            />
            <rect
              x="540"
              y="118"
              width="32"
              height="68"
              fill={isSelected('wall') ? 'rgba(255, 176, 32, 0.22)' : '#E8E1D4'}
              stroke={isSelected('wall') ? '#9A6B12' : '#14213D'}
              strokeWidth={isSelected('wall') ? 2 : 1.5}
            />
            {/* Battlement merlon ticks along south edge */}
            {[84, 124, 164, 204, 240, 360, 396, 436, 476, 516].map((x) => (
              <rect
                key={x}
                x={x - 6}
                y="170"
                width="12"
                height="6"
                fill="#14213D"
                opacity="0.72"
              />
            ))}
            {/* Dimension line */}
            <line x1="28" y1="62" x2="572" y2="62" stroke="rgba(20, 33, 61, 0.28)" strokeWidth="0.8" />
            <line x1="28" y1="57" x2="28" y2="67" stroke="rgba(20, 33, 61, 0.35)" strokeWidth="0.9" />
            <line x1="572" y1="57" x2="572" y2="67" stroke="rgba(20, 33, 61, 0.35)" strokeWidth="0.9" />
            <rect x="242" y="54" width="116" height="16" fill="#F7F4EE" />
            <text
              x="300"
              y="65"
              textAnchor="middle"
              fill={isSelected('wall') ? '#8F630E' : '#14213D'}
              fontSize="9"
              fontWeight="600"
              fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
              letterSpacing="0.8"
            >
              CASTLE WALL
            </text>
          </g>

          {/* CENTRAL CASTLE GATE */}
          <g
            role="button"
            tabIndex={0}
            aria-label="Central Castle Gate — Tier 1"
            aria-pressed={isSelected('gate')}
            onClick={() => setSelectedId('gate')}
            onKeyDown={handleSvgKeyDown('gate')}
            className="projects-schematic-node cursor-pointer focus:outline-none"
          >
            {/* Gatehouse stone frame */}
            <rect
              x="256"
              y="122"
              width="88"
              height="60"
              fill={isSelected('gate') ? 'rgba(255, 176, 32, 0.24)' : '#F1ECE3'}
              stroke={isSelected('gate') ? '#9A6B12' : '#14213D'}
              strokeWidth={isSelected('gate') ? 2.2 : 1.75}
            />
            {/* Double oak gate doors */}
            <line x1="264" y1="176" x2="336" y2="176" stroke="#14213D" strokeWidth="3" />
            <line x1="300" y1="168" x2="300" y2="184" stroke="#14213D" strokeWidth="1.2" />
            {/* Connector line to label */}
            <line
              x1="300"
              y1="184"
              x2="300"
              y2="246"
              stroke={isSelected('gate') ? '#9A6B12' : 'rgba(20, 33, 61, 0.45)'}
              strokeWidth="1"
            />
            <circle
              cx="300"
              cy="184"
              r="3"
              fill={isSelected('gate') ? '#FFB020' : '#14213D'}
            />
            <rect
              x="248"
              y="246"
              width="104"
              height="24"
              fill={isSelected('gate') ? '#14213D' : '#F7F4EE'}
              stroke={isSelected('gate') ? '#14213D' : 'rgba(20, 33, 61, 0.45)'}
              strokeWidth="1"
            />
            <text
              x="300"
              y="261"
              textAnchor="middle"
              fill={isSelected('gate') ? '#F7F4EE' : '#14213D'}
              fontSize="9.5"
              fontWeight="600"
              fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
            >
              CENTRAL GATE
            </text>
          </g>

          {/* GATE OIL VAT (Tier 1) */}
          <g
            role="button"
            tabIndex={0}
            aria-label="Gate Oil Vat — Unlocks Tier 1"
            aria-pressed={isSelected('oil-vat')}
            onClick={() => setSelectedId('oil-vat')}
            onKeyDown={handleSvgKeyDown('oil-vat')}
            className="projects-schematic-node cursor-pointer focus:outline-none"
          >
            {/* Oil pour drop zone hatching */}
            <rect
              x="266"
              y="182"
              width="68"
              height="18"
              fill={isSelected('oil-vat') ? 'rgba(255, 176, 32, 0.28)' : 'rgba(255, 176, 32, 0.12)'}
              stroke={isSelected('oil-vat') ? '#9A6B12' : 'rgba(154, 107, 18, 0.6)'}
              strokeWidth="1"
              strokeDasharray="3 2"
            />
            {/* Vat housing */}
            <rect
              x="284"
              y="153"
              width="32"
              height="18"
              rx="2"
              fill={isSelected('oil-vat') ? '#FFB020' : '#F7F4EE'}
              stroke="#14213D"
              strokeWidth={isSelected('oil-vat') ? 2 : 1.5}
            />
            <circle cx="300" cy="162" r="4" fill="#14213D" />
            {/* Leader line upward-right */}
            <polyline
              points="316,158 360,158 378,94 402,94"
              fill="none"
              stroke={isSelected('oil-vat') ? '#9A6B12' : 'rgba(20, 33, 61, 0.45)'}
              strokeWidth="1"
            />
            <rect
              x="402"
              y="82"
              width="124"
              height="24"
              fill={isSelected('oil-vat') ? '#14213D' : '#F7F4EE'}
              stroke={isSelected('oil-vat') ? '#14213D' : 'rgba(20, 33, 61, 0.45)'}
              strokeWidth="1"
            />
            <text
              x="464"
              y="97"
              textAnchor="middle"
              fill={isSelected('oil-vat') ? '#F7F4EE' : '#14213D'}
              fontSize="9"
              fontWeight="600"
              fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
            >
              OIL VAT · TIER 1
            </text>
          </g>

          {/* PLAYER GUARD POSITION */}
          <g
            role="button"
            tabIndex={0}
            aria-label="Guard Position — Active Player Post"
            aria-pressed={isSelected('guard')}
            onClick={() => setSelectedId('guard')}
            onKeyDown={handleSvgKeyDown('guard')}
            className="projects-schematic-node cursor-pointer focus:outline-none"
          >
            {/* Guard stance ring */}
            <circle
              cx="300"
              cy="137"
              r="11"
              fill={isSelected('guard') ? '#FFB020' : '#14213D'}
              stroke="#14213D"
              strokeWidth="1.5"
            />
            <circle
              cx="300"
              cy="137"
              r="3.5"
              fill={isSelected('guard') ? '#14213D' : '#FFB020'}
            />
            {/* Leader line upward-left */}
            <polyline
              points="289,137 232,137 214,94 196,94"
              fill="none"
              stroke={isSelected('guard') ? '#9A6B12' : 'rgba(20, 33, 61, 0.45)'}
              strokeWidth="1"
            />
            <rect
              x="74"
              y="82"
              width="122"
              height="24"
              fill={isSelected('guard') ? '#14213D' : '#F7F4EE'}
              stroke={isSelected('guard') ? '#14213D' : 'rgba(20, 33, 61, 0.45)'}
              strokeWidth="1"
            />
            <text
              x="135"
              y="97"
              textAnchor="middle"
              fill={isSelected('guard') ? '#F7F4EE' : '#14213D'}
              fontSize="9"
              fontWeight="600"
              fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
            >
              GUARD POSITION
            </text>
          </g>

          {/* PAIRED BALLISTAS (helper markup repeated cleanly for exact architectural symmetry) */}
          {(
            [
              {id: 'west-outer', cx: 92, labelX: 74, labelY: 222, label: 'W. II · T4', alignRight: false},
              {id: 'west-inner', cx: 176, labelX: 176, labelY: 222, label: 'W. I · T2', alignRight: false},
              {id: 'east-inner', cx: 424, labelX: 424, labelY: 222, label: 'E. I · T2', alignRight: true},
              {id: 'east-outer', cx: 508, labelX: 526, labelY: 222, label: 'E. II · T4', alignRight: true},
            ] as const
          ).map((turret) => {
            const activeTurret = isSelected(turret.id);
            const isTier4 = turret.id === 'west-outer' || turret.id === 'east-outer';
            return (
              <g
                key={turret.id}
                role="button"
                tabIndex={0}
                aria-label={`${ELEMENT_BY_ID[turret.id].name} — ${ELEMENT_BY_ID[turret.id].tierLabel}`}
                aria-pressed={activeTurret}
                onClick={() => setSelectedId(turret.id)}
                onKeyDown={handleSvgKeyDown(turret.id)}
                className="projects-schematic-node cursor-pointer focus:outline-none"
              >
                {/* Selection ring */}
                {activeTurret && (
                  <circle
                    cx={turret.cx}
                    cy={152}
                    r="18"
                    fill="rgba(255, 176, 32, 0.22)"
                    stroke="#9A6B12"
                    strokeWidth="1.2"
                    strokeDasharray="3 2"
                  />
                )}
                {/* Turret mount base */}
                <circle
                  cx={turret.cx}
                  cy={152}
                  r="11"
                  fill={activeTurret ? '#FFB020' : '#F7F4EE'}
                  stroke="#14213D"
                  strokeWidth={activeTurret ? 2 : 1.5}
                />
                {/* Crossbow arms & bolt arrow facing south */}
                <line x1={turret.cx - 8} y1="154" x2={turret.cx + 8} y2="154" stroke="#14213D" strokeWidth="1.6" />
                <line x1={turret.cx} y1="145" x2={turret.cx} y2="164" stroke="#14213D" strokeWidth="1.6" />
                <polygon
                  points={`${turret.cx},168 ${turret.cx - 3.5},161 ${turret.cx + 3.5},161`}
                  fill="#14213D"
                />

                {/* Leader line to label */}
                <line
                  x1={turret.cx}
                  y1="169"
                  x2={turret.labelX}
                  y2={turret.labelY}
                  stroke={activeTurret ? '#9A6B12' : 'rgba(20, 33, 61, 0.4)'}
                  strokeWidth="1"
                />
                <rect
                  x={turret.labelX - 36}
                  y={turret.labelY}
                  width="72"
                  height="22"
                  fill={activeTurret ? '#14213D' : '#F7F4EE'}
                  stroke={
                    activeTurret
                      ? '#14213D'
                      : isTier4
                        ? 'rgba(20, 33, 61, 0.35)'
                        : 'rgba(20, 33, 61, 0.52)'
                  }
                  strokeDasharray={isTier4 && !activeTurret ? '3 2' : undefined}
                  strokeWidth="1"
                />
                <text
                  x={turret.labelX}
                  y={turret.labelY + 14}
                  textAnchor="middle"
                  fill={activeTurret ? '#F7F4EE' : '#14213D'}
                  fontSize="8.8"
                  fontWeight="600"
                  fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
                >
                  {turret.label}
                </text>
              </g>
            );
          })}
        </svg>
      </div>

      {/* Touch-friendly quick selector strip */}
      <div
        className="flex flex-wrap gap-1.5 border-b border-[var(--color-border)] bg-[var(--color-linen)]/60 px-3 py-2.5 sm:px-5"
        role="tablist"
        aria-label="Select defensive system"
      >
        {DEFENSE_ELEMENTS.map((item) => {
          const activeItem = item.id === selectedId;
          return (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={activeItem}
              onClick={() => setSelectedId(item.id)}
              className={`min-h-[36px] cursor-pointer whitespace-nowrap border px-2.5 py-1 text-[11px] font-medium transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-amber)] ${
                activeItem
                  ? 'border-[var(--color-navy)] bg-[var(--color-navy)] text-[var(--color-linen)]'
                  : 'border-[var(--color-border)] bg-[var(--color-surface)] text-[var(--color-navy)] hover:border-[var(--color-navy)]/50'
              }`}
            >
              {item.shortLabel}
            </button>
          );
        })}
      </div>

      {/* Compact Information Readout Panel */}
      <div
        className="px-4 py-4 sm:px-5 sm:py-4.5"
        role="tabpanel"
        aria-live="polite"
      >
        <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
          <h3 className="font-[var(--font-display)] text-[1rem] font-bold tracking-[-0.015em] text-[var(--color-navy)]">
            {active.name}
          </h3>
          <span className="font-mono text-[11px] font-semibold text-[#8F630E] tabular-nums">
            {active.tierLabel}
          </span>
        </div>
        <p className="mt-1 text-xs font-medium text-[var(--color-text-muted)]">
          {active.role} · {active.coordsLabel}
        </p>
        <p className="mt-2.5 text-[13.5px] leading-[1.65] text-[var(--color-text-secondary)]">
          {active.description}
        </p>
      </div>
    </div>
  );
}
