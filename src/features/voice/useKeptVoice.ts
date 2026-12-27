import { useEffect, useState } from 'react'
import { useServices } from '../../app/services'
import type { VoiceEntry } from '../../platform/storage/voiceDiary'

type SaveState = 'chua' | 'da-giu' | 'loi'
const SAVE_NOTES: Readonly<Record<SaveState, string | null>> = {
  chua: null,
  'da-giu': 'Đã giữ trên máy này. Nghe lại trong Album.',
  loi: 'Máy không cho lưu bản ghi, nên chỉ nghe lại được lúc này.',
}

type KeptVoice = {
  entry: VoiceEntry | null
  /** Có bản cũ để so với bản vừa ghi. */
  hasOlder: boolean
  /** Lời báo sau khi ghi. null khi chưa ghi. */
  note: string | null
  keep(recording: Blob): Promise<void>
}

/** Giọng đã giữ dưới một mã: bản đầu tiên và bản mới nhất. */
export function useKeptVoice(id: string): KeptVoice {
  const { diary } = useServices()
  const [entry, setEntry] = useState<VoiceEntry | null>(null)
  const [saved, setSaved] = useState<SaveState>('chua')
  useEffect(() => {
    let isCurrent = true
    void diary.list().then((entries) => {
      if (isCurrent) setEntry(entries.find(({ lessonId }) => lessonId === id) ?? null)
    })
    return () => {
      isCurrent = false
    }
  }, [diary, id])
  return {
    entry,
    hasOlder: entry !== null && (entry.latest !== null || saved === 'chua'),
    note: SAVE_NOTES[saved],
    async keep(recording) {
      const kept = await diary.keep(id, recording, new Date())
      if (kept) setEntry(kept)
      setSaved(kept ? 'da-giu' : 'loi')
    },
  }
}
