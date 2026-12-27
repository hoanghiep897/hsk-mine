import { expect, test } from 'vitest'
import recordings from '../../../content/recordings.json'
import { lessons, letterRules, messages, overheard, pairSets, toneSets } from './loadContent'
import { linkRecordings, missingFiles, recordingKey, unknownFiles } from './recordings'

const NO_AUDIO = { normal: null, slow: null }
const LIST = [
  { file: 'l01/xin-chao', hanzi: '你好！', pinyin: 'Nǐ hǎo!' },
  { file: 'l01/tam-biet', hanzi: '再见！', pinyin: 'Zàijiàn!' },
]
const hello = { hanzi: '你好！', pinyin: 'Nǐ hǎo!', audio: NO_AUDIO }

test('gắn một file vào mọi câu giống nhau, không sửa dữ liệu gốc', () => {
  const content = Object.freeze({ phrases: [hello], intro: [{ examples: [hello] }] })
  const audio = { normal: 'audio/l01/xin-chao.mp3', slow: 'audio/l01/xin-chao-cham.m4a' }
  const linked = linkRecordings(content, LIST, new Set(['l01/xin-chao.mp3', 'l01/xin-chao-cham.m4a']))
  expect(linked).toEqual({ phrases: [{ ...hello, audio }], intro: [{ examples: [{ ...hello, audio }] }] })
  expect(hello.audio).toBe(NO_AUDIO)
})

test('xóa file thì câu quay về giọng máy', () => {
  const old = { ...hello, audio: { normal: 'audio/l01/xin-chao.mp3', slow: null } }
  expect(linkRecordings([old], LIST, new Set())).toEqual([hello])
})

test('báo file sai tên và file còn thiếu', () => {
  const found = new Set(['l01/xin-chao.mp3', 'l01/xinchao.mp3'])
  expect(unknownFiles(LIST, found)).toEqual(['l01/xinchao.mp3'])
  expect(missingFiles(LIST, found)).toEqual(['l01/tam-biet'])
})

test('mọi câu trong app đều có tên trong bảng thu âm', () => {
  const keys = new Set(recordings.map(({ hanzi, pinyin }) => recordingKey(hanzi, pinyin)))
  const spoken = [
    ...lessons.flatMap((lesson) => [...lesson.phrases, ...lesson.dialogue.lines, ...lesson.intro.flatMap((card) => card.examples)]),
    ...[...overheard, ...messages].flatMap((item) => item.lines),
    ...letterRules.flatMap((rule) => rule.examples),
    ...[...toneSets, ...pairSets].flatMap((set) => set.sounds),
  ]
  expect(spoken.filter(({ hanzi, pinyin }) => !keys.has(recordingKey(hanzi, pinyin)))).toEqual([])
  expect(new Set(recordings.map(({ file }) => file)).size).toBe(recordings.length)
  // Không bắt thu một câu hai lần.
  expect(keys.size).toBe(recordings.length)
})
