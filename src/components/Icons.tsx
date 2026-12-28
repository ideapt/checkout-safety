import type { SVGProps } from 'react'

/**
 * Icons.tsx — 손으로 그린 1.5px 선 아이콘. 이모지·아이콘 폰트를 쓰지 않는다.
 * 24×24 격자, currentColor, 장식은 최소로.
 */

type IconName =
  | 'bed' | 'tent' | 'bowl' | 'cup' | 'dumbbell' | 'steam' | 'cross' | 'paw' | 'pin'
  | 'arrow-right' | 'arrow-up-right' | 'check' | 'print' | 'link' | 'copy' | 'search'
  | 'door' | 'extinguisher' | 'ladder' | 'quake' | 'droplet' | 'wheelchair' | 'parking'
  | 'camera' | 'pulse' | 'flame' | 'waves' | 'child' | 'alert' | 'info' | 'book' | 'leaf'
  | 'calendar' | 'download' | 'clock'

const paths: Record<IconName, React.ReactNode> = {
  bed: (
    <>
      <path d="M3 19V7" />
      <path d="M3 15h18v4" />
      <path d="M21 15v-3a2 2 0 0 0-2-2H11v5" />
      <circle cx="7" cy="12" r="1.6" />
      <path d="M3 11h2" />
    </>
  ),
  tent: (
    <>
      <path d="M12 4 3 20h18L12 4Z" />
      <path d="M12 10 8 20" />
      <path d="M12 10l4 10" />
    </>
  ),
  bowl: (
    <>
      <path d="M4 11h16a8 8 0 0 1-16 0Z" />
      <path d="M8 7c0-1 1-1 1-2s-1-1-1-2" />
      <path d="M12 7c0-1 1-1 1-2s-1-1-1-2" />
      <path d="M16 7c0-1 1-1 1-2s-1-1-1-2" />
    </>
  ),
  cup: (
    <>
      <path d="M5 8h12v7a4 4 0 0 1-4 4H9a4 4 0 0 1-4-4V8Z" />
      <path d="M17 10h2a2 2 0 0 1 0 4h-2" />
      <path d="M8 4v1M12 4v1" />
    </>
  ),
  dumbbell: (
    <>
      <path d="M7 8v8M4 10v4M17 8v8M20 10v4" />
      <path d="M7 12h10" />
    </>
  ),
  steam: (
    <>
      <path d="M8 20c0-2 1-2 1-4s-1-2-1-4 1-2 1-4" />
      <path d="M12 20c0-2 1-2 1-4s-1-2-1-4 1-2 1-4" />
      <path d="M16 20c0-2 1-2 1-4s-1-2-1-4 1-2 1-4" />
    </>
  ),
  cross: (
    <>
      <path d="M9 4h6v5h5v6h-5v5H9v-5H4V9h5V4Z" />
    </>
  ),
  paw: (
    <>
      <circle cx="7" cy="9" r="1.5" />
      <circle cx="11" cy="6" r="1.5" />
      <circle cx="15.5" cy="7" r="1.5" />
      <circle cx="18.5" cy="10.5" r="1.4" />
      <path d="M8 16.5c0-2.5 2-4 4.5-4s4.5 1.5 4.5 4c0 1.8-1.4 3-3.2 3-1 0-1.6-.4-2.3-.4s-1.3.4-2.3.4c-1.8 0-3.2-1.2-3.2-3Z" />
    </>
  ),
  pin: (
    <>
      <path d="M12 21s7-5.5 7-11a7 7 0 1 0-14 0c0 5.5 7 11 7 11Z" />
      <circle cx="12" cy="10" r="2.4" />
    </>
  ),
  'arrow-right': (
    <>
      <path d="M4 12h15" />
      <path d="m13 6 6 6-6 6" />
    </>
  ),
  'arrow-up-right': (
    <>
      <path d="M7 17 17 7" />
      <path d="M8 7h9v9" />
    </>
  ),
  check: <path d="m5 12.5 4.5 4.5L19 7.5" />,
  print: (
    <>
      <path d="M7 9V4h10v5" />
      <path d="M7 18H5a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2" />
      <path d="M7 14h10v6H7z" />
    </>
  ),
  link: (
    <>
      <path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1" />
      <path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1" />
    </>
  ),
  copy: (
    <>
      <rect x="8" y="8" width="11" height="12" rx="1" />
      <path d="M5 16V5a1 1 0 0 1 1-1h9" />
    </>
  ),
  search: (
    <>
      <circle cx="10.5" cy="10.5" r="6" />
      <path d="m15.5 15.5 4.5 4.5" />
    </>
  ),
  door: (
    <>
      <path d="M5 21h14" />
      <path d="M7 21V4h8v17" />
      <path d="M15 3h4v18" />
      <path d="M11.5 12.5h.01" />
      <path d="M2 12h3M2.7 10 4.7 12l-2 2" />
    </>
  ),
  extinguisher: (
    <>
      <path d="M9 10h5v10H9z" />
      <path d="M10 10V7h3v3" />
      <path d="M11.5 7V4h3" />
      <path d="M14.5 4c1.5 0 2.5 1 3 2.5" />
      <path d="M8 12H6l-1 2" />
      <path d="M11.5 13v4" />
    </>
  ),
  ladder: (
    <>
      <path d="M7 3v18M17 3v18" />
      <path d="M7 7h10M7 12h10M7 17h10" />
      <path d="M12 12v9" />
    </>
  ),
  quake: (
    <>
      <path d="M2 12h4l2-6 4 12 3-9 2 3h5" />
    </>
  ),
  droplet: (
    <>
      <path d="M12 3s6 6.5 6 11a6 6 0 0 1-12 0c0-4.5 6-11 6-11Z" />
      <path d="M9 15a3 3 0 0 0 3 3" />
    </>
  ),
  wheelchair: (
    <>
      <circle cx="10" cy="4.5" r="1.5" />
      <path d="M9 8v5h5l3 6" />
      <path d="M14 13h4" />
      <path d="M9 13a5 5 0 1 0 5 7" />
    </>
  ),
  parking: (
    <>
      <rect x="4" y="4" width="16" height="16" rx="2" />
      <path d="M9.5 17V7h3.5a3 3 0 0 1 0 6h-3.5" />
    </>
  ),
  camera: (
    <>
      <path d="M4 8h3l1.5-2.5h7L17 8h3v11H4z" />
      <circle cx="12" cy="13.5" r="3.2" />
    </>
  ),
  pulse: (
    <>
      <path d="M3 12h4l2-5 4 10 2-5h6" />
    </>
  ),
  flame: (
    <>
      <path d="M12 3c1 4 5 5 5 10a5 5 0 0 1-10 0c0-2 1-3 2-4 0 2 1 3 2 3 0-3-1-5 1-9Z" />
    </>
  ),
  waves: (
    <>
      <path d="M2 9c2 0 2-2 5-2s3 2 5 2 2-2 5-2 3 2 5 2" />
      <path d="M2 15c2 0 2-2 5-2s3 2 5 2 2-2 5-2 3 2 5 2" />
    </>
  ),
  child: (
    <>
      <circle cx="12" cy="5" r="2" />
      <path d="M12 7v6l-3 3M12 13l3 3" />
      <path d="m8 21 2-5M16 21l-1-5" />
    </>
  ),
  alert: (
    <>
      <path d="M12 4 3 20h18L12 4Z" />
      <path d="M12 10v5M12 17.5h.01" />
    </>
  ),
  info: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 11v5M12 8h.01" />
    </>
  ),
  book: (
    <>
      <path d="M4 5a2 2 0 0 1 2-2h13v17H6a2 2 0 0 0-2 2V5Z" />
      <path d="M4 19a2 2 0 0 1 2-2h13" />
    </>
  ),
  leaf: (
    <>
      <path d="M5 19c0-9 6-14 15-14 0 9-5 15-14 15" />
      <path d="M5 19c3-5 7-8 11-10" />
    </>
  ),
  calendar: (
    <>
      <rect x="3.5" y="5" width="17" height="15" rx="2" />
      <path d="M3.5 10h17M8 3v4M16 3v4" />
    </>
  ),
  download: (
    <>
      <path d="M12 4v11" />
      <path d="m7.5 11 4.5 4.5 4.5-4.5" />
      <path d="M5 20h14" />
    </>
  ),
  clock: (
    <>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M12 7.5V12l3 2" />
    </>
  ),
}

