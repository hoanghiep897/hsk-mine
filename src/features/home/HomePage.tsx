import { Link } from 'react-router'
import { useLearner } from '../../app/learner'
import { findEpisode, findLesson, lessons, stages } from '../../core/content/loadContent'
import type { Lesson, Stage } from '../../core/content/schema'
import {
  currentStreak, daysAway, doneParts, isLessonDone, nextPathPart, PATH_PARTS, todayLesson, weekDays,
} from '../../core/progress/progress'
import { nearestMilestone } from '../../core/progress/milestones'
import { dueCards, REVIEW_ROUND } from '../../core/srs/scheduler'
import { ButtonLink } from '../../ui/Button'
import { Icon } from '../../ui/icons'
import { Notice } from '../../ui/Notice'
import { Scene } from '../../ui/Scene'
import { TabPage } from '../../ui/Shell'
import { MissingVoiceNotice, useVoiceStatus } from '../shared/audioMessages'
import { learnedPhrases, TOTAL_PHRASES } from '../shared/learned'
import { useMilestones } from '../shared/useMilestones'
import { useStepsLeft } from '../leg/drafts'
import { BackupReminder } from './BackupReminder'
import { BringProgressCard, InstallCard, OtherAppNotice } from './InstallCard'
import { LONG_BREAK_DAYS, WelcomeBack } from './WelcomeBack'
import { TodayCard } from './TodayCard'
import { lessonPath, pathPartPath, pathPartTitle } from '../shared/lessonParts'

const WEEKDAYS = ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'] as const

function PathDots({ lessonId, className }: { lessonId: string; className: string }) {
  const { lessons: progress } = useLearner()
  const done = doneParts(progress, lessonId)
  const count = PATH_PARTS.filter((part) => done.includes(part)).length
  return (
    <span className="flex gap-1.5" role="img" aria-label={`Đã xong ${count} trên ${PATH_PARTS.length} chặng`}>
      {PATH_PARTS.map((part) => (
        <span key={part} className={`h-2 flex-1 rounded-full ${className} ${done.includes(part) ? '' : 'opacity-25'}`} />
      ))}
    </span>
  )
}

function ContinueCard({ lesson }: { lesson: Lesson }) {
  const { lessons: progress } = useLearner()
  const episode = findEpisode(lesson.id)
  const next = nextPathPart(lesson.id, progress) ?? PATH_PARTS[0]
  const stepsLeft = useStepsLeft(lesson.id, PATH_PARTS.indexOf(next))
  const isFirstTime = progress.length === 0 && stepsLeft === null
  return (
    <section className="overflow-hidden rounded-3xl bg-brand text-on-brand">
      <Scene place={episode.place} partner={episode.partner} className="aspect-[400/220]" />
      <div className="p-5">
        <p className="text-base">
          Tập {lesson.order}: {lesson.title}
        </p>
        <h2 className="mt-1 text-3xl font-bold">{episode.title}</h2>
        <div className="mt-4">
          <PathDots lessonId={lesson.id} className="bg-on-brand" />
        </div>
        <Link
          to={pathPartPath(lesson.id, next)}
          className="mt-4 flex min-h-16 items-center justify-between gap-3 rounded-2xl bg-on-brand px-5 py-2 text-xl leading-tight font-bold text-brand transition-transform active:scale-[0.98]"
        >
          <span>
            {isFirstTime ? 'Bắt đầu' : 'Học tiếp'}
            <span className="block text-base font-medium">{pathPartTitle(episode, next)}</span>
            {stepsLeft !== null && <span className="block text-base font-medium">Còn {stepsLeft} bước</span>}
          </span>
          <Icon name="next" />
        </Link>
      </div>
    </section>
  )
}

function Week() {
  const { days } = useLearner()
  const now = new Date()
  const streak = currentStreak(days, now)
  return (
    <section className="mt-5 rounded-3xl bg-surface p-4">
      <div className="flex items-center justify-between">
        <h2 className="flex items-center gap-2 text-lg font-bold">
          <Icon name="flame" className={`size-6 ${streak > 0 ? 'text-sun' : 'text-line'}`} />
          {streak > 0 ? `${streak} ngày liền` : 'Học hôm nay để thắp lửa'}
        </h2>
      </div>
      <ol className="mt-3 flex justify-between">
        {weekDays(days, now).map(({ isStudied, isToday }, index) => (
          <li key={WEEKDAYS[index]} className={`flex flex-col items-center gap-1 text-sm ${isToday ? 'font-bold' : 'text-muted'}`}>
            {WEEKDAYS[index]}
            <span
              className={`grid size-8 max-[360px]:size-7 place-items-center rounded-full ${isStudied ? 'bg-sun text-[#231f2e]' : 'bg-sunken'} ${isToday ? 'ring-2 ring-brand ring-offset-1 ring-offset-surface' : ''}`}
            >
              {isStudied && <Icon name="check" className="size-5" />}
              <span className="sr-only">{isStudied ? 'đã học' : 'chưa học'}</span>
            </span>
          </li>
        ))}
      </ol>
    </section>
  )
}

function AlbumCard() {
  const items = useMilestones()
  const nearest = nearestMilestone(items)
  if (!nearest && !items.some((item) => item.isReached)) return null
  return (
    <Link to="/album" className="mt-5 flex items-center gap-4 rounded-3xl bg-surface p-4 transition-transform active:scale-[0.98]">
      <span className="grid size-12 shrink-0 place-items-center rounded-full bg-sun text-[#231f2e]">
        <Icon name="star" />
      </span>
      <span className="flex-1">
        <span className="block text-lg leading-tight font-bold">
          {nearest ? `Sắp tới: ${nearest.title.toLowerCase()}` : 'Bạn đã đạt mọi cột mốc'}
        </span>
        <span className="text-base text-muted">
          {nearest ? `Đang ở ${nearest.value}/${nearest.target}. ` : ''}Mở album
        </span>
      </span>
      <Icon name="next" className="size-5 text-muted" />
    </Link>
  )
}

