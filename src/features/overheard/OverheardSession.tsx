import { useEffect, useState } from 'react'
import { usePlayer } from '../../app/usePlayer'
import { useFeedback } from '../../app/useEffects'
import type { Overheard } from '../../core/content/schema'
import { overheardQuestions } from '../../core/practice/overheard'
import { Button } from '../../ui/Button'
import { Avatar } from '../../ui/Character'
import { ExercisePage } from '../../ui/Shell'
import { PlayFailureNotice } from '../shared/audioMessages'
import { OptionButton, optionState } from '../shared/OptionButton'
import { useConversation } from '../shared/useConversation'

type Props = { item: Overheard; closeTo: string; onClose: () => void; onDone: (correct: number) => void }

function Speakers({ item, speaking, isCompact }: { item: Overheard; speaking: string | null; isCompact: boolean }) {
  return (
    <ul className={`flex ${isCompact ? '-space-x-2' : 'justify-center gap-8'}`}>
      {item.speakers.map(({ id, character, name }) => (
        <li key={id} className="flex flex-col items-center gap-2 text-center">
          <span className={`rounded-full p-1 transition-colors ${speaking === id ? 'bg-sun' : 'bg-transparent'}`}>
            <Avatar id={character} mood={speaking === id ? 'noi' : 'vui'} className={isCompact ? 'size-11 max-[360px]:size-9' : 'size-28 max-[360px]:size-24'} />
          </span>
          <span className={isCompact ? 'sr-only' : 'text-lg font-medium'}>{name}</span>
        </li>
      ))}
    </ul>
  )
}

/** Nghe cả đoạn không có chữ, rồi trả lời từng câu hỏi. Được nghe lại bao nhiêu lần cũng được. */
export function OverheardSession({ item, closeTo, onClose, onDone }: Props) {
  const player = usePlayer()
  const playEffect = useFeedback()
  const { current, isPlaying, playAll, halt } = useConversation(player, item.lines)
  const [questions] = useState(() => overheardQuestions(item))
  /** null là đang nghe lần đầu, chưa hỏi. */
  const [index, setIndex] = useState<number | null>(null)
  const [chosen, setChosen] = useState<string | null>(null)
  const [correct, setCorrect] = useState(0)
  const question = index === null ? null : questions[index]

  useEffect(() => void playAll(), [playAll])

  const choose = (option: string) => {
    if (!question) return
    halt()
    const isRight = option === question.answer
    setChosen(option)
    playEffect(isRight ? 'dung' : 'sai')
    if (isRight) setCorrect(correct + 1)
  }
  const next = () => {
    const target = index === null ? 0 : index + 1
    if (index !== null) halt()
    if (target === questions.length) return onDone(correct)
    setChosen(null)
    setIndex(target)
    scrollTo(0, 0)
  }
  const isAnswered = chosen !== null
  const isLast = index === questions.length - 1
  return (
    <ExercisePage
      title="Nghe lén"
      closeTo={closeTo}
      onClose={onClose}
      step={index === null ? 0 : index + 1}
      total={questions.length + 1}
      isCountHidden
      tone={question && isAnswered ? (chosen === question.answer ? 'good' : 'bad') : undefined}
      footer={
        <Button className="w-full" disabled={question !== null && !isAnswered} onClick={next}>
          {question === null ? 'Trả lời câu hỏi' : !isAnswered ? 'Chọn đáp án' : isLast ? 'Xem lời thoại' : 'Tiếp'}
        </Button>
      }
    >
      <PlayFailureNotice failure={player.failure} />
      {question === null && <h2 className="mb-6 text-center text-3xl font-bold">{item.title}</h2>}
      <div className={question === null ? 'space-y-4' : 'flex items-center justify-between gap-1'}>
        <Speakers item={item} speaking={current?.speaker ?? null} isCompact={question !== null} />
        <div className="flex justify-center gap-1">
          <Button
            variant="secondary"
            icon={isPlaying ? 'stop' : 'play'}
            className="px-3.5! whitespace-nowrap"
            onClick={() => (isPlaying ? halt() : void playAll())}
          >
            {isPlaying ? 'Dừng' : question === null ? 'Nghe lại' : 'Nghe'}
          </Button>
          <Button variant="quiet" className="-mr-2 px-2! whitespace-nowrap" onClick={() => void playAll('slow')}>
            {question === null ? 'Nghe chậm' : 'Chậm'}
          </Button>
        </div>
      </div>
      {question === null ? (
        <p className="mt-6 text-center text-xl text-muted">Không cần hiểu hết. Nghe xem họ đang nói chuyện gì.</p>
      ) : (
        <div key={question.text} className="step-in mt-auto space-y-3 pt-4">
          <p className="text-2xl leading-tight font-bold">{question.text}</p>
          {question.options.map((option) => (
            <OptionButton key={option} state={optionState(option, question.answer, chosen)} onChoose={() => choose(option)}>
              {option}
            </OptionButton>
          ))}
        </div>
      )}
    </ExercisePage>
  )
}
