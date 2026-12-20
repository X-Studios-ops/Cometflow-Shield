
export function ShieldLogo({ size = 28 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg" aria-label="Cometflow Shield logo">
      <path
        d="M32 4 L56 14 V34 C56 46 46 56 32 60 C18 56 8 46 8 34 V14 Z"
        fill="#0f172a"
      />
      <path
        d="M32 12 L50 19.5 V34 C50 43 42 51 32 54 C22 51 14 43 14 34 V19.5 Z"
        fill="#ffffff"
        fillOpacity="0.08"
      />
      <path
        d="M24 31 L30 37 L41 26"
        stroke="#ffffff"
        strokeWidth="4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
