import type { ReactNode } from 'react'

const PATHS = {
  play: <path d="M8 5.5v13l10.5-6.5z" fill="currentColor" />,
  stop: <rect x="6.5" y="6.5" width="11" height="11" rx="1.5" fill="currentColor" />,
  mic: <path d="M12 3.5a3 3 0 0 0-3 3v5a3 3 0 0 0 6 0v-5a3 3 0 0 0-3-3zM5.5 11.5a6.5 6.5 0 0 0 13 0M12 18v3" />,
  home: <path d="M4 11l8-7 8 7v8.5h-5.5V14h-5v5.5H4z" />,
  tone: <path d="M3 7h6M14 10l6-6M3 14q3 7 6 1M14 14l6 6" />,
  cards: <path d="M7 7.5h12.5v12H7zM4.5 16V4.5H17" />,
  settings: <path d="M4 7h9M17 7h3M4 17h3M11 17h9M15 4.5v5M9 14.5v5" />,
  close: <path d="M6 6l12 12M18 6L6 18" />,
  back: <path d="M14.5 5l-7 7 7 7" />,
  check: <path d="M5 12.5l4.5 4.5L19 7" />,
  book: <path d="M5 5.5A2 2 0 0 1 7 3.5h12v14H7a2 2 0 0 0-2 2zM5 19.5a2 2 0 0 0 2 1.5h12v-3.5M9 8h6" />,
  flame: <path d="M12.5 2.5c.8 4.200 6.500 5.800 6.500 11.700a7 7 0 0 1-14 0c0-2.900 1.400-4.900 3-6.200.1 1.900.8 3 1.900 3.300 1.300-2.600.2-5.700 2.600-8.800z" fill="currentColor" />,
  star: <path d="M12 3.500l2.600 5.400 5.900.8-4.300 4.100 1 5.900L12 16.900l-5.200 2.800 1-5.900L3.500 9.700l5.900-.8z" fill="currentColor" />,
  search: <path d="M10.500 4a6.500 6.500 0 1 0 0 13 6.500 6.500 0 0 0 0-13zM15.300 15.300L20 20" />,
  talk: <path d="M4 5h16v11H11l-4.500 4V16H4zM8.500 10.500h7" />,
  number: <path d="M9.500 4L7.500 20M16.500 4L14.500 20M4.500 9h15.500M4 15h15.500" />,
  ear: <path d="M7 9.500a5.200 5.200 0 0 1 10.400 0c0 3.600-3.400 4.300-3.400 7.500a3 3 0 0 1-5.600 1.500M10 10a2.200 2.200 0 0 1 4.400 0c0 1.500-1.900 1.900-1.900 3.400" />,
  puzzle: <path d="M4 8h4.500a2.200 2.200 0 1 1 4 0H17v4.500a2.200 2.200 0 1 1 0 4V20H4z" />,
  next: <path d="M9.5 5l7 7-7 7" />,
} satisfies Record<string, ReactNode>

export type IconName = keyof typeof PATHS

export function Icon({ name, className = 'size-6' }: { name: IconName; className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      className={`shrink-0 ${className}`}
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {PATHS[name]}
    </svg>
  )
}
