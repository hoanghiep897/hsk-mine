import type { AudioProvider, Clip, FilePlayer, SpeechEngine, Speed } from './types'

const SLOW_PLAYBACK_RATE = 0.7

/** Chưa có bản chậm riêng thì phát bản thường ở tốc độ thấp. */
function pickFile({ audio }: Clip, speed: Speed, pace: number): { path: string; rate: number } | null {
  if (speed === 'slow' && audio.slow) return { path: audio.slow, rate: 1 }
  if (!audio.normal) return null
  return { path: audio.normal, rate: speed === 'slow' ? SLOW_PLAYBACK_RATE : pace }
}

/** Ưu tiên file có sẵn. Không có file, hoặc file hỏng, thì dùng giọng zh-CN của máy. */
export function createAudioProvider(files: FilePlayer, speech: SpeechEngine, baseUrl: string): AudioProvider {
  const stop = () => {
    files.stop()
    speech.stop()
  }
  return {
    stop,
    playUrl(url) {
      stop()
      return files.play(url, 1)
    },
    playMeaning(text) {
      stop()
      return speech.speakVietnamese(text)
    },
    async play(clip, speed, pace = 1) {
      stop()
      const file = pickFile(clip, speed, pace)
      if (file) {
        const result = await files.play(`${baseUrl}${file.path}`, file.rate)
        const canFallBack = result.status === 'failed' && result.reason !== 'blocked'
        if (!canFallBack) return result
        console.warn(`Không phát được ${file.path}, chuyển sang giọng máy.`)
      }
      return speech.speak(clip.hanzi, speed, { pitch: clip.pitch, pace })
    },
  }
}
