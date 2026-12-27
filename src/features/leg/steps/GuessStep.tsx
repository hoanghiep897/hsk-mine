import { useEffect, useState } from 'react'
import type { Phrase } from '../../../core/content/schema'
import { Button } from '../../../ui/Button'
import { Pinyin } from '../../../ui/Pinyin'
import { LetterTips } from '../../shared/LetterTips'
import { isClipPlaying, ListenButtons } from '../../shared/ListenButtons'
import { OptionButton } from '../../shared/OptionButton'
import { HanVietList, UtteranceView } from '../../shared/PhraseDetails'
import { StepFooter, VerdictFooter } from '../StepFooter'
import type { StepProps } from '../types'

type Props = Omit<StepProps<'doan'>, 'onResult'> & {
  /** Đang học lại chặng cũ, nên đây không còn là câu mới. */
  isReplay: boolean
}

/** Câu mới: đoán nghĩa từ âm và từ Hán Việt, rồi mới xem giải thích. Đoán sai không tính lỗi. */
export function GuessStep({ step, isReplay, player, onNext }: Props) {
  const { phrase, options } = step
  const { play } = player
  const [chosen, setChosen] = useState<Phrase | null>(null)
  useEffect(() => void play(phrase.id, phrase), [play, phrase])

  const choose = (option: Phrase) => {
    setChosen(option)
    scrollTo(0, 0)
  }

  if (chosen) {
    const isCorrect = chosen === phrase
    return (
      <>
        <div className="step-in space-y-6">
          <UtteranceView item={phrase} isPlaying={isClipPlaying(player, phrase.id)} />
          <ListenButtons player={player} name={phrase.id} clip={phrase} />
          {phrase.note && <p className="leading-relaxed">{phrase.note}</p>}
          <HanVietList phrase={phrase} />
          <LetterTips pinyin={phrase.pinyin} />
        </div>
        {isCorrect ? (
          <VerdictFooter isCorrect title={isReplay ? 'Bạn vẫn nhớ!' : 'Đoán trúng rồi!'} onNext={onNext} />
        ) : (
          <StepFooter>
            <p role="status" className="mb-3 text-lg">
              {isReplay ? 'Quên thì học lại thôi.' : 'Câu mới mà, đoán trượt là thường.'} Nghĩa là: <b>{phrase.meaning}</b>
            </p>
            <Button className="w-full" autoFocus onClick={onNext}>
              Tiếp
            </Button>
          </StepFooter>
        )}
      </>
    )
  }

  return (
    <>
      <p className="mb-3 short:mb-1 font-bold text-sun-ink">{isReplay ? 'Câu đã học' : 'Câu mới'}</p>
      <Pinyin pinyin={phrase.pinyin} sandhi={phrase.sandhi} size="md" isNoteHidden isPlaying={isClipPlaying(player, phrase.id)} />
      <p className="mt-3 short:mt-1 text-muted">
        Âm Hán Việt: <span className="font-medium text-ink">{phrase.hanviet.map((part) => part.reading).join(' · ')}</span>
      </p>
      <div className="mt-4 short:mt-2">
        <ListenButtons player={player} name={phrase.id} clip={phrase} />
      </div>
      <div className="mt-auto space-y-2.5 short:space-y-2 pt-5 short:pt-3">
        <p className="text-xl font-bold">
          {isReplay ? 'Còn nhớ nghĩa không?' : 'Đoán xem nghĩa là gì?'} <span className="text-base font-normal text-muted">Sai không sao.</span>
        </p>
        {options.map((option) => (
          <OptionButton key={option.id} state="open" onChoose={() => choose(option)}>
            {option.meaning}
          </OptionButton>
        ))}
      </div>
    </>
  )
}
