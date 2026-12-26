import { expect, test } from 'vitest'
import { matchesSearch } from './search'

const fields = ['Đắt quá!', 'Tài guì le!', '太贵了！']
test.each(['đắt', 'dat qua', 'taigui', 'Tai Gui', '贵', ''])('tìm thấy khi gõ "%s"', (query) => {
  expect(matchesSearch(query, fields)).toBe(true)
})
test('không khớp thì không ra', () => expect(matchesSearch('tạm biệt', fields)).toBe(false))
