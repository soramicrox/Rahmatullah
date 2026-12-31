interface MyrenthiaCrestProps {
  className?: string;
}

/** Crisp geometric heraldic mark for Myrenthia: weathered crown peaks inside an ironstone shield. */
export function MyrenthiaCrest({className = 'h-12 w-12'}: MyrenthiaCrestProps) {
  return (
    <svg
      viewBox="0 0 64 72"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="myrenthia-gold" x1="12" y1="6" x2="52" y2="66" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#F2D794" />
          <stop offset="52%" stopColor="#C89B49" />
          <stop offset="100%" stopColor="#8B6426" />
        </linearGradient>
      </defs>
      {/* Outer shield frame */}
      <path
        d="M32 4L56 12V34C56 50.2 44.8 61.5 32 68C19.2 61.5 8 50.2 8 34V12L32 4Z"
        fill="rgba(13, 18, 23, 0.72)"
        stroke="url(#myrenthia-gold)"
        strokeWidth="2.2"
      />
      {/* Inner hairline border */}
      <path
        d="M32 9.5L50.5 15.8V33.6C50.5 46.8 41.7 56.1 32 61.7C22.3 56.1 13.5 46.8 13.5 33.6V15.8L32 9.5Z"
        stroke="rgba(242, 215, 148, 0.28)"
        strokeWidth="1"
      />
      {/* Mountain ridge / crown silhouette */}
      <path
        d="M19 42L26 28L32 36L38 24L45 42H19Z"
        stroke="url(#myrenthia-gold)"
        strokeWidth="2"
        strokeLinejoin="round"
        fill="rgba(200, 155, 73, 0.14)"
      />
      {/* Quiet center star diamond */}
      <path
        d="M32 15.5L34.4 19L32 22.5L29.6 19L32 15.5Z"
        fill="url(#myrenthia-gold)"
      />
      {/* Base horizon line */}
      <path
        d="M21 48H43"
        stroke="url(#myrenthia-gold)"
        strokeWidth="1.6"
        strokeLinecap="round"
        opacity="0.85"
      />
    </svg>
  );
}
