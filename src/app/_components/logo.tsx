// The Expi Track mark: the "Sorted E", an E of a spine and three arms of different lengths,
// every cut the same 45° slash. Drawn from the small-size cut (thicker bars, wider gap), which
// reads best at header and icon sizes. Decorative wherever the name is also shown.

/** The mark alone, in the current text colour: ink in light mode, white in dark. */
export function LogoMark({ className }: { className?: string }) {
  return (
    <svg aria-hidden="true" viewBox="44 36 172 184" fill="currentColor" className={className}>
      <path d="M44 84 L92 36 V220 H44 Z M106 36 H216 L168 84 H106 Z M106 104 H182 L134 152 H106 Z M106 172 H200 L152 220 H106 Z" />
    </svg>
  );
}

/**
 * The mark on an app-icon tile, as on the home screen: ink with a white mark, flipping to
 * white with an ink mark in dark mode. Size it with `className` (for example size-14).
 */
export function AppIconTile({ className = "" }: { className?: string }) {
  return (
    <span
      aria-hidden="true"
      // 22.5 % corners: the iOS app-icon shape at any size.
      className={`inline-flex shrink-0 items-center justify-center rounded-[22.5%] bg-ink text-on-ink shadow-card ${className}`}
    >
      <LogoMark className="h-[56%] w-auto" />
    </span>
  );
}
