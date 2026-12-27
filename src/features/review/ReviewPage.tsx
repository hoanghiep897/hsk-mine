import { useEffect, useState } from 'react'
import { useLearner } from '../../app/learner'
import { usePlayer, type Player } from '../../app/usePlayer'
import { useFeedback } from '../../app/useEffects'
import { findPhrase } from '../../core/content/loadContent'
import type { Phrase } from '../../core/content/schema'
import { whenLabel } from '../../core/progress/whenLabel'
import {
  ANSWERS, dueCards, needsSecondRound, nextReviewAt, previewIntervals, reviewRound, shouldRepeatInSession, type Answer, type ReviewCard,
} from '../../core/srs/scheduler'
import { Button, ButtonLink } from '../../ui/Button'
import { ExercisePage } from '../../ui/Shell'
import { PlayFailureNotice } from '../shared/audioMessages'
import { BigListenButton } from '../shared/BigListenButton'
import { GameScreen } from '../shared/GameScreen'
import { isClipPlaying, ListenButtons } from '../shared/ListenButtons'
import { MissedPhrases } from '../shared/MissedPhrases'
import { RecordPanel } from '../shared/RecordPanel'
import { HanVietList, UtteranceView } from '../shared/PhraseDetails'
import { StartHint } from '../shared/StartHint'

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
      <StartHint key={card.id} pinyin={phrase.pinyin} />
    </div>
  )
}

type BackProps = { card: ReviewCard; phrase: Phrase; player: Player; wasMissed: boolean }

function Back({ card, phrase, player, wasMissed }: BackProps) {
  return (
    <div className="space-y-6">
      <UtteranceView item={phrase} isPlaying={isClipPlaying(player, phrase.id)} />
      <ListenButtons player={player} name={phrase.id} clip={phrase} />
      {card.direction === 'noi' && <RecordPanel key={card.id} player={player} name={phrase.id} clip={phrase} isBrief />}
      {/* Đã từng quên thì cho xem lại mẹo lúc mới học. Câu nhớ tốt thì thôi, để ôn cho nhanh. */}
      {(wasMissed || card.lapses > 0) && phrase.note && <p className="text-lg leading-relaxed">{phrase.note}</p>}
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
/** Trạng thái ngay trước một câu trả lời, để sửa khi bấm nhầm. */
type Before = { progress: Progress; answer: Answer }
type Result = Pick<Progress, 'answered' | 'missedIds'> & { last: Before }

type SessionProps = { start: Progress; onDone: (result: Result) => void }

const undoLabel = (answer: Answer) => `Vừa bấm “${ANSWER_LABELS[answer]}”. Sửa lại`

function Session({ start, onDone }: SessionProps) {
  const { answer, undoAnswer } = useLearner()
  const player = usePlayer()
  const { play } = player
  const [progress, setProgress] = useState(start)
  const [previous, setPrevious] = useState<Before | null>(null)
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
    if (after.queue.length === 0) return onDone({ ...after, last: { progress, answer: value } })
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
      midwayMessage="Các thẻ đã trả lời vẫn được tính. Thẻ còn lại để lần sau ôn tiếp."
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
        <Back card={card} phrase={phrase} player={player} wasMissed={progress.missedIds.includes(phrase.id)} />
      ) : (
        <>
          <Front card={card} phrase={phrase} player={player} />
          {previous && (
            <Button variant="quiet" className="self-center text-base!" onClick={undo}>
              {undoLabel(previous.answer)}
            </Button>
          )}
        </>
      )}
    </ExercisePage>
  )
}

type Round = { start: Progress; number: number }

const startOf = (queue: readonly ReviewCard[]): Progress => ({ queue, answered: 0, isRevealed: false, missedIds: [] })

export function ReviewPage() {
  const { cards, finishReview, undoAnswer } = useLearner()
  const playEffect = useFeedback()
  // Chốt danh sách lúc bắt đầu lượt, để câu trả lời không làm xáo hàng đợi.
  const [round, setRound] = useState<Round>(() => ({ start: startOf(reviewRound(cards, new Date())), number: 1 }))
  const [reviewed, setReviewed] = useState<Result | null>(null)

  if (round.start.queue.length > 0 && reviewed === null) {
    const finish = (result: Result) => {
      playEffect('xong')
      finishReview()
      setReviewed(result)
    }
    return <Session key={round.number} start={round.start} onDone={finish} />
  }

  const left = dueCards(cards, new Date()).length
  const isHalfway = needsSecondRound(cards, new Date())
  const leftText = isHalfway
    ? `Còn ${left} thẻ tới hạn. Thêm một lượt nữa là xong việc ôn hôm nay.`
    : `Còn ${left} thẻ, để mai ôn cũng được.`
  const upcoming = nextReviewAt(cards)
  const open = (start: Progress) => {
    setRound({ start, number: round.number + 1 })
    setReviewed(null)
    scrollTo(0, 0)
  }
  const undoLast = ({ progress }: Before) => {
    undoAnswer(progress.queue[0])
    open(progress)
  }
  return (
    <GameScreen
      title={reviewed === null ? 'Chưa có thẻ cần ôn' : `Xong lượt này: ${reviewed.answered} câu trả lời`}
      mood={reviewed === null ? 'vui' : 'mung'}
      actions={
        <>
          {!isHalfway && <ButtonLink isExit to="/">Về trang chủ</ButtonLink>}
          {left > 0 && (
            <Button variant={isHalfway ? 'primary' : 'secondary'} onClick={() => open(startOf(reviewRound(cards, new Date())))}>
              Ôn tiếp
            </Button>
          )}
        </>
      }
    >
      <p>
        {left > 0
          ? leftText
          : upcoming
            ? `Thẻ tiếp theo tới hạn ${whenLabel(upcoming, new Date())}.`
            : 'Học xong một chặng thì thẻ sẽ xuất hiện ở đây.'}
      </p>
      {reviewed && (
        <Button variant="quiet" className="text-base!" onClick={() => undoLast(reviewed.last)}>
          {undoLabel(reviewed.last.answer)}
        </Button>
      )}
      {reviewed && <MissedPhrases title="Vừa quên" phrases={reviewed.missedIds.flatMap((id) => findPhrase(id) ?? [])} />}
    </GameScreen>
  )
}
