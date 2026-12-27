import { expect, test } from 'vitest'
import { aboutMe } from '../content/loadContent'
import { buildSpeech, hasAnswers, interviewItems } from './aboutMe'

const fixedCount = aboutMe.filter(({ ask }) => ask === null).length

test('chưa chọn gì thì chỉ có các câu ai cũng nói', () => {
  expect(buildSpeech(aboutMe, {})).toHaveLength(fixedCount)
  expect(hasAnswers(aboutMe, {})).toBe(false)
})

test('chọn họ và nghề thì ghép đúng câu, đúng thứ tự', () => {
  const speech = buildSpeech(aboutMe, { nghe: '老师', ho: '阮' })
  expect(speech.map(({ hanzi }) => hanzi)).toEqual(['大家好！', '我姓阮。', '我是越南人。', '我是老师。', '认识大家很高兴！'])
  expect(speech[1]).toMatchObject({ pinyin: 'Wǒ xìng Ruǎn.', meaning: 'Tôi họ Nguyễn.' })
  expect(speech[0].pinyin).toBe('Dàjiā hǎo!')
})

test('từ đã lưu không còn trong danh sách thì bỏ câu đó', () => {
  expect(buildSpeech(aboutMe, { ho: '没有' })).toHaveLength(fixedCount)
  expect(hasAnswers(aboutMe, { ho: '没有' })).toBe(false)
})

test('phỏng vấn chỉ hỏi điều đã có trong bài, đáp bằng đúng câu của mình', () => {
  const items = interviewItems(aboutMe, { ho: '阮', nghe: '老师' }, () => 0)
  expect(items.map(({ id }) => id).toSorted()).toEqual(['hoi-ho', 'hoi-nghe', 'hoi-nuoc'])
  expect(items.find(({ id }) => id === 'hoi-nghe')).toMatchObject({ question: { hanzi: '你做什么工作？' }, sentence: { hanzi: '我是老师。' } })
})

test('điều gì chọn được thì cũng có câu hỏi tiếng Trung', () => {
  expect(aboutMe.filter(({ ask, question }) => ask !== null && question === null)).toEqual([])
})
