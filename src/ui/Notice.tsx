import type { ReactNode } from 'react'

export function Notice({ title, children, tone = 'info' }: { title: string; children?: ReactNode; tone?: 'info' | 'bad' }) {
  const look = tone === 'bad' ? 'bg-bad-bg text-ink' : 'bg-sunken text-ink'
  return (
    <div role={tone === 'bad' ? 'alert' : 'status'} className={`rounded-2xl p-4 ${look}`}>
      <p className="font-bold">{title}</p>
      {children && <div className="mt-1 space-y-2 text-base">{children}</div>}
    </div>
  )
}
