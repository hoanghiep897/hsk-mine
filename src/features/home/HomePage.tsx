import { Link } from 'react-router'
import { useLearner } from '../../app/learner'
import { findLesson, lessons, stages } from '../../core/content/loadContent'
import type { Lesson, Stage } from '../../core/content/schema'
import { currentStreak, doneParts, isLessonDone, partsOf, stageProgress, todayLesson } from '../../core/progress/progress'
import { dueCards } from '../../core/srs/scheduler'
import { ButtonLink } from '../../ui/Button'
import { Icon } from '../../ui/icons'
import { Notice } from '../../ui/Notice'
import { TabPage } from '../../ui/Shell'
import { lessonPath, nextPart, PART_INFO, partPath } from '../shared/lessonParts'

function TodayLesson({ lesson }: { lesson: Lesson }) {
  const { lessons: progress } = useLearner()
  const parts = partsOf(lesson)
  const done = doneParts(progress, lesson.id)
  const next = nextPart(lesson, progress) ?? parts[0]
  return (
    <section className="rounded-3xl bg-brand p-5 text-on-brand">
      <p className="text-base">Bài hôm nay</p>
      <h2 className="mt-1 text-4xl font-bold">{lesson.title}</h2>
      <p className="mt-2">{lesson.goal}</p>
      <div className="mt-5 flex gap-1.5" role="img" aria-label={`Đã xong ${done.length} trên ${parts.length} phần`}>
        {parts.map((part) => (
          <span key={part} className={`h-2 flex-1 rounded-full bg-on-brand ${done.includes(part) ? '' : 'opacity-30'}`} />
        ))}
      </div>
      <Link
        to={partPath(lesson.id, next)}
        className="mt-4 flex min-h-16 items-center justify-between rounded-2xl bg-on-brand px-5 text-xl font-bold text-brand"
      >
        {done.length === 0 ? 'Bắt đầu' : 'Học tiếp'}: {PART_INFO[next].title}
        <Icon name="next" />
      </Link>
    </section>
  )
}

function ReviewRow({ count }: { count: number }) {
  return (
    <section className="flex items-center justify-between gap-4 py-5">
      <div>
        <h2 className="text-xl font-bold">{count > 0 ? `${count} thẻ cần ôn` : 'Chưa có thẻ cần ôn'}</h2>
        <p className="text-base text-muted">
          {count > 0 ? 'Ôn trước khi học bài mới' : 'Học xong câu mới sẽ có thẻ ở đây'}
        </p>
      </div>
      {count > 0 && (
        <ButtonLink to="/on-tap" variant="secondary">
          Ôn ngay
        </ButtonLink>
      )}
    </section>
  )
}

function StageRow({ stage }: { stage: Stage }) {
  const { lessons: progress } = useLearner()
  const { done, total } = stageProgress(stage, lessons, progress)
  return (
    <li className="border-t border-line py-4">
      <div className="flex items-baseline justify-between gap-3">
        <h3 className="text-xl font-bold">{stage.title}</h3>
        <span className="text-base tabular-nums text-muted">
          {done}/{total} bài
        </span>
      </div>
      <p className="text-base text-muted">{stage.summary}</p>
      <progress
        value={done}
        max={total}
        aria-label={`Tiến độ chặng ${stage.title}`}
        className="mt-2 h-2 w-full appearance-none overflow-hidden rounded-full [&::-moz-progress-bar]:bg-brand [&::-webkit-progress-bar]:bg-sunken [&::-webkit-progress-value]:bg-brand"
      />
      <ul className="mt-2">
        {stage.lessons.map((item) => {
          const lesson = findLesson(item.id)
          if (!lesson) {
            return (
              <li key={item.id} className="flex min-h-12 items-center justify-between text-muted">
                {item.title}
                <span className="text-base">Sắp có</span>
              </li>
            )
          }
          return (
            <li key={item.id}>
              <Link to={lessonPath(lesson.id)} className="flex min-h-12 items-center justify-between font-medium">
                {lesson.title}
                <Icon
                  name={isLessonDone(lesson, progress) ? 'check' : 'next'}
                  className={`size-5 ${isLessonDone(lesson, progress) ? 'text-good' : 'text-muted'}`}
                />
              </Link>
            </li>
          )
        })}
      </ul>
    </li>
  )
}

export function HomePage() {
  const { cards, days, lessons: progress, saveError } = useLearner()
  const now = new Date()
  const today = todayLesson(lessons, progress)
  const streak = currentStreak(days, now)
  return (
    <TabPage>
      <header className="mb-5 flex items-baseline justify-between gap-4">
        <h1 className="text-2xl font-bold">Nghe Nói</h1>
        <p className="font-medium">{streak > 0 ? `${streak} ngày liền` : 'Bắt đầu chuỗi ngày học'}</p>
      </header>
      {saveError && (
        <div className="mb-4">
          <Notice title={saveError} tone="bad" />
        </div>
      )}
      {today ? (
        <TodayLesson lesson={today} />
      ) : (
        <Notice title="Bạn đã học hết các bài hiện có">
          <p>Hãy ôn thẻ mỗi ngày và luyện lại phần nói.</p>
        </Notice>
      )}
      <ReviewRow count={dueCards(cards, now).length} />
      <h2 className="sr-only">Lộ trình</h2>
      <ul>
        {stages.map((stage) => (
          <StageRow key={stage.id} stage={stage} />
        ))}
      </ul>
    </TabPage>
  )
}
