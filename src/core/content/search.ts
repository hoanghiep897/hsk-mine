import { stripTone } from './pinyin'

/** Bỏ dấu tiếng Việt, dấu thanh pinyin và khoảng trắng thừa để tìm không cần gõ dấu. */
function toSearchKey(text: string): string {
  return stripTone(text)
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .replaceAll('đ', 'd')
    // Bàn phím gõ ü bằng phím v ("nver"), và nhiều người ghi thanh bằng số ("ni3 hao3"). Tiếng Việt không có "nv", "lv".
    .replace(/([nl])v/g, '$1u')
    .replace(/([a-z])[1-5](?![\p{L}\p{N}])/gu, '$1')
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim()
}

const IS_HAN = /\p{Script=Han}/u
const TONE_MARKS = /[\u0300\u0301\u0303\u0309\u0323]/gu

/** Các từ viết thường, còn nguyên dấu. Dấu thanh dồn về cuối từ, để "hoá" và "hóa" là một. */
const accentedWords = (text: string): string[] =>
  (text.toLowerCase().normalize('NFD').match(/[\p{L}\p{N}\p{M}]+/gu) ?? []).map(
    (word) => word.replace(TONE_MARKS, '') + (word.match(TONE_MARKS)?.join('') ?? ''),
  )
const plainWords = (text: string): string[] => toSearchKey(text).split(' ').filter(Boolean)
const hasAccent = (word: string): boolean => /\p{M}|đ/u.test(word.normalize('NFD'))

/** Cách gọi khác của cùng một việc: gõ bên trái thì tìm bên phải. Bên trái có dấu thì phải gõ đúng dấu. */
const SAME_MEANING: ReadonlyMap<string, string> = new Map([
  ['toilet', 'nhà vệ sinh'],
  ['wc', 'nhà vệ sinh'],
  ['厕所', 'nhà vệ sinh'],
  ['cesuo', 'nhà vệ sinh'],
  ['di ve sinh', 'nhà vệ sinh'],
  ['menu', 'thực đơn'],
  ['bill', 'hóa đơn'],
  ['thanh toan', 'tính tiền'],
  ['tra tien', 'tính tiền'],
  ['giam gia', 'rẻ hơn'],
  ['mac ca', 'rẻ hơn'],
  ['bớt', 'rẻ hơn'],
  ['khong cay', 'đừng cho cay'],
  ['passport', 'hộ chiếu'],
  ['visa', 'hộ chiếu'],
  ['metro', 'tàu điện ngầm'],
  ['chup hinh', 'chụp ảnh'],
  ['mac qua', 'đắt quá'],
  ['delay', 'bị trễ'],
  ['san ga', 'kẻ số mấy'],
  ['bao gia', 'bao nhiêu tiền'],
  ['mạng', 'wifi'],
  ['internet', 'wifi'],
  ['size', 'cỡ'],
  ['may lanh', 'điều hòa'],
  ['thoi tiet', 'trời'],
  ['giao hang', 'gửi hàng'],
  ['ship', 'gửi hàng'],
  ['mat do', 'không tìm thấy'],
  ['mat vi', 'không tìm thấy ví'],
  ['khát', 'chai nước'],
  ['cong an', 'cảnh sát'],
  ['đợi', 'chờ'],
  ['doi chut', 'chờ một chút'],
  ['doi mot chut', 'chờ một chút'],
  ['khan tam', 'xin khăn'],
  ['atm', 'máy rút tiền'],
  ['4g', 'sim'],
  ['khan giay', 'giấy ăn'],
  ['nhac lai', 'nói lại'],
  ['xem thu', 'xem'],
  ['re phai', 'bên phải'],
  ['gan day', 'có gần'],
  ['viet ra', 'viết thế nào'],
  ['grab', 'taxi'],
  ['xe om', 'taxi'],
  ['bao xa', 'có xa không'],
  ['cong so may', 'cửa lên máy bay'],
  ['tre may bay', 'bị trễ'],
  ['cho ngoi', 'chỗ của tôi'],
  ['khong hoat dong', 'bị hỏng'],
  ['thit heo', 'thịt lợn'],
  ['nuoc am', 'nước nóng'],
  ['trom', 'cảnh sát'],
  ['mat cap', 'cảnh sát'],
  ['tai sao', 'sao bạn'],
  ['vi sao', 'sao bạn'],
  ['khong can', 'không lấy'],
  ['khong muon', 'không lấy'],
  ['thu do', 'thử'],
  ['mac thu', 'thử'],
  ['an chay', 'không ăn thịt'],
  ['dong goi', 'gói mang về'],
  ['huy phong', 'hủy đặt chỗ'],
  ['huy ve', 'hủy đặt chỗ'],
  ['ve nuoc', 'về Việt Nam'],
])
const sameMeaning = (query: string): string =>
  SAME_MEANING.get(query.trim().toLowerCase().normalize('NFC')) ?? SAME_MEANING.get(toSearchKey(query)) ?? query

