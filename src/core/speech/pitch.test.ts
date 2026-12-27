import { expect, test } from 'vitest'
import { pitchCurve } from './pitch'
import { fakeVoice } from './testVoice'
import { toneShape } from './toneShape'

const RATE = 16_000
const hertzOf = (semitone: number) => 2 ** (semitone / 12)
const shapeOf = (hertz: readonly number[], tone: 1 | 2 | 3 | 4) => toneShape(pitchCurve(fakeVoice(hertz), RATE), tone)

test.each([90, 140, 220, 350])('đo đúng cao độ %i Hz, không nhầm quãng tám', (hertz) => {
  const curve = pitchCurve(fakeVoice([hertz, hertz]), RATE)
  expect(curve.length).toBeGreaterThan(30)
  for (const { semitone } of curve) expect(Math.abs(hertzOf(semitone) - hertz) / hertz).toBeLessThan(0.02)
})

test('im lặng, tiếng ồn hoặc âm quá ngắn thì không vẽ gì', () => {
  // Bộ sinh số giả ngẫu nhiên có hạt giống, để lần chạy nào cũng ra cùng một tiếng ồn.
  let seed = 7
  const noise = Float32Array.from({ length: RATE }, () => (seed = (seed * 16_807) % 2_147_483_647) / 2_147_483_647 - 0.5)
  expect(pitchCurve(new Float32Array(RATE), RATE)).toEqual([])
  expect(pitchCurve(noise, RATE)).toEqual([])
  expect(pitchCurve(fakeVoice([200, 200], { seconds: 0.05 }), RATE)).toEqual([])
  expect(pitchCurve(new Float32Array(10), RATE)).toEqual([])
  expect(toneShape([], 1)).toBeNull()
})

test('nhận ra hướng đi của bốn thanh, giọng nam cũng như giọng nữ', () => {
  for (const voice of [1, 2]) {
    const speak = (hertz: readonly number[], tone: 1 | 2 | 3 | 4) => shapeOf(hertz.map((value) => value * voice), tone)
    expect(speak([150, 150], 1)).toEqual({ move: 'bang', isExpected: true })
    expect(speak([110, 112, 160], 2)).toEqual({ move: 'len', isExpected: true })
    expect(speak([110, 88, 88, 120], 3)).toEqual({ move: 'trung', isExpected: true })
    expect(speak([170, 100], 4)).toEqual({ move: 'xuong', isExpected: true })
  }
})

test('nói lệch hướng thì biết, thanh 3 chỉ xuống cũng được', () => {
  expect(shapeOf([170, 100], 1)).toEqual({ move: 'xuong', isExpected: false })
  expect(shapeOf([150, 150], 4)).toEqual({ move: 'bang', isExpected: false })
  expect(shapeOf([110, 88, 88, 120], 2)).toEqual({ move: 'trung', isExpected: false })
  expect(shapeOf([115, 85], 3)).toEqual({ move: 'xuong', isExpected: true })
})
