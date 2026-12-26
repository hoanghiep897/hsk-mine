import { expect, test } from 'vitest'
import { hasEveryWord, matchesSearch } from './search'

const fields = ['Đắt quá!', 'Tài guì le!', '太贵了！']
test.each(['đắt', 'dat qua', 'taigui', 'Tai Gui', '贵', ''])('tìm thấy khi gõ "%s"', (query) => {
  expect(matchesSearch(query, fields)).toBe(true)
})
test('không khớp thì không ra', () => expect(matchesSearch('tạm biệt', fields)).toBe(false))
test('gõ cách gọi khác vẫn ra', () => expect(matchesSearch('WC', ['Nhà vệ sinh ở đâu?'])).toBe(true))
test('đủ từ thì khớp, dù sai thứ tự', () => {
  expect(hasEveryWord('tiền bao nhiêu', 'Bao nhiêu tiền?')).toBe(true)
  expect(hasEveryWord('tiền mặt', 'Bao nhiêu tiền?')).toBe(false)
})
