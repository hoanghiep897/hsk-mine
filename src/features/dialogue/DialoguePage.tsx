import { useEffect, useRef, useState } from 'react'
import { useLearner } from '../../app/learner'
import { usePlayer, type Player } from '../../app/usePlayer'
import type { DialogueLine, Lesson } from '../../core/content/schema'
import { Button } from '../../ui/Button'
import { Icon } from '../../ui/icons'
import { ExercisePage } from '../../ui/Shell'
import { PlayFailureNotice } from '../shared/audioMessages'
import { lessonPath } from '../shared/lessonParts'
import { isClipPlaying, ListenButtons } from '../shared/ListenButtons'
import { PartDone } from '../shared/PartDone'
import { UtteranceView } from '../shared/PhraseDetails'
import { RecordPanel } from '../shared/RecordPanel'

const TITLE = 'Hội thoại'

/** Câu đã qua: bấm để nghe lại. */
function PastLine({ line, speaker, isLearner, player }: { line: DialogueLine; speaker: string; isLearner: boolean; player: Player }) {
  return (
    <li className={isLearner ? 'pl-10' : 'pr-10'}>
      <button
        type="button"
        onClick={() => void player.play(line.id, line)}
        className={`w-full rounded-2xl px-4 py-3 text-left ${isLearner ? 'bg-sunken' : 'bg-surface'}`}
      >
        <span className="flex items-center justify-between text-base text-muted">
          {speaker}
          <Icon name="play" className="size-4" />
        </span>
        <span className="block text-xl font-bold">{line.pinyin}</span>
        <span className="block text-base">{line.meaning}</span>
      </button>
    </li>
  )
}

function LearnerTurn({ line, player }: { line: DialogueLine; player: Player }) {
  const [isHintShown, setIsHintShown] = useState(false)
  return (
    <section className="space-y-4">
      <div>
        <p className="text-base text-muted">Đến lượt bạn. Hãy nói:</p>
        {isHintShown ? (
          <div className="mt-2">
            <UtteranceView item={line} size="md" isPlaying={isClipPlaying(player, line.id)} />
          </div>
        ) : (
          <p className="text-3xl font-bold">{line.meaning}</p>
        )}
      </div>
      {isHintShown ? (
        <ListenButtons player={player} name={line.id} clip={line} />
      ) : (
        <Button variant="secondary" className="w-full" onClick={() => setIsHintShown(true)}>
          Xem gợi ý
        </Button>
      )}
      <RecordPanel player={player} name={line.id} clip={line} />
    </section>
  )
}

export function DialoguePage({ lesson }: { lesson: Lesson }) {
  const { dialogue } = lesson
  const { finishPart } = useLearner()
  const player = usePlayer()
  const { play } = player
  const [index, setIndex] = useState<number | null>(null)
  const current = useRef<HTMLDivElement>(null)
  const line = index === null ? undefined : dialogue.lines[index]
  const isLearnerTurn = line?.role === dialogue.learnerRole
  const nameOf = (role: string) => dialogue.roles.find((item) => item.id === role)?.name ?? role

  useEffect(() => {
    if (line && !isLearnerTurn) void play(line.id, line)
    if (index) current.current?.scrollIntoView({ block: 'start', behavior: 'smooth' })
  }, [line, isLearnerTurn, index, play])

  if (index !== null && !line) {
    return <PartDone title={TITLE} lesson={lesson} headline="Xong đoạn hội thoại" />
  }

  const next = () => {
    player.stop()
    const target = index === null ? 0 : index + 1
    setIndex(target)
    if (target === dialogue.lines.length) finishPart(lesson, 'hoi-thoai')
  }

  return (
    <ExercisePage
      title={TITLE}
      closeTo={lessonPath(lesson.id)}
      step={index ?? 0}
      total={dialogue.lines.length}
      footer={
        <Button variant={isLearnerTurn ? 'secondary' : 'primary'} className="w-full" onClick={next}>
          {index === null ? 'Bắt đầu' : isLearnerTurn ? 'Tôi nói xong' : 'Tiếp'}
        </Button>
      }
    >
      <PlayFailureNotice failure={player.failure} />
      {index === null ? (
        <>
          <h2 className="text-4xl font-bold">{dialogue.title}</h2>
          <p className="mt-3 text-xl leading-relaxed">{dialogue.situation}</p>
          <p className="mt-3 text-muted">App đọc lời của {nameOf(dialogue.lines[0].role)}, bạn nói vai còn lại.</p>
        </>
      ) : (
        <ul className="space-y-3">
          {dialogue.lines.slice(0, index).map((past) => (
            <PastLine
              key={past.id}
              line={past}
              speaker={nameOf(past.role)}
              isLearner={past.role === dialogue.learnerRole}
              player={player}
            />
          ))}
        </ul>
      )}
      {line && (
        <div ref={current} key={line.id} className="mt-6 scroll-mt-4">
          {isLearnerTurn ? (
            <LearnerTurn line={line} player={player} />
          ) : (
            <section className="space-y-4">
              <p className="text-base text-muted">{nameOf(line.role)} nói:</p>
              <UtteranceView item={line} size="md" isPlaying={isClipPlaying(player, line.id)} />
              <ListenButtons player={player} name={line.id} clip={line} />
            </section>
          )}
        </div>
      )}
    </ExercisePage>
  )
}
