import { useState } from 'react'
import { useLearner } from '../../app/learner'
import { usePlayer, type Player } from '../../app/usePlayer'
import type { IntroCard, Lesson, Phrase } from '../../core/content/schema'
import { Button } from '../../ui/Button'
import { Pinyin } from '../../ui/Pinyin'
import { ExercisePage } from '../../ui/Shell'
import { PlayFailureNotice } from '../shared/audioMessages'
import { HanziToggle } from '../shared/HanziToggle'
import { lessonPath } from '../shared/lessonParts'
import { isClipPlaying, ListenButtons } from '../shared/ListenButtons'
import { PartDone } from '../shared/PartDone'
import { HanVietList, UtteranceView } from '../shared/PhraseDetails'

type Step = { kind: 'intro'; card: IntroCard } | { kind: 'phrase'; phrase: Phrase }

function IntroStep({ card, player }: { card: IntroCard; player: Player }) {
  return (
    <div>
      <h2 className="text-3xl font-bold">{card.title}</h2>
      <p className="mt-3 text-xl leading-relaxed">{card.body}</p>
      <ul className="mt-6 space-y-6">
        {card.examples.map((example) => (
          <li key={example.hanzi} className="space-y-4 border-t border-line pt-5">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <Pinyin
                pinyin={example.pinyin}
                sandhi={example.sandhi}
                isPlaying={isClipPlaying(player, example.hanzi)}
              />
              <p className="text-xl">{example.meaning}</p>
            </div>
            <ListenButtons player={player} name={example.hanzi} clip={example} />
          </li>
        ))}
      </ul>
    </div>
  )
}

function PhraseStep({ phrase, player }: { phrase: Phrase; player: Player }) {
  return (
    <div className="space-y-6">
      <UtteranceView item={phrase} isPlaying={isClipPlaying(player, phrase.id)} />
      {phrase.note && <p className="text-lg leading-relaxed">{phrase.note}</p>}
      <HanVietList phrase={phrase} />
      {phrase.review.status === 'can-kiem-tra' && (
        <p className="text-base text-muted">Câu này đang chờ người bản xứ kiểm tra.</p>
      )}
      <HanziToggle />
    </div>
  )
}

export function StudyPage({ lesson }: { lesson: Lesson }) {
  const { finishPart } = useLearner()
  const player = usePlayer()
  const [index, setIndex] = useState(0)
  const steps: readonly Step[] = [
    ...lesson.intro.map((card) => ({ kind: 'intro' as const, card })),
    ...lesson.phrases.map((phrase) => ({ kind: 'phrase' as const, phrase })),
  ]
  const step = steps[index]

  if (!step) {
    return (
      <PartDone title="Học câu mới" lesson={lesson} headline={`Xong ${lesson.phrases.length} câu`}>
        <p className="text-xl">Các câu này đã vào phần Ôn tập. Mỗi câu có một thẻ nghe và một thẻ nói.</p>
      </PartDone>
    )
  }

  const goTo = (target: number) => {
    player.stop()
    setIndex(target)
    scrollTo(0, 0)
    if (target >= steps.length) finishPart(lesson, 'hoc')
    const next = steps[target]
    if (next?.kind === 'phrase') void player.play(next.phrase.id, next.phrase)
  }

  return (
    <ExercisePage
      title={step.kind === 'intro' ? 'Trước khi vào bài' : 'Học câu mới'}
      closeTo={lessonPath(lesson.id)}
      step={index}
      total={steps.length}
      footer={
        <div className="space-y-3">
          {step.kind === 'phrase' && <ListenButtons player={player} name={step.phrase.id} clip={step.phrase} />}
          <div className="flex gap-3">
            {index > 0 && (
              <Button variant="secondary" onClick={() => goTo(index - 1)}>
                Trước
              </Button>
            )}
            <Button className="flex-1" onClick={() => goTo(index + 1)}>
              {index === steps.length - 1 ? 'Học xong' : 'Tiếp'}
            </Button>
          </div>
        </div>
      }
    >
      <PlayFailureNotice failure={player.failure} />
      <div key={index} className={player.failure ? 'mt-5' : ''}>
        {step.kind === 'intro' ? (
          <IntroStep card={step.card} player={player} />
        ) : (
          <PhraseStep phrase={step.phrase} player={player} />
        )}
      </div>
    </ExercisePage>
  )
}
