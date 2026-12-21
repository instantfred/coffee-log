import { cn } from "@/lib/utils";

/**
 * Custom minimalist 24×24 SVG silhouettes for every brewing method in domain.ts.
 * Keeps a uniform 1.55px stroke weight so icons feel cohesive across cards,
 * lists, and pickers in both Latte and Cold Brew themes.
 */
export function MethodIcon({
  method,
  className,
}: {
  method: string;
  className?: string;
}) {
  const props = {
    "aria-hidden": true as const,
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.55,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
    className: cn("h-5 w-5", className),
  };

  switch (method) {
    case "v60":
      return (
        <svg {...props}>
          <path d="M4.5 5.5h13.5l-5.2 10.5h-3.1L4.5 5.5Z" />
          <path d="M16.8 7.8a2.4 2.4 0 0 1 0 4.8h-1.4" />
          <path d="M6.5 18.5h9.5" />
          <path d="M9 8.5l2.2 4.5" opacity="0.45" />
        </svg>
      );
    case "chemex":
      return (
        <svg {...props}>
          <path d="M7 4h10l-3.3 6.8L17.2 20H6.8l3.5-9.2L7 4Z" />
          <path d="M9.4 11.4h5.2" strokeWidth={2.2} />
        </svg>
      );
    case "kalita":
      return (
        <svg {...props}>
          <path d="M5 6h14l-2 10H7L5 6Z" />
          <path d="M6.5 19h11" />
          <path d="M9.5 9.5v3.5M12 9.5v3.5M14.5 9.5v3.5" opacity="0.45" />
        </svg>
      );
    case "origami":
      return (
        <svg {...props}>
          <path d="M4.5 5.5h15l-4.5 11H9l-4.5-11Z" />
          <path d="M8.5 5.5 10.5 16.5M12 5.5v11M15.5 5.5 13.5 16.5" opacity="0.45" />
          <path d="M7.5 19h9" />
        </svg>
      );
    case "aeropress":
      return (
        <svg {...props}>
          <path d="M8 4h8" />
          <path d="M10.2 4v5h3.6V4" />
          <rect x="7.5" y="9" width="9" height="9" rx="1" />
          <path d="M6 18h12" />
          <path d="M9.5 18v2h5v-2" />
        </svg>
      );
    case "french_press":
      return (
        <svg {...props}>
          <path d="M11.5 3.5v9.5" />
          <circle cx="11.5" cy="3.5" r="0.9" />
          <rect x="6.5" y="7" width="10" height="13" rx="1.5" />
          <path d="M6.5 13h10" />
          <path d="M16.5 9.2H18a2 2 0 0 1 0 4h-1.5" />
        </svg>
      );
    case "clever":
      return (
        <svg {...props}>
          <path d="M5 5h12.5l-2.3 10.5H7.3L5 5Z" />
          <path d="M16.8 7.5a2.3 2.3 0 0 1 0 4.6h-1.1" />
          <path d="M8 15.5v3.5M14.5 15.5v3.5" />
          <path d="M6.5 19h9.5" />
        </svg>
      );
    case "espresso":
      return (
        <svg {...props}>
          <path d="M5.5 9h10.5v4.5a4.5 4.5 0 0 1-4.5 4.5h-1.5a4.5 4.5 0 0 1-4.5-4.5V9Z" />
          <path d="M16 10.5h1.6a2 2 0 0 1 0 4H16" />
          <path d="M4.5 20.2h13" />
          <path d="M7.5 11.5h6.5" opacity="0.4" />
        </svg>
      );
    case "moka_pot":
      return (
        <svg {...props}>
          <path d="M7 6.5h9.5L15 12H8.5L7 6.5Z" />
          <path d="M8.5 12H15l1.8 7.5H6.7L8.5 12Z" />
          <path d="M16 7.8h2.2v4.2H15.6" />
          <path d="M10 6.5 11.8 4.5l1.7 2" />
        </svg>
      );
    case "cold_brew":
      return (
        <svg {...props}>
          <path d="M7 4.5h10l-1.1 14.2a1.5 1.5 0 0 1-1.5 1.3H9.6a1.5 1.5 0 0 1-1.5-1.3L7 4.5Z" />
          <rect x="9.3" y="8.8" width="3.4" height="3.4" rx="0.6" transform="rotate(12 11 10.5)" />
          <rect x="11.3" y="13.5" width="3.1" height="3.1" rx="0.6" transform="rotate(-12 12.8 15)" />
        </svg>
      );
    case "siphon":
      return (
        <svg {...props}>
          <path d="M8 4h8l-1.2 6H9.2L8 4Z" />
          <circle cx="12" cy="14.8" r="3.8" />
          <path d="M12 10v4.8" />
          <path d="M8.5 20.5h7" />
        </svg>
      );
    case "turkish":
      return (
        <svg {...props}>
          <path d="M6.5 8h7.5l1.4 10.5H5.1L6.5 8Z" />
          <path d="M14.2 10.5 20.5 7" />
          <path d="M8 6.5c0-.8.6-1.1.6-1.9M11.2 6.5c0-.8.6-1.1.6-1.9" opacity="0.5" />
        </svg>
      );
    default:
      return (
        <svg {...props}>
          <path d="M5 9.5h11v5a5 5 0 0 1-5 5h-1a5 5 0 0 1-5-5v-5Z" />
          <path d="M16 11h1.5a2.3 2.3 0 0 1 0 4.6H16" />
          <path d="M8.5 6.5c0-.9.7-1.2.7-2M12 6.5c0-.9.7-1.2.7-2" opacity="0.5" />
        </svg>
      );
  }
}
