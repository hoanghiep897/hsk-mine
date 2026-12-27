import { Link } from 'react-router'
import { useLearner } from '../../app/learner'
import { findEpisode, lessons } from '../../core/content/loadContent'
import { nextPathPart, todayLesson } from '../../core/progress/progress'
import { dayNumber } from '../../core/progress/studyDay'
import { dailyPlan, hasBacklog, playedToday, type DailyTask } from '../../core/progress/today'
import { dueCards, needsSecondRound, REVIEW_ROUND } from '../../core/srs/scheduler'
import { Icon } from '../../ui/icons'
import { gamesForToday } from '../practice/games'
import { learnedPhrases } from '../shared/learned'
import { pathPartPath } from '../shared/lessonParts'
import { useStudyTime } from './useStudyTime'

/** Số trò gợi ý thêm khi đã xong việc trong ngày. */
const EXTRA_GAMES = 2

/** Bước nhảy giữa các tập, để hai ngày liền nhau không gặp hai tập cùng chủ đề. */
const REPLAY_STEP = 7
const lessonToReplay = (now: Date) => lessons[(dayNumber(now) * REPLAY_STEP) % lessons.length]

type Extra = { title: string; to: string }

/** Đủ việc hôm nay: khen, và gợi ý vài việc nếu còn thời gian. */
function DoneForToday({ extras, overdue }: { extras: readonly Extra[]; overdue: number }) {
  const { left } = useStudyTime(new Date())
  const goalNote = left > 0 ? `Còn ${left} phút nữa là đủ mục tiêu.` : null
  const restNote = overdue > 0 ? `Còn ${overdue} thẻ đang dồn. Còn thời gian thì ôn trước:` : 'Nghỉ được rồi. Còn thời gian thì học thêm:'
  return (
    <section className="mt-5 rounded-3xl bg-surface p-4">
      <h2 className="flex items-center gap-3 text-lg font-bold">
        <span className="grid size-8 shrink-0 place-items-center rounded-full bg-sun text-[#231f2e]">
          <Icon name="check" className="size-5" />
        </span>
        {goalNote ? 'Xong việc hôm nay!' : 'Hôm nay vậy là đủ rồi!'}
      </h2>
      <p className="mt-1 text-base text-muted">
        {goalNote ? `${goalNote} ${overdue > 0 ? `Còn ${overdue} thẻ đang dồn, ôn trước:` : 'Học thêm:'}` : restNote}
      </p>
      <ul className="mt-1">
        {extras.map(({ title, to }) => (
          <li key={title} className="border-line not-first:border-t">
            <Link to={to} className="flex min-h-14 items-center gap-3 text-lg font-medium active:opacity-70">
              <span className="flex-1">{title}</span>
              <Icon name="next" className="size-5 text-muted" />
            </Link>
          </li>
        ))}
      </ul>
    </section>
  )
}

/** Ba việc của hôm nay, để người học biết khi nào là đủ và có thể nghỉ. */
export function TodayCard() {
  const { cards, lessons: progress, settings } = useLearner()
  const now = new Date()
  const lesson = todayLesson(lessons, progress)
  const next = lesson && nextPathPart(lesson.id, progress)
  const dueCount = dueCards(cards, now).length
  const games = gamesForToday(learnedPhrases(cards), now)
  const [game] = games
  const played = playedToday(settings.today, now)
  const plan = dailyPlan({
    log: settings.today,
    now,
    dueCount,
    canPlay: game !== undefined,
  })
  if (cards.length === 0 || plan.length === 0) return null

  const replay = lessonToReplay(now)
  const story =
    lesson && next
      ? { title: 'Học một chặng truyện', to: pathPartPath(lesson.id, next) }
      : { title: `Đóng vai lại: ${findEpisode(replay.id).title}`, to: pathPartPath(replay.id, 'hoi-thoai') }
  const doneCount = plan.filter((item) => item.isDone).length
  const isAllDone = doneCount === plan.length
  const reviewTitle = `${Math.min(dueCount, REVIEW_ROUND)} thẻ`
  const isBehind = hasBacklog(dueCount)
  const isHalfway = needsSecondRound(cards, now)
  const backlogNote = isBehind && `Đang dồn ${dueCount} thẻ. ${lesson ? 'Ôn trước, học câu mới sau.' : 'Mỗi ngày ôn một ít là bớt dần.'}`
  const reviewNote = isHalfway ? `Còn ${dueCount} thẻ tới hạn, thêm một lượt là xong phần hôm nay.` : backlogNote
  const rows: Readonly<Record<DailyTask, { title: string; to: string }>> = {
    chang: story,
    on: { title: dueCount > 0 ? `${isHalfway ? 'Ôn thêm' : 'Ôn'} ${reviewTitle}` : 'Ôn thẻ', to: '/on-tap' },
    choi: { title: game ? `Chơi: ${game.title}` : 'Chơi một trò', to: game?.to ?? '/luyen-tap' },
  }
  if (isAllDone) {
    const extras = [
      ...(isBehind ? [{ title: `Ôn thêm ${reviewTitle}`, to: '/on-tap' }] : []),
      ...(lesson ? [{ title: 'Học thêm một chặng truyện', to: story.to }] : []),
      ...games.filter(({ to }) => !played.includes(to)).slice(0, EXTRA_GAMES).map(({ title, to }) => ({ title: `Chơi: ${title}`, to })),
    ]
    return <DoneForToday extras={extras} overdue={isBehind ? dueCount : 0} />
  }
  return (
    <section className="mt-5 rounded-3xl bg-surface p-4">
      <h2 className="flex items-baseline justify-between gap-3 text-lg font-bold">
        Hôm nay
        <span className="text-base font-medium text-muted">
          {doneCount}/{plan.length}
        </span>
      </h2>
      <ul className="mt-1">
        {plan.map(({ task, isDone }) => (
          <li key={task} className="border-line not-first:border-t">
            <Link to={rows[task].to} className="flex min-h-14 items-center gap-3 py-1 active:opacity-70">
              <span className={`grid size-[min(2rem,10vw)] shrink-0 place-items-center rounded-full ${isDone ? 'bg-sun text-[#231f2e]' : 'border-2 border-line'}`}>
                {isDone && <Icon name="check" className="size-2/3" />}
              </span>
              <span className={`flex-1 text-lg ${isDone ? 'text-muted' : 'font-medium'}`}>
                {rows[task].title}
                {task === 'on' && !isDone && reviewNote && <span className="block text-base font-normal text-muted">{reviewNote}</span>}
                {isDone && <span className="sr-only"> (đã xong)</span>}
              </span>
              {!isDone && <Icon name="next" className="size-[min(1.25rem,6vw)] shrink-0 text-muted" />}
            </Link>
          </li>
        ))}
      </ul>
    </section>
  )
}
