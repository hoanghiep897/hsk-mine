import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { findPhrase } from '../core/content/loadContent'
import type { Lesson } from '../core/content/schema'
import type { Settings, Snapshot } from '../core/progress/backup'
import { LEG_PARTS, withPartDone, withPathDone, type LessonPart } from '../core/progress/progress'
import { dayKey } from '../core/progress/studyDay'
import { withTaskDone, type DailyTask } from '../core/progress/today'
import { answerCard, cardsToReviewSoon, createCards, createKnownCards, isReviewEnough, nextMorning, type Answer, type Direction, type ReviewCard } from '../core/srs/scheduler'
import type { ProgressStore } from '../platform/storage/progressStore'
import { useFreshData } from './useFreshData'
import { useNow } from './useNow'

type Learner = Snapshot & {
  /** Lúc mở app hoặc gần nhất quay lại app. Đổi thì các màn tính lại thẻ tới hạn và việc hôm nay. */
  openedAt: Date
  /** Có giá trị khi trình duyệt không lưu được dữ liệu. */
  saveError: string | null
  finishPart(lesson: Lesson, part: LessonPart): void
  /** Xong một chặng: thêm thẻ ôn cho các câu vừa học. Câu trả lời sai thì tới hạn ngay. */
  finishLeg(lesson: Lesson, legIndex: number, phraseIds: readonly string[], missedIds: readonly string[]): void
  /** Bỏ qua các tập đã biết: coi như học xong, thẻ ôn rải ra nhiều ngày. */
  skipLessons(lessons: readonly Lesson[]): void
  answer(card: ReviewCard, answer: Answer): ReviewCard
  /** Trả thẻ về như trước khi trả lời, dùng khi bấm nhầm. */
  undoAnswer(card: ReviewCard): void
  /** Xong một việc trong ngày. Lượt ôn và trò luyện tập cũng tính là có học hôm đó. */
  finishTask(task: DailyTask): void
  /** Chơi xong một trò. path là đường dẫn của trò đó. */
  finishGame(path: string): void
  /** Xong một lượt ôn. Thẻ còn dồn nhiều thì việc ôn hôm nay chưa xong, cần thêm một lượt. */
  finishReview(): void
  /** Câu vừa sai khi chơi: dời thẻ về sáng mai. Câu không có thẻ thì bỏ qua. */
  reviewSoon(phraseIds: readonly string[], direction: Direction): void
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

/** Bỏ thẻ của câu đã bị gỡ khỏi bài, để số thẻ cần ôn ở mọi màn khớp với lượt ôn. Dữ liệu đã lưu vẫn giữ nguyên. */
const withKnownPhrase = (cards: readonly ReviewCard[]) => cards.filter((card) => findPhrase(card.phraseId))

const withCard = (cards: readonly ReviewCard[], card: ReviewCard) => cards.map((item) => (item.id === card.id ? card : item))

/** Áp giao diện sáng/tối; 'auto' đi theo máy. */
function useTheme(theme: Settings['theme']) {
  useEffect(() => {
    const media = matchMedia('(prefers-color-scheme: dark)')
    const apply = () => {
      const isDark = theme === 'dark' || (theme === 'auto' && media.matches)
      document.documentElement.dataset.theme = isDark ? 'dark' : 'light'
      // Thanh trạng thái của điện thoại phải cùng màu với nền, kể cả khi chọn sáng/tối khác với máy.
      const page = getComputedStyle(document.documentElement).getPropertyValue('--page').trim()
      if (page) document.querySelectorAll('meta[name=theme-color]').forEach((meta) => meta.setAttribute('content', page))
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
  const openedAt = useNow()
  const [saveError, setSaveError] = useState(store ? null : SAVE_ERROR)
  useTheme(data.settings.theme)

  /** Số lần ghi chưa xong. Ghi lỗi thì không trừ đi, vì phần đó chỉ còn trong bộ nhớ. */
  const unsaved = useRef(0)
  const save = useCallback(
    async (write: (target: ProgressStore) => Promise<unknown>): Promise<boolean> => {
      if (!store) return false
      unsaved.current += 1
      try {
        await write(store)
        unsaved.current -= 1
        return true
      } catch (cause) {
        console.error('Lỗi khi lưu tiến độ', cause)
        setSaveError(SAVE_ERROR)
        return false
      }
    },
    [store],
  )

  // Hai thao tác liền nhau trong một lần bấm phải thấy kết quả của nhau, nên đọc từ ref thay vì từ lần vẽ trước.
  const latest = useRef(data)
  const commit = useCallback((next: Snapshot) => {
    latest.current = next
    setData(next)
  }, [])
  const hasUnsaved = useCallback(() => unsaved.current > 0, [])
  useFreshData({ store, latest, hasUnsaved, onChange: commit })

  const learner = useMemo<Learner>(() => {
    const recordTask = (task: DailyTask, now: Date, game?: string) => {
      const day = dayKey(now)
      const settings = { ...latest.current.settings, today: withTaskDone(latest.current.settings.today, task, now, game) }
      commit({ ...latest.current, settings, days: addDay(latest.current.days, day) })
      void save((target) => Promise.all([target.saveSettings(settings), target.addDay(day)]))
    }
    const complete = (lesson: Lesson, part: LessonPart, newCards: readonly ReviewCard[], now: Date) => {
      const current = latest.current
      const day = dayKey(now)
      const progress = withPartDone(current.lessons.find((item) => item.lessonId === lesson.id), lesson.id, part)
      const known = new Set(current.cards.map((card) => card.id))
      const cards = newCards.filter((card) => !known.has(card.id))
      commit({
        ...current,
        cards: [...current.cards, ...cards],
        lessons: [...current.lessons.filter((item) => item.lessonId !== lesson.id), progress],
        days: addDay(current.days, day),
      })
      void save((target) => Promise.all([target.addCards(cards), target.saveLesson(progress), target.addDay(day)]))
      recordTask('chang', now)
    }
    return {
      ...data,
      cards: withKnownPhrase(data.cards),
      openedAt,
      saveError,
      finishPart(lesson, part) {
        const now = new Date()
        const cards = part === 'hoc' ? createCards(lesson.phrases.map((phrase) => phrase.id), now) : []
        complete(lesson, part, cards, now)
      },
      finishLeg(lesson, legIndex, phraseIds, missedIds) {
        const now = new Date()
        const later = nextMorning(now).toISOString()
        const cards = createCards(phraseIds, now).map((card) =>
          // Vừa luyện nhiều lần trong chặng nên tính như đã nhớ một lượt.
          missedIds.includes(card.phraseId) ? card : { ...answerCard(card, 'nho', now), due: later },
        )
        complete(lesson, LEG_PARTS[legIndex], cards, now)
      },
      skipLessons(skipped) {
        const current = latest.current
        const cards = createKnownCards(skipped.flatMap(({ phrases }) => phrases.map(({ id }) => id)), current.cards, new Date())
        const progress = skipped.map(({ id }) => withPathDone(current.lessons.find((item) => item.lessonId === id), id))
        const ids = new Set(skipped.map(({ id }) => id))
        commit({ ...current, cards: [...current.cards, ...cards], lessons: [...current.lessons.filter(({ lessonId }) => !ids.has(lessonId)), ...progress] })
        void save((target) => Promise.all([target.addCards(cards), ...progress.map((item) => target.saveLesson(item))]))
      },
      answer(card, answer) {
        const now = new Date()
        const day = dayKey(now)
        const current = latest.current
        const next = answerCard(card, answer, now)
        commit({
          ...current,
          cards: withCard(current.cards, next),
          days: addDay(current.days, day),
        })
        void save((target) => Promise.all([target.saveCard(next), target.addDay(day)]))
        return next
      },
      undoAnswer(card) {
        commit({ ...latest.current, cards: withCard(latest.current.cards, card) })
        void save((target) => target.saveCard(card))
      },
      finishTask: (task) => recordTask(task, new Date()),
      finishGame: (path) => recordTask('choi', new Date(), path),
      finishReview() {
        const now = new Date()
        if (isReviewEnough(withKnownPhrase(latest.current.cards), now)) recordTask('on', now)
      },
      reviewSoon(phraseIds, direction) {
        const sooner = cardsToReviewSoon(latest.current.cards, phraseIds, direction, new Date())
        if (sooner.length === 0) return
        commit({ ...latest.current, cards: sooner.reduce(withCard, latest.current.cards) })
        void save((target) => Promise.all(sooner.map((card) => target.saveCard(card))))
      },
      updateSettings(changes) {
        const settings = { ...latest.current.settings, ...changes }
        commit({ ...latest.current, settings })
        void save((target) => target.saveSettings(settings))
      },
      async restore(snapshot) {
        const isSaved = await save((target) => target.replaceAll(snapshot))
        if (isSaved) commit(snapshot)
        return isSaved
      },
    }
  }, [commit, data, openedAt, save, saveError])

  return <LearnerContext value={learner}>{children}</LearnerContext>
}
