import { useState, type ReactNode } from 'react'
import { usePlayer, type Player } from '../../app/usePlayer'
import { useFeedback } from '../../app/useEffects'
import type { Utterance } from '../../core/content/schema'
import { Button } from '../../ui/Button'
import { ExercisePage } from '../../ui/Shell'
import { PlayFailureNotice } from '../shared/audioMessages'
import { OptionButton } from '../shared/OptionButton'

/** cho-noi: người học tự nói. chon: chọn câu khớp. xong: đã chọn đúng. */
export type RoundPhase = 'cho-noi' | 'chon' | 'xong'
type Question = { target: Utterance; options: readonly Utterance[] }

type Props<Q extends Question> = {
  title: string
  questions: readonly Q[]
  /** Phần trên các lựa chọn. Khi xong thì hiện luôn đáp án. */
  children: (question: Q, phase: RoundPhase, player: Player) => ReactNode
  onDone: (missed: readonly Q['target'][]) => void
}

/** Lượt chơi "tự nói trước, rồi mới hiện các câu". Hiện ngay thì người chơi chỉ nhìn rồi bấm. */
export function SpeakFirstRound<Q extends Question>({ title, questions, children, onDone }: Props<Q>) {
  const player = usePlayer()
  const playEffect = useFeedback()
  const [index, setIndex] = useState(0)
  const [phase, setPhase] = useState<RoundPhase>('cho-noi')
  const [wrong, setWrong] = useState<readonly Utterance[]>([])
  const [missed, setMissed] = useState<readonly Q['target'][]>([])
  const question = questions[index]
  const { target, options } = question
  const isLast = index === questions.length - 1

  const choose = (option: Utterance) => {
    if (option !== target) {
      playEffect('sai')
      setMissed([...new Set([...missed, target])])
      return setWrong([...wrong, option])
    }
    playEffect('dung')
    setPhase('xong')
    scrollTo(0, 0)
    void player.play(target.id, target)
  }
  const next = () => {
    player.stop()
    if (isLast) return onDone(missed)
    setWrong([])
    setPhase('cho-noi')
    setIndex(index + 1)
    scrollTo(0, 0)
  }
  const footers: Readonly<Record<RoundPhase, ReactNode>> = {
    'cho-noi': (
      <Button className="w-full" onClick={() => setPhase('chon')}>
        Tôi nói rồi
      </Button>
    ),
    chon: (
      <p role="status" className={`flex min-h-14 items-center justify-center text-center ${wrong.length > 0 ? 'text-bad' : 'text-muted'}`}>
        {wrong.length > 0 ? `Câu vừa chọn nghĩa là: ${wrong.at(-1)?.meaning}` : 'Chọn câu khớp với câu bạn vừa nói'}
      </p>
    ),
    xong: (
      <Button className="w-full" onClick={next}>
        {isLast ? 'Xem kết quả' : 'Tiếp'}
      </Button>
    ),
  }
  return (
    <ExercisePage
      title={title}
      closeTo="/luyen-tap"
      step={index}
      total={questions.length}
      tone={phase === 'xong' ? 'good' : undefined}
      footer={footers[phase]}
    >
      <PlayFailureNotice failure={player.failure} />
      <div key={index} className="flex flex-1 flex-col">
        {children(question, phase, player)}
        {phase === 'chon' && (
          <div className="step-in mt-auto grid gap-3 pt-4 sideways:grid-cols-3">
            {options.map((option) => (
              <OptionButton key={option.id} state={wrong.includes(option) ? 'wrong' : 'open'} onChoose={() => choose(option)}>
                {option.pinyin}
              </OptionButton>
            ))}
          </div>
        )}
      </div>
    </ExercisePage>
  )
}
