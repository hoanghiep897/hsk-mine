import { useEffect, useState } from 'react'
import { useServices } from '../../app/services'
import { usePlayer, type Player } from '../../app/usePlayer'
import { findEpisode, findLesson, messages } from '../../core/content/loadContent'
import { overheardId } from '../../core/practice/overheard'
import type { VoiceClip, VoiceEntry } from '../../platform/storage/voiceDiary'
import { Button } from '../../ui/Button'
import { Notice } from '../../ui/Notice'
import { PlayFailureNotice } from '../shared/audioMessages'
import { dateLabel, keepsakeLine, playKept, retoldClip, SPEECH_KEEPSAKE } from './keepsake'

type ClipButtonProps = { player: Player; name: string; label: string; clip: VoiceClip }

function ClipButton({ player, name, label, clip }: ClipButtonProps) {
  const isPlaying = player.playing === name
  return (
    <Button
      variant="secondary"
      icon={isPlaying ? 'stop' : 'play'}
      className="flex-1 px-3!"
      onClick={() => (isPlaying ? player.stop() : void playKept(player, name, clip))}
    >
      <span className="leading-tight">
        {label}
        <span className="block text-sm font-medium">{dateLabel(clip.at)}</span>
      </span>
    </Button>
  )
}

type Row = { entry: VoiceEntry; order: number; source: string; title: string }

/** Bài tự giới thiệu đứng đầu, rồi tới từng tập. Mã lạ thì bỏ qua. */
function toRow(entry: VoiceEntry): Row[] {
  if (entry.lessonId === SPEECH_KEEPSAKE) return [{ entry, order: 0, source: 'Tự giới thiệu', title: 'Cả bài nói về bạn' }]
  const clipId = retoldClip(entry.lessonId)
  const diary = messages.find((item) => overheardId(item) === clipId)
  if (diary) return [{ entry, order: findLesson(diary.lesson)?.order ?? 0, source: 'Kể lại nhật ký của Minh', title: diary.title }]
  const lesson = findLesson(entry.lessonId)
  if (!lesson) return []
  return [{ entry, order: lesson.order, source: `Tập ${lesson.order}: ${findEpisode(lesson.id).title}`, title: keepsakeLine(lesson).pinyin }]
}

function VoiceRow({ row: { entry, source, title }, player }: { row: Row; player: Player }) {
  const name = entry.lessonId
  return (
    <li className="py-4">
      <p className="text-base text-muted">
        {source}
      </p>
      <p className="text-lg font-bold">{title}</p>
      <div className="mt-2 flex flex-wrap gap-3">
        <ClipButton player={player} name={`${name}:dau`} label={entry.latest ? 'Lần đầu' : 'Nghe'} clip={entry.first} />
        {entry.latest && <ClipButton player={player} name={`${name}:moi`} label="Mới nhất" clip={entry.latest} />}
      </div>
    </li>
  )
}

function ClearVoices({ onCleared }: { onCleared: () => void }) {
  const { diary } = useServices()
  const [step, setStep] = useState<'nghi' | 'hoi' | 'loi'>('nghi')
  if (step !== 'hoi') {
    return (
      <>
        <Button variant="quiet" className="w-full" onClick={() => setStep('hoi')}>
          Xóa hết bản ghi giọng
        </Button>
        {step === 'loi' && <Notice title="Chưa xóa được. Hãy thử lại." tone="bad" />}
      </>
    )
  }
  const clear = async () => {
    if (await diary.clear()) onCleared()
    else setStep('loi')
  }
  return (
    <Notice title="Xóa hết giọng đã giữ?" tone="bad">
      <p>Xóa rồi không lấy lại được. Tiến độ học vẫn còn nguyên.</p>
      <div className="flex gap-3">
        <Button variant="secondary" className="flex-1" onClick={() => setStep('nghi')}>
          Hủy
        </Button>
        <Button className="flex-1" onClick={() => void clear()}>
          Xóa
        </Button>
      </div>
    </Notice>
  )
}

/** Giọng của người học qua từng tập. Chưa ghi lần nào thì không hiện gì. */
export function VoiceAlbum() {
  const { diary } = useServices()
  const player = usePlayer()
  const [entries, setEntries] = useState<readonly VoiceEntry[]>([])
  useEffect(() => {
    let isCurrent = true
    void diary.list().then((all) => {
      if (isCurrent) setEntries(all)
    })
    return () => {
      isCurrent = false
    }
  }, [diary])

  const rows = entries.flatMap(toRow).toSorted((a, b) => a.order - b.order)
  if (rows.length === 0) return null
  return (
    <section className="mt-8">
      <h2 className="text-2xl font-bold">Giọng của bạn</h2>
      <p className="text-base text-muted">Chỉ nằm trên máy này, không có trong file sao lưu. Đóng vai lại một tập để ghi bản mới.</p>
      <PlayFailureNotice failure={player.failure} />
      <ul className="mt-1 divide-y divide-line">
        {rows.map((row) => (
          <VoiceRow key={row.entry.lessonId} row={row} player={player} />
        ))}
      </ul>
      <ClearVoices onCleared={() => setEntries([])} />
    </section>
  )
}
