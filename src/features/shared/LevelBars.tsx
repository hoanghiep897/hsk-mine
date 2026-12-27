import type { Ref } from 'react'

/** Vạch giữa cao nhất, để trông như sóng âm. */
const BARS = [0.5, 0.8, 1, 0.8, 0.5] as const
/** Nói bình thường chỉ đo được khoảng 0,1 nên phải phóng lên cho dễ thấy. */
const GAIN = 7

/** Đổi thẳng biến CSS, không vẽ lại cả màn hình mười lần mỗi giây. */
export function showLevel(bars: HTMLElement | null, level: number) {
  bars?.style.setProperty('--level', String(Math.min(1, level * GAIN)))
}

/** Mấy vạch nhảy theo giọng, để biết micro đang nghe thật. */
export function LevelBars({ ref }: { ref: Ref<HTMLSpanElement> }) {
  return (
    <span ref={ref} aria-hidden className="flex h-7 items-center gap-1">
      {BARS.map((share, index) => (
        <span
          key={index}
          className="h-full w-1 rounded-full bg-current transition-transform duration-100"
          style={{ transform: `scaleY(calc(0.2 + 0.8 * ${share} * var(--level, 0)))` }}
        />
      ))}
    </span>
  )
}
