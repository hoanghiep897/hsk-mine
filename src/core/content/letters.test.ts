import { expect, test } from 'vitest'
import { rulesIn } from './letters'
import { lessons, letterRules } from './loadContent'

const found = (pinyin: string) => rulesIn(pinyin, letterRules).map(({ id }) => id)

test('nhận ra chữ dễ đọc sai trong câu', () => {
  expect(found('qù')).toEqual(['u-uy', 'q'])
  expect(found('chī')).toEqual(['i-u', 'ch'])
  expect(found('cài')).toEqual(['c'])
  expect(found('Xièxie!')).toEqual(['x'])
})

test('chữ viết giống mà đọc khác thì không báo nhầm', () => {
  // i sau q đọc là i, u sau zh đọc là u, e trong ie và ye vẫn là ê.
  expect(found('qī')).not.toContain('i-u')
  expect(found('zhù')).not.toContain('u-uy')
  expect(found('yě')).not.toContain('e')
  expect(found('xiè')).not.toContain('e')
  expect(found('yǒu')).not.toContain('u-uy')
})

test('chữ nào trong bảng cũng gặp trong các bài học', () => {
  const used = new Set(lessons.flatMap(({ phrases }) => phrases).flatMap(({ pinyin }) => found(pinyin)))
  expect(letterRules.filter(({ id }) => !used.has(id))).toEqual([])
})
