import { useEffect, useMemo, useState } from 'react'
import { usePlayer } from '../../app/usePlayer'
import { useFeedback } from '../../app/useEffects'
import { toneHint } from '../../core/practice/toneMix'
import { toneMixesOf, type ToneWord, type WordToneQuestion, type WordTones } from '../../core/practice/wordTones'
import type { Clip } from '../../platform/audio/types'
import { Button } from '../../ui/Button'
import { Pinyin, ToneContour } from '../../ui/Pinyin'
import { ExercisePage } from '../../ui/Shell'
import { PlayFailureNotice } from '../shared/audioMessages'
import { BigListenButton } from '../shared/BigListenButton'
import { OptionButton, optionState } from '../shared/OptionButton'

export const clipOf = ({ hanzi }: ToneWord): Clip => ({ hanzi, audio: { normal: null, slow: null } })

export type WordMiss = { word: ToneWord; chosen: WordTones }
type Props = { title: string; closeTo: string; onClose: () => void; questions: readonly WordToneQuestion[]; onDone: (missed: readonly WordMiss[]) => void }

function TonesOption({ tones }: { tones: WordTones }) {
  return (
    <span className="flex items-center gap-3">
      <span className="flex gap-1">
        {tones.map((tone, index) => (
          <ToneContour key={index} tone={tone} className="h-6 w-10" />
        ))}
      </span>
      {/* Máy nhỏ không đủ chỗ cho chữ "Thanh", nên chỉ để cho trình đọc màn hình. */}
      <span role="img" aria-label={`Thanh ${tones[0]}, thanh ${tones[1]}`}>
        {tones[0]} – {tones[1]}
      </span>
    </span>
  )
}

/** Nghe một từ hai âm, chọn thanh của cả hai âm. Từ này chưa có mp3 nên luôn dùng giọng máy. */
export function WordToneQuiz({ title, closeTo, onClose, questions, onDone }: Props) {
  const player = usePlayer()
  const playEffect = useFeedback()
  const { play } = player
  const [index, setIndex] = useState(0)
  const [chosen, setChosen] = useState<WordTones | null>(null)
  const [missed, setMissed] = useState<readonly WordMiss[]>([])
  const { word, options } = questions[index]
  const clip = useMemo(() => clipOf(word), [word])

  useEffect(() => void play(`tu-${index}`, clip), [play, index, clip])

  const choose = (option: WordTones) => {
    const isCorrect = option === word.tones
    setChosen(option)
    playEffect(isCorrect ? 'dung' : 'sai')
    if (!isCorrect) setMissed([...missed, { word, chosen: option }])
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
        <Button className="w-full" disabled={chosen === null} onClick={next}>
          {chosen ? 'Tiếp' : 'Nghe rồi chọn đáp án'}
        </Button>
      }
    >
      <PlayFailureNotice failure={player.failure} />
      <div className={chosen ? 'mb-4' : 'my-4'}>
        <BigListenButton player={player} name={`tu-${index}`} clip={clip} isCompact={chosen !== null} />
      </div>
      {chosen && (
        <div className="flex items-end justify-between gap-3 pb-2">
          <Pinyin pinyin={word.pinyin} sandhi={[]} />
          <p className="text-xl">{word.meaning}</p>
        </div>
      )}
      <div className="mt-auto space-y-3 short:space-y-2">
        {options.filter((option) => !chosen || option === word.tones || option === chosen).map((option) => (
          <OptionButton key={option.join('-')} state={optionState(option, word.tones, chosen)} onChoose={() => choose(option)}>
            <TonesOption tones={option} />
          </OptionButton>
        ))}
        {chosen &&
          toneMixesOf(word.tones, chosen).map((mix) => (
            <p key={mix.join('-')} className="text-base text-muted">
              {toneHint(mix)}
            </p>
          ))}
      </div>
    </ExercisePage>
  )
}
