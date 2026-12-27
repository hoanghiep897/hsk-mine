import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Link, NavLink, useLocation } from 'react-router'
import { Button } from './Button'
import { dropDoubleTap } from './doubleTap'
import { Icon, type IconName } from './icons'
import { onPlainClick, useLeave, useSystemBack } from './navigation'

type NavItem = { to: string; label: string; icon: IconName }
const HOME: NavItem = { to: '/', label: 'Học', icon: 'home' }
const PRACTICE: NavItem = { to: '/luyen-tap', label: 'Luyện tập', icon: 'cards' }
const NAV: readonly NavItem[] = [
  HOME,
  PRACTICE,
  { to: '/so-cau', label: 'Sổ câu', icon: 'book' },
  { to: '/cai-dat', label: 'Cài đặt', icon: 'settings' },
]

/** Mục đang sáng ở thanh đáy. Trang con thì sáng mục chứa nó: các trò và phần ôn thuộc Luyện tập, tập truyện và album thuộc Học. */
function sectionOf(pathname: string): string {
  const own = NAV.find(({ to }) => to === pathname)
  if (own) return own.to
  return pathname === '/album' || pathname.startsWith('/thu-suc/') || pathname.startsWith('/bai/') ? HOME.to : PRACTICE.to
}

const COLUMN = 'mx-auto w-full max-w-lg px-5 sideways:max-w-3xl sideways:pr-[max(1.25rem,env(safe-area-inset-right))] sideways:pl-[max(1.25rem,env(safe-area-inset-left))]'

/** Từ Học sang mục khác rồi bấm back thì về Học, dù đã xem qua mấy mục. Bấm mục đang mở thì cuộn lên đầu. */
function useOpenTab(): (to: string) => void {
  const { pathname } = useLocation()
  const { leaveTo } = useLeave()
  return (to) => (pathname === to ? scrollTo({ top: 0, behavior: 'smooth' }) : leaveTo(to))
}

/** Màn hình chính, có thanh điều hướng ở dưới. */
export function TabPage({ children }: { children: ReactNode }) {
  const openTab = useOpenTab()
  const { pathname } = useLocation()
  const isHome = pathname === HOME.to
  const section = sectionOf(pathname)
  return (
    <div className="flex min-h-dvh flex-col">
      <main className={`${COLUMN} flex-1 overflow-x-clip pt-[max(1.5rem,env(safe-area-inset-top))] pb-8`}>{children}</main>
      <nav className="sticky bottom-0 border-t border-line bg-surface pb-[env(safe-area-inset-bottom)]">
        <ul className="mx-auto flex max-w-lg">
          {NAV.map(({ to, label, icon }) => (
            <li key={to} className="flex-1">
              <NavLink
                to={to}
                onClick={isHome && to !== '/' ? undefined : onPlainClick(() => openTab(to))}
                className={`flex min-h-16 flex-col items-center justify-center gap-0.5 text-center text-sm leading-tight font-medium sideways:min-h-12 sideways:flex-row sideways:gap-2 ${to === section ? 'text-brand' : 'text-muted'}`}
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
  /** Nơi về khi mở thẳng vào bài. Bình thường thì đóng là lùi về trang trước. */
  closeTo: string
  /** Bài nằm trong một trang có danh sách: đóng thì về danh sách đó. */
  onClose?: () => void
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
  /** Lời hỏi khi vuốt back lúc lượt chưa xong. null thì không hỏi, vì thoát ra cũng không mất gì. */
  midwayMessage?: string | null
  /** Báo khi hộp hỏi hiện ra hoặc đóng lại, để màn có đồng hồ tạm dừng. */
  onAsking?: (isAsking: boolean) => void
  /** Ẩn số bước, chỉ để thanh tiến độ, cho đỡ thấy dài. */
  isCountHidden?: boolean
}

const LOSE_ROUND = 'Lượt này chưa xong. Thoát ra thì lần sau làm lại từ đầu.'

const FOOTER_TONES = { good: 'border-good bg-good-bg', bad: 'border-bad bg-bad-bg' } as const

const CLOSE_LOOK = '-ml-3 grid size-14 place-items-center rounded-2xl text-muted'

function LeaveDialog({ message, onLeave, onStay }: { message: string; onLeave: () => void; onStay: () => void }) {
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
        <Button variant="quiet" onClick={onLeave}>
          Thoát
        </Button>
      </div>
    </dialog>
  )
}

/** Màn hình luyện tập: không có thanh điều hướng, nút chính ghim ở đáy. */
export function ExercisePage({ title, closeTo, onClose, step, total, children, footer, tone, confirmExit, midwayMessage = LOSE_ROUND, onAsking, isCountHidden = false }: ExerciseProps) {
  const [isLeaving, setIsLeaving] = useState(false)
  const { goBack } = useLeave()
  const askToLeave = () => setIsLeaving(true)
  const intercept = confirmExit ? askToLeave : onClose
  // Vuốt back rất dễ chạm nhầm nên hỏi cả khi nút Đóng không hỏi.
  const question = confirmExit ?? (step > 0 && step < total ? midwayMessage : null)
  // Đang hỏi mà back lần nữa thì đóng hộp hỏi, đúng thói quen trên Android.
  useSystemBack(question ? () => setIsLeaving(!isLeaving) : onClose)
  useEffect(() => onAsking?.(isLeaving), [onAsking, isLeaving])
  const leave = onClose ?? (() => goBack(closeTo))
  const progress = total === 0 ? 0 : Math.min(step, total) / total
  return (
    <div className="flex min-h-dvh flex-col">
      <header className={`${COLUMN} pt-[max(0.5rem,env(safe-area-inset-top))]`}>
        <div className="flex min-h-14 items-center gap-2">
          {intercept ? (
            <button type="button" aria-label="Đóng" onClick={intercept} className={CLOSE_LOOK}>
              <Icon name="close" />
            </button>
          ) : (
            <Link to={closeTo} onClick={onPlainClick(leave)} aria-label="Đóng" className={CLOSE_LOOK}>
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
      <main className={`${COLUMN} flex flex-1 flex-col overflow-x-clip py-6 short:py-3`}>{children}</main>
      {footer && <footer data-enter onClickCapture={dropDoubleTap} className={`sticky bottom-0 border-t has-[[data-footer-slot]:empty]:hidden ${tone ? FOOTER_TONES[tone] : 'border-line bg-page'}`}>
        <div className={`${COLUMN} pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]`}>{footer}</div>
      </footer>}
      {isLeaving && question && (
        <LeaveDialog message={question} onLeave={leave} onStay={() => setIsLeaving(false)} />
      )}
    </div>
  )
}
