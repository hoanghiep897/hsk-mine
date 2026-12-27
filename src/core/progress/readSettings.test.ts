import { expect, test } from 'vitest'
import { DEFAULT_SETTINGS, readSettings } from './backup'

const SAVED = { ...DEFAULT_SETTINGS, pinned: ['l01-xin-chao'], passedStages: ['nen-tang'], about: { ho: '阮' }, goal: '45' as const }

test('đọc nguyên vẹn khi mọi mục đều đúng', () => {
  expect(readSettings(SAVED)).toEqual(SAVED)
})

test('một mục hỏng thì chỉ mục đó về mặc định', () => {
  expect(readSettings({ ...SAVED, theme: 'tim', bestSprint: -1 })).toEqual(SAVED)
})

test('mục lạ của bản app mới hơn thì bỏ qua, không mất phần còn lại', () => {
  expect(readSettings({ ...SAVED, mucMoi: true })).toEqual(SAVED)
})

test('chưa có gì hoặc hỏng hẳn thì dùng mặc định', () => {
  expect(readSettings(undefined)).toEqual(DEFAULT_SETTINGS)
  expect(readSettings(null)).toEqual(DEFAULT_SETTINGS)
  expect(readSettings('hỏng')).toEqual(DEFAULT_SETTINGS)
})
