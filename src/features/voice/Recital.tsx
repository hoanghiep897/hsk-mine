import { useEffect, useState } from 'react'
import { useServices } from '../../app/services'
import { usePlayer } from '../../app/usePlayer'
import { Button } from '../../ui/Button'
import { ExercisePage } from '../../ui/Shell'
import { PlayFailureNotice } from '../shared/audioMessages'
import { PhraseRow } from '../shared/PhraseRow'
import { PlayAllButton } from '../shared/PlayAllButton'
import { KeepSpeech, type RecitalLine } from './KeepSpeech'

type Props = { title: string; keepsake: string; speech: readonly RecitalLine[]; onClose: () => void; onDone: () => void }

/** Nói liền cả bài, chỉ nhìn ý tiếng Việt. Nói xong mới hiện câu mẫu để so lại. */
export function Recital({ title, keepsake, speech, onClose, onDone }: Props) {
  const player = usePlayer()
  const [isRevealed, setIsRevealed] = useState(false)
  const [isRecording, setIsRecording] = useState(false)
  const { screen } = useServices()
  // Bài dài hơn thời gian tự khóa máy, mà khóa máy là mất phần đang ghi.
  useEffect(() => (isRecording ? screen.keepOn() : undefined), [isRecording, screen])
  const reveal = () => {
    player.stop()
    setIsRevealed(true)
    scrollTo(0, 0)
  }
  return (
    <ExercisePage
      title={title}
      closeTo="/luyen-tap"
      onClose={onClose}
      step={isRevealed ? 1 : 0}
      total={2}
      footer={
        <Button className="w-full" disabled={isRecording} onClick={isRevealed ? onDone : reveal}>
          {isRecording ? 'Nói xong thì dừng ghi trước' : isRevealed ? 'Xong' : 'Nói xong, xem câu mẫu'}
        </Button>
      }
    >
      <PlayFailureNotice failure={player.failure} />
      <p className="text-xl font-bold">{isRevealed ? 'Nghe mẫu rồi so với giọng bạn' : 'Nói liền cả bài bằng tiếng Trung'}</p>
      <KeepSpeech keepsake={keepsake} speech={speech} player={player} onActiveChange={setIsRecording} />
      {isRevealed ? (
        <div className="mt-4">
          <PlayAllButton player={player} lines={speech} />
          <ul className="mt-2 divide-y divide-line">
            {speech.map((line) => (
              <PhraseRow key={line.id} phrase={line} player={player} />
            ))}
          </ul>
        </div>
      ) : (
        <ol className="mt-4 space-y-3 text-xl">
          {speech.map(({ id, meaning }) => (
            <li key={id} className="rounded-2xl bg-surface px-4 py-3">
              {meaning}
            </li>
          ))}
        </ol>
      )}
    </ExercisePage>
  )
}
