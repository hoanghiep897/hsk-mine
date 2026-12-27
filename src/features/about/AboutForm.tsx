import type { AboutLine } from '../../core/content/schema'
import type { AboutAnswers } from '../../core/practice/aboutMe'
import { Icon } from '../../ui/icons'

type Props = { lines: readonly AboutLine[]; answers: AboutAnswers; onChange: (answers: AboutAnswers) => void }

/** Mỗi câu hỏi một ô chọn. Dùng ô chọn của máy vì trên điện thoại nó mở ngay dưới ngón cái. */
export function AboutForm({ lines, answers, onChange }: Props) {
  return (
    <div className="space-y-4">
      {lines.map(({ id, ask, words }) => (
        <label key={id} className="block">
          <span className="text-lg font-bold">{ask}</span>
          {/* Safari bỏ qua chiều cao của ô chọn kiểu gốc nên phải tự vẽ khung và mũi tên. */}
          <span className="relative mt-1 block">
            <select
              value={answers[id] ?? ''}
              onChange={(event) => onChange({ ...answers, [id]: event.target.value })}
              className="min-h-14 w-full appearance-none rounded-2xl border-2 border-line bg-surface pr-12 pl-4 text-xl text-ink"
            >
              <option value="">Không nói câu này</option>
              {words.map(({ hanzi, meaning }) => (
                <option key={hanzi} value={hanzi}>
                  {meaning.charAt(0).toLocaleUpperCase('vi') + meaning.slice(1)}
                </option>
              ))}
            </select>
            <Icon name="next" className="pointer-events-none absolute top-1/2 right-4 size-5 -translate-y-1/2 rotate-90 text-muted" />
          </span>
        </label>
      ))}
    </div>
  )
}
