export type Effect = 'dung' | 'sai' | 'xong' | 'chuong'

export interface SoundEffects {
  play(effect: Effect): void
}

type Note = { hertz: number; at: number; length: number }

/** Các nốt ngắn tạo ngay trên máy, không cần file âm thanh. */
const TUNES: Readonly<Record<Effect, readonly Note[]>> = {
  dung: [
    { hertz: 659, at: 0, length: 0.1 },
    { hertz: 988, at: 0.09, length: 0.18 },
  ],
  sai: [
    { hertz: 247, at: 0, length: 0.14 },
    { hertz: 208, at: 0.12, length: 0.2 },
  ],
  xong: [
    { hertz: 523, at: 0, length: 0.14 },
    { hertz: 659, at: 0.13, length: 0.14 },
    { hertz: 784, at: 0.26, length: 0.14 },
    { hertz: 1047, at: 0.39, length: 0.4 },
  ],
  chuong: [
    { hertz: 784, at: 0, length: 0.18 },
    { hertz: 988, at: 0.16, length: 0.18 },
    { hertz: 784, at: 0.32, length: 0.18 },
    { hertz: 988, at: 0.48, length: 0.36 },
  ],
}
/** Nhỏ hơn giọng đọc để không lấn át câu tiếng Trung. */
const VOLUME = 0.12

function playNote(context: AudioContext, { hertz, at, length }: Note) {
  const start = context.currentTime + at
  const oscillator = context.createOscillator()
  const gain = context.createGain()
  oscillator.type = 'triangle'
  oscillator.frequency.value = hertz
  gain.gain.setValueAtTime(0, start)
  gain.gain.linearRampToValueAtTime(VOLUME, start + 0.015)
  gain.gain.exponentialRampToValueAtTime(0.001, start + length)
  oscillator.connect(gain).connect(context.destination)
  oscillator.start(start)
  oscillator.stop(start + length)
}

/** Âm báo chỉ để vui: máy không phát được thì vẫn học bình thường. */
export function createSoundEffects(): SoundEffects {
  const state: { context: AudioContext | null } = { context: null }
  return {
    play(effect) {
      if (typeof AudioContext === 'undefined') return
      try {
        state.context ??= new AudioContext()
        const { context } = state
        // iPhone dùng trạng thái riêng 'interrupted' sau cuộc gọi, nên không chỉ xét 'suspended'.
        if (context.state !== 'running') void context.resume().catch((cause: unknown) => console.warn('Không bật được âm báo', cause))
        TUNES[effect].forEach((note) => playNote(context, note))
      } catch (cause) {
        console.warn('Không phát được âm báo', cause)
      }
    },
  }
}
