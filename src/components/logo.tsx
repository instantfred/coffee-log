/**
 * Coffee Log brand mark — matches the app icon (`src/app/icon.svg`):
 * top-down espresso cup in cream on a specialty olive squircle.
 */
export function Logo({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 512 512"
      fill="none"
      className={className}
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <rect width="512" height="512" rx="112" fill="#59613E" />
      <rect x="348" y="224" width="64" height="64" rx="20" fill="#F6EACB" />
      <circle cx="236" cy="256" r="136" fill="#F6EACB" />
      <circle cx="236" cy="256" r="100" fill="#382214" />
    </svg>
  );
}
