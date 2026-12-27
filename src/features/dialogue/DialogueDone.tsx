import { useEffect } from 'react'
import { useLearner } from '../../app/learner'
import { usePlayer } from '../../app/usePlayer'
import { useFeedback } from '../../app/useEffects'
import { findEpisode, lessons } from '../../core/content/loadContent'
import type { Episode, Lesson } from '../../core/content/schema'
import { isLessonDone } from '../../core/progress/progress'
import { Button, ButtonLink } from '../../ui/Button'
import { Scene } from '../../ui/Scene'
import { ExercisePage } from '../../ui/Shell'
import { lessonPath } from '../shared/lessonParts'
import { PlayFailureNotice } from '../shared/audioMessages'
import { PhraseRow } from '../shared/PhraseRow'
import { PlayAllButton } from '../shared/PlayAllButton'
import { KeepVoiceCard } from '../voice/KeepVoiceCard'

/** Kết tập: kể chuyện gì vừa xảy ra, rồi nhá hàng tập sau. */
type Props = { lesson: Lesson; episode: Episode; swapLabel: string; onSwap: () => void }

export function DialogueDone({ lesson, episode, swapLabel, onSwap }: Props) {
  const player = usePlayer()
  const playEffect = useFeedback()
  const { lessons: progress } = useLearner()
  const following = lessons.find((item) => item.order > lesson.order)
  // Đang đóng vai lại một tập cũ thì không nhá hàng tập đã xem.
  const next = following && !isLessonDone(following, progress) ? following : undefined
  const isReplay = following !== undefined && next === undefined
  useEffect(() => playEffect('xong'), [playEffect])
  return (
    <ExercisePage
      title={`Hết tập ${lesson.order}`}
      closeTo="/"
      step={1}
      total={1}
      isCountHidden
      footer={
        <div className="space-y-1">
          {next && (
            <ButtonLink isExit to={lessonPath(next.id)} className="w-full">
              Xem tập {next.order}: {findEpisode(next.id).title}
            </ButtonLink>
          )}
          <ButtonLink isExit to="/" variant={next ? 'quiet' : 'primary'} className="w-full">
            Về trang chủ
          </ButtonLink>
        </div>
      }
    >
      <Scene place={episode.place} partner={episode.partner} minhMood="mung" partnerMood="mung" className="aspect-[400/220] rounded-3xl sideways:hidden" />
      <h2 className="mt-5 text-3xl leading-tight font-bold">{episode.ending}</h2>
      {episode.teaser && !isReplay && (
        <div className="mt-6 rounded-2xl bg-sunken p-4">
          <p className="text-base font-bold text-sun-ink">Tập sau</p>
          <p className="mt-1 text-xl leading-snug">{episode.teaser}</p>
        </div>
      )}
      <Button variant="secondary" className="mt-6 w-full" onClick={onSwap}>
        {swapLabel}
      </Button>
      <KeepVoiceCard lesson={lesson} player={player} />
      <h3 className="mt-7 text-xl font-bold">Nghe lại</h3>
      <PlayFailureNotice failure={player.failure} />
      <PlayAllButton player={player} lines={lesson.dialogue.lines} />
      <ul className="mt-3 divide-y divide-line border-y border-line">
        {lesson.dialogue.lines.map((line) => (
          <PhraseRow key={line.id} phrase={line} player={player} />
        ))}
      </ul>
    </ExercisePage>
  )
}
