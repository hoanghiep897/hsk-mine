import { useSyncExternalStore } from 'react'
import { useServices } from '../../app/services'
import type { InstallWay } from '../../platform/install/installer'
import { Button } from '../../ui/Button'

const STEPS: Readonly<Record<Exclude<InstallWay, 'da-cai' | 'nut'>, string>> = {
  iphone: 'Mở bằng Safari, bấm nút Chia sẻ (ô vuông có mũi tên lên), rồi chọn “Thêm vào MH chính”.',
  android: 'Mở bằng Chrome, bấm menu ba chấm, rồi chọn “Thêm vào màn hình chính”.',
  khac: 'Mở bằng Chrome hoặc Edge, bấm biểu tượng cài đặt ở cuối thanh địa chỉ.',
}

export function useInstallWay(): InstallWay {
  const { install } = useServices()
  return useSyncExternalStore(install.subscribe, install.way)
}

/** Cách cài app, tùy máy: một nút bấm, hoặc các bước tự làm. */
export function InstallGuide({ way }: { way: Exclude<InstallWay, 'da-cai'> }) {
  const { install } = useServices()
  if (way !== 'nut') return <p>{STEPS[way]}</p>
  return (
    <Button variant="secondary" className="w-full" onClick={() => void install.install()}>
      Cài app
    </Button>
  )
}
