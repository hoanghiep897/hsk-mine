import { useEffect, useRef, useState } from 'react'
import { useLearner } from '../../app/learner'
import { usePlayer } from '../../app/usePlayer'
import { findEpisode } from '../../core/content/loadContent'
import type { Lesson } from '../../core/content/schema'
import { doneParts } from '../../core/progress/progress'
import { Button } from '../../ui/Button'
import { minhAt, Scene } from '../../ui/Scene'
import { ExercisePage } from '../../ui/Shell'
import { PlayFailureNotice } from '../shared/audioMessages'
import { lessonPath } from '../shared/lessonParts'
import { CurrentBubble, PastBubble } from './Bubble'
import { DialogueDone } from './DialogueDone'
import { findDialogueDraft, removeDialogueDraft, saveDialogueDraft, type DialogueDraft } from './dialogueDraft'
import { LearnerTurn, type TurnMode } from './LearnerTurn'

const TITLE = 'Đóng vai Minh'

export function DialoguePage({ lesson }: { lesson: Lesson }) {
  const { dialogue } = lesson
  const episode = findEpisode(lesson.id)
  const { finishPart, lessons: progress } = useLearner()
  const player = usePlayer()
  const { play } = player
  const [mode, setMode] = useState<TurnMode>('chon')
  /** Đổi vai: người học nói lời của người kia. */
  const [isSwapped, setIsSwapped] = useState(false)
  const [index, setIndex] = useState<number | null>(null)
  const [draft] = useState(() => findDialogueDraft(lesson.id, dialogue.lines.length))
  /** Người học đã chọn hoặc xem câu của lượt này. */
  const [isRevealed, setIsRevealed] = useState(false)
  const current = useRef<HTMLDivElement>(null)
  const line = index === null ? undefined : dialogue.lines[index]
  const partnerRole = dialogue.roles.find((role) => role.id !== dialogue.learnerRole) ?? dialogue.roles[0]
  const learnerRole = isSwapped ? partnerRole.id : dialogue.learnerRole
  const isLearnerTurn = line?.role === learnerRole
  const hasPlayed = doneParts(progress, lesson.id).includes('hoi-thoai')
  const characterOf = (role: string) => (role === dialogue.learnerRole ? minhAt(episode.place) : episode.partner)

  useEffect(() => {
    if (line && !isLearnerTurn) void play(line.id, line)
    if (index) current.current?.scrollIntoView({ block: 'start', behavior: 'smooth' })
  }, [line, isLearnerTurn, index, play])
  // Câu mẫu hiện ra đẩy nút ghi âm xuống dưới thanh đáy.
  useEffect(() => {
    if (isRevealed) current.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' })
  }, [isRevealed])

  const start = (chosenMode: TurnMode, shouldSwap = false) => {
    setMode(chosenMode)
    setIsSwapped(shouldSwap)
    setIndex(0)
    scrollTo(0, 0)
  }
  const resume = ({ index: at, mode: chosenMode, isSwapped: shouldSwap }: DialogueDraft) => {
    setMode(chosenMode)
    setIsSwapped(shouldSwap)
    setIndex(at)
  }
  if (index !== null && !line) {
    return (
      <DialogueDone
        lesson={lesson}
        episode={episode}
        swapLabel={isSwapped ? 'Đóng lại vai Minh' : `Đổi vai: bạn là ${partnerRole.name}`}
        onSwap={() => start('chon', !isSwapped)}
      />
    )
  }
  const next = () => {
    player.stop()
    const target = (index ?? 0) + 1
    setIsRevealed(false)
    setIndex(target)
    if (target < dialogue.lines.length) return saveDialogueDraft(lesson.id, { index: target, mode, isSwapped })
    removeDialogueDraft(lesson.id)
    scrollTo(0, 0)
    finishPart(lesson, 'hoi-thoai')
  }

  if (index === null || !line) {
    return (
      <ExercisePage
        title={TITLE}
        closeTo={lessonPath(lesson.id)}
        step={0}
        total={dialogue.lines.length}
        isCountHidden
        footer={
          <div className="space-y-2">
            {draft && (
              <Button className="w-full" onClick={() => resume(draft)}>
                Nói tiếp từ câu {draft.index + 1}/{dialogue.lines.length}
              </Button>
            )}
            {/* Đã đóng một lần thì mời tự nói, vì nhớ ra câu có ích hơn chọn câu. */}
            <Button variant={draft ? 'secondary' : 'primary'} className="w-full" onClick={() => start(hasPlayed ? 'tu-noi' : 'chon')}>
              {hasPlayed ? 'Tự nói, không gợi ý' : draft ? 'Bắt đầu lại, có gợi ý' : 'Bắt đầu, có gợi ý'}
            </Button>
            {hasPlayed ? (
              <div className="grid grid-cols-2 gap-2">
                <Button variant="secondary" onClick={() => start('chon')}>
                  Có gợi ý
                </Button>
                <Button variant="secondary" onClick={() => start('chon', true)}>
                  Đổi vai
                </Button>
              </div>
            ) : (
              <Button variant="quiet" className="w-full" onClick={() => start('tu-noi')}>
                Khó hơn: tự nói, không gợi ý
              </Button>
            )}
          </div>
        }
      >
        <Scene place={episode.place} partner={episode.partner} className="aspect-[400/220] rounded-3xl" />
        <h2 className="mt-5 text-3xl font-bold">{dialogue.title}</h2>
        <p className="mt-3 text-xl leading-relaxed">{dialogue.situation}</p>
        <p className="mt-3 text-muted">{partnerRole.name} nói trước, bạn đáp lại.</p>
        {hasPlayed && (
          <p className="mt-3 text-muted">Bạn đã đóng đoạn này rồi. Thử tự nói không gợi ý, hoặc đổi sang vai {partnerRole.name}.</p>
        )}
      </ExercisePage>
    )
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
        <Button className="w-full" disabled={!canGoOn} onClick={next}>
          {!isLearnerTurn ? 'Tiếp' : canGoOn ? 'Tôi nói rồi' : 'Chọn câu trả lời'}
        </Button>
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
          />
        ) : (
          <CurrentBubble line={line} character={characterOf(line.role)} isLearner={false} player={player} />
        )}
      </div>
    </ExercisePage>
  )
}
