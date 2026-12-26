import { useSyncExternalStore } from 'react'
import { useLearner } from '../../app/learner'
import { useServices } from '../../app/services'
import type { InstallWay } from '../../platform/install/installer'
import { Button } from '../../ui/Button'
import { useBackupExport } from './useBackupExport'

const STEPS: Readonly<Record<Exclude<InstallWay, 'da-cai' | 'nut'>, string>> = {
  'trong-app': 'Bấm nút ba chấm ở góc màn hình, chọn “Mở bằng trình duyệt” hoặc “Mở bằng Safari”.',
  iphone: 'Mở bằng Safari, bấm nút Chia sẻ (ô vuông có mũi tên lên), rồi chọn “Thêm vào MH chính”.',
  android: 'Mở bằng Chrome, bấm menu ba chấm, rồi chọn “Thêm vào màn hình chính”.',
  khac: 'Mở bằng Chrome hoặc Edge, bấm biểu tượng cài đặt ở cuối thanh địa chỉ.',
}

export function useInstallWay(): InstallWay {
  const { install } = useServices()
  return useSyncExternalStore(install.subscribe, install.way)
}

/** Trên iPhone, app ở màn hình chính có kho dữ liệu riêng, không thấy tiến độ đã học trong Safari. */
function IphoneMoveSteps() {
  const exportFile = useBackupExport()
  return (
    <>
      <p>App ở màn hình chính không tự thấy tiến độ đang có trong Safari. Mang theo bằng ba bước:</p>
      <ol className="my-3 list-decimal space-y-3 pl-6">
        <li>
          Lưu tiến độ vào Tệp.
          <Button variant="secondary" className="mt-2 w-full" onClick={() => void exportFile()}>
            Lưu tiến độ
          </Button>
        </li>
        <li>{STEPS.iphone}</li>
        <li>Mở app vừa thêm, vào Cài đặt, bấm “Nhập file sao lưu”.</li>
      </ol>
    </>
  )
}

/** Cách cài app, tùy máy: một nút bấm, hoặc các bước tự làm. */
export function InstallGuide({ way }: { way: Exclude<InstallWay, 'da-cai'> }) {
  const { install } = useServices()
  const { cards } = useLearner()
  if (way === 'iphone' && cards.length > 0) return <IphoneMoveSteps />
  if (way !== 'nut') return <p>{STEPS[way]}</p>
  return (
    <Button variant="secondary" className="w-full" onClick={() => void install.install()}>
      Cài app
    </Button>
  )
}
