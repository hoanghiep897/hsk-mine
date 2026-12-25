import type { ReactNode } from 'react'
import { Link, NavLink } from 'react-router'
import { Icon, type IconName } from './icons'

const NAV: readonly { to: string; label: string; icon: IconName }[] = [
  { to: '/', label: 'Trang chủ', icon: 'home' },
  { to: '/luyen-thanh', label: 'Luyện thanh', icon: 'tone' },
  { to: '/on-tap', label: 'Ôn tập', icon: 'cards' },
  { to: '/cai-dat', label: 'Cài đặt', icon: 'settings' },
]

const COLUMN = 'mx-auto w-full max-w-lg px-5'

/** Màn hình chính, có thanh điều hướng ở dưới. */
export function TabPage({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-dvh flex-col">
      <main className={`${COLUMN} flex-1 pt-[max(1.5rem,env(safe-area-inset-top))] pb-8`}>{children}</main>
      <nav className="sticky bottom-0 border-t border-line bg-surface pb-[env(safe-area-inset-bottom)]">
        <ul className="mx-auto flex max-w-lg">
          {NAV.map(({ to, label, icon }) => (
            <li key={to} className="flex-1">
              <NavLink
                to={to}
                className={({ isActive }) =>
                  `flex min-h-16 flex-col items-center justify-center gap-0.5 text-sm font-medium ${isActive ? 'text-brand' : 'text-muted'}`
                }
              >
                <Icon name={icon} />
                {label}
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>
    </div>
  )
}

type ExerciseProps = {
  title: string
  closeTo: string
  /** Bước hiện tại, tính từ 0. */
  step: number
  total: number
  children: ReactNode
  /** Nút bấm chính, luôn nằm sát ngón cái. */
  footer: ReactNode
}

/** Màn hình luyện tập: không có thanh điều hướng, nút chính ghim ở đáy. */
export function ExercisePage({ title, closeTo, step, total, children, footer }: ExerciseProps) {
  const progress = total === 0 ? 0 : Math.min(step, total) / total
  return (
    <div className="flex min-h-dvh flex-col">
      <header className={`${COLUMN} pt-[max(0.5rem,env(safe-area-inset-top))]`}>
        <div className="flex min-h-14 items-center gap-2">
          <Link to={closeTo} aria-label="Đóng" className="-ml-3 grid size-14 place-items-center rounded-2xl text-muted">
            <Icon name="close" />
          </Link>
          <h1 className="flex-1 text-lg font-bold">{title}</h1>
          <span className="text-base tabular-nums text-muted">
            {Math.min(step + 1, total)}/{total}
          </span>
        </div>
        <div className="h-1.5 overflow-hidden rounded-full bg-sunken">
          <div
            className="h-full origin-left rounded-full bg-brand transition-transform duration-300"
            style={{ transform: `scaleX(${progress})` }}
          />
        </div>
      </header>
      <main className={`${COLUMN} flex flex-1 flex-col py-6`}>{children}</main>
      <footer className="sticky bottom-0 border-t border-line bg-page">
        <div className={`${COLUMN} pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]`}>{footer}</div>
      </footer>
    </div>
  )
}
