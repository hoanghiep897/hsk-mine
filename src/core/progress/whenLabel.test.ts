import { expect, test } from 'vitest'
import { whenLabel } from './whenLabel'

const now = new Date(2026, 11, 31, 23, 30)

test('nói giờ hẹn theo ngày lịch, không theo số giờ trôi qua', () => {
  expect(whenLabel(new Date(2026, 11, 31, 23, 50), now)).toBe('hôm nay lúc 23:50')
  expect(whenLabel(new Date(2027, 0, 1, 7, 5), now)).toBe('ngày mai lúc 07:05')
  expect(whenLabel(new Date(2027, 0, 3, 0, 10), now)).toBe('3 ngày nữa')
})
