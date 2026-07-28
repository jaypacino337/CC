/** Header mark. Drawn inline so it picks up the terminal palette. */
export function Logo({ size = 22 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden="true">
      <g
        fill="none"
        stroke="var(--blue)"
        strokeWidth="3.4"
        strokeLinejoin="round"
        strokeLinecap="round"
      >
        <path d="M14 26 L14 12 L26 20" />
        <path d="M50 26 L50 12 L38 20" />
        <path d="M14 26 C14 44, 22 52, 32 52 C42 52, 50 44, 50 26" />
      </g>
      <circle cx="24" cy="33" r="2.8" fill="var(--red)" />
      <circle cx="40" cy="33" r="2.8" fill="var(--red)" />
    </svg>
  )
}

/** Side-profile cat silhouette used for the drifting background. */
export function CatSilhouette({ size = 90 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={(size * 48) / 80}
      viewBox="0 0 80 48"
      fill="currentColor"
      aria-hidden="true"
    >
      <path d="M8 32 C1 28, 3 12, 12 12 C9 16, 8 22, 12 26 Z" />
      <ellipse cx="34" cy="27" rx="22" ry="10.5" />
      <circle cx="60" cy="19" r="9.5" />
      <path d="M51.5 14 L52.5 4 L59 11.5 Z" />
      <path d="M61.5 11.5 L68 4 L68.5 14 Z" />
      <rect x="17" y="34" width="4.4" height="13" rx="2" />
      <rect x="27" y="34" width="4.4" height="13" rx="2" />
      <rect x="43" y="34" width="4.4" height="13" rx="2" />
      <rect x="52" y="34" width="4.4" height="13" rx="2" />
    </svg>
  )
}
