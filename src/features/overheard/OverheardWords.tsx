import { usePlayer } from '../../app/usePlayer'
import type { Overheard } from '../../core/content/schema'
import { Button } from '../../ui/Button'
import { ExercisePage } from '../../ui/Shell'
import { PlayFailureNotice } from '../shared/audioMessages'
import { PhraseRow } from '../shared/PhraseRow'

type Props = { item: Overheard; closeTo: string; onClose: () => void; onDone: () => void }

/** Vài từ các tập chưa dạy. Từ lẻ không có file thu nên luôn dùng giọng máy. */
export function OverheardWords({ item, closeTo, onClose, onDone }: Props) {
  const player = usePlayer()
  return (
    <ExercisePage
      title="Nghe lén"
      closeTo={closeTo}
      onClose={onClose}
      step={0}
      total={item.questions.length + 1}
      isCountHidden
      footer={
        <Button className="w-full" icon="play" onClick={onDone}>
          Nghe cả đoạn
        </Button>
      }
    >
      <PlayFailureNotice failure={player.failure} />
      <h2 className="text-3xl font-bold">{item.title}</h2>
      <p className="mt-2 text-xl text-muted">Nghe thử vài từ sẽ gặp trong đoạn.</p>
      <ul className="mt-3 divide-y divide-line">
        {item.words?.map((word) => (
          <PhraseRow key={word.hanzi} phrase={{ ...word, id: `tu:${word.hanzi}`, audio: { normal: null, slow: null } }} player={player} />
        ))}
      </ul>
    </ExercisePage>
  )
}
