const MIN_TURN_MS = 2_000
/** Người mới nói chậm hơn máy, cộng thêm chút thời gian lấy hơi. */
const SLOWER = 1.5
const BREATH_MS = 600

/** Thời gian dành cho người học nói lại một câu vừa nghe trong `heardMs`. */
export function speakingTime(heardMs: number): number {
  return Math.max(MIN_TURN_MS, Math.round(heardMs * SLOWER) + BREATH_MS)
}