function EpisodeRow({ lesson }: { lesson: Lesson }) {
  const { lessons: progress } = useLearner()
  const episode = findEpisode(lesson.id)
  const isDone = isLessonDone(lesson, progress)
  return (
    <li>
      <Link
        to={lessonPath(lesson.id)}
        className="flex items-center gap-4 rounded-2xl bg-surface p-2.5 pr-4 transition-transform active:scale-[0.98]"
      >
        <Scene place={episode.place} partner={episode.partner} className="still h-20 w-28! max-[360px]:w-20! shrink-0 rounded-xl" />
        <span className="min-w-0 flex-1">
          <span className="block text-base text-muted">Tập {lesson.order}</span>
          <span className="block text-lg leading-tight font-bold">{episode.title}</span>
          <span className="block text-base leading-tight text-muted">{lesson.title}</span>
          <span className="mt-2 block">
            <PathDots lessonId={lesson.id} className={isDone ? 'bg-good' : 'bg-brand'} />
          </span>
        </span>
        {isDone && <Icon name="check" className="size-6 text-good" />}
      </Link>
    </li>
  )
}

/** Chỉ mở sẵn phần đang học. Các phần khác gập lại để danh sách không dài. */
function StageSection({ stage, isCurrent }: { stage: Stage; isCurrent: boolean }) {
  const { lessons: progress } = useLearner()
  const doneCount = stage.lessons.filter(({ id }) => {
    const lesson = findLesson(id)
    return lesson && isLessonDone(lesson, progress)
  }).length
  return (
    <details open={isCurrent} className="group border-b border-line py-3">
      <summary className="flex min-h-14 cursor-pointer list-none items-center gap-3 [&::-webkit-details-marker]:hidden">
        <span className="flex-1">
          <span role="heading" aria-level={2} className="block text-xl font-bold">
            {stage.title}
          </span>
          <span className="block text-base text-muted">{stage.summary}</span>
        </span>
        <span className={`text-base ${doneCount === stage.lessons.length ? 'font-bold text-good' : 'text-muted'}`}>
          {doneCount}/{stage.lessons.length} tập
        </span>
        <Icon name="next" className="size-5 text-muted transition-transform group-open:rotate-90" />
      </summary>
      <ul className="mt-3 space-y-3">
        {stage.lessons.map((item) => {
          const lesson = findLesson(item.id)
          if (lesson) return <EpisodeRow key={item.id} lesson={lesson} />
          return (
            <li key={item.id} className="flex min-h-14 items-center justify-between rounded-2xl bg-sunken px-4 text-muted">
              {item.title}
              <span className="text-base">Sắp có</span>
            </li>
          )
        })}
      </ul>
    </details>
  )
}

/** Học hết truyện: vẫn có đúng một việc rõ ràng để làm mỗi ngày. */
function StoryDone({ dueCount }: { dueCount: number }) {
  return (
    <section className="overflow-hidden rounded-3xl bg-brand text-on-brand">
      <Scene place="gap-mat" partner="lan" minhMood="mung" partnerMood="mung" className="aspect-[400/220]" />
      <div className="p-5">
        <h2 className="text-3xl font-bold">Bạn đã đi hết câu chuyện</h2>
        <p className="mt-1">Giữ tiếng Trung bằng vài phút mỗi ngày.</p>
        <ButtonLink to={dueCount > 0 ? '/on-tap' : '/tinh-huong'} className="mt-4 w-full bg-on-brand! text-brand!">
          {dueCount > 0 ? `Ôn ${Math.min(dueCount, REVIEW_ROUND)} thẻ` : 'Thử tình huống bất ngờ'}
        </ButtonLink>
      </div>
    </section>
  )
}

export function HomePage() {
  const { cards, days, lessons: progress, saveError } = useLearner()
  const voice = useVoiceStatus()
  const today = todayLesson(lessons, progress)
  const due = dueCards(cards, new Date()).length
  const away = daysAway(days, new Date())
  const learnedCount = learnedPhrases(cards).length
  return (
    <TabPage>
      <header className="mb-4 flex items-baseline justify-between gap-4">
        <h1 className="text-2xl font-bold">Nghe Nói</h1>
        {learnedCount > 0 && (
          <Link to="/so-cau" className="-my-3 py-3 font-medium text-brand">
            {learnedCount}/{TOTAL_PHRASES} câu
          </Link>
        )}
      </header>
      {saveError && (
        <div className="mb-4">
          <Notice title={saveError} tone="bad" />
        </div>
      )}
      {(voice?.status === 'missing' || voice?.status === 'unsupported') && (
        <div className="mb-4">
          <MissingVoiceNotice status={voice.status} />
        </div>
      )}
      <OtherAppNotice />
      {away >= LONG_BREAK_DAYS && due > 0 && <WelcomeBack daysAway={away} dueCount={due} />}
      {today ? (
        <ContinueCard lesson={today} />
      ) : (
        <StoryDone dueCount={due} />
      )}
      <TodayCard />
      <Week />
      <InstallCard />
      <BringProgressCard />
      <BackupReminder />
      <AlbumCard />
      <div className="mt-4">
        {stages.map((stage) => (
          <StageSection key={stage.id} stage={stage} isCurrent={stage.lessons.some(({ id }) => id === today?.id)} />
        ))}
      </div>
    </TabPage>
  )
}
