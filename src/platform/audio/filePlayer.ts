import type { FilePlayer, PlayResult } from './types'

/** Dùng lại một thẻ audio: iOS chỉ cho phát tiếp trên thẻ đã được người dùng bấm phát. */
export function createFilePlayer(): FilePlayer {
  const element = new Audio()
  let finishCurrent: ((result: PlayResult) => void) | null = null

  const finish = (result: PlayResult) => {
    const done = finishCurrent
    finishCurrent = null
    done?.(result)
  }

  element.addEventListener('ended', () => finish({ status: 'ended' }))
  element.addEventListener('error', () => finish({ status: 'failed', reason: 'failed' }))

  // Cuộc gọi hay app khác chiếm loa thì máy tự tạm dừng, không bao giờ báo 'ended'.
  element.addEventListener('pause', () => {
    if (element.paused && !element.ended) finish({ status: 'stopped' })
  })

  return {
    play(url, playbackRate) {
      return new Promise((resolve) => {
        finish({ status: 'stopped' })
        finishCurrent = resolve
        element.src = url
        element.preservesPitch = true
        element.defaultPlaybackRate = playbackRate
        element.playbackRate = playbackRate
        element.play().catch((cause: unknown) => {
          if (finishCurrent !== resolve) return
          const isBlocked = cause instanceof DOMException && cause.name === 'NotAllowedError'
          finish({ status: 'failed', reason: isBlocked ? 'blocked' : 'failed' })
        })
      })
    },
    stop() {
      if (!finishCurrent) return
      element.pause()
      finish({ status: 'stopped' })
    },
  }
}
