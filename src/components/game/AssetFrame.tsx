import {useEffect, useRef, useState, type ButtonHTMLAttributes, type ReactNode} from 'react';
import {Loader2, RotateCcw} from 'lucide-react';
import {
  EOC_ASSETS,
  EOC_ASSET_HEIGHT,
  EOC_ASSET_WIDTH,
  getCachedResolvedAssetUrl,
  getLastShownAssetUrl,
  markAssetShown,
  preloadAssetStrict,
} from './assetPreloader';

export {EOC_ASSETS, EOC_ASSET_HEIGHT, EOC_ASSET_WIDTH};

const ASPECT_RATIO = EOC_ASSET_WIDTH / EOC_ASSET_HEIGHT;

interface AssetFrameProps {
  src: string;
  alt: string;
  zIndexClass?: string;
  className?: string;
  fetchPriority?: 'high' | 'low' | 'auto';
  onAssetReady?: (resolvedUrl: string) => void;
  children: ReactNode;
}

/**
 * Aspect-ratio-locked full-viewport container rendering an uploaded 1672x941 WebP
 * (with automatic PNG backup fallback) completely uncropped via explicit viewport-fit
 * sizing + object-fit: contain. Instantaneous when decoded in RAM cache; includes
 * retry UI if a non-cached image fails to load instead of hanging forever.
 */
