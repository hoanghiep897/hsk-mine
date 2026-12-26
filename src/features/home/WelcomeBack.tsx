import { ButtonLink } from '../../ui/Button'
import { REVIEW_ROUND } from '../../core/srs/scheduler'

/** Nghỉ ít hơn thế này là chuyện thường, không cần nhắc. */
export const LONG_BREAK_DAYS = 5

/** Nghỉ lâu quay lại: ôn câu cũ trước cho đỡ ngợp, không trách móc. */
export function WelcomeBack({ daysAway, dueCount }: { daysAway: number; dueCount: number }) {
  return (
    <section className="mb-5 rounded-3xl bg-surface p-5">
      <h2 className="text-2xl font-bold">Mừng bạn quay lại!</h2>
      <p className="mt-1 mb-4">Đã {daysAway} ngày rồi. Ôn vài câu cũ trước, rồi học tiếp sẽ dễ hơn.</p>
      <ButtonLink to="/on-tap" className="w-full">
        Ôn {Math.min(dueCount, REVIEW_ROUND)} thẻ
      </ButtonLink>
    </section>
  )
}
