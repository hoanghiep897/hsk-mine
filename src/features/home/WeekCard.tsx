import { Link } from 'react-router'
import { useLearner } from '../../app/learner'
import { useServices } from '../../app/services'
import { currentStreak, weekDays } from '../../core/progress/progress'
import { durationLabel, lastWeek } from '../../core/progress/studyTime'
import { Icon } from '../../ui/icons'
import { useStudyTime } from './useStudyTime'

const WEEKDAYS = ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'] as const

/** Hôm nay học bao lâu, và còn cách mục tiêu bao xa nếu có đặt trong Cài đặt. */
function StudyTime({ now }: { now: Date }) {
  const { today, week, goal, left } = useStudyTime(now)
  if (goal === 0 && week === 0) return null
  const isReached = goal > 0 && left === 0
  const weekNote = week > today ? `, cả tuần ${durationLabel(week)}` : ''
  return (
    <>
      <p className="mt-1 text-base text-muted">
        {isReached && <span className="font-bold text-good">Đủ mục tiêu! </span>}
        Hôm nay {goal > 0 ? `${today}/${goal} phút` : durationLabel(today)}
        {weekNote}
      </p>
      {goal === 0 && (
        <Link to="/cai-dat" className="-mb-2 inline-flex min-h-12 items-center font-bold text-brand active:opacity-70">
          Đặt mục tiêu mỗi ngày
        </Link>
      )}
      {goal > 0 && (
        <div aria-hidden="true" className="mt-2 h-2 overflow-hidden rounded-full bg-sunken">
          <div className="h-full rounded-full bg-sun" style={{ width: `${Math.min(1, today / goal) * 100}%` }} />
        </div>
      )}
    </>
  )
}

function LastWeek({ now }: { now: Date }) {
  const { days } = useLearner()
  const last = lastWeek(days, useServices().clock.read(), now)
  if (!last) return null
  const time = last.minutes > 0 ? `, ${durationLabel(last.minutes)}` : ''
  return <p className="mt-1 text-base">{`Tuần trước: học ${last.days} ngày${time}`}</p>
}

/** Chuỗi ngày học và các ngày trong tuần này. */
export function WeekCard() {
  const { days } = useLearner()
  const now = new Date()
  const streak = currentStreak(days, now)
  return (
    <section className="mt-5 rounded-3xl bg-surface p-4">
      <h2 className="flex items-center gap-2 text-lg font-bold">
        <Icon name="flame" className={`size-6 ${streak > 0 ? 'text-sun' : 'text-line'}`} />
        {streak > 0 ? `${streak} ngày liền` : 'Học hôm nay để thắp lửa'}
      </h2>
      <LastWeek now={now} />
      <StudyTime now={now} />
      <ol className="mt-3 grid grid-cols-7 gap-1">
        {weekDays(days, now).map(({ isStudied, isToday }, index) => (
          <li key={WEEKDAYS[index]} className={`flex flex-col items-center gap-1 text-sm ${isToday ? 'font-bold' : 'text-muted'}`}>
            {WEEKDAYS[index]}
            <span
              className={`relative grid aspect-square w-full max-w-8 place-items-center rounded-full ${isStudied ? 'bg-sun text-[#231f2e]' : 'bg-sunken'} ${isToday ? 'ring-2 ring-brand ring-offset-1 ring-offset-surface' : ''}`}
            >
              {isStudied && <Icon name="check" className="size-2/3" />}
              <span className="sr-only">{isStudied ? 'đã học' : 'chưa học'}</span>
            </span>
          </li>
        ))}
      </ol>
    </section>
  )
}
