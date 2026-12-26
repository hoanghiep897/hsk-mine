import type { ReactNode } from 'react'
import { Link } from 'react-router'
import { Icon } from './icons'
import { onPlainClick, useLeave } from './navigation'

/** Link quay về trang cha, nằm ở đầu trang con. */
export function BackLink({ to, children }: { to: string; children: ReactNode }) {
  const { leaveTo } = useLeave()
  return (
    <Link to={to} onClick={onPlainClick(() => leaveTo(to))} className="-ml-2 inline-flex min-h-12 items-center gap-1 text-muted">
      <Icon name="back" className="size-5" />
      {children}
    </Link>
  )
}