/** 2: có nguyên cụm từ. 1: từ cuối mới gõ một phần. 0: không có. */
function phraseMatch(typed: readonly string[], words: readonly string[]): 0 | 1 | 2 {
  const key = ` ${typed.join(' ')}`
  const text = ` ${words.join(' ')} `
  if (text.includes(`${key} `)) return 2
  return text.includes(key) ? 1 : 0
}

type SearchText = { accented: readonly string[]; plain: readonly string[] }
/** Mỗi phím gõ phải so với mấy trăm câu, nên mỗi câu chỉ tách chữ một lần. */
const prepared = new Map<string, SearchText>()
function prepare(field: string): SearchText {
  const known = prepared.get(field)
  if (known) return known
  const text = { accented: accentedWords(field), plain: plainWords(field) }
  prepared.set(field, text)
  return text
}

/**
 * Người học hay gõ pinyin viết liền, như "nihao". Phải khớp từ đầu một từ, nếu không thì "atm" ra "rất mệt".
 * Chữ Hán viết liền sẵn nên khớp ở đâu cũng được.
 */
function hasJoined(compact: string, words: readonly string[]): boolean {
  if (IS_HAN.test(compact)) return words.join('').includes(compact)
  return words.some((_, start) => words.slice(start).join('').startsWith(compact))
}

/** Khớp đúng dấu hơn khớp không dấu, khớp trọn từ hơn khớp giữa chữ. 0 là không khớp. */
export function searchRank(query: string, fields: readonly string[]): number {
  const wanted = sameMeaning(query)
  const plain = plainWords(wanted)
  if (plain.length === 0) return 1
  const compact = plain.join('')
  const typed = hasAccent(wanted) ? accentedWords(wanted) : null
  return Math.max(
    ...fields.map(prepare).map((field) => {
      // Chữ Hán viết liền, không có từ rời để so.
      if (IS_HAN.test(compact)) return hasJoined(compact, field.plain) ? 1 : 0
      const accented = typed ? phraseMatch(typed, field.accented) : 0
      if (accented > 0) return 3 + accented
      // Một từ gõ có dấu mà không câu nào có đúng dấu ấy thì thôi: "vợ" không phải là "với".
      if (typed && plain.length === 1) return 0
      const unaccented = phraseMatch(plain, field.plain)
      if (unaccented > 0) return 1 + unaccented
      return hasJoined(compact, field.plain) ? 1 : 0
    }),
  )
}

/** Có đủ các từ đã gõ, không cần đúng thứ tự: "tiền bao nhiêu" vẫn ra "Bao nhiêu tiền?". Từ gõ có dấu thì phải đúng dấu. */
export function hasEveryWord(query: string, text: string): boolean {
  const { accented, plain } = prepare(text)
  return accentedWords(query).every((word) => (hasAccent(word) ? accented : plain).includes(word))
}
