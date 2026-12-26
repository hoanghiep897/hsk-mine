import { useEffect, useState } from 'react'

/** Lúc mở app hoặc gần nhất quay lại app. App trên điện thoại nằm chờ qua đêm, sang ngày mới phải tính lại việc hôm nay. */
export function useNow(): Date {
  const [now, setNow] = useState(() => new Date())
  useEffect(() => {
    const refresh = () => {
      if (document.visibilityState === 'visible') setNow(new Date())
    }
    document.addEventListener('visibilitychange', refresh)
    return () => document.removeEventListener('visibilitychange', refresh)
  }, [])
  return now
}
