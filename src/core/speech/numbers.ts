const DIGITS = '零一二三四五六七八九'
const UNITS = ['', '十', '百', '千'] as const
const MAX_READABLE = 9999

function readInteger(value: number): string {
  if (value === 0) return DIGITS[0]
  const digits = [...String(value)].map(Number)
  const text = digits
    .map((digit, index) => (digit === 0 ? DIGITS[0] : `${DIGITS[digit]}${UNITS[digits.length - 1 - index]}`))
    .join('')
    .replace(/零+/g, '零')
    .replace(/零$/, '')
  return value >= 10 && value < 20 ? text.slice(1) : text
}

/** Máy nhận giọng nói hay ghi "3:30", "80%", "25" thay cho chữ. Đổi về chữ Hán để so được với câu mẫu. */
export function readNumbers(text: string): string {
  return text
    .replace(/(\d+)[%％]/g, '百分之$1')
    .replace(/(\d{1,2})[:：](\d{2})/g, (_match, hour: string, minute: string) => {
      if (minute === '00') return `${hour}点`
      return minute === '30' ? `${hour}点半` : `${hour}点${minute}`
    })
    .replace(/\d+/g, (digits) => (Number(digits) <= MAX_READABLE ? readInteger(Number(digits)) : digits))
}
