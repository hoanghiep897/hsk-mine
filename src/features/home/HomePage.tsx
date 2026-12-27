import { Link } from 'react-router'
import { useLearner } from '../../app/learner'
import { findEpisode, findLesson, lessons, stages } from '../../core/content/loadContent'
import type { Lesson, Stage } from '../../core/content/schema'
import { PATH_PARTS, daysAway, doneParts, isLessonDone, nextPathPart, stageProgress, todayLesson } from '../../core/progress/progress'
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
import { CallCard } from './CallCard'
import { BringProgressCard, InstallCard, OtherAppNotice } from './InstallCard'
import { LONG_BREAK_DAYS, WelcomeBack } from './WelcomeBack'
import { TodayCard } from './TodayCard'
import { WeekCard } from './WeekCard'
import { lessonPath, pathPartPath, pathPartTitle } from '../shared/lessonParts'

/** Cầm ngang máy thì tranh nằm cạnh chữ, để nút học không bị đẩy khỏi màn. */
const HERO = 'overflow-hidden rounded-3xl bg-brand text-on-brand sideways:flex'
const HERO_SCENE = 'aspect-[400/220] sideways:aspect-auto sideways:w-2/5!'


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
    <section className={HERO}>
      <Scene place={episode.place} partner={episode.partner} className={HERO_SCENE} />
      <div className="p-5 sideways:min-w-0 sideways:flex-1">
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
        <Scene place={episode.place} partner={episode.partner} className="still h-20 w-[min(7rem,28vw)]! shrink-0 rounded-xl" />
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

/** Bài trộn ở cuối mỗi phần. Ai đã biết sẵn thì làm bài này để bỏ qua cả phần. */
function StageTestRow({ stage, hasStarted }: { stage: Stage; hasStarted: boolean }) {
  const isPassed = useLearner().settings.passedStages.includes(stage.id)
  return (
    <li>
      <Link to={`/thu-suc/${stage.id}`} className="flex min-h-16 items-center gap-4 rounded-2xl bg-sunken px-4 py-2 transition-transform active:scale-[0.98]">
        <Icon name="star" className={`size-6 ${isPassed ? 'text-sun-ink' : 'text-brand'}`} />
        <span className="min-w-0 flex-1">
          <span className="block text-lg leading-tight font-bold">Thử sức cuối phần</span>
          <span className="block text-base leading-tight text-muted">
            {isPassed ? 'Đã đạt. Làm lại lúc nào cũng được' : hasStarted ? 'Nghe và nói trộn cả phần' : 'Biết phần này rồi? Đạt là được bỏ qua'}
          </span>
        </span>
        {isPassed ? <Icon name="check" className="size-6 text-good" /> : <Icon name="next" className="size-5 text-muted" />}
      </Link>
    </li>
  )
}

/** Chỉ mở sẵn phần đang học. Các phần khác gập lại để danh sách không dài. */
function StageSection({ stage, isCurrent }: { stage: Stage; isCurrent: boolean }) {
  const { lessons: progress } = useLearner()
  const { done, total } = stageProgress(stage, lessons, progress)
  return (
    <details open={isCurrent} className="group border-b border-line py-3">
      <summary className="flex min-h-14 cursor-pointer list-none items-center gap-3 [&::-webkit-details-marker]:hidden">
        <span className="flex-1">
          <span role="heading" aria-level={2} className="block text-xl font-bold">
            {stage.title}
          </span>
          <span className="block text-base text-muted">{stage.summary}</span>
        </span>
        <span className={`text-base ${done === total ? 'font-bold text-good' : 'text-muted'}`}>
          {done}/{total} tập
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
        <StageTestRow stage={stage} hasStarted={done > 0} />
      </ul>
    </details>
  )
}

/** Học hết truyện: vẫn có đúng một việc rõ ràng để làm mỗi ngày. */
function StoryDone({ dueCount }: { dueCount: number }) {
  return (
    <section className={HERO}>
      <Scene place="gap-mat" partner="lan" minhMood="mung" partnerMood="mung" className={HERO_SCENE} />
      <div className="p-5 sideways:min-w-0 sideways:flex-1">
        <h2 className="text-3xl font-bold">Bạn đã đi hết câu chuyện</h2>
        <p className="mt-1">Giữ tiếng Trung bằng vài phút mỗi ngày.</p>
        <ButtonLink to={dueCount > 0 ? '/on-tap' : '/dap-ngay'} className="mt-4 w-full bg-on-brand! text-brand!">
          {dueCount > 0 ? `Ôn ${Math.min(dueCount, REVIEW_ROUND)} thẻ` : 'Nghe rồi đáp ngay'}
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
      {cards.length === 0 && progress.length === 0 && (
        <Link to={`/thu-suc/${stages[0].id}`} className="mt-3 flex min-h-12 items-center justify-center text-center font-bold text-brand">
          Đã biết chút tiếng Trung? Thử sức
        </Link>
      )}
      <CallCard />
      <TodayCard />
      <WeekCard />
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