export function AssetFrame({
  src,
  alt,
  zIndexClass = 'z-30',
  className = '',
  fetchPriority = 'auto',
  onAssetReady,
  children,
}: AssetFrameProps) {
  const outerRef = useRef<HTMLDivElement | null>(null);
  const onAssetReadyRef = useRef(onAssetReady);
  onAssetReadyRef.current = onAssetReady;

  const [boxSize, setBoxSize] = useState<{width: number; height: number} | null>(null);

  // Instantaneous lookup if already decoded in memory
  const cachedUrl = getCachedResolvedAssetUrl(src);
  const [resolvedSrc, setResolvedSrc] = useState<string | null>(() => cachedUrl);
  const [isReady, setIsReady] = useState<boolean>(() => Boolean(cachedUrl));
  const [loadFailed, setLoadFailed] = useState<boolean>(false);
  const [retryNonce, setRetryNonce] = useState<number>(0);
  const [prevSrc, setPrevSrc] = useState<string | null>(() => getLastShownAssetUrl());

  // Measure outer viewport container precisely so the inner 1672:941 stage never crops or shifts
  useEffect(() => {
    const el = outerRef.current;
    if (!el) return;

    const updateSize = (w: number, h: number) => {
      if (w <= 0 || h <= 0) return;
      let fitW = w;
      let fitH = w / ASPECT_RATIO;
      if (fitH > h) {
        fitH = h;
        fitW = h * ASPECT_RATIO;
      }
      setBoxSize({
        width: Math.floor(fitW),
        height: Math.floor(fitH),
      });
    };

    const rect = el.getBoundingClientRect();
    updateSize(rect.width, rect.height);

    if (typeof ResizeObserver !== 'undefined') {
      const observer = new ResizeObserver((entries) => {
        const entry = entries[0];
        if (!entry) return;
        updateSize(entry.contentRect.width, entry.contentRect.height);
      });
      observer.observe(el);
      return () => observer.disconnect();
    }

    const onResize = () => {
      const r = el.getBoundingClientRect();
      updateSize(r.width, r.height);
    };
    window.addEventListener('resize', onResize);
    window.addEventListener('orientationchange', onResize);
    return () => {
      window.removeEventListener('resize', onResize);
      window.removeEventListener('orientationchange', onResize);
    };
  }, []);

  // Load & asynchronously decode target image; keep previous screen visible until ready
  useEffect(() => {
    const alreadyCached = getCachedResolvedAssetUrl(src);
    if (alreadyCached) {
      setResolvedSrc(alreadyCached);
      setIsReady(true);
      setLoadFailed(false);
      setPrevSrc(alreadyCached);
      markAssetShown(alreadyCached);
      onAssetReadyRef.current?.(alreadyCached);
      return;
    }

    let cancelled = false;
    setPrevSrc(getLastShownAssetUrl());
    setIsReady(false);
    setLoadFailed(false);

    void preloadAssetStrict(src, fetchPriority)
      .then((finalUrl) => {
        if (cancelled) return;
        setResolvedSrc(finalUrl);
        setIsReady(true);
        setLoadFailed(false);
        markAssetShown(finalUrl);
        onAssetReadyRef.current?.(finalUrl);
      })
      .catch(() => {
        if (cancelled) return;
        setLoadFailed(true);
      });

    return () => {
      cancelled = true;
    };
  }, [src, fetchPriority, retryNonce]);

  const stageStyle = boxSize
    ? {
        width: `${boxSize.width}px`,
        height: `${boxSize.height}px`,
      }
    : {
        width: `min(100%, calc(100dvh * ${EOC_ASSET_WIDTH} / ${EOC_ASSET_HEIGHT}))`,
        height: `min(100%, calc(100vw * ${EOC_ASSET_HEIGHT} / ${EOC_ASSET_WIDTH}))`,
        aspectRatio: `${EOC_ASSET_WIDTH} / ${EOC_ASSET_HEIGHT}`,
      };

  return (
    <div
      ref={outerRef}
      className={`fixed inset-0 ${zIndexClass} flex h-full w-full items-center justify-center overflow-hidden bg-[radial-gradient(ellipse_at_center,#2B1E11_0%,#140D07_55%,#0D0905_100%)] ${className}`}
    >
      {/* Subtle blurred echo fills 20:9 sidebars on phones while keeping the 16:9 UI 100% uncropped */}
      {resolvedSrc && (
        <img
          src={resolvedSrc}
          alt=""
          aria-hidden="true"
          draggable={false}
          decoding="async"
          className="pointer-events-none absolute inset-0 h-full w-full scale-110 select-none object-cover opacity-75 blur-xl brightness-90"
        />
      )}
      <div className="relative shrink-0 shadow-[0_0_48px_rgba(0,0,0,0.85)]" style={stageStyle}>
        {/* Keep previously decoded screen visible underneath while the next image decodes */}
        {!isReady && prevSrc && (
          <img
            src={prevSrc}
            alt=""
            aria-hidden="true"
            draggable={false}
            decoding="async"
            className="pointer-events-none absolute inset-0 block h-full w-full select-none object-contain opacity-85"
          />
        )}

        {/* Current screen artwork (object-contain inside exact 1672:941 box = zero cropping!) */}
        {resolvedSrc && (
          <img
            src={resolvedSrc}
            alt={alt}
            draggable={false}
            decoding="async"
            fetchPriority={fetchPriority}
            className={`pointer-events-none absolute inset-0 block h-full w-full select-none object-contain transition-opacity duration-200 ${
              isReady ? 'opacity-100' : 'opacity-0'
            }`}
          />
        )}

        {/* Interactive hitboxes & dynamic overlays only become visible/clickable once decoded */}
        <div
          className={`absolute inset-0 transition-opacity duration-200 ${
            isReady ? 'opacity-100' : 'pointer-events-none opacity-0'
          }`}
        >
          {children}
        </div>

        {/* Sleek themed loading or retry badge while a non-cached screen downloads/decodes */}
        {!isReady && (
          <div className="absolute inset-0 z-20 flex items-center justify-center bg-[#120B05]/35">
            {loadFailed ? (
              <div className="flex flex-col items-center gap-2.5 rounded-lg border-2 border-[#D4A449]/90 bg-gradient-to-b from-[#2A1D10]/95 to-[#160F08]/95 px-6 py-4 text-center shadow-[0_8px_28px_rgba(0,0,0,0.8)]">
                <span className="eoc-font-display text-xs font-bold tracking-wider text-[#F7E5B8] sm:text-sm">
                  Unable to load screen artwork
                </span>
                <button
                  type="button"
                  onClick={() => setRetryNonce((n) => n + 1)}
                  className="eoc-btn-gold eoc-font-display inline-flex cursor-pointer items-center gap-1.5 rounded-md px-4 py-1.5 text-xs font-extrabold"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  <span>Retry</span>
                </button>
              </div>
            ) : (
              <div className="pointer-events-none flex items-center gap-2.5 rounded-lg border-2 border-[#D4A449]/85 bg-gradient-to-b from-[#2A1D10]/95 to-[#160F08]/95 px-5 py-2.5 shadow-[0_8px_28px_rgba(0,0,0,0.75)]">
                <Loader2 className="h-5 w-5 animate-spin text-[#F5C64E]" />
                <span className="eoc-font-display text-xs font-bold tracking-wider text-[#F7E5B8] sm:text-sm">
                  {src === EOC_ASSETS.loading ? 'Opening Empire of Crowns...' : 'Loading Screen...'}
                </span>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

interface AssetHitboxProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  left: string;
  top: string;
  width: string;
  height: string;
  active?: boolean;
  roundedClass?: string;
  /** Optional CSS clip-path so hover/active sheen matches pointed ribbon buttons seamlessly. */
  clipPath?: string;
  /** Subtle golden sheen on hover/focus; completely transparent at rest. */
  variant?: 'gold' | 'crimson' | 'subtle' | 'none';
}

export function AssetHitbox({
  left,
  top,
  width,
  height,
  active = false,
  roundedClass = 'rounded-[6px]',
  clipPath,
  variant = 'gold',
  className = '',
  type = 'button',
  style,
  ...rest
}: AssetHitboxProps) {
  const ringFocus = clipPath
    ? 'focus-visible:outline-none focus-visible:bg-[#ffe394]/18'
    : 'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ffd873]/85';

  const variantClasses =
    variant === 'crimson'
      ? `[@media(hover:hover)]:hover:bg-[#ffcf6e]/14 active:bg-[#ffcf6e]/20 ${clipPath ? '' : '[@media(hover:hover)]:hover:shadow-[inset_0_0_0_2px_rgba(255,214,120,0.68),0_0_14px_rgba(245,178,56,0.38)]'} ${ringFocus}`
      : variant === 'subtle'
        ? `[@media(hover:hover)]:hover:bg-[#ffe599]/12 active:bg-[#ffe599]/18 ${clipPath ? '' : '[@media(hover:hover)]:hover:shadow-[inset_0_0_0_1.5px_rgba(255,216,115,0.5)]'} ${ringFocus}`
        : variant === 'none'
          ? ringFocus
          : `[@media(hover:hover)]:hover:bg-[#ffd66b]/12 active:bg-[#ffd66b]/20 ${clipPath ? '' : '[@media(hover:hover)]:hover:shadow-[inset_0_0_0_2px_rgba(255,214,107,0.62),0_0_12px_rgba(245,178,56,0.34)]'} ${ringFocus}`;

  const activeClasses = active
    ? 'shadow-[inset_0_0_0_2px_#ffe27d,0_0_14px_rgba(255,204,76,0.72)]'
    : '';

  return (
    <button
      type={type}
      style={{left, top, width, height, ...(clipPath ? {clipPath} : {}), ...style}}
      className={`absolute cursor-pointer bg-transparent transition-[box-shadow,background-color,transform] duration-150 active:scale-[0.985] ${clipPath ? '' : roundedClass} ${variantClasses} ${activeClasses} ${className}`}
      {...rest}
    />
  );
}
