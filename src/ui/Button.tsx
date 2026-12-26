import type { ButtonHTMLAttributes } from 'react'
import { Link, type LinkProps } from 'react-router'
import { Icon, type IconName } from './icons'
import { onPlainClick, useLeave } from './navigation'

type Variant = 'primary' | 'secondary' | 'quiet'

const BASE =
  'inline-flex min-h-14 items-center justify-center gap-2 rounded-2xl px-5 py-2 text-lg font-bold leading-tight ' +
  'transition-transform active:scale-[0.98] disabled:opacity-50 disabled:active:scale-100'
const VARIANTS: Readonly<Record<Variant, string>> = {
  primary: 'bg-brand text-on-brand',
  secondary: 'bg-sunken text-ink',
  quiet: 'text-brand',
}

type Look = { variant?: Variant; icon?: IconName }

export function Button({
  variant = 'primary',
  icon,
  className = '',
  children,
  ...rest
}: Look & ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button type="button" data-variant={variant} className={`${BASE} ${VARIANTS[variant]} ${className}`} {...rest}>
      {icon && <Icon name={icon} />}
      {children}
    </button>
  )
}

type ButtonLinkProps = Look & Omit<LinkProps, 'to'> & {
  to: string
  /** Rời bài đang học: không để lại bài đó trong lịch sử, nên nút back không mở lại nó. */
  isExit?: boolean
}

export function ButtonLink({ variant = 'primary', icon, className = '', isExit = false, children, ...rest }: ButtonLinkProps) {
  const { leaveTo } = useLeave()
  const exit = isExit ? { onClick: onPlainClick(() => leaveTo(rest.to)) } : {}
  return (
    <Link data-variant={variant} className={`${BASE} ${VARIANTS[variant]} ${className}`} {...exit} {...rest}>
      {icon && <Icon name={icon} />}
      {children}
    </Link>
  )
}
