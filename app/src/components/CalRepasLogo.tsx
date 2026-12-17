interface CalRepasLogoProps {
  size?: number;
}

export function CalRepasLogo({ size = 24 }: CalRepasLogoProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 60 60" fill="none" aria-label="Logo CalRepas">
      <path d="M10 18V12C10 10.8954 10.8954 10 12 10H18" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" />
      <path d="M42 10H48C49.1046 10 50 10.8954 50 12V18" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" />
      <path d="M10 42V48C10 49.1046 10.8954 50 12 50H18" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" />
      <path d="M42 50H48C49.1046 50 50 49.1046 50 48V42" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" />
      <circle cx="30" cy="30" r="13" stroke="#2FBF71" strokeWidth="3.5" />
      <path
        d="M26 23V28C26 29.6569 27.3431 31 29 31H31C32.6569 31 34 29.6569 34 28V23M30 23V37"
        stroke="currentColor"
        strokeWidth="3"
        strokeLinecap="round"
      />
    </svg>
  );
}
