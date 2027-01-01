import { usePlayer } from '../../app/usePlayer'
import type { Overheard } from '../../core/content/schema'
import { Button } from '../../ui/Button'
import { ExercisePage } from '../../ui/Shell'
import { PlayFailureNotice } from '../shared/audioMessages'
import { scoreRemark } from '../shared/GameScreen'
import { PhraseRow } from '../shared/PhraseRow'
import { PlayAllButton } from '../shared/PlayAllButton'

type TranscriptProps = { item: Overheard; correct: number; onSpeak: () => void; onRetell: () => void; onBack: () => void; /** Mở đoạn chưa nghe kế tiếp. Hết đoạn thì không có. */ onNext?: () => void }

/** Trả lời xong thì hiện chữ của cả đoạn để nghe lại. */
export function Transcript({ item, correct, onSpeak, onRetell, onBack, onNext }: TranscriptProps) {
  const player = usePlayer()
  const nameOf = (id: string) => item.speakers.find((speaker) => speaker.id === id)?.name
  return (
    <ExercisePage
      title="Nghe lén"
      closeTo="/luyen-tap"
      onClose={onBack}
      step={1}
      total={1}
      isCountHidden
      footer={
        <div className="flex gap-3">
          <Button className="flex-1" icon="mic" onClick={onSpeak}>
            Nói đuổi
          </Button>
          <Button variant="secondary" className="flex-1" onClick={onNext ?? onBack}>
            {onNext ? 'Đoạn tiếp' : 'Về danh sách'}
          </Button>
        </div>
      }
    >
      <h2 className="text-4xl font-bold">
        Đúng {correct}/{item.questions.length}
      </h2>
      <p className="mt-1 text-xl">{scoreRemark(correct, item.questions.length)}</p>
      <h3 className="mt-6 text-xl font-bold">{item.kind === 'nhat-ky' ? 'Minh đã kể' : 'Họ đã nói'}</h3>
      <PlayAllButton player={player} lines={item.lines} />
      {item.kind === 'nhat-ky' && (
        <Button variant="secondary" icon="mic" className="mt-3 w-full" onClick={onRetell}>
          Kể lại, chỉ nhìn ý
        </Button>
      )}
      <PlayFailureNotice failure={player.failure} />
      <ol className="mt-3">
        {item.lines.map((line) => (
          <li key={line.id} className="border-t border-line pt-3">
            {/* Chỉ một người nói thì không cần nhắc tên ở từng câu. */}
            {item.speakers.length > 1 && <span className="text-base text-muted">{nameOf(line.speaker)}</span>}
            <ul className="-mt-3">
              <PhraseRow phrase={line} player={player} />
            </ul>
          </li>
        ))}
      </ol>
    </ExercisePage>
  )
}
