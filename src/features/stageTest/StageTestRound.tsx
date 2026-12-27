import { useEffect, useState } from 'react'
import { usePlayer, type Player } from '../../app/usePlayer'
import { useFeedback } from '../../app/useEffects'
import type { Phrase } from '../../core/content/schema'
import type { TestQuestion } from '../../core/practice/stageTest'
import { Button } from '../../ui/Button'
import { ExercisePage } from '../../ui/Shell'
import { PlayFailureNotice } from '../shared/audioMessages'
import { BigListenButton } from '../shared/BigListenButton'
import { OptionButton, optionState } from '../shared/OptionButton'

function Listening({ target, player }: { target: Phrase; player: Player }) {
  const { play } = player
  useEffect(() => void play(target.id, target), [play, target])
  return (
    <>
      <p className="mb-4 text-xl font-bold">Câu này nghĩa là gì?</p>
      <BigListenButton player={player} name={target.id} clip={target} isCompact />
    </>
  )
}

function Speaking({ target, isChoosing }: { target: Phrase; isChoosing: boolean }) {
  return (
    <>
      <p className="text-xl font-bold">{isChoosing ? 'Câu nào khớp với câu bạn vừa nói?' : 'Nói to bằng tiếng Trung'}</p>
      <p className="mt-3 text-3xl leading-snug font-bold">{target.meaning}</p>
    </>
  )
}

type Props = { title: string; questions: readonly TestQuestion[]; onDone: (missed: readonly Phrase[]) => void }

/** Mỗi câu chỉ được chọn một lần, để điểm phản ánh đúng mức nhớ. */
export function StageTestRound({ title, questions, onDone }: Props) {
  const player = usePlayer()
  const playEffect = useFeedback()
  const [index, setIndex] = useState(0)
  const [hasSpoken, setHasSpoken] = useState(false)
  const [chosen, setChosen] = useState<Phrase | null>(null)
  const [missed, setMissed] = useState<readonly Phrase[]>([])
  const { kind, target, options } = questions[index]
  const isChoosing = kind === 'nghe' || hasSpoken

  const choose = (option: Phrase) => {
    const isRight = option === target
    playEffect(isRight ? 'dung' : 'sai')
    setChosen(option)
    if (!isRight) setMissed([...missed, target])
    if (kind === 'noi') void player.play(target.id, target)
  }
  const next = () => {
    player.stop()
    if (index === questions.length - 1) return onDone(missed)
    setChosen(null)
    setHasSpoken(false)
    setIndex(index + 1)
    scrollTo(0, 0)
  }
  return (
    <ExercisePage
      title={title}
      closeTo="/"
      step={index}
      total={questions.length}
      tone={chosen === null ? undefined : chosen === target ? 'good' : 'bad'}
      footer={
        chosen ? (
          <Button className="w-full" onClick={next}>
            {index === questions.length - 1 ? 'Xem kết quả' : 'Tiếp'}
          </Button>
        ) : (
          !isChoosing && (
            <Button className="w-full" onClick={() => setHasSpoken(true)}>
              Tôi nói rồi
            </Button>
          )
        )
      }
    >
      <PlayFailureNotice failure={player.failure} />
      <div key={index} className="flex flex-1 flex-col">
        {kind === 'nghe' ? <Listening target={target} player={player} /> : <Speaking target={target} isChoosing={isChoosing} />}
        {isChoosing && (
          <div className="step-in mt-auto grid gap-3 pt-4 sideways:grid-cols-2">
            {options.map((option) => (
              <OptionButton key={option.id} state={optionState(option, target, chosen)} onChoose={() => choose(option)}>
                {kind === 'nghe' ? option.meaning : option.pinyin}
              </OptionButton>
            ))}
          </div>
        )}
      </div>
    </ExercisePage>
  )
}
