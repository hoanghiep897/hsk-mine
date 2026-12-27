import { expect, test } from 'vitest'
import { findPhrases, URGENT_IDS, nearPhrases } from './findPhrases'

const found = (query: string) => findPhrases(query).flatMap(({ entries }) => entries.map(({ id }) => id))

test.each([
  ['vé tàu', 'l17-mua-ve'],
  ['tiền bao nhiêu', 'l03-bao-nhieu-tien'],
  ['chụp hình', 'l18-chup-hinh'],
  ['sân ga', 'l17-ke-may'],
  ['nihao', 'l01-xin-chao'],
])('gõ "%s" thì thấy câu %s', (query, id) => expect(found(query)).toContain(id))

test('gõ tên bài thì ra cả bài, không câu nào hiện hai lần', () => {
  const ids = found('khách sạn')
  expect(ids).toContain('l09-dat-phong')
  expect(new Set(ids).size).toBe(ids.length)
})
test('gõ đúng chữ trong tên bài thì câu nói thẳng việc đó đứng trước cả bài', () => {
  expect(found('taxi')[0]).toBe('goi-giup-出租车')
  expect(found('taxi').length).toBeGreaterThan(5)
})
test('không có câu nào khớp thì để trống', () => expect(found('zzz')).toEqual([]))

test('có câu ghép khớp cả cụm thì vẫn hiện, sau câu của bài học', () => {
  const ids = found('vé tàu')
  expect(ids).toContain('tim-khong-thay-车票')
  expect(ids.indexOf('l17-mua-ve')).toBeLessThan(ids.indexOf('tim-khong-thay-车票'))
})

test.each([
  ['đá', /nước đá|đá bóng/],
  ['phở', /Phở/],
  ['vợ', /vợ/],
  ['tiền mặt', /tiền mặt/],
  ['cảnh sát', /cảnh sát/],
  ['đợi', /chờ/],
  ['atm', /rút tiền/],
  ['厕所', /vệ sinh/i],
  ['谢谢', /cảm ơn/i],
  ['4g', /sim/i],
  ['khăn giấy', /giấy ăn/],
  ['nhắc lại', /nói lại/],
  ['rẽ phải', /bên phải/],
  ['hút thuốc', /hút thuốc/i],
  ['tiêu chảy', /tiêu chảy/],
  ['bao xa', /xa không/],
  ['đợi chút', /chờ/],
  ['khăn tắm', /khăn/],
  ['cong so may', /số mấy/],
  ['tre may bay', /trễ/],
  ['cho ngoi', /chỗ/],
  ['thit heo', /thịt lợn/],
  ['nuoc am', /nóng/],
  ['mat cap', /cảnh sát/],
  ['tai sao', /Sao bạn/],
  ['khong can', /không lấy/],
  ['nha hang', /nhà hàng/i],
  ['thử đồ', /thử/i],
  ['ăn chay', /thịt/],
  ['hủy', /hủy/],
  ['mạng', /Wi-Fi/],
])('gõ "%s" thì câu nào hiện ra cũng đúng ý', (query, expected) => {
  const meanings = findPhrases(query).flatMap(({ entries }) => entries.map(({ meaning }) => meaning))
  expect(meanings.length).toBeGreaterThan(0)
  meanings.forEach((meaning) => expect(meaning).toMatch(expected))
})

test('chưa gõ gì thì nhóm "Khi cần gấp" đứng đầu và không thiếu câu nào', () => {
  const [first] = findPhrases('')
  expect(first.title).toBe('Khi cần gấp')
  expect(first.entries.map(({ id }) => id)).toEqual(URGENT_IDS)
})

test('không câu nào khớp thì đưa vài câu chung từ hiếm, không đưa câu chỉ chung chữ "tôi"', () => {
  const near = nearPhrases('tôi muốn đổi sim khác').map(({ meaning }) => meaning)
  expect(near[0]).toMatch(/sim/)
  expect(near.length).toBeLessThanOrEqual(6)
  expect(nearPhrases('tôi không')).toEqual([])
  expect(nearPhrases('xyzabc')).toEqual([])
})
