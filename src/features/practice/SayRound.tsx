import { useState, type ReactNode } from 'react'
import { usePlayer, type Player } from '../../app/usePlayer'
import type { Sandhi, Utterance } from '../../core/content/schema'
import { Button } from '../../ui/Button'
import { ExercisePage } from '../../ui/Shell'
import { PlayFailureNotice } from '../shared/audioMessages'
import { isClipPlaying, ListenButtons } from '../shared/ListenButtons'
import { UtteranceView } from '../shared/PhraseDetails'
import { RecordPanel } from '../shared/RecordPanel'

export type SayItem = { id: string; sentence: Pick<Utterance, 'hanzi' | 'pinyin' | 'meaning' | 'audio'> & { sandhi: readonly Sandhi[] } }

function Model({ item, player }: { item: SayItem; player: Player }) {
  const name = `${item.id}:cau`
  return (
    <div className="step-in space-y-6">
      <UtteranceView item={item.sentence} isPlaying={isClipPlaying(player, name)} />
      <ListenButtons player={player} name={name} clip={item.sentence} />
      <RecordPanel player={player} name={name} clip={item.sentence} isBrief />
    </div>
  )
}

type Props<Item extends SayItem> = {
  title: string
  items: readonly Item[]
  onClose?: () => void
  /** Phần gợi ý để người học tự nói, trước khi xem câu mẫu. */
  children: (item: Item, player: Player) => ReactNode
  /** Nhận các câu lần đầu nói chưa trơn. */
  onDone: (stumbled: readonly Item[]) => void
}

/** Lượt "tự nói, xem câu mẫu, tự đánh giá". Câu chưa trơn được gặp lại đúng một lần ở cuối lượt. */
export function SayRound<Item extends SayItem>({ title, items, onClose, children, onDone }: Props<Item>) {
  const player = usePlayer()
  const { play } = player
  const [queue, setQueue] = useState(items)
  const [index, setIndex] = useState(0)
  const [stumbled, setStumbled] = useState<readonly Item[]>([])
  const [isRevealed, setIsRevealed] = useState(false)
  const item = queue[index]

  const reveal = () => {
    setIsRevealed(true)
    scrollTo(0, 0)
    void play(`${item.id}:cau`, item.sentence)
  }
  const answer = (isFluent: boolean) => {
    player.stop()
    const isRetry = index >= items.length
    const needsRetry = !isFluent && !isRetry
    const next = needsRetry ? [...queue, item] : queue
    const missed = needsRetry ? [...stumbled, item] : stumbled
    if (index === next.length - 1) return onDone(missed)
    setStumbled(missed)
    setQueue(next)
    setIndex(index + 1)
    setIsRevealed(false)
    scrollTo(0, 0)
  }
  return (
    <ExercisePage
      title={title}
      closeTo="/luyen-tap"
      onClose={onClose}
      step={index}
      total={queue.length}
      footer={
        isRevealed ? (
          <div className="grid grid-cols-2 gap-3">
            <Button variant="secondary" onClick={() => answer(false)}>
              Chưa trơn
            </Button>
            <Button onClick={() => answer(true)}>Nói được</Button>
          </div>
        ) : (
          <Button className="w-full" onClick={reveal}>
            Xem câu mẫu
          </Button>
        )
      }
    >
      <PlayFailureNotice failure={player.failure} />
      <div key={index} className="flex flex-1 flex-col">
        {isRevealed ? <Model item={item} player={player} /> : children(item, player)}
      </div>
    </ExercisePage>
  )
}
