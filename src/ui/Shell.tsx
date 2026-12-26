import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Link, NavLink } from 'react-router'
import { Button, ButtonLink } from './Button'
import { Icon, type IconName } from './icons'

const NAV: readonly { to: string; label: string; icon: IconName }[] = [
  { to: '/', label: 'Học', icon: 'home' },
  { to: '/luyen-tap', label: 'Luyện tập', icon: 'cards' },
  { to: '/so-cau', label: 'Sổ câu', icon: 'book' },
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
  /** Tô nền phần đáy theo kết quả câu trả lời. */
  tone?: 'good' | 'bad'
  /** Có thì bấm Đóng sẽ hỏi lại trước khi thoát. */
  confirmExit?: string
  /** Ẩn số bước, chỉ để thanh tiến độ, cho đỡ thấy dài. */
  isCountHidden?: boolean
}

const FOOTER_TONES = { good: 'border-good bg-good-bg', bad: 'border-bad bg-bad-bg' } as const

const CLOSE_LOOK = '-ml-3 grid size-14 place-items-center rounded-2xl text-muted'

function LeaveDialog({ message, closeTo, onStay }: { message: string; closeTo: string; onStay: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null)
  useEffect(() => dialog.current?.showModal(), [])
  return (
    <dialog
      ref={dialog}
      onClose={onStay}
      className="mx-auto mt-auto mb-0 w-full max-w-lg rounded-t-3xl bg-surface p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] text-ink backdrop:bg-black/50"
    >
      <h2 className="text-2xl font-bold">Dừng ở đây?</h2>
      <p className="mt-2 mb-5">{message}</p>
      <div className="flex flex-col gap-2">
        <Button onClick={onStay}>Học tiếp</Button>
        <ButtonLink to={closeTo} variant="quiet">
          Thoát
        </ButtonLink>
      </div>
    </dialog>
  )
}

/** Màn hình luyện tập: không có thanh điều hướng, nút chính ghim ở đáy. */
export function ExercisePage({ title, closeTo, step, total, children, footer, tone, confirmExit, isCountHidden = false }: ExerciseProps) {
  const [isLeaving, setIsLeaving] = useState(false)
  const progress = total === 0 ? 0 : Math.min(step, total) / total
  return (
    <div className="flex min-h-dvh flex-col">
      <header className={`${COLUMN} pt-[max(0.5rem,env(safe-area-inset-top))]`}>
        <div className="flex min-h-14 items-center gap-2">
          {confirmExit ? (
            <button type="button" aria-label="Đóng" onClick={() => setIsLeaving(true)} className={CLOSE_LOOK}>
              <Icon name="close" />
            </button>
          ) : (
            <Link to={closeTo} aria-label="Đóng" className={CLOSE_LOOK}>
              <Icon name="close" />
            </Link>
          )}
          <h1 className="flex-1 text-lg font-bold">{title}</h1>
          {!isCountHidden && (
            <span className="text-base tabular-nums text-muted">
              {Math.min(step + 1, total)}/{total}
            </span>
          )}
        </div>
        <div className="h-1.5 overflow-hidden rounded-full bg-sunken">
          <div
            className="h-full origin-left rounded-full bg-brand transition-transform duration-300"
            style={{ transform: `scaleX(${progress})` }}
          />
        </div>
      </header>
      <main className={`${COLUMN} flex flex-1 flex-col overflow-x-clip py-6`}>{children}</main>
      {footer && <footer data-enter className={`sticky bottom-0 border-t has-[[data-footer-slot]:empty]:hidden ${tone ? FOOTER_TONES[tone] : 'border-line bg-page'}`}>
        <div className={`${COLUMN} pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]`}>{footer}</div>
      </footer>}
      {isLeaving && confirmExit && (
        <LeaveDialog message={confirmExit} closeTo={closeTo} onStay={() => setIsLeaving(false)} />
      )}
    </div>
  )
}
