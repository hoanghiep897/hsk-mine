import { useServices } from '../../app/services'
import type { Player } from '../../app/usePlayer'
import type { Utterance } from '../../core/content/schema'
import { Button } from '../../ui/Button'
import { RecordPanel } from '../shared/RecordPanel'
import { dateLabel, playKept } from './keepsake'
import { useKeptVoice } from './useKeptVoice'

/** Một câu của bài nói dài, đủ để hiện nghĩa, hiện mẫu và đọc. */
export type RecitalLine = Pick<Utterance, 'id' | 'hanzi' | 'pinyin' | 'meaning' | 'audio'>

type Props = {
  /** Mã để giữ giọng trong kho. */
  keepsake: string
  speech: readonly RecitalLine[]
  player: Player
  onActiveChange: (isActive: boolean) => void
}

/** Ghi lại cả bài nói. Bản đầu tiên được giữ mãi để vài tuần sau nghe lại mà so. */
export function KeepSpeech({ keepsake, speech, player, onActiveChange }: Props) {
  const { recorder } = useServices()
  const { entry, hasOlder, note, keep } = useKeptVoice(keepsake)
  if (recorder.unavailableReason()) return null
  return (
    <section className="mt-3 space-y-3">
      <RecordPanel player={player} name={keepsake} clip={speech[0]} isBrief isWholeSpeech onActiveChange={onActiveChange} onRecorded={(recording) => void keep(recording)} />
      {hasOlder && entry && (
        <Button variant="secondary" icon="play" className="w-full" onClick={() => void playKept(player, `${keepsake}:dau`, entry.first)}>
          Lần đầu, {dateLabel(entry.first.at)}
        </Button>
      )}
      {note && (
        <p role="status" className="text-base text-muted">
          {note}
        </p>
      )}
    </section>
  )
}
