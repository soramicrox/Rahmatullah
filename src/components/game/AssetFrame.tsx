import type {ButtonHTMLAttributes, ReactNode} from 'react';

/** Exact native dimensions shared by all 8 uploaded UI PNG assets. */
export const EOC_ASSET_WIDTH = 1672;
export const EOC_ASSET_HEIGHT = 941;

export const EOC_ASSETS = {
  loading: '/assets/aistudio/All_loading_screen_7b51bf01.png',
  mainMenu: '/assets/aistudio/main_menu_4e6c3b2d.png',
  selectMode: '/assets/aistudio/select_game_mode_677feccc.png',
  createProfile: '/assets/aistudio/pemilihan_karakter_75bc58db.png',
  lordSelection: '/assets/aistudio/lord_selection_c6fe76e4.png',
  mapSelection: '/assets/aistudio/maps_selection_f03bf0ce.png',
  skirmishSetup: '/assets/aistudio/skirmish_setup_3e925b73.png',
  options: '/assets/aistudio/options_menu_ba95808b.png',
} as const;

interface AssetFrameProps {
  src: string;
  alt: string;
  zIndexClass?: string;
  className?: string;
  children: ReactNode;
}

/**
 * Aspect-ratio-locked full-viewport container rendering an uploaded 1672x941 PNG
 * verbatim with zero cropping, distortion, or CSS redrawing. All percentage-positioned
 * child hitboxes align pixel-accurately at every desktop and mobile landscape size.
 */
export function AssetFrame({
  src,
  alt,
  zIndexClass = 'z-30',
  className = '',
  children,
}: AssetFrameProps) {
  return (
    <div
      className={`fixed inset-0 ${zIndexClass} flex items-center justify-center overflow-hidden bg-[#0D0905] ${className}`}
    >
      <div
        className="relative w-full max-w-full overflow-hidden"
        style={{
          aspectRatio: `${EOC_ASSET_WIDTH} / ${EOC_ASSET_HEIGHT}`,
          maxHeight: '100dvh',
          maxWidth: `calc(100dvh * ${EOC_ASSET_WIDTH} / ${EOC_ASSET_HEIGHT})`,
        }}
      >
        <img
          src={src}
          alt={alt}
          draggable={false}
          className="pointer-events-none block h-full w-full select-none object-fill"
        />
        {children}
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
  variant = 'gold',
  className = '',
  type = 'button',
  ...rest
}: AssetHitboxProps) {
  const variantClasses =
    variant === 'crimson'
      ? 'hover:bg-[#ffcf6e]/10 hover:shadow-[inset_0_0_0_2px_rgba(255,214,120,0.65),0_0_16px_rgba(245,178,56,0.45)] focus-visible:outline-none focus-visible:shadow-[inset_0_0_0_2px_#ffd873]'
      : variant === 'subtle'
        ? 'hover:bg-[#ffe599]/12 hover:shadow-[inset_0_0_0_1.5px_rgba(255,216,115,0.5)] focus-visible:outline-none focus-visible:shadow-[inset_0_0_0_1.5px_#ffd873]'
        : variant === 'none'
          ? 'focus-visible:outline-none focus-visible:shadow-[inset_0_0_0_1.5px_#ffd873]'
          : 'hover:bg-[#ffd66b]/12 hover:shadow-[inset_0_0_0_2px_rgba(255,214,107,0.65),0_0_14px_rgba(245,178,56,0.42)] focus-visible:outline-none focus-visible:shadow-[inset_0_0_0_2px_#ffd873]';

  const activeClasses = active
    ? 'shadow-[inset_0_0_0_2.5px_#ffe27d,0_0_18px_rgba(255,204,76,0.85)]'
    : '';

  return (
    <button
      type={type}
      style={{left, top, width, height}}
      className={`absolute cursor-pointer bg-transparent transition-[box-shadow,background-color] duration-150 ${roundedClass} ${variantClasses} ${activeClasses} ${className}`}
      {...rest}
    />
  );
}
