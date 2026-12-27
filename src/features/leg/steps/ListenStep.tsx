import { useEffect, useState } from 'react'
import type { Phrase } from '../../../core/content/schema'
import { BigListenButton } from '../../shared/BigListenButton'
import { ChosenPhrase } from '../../shared/ChosenPhrase'
import { isClipPlaying, ListenButtons } from '../../shared/ListenButtons'
import { OptionButton } from '../../shared/OptionButton'
import { UtteranceView } from '../../shared/PhraseDetails'
import { VerdictFooter } from '../StepFooter'
import type { StepProps } from '../types'

export function ListenStep({ step, player, onResult, onNext }: StepProps<'nghe'>) {
  const { phrase, options } = step
  const { play } = player
  const [chosen, setChosen] = useState<Phrase | null>(null)
  useEffect(() => void play(phrase.id, phrase), [play, phrase])

  const choose = (option: Phrase) => {
    setChosen(option)
    scrollTo(0, 0)
    onResult(option === phrase)
  }
  if (chosen) {
    const isCorrect = chosen === phrase
    return (
      <>
        <div className="step-in space-y-6">
          <UtteranceView item={phrase} isPlaying={isClipPlaying(player, phrase.id)} />
          <ListenButtons player={player} name={phrase.id} clip={phrase} />
          {!isCorrect && <ChosenPhrase phrase={chosen} player={player} />}
          {!isCorrect && phrase.note && <p className="leading-relaxed">{phrase.note}</p>}
        </div>
        <VerdictFooter
          isCorrect={isCorrect}
          title={isCorrect ? 'Đúng rồi!' : 'Chưa đúng'}
          detail={isCorrect ? undefined : 'Nghe hai câu cạnh nhau xem khác chỗ nào.'}
          onNext={onNext}
        />
      </>
    )
  }
  return (
    <>
      <p className="text-xl font-bold">{step.isWarmUp ? 'Nhớ câu cũ này không?' : 'Bạn vừa nghe thấy gì?'}</p>
      <div className="my-5 short:my-3">
        <BigListenButton player={player} name={phrase.id} clip={phrase} />
      </div>
      <div className="mt-auto grid gap-3 short:gap-2 sideways:grid-cols-2">
        {options.map((option) => (
          <OptionButton key={option.id} state="open" onChoose={() => choose(option)}>
            {option.meaning}
          </OptionButton>
        ))}
      </div>
    </>
  )
}
