import { useEffect, useState } from 'react'
import { useLearner } from '../../app/learner'
import { usePlayer, type Player } from '../../app/usePlayer'
import { findPhrase } from '../../core/content/loadContent'
import type { Phrase } from '../../core/content/schema'
import {
  ANSWERS, dueCards, previewIntervals, shouldRepeatInSession, type Answer, type ReviewCard,
} from '../../core/srs/scheduler'
import { Button, ButtonLink } from '../../ui/Button'
import { ExercisePage, TabPage } from '../../ui/Shell'
import { PlayFailureNotice } from '../shared/audioMessages'
import { BigListenButton } from '../shared/BigListenButton'
import { isClipPlaying, ListenButtons } from '../shared/ListenButtons'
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

function Back({ phrase, player }: { phrase: Phrase; player: Player }) {
  return (
    <div className="space-y-6">
      <UtteranceView item={phrase} isPlaying={isClipPlaying(player, phrase.id)} />
      <ListenButtons player={player} name={phrase.id} clip={phrase} />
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

function Session({ initial, onDone }: { initial: readonly ReviewCard[]; onDone: (count: number) => void }) {
  const { answer } = useLearner()
  const player = usePlayer()
  const { play } = player
  const [queue, setQueue] = useState(initial)
  const [answered, setAnswered] = useState(0)
  const [isRevealed, setIsRevealed] = useState(false)
  const card = queue[0]
  const phrase = findPhrase(card.phraseId)

  useEffect(() => {
    if (phrase && card.direction === 'nghe') void play(phrase.id, phrase)
  }, [play, phrase, card])

  if (!phrase) return null

  const reveal = () => {
    setIsRevealed(true)
    if (card.direction === 'noi') void play(phrase.id, phrase)
  }
  const submit = (value: Answer) => {
    player.stop()
    const next = answer(card, value)
    const rest = queue.slice(1)
    const remaining = shouldRepeatInSession(next, new Date()) ? [...rest, next] : rest
    if (remaining.length === 0) return onDone(answered + 1)
    setAnswered(answered + 1)
    setIsRevealed(false)
    setQueue(remaining)
    scrollTo(0, 0)
  }

  return (
    <ExercisePage
      title={card.direction === 'nghe' ? 'Thẻ nghe' : 'Thẻ nói'}
      closeTo="/"
      step={answered}
      total={answered + queue.length}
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
        <Back phrase={phrase} player={player} />
      ) : (
        <Front card={card} phrase={phrase} player={player} />
      )}
    </ExercisePage>
  )
}

export function ReviewPage() {
  const { cards } = useLearner()
  // Chốt danh sách lúc mở trang, để câu trả lời không làm xáo hàng đợi. Bỏ thẻ của câu đã bị gỡ khỏi bài.
  const [initial] = useState(() => dueCards(cards, new Date()).filter((card) => findPhrase(card.phraseId)))
  const [reviewed, setReviewed] = useState<number | null>(null)

  if (initial.length > 0 && reviewed === null) return <Session initial={initial} onDone={setReviewed} />

  const upcoming = cards.map((card) => card.due).toSorted()[0]
  return (
    <TabPage>
      <h1 className="text-4xl font-bold">{reviewed === null ? 'Chưa có thẻ cần ôn' : `Xong ${reviewed} lượt ôn`}</h1>
      <p className="mt-3 mb-6 text-xl">
        {upcoming
          ? `Thẻ tiếp theo tới hạn lúc ${new Date(upcoming).toLocaleString('vi-VN', { dateStyle: 'short', timeStyle: 'short' })}.`
          : 'Học xong phần “Học câu mới” của một bài thì thẻ sẽ xuất hiện ở đây.'}
      </p>
      <ButtonLink to="/">Về trang chủ</ButtonLink>
    </TabPage>
  )
}
