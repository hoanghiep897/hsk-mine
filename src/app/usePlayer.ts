import { useCallback, useEffect, useRef, useState } from 'react'
import type { Clip, PlayFailure, PlayResult, Speed } from '../platform/audio/types'
import { useServices } from './services'

export type Player = {
  /** Tên của đoạn đang phát, do nơi gọi đặt. */
  playing: string | null
  failure: PlayFailure | null
  play(name: string, clip: Clip, speed?: Speed): Promise<PlayResult>
  playUrl(name: string, url: string): Promise<PlayResult>
  stop(): void
}

export function usePlayer(): Player {
  const { audio } = useServices()
  const [playing, setPlaying] = useState<string | null>(null)
  const [failure, setFailure] = useState<PlayFailure | null>(null)
  const turn = useRef(0)

  const run = useCallback(async (name: string, start: () => Promise<PlayResult>) => {
    turn.current += 1
    const mine = turn.current
    setPlaying(name)
    setFailure(null)
    const result = await start()
    if (turn.current !== mine) return result
    setPlaying(null)
    if (result.status === 'failed') setFailure(result.reason)
    return result
  }, [])

  const play = useCallback(
    (name: string, clip: Clip, speed: Speed = 'normal') => run(name, () => audio.play(clip, speed)),
    [audio, run],
  )
  const playUrl = useCallback((name: string, url: string) => run(name, () => audio.playUrl(url)), [audio, run])
  const stop = useCallback(() => {
    turn.current += 1
    audio.stop()
    setPlaying(null)
  }, [audio])

  useEffect(() => stop, [stop])
  return { playing, failure, play, playUrl, stop }
}
