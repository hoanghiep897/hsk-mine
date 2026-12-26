import { useEffect, useState } from 'react'
import { useLearner } from '../../app/learner'
import { usePlayer, type Player } from '../../app/usePlayer'
import { useSoundEffect } from '../../app/useEffects'
import { findPhrase } from '../../core/content/loadContent'
import type { Phrase } from '../../core/content/schema'
import { whenLabel } from '../../core/progress/whenLabel'
import {
  ANSWERS, dueCards, previewIntervals, reviewRound, shouldRepeatInSession, type Answer, type ReviewCard,
} from '../../core/srs/scheduler'
import { Button, ButtonLink } from '../../ui/Button'
import { ExercisePage } from '../../ui/Shell'
import { PlayFailureNotice } from '../shared/audioMessages'
import { BigListenButton } from '../shared/BigListenButton'
import { GameScreen } from '../shared/GameScreen'
import { isClipPlaying, ListenButtons } from '../shared/ListenButtons'
import { PhraseRow } from '../shared/PhraseRow'
import { RecordPanel } from '../shared/RecordPanel'
import { HanVietList, UtteranceView } from '../shared/PhraseDetails'

const ANSWER_LABELS: Readonly<Record<Answer, string>> = { quen: 'Quên', kho: 'Khó', nho: 'Nhớ', de: 'Dễ' }

function Front({ card, phrase, player }: { card: ReviewCard; phrase: Phrase; player: Player }) {
  if (card.direction === 'nghe') {
    return (
      <div className="my-auto text-center">
        <BigListenButton player={player} name={phrase.id} clip={phrase} />
        <p className="mt-6 text-2xl font-bold">Câu này nghĩa là gì?</p>
      </div>
    )
  }
  return (
    <div className="my-auto">
      <p className="text-muted">Nói câu này bằng tiếng Trung:</p>
      <p className="mt-2 text-4xl font-bold">{phrase.meaning}</p>
    </div>
  )
}

function Back({ card, phrase, player }: { card: ReviewCard; phrase: Phrase; player: Player }) {
  return (
    <div className="space-y-6">
      <UtteranceView item={phrase} isPlaying={isClipPlaying(player, phrase.id)} />
      <ListenButtons player={player} name={phrase.id} clip={phrase} />
      {card.direction === 'noi' && <RecordPanel key={card.id} player={player} name={phrase.id} clip={phrase} isBrief />}
      <HanVietList phrase={phrase} />
    </div>
  )
}

function AnswerButtons({ card, onAnswer }: { card: ReviewCard; onAnswer: (answer: Answer) => void }) {
  const intervals = previewIntervals(card, new Date())
  return (
    <div>
      <p className="mb-2 text-center text-base text-muted">Bạn nhớ câu này thế nào?</p>
      <div className="grid grid-cols-4 gap-2">
        {ANSWERS.map((answer) => (
          <Button
            key={answer}
            data-choice
            variant={answer === 'nho' ? 'primary' : 'secondary'}
            className="flex-col gap-0.5! px-1!"
            onClick={() => onAnswer(answer)}
          >
            {ANSWER_LABELS[answer]}
            <span className="text-sm font-medium">{intervals[answer]}</span>
          </Button>
        ))}
      </div>
    </div>
  )
}

type Progress = {
  queue: readonly ReviewCard[]
  answered: number
  isRevealed: boolean
  /** Các câu đã bấm Quên trong lượt này. */
  missedIds: readonly string[]
}
type Result = Pick<Progress, 'answered' | 'missedIds'>

type SessionProps = { initial: readonly ReviewCard[]; onDone: (result: Result) => void }

