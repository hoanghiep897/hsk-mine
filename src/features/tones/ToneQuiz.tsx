import { useEffect, useState } from 'react'
import { usePlayer } from '../../app/usePlayer'
import { useSoundEffect } from '../../app/useEffects'
import type { DrillSound } from '../../core/content/schema'
import type { Question } from '../../core/practice/quiz'
import { Button } from '../../ui/Button'
import { Pinyin } from '../../ui/Pinyin'
import { ExercisePage } from '../../ui/Shell'
import { PlayFailureNotice } from '../shared/audioMessages'
import { BigListenButton } from '../shared/BigListenButton'
import { OptionButton, optionState } from '../shared/OptionButton'
import { ToneOption } from './ToneOption'

export type ToneQuizMode = 'thanh' | 'cap-am'

type Props = {
  mode: ToneQuizMode
  title: string
  closeTo: string
  questions: readonly Question<DrillSound>[]
  tipOf?: (sound: DrillSound) => string | undefined
  onDone: (correct: number) => void
}

export function ToneQuiz({ mode, title, closeTo, questions, tipOf, onDone }: Props) {
  const player = usePlayer()
  const playEffect = useSoundEffect()
  const { play } = player
  const [index, setIndex] = useState(0)
  const [chosen, setChosen] = useState<DrillSound | null>(null)
  const [correct, setCorrect] = useState(0)
  const { target, options } = questions[index]
  const isAnswered = chosen !== null
  const tip = tipOf?.(target)

  useEffect(() => void play(`cau-${index}`, target), [play, index, target])

  const choose = (option: DrillSound) => {
    setChosen(option)
    playEffect(option === target ? 'dung' : 'sai')
    if (option === target) setCorrect(correct + 1)
  }
  const next = () => {
    if (index === questions.length - 1) return onDone(correct)
    setChosen(null)
    setIndex(index + 1)
    scrollTo(0, 0)
  }

  return (
    <ExercisePage
      title={title}
      closeTo={closeTo}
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
        {options.map((option) => (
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
