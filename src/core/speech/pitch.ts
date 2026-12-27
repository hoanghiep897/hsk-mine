/** Cao độ của giọng tại một thời điểm. Đơn vị là nửa cung, tính từ 1 Hz, để giọng nam và nữ so được với nhau. */
export type PitchPoint = { time: number; semitone: number }

/** Giọng người lớn nằm trong khoảng này. */
const MIN_HZ = 65
const MAX_HZ = 480
const WINDOW_SECONDS = 0.04
const HOP_SECONDS = 0.01
/** Độ lặp lại của sóng âm, 1 là lặp y hệt. Dưới mức này là tiếng gió, tiếng bật hơi hoặc ồn. */
const MIN_CLARITY = 0.6
/** Nhỏ hơn mức này so với lúc to nhất thì coi như chưa nói hoặc đã nói xong. */
const MIN_LOUDNESS = 0.12
/** Đỉnh đầu tiên cao gần bằng đỉnh cao nhất thì lấy nó, để không nhầm xuống một quãng tám. */
const FIRST_PEAK_SHARE = 0.9
/** Đứt quãng ngắn hơn chừng này vẫn là cùng một âm. */
const MAX_GAP_SECONDS = 0.05
/** Hai điểm liền nhau nhảy quá mức này là máy đo nhầm, giọng người không nhảy nhanh vậy. */
const MAX_JUMP = 5
const MIN_POINTS = 8
const SMOOTH_RADIUS = 2

/** Trung bình trượt dài 1 ms, dập bớt cộng hưởng miệng (nhất là âm "a") để lộ nhịp rung của dây thanh. */
const SMOOTH_SECONDS = 0.001

function lowPass(samples: Float32Array, sampleRate: number): Float32Array {
  const size = Math.max(1, Math.round(SMOOTH_SECONDS * sampleRate))
  const result = new Float32Array(Math.max(0, samples.length - size))
  let sum = 0
  for (let i = 0; i < samples.length; i++) {
    sum += samples[i]
    if (i < size) continue
    sum -= samples[i - size]
    result[i - size] = sum / size
  }
  return result
}

const toSemitone = (hz: number) => 12 * Math.log2(hz)

function loudnessAt(samples: Float32Array, start: number, size: number): number {
  let sum = 0
  for (let i = start; i < start + size; i++) sum += samples[i] * samples[i]
  return Math.sqrt(sum / size)
}

/** Tự tương quan chuẩn hóa: sóng dịch đi một chu kỳ thì trùng với chính nó. */
function correlations(samples: Float32Array, start: number, size: number, maxLag: number): number[] {
  return Array.from({ length: maxLag + 1 }, (_, lag) => {
    let product = 0
    let energy = 0
    for (let i = start; i < start + size; i++) {
      const [a, b] = [samples[i], samples[i + lag]]
      product += a * b
      energy += a * a + b * b
    }
    return energy === 0 ? 0 : (2 * product) / energy
  })
}

/** Cao độ của một khung ngắn, null nếu khung đó không có thanh điệu. */
function frequencyAt(samples: Float32Array, start: number, size: number, sampleRate: number): number | null {
  const minLag = Math.floor(sampleRate / MAX_HZ)
  const values = correlations(samples, start, size, Math.ceil(sampleRate / MIN_HZ))
  const peaks = values.flatMap((value, lag) =>
    lag > minLag && lag < values.length - 1 && value > values[lag - 1] && value >= values[lag + 1] ? [lag] : [],
  )
  const best = Math.max(0, ...peaks.map((lag) => values[lag]))
  if (best < MIN_CLARITY) return null
  const lag = peaks.find((peak) => values[peak] >= best * FIRST_PEAK_SHARE)
  if (lag === undefined) return null
  // Đỉnh thật nằm giữa hai mẫu, nên khớp một parabol qua ba điểm.
  const [before, peak, after] = [values[lag - 1], values[lag], values[lag + 1]]
  const shift = (before - after) / (2 * (before - 2 * peak + after))
  return sampleRate / (lag + shift)
}

/** Đoạn liền mạch dài nhất, bỏ các điểm rời rạc do tiếng ồn. */
function longestRun(points: readonly PitchPoint[]): PitchPoint[] {
  const runs = points.reduce<PitchPoint[][]>((all, point) => {
    const run = all.at(-1)
    const last = run?.at(-1)
    const isSameRun = last && point.time - last.time <= MAX_GAP_SECONDS && Math.abs(point.semitone - last.semitone) <= MAX_JUMP
    if (!run || !isSameRun) return [...all, [point]]
    return [...all.slice(0, -1), [...run, point]]
  }, [])
  return runs.toSorted((a, b) => b.length - a.length)[0] ?? []
}

const median = (values: readonly number[]) => values.toSorted((a, b) => a - b)[Math.floor(values.length / 2)]

/** Đường cao thấp của một âm. Rỗng khi không nghe rõ tiếng nói. */
export function pitchCurve(recorded: Float32Array, sampleRate: number): PitchPoint[] {
  const samples = lowPass(recorded, sampleRate)
  const size = Math.round(WINDOW_SECONDS * sampleRate)
  const hop = Math.round(HOP_SECONDS * sampleRate)
  const reach = size + Math.ceil(sampleRate / MIN_HZ) + 1
  const starts = Array.from({ length: Math.max(0, Math.floor((samples.length - reach) / hop)) }, (_, index) => index * hop)
  const loudness = starts.map((start) => loudnessAt(samples, start, size))
  const loudest = Math.max(0, ...loudness)
  const points = starts.flatMap((start, index): PitchPoint[] => {
    if (loudest === 0 || loudness[index] < loudest * MIN_LOUDNESS) return []
    const hz = frequencyAt(samples, start, size, sampleRate)
    return hz === null ? [] : [{ time: start / sampleRate, semitone: toSemitone(hz) }]
  })
  const run = longestRun(points)
  if (run.length < MIN_POINTS) return []
  return run.map(({ time }, index) => ({
    time,
    semitone: median(run.slice(Math.max(0, index - SMOOTH_RADIUS), index + SMOOTH_RADIUS + 1).map((point) => point.semitone)),
  }))
}
