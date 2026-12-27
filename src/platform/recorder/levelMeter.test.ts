import { expect, test } from 'vitest'
import { windowSize } from './levelMeter'

test.each([48_000, 44_100, 24_000, 16_000, 8_000])('micro %i Hz: nghe hơn nửa nhịp, nhưng không quá một nhịp', (sampleRate) => {
  const ms = (windowSize(sampleRate) / sampleRate) * 1000
  expect(ms).toBeGreaterThan(50)
  expect(ms).toBeLessThanOrEqual(100)
})
