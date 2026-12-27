import type { Effect } from '../sfx/sfx'

export interface Haptics {
  isSupported(): boolean
  play(effect: Effect): void
}

/** Thời gian rung và nghỉ xen kẽ, tính bằng mili giây. Đúng rung một nhịp, sai rung hai nhịp. */
const PATTERNS: Readonly<Record<Effect, number | number[]>> = {
  dung: 15,
  sai: [40, 60, 40],
  xong: [20, 60, 20, 60, 50],
  chuong: [400, 200, 400],
}

/** iPhone không cho trang web rung. Máy tính bàn có hàm này nhưng không có mô-tơ, nên chỉ tính máy cảm ứng. */
export function createHaptics(): Haptics {
  const isSupported = () => typeof navigator.vibrate === 'function' && navigator.maxTouchPoints > 0
  return {
    isSupported,
    play(effect) {
      if (isSupported()) navigator.vibrate(PATTERNS[effect])
    },
  }
}
