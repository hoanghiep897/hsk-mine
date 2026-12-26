import { Link } from 'react-router'
import { useLearner } from '../../app/learner'
import { lessons } from '../../core/content/loadContent'
import { nextPathPart, todayLesson } from '../../core/progress/progress'
import { dailyPlan, type DailyTask } from '../../core/progress/today'
import { dueCards, REVIEW_ROUND } from '../../core/srs/scheduler'
import { Icon } from '../../ui/icons'
import { gamesForToday } from '../practice/games'
import { learnedPhrases } from '../shared/learned'
import { pathPartPath } from '../shared/lessonParts'

/** Số trò gợi ý thêm khi đã xong việc trong ngày. */
const EXTRA_GAMES = 2

/** Ba việc của hôm nay, để người học biết khi nào là đủ và có thể nghỉ. */
export function TodayCard() {
  const { cards, lessons: progress, settings } = useLearner()
  const now = new Date()
  const lesson = todayLesson(lessons, progress)
  const next = lesson && nextPathPart(lesson.id, progress)
  const dueCount = dueCards(cards, now).length
  const [game, ...otherGames] = gamesForToday(learnedPhrases(cards), now)
  const plan = dailyPlan({
    log: settings.today,
    now,
    hasStoryLeft: lesson !== undefined,
    dueCount,
    canPlay: game !== undefined,
  })
  if (cards.length === 0 || plan.length === 0) return null

  const storyPath = lesson && next ? pathPartPath(lesson.id, next) : '/'
  const doneCount = plan.filter((item) => item.isDone).length
  const isAllDone = doneCount === plan.length
  const rows: Readonly<Record<DailyTask, { title: string; to: string }>> = {
    chang: { title: 'Học một chặng truyện', to: storyPath },
    on: { title: dueCount > 0 ? `Ôn ${Math.min(dueCount, REVIEW_ROUND)} thẻ` : 'Ôn thẻ', to: '/on-tap' },
    choi: { title: game ? `Chơi: ${game.title}` : 'Chơi một trò', to: game?.to ?? '/luyen-tap' },
  }
  if (isAllDone) {
    const extras = [
      ...(lesson ? [{ title: 'Học thêm một chặng truyện', to: storyPath }] : []),
      ...otherGames.slice(0, EXTRA_GAMES).map(({ title, to }) => ({ title: `Chơi: ${title}`, to })),
    ]
    return (
      <section className="mt-5 rounded-3xl bg-surface p-4">
        <h2 className="flex items-center gap-3 text-lg font-bold">
          <span className="grid size-8 shrink-0 place-items-center rounded-full bg-sun text-[#231f2e]">
            <Icon name="check" className="size-5" />
          </span>
          Hôm nay vậy là đủ rồi!
        </h2>
        <p className="mt-1 text-base text-muted">Nghỉ được rồi. Còn thời gian thì học thêm:</p>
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
            <Link to={rows[task].to} className="flex min-h-14 items-center gap-3 active:opacity-70">
              <span className={`grid size-8 shrink-0 place-items-center rounded-full ${isDone ? 'bg-sun text-[#231f2e]' : 'border-2 border-line'}`}>
                {isDone && <Icon name="check" className="size-5" />}
              </span>
              <span className={`flex-1 text-lg ${isDone ? 'text-muted' : 'font-medium'}`}>
                {rows[task].title}
                {isDone && <span className="sr-only"> (đã xong)</span>}
              </span>
              {!isDone && <Icon name="next" className="size-5 text-muted" />}
            </Link>
          </li>
        ))}
      </ul>
    </section>
  )
}
