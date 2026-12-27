import { expect, test } from 'vitest'
import { hasEveryWord, searchRank } from './search'

const fields = ['Đắt quá!', 'Tài guì le!', '太贵了！']
test.each(['đắt', 'dat qua', 'taigui', 'Tai Gui', '贵', ''])('tìm thấy khi gõ "%s"', (query) => {
  expect(searchRank(query, fields)).toBeGreaterThan(0)
})
test('không khớp thì không ra', () => expect(searchRank('tạm biệt', fields)).toBe(0))
test('gõ cách gọi khác vẫn ra', () => expect(searchRank('WC', ['Nhà vệ sinh ở đâu?'])).toBeGreaterThan(0))
test('đủ từ thì khớp, dù sai thứ tự', () => {
  expect(hasEveryWord('tiền bao nhiêu', 'Bao nhiêu tiền?')).toBe(true)
  expect(hasEveryWord('tiền mặt', 'Bao nhiêu tiền?')).toBe(false)
})

test('gõ có dấu thì phải đúng dấu, gõ không dấu thì trọn từ xếp trên giữa chữ', () => {
  expect(searchRank('đá', ['Có nước đá không?'])).toBeGreaterThan(0)
  expect(searchRank('đá', ['Tôi đã đặt phòng.'])).toBe(0)
  expect(searchRank('da', ['Tôi đã đặt phòng.'])).toBeGreaterThan(searchRank('da', ['Bạn đang ở đâu?']))
})
test('dấu đặt kiểu cũ hay kiểu mới đều được', () => {
  expect(searchRank('hoá đơn', ['Cho tôi xin hóa đơn.'])).toBe(searchRank('hóa đơn', ['Cho tôi xin hóa đơn.']))
})

test('gõ liền thì khớp từ đầu một từ, chữ Hán thì khớp ở đâu cũng được', () => {
  expect(searchRank('nihao', ['Nǐ hǎo!'])).toBe(1)
  expect(searchRank('xuezhongwen', ['Nǐ wèishénme xué Zhōngwén?'])).toBe(1)
  expect(searchRank('atm', ['Hôm nay anh ấy rất mệt.'])).toBe(0)
  expect(searchRank('地铁', ['请问，地铁站在哪里？'])).toBeGreaterThan(0)
})

test('gõ v thay ü, hoặc ghi thanh bằng số, thì vẫn tìm ra', () => {
  expect(searchRank('nver', ["Zhè shì wǒ de nǚ'ér."])).toBeGreaterThan(0)
  expect(searchRank('lvse', ['Wǒ yào lǜsè de.'])).toBeGreaterThan(0)
  expect(searchRank('ni3 hao3', ['Nǐ hǎo!'])).toBe(searchRank('ni hao', ['Nǐ hǎo!']))
  expect(searchRank('vé', ['Tôi muốn mua một vé.'])).toBeGreaterThan(0)
})

test('chữ Hán nằm trong câu hay đứng riêng thì ngang nhau', () => {
  expect(searchRank('谢谢', ['谢谢你！'])).toBe(searchRank('谢谢', ['不要了，谢谢。']))
})
