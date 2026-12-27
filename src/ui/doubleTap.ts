import type { MouseEvent } from 'react'

const DOUBLE_TAP_MS = 350
const SAME_SPOT_PX = 40

type Tap = { at: number; x: number; y: number }

/** Để ngoài component, vì lần chạm thứ hai có thể rơi vào màn vừa mới mở. */
let last: Tap | null = null

/**
 * Chạm đúp khi trả lời: lần đầu sang câu sau, lần hai rơi trúng nút của câu sau, làm lộ đáp án hoặc tính sai oan.
 * Bỏ lần hai nếu nó tới quá nhanh ở cùng một chỗ. Bàn phím và trình đọc màn hình bấm không có tọa độ nên không bị chặn.
 */
export function dropDoubleTap(event: MouseEvent): void {
  const tap: Tap = { at: event.timeStamp, x: event.clientX, y: event.clientY }
  if (tap.x === 0 && tap.y === 0) return
  const isDouble =
    last !== null && tap.at - last.at < DOUBLE_TAP_MS && Math.hypot(tap.x - last.x, tap.y - last.y) < SAME_SPOT_PX
  if (!isDouble) {
    last = tap
    return
  }
  event.preventDefault()
  event.stopPropagation()
}
