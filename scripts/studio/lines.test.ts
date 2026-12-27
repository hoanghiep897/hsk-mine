import { expect, test } from 'vitest'
import { readStudioLines, spokenPinyin, studioLines } from './lines'

test('thay đúng âm có biến điệu, giữ dấu câu và chữ viết liền', () => {
  expect(spokenPinyin('Nǐ hǎo!', [{ index: 0, spoken: 'Ní' }])).toBe('Ní hǎo!')
  expect(spokenPinyin('Wǒ yǒu yī jiàn xíngli.', [{ index: 0, spoken: 'Wó' }, { index: 2, spoken: 'yí' }])).toBe('Wó yǒu yí jiàn xíngli.')
  expect(spokenPinyin('Zàijiàn!', [])).toBeNull()
})

test('lấy nghĩa, cách đọc và trạng thái chờ từ nội dung, kể cả khi nằm sâu', () => {
  const audio = { normal: null, slow: null }
  const content = { phrases: [{ hanzi: '你好', pinyin: 'nǐ hǎo', meaning: 'Xin chào', audio, sandhi: [{ index: 0, spoken: 'ní' }], review: { status: 'can-kiem-tra', reason: 'x' } }] }
  const recordings = [{ file: 'a', hanzi: '你好！', pinyin: 'Nǐ hǎo!' }, { file: 'b', hanzi: '再见！', pinyin: 'Zàijiàn!' }]
  expect(studioLines(recordings, [content])).toEqual([
    { ...recordings[0], meaning: 'Xin chào', spoken: 'Ní hǎo!', needsCheck: true },
    { ...recordings[1], meaning: '', spoken: null, needsCheck: false },
  ])
})

test('chỉ chưa chắc âm Hán Việt thì vẫn thu được', () => {
  const review = { status: 'can-kiem-tra', reason: 'Âm Hán Việt chưa thống nhất. Câu tiếng Trung thì chắc chắn.' }
  const recording = { file: 'a', hanzi: '您好！', pinyin: 'Nín hǎo!' }
  expect(studioLines([recording], [{ ...recording, audio: {}, review }])[0].needsCheck).toBe(false)
})

test('trên nội dung thật, câu nào cũng có nghĩa và câu có biến điệu thì có cách đọc thật', () => {
  const lines = readStudioLines('content')
  expect(lines.filter(({ meaning }) => meaning === '')).toEqual([])
  expect(lines.find(({ file }) => file === 'l01/ban-khoe-khong')?.spoken).toBe('Ní hǎo ma?')
  expect(lines.find(({ file }) => file === 'l03/tong-cong')?.spoken).toBe('Yígòng yìbǎi kuài.')
})
