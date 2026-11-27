import {memo, useEffect, useState} from 'react';
import {
  ArrowRight,
  ArrowUpRight,
  ChevronDown,
  ChevronUp,
  Crosshair,
  Eye,
  Flame,
  Focus,
  Globe,
  Layers,
  Loader2,
  Orbit,
  Plus,
  Rocket,
  Thermometer,
  Trash2,
  X,
  Zap,
} from 'lucide-react';
import {
  formatSci,
  M_EARTH_KG,
  SUN_MASS,
  type BodyKind,
  type BodyPhysicsMetrics,
  type GravitationalInteractionInfo,
} from './solarPhysics';
import {
  detectMobileLandscape,
  detectMobileSpaceLayout,
} from './threeSpaceHelpers';
import {spaceAudio} from './spaceAudio';

export interface PlanetInspectorData {
  id: string;
  name: string;
  kind: BodyKind;
  color: string;
  massEarth: number;
  baseMassEarth: number;
  radiusKm: number;
  baseRadiusKm: number;
  temperatureC: number;
  baseTemperatureC: number;
  rotationRate: number;
  orbitSpeedFactor: number;
  massMultiplier: number;
  hasRings: boolean;
  hasCutaway: boolean;
  rotationPeriodLabel: string;
  isSurfaceView: boolean;
  metrics: BodyPhysicsMetrics;
  blackHoleMeta?: {
    massSolarLabel: string;
    schwarzschildLabel: string;
    distanceEarthLabel?: string;
    description?: string;
  };
  gravInteraction?: GravitationalInteractionInfo | null;
  crackPct?: number;
  slicePct?: number;
  holeCount?: number;
  damagedRegions?: string[];
  damageSummaryText?: string;
}

export interface ActionDeltaSummary {
  actionLabel: string;
  changes: Array<{label: string; before: string; after: string}>;
  note?: string;
}

interface PlanetInspectorPanelProps {
  data: PlanetInspectorData;
  onClose: () => void;
  onFocusCamera: () => void;
  onToggleSurfaceView: () => void;
  onAddMoon: () => void;
  onChangeMassEarth: (newMassEarth: number) => void;
  onChangeRadiusKm: (newRadiusKm: number) => void;
  onChangeTemperature: (newTempC: number) => void;
  onChangeRotationRate: (newRate: number) => void;
  onApplyOrbitVelocityScale: (factor: number) => void;
  onToggleRings: () => void;
  onExplodeThisPlanet: () => void;
  onDeleteBody: () => void;
  actionSummary?: ActionDeltaSummary | null;
  onDismissActionSummary?: () => void;
  onQuickAction?: (
    action: 'laser' | 'force' | 'rocket' | 'meteor' | 'planet_impact',
  ) => void;
  isMobileLayout?: boolean;
  isMobileLandscapeLayout?: boolean;
  bottomDockMode?: 'none' | 'collapsed' | 'expanded';
  onCollapsedChange?: (collapsed: boolean) => void;
  isTextureLoading?: boolean;
  isFollowingCamera?: boolean;
  onUnfollowCamera?: () => void;
}

type InspectorTab = 'overview' | 'orbit' | 'surface' | 'actions';

function formatScientificSuperscript(text: string): string {
  const supMap: Record<string, string> = {
    '-': '⁻',
    '0': '⁰',
    '1': '¹',
    '2': '²',
    '3': '³',
    '4': '⁴',
    '5': '⁵',
    '6': '⁶',
    '7': '⁷',
    '8': '⁸',
    '9': '⁹',
  };
  return text.replace(/10\^(-?\d+)/g, (_, exp: string) => {
    const sup = exp
      .split('')
      .map((ch) => supMap[ch] ?? ch)
      .join('');
    return `10${sup}`;
  });
}

function getPreviewGradient(baseColor: string, tempC: number, baseTempC: number): string {
  if (tempC >= 220) {
    return 'radial-gradient(circle at 32% 30%, #fef08a, #f97316 42%, #b91c1c 80%, #450a0a)';
  }
  if (tempC <= -90 && tempC < baseTempC - 25) {
    return 'radial-gradient(circle at 32% 30%, #f0f9ff, #7dd3fc 48%, #0284c7 84%, #0c4a6e)';
  }
  return `radial-gradient(circle at 32% 30%, #ffffff55, ${baseColor} 52%, #090d1a 96%)`;
}

