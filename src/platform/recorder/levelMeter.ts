const TICK_MS = 100

/**
 * Số mẫu đo mỗi nhịp: lũy thừa của 2 lớn nhất còn nằm trong một nhịp. Mặc định của trình duyệt chưa bằng nửa nhịp,
 * nên hay bỏ sót một âm đọc nhanh. Dài hơn một nhịp thì một tiếng chạm máy lại bị tính hai lần.
 */
export const windowSize = (sampleRate: number) => 2 ** Math.floor(Math.log2((sampleRate * TICK_MS) / 1000))

export type LevelMeter = { stop(): void }

/** Độ to trung bình của một nhịp, từ 0 tới 1. */
function loudnessOf(samples: Float32Array): number {
  return Math.sqrt(samples.reduce((sum, sample) => sum + sample * sample, 0) / samples.length)
}

/** Đo độ to của micro. null khi máy không đo được: vẫn ghi âm bình thường, chỉ là phải tự bấm dừng. */
export function createLevelMeter(stream: MediaStream, onLevel: (level: number, elapsedMs: number) => void): LevelMeter | null {
  if (typeof AudioContext === 'undefined') return null
  try {
    const context = new AudioContext()
    const analyser = context.createAnalyser()
    analyser.fftSize = windowSize(context.sampleRate)
    context.createMediaStreamSource(stream).connect(analyser)
    if (context.state !== 'running') void context.resume().catch((cause: unknown) => console.warn('Không đo được độ to', cause))
    const samples = new Float32Array(analyser.fftSize)
    const timer = setInterval(() => {
      if (context.state !== 'running') return
      analyser.getFloatTimeDomainData(samples)
      onLevel(loudnessOf(samples), TICK_MS)
    }, TICK_MS)
    return {
      stop() {
        clearInterval(timer)
        void context.close().catch((cause: unknown) => console.warn('Không đóng được phần đo độ to', cause))
      },
    }
  } catch (cause) {
    console.warn('Không đo được độ to của micro', cause)
    return null
  }
}
