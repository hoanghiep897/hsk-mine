import { expect, test } from 'vitest'
import { milestones, newlyReached, visibleMilestones, nearestMilestone } from './milestones'
import { longestStreak } from './progress'

const none = { learned: 0, days: [], episodes: 0, bestSprint: 0, endings: 0, now: new Date(2026, 2, 5, 12) }

test('chuỗi dài nhất vẫn được giữ sau khi nghỉ, kể cả qua tháng', () => {
  expect(longestStreak(['2026-02-27', '2026-02-28', '2026-03-01', '2026-03-05'])).toBe(3)
  expect(longestStreak(['2026-03-05', '2026-03-04'])).toBe(2)
  expect(longestStreak([])).toBe(0)
})

test('đánh dấu mốc đã đạt và gợi ý mốc gần nhất', () => {
  const items = milestones({ ...none, learned: 28, episodes: 2 })
  expect(items.filter((item) => item.isReached).map((item) => item.id)).toEqual(['cau-10', 'tap-1'])
  expect(nearestMilestone(items)).toMatchObject({ id: 'cau-30', value: 28 })
})

test('báo mốc vừa đạt, nhưng im lặng khi vừa nhập file sao lưu', () => {
  const before = milestones(none)
  expect(newlyReached(before, milestones({ ...none, learned: 10 }))?.id).toBe('cau-10')
  expect(newlyReached(before, before)).toBeUndefined()
  expect(newlyReached(before, milestones({ ...none, learned: 120 }))).toBeUndefined()
})

test('mỗi loại chỉ hiện mốc đã đạt và một mốc kế tiếp', () => {
  const ids = visibleMilestones(milestones({ ...none, learned: 35 })).map((item) => item.id)
  expect(ids).toEqual(['cau-10', 'cau-30', 'cau-60', 'ngay-3', 'tap-1', 'thu-thach-10', 'ket-cuc-1'])
})

test('gặp kết cục đầu tiên thì có mốc', () => {
  expect(newlyReached(milestones(none), milestones({ ...none, endings: 1 }))?.title).toBe('Xoay xở xong một chuyện')
})

test('còn mốc chưa bắt đầu thì vẫn gợi ý, không báo đã đạt hết', () => {
  const days = Array.from({ length: 28 }, (_, index) => `2026-01-${String(index + 1).padStart(2, '0')}`)
  expect(nearestMilestone(milestones({ ...none, learned: 240, episodes: 24, days }))?.id).toBe('ket-cuc-1')
})

test('người mới chưa có mốc nào để gợi ý', () => {
  expect(nearestMilestone(milestones(none))).toBeUndefined()
})

test('đứt chuỗi rồi thì mốc ngày liền kế tiếp đếm lại từ chuỗi hiện tại, mốc đã đạt vẫn giữ', () => {
  const days = ['2026-02-01', '2026-02-02', '2026-02-03', '2026-02-04', '2026-03-05']
  const items = milestones({ ...none, days })
  expect(items.find((item) => item.id === 'ngay-3')?.isReached).toBe(true)
  expect(items.find((item) => item.id === 'ngay-7')).toMatchObject({ value: 1, isReached: false })
})
