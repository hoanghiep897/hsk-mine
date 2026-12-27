import { useLearner } from '../../app/learner'
import { useServices } from '../../app/services'
import { Button, ButtonLink } from '../../ui/Button'
import { Notice } from '../../ui/Notice'
import { TO_BACKUP } from '../shared/backupLink'
import { InstallGuide, useInstallWay } from '../shared/InstallGuide'

/** Học từ ngày thứ hai mới mời, lúc đó đã có tiến độ để giữ. */
const INVITE_AFTER_DAYS = 2

/** Mở từ link trong Zalo, Facebook: micro và giọng đọc hay bị chặn, tiến độ cũng không sang được trình duyệt. */
export function OtherAppNotice() {
  if (useInstallWay() !== 'trong-app') return null
  return (
    <div className="mb-5">
      <Notice title="Hãy mở app bằng trình duyệt" tone="bad">
        <p>Bạn đang mở trong một app khác, nên có thể không nghe, không ghi âm được, và tiến độ dễ bị mất.</p>
        <InstallGuide way="trong-app" />
      </Notice>
    </div>
  )
}

/** Máy chưa học gì thì chỉ chỗ mang tiến độ cũ sang. App vừa thêm vào màn hình chính iPhone luôn trống, dù đã học trong Safari. */
export function BringProgressCard() {
  const { cards, days } = useLearner()
  const { device } = useServices()
  const isInstalled = useInstallWay() === 'da-cai'
  if (cards.length > 0 || days.length > 0) return null
  if (device !== 'iphone' || !isInstalled) {
    return (
      <ButtonLink variant="quiet" to="/cai-dat" state={TO_BACKUP} className="mt-3 w-full">
        Đã học trên máy khác? Nhập tiến độ
      </ButtonLink>
    )
  }
  return (
    <section className="mt-5 rounded-3xl bg-surface p-4">
      <h2 className="text-lg font-bold">Đã học trong Safari?</h2>
      <p className="mb-3 text-base text-muted">Tiến độ không tự sang app. Trong Safari, vào Cài đặt để xuất file, rồi nhập file đó ở đây.</p>
      <ButtonLink variant="secondary" to="/cai-dat" state={TO_BACKUP} className="w-full">
        Nhập tiến độ
      </ButtonLink>
    </section>
  )
}

/** Mời thêm app vào màn hình chính. Bấm "Đã hiểu" thì không hiện nữa, vẫn xem lại được trong Cài đặt. */
export function InstallCard() {
  const { days, settings, updateSettings } = useLearner()
  const way = useInstallWay()
  // iPhone không chuyển tiến độ sang app được, nên mời trước khi bắt đầu học.
  const inviteAfter = way === 'iphone' ? 0 : INVITE_AFTER_DAYS
  if (way === 'da-cai' || way === 'trong-app' || way === 'khac' || settings.isInstallHidden || days.length < inviteAfter) return null
  return (
    <section className="mt-5 rounded-3xl bg-surface p-4">
      <h2 className="text-lg font-bold">Cho app ra màn hình chính</h2>
      <p className="mb-3 text-base text-muted">Mở nhanh hơn, học được khi không có mạng, và ít bị trình duyệt xóa mất tiến độ.</p>
      <InstallGuide way={way} />
      <Button variant="quiet" className="mt-1 w-full" onClick={() => updateSettings({ isInstallHidden: true })}>
        Đã hiểu
      </Button>
    </section>
  )
}
