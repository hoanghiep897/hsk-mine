import type { ReactNode } from 'react'

const COLUMN = 'mx-auto w-full max-w-lg px-5 sideways:max-w-3xl sideways:pr-[max(1.25rem,env(safe-area-inset-right))] sideways:pl-[max(1.25rem,env(safe-area-inset-left))]'

/** Nền tối toàn màn như màn hình gọi điện, không có thanh điều hướng. Nút luôn ghim ở đáy. */
export function CallFrame({ children, footer }: { children: ReactNode; footer: ReactNode }) {
  return (
    <div className="flex min-h-dvh flex-col bg-call text-white">
      <main className={`${COLUMN} flex flex-1 flex-col overflow-x-clip pt-[max(1rem,env(safe-area-inset-top))] short:pt-3`}>{children}</main>
      <footer data-enter className="sticky bottom-0 bg-call">
        <div className={`${COLUMN} pt-3 pb-[max(1.25rem,env(safe-area-inset-bottom))] short:pb-3`}>{footer}</div>
      </footer>
    </div>
  )
}
