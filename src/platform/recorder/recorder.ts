import { createLevelMeter } from './levelMeter'
import { createSpeechEndDetector } from './speechEnd'

export type MicFailure = 'denied' | 'no-mic' | 'busy' | 'insecure' | 'unsupported' | 'failed'
/** canAutoStop: nói xong rồi im thì tự dừng. Máy không đo được độ to thì người học phải tự bấm dừng. */
export type Recording = { stop(): void; result: Promise<Blob>; canAutoStop: boolean }
/** Độ to của micro, từ 0 tới 1. */
export type OnLevel = (level: number) => void
/** cau: một câu, im lặng thì tự dừng. bai: cả bài nói, ngập ngừng bao lâu cũng được nên người học tự bấm dừng. */
export type RecordingLength = 'cau' | 'bai'
export type StartResult = { ok: true; recording: Recording } | { ok: false; reason: MicFailure }

export interface Recorder {
  /** null nghĩa là dùng được. Kiểm tra được trước khi xin quyền. */
  unavailableReason(): MicFailure | null
  start(onLevel?: OnLevel, length?: RecordingLength): Promise<StartResult>
}

const MIME_TYPES = ['audio/webm;codecs=opus', 'audio/mp4', 'audio/ogg;codecs=opus']
const MAX_RECORDING_MS: Readonly<Record<RecordingLength, number>> = { cau: 15_000, bai: 90_000 }

export function micFailureOf(cause: unknown): MicFailure {
  const name = cause instanceof Error || cause instanceof DOMException ? cause.name : ''
  if (name === 'NotAllowedError' || name === 'SecurityError') return 'denied'
  if (name === 'NotFoundError' || name === 'OverconstrainedError') return 'no-mic'
  if (name === 'NotReadableError' || name === 'AbortError') return 'busy'
  return 'failed'
}

type Page = Pick<Document, 'visibilityState' | 'addEventListener' | 'removeEventListener'>

function record(stream: MediaStream, onLevel: OnLevel | undefined, length: RecordingLength, page: Page | undefined = globalThis.document): Recording {
  const mimeType = MIME_TYPES.find((type) => MediaRecorder.isTypeSupported(type))
  const recorder = new MediaRecorder(stream, mimeType ? { mimeType } : undefined)
  const stop = () => {
    if (recorder.state !== 'inactive') recorder.stop()
  }
  const timer = setTimeout(stop, MAX_RECORDING_MS[length])
  const isOver = createSpeechEndDetector()
  const meter = createLevelMeter(stream, (level, elapsedMs) => {
    onLevel?.(level)
    if (length === 'cau' && isOver(level, elapsedMs)) stop()
  })
  // Rời app thì thôi ghi: không thu lén, và iPhone cũng tắt tiếng micro lúc đó.
  const stopWhenHidden = () => {
    if (page?.visibilityState === 'hidden') stop()
  }
  page?.addEventListener('visibilitychange', stopWhenHidden)
  // Tắt hẳn micro sau mỗi lần ghi, nếu không iPhone phát âm thanh rất nhỏ.
  const release = () => {
    clearTimeout(timer)
    meter?.stop()
    page?.removeEventListener('visibilitychange', stopWhenHidden)
    stream.getTracks().forEach((track) => track.stop())
  }
  const result = new Promise<Blob>((resolve, reject) => {
    let chunks: readonly Blob[] = []
    recorder.ondataavailable = (event) => {
      chunks = [...chunks, event.data]
    }
    recorder.onstop = () => {
      release()
      resolve(new Blob([...chunks], { type: recorder.mimeType }))
    }
    recorder.onerror = () => {
      release()
      reject(new Error('Ghi âm bị gián đoạn'))
    }
  })
  recorder.start()
  return { stop, result, canAutoStop: length === 'cau' && meter !== null }
}

export function createRecorder(): Recorder {
  const unavailableReason = (): MicFailure | null => {
    if (!globalThis.isSecureContext) return 'insecure'
    const isSupported = Boolean(navigator.mediaDevices?.getUserMedia) && 'MediaRecorder' in globalThis
    return isSupported ? null : 'unsupported'
  }
  return {
    unavailableReason,
    async start(onLevel, length = 'cau') {
      const reason = unavailableReason()
      if (reason) return { ok: false, reason }
      let stream: MediaStream | null = null
      try {
        stream = await navigator.mediaDevices.getUserMedia({ audio: true })
        return { ok: true, recording: record(stream, onLevel, length) }
      } catch (cause) {
        stream?.getTracks().forEach((track) => track.stop())
        console.error('Không mở được micro', cause)
        return { ok: false, reason: micFailureOf(cause) }
      }
    },
  }
}
