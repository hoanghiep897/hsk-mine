import { useEffect, useState } from 'react'
import { usePlayer } from '../../app/usePlayer'
import { useFeedback } from '../../app/useEffects'
import type { Overheard } from '../../core/content/schema'
import { overheardQuestions } from '../../core/practice/overheard'
import { Button } from '../../ui/Button'
import { Avatar } from '../../ui/Character'
import { ExercisePage } from '../../ui/Shell'
import { PlayFailureNotice } from '../shared/audioMessages'
import { PhraseRow } from '../shared/PhraseRow'
import { OptionButton, optionState } from '../shared/OptionButton'
import { useConversation } from '../shared/useConversation'
import { OverheardWords } from './OverheardWords'

const HINTS: Readonly<Record<Overheard['kind'], string>> = {
  'hoi-thoai': 'Không cần hiểu hết. Nghe xem họ đang nói chuyện gì.',
  'tin-nhan': 'Không cần hiểu hết. Nghe lấy giờ, chỗ và việc phải làm.',
  loa: 'Không cần hiểu hết. Nghe lấy giờ, chỗ và việc phải làm.',
  'nhat-ky': 'Đoạn này dài hơn. Nghe xem hôm đó Minh gặp ai, làm gì.',
}

type Props = { item: Overheard; closeTo: string; onClose: () => void; onDone: (correct: number) => void }

function Speakers({ item, speaking, isCompact }: { item: Overheard; speaking: string | null; isCompact: boolean }) {
  return (
    <ul className={`flex ${isCompact ? '-space-x-2' : 'justify-center gap-[min(2rem,8vw)]'}`}>
      {item.speakers.map(({ id, character, name }) => (
        <li key={id} className="flex flex-col items-center gap-2 text-center">
          <span className={`rounded-full p-1 transition-colors ${speaking === id ? 'bg-sun' : 'bg-transparent'}`}>
            <Avatar id={character} mood={speaking === id ? 'noi' : 'vui'} className={isCompact ? 'size-11 max-[360px]:size-9' : 'size-[min(7rem,34vw)] max-[360px]:size-[min(6rem,34vw)]'} />
          </span>
          <span className={isCompact ? 'sr-only' : 'text-lg font-medium'}>{name}</span>
        </li>
      ))}
    </ul>
  )
}

/** Đoạn có từ lạ thì cho nghe từng từ trước, rồi mới nghe cả đoạn. */
export function OverheardSession(props: Props) {
  const [isReady, setIsReady] = useState(!props.item.words)
  if (isReady) return <ListeningSession {...props} />
  return <OverheardWords item={props.item} closeTo={props.closeTo} onClose={props.onClose} onDone={() => setIsReady(true)} />
}

/** Nghe cả đoạn không có chữ, rồi trả lời từng câu hỏi. Được nghe lại bao nhiêu lần cũng được. */
function ListeningSession({ item, closeTo, onClose, onDone }: Props) {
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
      {/* Trả lời rồi thì chỉ cần nghe lại câu có đáp án, nhường chỗ cho câu đó. */}
      {!isAnswered && (
        <div className={question === null ? 'space-y-4' : 'flex flex-wrap items-center justify-between gap-1'}>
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
      )}
      {question === null ? (
        <p className="mt-6 text-center text-xl text-muted">{HINTS[item.kind]}</p>
      ) : (
        <div key={question.text} className="step-in mt-auto space-y-3 pt-4">
          <p className="text-2xl leading-tight font-bold">{question.text}</p>
          <div className="grid gap-3 sideways:grid-cols-2">
            {question.options.filter((option) => !isAnswered || option === question.answer || option === chosen).map((option) => (
              <OptionButton key={option} state={optionState(option, question.answer, chosen)} onChoose={() => choose(option)}>
                {option}
              </OptionButton>
            ))}
          </div>
          {isAnswered && (
            <section className="rounded-2xl bg-surface px-4 pt-3">
              <h3 className="text-base text-muted">Nghe ra ở câu này:</h3>
              <ul>
                <PhraseRow phrase={question.line} player={player} />
              </ul>
            </section>
          )}
        </div>
      )}
    </ExercisePage>
  )
}
