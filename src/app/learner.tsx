import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import type { Lesson } from '../core/content/schema'
import type { Settings, Snapshot } from '../core/progress/backup'
import { dayKey, withPartDone, type LessonPart } from '../core/progress/progress'
import { answerCard, createCards, type Answer, type ReviewCard } from '../core/srs/scheduler'
import type { ProgressStore } from '../platform/storage/progressStore'

type Learner = Snapshot & {
  /** Có giá trị khi trình duyệt không lưu được dữ liệu. */
  saveError: string | null
  finishPart(lesson: Lesson, part: LessonPart): void
  answer(card: ReviewCard, answer: Answer): ReviewCard
  updateSettings(changes: Partial<Settings>): void
  restore(snapshot: Snapshot): Promise<boolean>
}

const LearnerContext = createContext<Learner | null>(null)

export function useLearner(): Learner {
  const learner = useContext(LearnerContext)
  if (!learner) throw new Error('Thiếu LearnerProvider')
  return learner
}

const SAVE_ERROR = 'Không lưu được tiến độ trên máy này. Bộ nhớ có thể đã đầy hoặc bạn đang mở tab ẩn danh.'
const addDay = (days: readonly string[], day: string) => (days.includes(day) ? [...days] : [...days, day])

/** Áp giao diện sáng/tối; 'auto' đi theo máy. */
function useTheme(theme: Settings['theme']) {
  useEffect(() => {
    const media = matchMedia('(prefers-color-scheme: dark)')
    const apply = () => {
      const isDark = theme === 'dark' || (theme === 'auto' && media.matches)
      document.documentElement.dataset.theme = isDark ? 'dark' : 'light'
    }
    apply()
    media.addEventListener('change', apply)
    return () => media.removeEventListener('change', apply)
  }, [theme])
}

type Props = {
  initial: Snapshot
  /** null khi trình duyệt không mở được IndexedDB: vẫn học được, nhưng không lưu. */
  store: ProgressStore | null
  children: ReactNode
}

export function LearnerProvider({ initial, store, children }: Props) {
  const [data, setData] = useState(initial)
  const [saveError, setSaveError] = useState(store ? null : SAVE_ERROR)
  useTheme(data.settings.theme)

  const save = useCallback(
    async (write: (target: ProgressStore) => Promise<unknown>): Promise<boolean> => {
      if (!store) return false
      try {
        await write(store)
        return true
      } catch (cause) {
        console.error('Lỗi khi lưu tiến độ', cause)
        setSaveError(SAVE_ERROR)
        return false
      }
    },
    [store],
  )

  const learner = useMemo<Learner>(
    () => ({
      ...data,
      saveError,
      finishPart(lesson, part) {
        const now = new Date()
        const day = dayKey(now)
        const progress = withPartDone(data.lessons.find((item) => item.lessonId === lesson.id), lesson.id, part)
        const known = new Set(data.cards.map((card) => card.id))
        const cards =
          part === 'hoc'
            ? createCards(lesson.phrases.map((phrase) => phrase.id), now).filter((card) => !known.has(card.id))
            : []
        setData({
          ...data,
          cards: [...data.cards, ...cards],
          lessons: [...data.lessons.filter((item) => item.lessonId !== lesson.id), progress],
          days: addDay(data.days, day),
        })
        void save((target) => Promise.all([target.addCards(cards), target.saveLesson(progress), target.addDay(day)]))
      },
      answer(card, answer) {
        const now = new Date()
        const day = dayKey(now)
        const next = answerCard(card, answer, now)
        setData({
          ...data,
          cards: data.cards.map((item) => (item.id === next.id ? next : item)),
          days: addDay(data.days, day),
        })
        void save((target) => Promise.all([target.saveCard(next), target.addDay(day)]))
        return next
      },
      updateSettings(changes) {
        const settings = { ...data.settings, ...changes }
        setData({ ...data, settings })
        void save((target) => target.saveSettings(settings))
      },
      async restore(snapshot) {
        const isSaved = await save((target) => target.replaceAll(snapshot))
        if (isSaved) setData(snapshot)
        return isSaved
      },
    }),
    [data, save, saveError],
  )

  return <LearnerContext value={learner}>{children}</LearnerContext>
}