function Session({ initial, onDone }: SessionProps) {
  const { answer, undoAnswer } = useLearner()
  const player = usePlayer()
  const { play } = player
  const [progress, setProgress] = useState<Progress>({ queue: initial, answered: 0, isRevealed: false, missedIds: [] })
  /** Trạng thái ngay trước câu trả lời gần nhất, để sửa khi bấm nhầm. */
  const [previous, setPrevious] = useState<{ progress: Progress; answer: Answer } | null>(null)
  const { queue, answered, isRevealed } = progress
  const card = queue[0]
  const phrase = findPhrase(card.phraseId)

  useEffect(() => {
    if (phrase && card.direction === 'nghe') void play(phrase.id, phrase)
  }, [play, phrase, card])

  if (!phrase) return null

  const reveal = () => {
    setProgress({ ...progress, isRevealed: true })
    if (card.direction === 'noi') void play(phrase.id, phrase)
  }
  const submit = (value: Answer) => {
    player.stop()
    const next = answer(card, value)
    const rest = queue.slice(1)
    const after: Progress = {
      queue: shouldRepeatInSession(next, new Date()) ? [...rest, next] : rest,
      answered: answered + 1,
      isRevealed: false,
      missedIds: value === 'quen' ? [...new Set([...progress.missedIds, phrase.id])] : progress.missedIds,
    }
    if (after.queue.length === 0) return onDone(after)
    setPrevious({ progress, answer: value })
    setProgress(after)
    scrollTo(0, 0)
  }
  const undo = () => {
    if (!previous) return
    player.stop()
    undoAnswer(previous.progress.queue[0])
    setProgress(previous.progress)
    setPrevious(null)
  }

  return (
    <ExercisePage
      title={card.direction === 'nghe' ? 'Thẻ nghe' : 'Thẻ nói'}
      closeTo="/luyen-tap"
      step={answered}
      total={answered + queue.length}
      isCountHidden
      footer={
        isRevealed ? (
          <AnswerButtons card={card} onAnswer={submit} />
        ) : (
          <Button className="w-full" onClick={reveal}>
            Xem đáp án
          </Button>
        )
      }
    >
      <PlayFailureNotice failure={player.failure} />
      {isRevealed ? (
        <Back card={card} phrase={phrase} player={player} />
      ) : (
        <>
          <Front card={card} phrase={phrase} player={player} />
          {previous && (
            <Button variant="quiet" className="self-center text-base!" onClick={undo}>
              Vừa bấm “{ANSWER_LABELS[previous.answer]}”. Sửa lại
            </Button>
          )}
        </>
      )}
    </ExercisePage>
  )
}

/** Nghe lại các câu vừa quên, lúc còn nhớ là mình quên. */
function MissedPhrases({ ids }: { ids: readonly string[] }) {
  const player = usePlayer()
  const phrases = ids.flatMap((id) => findPhrase(id) ?? [])
  if (phrases.length === 0) return null
  return (
    <section className="mt-6 text-left text-lg">
      <h2 className="text-xl font-bold">Vừa quên {phrases.length} câu</h2>
      <PlayFailureNotice failure={player.failure} />
      <ul className="divide-y divide-line">
        {phrases.map((phrase) => (
          <PhraseRow key={phrase.id} phrase={phrase} player={player} />
        ))}
      </ul>
    </section>
  )
}

type Round = { cards: readonly ReviewCard[]; number: number }

export function ReviewPage() {
  const { cards, finishTask } = useLearner()
  const playEffect = useSoundEffect()
  // Bỏ thẻ của câu đã bị gỡ khỏi bài.
  const known = cards.filter((card) => findPhrase(card.phraseId))
  // Chốt danh sách lúc bắt đầu lượt, để câu trả lời không làm xáo hàng đợi.
  const [round, setRound] = useState<Round>(() => ({ cards: reviewRound(known, new Date()), number: 1 }))
  const [reviewed, setReviewed] = useState<Result | null>(null)

  if (round.cards.length > 0 && reviewed === null) {
    const finish = (result: Result) => {
      playEffect('xong')
      finishTask('on')
      setReviewed(result)
    }
    return <Session key={round.number} initial={round.cards} onDone={finish} />
  }

  const left = dueCards(known, new Date()).length
  const upcoming = cards.map((card) => card.due).toSorted()[0]
  const startNext = () => {
    setRound({ cards: reviewRound(known, new Date()), number: round.number + 1 })
    setReviewed(null)
    scrollTo(0, 0)
  }
  return (
    <GameScreen
      title={reviewed === null ? 'Chưa có thẻ cần ôn' : `Xong ${reviewed.answered} lượt ôn`}
      mood={reviewed === null ? 'vui' : 'mung'}
      actions={
        left > 0 ? (
          <Button onClick={startNext}>Ôn tiếp</Button>
        ) : (
          <ButtonLink to="/">Về trang chủ</ButtonLink>
        )
      }
    >
      <p>
        {left > 0
          ? `Còn ${left} thẻ. Nghỉ một chút rồi ôn tiếp cũng được.`
          : upcoming
            ? `Thẻ tiếp theo tới hạn ${whenLabel(new Date(upcoming), new Date())}.`
            : 'Học xong một chặng thì thẻ sẽ xuất hiện ở đây.'}
      </p>
      {reviewed && <MissedPhrases ids={reviewed.missedIds} />}
    </GameScreen>
  )
}
