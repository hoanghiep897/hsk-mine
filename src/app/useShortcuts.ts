import { useEffect } from 'react'

const TYPING = 'input:not([type=radio], [type=checkbox]), textarea, select'
const NATIVE_ENTER = 'button, a, summary, input'

function targetOf({ key, code }: KeyboardEvent): HTMLElement | null | undefined {
  const find = (selector: string) => document.querySelector<HTMLElement>(selector)
  // Dùng `code` vì bộ gõ tiếng Việt có thể đổi `key`.
  const digit = /^(?:Digit|Numpad)(\d)$/.exec(code)?.[1]
  if (digit) {
    // Màn gõ số thì phím số là chữ số, các màn khác là chọn đáp án thứ mấy.
    return find(`[data-key="${digit}"]`) ?? document.querySelectorAll<HTMLElement>('[data-choice]')[Number(digit) - 1]
  }
  if (key === 'Backspace') return find('[data-key="Backspace"]')
  if (key === 'Enter') return find('[data-enter] [data-variant="primary"]:not(:disabled)')
  return code === 'KeyN' ? find('[data-listen]') : null
}

/** Phím tắt khi học trên máy tính: số để chọn, Enter để đi tiếp, N để nghe. */
export function useShortcuts() {
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const focused = event.target instanceof Element ? event.target : null
      if (event.repeat || event.ctrlKey || event.metaKey || event.altKey) return
      if (focused?.closest(TYPING) || document.querySelector('dialog[open]')) return
      // Nút đang được chọn thì trình duyệt tự bấm nút đó.
      if (event.key === 'Enter' && focused?.closest(NATIVE_ENTER)) return
      const target = targetOf(event)
      if (!target || target.matches(':disabled')) return
      event.preventDefault()
      target.click()
    }
    document.addEventListener('keydown', onKeyDown)
    return () => document.removeEventListener('keydown', onKeyDown)
  }, [])
}
