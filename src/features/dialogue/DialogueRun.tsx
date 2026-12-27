import { useEffect, useRef, useState } from 'react'
import { usePlayer } from '../../app/usePlayer'
import type { findEpisode } from '../../core/content/loadContent'
import type { Lesson, Utterance } from '../../core/content/schema'
import { Button } from '../../ui/Button'
import { minhAt } from '../../ui/Scene'
import { ExercisePage } from '../../ui/Shell'
import { PlayFailureNotice } from '../shared/audioMessages'
import { lessonPath } from '../shared/lessonParts'
import { CurrentBubble, PastBubble } from './Bubble'
import { LearnerTurn, type TurnMode } from './LearnerTurn'

type Props = {
  lesson: Lesson
  episode: ReturnType<typeof findEpisode>
  index: number
  mode: TurnMode
  /** Vai mà người học đang nói. */
  learnerRole: string
  onNext: () => void
}

/** Đang đóng vai: các câu đã qua, và lượt hiện tại. */
export function DialogueRun({ lesson, episode, index, mode, learnerRole, onNext }: Props) {
  const { dialogue } = lesson
  const player = usePlayer()
  const { play } = player
  /** Người học đã chọn hoặc xem câu của lượt này. */
  const [isRevealed, setIsRevealed] = useState(false)
  const [missed, setMissed] = useState<Utterance | null>(null)
  const current = useRef<HTMLDivElement>(null)
  const line = dialogue.lines[index]
  const isLearnerTurn = line.role === learnerRole
  const characterOf = (role: string) => (role === dialogue.learnerRole ? minhAt(episode.place) : episode.partner)

  useEffect(() => {
    if (!isLearnerTurn) void play(line.id, line)
    if (index) current.current?.scrollIntoView({ block: 'start', behavior: 'smooth' })
  }, [line, isLearnerTurn, index, play])
  // Câu mẫu hiện ra đẩy nút ghi âm xuống dưới thanh đáy.
  useEffect(() => {
    if (isRevealed) current.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' })
  }, [isRevealed])

  const next = () => {
    player.stop()
    setIsRevealed(false)
    setMissed(null)
    onNext()
  }
  const canGoOn = !isLearnerTurn || isRevealed || mode === 'tu-noi'
  return (
    <ExercisePage
      title={dialogue.title}
      closeTo={lessonPath(lesson.id)}
      step={index}
      total={dialogue.lines.length}
      isCountHidden
      confirmExit={index > 0 ? 'Bạn quay lại lúc nào cũng được, app nhớ bạn đang ở câu này.' : undefined}
      footer={
        canGoOn ? (
          <Button className="w-full" onClick={next}>
            {isLearnerTurn ? 'Tôi nói rồi' : 'Tiếp'}
          </Button>
        ) : (
          <p role="status" className={`flex min-h-14 items-center justify-center text-center ${missed ? 'text-bad' : 'text-muted'}`}>
            {missed ? `Câu vừa chọn nghĩa là: ${missed.meaning}` : 'Chọn câu trả lời'}
          </p>
        )
      }
    >
      <PlayFailureNotice failure={player.failure} />
      <ul className="space-y-3">
        {dialogue.lines.slice(0, index).map((past) => (
          <PastBubble
            key={past.id}
            line={past}
            character={characterOf(past.role)}
            isLearner={past.role === learnerRole}
            player={player}
          />
        ))}
      </ul>
      <div ref={current} key={line.id} className="mt-3 scroll-mt-4 scroll-mb-28">
        {isLearnerTurn ? (
          <LearnerTurn
            lesson={lesson}
            line={line}
            mode={mode}
            character={characterOf(line.role)}
            player={player}
            isRevealed={isRevealed}
            onReveal={() => setIsRevealed(true)}
            onMiss={setMissed}
          />
        ) : (
          <CurrentBubble line={line} character={characterOf(line.role)} isLearner={false} player={player} />
        )}
      </div>
    </ExercisePage>
  )
}
