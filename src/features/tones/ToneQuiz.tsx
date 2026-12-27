import { useEffect, useState } from 'react'
import { usePlayer } from '../../app/usePlayer'
import { useFeedback } from '../../app/useEffects'
import type { DrillSound } from '../../core/content/schema'
import type { Question } from '../../core/practice/quiz'
import { toneHint, type TonePair } from '../../core/practice/toneMix'
import { toneOf } from '../../core/content/pinyin'
import { Button } from '../../ui/Button'
import { Pinyin } from '../../ui/Pinyin'
import { ExercisePage } from '../../ui/Shell'
import { PlayFailureNotice } from '../shared/audioMessages'
import { BigListenButton } from '../shared/BigListenButton'
import { OptionButton, optionState } from '../shared/OptionButton'
import { ToneOption } from './ToneOption'

/** Một lần nghe nhầm: âm đúng và âm đã chọn. */
export type SoundMiss = { target: DrillSound; chosen: DrillSound }
export const tonesOf = ({ target, chosen }: SoundMiss): TonePair => [toneOf(target.pinyin), toneOf(chosen.pinyin)]

export type ToneQuizMode = 'thanh' | 'cap-am'

type Props = {
  mode: ToneQuizMode
  title: string
  closeTo: string
  onClose?: () => void
  questions: readonly Question<DrillSound>[]
  tipOf?: (sound: DrillSound) => string | undefined
  /** Nhận các lần nghe nhầm, mỗi câu sai một mục. */
  onDone: (missed: readonly SoundMiss[]) => void
}

export function ToneQuiz({ mode, title, closeTo, onClose, questions, tipOf, onDone }: Props) {
  const player = usePlayer()
  const playEffect = useFeedback()
  const { play } = player
  const [index, setIndex] = useState(0)
  const [chosen, setChosen] = useState<DrillSound | null>(null)
  const [missed, setMissed] = useState<readonly SoundMiss[]>([])
  const { target, options } = questions[index]
  const isAnswered = chosen !== null
  const tip = mode === 'thanh' && chosen ? toneHint(tonesOf({ target, chosen })) : tipOf?.(target)

  useEffect(() => void play(`cau-${index}`, target), [play, index, target])

  const choose = (option: DrillSound) => {
    setChosen(option)
    playEffect(option === target ? 'dung' : 'sai')
    if (option !== target) setMissed([...missed, { target, chosen: option }])
  }
  const next = () => {
    if (index === questions.length - 1) return onDone(missed)
    setChosen(null)
    setIndex(index + 1)
    scrollTo(0, 0)
  }

  return (
    <ExercisePage
      title={title}
      closeTo={closeTo}
      onClose={onClose}
      step={index}
      total={questions.length}
      footer={
        <Button className="w-full" disabled={!isAnswered} onClick={next}>
          {isAnswered ? 'Tiếp' : 'Nghe rồi chọn đáp án'}
        </Button>
      }
    >
      <PlayFailureNotice failure={player.failure} />
      <div className={isAnswered ? 'mb-4' : 'my-4'}>
        <BigListenButton player={player} name={`cau-${index}`} clip={target} isCompact={isAnswered} />
      </div>
      <div className="mt-auto space-y-3">
        {isAnswered && (
          <div className="flex items-end justify-between gap-3 pb-2">
            <Pinyin pinyin={target.pinyin} sandhi={[]} />
            <p className="text-xl">{target.meaning}</p>
          </div>
        )}
        {/* Trả lời rồi thì bỏ các đáp án thừa, nhường chỗ cho phần nghe so sánh. */}
        {options.filter((option) => !isAnswered || option === target || option === chosen).map((option) => (
          <OptionButton key={option.id} state={optionState(option, target, chosen)} onChoose={() => choose(option)}>
            {mode === 'thanh' ? <ToneOption sound={option} /> : <span className="text-2xl font-bold">{option.pinyin}</span>}
          </OptionButton>
        ))}
        {isAnswered && (
          <p className="text-base text-muted">
            {tip} Bấm để nghe so sánh:
            <span className="mt-2 flex gap-2">
              {options.map((option) => (
                <Button
                  key={option.id}
                  variant="secondary"
                  className="flex-1 px-2!"
                  onClick={() => void player.play(option.id, option)}
                >
                  {option.pinyin}
                </Button>
              ))}
            </span>
          </p>
        )}
      </div>
    </ExercisePage>
  )
}
