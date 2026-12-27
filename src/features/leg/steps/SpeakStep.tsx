import { useEffect, useState } from 'react'
import { Button } from '../../../ui/Button'
import { isClipPlaying, ListenButtons } from '../../shared/ListenButtons'
import { UtteranceView } from '../../shared/PhraseDetails'
import { RecordPanel } from '../../shared/RecordPanel'
import { StartHint } from '../../shared/StartHint'
import { StepFooter } from '../StepFooter'
import type { StepProps } from '../types'

type Props = Omit<StepProps<'noi'>, 'onResult'> & {
  /** Bỏ mọi bước nói còn lại, khi đang ở chỗ không nói to được. */
  onSkipAll: () => void
}

export function SpeakStep({ step, player, onNext, onSkipAll }: Props) {
  const { phrase, mode } = step
  const { play } = player
  const [isShown, setIsShown] = useState(mode === 'theo')
  useEffect(() => {
    if (isShown) void play(phrase.id, phrase)
  }, [play, phrase, isShown])

  return (
    <>
      <p className="mb-4 short:mb-2 text-xl font-bold">{mode === 'theo' ? 'Nói to theo mẫu' : 'Tự nhớ rồi nói'}</p>
      {/* Xoay ngang thì chia hai cột, nếu không nút ghi âm nằm dưới thanh đáy. */}
      <div className="flex flex-1 flex-col sideways:flex-row sideways:gap-6">
        <div className="min-w-0 flex-none sideways:flex-1">
          {isShown ? (
            <UtteranceView item={phrase} size="md" isPlaying={isClipPlaying(player, phrase.id)} />
          ) : (
            <>
              <p className="text-4xl leading-tight font-bold">{phrase.meaning}</p>
              <StartHint pinyin={phrase.pinyin} />
            </>
          )}
        </div>
        <div className="mt-auto space-y-3 pt-5 short:space-y-2 short:pt-2 sideways:mt-0 sideways:flex-1 sideways:pt-0">
          {isShown ? (
            <ListenButtons player={player} name={phrase.id} clip={phrase} />
          ) : (
            <Button variant="secondary" className="w-full" onClick={() => setIsShown(true)}>
              Xem câu mẫu
            </Button>
          )}
          <RecordPanel player={player} name={phrase.id} clip={phrase} isBrief />
        </div>
      </div>
      <StepFooter>
        <div className="flex gap-3">
          <Button variant="quiet" className="px-2! text-base!" onClick={onSkipAll}>
            Không tiện nói
          </Button>
          <Button className="flex-1" onClick={onNext}>
            Tôi nói rồi
          </Button>
        </div>
      </StepFooter>
    </>
  )
}
