import { useState } from 'react'
import type { Player } from '../../app/usePlayer'
import { useSoundEffect } from '../../app/useEffects'
import type { DialogueLine, Lesson, Utterance } from '../../core/content/schema'
import { replyOptions } from '../../core/practice/reply'
import { Button } from '../../ui/Button'
import type { CharacterId } from '../../ui/Character'
import { OptionButton } from '../shared/OptionButton'
import { RecordPanel } from '../shared/RecordPanel'
import { CurrentBubble } from './Bubble'

/** chon: chọn câu đúng rồi nói. tu-noi: tự nhớ câu rồi nói. */
export type TurnMode = 'chon' | 'tu-noi'

type Props = {
  lesson: Lesson
  line: DialogueLine
  mode: TurnMode
  character: CharacterId
  player: Player
  isRevealed: boolean
  onReveal: () => void
}

export function LearnerTurn({ lesson, line, mode, character, player, isRevealed, onReveal }: Props) {
  const playEffect = useSoundEffect()
  const [options] = useState(() => replyOptions(lesson, line))
  const [wrong, setWrong] = useState<readonly Utterance[]>([])

  const choose = (option: Utterance) => {
    if (option !== line) {
      playEffect('sai')
      setWrong([...wrong, option])
      return
    }
    playEffect('dung')
    onReveal()
    void player.play(line.id, line)
  }

  if (isRevealed) {
    return (
      <section className="space-y-4">
        <CurrentBubble line={line} character={character} isLearner player={player} />
        <p className="text-center text-lg font-bold">Giờ thì nói to câu này</p>
        <RecordPanel player={player} name={line.id} clip={line} isBrief={mode === 'chon'} />
      </section>
    )
  }
  return (
    <section className="space-y-3">
      <p className="text-muted">Tới lượt bạn. Bạn muốn nói:</p>
      <p className="text-2xl leading-tight font-bold">{line.meaning}</p>
      {wrong.length > 0 && (
        <p role="status" className="text-bad">
          Câu vừa chọn nghĩa là: {wrong.at(-1)?.meaning} Chọn lại nhé.
        </p>
      )}
      {mode === 'chon' ? (
        <div className="space-y-3 pt-1">
          {options.map((option) => (
            // Đổi key khi sai để ô rung lên.
            <div key={`${option.id}:${wrong.includes(option)}`} className={wrong.includes(option) ? 'shake' : ''}>
              <OptionButton state={wrong.includes(option) ? 'wrong' : 'open'} onChoose={() => choose(option)}>
                {option.pinyin}
              </OptionButton>
            </div>
          ))}
        </div>
      ) : (
        <>
          <Button variant="secondary" className="w-full" onClick={onReveal}>
            Xem câu mẫu
          </Button>
          <RecordPanel player={player} name={line.id} clip={line} />
        </>
      )}
    </section>
  )
}
