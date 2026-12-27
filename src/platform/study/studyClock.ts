import { addStudyTime, parseStudyLog, type StudyLog } from '../../core/progress/studyTime'
import type { AudioProvider } from '../audio/types'

export type StudyClock = {
  /** Báo là người học vừa làm gì đó: chạm máy, nghe một câu. */
  touch(): void
  read(): StudyLog
}

type Page = Pick<Document, 'visibilityState' | 'addEventListener'>
type Store = Pick<Storage, 'getItem' | 'setItem'>

const STORAGE_KEY = 'nghe-noi:thoi-gian-hoc'
/** Hai lần động vào máy cách nhau quá mức này thì phần dư coi như đã bỏ máy đó. */
export const MAX_GAP_MS = 60_000

/**
 * Đếm thời gian học thật, không đếm lúc máy để không. Chỉ nằm trên máy này, không có trong file sao lưu.
 * Ghi thẳng localStorage chứ không ghi chung với cài đặt, để hai tab mở cùng lúc không đè dữ liệu của nhau.
 */
export function createStudyClock(page: Page = document, store: Store = localStorage): StudyClock {
  let last: number | null = page.visibilityState === 'hidden' ? null : Date.now()
  let hasWarned = false
  const attempt = <T>(action: () => T): T | null => {
    try {
      return action()
    } catch (cause) {
      if (!hasWarned) console.warn('Không lưu được thời gian học', cause)
      hasWarned = true
      return null
    }
  }
  const read = () => parseStudyLog(attempt(() => JSON.parse(store.getItem(STORAGE_KEY) ?? 'null') as unknown))
  const touch = () => {
    const now = Date.now()
    // Đồng hồ máy có thể bị chỉnh lùi.
    const spent = last === null ? 0 : Math.min(Math.max(0, now - last), MAX_GAP_MS)
    last = now
    if (spent > 0) attempt(() => store.setItem(STORAGE_KEY, JSON.stringify(addStudyTime(read(), new Date(now), spent))))
  }
  page.addEventListener('pointerdown', touch, { capture: true, passive: true })
  page.addEventListener('keydown', touch, { capture: true, passive: true })
  page.addEventListener('visibilitychange', () => {
    // Rời app thì chốt phần đang đếm. Lúc quay lại đếm từ đầu, không tính quãng vắng mặt.
    if (page.visibilityState === 'hidden') touch()
    last = page.visibilityState === 'hidden' ? null : Date.now()
  })
  return { touch, read }
}

/** Nghe cũng là học, kể cả khi đã khóa màn hình. */
export function withStudyClock(audio: AudioProvider, clock: StudyClock): AudioProvider {
  const timed = async <T>(start: () => Promise<T>): Promise<T> => {
    clock.touch()
    try {
      return await start()
    } finally {
      clock.touch()
    }
  }
  return {
    play: (...args) => timed(() => audio.play(...args)),
    playMeaning: (...args) => timed(() => audio.playMeaning(...args)),
    playUrl: (...args) => timed(() => audio.playUrl(...args)),
    stop: () => audio.stop(),
  }
}
