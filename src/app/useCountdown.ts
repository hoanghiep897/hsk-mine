import { useEffect, useEffectEvent, useState } from 'react'

const TICK_MS = 250

/** Đếm ngược số giây còn lại. Chuyển sang app khác hoặc có cuộc gọi thì đồng hồ dừng, quay lại mới chạy tiếp. */
export function useCountdown(seconds: number, isPaused = false): number {
  const [left, setLeft] = useState(seconds)
  const isRunning = useEffectEvent(() => !isPaused && document.visibilityState === 'visible')
  useEffect(() => {
    let remaining = seconds * 1000
    let last = Date.now()
    const tick = () => {
      const now = Date.now()
      if (isRunning()) remaining -= now - last
      last = now
      setLeft(Math.max(0, Math.ceil(remaining / 1000)))
    }
    // Quay lại thì bỏ qua khoảng vắng mặt, kể cả khi máy đã ngưng hẳn bộ đếm lúc app bị ẩn.
    const onVisibility = () => {
      if (document.visibilityState === 'visible') last = Date.now()
      else tick()
    }
    const timer = setInterval(tick, TICK_MS)
    document.addEventListener('visibilitychange', onVisibility)
    return () => {
      clearInterval(timer)
      document.removeEventListener('visibilitychange', onVisibility)
    }
  }, [seconds])
  return left
}
