import { openDB, type DBSchema } from 'idb'
import { dayKey } from '../../core/progress/studyDay'

/** Một lần ghi. Giữ dạng byte chứ không giữ Blob, vì Safari từng làm hỏng Blob nằm trong IndexedDB. */
type StoredClip = { bytes: ArrayBuffer; type: string; at: string }
type StoredEntry = { lessonId: string; first: StoredClip; latest: StoredClip | null }

export type VoiceClip = { recording: Blob; at: Date }
/** Giọng của người học ở một tập: lần đầu, và lần mới nhất nếu đã ghi lại. */
export type VoiceEntry = { lessonId: string; first: VoiceClip; latest: VoiceClip | null }

/** Giọng nói chỉ nằm trên máy này, không gửi đi đâu và không nằm trong file sao lưu. */
export interface VoiceDiary {
  /** Rỗng khi chưa ghi lần nào hoặc máy không cho lưu. */
  list(): Promise<VoiceEntry[]>
  /**
   * Trả về bản đang giữ của tập đó sau khi ghi, null khi không lưu được. Ghi lại ngay trong ngày đầu thì thay bản đầu:
   * lần thử vấp váp không đáng bị giữ mãi, và so hai bản cùng ngày cũng không thấy tiến bộ.
   */
  keep(lessonId: string, recording: Blob, now: Date): Promise<VoiceEntry | null>
  clear(): Promise<boolean>
}

interface Schema extends DBSchema {
  voices: { key: string; value: StoredEntry }
}

const toClip = ({ bytes, type, at }: StoredClip): VoiceClip => ({ recording: new Blob([bytes], { type }), at: new Date(at) })
const toEntry = ({ lessonId, first, latest }: StoredEntry): VoiceEntry => ({ lessonId, first: toClip(first), latest: latest && toClip(latest) })

/** Để riêng một kho, vì bản ghi nặng và mất cũng không ảnh hưởng tiến độ. */
export function createVoiceDiary(name = 'nghe-noi-giong'): VoiceDiary {
  /** Mở rồi đóng ngay sau mỗi việc: iPhone cắt kết nối để lâu, mà phần này rất ít khi dùng. */
  const run = async <T>(work: (db: Awaited<ReturnType<typeof open>>) => Promise<T>, fallback: T): Promise<T> => {
    try {
      const db = await open(name)
      try {
        return await work(db)
      } finally {
        db.close()
      }
    } catch (cause) {
      console.error('Không dùng được kho giọng nói', cause)
      return fallback
    }
  }
  return {
    list: () => run(async (db) => (await db.getAll('voices')).map(toEntry), []),
    keep: (lessonId, recording, now) =>
      run<VoiceEntry | null>(async (db) => {
        const clip: StoredClip = { bytes: await recording.arrayBuffer(), type: recording.type, at: now.toISOString() }
        const old = await db.get('voices', lessonId)
        const isLater = old !== undefined && (old.latest !== null || dayKey(new Date(old.first.at)) !== dayKey(now))
        const entry: StoredEntry = isLater ? { ...old, latest: clip } : { lessonId, first: clip, latest: null }
        await db.put('voices', entry)
        return toEntry(entry)
      }, null),
    clear: () =>
      run(async (db) => {
        await db.clear('voices')
        return true
      }, false),
  }
}

function open(name: string) {
  return openDB<Schema>(name, 1, {
    upgrade(db) {
      db.createObjectStore('voices', { keyPath: 'lessonId' })
    },
  })
}