export const PlanetInspectorPanel = memo(function PlanetInspectorPanel({
  data,
  onClose,
  onFocusCamera,
  onToggleSurfaceView,
  onAddMoon,
  onChangeMassEarth,
  onChangeRadiusKm,
  onChangeTemperature,
  onChangeRotationRate,
  onApplyOrbitVelocityScale,
  onToggleRings,
  onExplodeThisPlanet,
  onDeleteBody,
  actionSummary,
  onDismissActionSummary,
  onQuickAction,
  isMobileLayout,
  isMobileLandscapeLayout,
  bottomDockMode = 'none',
  onCollapsedChange,
  isTextureLoading = false,
  isFollowingCamera = false,
  onUnfollowCamera,
}: PlanetInspectorPanelProps) {
  const [activeTab, setActiveTab] = useState<InspectorTab>('overview');
  const [collapsed, setCollapsed] = useState(false);
  const [autoMobile, setAutoMobile] = useState<boolean>(() => detectMobileSpaceLayout());
  const [autoMobileLandscape, setAutoMobileLandscape] = useState<boolean>(() =>
    detectMobileLandscape(),
  );

  useEffect(() => {
    if (isMobileLayout !== undefined && isMobileLandscapeLayout !== undefined) return;
    const onResize = () => {
      if (isMobileLayout === undefined) setAutoMobile(detectMobileSpaceLayout());
      if (isMobileLandscapeLayout === undefined) {
        setAutoMobileLandscape(detectMobileLandscape());
      }
    };
    window.addEventListener('resize', onResize);
    window.addEventListener('orientationchange', onResize);
    return () => {
      window.removeEventListener('resize', onResize);
      window.removeEventListener('orientationchange', onResize);
    };
  }, [isMobileLayout, isMobileLandscapeLayout]);

  useEffect(() => {
    setCollapsed(false);
    onCollapsedChange?.(false);
  }, [data.id, onCollapsedChange]);

  const isMobile = isMobileLayout ?? autoMobile;
  const isMobileLandscape = isMobileLandscapeLayout ?? autoMobileLandscape;

  const toggleCollapsed = () => {
    setCollapsed((prev) => {
      const next = !prev;
      spaceAudio.playTogglePanel(!next);
      onCollapsedChange?.(next);
      return next;
    });
  };

  const isSun = data.kind === 'sun';
  const isBlackHole = data.kind === 'blackhole';
  const isRocket = data.kind === 'rocket';
  const {metrics} = data;

  const massKg = data.massEarth * M_EARTH_KG;
  const massDisplay = isRocket
    ? '420 ton'
    : isBlackHole && data.blackHoleMeta?.massSolarLabel
      ? data.blackHoleMeta.massSolarLabel
      : isSun || data.massEarth >= 50000
        ? `${(data.massEarth / SUN_MASS).toFixed(3)} M☉`
        : `${data.massEarth >= 10 ? data.massEarth.toFixed(1) : data.massEarth.toFixed(3)} M⊕`;

  const showCutawayDiagram =
    data.hasCutaway ||
    (!isSun && !isBlackHole && !isRocket && data.massEarth <= 12);

  const portraitBottomClass =
    bottomDockMode === 'expanded'
      ? 'bottom-[54px]'
      : bottomDockMode === 'collapsed'
        ? 'bottom-[46px]'
        : 'bottom-[max(0.5rem,env(safe-area-inset-bottom))]';
  const portraitMaxHClass =
    bottomDockMode === 'expanded' ? 'max-h-[38dvh]' : 'max-h-[42dvh]';

  const mobilePanelClass = isMobileLandscape
    ? collapsed
      ? 'pointer-events-auto fixed top-12 right-2 z-[60] flex w-[min(42vw,310px)] flex-col overflow-hidden rounded-2xl border border-white/20 bg-[#09152b]/96 text-white shadow-2xl backdrop-blur-md'
      : `pointer-events-auto fixed top-12 right-2 ${
          bottomDockMode === 'expanded' ? 'bottom-[54px]' : 'bottom-2'
        } z-[60] flex w-[min(42vw,330px)] flex-col overflow-hidden rounded-2xl border border-white/20 bg-[#09152b]/96 text-white shadow-2xl backdrop-blur-md`
    : collapsed
      ? `pointer-events-auto fixed inset-x-2 ${portraitBottomClass} z-[60] mx-auto flex max-w-[360px] flex-col overflow-hidden rounded-2xl border border-white/20 bg-[#09152b]/96 text-white shadow-2xl backdrop-blur-md`
      : `pointer-events-auto fixed inset-x-2 ${portraitBottomClass} ${portraitMaxHClass} z-[60] flex flex-col overflow-hidden rounded-2xl border border-white/20 bg-[#09152b]/96 text-white shadow-2xl backdrop-blur-md`;

  return (
    <aside
      aria-label={`Properties ${data.name}`}
      className={
        isMobile
          ? mobilePanelClass
          : 'pointer-events-auto fixed top-16 right-2 z-30 flex w-[292px] flex-col overflow-hidden rounded-2xl border border-white/15 bg-[#0a0f22]/96 text-white shadow-2xl sm:top-16 sm:right-3 sm:w-[336px]'
      }
      style={
        isMobile
          ? undefined
          : {maxHeight: collapsed ? 'auto' : 'calc(100dvh - 154px)'}
      }
    >
      {/* Header */}
      <div
        className={`shrink-0 border-b select-none ${
          isMobile ? 'border-white/15 bg-[#0f2447]/65' : 'border-white/10'
        }`}
      >
        <div
          className={`flex items-center justify-between gap-2 ${
            isMobile ? 'px-3 py-2' : 'px-3 py-2.5'
          }`}
        >
          <div className="flex min-w-0 items-center gap-2">
            <div
              className={`relative flex shrink-0 items-center justify-center ${
                isMobile ? 'h-8 w-8' : 'h-10 w-10'
              }`}
            >
              {isBlackHole ? (
                <div
                  className={`rounded-full bg-black ${
                    isMobile
                      ? 'h-6 w-6 shadow-[0_0_12px_rgba(255,255,255,0.35)] ring-2 ring-white/75'
                      : 'h-8 w-8 shadow-[0_0_14px_rgba(168,85,247,0.95)] ring-2 ring-purple-400'
                  }`}
                />
              ) : (
                <div
                  className={`rounded-full shadow-inner ring-1 ring-white/25 ${
                    isMobile ? 'h-7 w-7' : 'h-9 w-9'
                  }`}
                  style={{
                    background: getPreviewGradient(
                      data.color,
                      data.temperatureC,
                      data.baseTemperatureC,
                    ),
                  }}
                />
              )}
              {data.hasRings && !isBlackHole && (
                <div
                  className={`pointer-events-none absolute -rotate-12 rounded-full border-2 ${
                    isMobile
                      ? 'h-2.5 w-9 border-white/75'
                      : 'h-3 w-12 border-amber-200/75'
                  }`}
                />
              )}
            </div>

            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <h3
                  className={`truncate font-[var(--font-display)] font-bold text-white ${
                    isMobile ? 'text-xs' : 'text-sm'
                  }`}
                >
                  {data.name}
                </h3>
                {isMobile && isFollowingCamera && (
                  <span className="shrink-0 rounded border border-white/25 bg-white/15 px-1.5 py-0.5 text-[9px] font-semibold text-white">
                    Diikuti
                  </span>
                )}
              </div>
              <p
                className={`text-[10px] font-semibold tracking-wider uppercase ${
                  isMobile ? 'text-slate-300' : 'text-violet-300'
                }`}
              >
                {metrics.typeLabel}
              </p>
              {isTextureLoading && (
                <p
                  className={`mt-0.5 inline-flex items-center gap-1 text-[10px] font-medium ${
                    isMobile ? 'text-slate-200' : 'text-sky-300'
                  }`}
                >
                  <Loader2 className="h-2.5 w-2.5 animate-spin" />
                  <span>Memuat tekstur...</span>
                </p>
              )}
            </div>
          </div>

          <div className="flex items-center gap-1">
            {isFollowingCamera && onUnfollowCamera ? (
              <button
                type="button"
                onClick={onUnfollowCamera}
                title="Lepas kamera follow (kamera bebas)"
                aria-label="Lepas Follow"
                className={`inline-flex cursor-pointer items-center gap-1 rounded-lg px-2 text-[10px] font-bold ${
                  isMobile
                    ? 'h-8 border border-white/35 bg-white text-[#0f2447] hover:bg-slate-200'
                    : 'h-7 bg-emerald-500/25 text-emerald-200 ring-1 ring-emerald-400/50 hover:bg-emerald-500/40'
                }`}
              >
                <Focus className="h-3 w-3" />
                <span>Lepas</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={onFocusCamera}
                title="Fokus & kunci kamera follow"
                aria-label="Fokus kamera"
                className={`inline-flex cursor-pointer items-center justify-center rounded-lg ${
                  isMobile
                    ? 'h-8 gap-1 border border-white/20 bg-white/10 px-2 text-[10px] font-semibold text-white hover:bg-white hover:text-[#0f2447]'
                    : 'h-7 w-7 bg-white/10 text-violet-200 hover:bg-[#28018a] hover:text-white'
                }`}
              >
                <Focus className="h-3.5 w-3.5" />
                {isMobile && <span>Fokus</span>}
              </button>
            )}
            <button
              type="button"
              onClick={toggleCollapsed}
              title={collapsed ? 'Buka Panel' : 'Perkecil Panel'}
              aria-label={collapsed ? 'Buka Panel' : 'Perkecil Panel'}
              className={`inline-flex cursor-pointer items-center justify-center rounded-lg bg-white/10 text-slate-200 hover:bg-white/20 ${
                isMobile ? 'h-8 w-8 border border-white/15' : 'h-7 w-7'
              }`}
            >
              {isMobile && !isMobileLandscape ? (
                collapsed ? (
                  <ChevronUp className="h-3.5 w-3.5" />
                ) : (
                  <ChevronDown className="h-3.5 w-3.5" />
                )
              ) : collapsed ? (
                <ChevronDown className="h-3.5 w-3.5" />
              ) : (
                <ChevronUp className="h-3.5 w-3.5" />
              )}
            </button>
            <button
              type="button"
              onClick={() => {
                spaceAudio.playTogglePanel(false);
                onClose();
              }}
              aria-label="Tutup panel objek"
              className={`inline-flex cursor-pointer items-center justify-center rounded-lg bg-white/10 text-slate-300 ${
                isMobile
                  ? 'h-8 w-8 border border-white/15 hover:bg-white hover:text-[#0f2447]'
                  : 'h-7 w-7 hover:bg-rose-600 hover:text-white'
              }`}
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </div>

      {!collapsed && (
        <>
          {/* 4 Tabs */}
          <div
            className={`grid shrink-0 grid-cols-4 gap-1 border-b p-1 ${
              isMobile
                ? 'border-white/15 bg-[#0f2447]/40'
                : 'border-white/10 bg-white/[0.03]'
            }`}
          >
            {(
              [
                {
                  id: 'overview',
                  label: isMobile ? 'Ringkasan' : 'Overview',
                  icon: Globe,
                },
                {id: 'orbit', label: 'Orbit & Fisika', icon: Orbit},
                {
                  id: 'surface',
                  label: isMobile ? 'Kondisi' : 'Permukaan',
                  icon: Layers,
                },
                {id: 'actions', label: 'Aksi', icon: Flame},
              ] as const
            ).map((t) => {
              const Icon = t.icon;
              const active = activeTab === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => {
                    spaceAudio.playUiTabSwitch();
                    setActiveTab(t.id);
                  }}
                  className={`flex cursor-pointer flex-col items-center justify-center gap-0.5 rounded-lg px-1 font-semibold transition-colors ${
                    isMobile ? 'py-1.5 text-[10px]' : 'py-1.5 text-[10px]'
                  } ${
                    active
                      ? isMobile
                        ? 'bg-white text-[#0f2447] shadow-sm'
                        : 'bg-[#28018a] text-white ring-1 ring-violet-400/70'
                      : 'text-slate-300 hover:bg-white/10'
                  }`}
                >
                  <Icon className="h-3 w-3" />
                  <span className="truncate">{t.label}</span>
                </button>
              );
            })}
          </div>

          {/* Scrollable Tab Content */}
          <div
            className={`min-h-0 flex-1 space-y-2.5 overflow-y-auto overscroll-contain ${
              isMobile ? 'px-2.5 py-2 text-[11px]' : 'px-3 py-2.5 text-xs'
            }`}
          >
            {actionSummary && (
              <div
                className={`rounded-xl border p-2.5 text-[11px] ${
                  isMobile
                    ? 'border-white/25 bg-[#0f2447]/80 text-white'
                    : 'border-amber-400/50 bg-amber-500/12'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span
                    className={`font-bold ${
                      isMobile ? 'text-white' : 'text-amber-200'
                    }`}
                  >
                    Hasil Aksi: {actionSummary.actionLabel}
                  </span>
                  {onDismissActionSummary && (
                    <button
                      type="button"
                      onClick={() => {
                        spaceAudio.playTogglePanel(false);
                        onDismissActionSummary();
                      }}
                      aria-label="Tutup ringkasan hasil aksi"
                      className="inline-flex h-5 w-5 cursor-pointer items-center justify-center rounded bg-white/10 text-slate-300 hover:bg-white/20"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  )}
                </div>
                {actionSummary.changes.length > 0 ? (
                  <ul className="mt-1.5 space-y-1">
                    {actionSummary.changes.map((ch) => (
                      <li
                        key={ch.label}
                        className="flex flex-wrap items-center justify-between gap-1 rounded-md bg-black/25 px-2 py-1 text-[10px]"
                      >
                        <span className="font-semibold text-slate-300">{ch.label}</span>
                        <span
                          className={`inline-flex items-center gap-1 font-mono font-bold ${
                            isMobile ? 'text-white' : 'text-amber-200'
                          }`}
                        >
                          <span className="text-slate-400">{ch.before}</span>
                          <ArrowRight
                            className={`h-2.5 w-2.5 ${
                              isMobile ? 'text-slate-300' : 'text-amber-400'
                            }`}
                          />
                          <span className={isMobile ? 'text-white' : 'text-emerald-300'}>
                            {ch.after}
                          </span>
                        </span>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="mt-1 text-[10px] text-slate-200">
                    {actionSummary.note ?? 'Aksi selesai diterapkan ke objek ini.'}
                  </p>
                )}
                {actionSummary.note && actionSummary.changes.length > 0 && (
                  <p className="mt-1 text-[10px] text-slate-300">{actionSummary.note}</p>
                )}
              </div>
            )}

            {activeTab === 'overview' && (
              <>
                {isMobile ? (
                  <div className="space-y-2">
                    <div className="rounded-xl border border-white/15 bg-white/[0.04] p-2.5">
                      <p className="text-[10px] font-semibold tracking-wider text-slate-300 uppercase">
                        Ringkasan &amp; Properti Fisik
                      </p>
                      <dl className="mt-2 grid grid-cols-2 gap-2">
                        <div className="rounded-lg border border-white/10 bg-[#0f2447]/45 p-2">
                          <dt className="text-[10px] text-slate-300">Massa</dt>
                          <dd className="mt-0.5 font-mono text-xs font-bold text-white tabular-nums">
                            {massDisplay}
                          </dd>
                          <p className="font-mono text-[9.5px] text-slate-300">
                            {formatScientificSuperscript(formatSci(massKg, 2))} kg
                          </p>
                          <p className="mt-0.5 text-[9.5px] leading-tight text-slate-400">
                            Menentukan kekuatan tarikan gravitasi objek.
                          </p>
                        </div>

                        <div className="rounded-lg border border-white/10 bg-[#0f2447]/45 p-2">
                          <dt className="text-[10px] text-slate-300">Radius</dt>
                          <dd className="mt-0.5 font-mono text-xs font-bold text-white tabular-nums">
                            {Math.round(data.radiusKm).toLocaleString('id-ID')} km
                          </dd>
                          <p className="mt-0.5 text-[9.5px] leading-tight text-slate-400">
                            Jari-jari rata-rata dari pusat ke permukaan.
                          </p>
                        </div>

                        <div className="rounded-lg border border-white/10 bg-[#0f2447]/45 p-2">
                          <dt className="text-[10px] text-slate-300">Gravitasi Permukaan</dt>
                          <dd className="mt-0.5 font-mono text-xs font-bold text-white tabular-nums">
                            {isBlackHole
                              ? '∞'
                              : `${metrics.surfaceGravityMs2.toFixed(2)} m/s²`}
                          </dd>
                          {!isBlackHole && (
                            <p className="font-mono text-[9.5px] text-slate-300">
                              {metrics.surfaceGravityEarthG.toFixed(2)} g Bumi
                            </p>
                          )}
                          <p className="mt-0.5 text-[9.5px] leading-tight text-slate-400">
                            Tarikan percepatan benda di permukaan.
                          </p>
                        </div>

                        <div className="rounded-lg border border-white/10 bg-[#0f2447]/45 p-2">
                          <dt className="text-[10px] text-slate-300">Suhu Permukaan</dt>
                          <dd className="mt-0.5 font-mono text-xs font-bold text-white tabular-nums">
                            {Math.round(metrics.surfaceTempC)} °C
                          </dd>
                          <p className="font-mono text-[9.5px] text-slate-300">
                            {Math.round(metrics.surfaceTempK)} K
                          </p>
                          <p className="mt-0.5 text-[9.5px] leading-tight text-slate-400">
                            Temperatur termal permukaan aktif.
                          </p>
                        </div>
                      </dl>

                      <div className="mt-2 grid grid-cols-2 gap-2">
                        <div className="rounded-lg border border-white/10 bg-[#0f2447]/35 p-2">
                          <span className="block text-[10px] text-slate-300">
                            Kemiripan Bumi (ESI)
                          </span>
                          <span className="mt-0.5 block text-xs font-bold text-white">
                            {metrics.earthLike ? 'Mirip Bumi' : 'Berbeda'} ·{' '}
                            {metrics.earthSimilarityPct}%
                          </span>
                        </div>
                        <div className="rounded-lg border border-white/10 bg-[#0f2447]/35 p-2">
                          <span className="block text-[10px] text-slate-300">
                            Zona Layak Huni
                          </span>
                          <span className="mt-0.5 block text-xs font-bold text-white">
                            {metrics.habitableZone ? 'Layak Huni' : 'Di Luar Zona'}
                          </span>
                        </div>
                      </div>
                      <p className="mt-1.5 rounded-lg border border-white/10 bg-white/[0.03] px-2.5 py-1.5 text-[10.5px] leading-snug text-slate-200">
                        {metrics.habitableReason}
                      </p>
                    </div>
                  </div>
                ) : (
                  <dl className="grid grid-cols-2 gap-2 rounded-xl border border-white/10 bg-white/[0.04] p-2.5">
                    <div>
                      <dt className="text-[10px] text-slate-400">Nama / Tipe</dt>
                      <dd className="font-semibold text-white">
                        {data.name} · {metrics.typeLabel}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-[10px] text-slate-400">Massa</dt>
                      <dd className="font-mono font-semibold text-amber-200 tabular-nums">
                        {massDisplay}
                        <span className="block text-[9px] text-slate-400">
                          {formatSci(massKg, 2)} kg
                        </span>
                      </dd>
                    </div>
                    <div>
                      <dt className="text-[10px] text-slate-400">Radius</dt>
                      <dd className="font-mono font-semibold text-white tabular-nums">
                        {Math.round(data.radiusKm).toLocaleString('id-ID')} km
                      </dd>
                    </div>
                    <div>
                      <dt className="text-[10px] text-slate-400">Gravitasi Permukaan</dt>
                      <dd className="font-mono font-semibold text-sky-200 tabular-nums">
                        {isBlackHole
                          ? '∞'
                          : `${metrics.surfaceGravityMs2.toFixed(2)} m/s² (${metrics.surfaceGravityEarthG.toFixed(2)} g)`}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-[10px] text-slate-400">Suhu Permukaan</dt>
                      <dd className="font-mono font-semibold text-orange-200 tabular-nums">
                        {Math.round(metrics.surfaceTempK)} K ({Math.round(metrics.surfaceTempC)} °C)
                      </dd>
                    </div>
                    <div>
                      <dt className="text-[10px] text-slate-400">Mirip Bumi (ESI)</dt>
                      <dd
                        className={`font-semibold ${
                          metrics.earthLike ? 'text-sky-300' : 'text-slate-300'
                        }`}
                      >
                        {metrics.earthLike ? 'YA' : 'TIDAK'} ({metrics.earthSimilarityPct}%)
                      </dd>
                    </div>
                    <div className="col-span-2 rounded-lg border border-white/10 bg-white/[0.03] px-2 py-1.5">
                      <dt className="text-[10px] text-slate-400">Zona Layak Huni</dt>
                      <dd className="mt-0.5 flex items-baseline gap-1.5">
                        <span
                          className={`font-bold ${
                            metrics.habitableZone ? 'text-emerald-300' : 'text-rose-300'
                          }`}
                        >
                          {metrics.habitableZone ? 'YA' : 'TIDAK'}
                        </span>
                        <span className="text-[11px] text-slate-300">
                          — {metrics.habitableReason}
                        </span>
                      </dd>
                    </div>
                  </dl>
                )}

                {((data.crackPct ?? 0) > 0 || (data.holeCount ?? 0) > 0 || (data.slicePct ?? 0) > 0) && (
                  <div
                    className={`rounded-xl border p-2.5 text-[11px] ${
                      isMobile
                        ? 'border-white/25 bg-[#0f2447]/70 text-white'
                        : 'border-rose-400/40 bg-rose-950/35'
                    }`}
                  >
                    <p
                      className={`text-[10px] font-bold tracking-wider uppercase ${
                        isMobile ? 'text-slate-200' : 'text-rose-200'
                      }`}
                    >
                      Kerusakan Permukaan
                    </p>
                    <p
                      className={`mt-0.5 font-semibold ${
                        isMobile ? 'text-white' : 'text-amber-100'
                      }`}
                    >
                      {data.damageSummaryText ??
                        `${data.name}: Retak ${Math.round(data.crackPct ?? 0)}%${
                          (data.holeCount ?? 0) > 0
                            ? `, Bolong ${data.holeCount}x${
                                data.damagedRegions && data.damagedRegions.length > 0
                                  ? ` di ${data.damagedRegions[data.damagedRegions.length - 1]}`
                                  : ''
                              }`
                            : ''
                        }${(data.slicePct ?? 0) > 0 ? `, Terbelah ${Math.round(data.slicePct ?? 0)}%` : ''}`}
                    </p>
                  </div>
                )}

                {isBlackHole && data.blackHoleMeta && (
                  <div
                    className={`space-y-1.5 rounded-xl border p-2.5 text-[11px] ${
                      isMobile
                        ? 'border-white/25 bg-[#0f2447]/75'
                        : 'border-purple-400/35 bg-purple-950/30'
                    }`}
                  >
                    <p
                      className={`text-[10px] font-bold tracking-wider uppercase ${
                        isMobile ? 'text-slate-200' : 'text-purple-200'
                      }`}
                    >
                      Data Astronomi Lubang Hitam
                    </p>
                    <div className="grid grid-cols-2 gap-1.5 text-[10px]">
                      <div className="rounded-lg bg-black/30 px-2 py-1">
                        <span className="block text-slate-400">Massa Nyata</span>
                        <span
                          className={`font-mono font-bold ${
                            isMobile ? 'text-white' : 'text-amber-200'
                          }`}
                        >
                          {data.blackHoleMeta.massSolarLabel}
                        </span>
                      </div>
                      <div className="rounded-lg bg-black/30 px-2 py-1">
                        <span className="block text-slate-400">Radius Schwarzschild</span>
                        <span
                          className={`font-mono font-bold ${
                            isMobile ? 'text-white' : 'text-sky-200'
                          }`}
                        >
                          {data.blackHoleMeta.schwarzschildLabel}
                        </span>
                      </div>
                      {data.blackHoleMeta.distanceEarthLabel && (
                        <div className="col-span-2 rounded-lg bg-black/30 px-2 py-1">
                          <span className="text-slate-400">Jarak dari Bumi: </span>
                          <span
                            className={`font-semibold ${
                              isMobile ? 'text-white' : 'text-purple-200'
                            }`}
                          >
                            {data.blackHoleMeta.distanceEarthLabel}
                          </span>
                        </div>
                      )}
                    </div>
                    {data.blackHoleMeta.description && (
                      <p className="text-[10px] leading-relaxed text-slate-200/90">
                        {data.blackHoleMeta.description}
                      </p>
                    )}
                  </div>
                )}

                {data.gravInteraction && (
                  <div
                    className={`rounded-xl border p-2.5 text-[10px] ${
                      isMobile
                        ? 'border-white/20 bg-[#0f2447]/65 text-slate-100'
                        : data.gravInteraction.willCollideSoon
                          ? 'border-amber-400/60 bg-amber-500/15 text-amber-100'
                          : 'border-sky-400/35 bg-sky-500/10 text-sky-100'
                    }`}
                  >
                    <p className="font-bold">
                      {data.gravInteraction.willCollideSoon
                        ? 'Tarikan Gravitasi Newton Aktif'
                        : 'Interaksi Gravitasi Terdekat'}
                    </p>
                    <p className="mt-0.5 leading-snug">
                      {data.gravInteraction.summaryText}
                    </p>
                    <p className="mt-1 font-mono text-[9.5px] opacity-90">
                      F = {formatScientificSuperscript(formatSci(data.gravInteraction.forceN, 2))} N · v_dekat ={' '}
                      {data.gravInteraction.closingSpeedKmS.toFixed(1)} km/s
                    </p>
                  </div>
                )}

                {/* Direct Live Physics Editing: Mass & Radius */}
                {!isRocket && (
                  <div
                    className={`space-y-2.5 rounded-xl border p-2.5 ${
                      isMobile
                        ? 'border-white/20 bg-[#0f2447]/55'
                        : 'border-violet-400/25 bg-violet-950/20'
                    }`}
                  >
                    <div>
                      <p
                        className={`text-[10px] font-bold tracking-wider uppercase ${
                          isMobile ? 'text-white' : 'text-violet-300'
                        }`}
                      >
                        Ubah Massa &amp; Radius Langsung
                      </p>
                      {isMobile && (
                        <p className="mt-0.5 text-[10px] text-slate-300">
                          Mengubah massa langsung memengaruhi tarikan gravitasi &amp; orbit objek di sekitarnya.
                        </p>
                      )}
                    </div>

                    <div>
                      <div className="flex items-center justify-between gap-2 text-[11px]">
                        <span className="text-slate-200">
                          Massa ({isSun ? 'M☉' : 'M⊕'})
                        </span>
                        <input
                          type="number"
                          step="any"
                          min={0.001}
                          value={
                            isSun
                              ? Number((data.massEarth / SUN_MASS).toFixed(3))
                              : Number(data.massEarth.toFixed(3))
                          }
                          onChange={(e) => {
                            const v = Number(e.target.value);
                            if (Number.isFinite(v) && v > 0) {
                              onChangeMassEarth(isSun ? v * SUN_MASS : v);
                            }
                          }}
                          className={`w-24 rounded-md border border-white/20 px-1.5 py-0.5 text-right font-mono text-[11px] ${
                            isMobile
                              ? 'bg-[#09152b] text-white'
                              : 'bg-[#0b1228] text-amber-200'
                          }`}
                        />
                      </div>
                      <input
                        type="range"
                        min={-1}
                        max={1.4}
                        step={0.02}
                        value={Math.max(
                          -1,
                          Math.min(
                            1.4,
                            Math.log10(
                              Math.max(0.1, data.massEarth / Math.max(0.0001, data.baseMassEarth)),
                            ),
                          ),
                        )}
                        onChange={(e) => {
                          const mult = Math.pow(10, Number(e.target.value));
                          onChangeMassEarth(data.baseMassEarth * mult);
                        }}
                        aria-label="Slider Massa Objek"
                        className={`mt-1 h-1.5 w-full cursor-pointer ${
                          isMobile ? 'accent-white' : 'accent-amber-400'
                        }`}
                      />
                    </div>

                    {!isBlackHole && (
                      <div>
                        <div className="flex items-center justify-between gap-2 text-[11px]">
                          <span className="text-slate-200">Radius (km)</span>
                          <input
                            type="number"
                            step={50}
                            min={100}
                            value={Math.round(data.radiusKm)}
                            onChange={(e) => {
                              const v = Number(e.target.value);
                              if (Number.isFinite(v) && v >= 50) {
                                onChangeRadiusKm(v);
                              }
                            }}
                            className={`w-24 rounded-md border border-white/20 px-1.5 py-0.5 text-right font-mono text-[11px] ${
                              isMobile
                                ? 'bg-[#09152b] text-white'
                                : 'bg-[#0b1228] text-sky-200'
                            }`}
                          />
                        </div>
                        <input
                          type="range"
                          min={0.3}
                          max={3.5}
                          step={0.05}
                          value={Math.max(
                            0.3,
                            Math.min(3.5, data.radiusKm / Math.max(100, data.baseRadiusKm)),
                          )}
                          onChange={(e) => {
                            onChangeRadiusKm(data.baseRadiusKm * Number(e.target.value));
                          }}
                          aria-label="Slider Radius Objek"
                          className={`mt-1 h-1.5 w-full cursor-pointer ${
                            isMobile ? 'accent-white' : 'accent-sky-400'
                          }`}
                        />
                      </div>
                    )}
                  </div>
                )}
              </>
            )}

            {activeTab === 'orbit' && (
              <div className="space-y-2">
                <div
                  className={`rounded-xl border p-2.5 ${
                    isMobile
                      ? 'border-white/15 bg-[#0f2447]/45'
                      : 'border-white/10 bg-white/[0.04]'
                  }`}
                >
                  <p className="text-[10px] font-semibold tracking-wider text-slate-300 uppercase">
                    Jarak ke Bintang / Induk
                  </p>
                  <p className="mt-0.5 font-mono text-sm font-bold text-white tabular-nums">
                    {isSun
                      ? '0,000 AU (Pusat Sistem)'
                      : `${metrics.distanceAu.toFixed(4)} AU · ${Math.round(metrics.distanceKm).toLocaleString('id-ID')} km`}
                  </p>
                  {isMobile && !isSun && (
                    <p className="mt-0.5 text-[10px] text-slate-400">
                      1 AU setara dengan jarak rata-rata Bumi ke Matahari (~149,6 juta km).
                    </p>
                  )}
                </div>

                <div
                  className={`rounded-xl border p-2.5 ${
                    isMobile
                      ? 'border-white/15 bg-[#0f2447]/45'
                      : 'border-white/10 bg-white/[0.04]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[10px] font-semibold text-slate-300 uppercase">
                      Periode Orbit (Kepler III)
                    </span>
                    <span
                      className={`font-mono text-xs font-bold tabular-nums ${
                        isMobile ? 'text-white' : 'text-violet-200'
                      }`}
                    >
                      {Number.isFinite(metrics.orbitalPeriodDays)
                        ? metrics.orbitalPeriodDays >= 730
                          ? `${metrics.orbitalPeriodYears.toFixed(2)} tahun`
                          : `${metrics.orbitalPeriodDays.toFixed(2)} hari`
                        : '∞ (Lepas)'}
                    </span>
                  </div>
                  <p
                    className={`mt-1 font-mono text-[10px] ${
                      isMobile ? 'text-slate-200' : 'text-violet-300/90'
                    }`}
                  >
                    {formatScientificSuperscript(metrics.formulas.keplerPeriod)}
                  </p>
                  {isMobile && (
                    <p className="mt-0.5 text-[10px] text-slate-400">
                      Waktu yang dibutuhkan untuk menyelesaikan satu putaran orbit penuh.
                    </p>
                  )}
                </div>

                <div
                  className={`rounded-xl border p-2.5 ${
                    isMobile
                      ? 'border-white/15 bg-[#0f2447]/45'
                      : 'border-white/10 bg-white/[0.04]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[10px] font-semibold text-slate-300 uppercase">
                      Kecepatan Orbit
                    </span>
                    <span
                      className={`font-mono text-xs font-bold tabular-nums ${
                        isMobile ? 'text-white' : 'text-sky-300'
                      }`}
                    >
                      {metrics.orbitalVelocityKmS.toFixed(2)} km/s
                    </span>
                  </div>
                  <p
                    className={`mt-1 font-mono text-[10px] ${
                      isMobile ? 'text-slate-200' : 'text-sky-300/90'
                    }`}
                  >
                    {formatScientificSuperscript(metrics.formulas.orbitalVelocity)}
                  </p>
                  {isMobile && (
                    <p className="mt-0.5 text-[10px] text-slate-400">
                      Kelajuan gerak saat ini agar seimbang melawan tarikan gravitasi pusat.
                    </p>
                  )}
                </div>

                <div
                  className={`rounded-xl border p-2.5 ${
                    isMobile
                      ? 'border-white/15 bg-[#0f2447]/45'
                      : 'border-white/10 bg-white/[0.04]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[10px] font-semibold text-slate-300 uppercase">
                      Gaya Gravitasi Newton
                    </span>
                    <span
                      className={`font-mono text-xs font-bold tabular-nums ${
                        isMobile ? 'text-white' : 'text-amber-200'
                      }`}
                    >
                      {formatScientificSuperscript(formatSci(metrics.gravitationalForceN))} N
                    </span>
                  </div>
                  <p
                    className={`mt-1 font-mono text-[10px] ${
                      isMobile ? 'text-slate-200' : 'text-amber-300/90'
                    }`}
                  >
                    {formatScientificSuperscript(metrics.formulas.gravityForce)}
                  </p>
                </div>

                {data.gravInteraction && (
                  <div
                    className={`rounded-xl border p-2.5 text-[10px] ${
                      isMobile
                        ? 'border-white/20 bg-[#0f2447]/65 text-white'
                        : 'border-amber-400/40 bg-amber-500/10 text-amber-100'
                    }`}
                  >
                    <span
                      className={`text-[9.5px] font-bold tracking-wider uppercase ${
                        isMobile ? 'text-slate-300' : 'text-amber-300'
                      }`}
                    >
                      Tarikan Gravitasi Antar-Objek
                    </span>
                    <p className="mt-0.5 font-semibold">
                      {data.gravInteraction.summaryText}
                    </p>
                  </div>
                )}

                <div
                  className={`rounded-xl border p-2.5 ${
                    isMobile
                      ? 'border-white/15 bg-[#0f2447]/45'
                      : 'border-white/10 bg-white/[0.04]'
                  }`}
                >
                  <span className="text-[10px] font-semibold text-slate-300 uppercase">
                    Kecepatan Lepas &amp; Gravitasi Permukaan
                  </span>
                  <p
                    className={`mt-1 font-mono text-[10px] ${
                      isMobile ? 'text-white' : 'text-emerald-300'
                    }`}
                  >
                    {formatScientificSuperscript(metrics.formulas.escapeVelocity)}
                  </p>
                  <p
                    className={`mt-0.5 font-mono text-[10px] ${
                      isMobile ? 'text-slate-200' : 'text-emerald-200/90'
                    }`}
                  >
                    {formatScientificSuperscript(metrics.formulas.surfaceGravity)}
                  </p>
                  {isMobile && (
                    <p className="mt-0.5 text-[10px] text-slate-400">
                      Kecepatan minimal wahana untuk keluar sepenuhnya dari gravitasi objek.
                    </p>
                  )}
                </div>

                <div
                  className={`rounded-xl border p-2.5 ${
                    isMobile
                      ? 'border-white/15 bg-[#0f2447]/45'
                      : 'border-white/10 bg-white/[0.04]'
                  }`}
                >
                  <span className="text-[10px] font-semibold text-slate-300 uppercase">
                    Kesetimbangan Suhu Radiatif
                  </span>
                  <p
                    className={`mt-1 font-mono text-[10px] ${
                      isMobile ? 'text-slate-200' : 'text-orange-300'
                    }`}
                  >
                    {formatScientificSuperscript(metrics.formulas.temperature)}
                  </p>
                </div>

                {!isSun && (
                  <div
                    className={`rounded-xl border p-2.5 ${
                      isMobile
                        ? 'border-white/20 bg-[#0f2447]/55'
                        : 'border-white/10 bg-white/[0.04]'
                    }`}
                  >
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="font-semibold text-white">Skala Kecepatan Orbit</span>
                      <span
                        className={`font-mono font-bold ${
                          isMobile ? 'text-white' : 'text-sky-200'
                        }`}
                      >
                        {data.orbitSpeedFactor.toFixed(2)}×
                      </span>
                    </div>
                    {isMobile && (
                      <p className="mt-0.5 text-[10px] text-slate-300">
                        Menambah kecepatan membuat orbit memanjang; mengurangi membuat objek jatuh mendekati pusat.
                      </p>
                    )}
                    <input
                      type="range"
                      min={0.1}
                      max={2.2}
                      step={0.05}
                      value={data.orbitSpeedFactor}
                      onChange={(e) => onApplyOrbitVelocityScale(Number(e.target.value))}
                      className={`mt-1.5 h-1.5 w-full cursor-pointer ${
                        isMobile ? 'accent-white' : 'accent-sky-400'
                      }`}
                    />
                  </div>
                )}
              </div>
            )}

            {activeTab === 'surface' && (
              <div className="space-y-2.5">
                {((data.crackPct ?? 0) > 0 || (data.holeCount ?? 0) > 0 || (data.slicePct ?? 0) > 0) && (
                  <div
                    className={`rounded-xl border p-2.5 text-[11px] ${
                      isMobile
                        ? 'border-white/25 bg-[#0f2447]/75'
                        : 'border-rose-400/40 bg-rose-950/35'
                    }`}
                  >
                    <p
                      className={`text-[10px] font-bold tracking-wider uppercase ${
                        isMobile ? 'text-slate-200' : 'text-rose-200'
                      }`}
                    >
                      Status Kerusakan Fisik
                    </p>
                    <p
                      className={`mt-0.5 font-semibold ${
                        isMobile ? 'text-white' : 'text-amber-100'
                      }`}
                    >
                      {data.damageSummaryText ??
                        `${data.name}: Retak ${Math.round(data.crackPct ?? 0)}%, Bolong ${data.holeCount ?? 0}x, Terbelah ${Math.round(data.slicePct ?? 0)}%`}
                    </p>
                    <div className="mt-1.5 grid grid-cols-3 gap-1.5 text-[10px]">
                      <div className="rounded-lg bg-black/35 px-2 py-1">
                        <span className="block text-slate-400">Retak</span>
                        <span
                          className={`font-mono font-bold ${
                            isMobile ? 'text-white' : 'text-orange-300'
                          }`}
                        >
                          {Math.round(data.crackPct ?? 0)}%
                        </span>
                      </div>
                      <div className="rounded-lg bg-black/35 px-2 py-1">
                        <span className="block text-slate-400">Kawah/Bolong</span>
                        <span
                          className={`font-mono font-bold ${
                            isMobile ? 'text-white' : 'text-rose-300'
                          }`}
                        >
                          {data.holeCount ?? 0} titik
                        </span>
                      </div>
                      <div className="rounded-lg bg-black/35 px-2 py-1">
                        <span className="block text-slate-400">Terbelah</span>
                        <span
                          className={`font-mono font-bold ${
                            isMobile ? 'text-white' : 'text-amber-300'
                          }`}
                        >
                          {Math.round(data.slicePct ?? 0)}%
                        </span>
                      </div>
                    </div>
                  </div>
                )}
                <dl
                  className={`space-y-2 rounded-xl border p-2.5 ${
                    isMobile
                      ? 'border-white/15 bg-[#0f2447]/45'
                      : 'border-white/10 bg-white/[0.04]'
                  }`}
                >
                  <div>
                    <dt className="text-[10px] text-slate-300">Jenis Permukaan</dt>
                    <dd className="font-semibold text-white">{metrics.surfaceTypeLabel}</dd>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <dt className="text-[10px] text-slate-300">Status Air / Es</dt>
                      <dd
                        className={`font-semibold ${
                          isMobile ? 'text-white' : 'text-sky-300'
                        }`}
                      >
                        {metrics.waterStatus}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-[10px] text-slate-300">Tekanan Atmosfer</dt>
                      <dd className="font-mono font-semibold text-slate-200">
                        {metrics.pressureLabel}
                      </dd>
                    </div>
                  </div>
                </dl>

                {/* Composition Bars */}
                <div
                  className={`rounded-xl border p-2.5 ${
                    isMobile
                      ? 'border-white/15 bg-[#0f2447]/45'
                      : 'border-white/10 bg-white/[0.04]'
                  }`}
                >
                  <p className="mb-2 text-[10px] font-semibold tracking-wider text-slate-300 uppercase">
                    Komposisi Lapisan
                  </p>
                  <div className="space-y-1.5 text-[11px]">
                    {[
                      {
                        label: 'Inti Besi / Logam',
                        pct: metrics.composition.corePct,
                        cls: isMobile ? 'bg-white' : 'bg-amber-400',
                      },
                      {
                        label: 'Mantel Silikat / Es',
                        pct: metrics.composition.mantlePct,
                        cls: isMobile ? 'bg-slate-300' : 'bg-orange-500',
                      },
                      {
                        label: 'Kerak & Permukaan',
                        pct: metrics.composition.crustPct,
                        cls: isMobile ? 'bg-slate-400' : 'bg-stone-400',
                      },
                      {
                        label: 'Atmosfer & Gas',
                        pct: metrics.composition.atmoPct,
                        cls: isMobile ? 'bg-slate-500' : 'bg-sky-400',
                      },
                    ].map((row) => (
                      <div key={row.label}>
                        <div className="flex justify-between text-[10px] text-slate-200">
                          <span>{row.label}</span>
                          <span className="font-mono font-bold">{row.pct}%</span>
                        </div>
                        <div className="mt-0.5 h-1.5 w-full overflow-hidden rounded-full bg-white/10">
                          <div
                            className={`h-full rounded-full ${row.cls}`}
                            style={{width: `${row.pct}%`}}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Planetary Cutaway Diagram */}
                {showCutawayDiagram && (
                  <div
                    className={`rounded-xl border p-2.5 ${
                      isMobile
                        ? 'border-white/15 bg-[#0f2447]/45'
                        : 'border-white/10 bg-white/[0.04]'
                    }`}
                  >
                    <p
                      className={`mb-1.5 text-[10px] font-semibold tracking-wider uppercase ${
                        isMobile ? 'text-white' : 'text-violet-300'
                      }`}
                    >
                      Diagram Potongan Lapisan Planet
                    </p>
                    <div className="flex items-center gap-3">
                      <svg
                        viewBox="0 0 120 120"
                        className="h-24 w-24 shrink-0"
                        aria-label={`Diagram struktur dalam ${data.name}`}
                      >
                        <defs>
                          <clipPath id="cutaway-wedge">
                            <path d="M 60,60 L 60,6 A 54,54 0 1,0 114,60 Z" />
                          </clipPath>
                        </defs>
                        {/* Outer crust/atmosphere full silhouette + cutaway interior */}
                        <circle cx="60" cy="60" r="56" fill="none" stroke="#38bdf8" strokeOpacity="0.45" strokeWidth="2.5" />
                        <circle cx="60" cy="60" r="52" fill={data.color} />
                        {/* Exposed interior quadrant */}
                        <g>
                          <path d="M 60,60 L 60,8 A 52,52 0 0,1 112,60 Z" fill="#64748b" />
                          <path d="M 60,60 L 60,12 A 48,48 0 0,1 108,60 Z" fill="#c2410c" />
                          <path d="M 60,60 L 60,30 A 30,30 0 0,1 90,60 Z" fill="#f59e0b" />
                          <path d="M 60,60 L 60,44 A 16,16 0 0,1 76,60 Z" fill="#fef08a" />
                        </g>
                        <line x1="60" y1="8" x2="60" y2="60" stroke="#0f172a" strokeWidth="1" />
                        <line x1="60" y1="60" x2="112" y2="60" stroke="#0f172a" strokeWidth="1" />
                      </svg>
                      <ul className="space-y-1 text-[10px] text-slate-300">
                        <li className="flex items-center gap-1.5">
                          <span className="h-2 w-2 rounded-full bg-yellow-200" />
                          <span>Inti Dalam (Padat)</span>
                        </li>
                        <li className="flex items-center gap-1.5">
                          <span className="h-2 w-2 rounded-full bg-amber-500" />
                          <span>Inti Luar (Cair)</span>
                        </li>
                        <li className="flex items-center gap-1.5">
                          <span className="h-2 w-2 rounded-full bg-orange-700" />
                          <span>Mantel Batuan/Magma</span>
                        </li>
                        <li className="flex items-center gap-1.5">
                          <span className="h-2 w-2 rounded-full bg-slate-400" />
                          <span>Kerak &amp; Samudra</span>
                        </li>
                        <li className="flex items-center gap-1.5">
                          <span className="h-2 w-2 rounded-full bg-sky-400" />
                          <span>Atmosfer ({metrics.pressureLabel})</span>
                        </li>
                      </ul>
                    </div>
                  </div>
                )}
              </div>
            )}

            {activeTab === 'actions' && (
              <div className="space-y-2.5">
                {!isBlackHole && !isRocket && (
                  <div
                    className={`rounded-xl border p-2.5 ${
                      isMobile
                        ? 'border-white/15 bg-[#0f2447]/45'
                        : 'border-white/10 bg-white/[0.04]'
                    }`}
                  >
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="inline-flex items-center gap-1 text-slate-200">
                        <Thermometer
                          className={`h-3.5 w-3.5 ${
                            isMobile ? 'text-white' : 'text-orange-300'
                          }`}
                        />
                        <span>Ubah Suhu Langsung</span>
                      </span>
                      <span
                        className={`font-mono font-bold ${
                          isMobile ? 'text-white' : 'text-orange-200'
                        }`}
                      >
                        {Math.round(data.temperatureC)} °C
                      </span>
                    </div>
                    {isMobile && (
                      <p className="mt-0.5 text-[10px] text-slate-400">
                        Mengatur temperatur permukaan secara langsung untuk menguji fase es, air, atau magma.
                      </p>
                    )}
                    <input
                      type="range"
                      min={-250}
                      max={3000}
                      step={10}
                      value={Math.max(-250, Math.min(3000, data.temperatureC))}
                      onChange={(e) => onChangeTemperature(Number(e.target.value))}
                      className={`mt-1.5 h-1.5 w-full cursor-pointer ${
                        isMobile ? 'accent-white' : 'accent-orange-400'
                      }`}
                    />
                  </div>
                )}

                {!isBlackHole && !isRocket && (
                  <div
                    className={`rounded-xl border p-2.5 ${
                      isMobile
                        ? 'border-white/15 bg-[#0f2447]/45'
                        : 'border-white/10 bg-white/[0.04]'
                    }`}
                  >
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="text-slate-200">
                        Kecepatan Rotasi ({data.rotationPeriodLabel})
                      </span>
                      <span
                        className={`font-mono font-bold ${
                          isMobile ? 'text-white' : 'text-violet-200'
                        }`}
                      >
                        {data.rotationRate.toFixed(1)}×
                      </span>
                    </div>
                    {isMobile && (
                      <p className="mt-0.5 text-[10px] text-slate-400">
                        Mengubah laju dan arah putaran harian poros objek (nilai negatif = rotasi terbalik).
                      </p>
                    )}
                    <input
                      type="range"
                      min={-6}
                      max={12}
                      step={0.2}
                      value={data.rotationRate}
                      onChange={(e) => onChangeRotationRate(Number(e.target.value))}
                      className={`mt-1.5 h-1.5 w-full cursor-pointer ${
                        isMobile ? 'accent-white' : 'accent-violet-500'
                      }`}
                    />
                  </div>
                )}

                <div className="grid grid-cols-1 gap-1.5">
                  {!isMobile && onQuickAction && !isRocket && (
                    <div className="rounded-xl border border-violet-400/25 bg-violet-950/25 p-2">
                      <p className="mb-1.5 text-[10px] font-bold tracking-wider text-violet-300 uppercase">
                        Tembak &amp; Aksi ke {data.name}
                      </p>
                      <div className="grid grid-cols-2 gap-1.5">
                        <button
                          type="button"
                          onClick={() => onQuickAction('laser')}
                          className="inline-flex min-h-[34px] cursor-pointer items-center justify-center gap-1 rounded-lg bg-rose-600/90 px-2 py-1 text-[11px] font-bold text-white hover:bg-rose-500"
                        >
                          <Zap className="h-3 w-3" />
                          <span>Laser</span>
                        </button>
                        {!isBlackHole && (
                          <button
                            type="button"
                            onClick={() => onQuickAction('rocket')}
                            className="inline-flex min-h-[34px] cursor-pointer items-center justify-center gap-1 rounded-lg bg-amber-500 px-2 py-1 text-[11px] font-bold text-slate-950 hover:bg-amber-400"
                          >
                            <Rocket className="h-3 w-3" />
                            <span>Roket</span>
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => onQuickAction('meteor')}
                          className="inline-flex min-h-[34px] cursor-pointer items-center justify-center gap-1 rounded-lg bg-amber-500/25 px-2 py-1 text-[11px] font-semibold text-amber-200 ring-1 ring-amber-400/40 hover:bg-amber-500/40"
                        >
                          <Crosshair className="h-3 w-3" />
                          <span>Tabrak Meteor</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => onQuickAction('force')}
                          className="inline-flex min-h-[34px] cursor-pointer items-center justify-center gap-1 rounded-lg bg-sky-500/25 px-2 py-1 text-[11px] font-semibold text-sky-200 ring-1 ring-sky-400/40 hover:bg-sky-500/40"
                        >
                          <ArrowUpRight className="h-3 w-3" />
                          <span>Dorong Δv</span>
                        </button>
                      </div>
                    </div>
                  )}

                  {!isMobile && (
                    <div className="flex gap-1.5">
                      <button
                        type="button"
                        onClick={onFocusCamera}
                        className="inline-flex min-h-[38px] flex-1 cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#28018a] px-3 py-2 text-xs font-semibold text-white hover:bg-[#3a05bd]"
                      >
                        <Focus className="h-3.5 w-3.5" />
                        <span>{isFollowingCamera ? 'Fokus Ulang' : 'Fokus & Follow'}</span>
                      </button>
                      {isFollowingCamera && onUnfollowCamera && (
                        <button
                          type="button"
                          onClick={onUnfollowCamera}
                          className="inline-flex min-h-[38px] cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-emerald-500/20 px-3 py-2 text-xs font-semibold text-emerald-200 ring-1 ring-emerald-400/45 hover:bg-emerald-500/35"
                        >
                          <X className="h-3.5 w-3.5" />
                          <span>Lepas</span>
                        </button>
                      )}
                    </div>
                  )}

                  {!isRocket && (
                    <button
                      type="button"
                      onClick={onToggleSurfaceView}
                      className={`inline-flex min-h-[38px] w-full cursor-pointer items-center justify-center gap-2 rounded-xl px-3 py-2 text-xs font-semibold transition-colors ${
                        isMobile
                          ? data.isSurfaceView
                            ? 'border border-white bg-white text-[#0f2447]'
                            : 'border border-white/20 bg-[#0f2447]/70 text-white hover:bg-[#0f2447]'
                          : data.isSurfaceView
                            ? 'bg-emerald-500 text-slate-950 ring-1 ring-emerald-200'
                            : 'bg-sky-500/20 text-sky-200 ring-1 ring-sky-400/40 hover:bg-sky-500/35'
                      }`}
                    >
                      <Eye className="h-3.5 w-3.5" />
                      <span>
                        {data.isSurfaceView
                          ? 'Keluar Mode Permukaan'
                          : 'Mendarat / Lihat dari Permukaan'}
                      </span>
                    </button>
                  )}

                  {(data.kind === 'planet' || data.kind === 'dwarf') && (
                    <button
                      type="button"
                      onClick={onAddMoon}
                      className={`inline-flex min-h-[38px] w-full cursor-pointer items-center justify-center gap-2 rounded-xl px-3 py-2 text-xs font-semibold ${
                        isMobile
                          ? 'border border-white/20 bg-white/10 text-white hover:bg-[#0f2447]'
                          : 'bg-white/10 text-slate-100 hover:bg-[#28018a]'
                      }`}
                    >
                      <Plus className={`h-3.5 w-3.5 ${isMobile ? 'text-white' : 'text-sky-300'}`} />
                      <span>Tambah Bulan Mengorbit</span>
                    </button>
                  )}

                  {(data.kind === 'planet' || data.kind === 'dwarf' || data.kind === 'moon') && (
                    <button
                      type="button"
                      onClick={onToggleRings}
                      className={`inline-flex min-h-[38px] w-full cursor-pointer items-center justify-center gap-2 rounded-xl px-3 py-2 text-xs font-semibold text-white ${
                        isMobile
                          ? 'border border-white/20 bg-white/10 hover:bg-[#0f2447]'
                          : 'bg-white/10 hover:bg-[#28018a]'
                      }`}
                    >
                      <Orbit className={`h-3.5 w-3.5 ${isMobile ? 'text-white' : 'text-amber-300'}`} />
                      <span>{data.hasRings ? 'Hapus Cincin' : 'Tambah Cincin'}</span>
                    </button>
                  )}

                  {!isMobile && (
                    <div className="grid grid-cols-2 gap-1.5 pt-1">
                      {!isBlackHole && (
                        <button
                          type="button"
                          onClick={onExplodeThisPlanet}
                          className="inline-flex min-h-[38px] cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-rose-600/90 px-2.5 py-2 text-xs font-bold text-white hover:bg-rose-500"
                        >
                          <Flame className="h-3.5 w-3.5" />
                          <span>Ledakkan</span>
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={onDeleteBody}
                        className={`inline-flex min-h-[38px] cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-white/10 px-2.5 py-2 text-xs font-semibold text-rose-300 hover:bg-rose-900/60 ${
                          isBlackHole ? 'col-span-2' : ''
                        }`}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        <span>Hapus</span>
                      </button>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        </>
      )}
    </aside>
  );
});
