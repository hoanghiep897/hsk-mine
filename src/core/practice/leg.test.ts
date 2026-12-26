import { describe, expect, test } from 'vitest'
import { findEpisode, lessons, toneSets } from '../content/loadContent'
import { toneOf } from '../content/pinyin'
import { validateEpisode } from '../content/validate'
import { buildLeg, legPhrases, retryStep, wordTiles } from './leg'

const first = lessons[0]
const story = findEpisode(first.id)
const build = (index: number, known = first.phrases.slice(0, 0)) =>
  buildLeg({ lesson: first, leg: story.legs[index], known, toneSets })

describe('wordTiles', () => {
  test('ghép âm tiết thành từ, viết thường, bỏ dấu câu', () => {
    expect(wordTiles('Nǐ jiào shénme míngzi?')).toEqual(['nǐ', 'jiào', 'shénme', 'míngzi'])
  })
})

describe('buildLeg', () => {
  test('màn mở đầu xong là được đoán ngay, không phải đọc lý thuyết trước', () => {
    expect(build(0).slice(0, 2).map((step) => step.kind)).toEqual(['mo-dau', 'doan'])
  })

  test('câu nào cũng được đoán, nói theo rồi nghe lại', () => {
    const steps = build(2)
    for (const phrase of legPhrases(first, story.legs[2])) {
      const kinds = steps.flatMap((step) => ('phrase' in step && step.phrase === phrase ? [step.kind] : []))
      expect(kinds.slice(0, 3)).toEqual(['doan', 'noi', 'nghe'])
    }
  })

  test('dạy đủ mẹo của chặng ở mọi bài', () => {
    for (const lesson of lessons) {
      for (const leg of findEpisode(lesson.id).legs) {
        const steps = buildLeg({ lesson, leg, known: [], toneSets })
        const cards = steps.flatMap((step) => (step.kind === 'meo' ? [step.card] : []))
        expect(cards).toEqual(leg.tips.map((index) => lesson.intro[index]))
      }
    }
  })

  test('đáp án luôn có câu đúng, không có hai nghĩa trùng nhau', () => {
    for (const step of build(1, first.phrases.slice(0, 3))) {
      if (step.kind !== 'nghe' && step.kind !== 'doan') continue
      expect(step.options).toContain(step.phrase)
      expect(new Set(step.options.map((option) => option.meaning)).size).toBe(step.options.length)
    }
  })

  test('chỉ hỏi thanh đã dạy', () => {
    const tones = (index: number) =>
      build(index).flatMap((step) => (step.kind === 'thanh' ? step.options.map((option) => toneOf(option.pinyin)) : []))
    expect(new Set(tones(0))).toEqual(new Set([1, 2]))
    expect(new Set(tones(1))).toEqual(new Set([1, 2, 3, 4]))
  })

  test('khởi động bằng câu cũ khi đã có câu cũ', () => {
    const known = first.phrases.slice(0, 3)
    const warmUps = build(1, known).slice(1, 3)
    expect(warmUps.every((step) => step.kind === 'nghe' && step.isWarmUp && known.includes(step.phrase))).toBe(true)
  })

  test('nối cặp luôn đủ 4 cặp khi có câu cũ', () => {
    const match = build(1, first.phrases.slice(0, 3)).find((step) => step.kind === 'ghep')
    expect(match?.kind === 'ghep' && match.phrases.length).toBe(4)
  })
})

describe('xếp từ', () => {
  test('các ô luôn bị xáo khác thứ tự đúng', () => {
    // random cố định nghĩa là shuffle giữ nguyên thứ tự.
    const steps = buildLeg({ lesson: first, leg: story.legs[2], known: [], toneSets, random: () => 0 })
    const order = steps.flatMap((step) => (step.kind === 'xep' ? [step] : []))
    expect(order.length).toBeGreaterThan(0)
    for (const step of order) {
      expect(step.tiles).not.toEqual(step.answer)
      expect(step.tiles.toSorted()).toEqual(step.answer.toSorted())
      expect(retryStep(step, () => 0)).toMatchObject({ kind: 'xep', answer: step.answer })
    }
  })
  test('bước nói không cần làm lại', () => {
    expect(retryStep({ kind: 'noi', phrase: first.phrases[0], mode: 'theo' })).toBeNull()
  })
})

describe('validateEpisode', () => {
  test('cốt truyện của mọi bài đều hợp lệ', () => {
    expect(lessons.flatMap((lesson) => validateEpisode(lesson, findEpisode(lesson.id)))).toEqual([])
  })
  test('báo khi thiếu truyện, thiếu câu hoặc trùng câu', () => {
    expect(validateEpisode(first, undefined)[0].message).toContain('chưa có cốt truyện')
    const legs = [story.legs[0], story.legs[0], story.legs[2]]
    const messages = validateEpisode(first, { ...story, legs }).map((issue) => issue.message).join('\n')
    expect(messages).toContain('chưa thuộc chặng nào')
    expect(messages).toContain('nằm ở hai chặng')
  })
})
