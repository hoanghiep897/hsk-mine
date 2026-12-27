import { useState } from 'react'
import { wordTiles } from '../../core/practice/leg'
import { Button } from '../../ui/Button'

/**
 * Mớm từng từ đầu câu cho người đang bí, để tự nhớ ra phần còn lại thay vì xem luôn cả câu.
 * Không bao giờ mớm từ cuối. Đặt key theo câu để câu mới bắt đầu lại từ đầu.
 */
export function StartHint({ pinyin }: { pinyin: string }) {
  const words = wordTiles(pinyin)
  const [count, setCount] = useState(0)
  if (words.length < 2) return null
  const hasMore = count < words.length - 1
  return (
    <div className="mt-3 flex min-h-12 flex-wrap items-center gap-x-4">
      <p role="status" className="text-2xl font-bold text-brand empty:hidden">
        {count > 0 && `${words.slice(0, count).join(' ')} …`}
      </p>
      {hasMore && (
        <Button variant="quiet" className="px-0! text-base!" onClick={() => setCount(count + 1)}>
          {count === 0 ? 'Bí à? Gợi ý từ đầu' : 'Thêm một từ'}
        </Button>
      )}
    </div>
  )
}
