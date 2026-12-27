import { useEffect, type CSSProperties } from 'react'
import { useLearner } from '../../app/learner'
import { usePlayer } from '../../app/usePlayer'
import { useFeedback } from '../../app/useEffects'
import type { Episode, Lesson, Phrase } from '../../core/content/schema'
import { currentStreak, nextPathPart } from '../../core/progress/progress'
import { ButtonLink } from '../../ui/Button'
import { Icon } from '../../ui/icons'
import { Scene } from '../../ui/Scene'
import { ExercisePage } from '../../ui/Shell'
import { lessonPath, pathPartPath, pathPartTitle } from '../shared/lessonParts'
import { PhraseRow } from '../shared/PhraseRow'

const MAX_STARS = 3
const starsOf = (missCount: number) => (missCount === 0 ? MAX_STARS : missCount <= 2 ? 2 : 1)
const HEADLINES = ['', 'Xong rồi!', 'Tốt lắm!', 'Không sai câu nào!'] as const

function Stars({ count }: { count: number }) {
  return (
    <div role="img" aria-label={`${count} trên ${MAX_STARS} sao`} className="flex justify-center gap-2">
      {Array.from({ length: MAX_STARS }, (_, index) => (
        <span key={index} className="pop" style={{ '--i': index } as CSSProperties}>
          <Icon name="star" className={`size-14 ${index < count ? 'text-sun' : 'text-line'}`} />
        </span>
      ))}
    </div>
  )
}

type Props = { lesson: Lesson; episode: Episode; legIndex: number; phrases: readonly Phrase[]; missCount: number; isReplay: boolean }

export function LegDone({ lesson, episode, legIndex, phrases, missCount, isReplay }: Props) {
  const { lessons, days } = useLearner()
  const player = usePlayer()
  const playEffect = useFeedback()
  const next = nextPathPart(lesson.id, lessons)
  const streak = currentStreak(days, new Date())
  const stars = starsOf(missCount)
  useEffect(() => playEffect('xong'), [playEffect])

  return (
    <ExercisePage
      title={episode.legs[legIndex].title}
      closeTo="/"
      step={1}
      total={1}
      isCountHidden
      footer={
        <div className="space-y-1">
          <ButtonLink isExit to={next ? pathPartPath(lesson.id, next) : lessonPath(lesson.id)} className="w-full">
            {next ? `Tiếp: ${pathPartTitle(episode, next)}` : 'Về tập truyện'}
          </ButtonLink>
          <ButtonLink isExit to="/" variant="quiet" className="w-full">
            Nghỉ ở đây
          </ButtonLink>
        </div>
      }
    >
      <Scene place={episode.place} partner={episode.partner} minhMood="mung" partnerMood="mung" className="h-44 rounded-3xl sideways:hidden" />
      <div className="-mt-7">
        <Stars count={stars} />
      </div>
      <h2 className="mt-2 text-center text-4xl font-bold">{HEADLINES[stars]}</h2>
      <p className="mt-1 text-center text-xl">
        {streak > 1 ? `Bạn đã học ${streak} ngày liền.` : 'Hôm nay của bạn đã được thắp lửa.'}
      </p>
      <h3 className="mt-7 text-xl font-bold">Bạn vừa {isReplay ? 'ôn lại' : 'học'} {phrases.length} câu</h3>
      <ul className="mt-2 divide-y divide-line border-y border-line">
        {phrases.map((phrase) => (
          <PhraseRow key={phrase.id} phrase={phrase} player={player} />
        ))}
      </ul>
    </ExercisePage>
  )
}
