import { useServices } from '../../app/services'
import type { Player } from '../../app/usePlayer'
import type { Lesson } from '../../core/content/schema'
import { Button } from '../../ui/Button'
import { UtteranceView } from '../shared/PhraseDetails'
import { RecordPanel } from '../shared/RecordPanel'
import { dateLabel, keepsakeLine, playKept } from './keepsake'
import { useKeptVoice } from './useKeptVoice'

const INTRO = 'Ghi lại một câu. Sau này nghe lại, bạn sẽ thấy mình nói khác hẳn.'

/** Cuối tập: giữ giọng của người học. Ghi lại lần nữa thì vẫn còn bản đầu tiên để so. */
export function KeepVoiceCard({ lesson, player }: { lesson: Lesson; player: Player }) {
  const { recorder } = useServices()
  const { entry, hasOlder, note, keep } = useKeptVoice(lesson.id)
  const line = keepsakeLine(lesson)
  const name = `giu-giong:${lesson.id}`

  if (recorder.unavailableReason()) return null
  return (
    <section className="mt-7 space-y-3 rounded-3xl bg-surface p-4">
      <h3 className="text-xl font-bold">Giữ giọng của bạn</h3>
      <p className="text-base text-muted">{hasOlder && entry ? `Bạn đã ghi câu này ngày ${dateLabel(entry.first.at)}. Ghi lại rồi nghe xem khác thế nào.` : INTRO}</p>
      <UtteranceView item={line} isPlaying={player.playing?.startsWith(name)} size="md" />
      <RecordPanel player={player} name={name} clip={line} isBrief onRecorded={(recording) => void keep(recording)} />
      {hasOlder && entry && (
        <Button variant="secondary" icon="play" className="w-full" onClick={() => void playKept(player, `${name}:dau`, entry.first)}>
          Giọng tôi lần đầu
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
