import { useLearner } from '../../app/learner'
import { Button } from '../../ui/Button'
import { InstallGuide, useInstallWay } from '../shared/InstallGuide'

/** Học từ ngày thứ hai mới mời, lúc đó đã có tiến độ để giữ. */
const INVITE_AFTER_DAYS = 2

/** Mời thêm app vào màn hình chính. Bấm "Đã hiểu" thì không hiện nữa, vẫn xem lại được trong Cài đặt. */
export function InstallCard() {
  const { days, settings, updateSettings } = useLearner()
  const way = useInstallWay()
  if (way === 'da-cai' || way === 'khac' || settings.isInstallHidden || days.length < INVITE_AFTER_DAYS) return null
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
