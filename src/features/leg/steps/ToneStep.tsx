import { useEffect, useState } from 'react'
import { toneOf } from '../../../core/content/pinyin'
import type { DrillSound } from '../../../core/content/schema'
import { Pinyin, TONE_NAMES } from '../../../ui/Pinyin'
import { BigListenButton } from '../../shared/BigListenButton'
import { OptionButton, optionState } from '../../shared/OptionButton'
import { ToneOption } from '../../tones/ToneOption'
import { VerdictFooter } from '../StepFooter'
import type { StepProps } from '../types'

export function ToneStep({ step, player, onResult, onNext }: StepProps<'thanh'>) {
  const { target, options } = step
  const { play } = player
  const [chosen, setChosen] = useState<DrillSound | null>(null)
  useEffect(() => void play(target.id, target), [play, target])

  const choose = (option: DrillSound) => {
    setChosen(option)
    scrollTo(0, 0)
    onResult(option === target)
  }
  return (
    <>
      {!chosen && <p className="text-xl font-bold">Âm này là thanh mấy?</p>}
      <div className={chosen ? 'mb-4' : 'my-4'}>
        <BigListenButton player={player} name={target.id} clip={target} isCompact={chosen !== null} />
      </div>
      {chosen && (
        <div className="mb-5 flex items-end justify-between gap-3">
          <Pinyin pinyin={target.pinyin} sandhi={[]} isPlaying={player.playing === target.id} />
          <p className="text-xl">{target.meaning}</p>
        </div>
      )}
      <div className="mt-auto space-y-3">
        {options.filter((option) => !chosen || option === target || option === chosen).map((option) => (
          <OptionButton key={option.id} state={optionState(option, target, chosen)} onChoose={() => choose(option)}>
            <ToneOption sound={option} />
          </OptionButton>
        ))}
      </div>
      {chosen && (
        <VerdictFooter
          isCorrect={chosen === target}
          title={chosen === target ? 'Tai tốt đấy!' : `Đây là ${TONE_NAMES[toneOf(target.pinyin)].toLowerCase()}`}
          onNext={onNext}
        />
      )}
    </>
  )
}
