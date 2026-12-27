/** Nhỏ hơn mức này là im lặng, kể cả khi phòng rất yên. */
const MIN_SPEECH_LEVEL = 0.015
/** Tiếng nói phải to gấp chừng này lần tiếng ồn nền. */
const NOISE_RATIO = 2.5
/** Tiếng ồn nền tăng dần thì mức nền cũng theo lên, nhưng chậm, để một câu dài không bị coi là nền. */
const NOISE_RISE = 1.01
/** Đoán trước tiếng ồn nền, để ai nói luôn từ nhịp đầu cũng được nhận ra. */
const FIRST_NOISE = 0.03
/** Phải nghe đủ lâu mới tính là đã nói, để tiếng chạm máy không làm dừng sớm. */
const MIN_SPEECH_MS = 200
/** Người mới học hay ngập ngừng giữa câu, nên chờ im lặng khá lâu rồi mới dừng. */
export const SILENCE_MS = 1600

type State = { noise: number; speechMs: number; silenceMs: number }

/** Nhận độ to theo từng nhịp, báo true khi người học đã nói rồi im hẳn. */
export function createSpeechEndDetector(): (level: number, elapsedMs: number) => boolean {
  let state: State = { noise: FIRST_NOISE, speechMs: 0, silenceMs: 0 }
  return (level, elapsedMs) => {
    const noise = Math.min(state.noise * NOISE_RISE, level)
    const isLoud = level > Math.max(MIN_SPEECH_LEVEL, noise * NOISE_RATIO)
    state = {
      noise,
      speechMs: state.speechMs + (isLoud ? elapsedMs : 0),
      silenceMs: isLoud ? 0 : state.silenceMs + elapsedMs,
    }
    return state.speechMs >= MIN_SPEECH_MS && state.silenceMs >= SILENCE_MS
  }
}
