import {useEffect, useState, type RefObject} from 'react';

export type ViewportTier = 'mobile' | 'tablet' | 'desktop';

export interface EditorialViewportMetrics {
  width: number;
  height: number;
  tier: ViewportTier;
  headerHeight: number;
  headerIsFixed: boolean;
  stickyTopOffset: number;
  prefersReducedMotion: boolean;
  parallaxScale: number;
}

function readViewportMetrics(): EditorialViewportMetrics {
  if (typeof window === 'undefined') {
    return {
      width: 1440,
      height: 900,
      tier: 'desktop',
      headerHeight: 68,
      headerIsFixed: true,
      stickyTopOffset: 88,
      prefersReducedMotion: false,
      parallaxScale: 1,
    };
  }

  const width = window.innerWidth;
  const height = window.innerHeight;
  const tier: ViewportTier =
    width >= 1024 ? 'desktop' : width >= 640 ? 'tablet' : 'mobile';

  const headerEl = document.querySelector('header');
  let headerHeight = 0;
  let headerIsFixed = false;
  if (headerEl) {
    const cs = window.getComputedStyle(headerEl);
    headerIsFixed = cs.position === 'fixed';
    headerHeight = Math.ceil(headerEl.getBoundingClientRect().height);
  }

  const stickyTopOffset = headerIsFixed
    ? headerHeight + (tier === 'desktop' ? 20 : 10)
    : 8;

  const prefersReducedMotion = window.matchMedia(
    '(prefers-reduced-motion: reduce)',
  ).matches;

  const parallaxScale = prefersReducedMotion
    ? 0
    : tier === 'desktop'
      ? 1
      : tier === 'tablet'
        ? 0.65
        : 0.42;

  return {
    width,
    height,
    tier,
    headerHeight,
    headerIsFixed,
    stickyTopOffset,
    prefersReducedMotion,
    parallaxScale,
  };
}

export function useEditorialViewport(): EditorialViewportMetrics {
  const [metrics, setMetrics] = useState<EditorialViewportMetrics>(() =>
    readViewportMetrics(),
  );

  useEffect(() => {
    const update = () => setMetrics(readViewportMetrics());
    update();

    const headerEl = document.querySelector('header');
    let resizeObserver: ResizeObserver | null = null;
    if (headerEl && typeof ResizeObserver !== 'undefined') {
      resizeObserver = new ResizeObserver(update);
      resizeObserver.observe(headerEl);
    }

    const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    motionQuery.addEventListener('change', update);
    window.addEventListener('resize', update, {passive: true});

    return () => {
      resizeObserver?.disconnect();
      motionQuery.removeEventListener('change', update);
      window.removeEventListener('resize', update);
    };
  }, []);

  return metrics;
}

export function useAdaptiveStickyPanel(
  panelRef: RefObject<HTMLElement | null>,
  metrics: EditorialViewportMetrics,
  options: {
    mode: 'desktop' | 'compact';
    maxHeightRatio: number;
    minRemainingHeight: number;
    minViewportHeight: number;
  },
) {
  const [panelHeight, setPanelHeight] = useState(0);

  useEffect(() => {
    const el = panelRef.current;
    if (!el) return;

    const measure = () => {
      setPanelHeight(Math.ceil(el.getBoundingClientRect().height));
    };
    measure();

    if (typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [panelRef, metrics.width, metrics.height]);

  const effectiveHeight = panelHeight;
  const remainingHeight =
    metrics.height - metrics.stickyTopOffset - effectiveHeight;

  const isPinned =
    metrics.height >= options.minViewportHeight &&
    (effectiveHeight === 0 ||
      (effectiveHeight <= metrics.height * options.maxHeightRatio &&
        remainingHeight >= options.minRemainingHeight));

  return {
    isPinned,
    panelHeight: effectiveHeight,
    stickyTopOffset: metrics.stickyTopOffset,
  };
}
