import { useEffect, useState } from 'react'
import { Button } from '../../../ui/Button'
import { BigListenButton } from '../../shared/BigListenButton'
import { isClipPlaying } from '../../shared/ListenButtons'
import { UtteranceView } from '../../shared/PhraseDetails'
import { StepFooter, VerdictFooter } from '../StepFooter'
import type { StepProps } from '../types'

const TILE = 'min-h-12 min-w-11 short:min-h-11 rounded-xl border-2 border-line bg-surface px-4 short:px-3 py-2 short:py-1 text-xl font-bold transition-transform active:scale-95'

/** Nghe rồi xếp các từ theo đúng thứ tự vừa nghe. */
export function OrderStep({ step, player, onResult, onNext }: StepProps<'xep'>) {
  const { phrase, answer, tiles } = step
  const { play } = player
  /** Vị trí ô trong `tiles`, theo thứ tự đã chọn. */
  const [picked, setPicked] = useState<readonly number[]>([])
  const [isCorrect, setIsCorrect] = useState<boolean | null>(null)
  useEffect(() => void play(phrase.id, phrase), [play, phrase])

  const check = () => {
    const result = picked.map((index) => tiles[index]).join(' ') === answer.join(' ')
    setIsCorrect(result)
    scrollTo(0, 0)
    onResult(result)
    void play(phrase.id, phrase)
  }
  const isChecked = isCorrect !== null
  return (
    <>
      <p className="text-xl font-bold">Nghe rồi xếp lại câu</p>
      {!isChecked && <p className="mt-1 text-muted">{phrase.meaning}</p>}
      <div className="mt-3 short:mt-1">
        <BigListenButton player={player} name={phrase.id} clip={phrase} isCompact />
      </div>
      {isChecked ? (
        <div className="step-in mt-6">
          <UtteranceView item={phrase} size="md" isPlaying={isClipPlaying(player, phrase.id)} />
        </div>
      ) : (
        <>
          <div
            aria-label="Câu của bạn"
            role="group"
            className="mt-4 short:mt-2 flex min-h-32 short:min-h-16 flex-wrap content-start gap-2 rounded-2xl border-2 border-dashed border-line p-3 short:p-2"
          >
            {picked.map((index) => (
              <button key={index} type="button" className={`${TILE} step-in`} onClick={() => setPicked(picked.filter((item) => item !== index))}>
                {tiles[index]}
              </button>
            ))}
            {picked.length === 0 && <p className="m-auto text-base text-muted">Chạm các từ bên dưới</p>}
          </div>
          <div className="mt-5 short:mt-3 flex flex-wrap justify-center gap-2">
            {tiles.map((tile, index) => (
              <button
                key={index}
                type="button"
                disabled={picked.includes(index)}
                className={`${TILE} disabled:bg-sunken disabled:text-transparent`}
                onClick={() => setPicked([...picked, index])}
              >
                {tile}
              </button>
            ))}
          </div>
        </>
      )}
      {isChecked ? (
        <VerdictFooter
          isCorrect={isCorrect}
          title={isCorrect ? 'Chuẩn từng từ!' : 'Gần đúng rồi'}
          detail={isCorrect ? undefined : `Bạn xếp: ${picked.map((index) => tiles[index]).join(' ')}`}
          onNext={onNext}
        />
      ) : (
        <StepFooter>
          <Button className="w-full" disabled={picked.length < tiles.length} onClick={check}>
            Kiểm tra
          </Button>
        </StepFooter>
      )}
    </>
  )
}
