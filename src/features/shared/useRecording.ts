import { useEffect, useRef, useState } from 'react'
import { useServices } from '../../app/services'
import type { MicFailure, OnLevel, Recording, RecordingLength } from '../../platform/recorder/recorder'
import { useIsMounted } from './useIsMounted'

export type RecordPhase = 'idle' | 'opening' | 'recording'

type Options = {
  length: RecordingLength
  /** Chạy ngay trước khi mở micro, ví dụ để tắt tiếng đang phát. */
  onStart: () => void
  onLevel: OnLevel
  /** Nhận bản vừa ghi và địa chỉ tạm để phát lại. */
  onDone: (recording: Blob, url: string) => void
}

type RecordingState = {
  phase: RecordPhase
  /** Bản mới nhất, để phát lại. Tự thu hồi khi ghi bản khác hoặc rời màn hình. */
  url: string | null
  failure: MicFailure | null
  isTooShort: boolean
  canAutoStop: boolean
  start(): Promise<void>
  stop(): void
}

/** Mở micro, ghi, và giữ bản mới nhất. Rời màn hình thì thôi ghi. */
export function useRecording({ length, onStart, onLevel, onDone }: Options): RecordingState {
  const { recorder } = useServices()
  const [phase, setPhase] = useState<RecordPhase>('idle')
  const [url, setUrl] = useState<string | null>(null)
  const [failure, setFailure] = useState<MicFailure | null>(() => recorder.unavailableReason())
  const [isTooShort, setIsTooShort] = useState(false)
  const [canAutoStop, setCanAutoStop] = useState(false)
  const active = useRef<Recording | null>(null)
  const isMounted = useIsMounted()

  useEffect(() => () => active.current?.stop(), [])
  useEffect(() => () => void (url && URL.revokeObjectURL(url)), [url])

  const start = async () => {
    onStart()
    setIsTooShort(false)
    setPhase('opening')
    const started = await recorder.start(onLevel, length)
    if (!started.ok) {
      setFailure(started.reason)
      setPhase('idle')
      return
    }
    // Người học có thể đã rời màn hình trong lúc hộp thoại xin quyền đang mở.
    if (!isMounted.current) {
      started.recording.stop()
      return
    }
    setFailure(null)
    active.current = started.recording
    setCanAutoStop(started.recording.canAutoStop)
    setPhase('recording')
    try {
      const blob = await started.recording.result
      if (!isMounted.current) return
      // Chạm đúp thì vừa ghi đã dừng, chưa có tiếng nào.
      if (blob.size === 0) return setIsTooShort(true)
      const recorded = URL.createObjectURL(blob)
      setUrl(recorded)
      onDone(blob, recorded)
    } catch (cause) {
      console.error(cause)
      setFailure('failed')
    } finally {
      active.current = null
      setPhase('idle')
    }
  }
  return { phase, url, failure, isTooShort, canAutoStop, start, stop: () => active.current?.stop() }
}