export function Icon({
  name,
  size = 20,
  strokeWidth = 1.5,
  ...rest
}: { name: string; size?: number; strokeWidth?: number } & Omit<SVGProps<SVGSVGElement>, 'name'>) {
  const node = paths[name as IconName] ?? paths.pin
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
      {...rest}
    >
      {node}
    </svg>
  )
}

/** 항목(topic) id → 아이콘 이름 */
export const TOPIC_ICONS: Record<string, string> = {
  'fire-exit': 'door',
  'fire-equipment': 'extinguisher',
  'evac-ladder': 'ladder',
  earthquake: 'quake',
  hygiene: 'droplet',
  'food-safety': 'bowl',
  allergy: 'leaf',
  accessibility: 'wheelchair',
  parking: 'parking',
  cctv: 'camera',
  aed: 'pulse',
  'gas-electric': 'flame',
  water: 'waves',
  child: 'child',
  pet: 'paw',
}

export function PlaceTypeIcon({ id, size = 22 }: { id: string; size?: number }) {
  const map: Record<string, IconName> = {
    stay: 'bed',
    camping: 'tent',
    dining: 'bowl',
    cafe: 'cup',
    fitness: 'dumbbell',
    spa: 'steam',
    clinic: 'cross',
    pet: 'paw',
    generic: 'pin',
  }
  return <Icon name={map[id] ?? 'pin'} size={size} />
}

export function TopicIcon({ id, size = 20 }: { id: string; size?: number }) {
  return <Icon name={TOPIC_ICONS[id] ?? 'alert'} size={size} />
}
