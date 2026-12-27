import { rulesIn } from '../../core/content/letters'
import { letterRules } from '../../core/content/loadContent'
import { Icon } from '../../ui/icons'

/** Nhiều hơn thì thành bài học khác. Bảng đầy đủ có trong mục Luyện tập. */
const MAX_TIPS = 3

/** Nhắc các chữ phiên âm mà đọc kiểu tiếng Việt sẽ sai. Gập lại để người đã quen không phải kéo qua. */
export function LetterTips({ pinyin }: { pinyin: string }) {
  const tips = rulesIn(pinyin, letterRules).slice(0, MAX_TIPS)
  if (tips.length === 0) return null
  return (
    <details className="group">
      <summary className="flex min-h-12 cursor-pointer list-none items-center gap-3 font-bold [&::-webkit-details-marker]:hidden">
        <span className="flex-1">Chữ dễ đọc sai</span>
        <Icon name="next" className="size-5 text-muted transition-transform group-open:rotate-90" />
      </summary>
      <dl className="divide-y divide-line border-y border-line">
        {tips.map(({ id, letters, sound }) => (
          <div key={id} className="flex items-baseline justify-between gap-4 py-2">
            <dt className="font-bold">{letters}</dt>
            <dd className="text-right">{sound}</dd>
          </div>
        ))}
      </dl>
    </details>
  )
}
