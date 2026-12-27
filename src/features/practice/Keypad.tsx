const DIGIT_KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '0'] as const
const MAX_DIGITS = 3

type Props = { value: string; onChange: (value: string) => void; maxDigits?: number; /** Số điện thoại thì được, giá tiền thì không. */ canStartWithZero?: boolean }

/** Bàn phím số vừa ngón cái, để không phải mở bàn phím của máy. */
export function Keypad({ value, onChange, maxDigits = MAX_DIGITS, canStartWithZero = false }: Props) {
  const press = (digit: string) => onChange(value === '' && digit === '0' && !canStartWithZero ? '' : (value + digit).slice(0, maxDigits))
  return (
    <div>
      <div className="flex items-center gap-2 border-b-2 border-line pl-20">
        <output aria-label="Số đã gõ" className="min-h-16 flex-1 text-center text-5xl leading-16 font-bold tabular-nums">
          {value}
        </output>
        <button
          type="button"
          data-key="Backspace"
          disabled={value === ''}
          onClick={() => onChange(value.slice(0, -1))}
          className="min-h-14 w-18 font-bold text-brand disabled:opacity-40"
        >
          Xóa
        </button>
      </div>
      <div role="group" aria-label="Bàn phím số" className="mt-4 grid grid-cols-5 gap-2">
        {DIGIT_KEYS.map((digit) => (
          <button
            key={digit}
            type="button"
            data-key={digit}
            onClick={() => press(digit)}
            className="min-h-16 rounded-2xl bg-surface text-3xl font-bold transition-transform active:scale-95"
          >
            {digit}
          </button>
        ))}
      </div>
    </div>
  )
}
