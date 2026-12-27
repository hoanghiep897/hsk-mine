/** Giọng giả để kiểm thử: sóng có nhiều họa âm như giọng người, cao độ đi qua các mốc (Hz) cách đều nhau. */
export function fakeVoice(hertz: readonly number[], { seconds = 0.5, sampleRate = 16_000, silence = 0.2 } = {}): Float32Array {
  const [length, quiet] = [Math.round(seconds * sampleRate), Math.round(silence * sampleRate)]
  const pitchAt = (share: number) => {
    const at = share * (hertz.length - 1)
    const from = Math.min(Math.floor(at), hertz.length - 2)
    return hertz[from] + (hertz[from + 1] - hertz[from]) * (at - from)
  }
  const samples = new Float32Array(length + 2 * quiet)
  let phase = 0
  for (let i = 0; i < length; i++) {
    phase += (2 * Math.PI * pitchAt(i / length)) / sampleRate
    samples[quiet + i] = 0.2 * (Math.sin(phase) + 0.8 * Math.sin(2 * phase) + 0.6 * Math.sin(3 * phase) + 0.3 * Math.sin(5 * phase))
  }
  return samples
}
