import { useEffect, useState } from 'react'
import { usePlayer } from '../../app/usePlayer'
import { useFeedback } from '../../app/useEffects'
import type { NumberKind, NumberQuestion, SpokenNumber } from '../../core/practice/numbers'
import { Button } from '../../ui/Button'
import { Pinyin } from '../../ui/Pinyin'
import { ExercisePage } from '../../ui/Shell'
import { PlayFailureNotice } from '../shared/audioMessages'
import { BigListenButton } from '../shared/BigListenButton'
import { isClipPlaying } from '../shared/ListenButtons'
import { OptionButton } from '../shared/OptionButton'
import { Keypad } from './Keypad'

const PROMPTS: Readonly<Record<NumberKind, string>> = {
  so: 'Số mấy? Gõ số bạn nghe được.',
  gia: 'Bao nhiêu tệ? Gõ số tiền.',
  'gia-lon': 'Bao nhiêu tệ? Gõ số tiền.',
  gio: 'Mấy giờ?',
  ngay: 'Thứ mấy, hay ngày mấy?',
  'dien-thoai': 'Bốn số cuối là gì? Gõ từng số.',
}

type Props = { kind: NumberKind; title: string; questions: readonly NumberQuestion[]; onClose: () => void; onDone: (missed: readonly SpokenNumber[]) => void }

function Answer({ target, isPlaying }: { target: SpokenNumber; isPlaying: boolean }) {
  return (
    <div className="step-in">
      <p className="text-6xl font-bold tabular-nums">{target.meaning}</p>
      <div className="mt-6">
        <Pinyin pinyin={target.pinyin} sandhi={target.sandhi} size="md" isPlaying={isPlaying} />
      </div>
      <p lang="zh-CN" className="mt-3 text-muted">
        {target.hanzi}
      </p>
    </div>
  )
}

export function NumberRound({ kind, title, questions, onClose, onDone }: Props) {
  const player = usePlayer()
  const playEffect = useFeedback()
  const { play } = player
  const [index, setIndex] = useState(0)
  const [typed, setTyped] = useState('')
  const [given, setGiven] = useState<string | null>(null)
  const [missed, setMissed] = useState<readonly SpokenNumber[]>([])
  const { target, options } = questions[index]
  const name = `so-${index}`
  const isCorrect = given === target.answer

  useEffect(() => void play(name, target), [play, name, target])

  const submit = (answer: string) => {
    const isRight = answer === target.answer
    setGiven(answer)
    if (!isRight) setMissed([...missed, target])
    playEffect(isRight ? 'dung' : 'sai')
    if (!isRight) void play(name, target)
  }
  const next = () => {
    if (index === questions.length - 1) return onDone(missed)
    setGiven(null)
    setTyped('')
    setIndex(index + 1)
  }

  const listen = <BigListenButton player={player} name={name} clip={target} isCompact={options.length === 0 || given !== null} />
  if (given !== null) {
    return (
      <ExercisePage
        title={title}
        closeTo="/luyen-tap"
        onClose={onClose}
        step={index + 1}
        total={questions.length}
        isCountHidden
        tone={isCorrect ? 'good' : 'bad'}
        footer={
          <div role="status">
            <p className={`mb-2 text-xl font-bold ${isCorrect ? 'text-good' : 'text-bad'}`}>
              {isCorrect ? 'Đúng rồi!' : `Bạn trả lời ${given}`}
            </p>
            <Button className="w-full" onClick={next}>
              {index === questions.length - 1 ? 'Xem kết quả' : 'Tiếp'}
            </Button>
          </div>
        }
      >
        <Answer target={target} isPlaying={isClipPlaying(player, name)} />
        <div className="mt-8">{listen}</div>
      </ExercisePage>
    )
  }
  return (
    <ExercisePage
      title={title}
      closeTo="/luyen-tap"
      onClose={onClose}
      step={index}
      total={questions.length}
      footer={
        options.length > 0 ? null : (
          <Button className="w-full" disabled={typed === ''} onClick={() => submit(typed)}>
            Kiểm tra
          </Button>
        )
      }
    >
      <PlayFailureNotice failure={player.failure} />
      <p className="text-xl font-bold">{PROMPTS[kind]}</p>
      <div className="my-5">{listen}</div>
      {options.length > 0 ? (
        <div className="mt-auto space-y-3">
          {options.map((option) => (
            <OptionButton key={option.answer} state="open" onChoose={() => submit(option.answer)}>
              <span className="text-2xl font-bold tabular-nums">{option.answer}</span>
            </OptionButton>
          ))}
        </div>
      ) : (
        <div className="mt-auto">
          <Keypad value={typed} onChange={setTyped} {...(kind === 'dien-thoai' && { maxDigits: target.answer.length, canStartWithZero: true })} />
        </div>
      )}
    </ExercisePage>
  )
}
