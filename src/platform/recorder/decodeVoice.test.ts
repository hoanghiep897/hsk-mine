import { afterEach, expect, test, vi } from 'vitest'
import { createVoiceDecoder, VOICE_SAMPLE_RATE } from './decodeVoice'

afterEach(() => vi.unstubAllGlobals())

const recording = new Blob(['x'])

test('đổi bản ghi thành sóng âm 16 kHz', async () => {
  const samples = new Float32Array([0.1, 0.2])
  const create = vi.fn()
  vi.stubGlobal('OfflineAudioContext', class {
    constructor(...args: number[]) { create(...args) }
    decodeAudioData = () => Promise.resolve({ getChannelData: () => samples })
  })
  expect(await createVoiceDecoder().decode(recording)).toBe(samples)
  expect(create).toHaveBeenCalledWith(1, 1, VOICE_SAMPLE_RATE)
})

test('máy không đo được hoặc bản ghi hỏng thì trả về null, không làm hỏng phần ghi âm', async () => {
  vi.stubGlobal('OfflineAudioContext', undefined)
  expect(await createVoiceDecoder().decode(recording)).toBeNull()
  vi.spyOn(console, 'warn').mockImplementation(() => undefined)
  vi.stubGlobal('OfflineAudioContext', class {
    decodeAudioData = () => Promise.reject(new Error('hỏng'))
  })
  expect(await createVoiceDecoder().decode(recording)).toBeNull()
})
