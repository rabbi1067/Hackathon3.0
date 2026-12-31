"use client";

interface BrandLogoProps {
  size?: number;
  className?: string;
}

/**
 * Unified ShrutiSathi brand mark: an open book paired with a voice/listening arc,
 * rendered in the locked Forest (#0e5c45) + Marigold (#f5b82e) + Mint (#86d8a6) palette.
 */
export function BrandLogo({ size = 34, className = "" }: BrandLogoProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 40 40"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className={`shrink-0 ${className}`}
    >
      <rect width="40" height="40" rx="11" fill="#0e5c45" />
      <rect x="0.75" y="0.75" width="38.5" height="38.5" rx="10.25" stroke="#86d8a6" strokeOpacity="0.28" strokeWidth="1.5" />
      {/* Open book wings */}
      <path
        d="M9.5 15.5C9.5 14.4 10.4 13.5 11.5 13.5H16.5C18.4 13.5 20 15.1 20 17V27.2C19 26.4 17.8 26 16.5 26H11.5C10.4 26 9.5 25.1 9.5 24V15.5Z"
        stroke="#86d8a6"
        strokeWidth="2.1"
        strokeLinejoin="round"
      />
      <path
        d="M30.5 15.5C30.5 14.4 29.6 13.5 28.5 13.5H23.5C21.6 13.5 20 15.1 20 17V27.2C21 26.4 22.2 26 23.5 26H28.5C29.6 26 30.5 25.1 30.5 24V15.5Z"
        stroke="#86d8a6"
        strokeWidth="2.1"
        strokeLinejoin="round"
      />
      {/* Voice / listening arc in marigold */}
      <path
        d="M15.8 11C17 9.6 18.4 9 20 9C21.6 9 23 9.6 24.2 11"
        stroke="#f5b82e"
        strokeWidth="2.2"
        strokeLinecap="round"
      />
      <circle cx="20" cy="20.2" r="2.1" fill="#f5b82e" />
    </svg>
  );
}
