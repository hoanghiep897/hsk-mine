import { useCallback, useEffect, useRef, useState } from 'react'
import type { Player } from '../../app/usePlayer'
import type { Utterance } from '../../core/content/schema'
import type { Speed } from '../../platform/audio/types'

/** Nghỉ giữa hai lượt lời, đủ để nhận ra người khác đang nói. */
const GAP_MS = 450
const wait = (milliseconds: number) => new Promise((resolve) => setTimeout(resolve, milliseconds))

/** Phát lần lượt cả đoạn hội thoại. `current` là câu đang đọc, null khi im lặng. */
export function useConversation<Line extends Utterance>({ play, stop }: Player, lines: readonly Line[]) {
  const [current, setCurrent] = useState<Line | null>(null)
  const [isPlaying, setIsPlaying] = useState(false)
  const run = useRef(0)

  const halt = useCallback(() => {
    run.current += 1
    stop()
    setCurrent(null)
    setIsPlaying(false)
  }, [stop])

  const playAll = useCallback(
    async (speed: Speed = 'normal') => {
      run.current += 1
      const mine = run.current
      setIsPlaying(true)
      for (const line of lines) {
        setCurrent(line)
        const result = await play(line.id, line, speed)
        if (run.current !== mine) return
        setCurrent(null)
        if (result.status !== 'ended') break
        await wait(GAP_MS)
        if (run.current !== mine) return
      }
      setIsPlaying(false)
    },
    [lines, play],
  )
  useEffect(() => () => void (run.current += 1), [])
  return { current, isPlaying, playAll, halt }
}
