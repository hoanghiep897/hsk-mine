import { expect, test } from 'vitest'
import { speakingTime } from './shadow'

test('câu ngắn vẫn có ít nhất hai giây để nói', () => {
  expect(speakingTime(0)).toBe(2_000)
})

test('câu dài thì được nói lâu hơn lúc nghe', () => {
  expect(speakingTime(3_000)).toBe(5_100)
})
