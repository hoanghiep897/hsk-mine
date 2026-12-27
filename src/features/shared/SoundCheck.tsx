import { useServices } from '../../app/services'
import { usePlayer } from '../../app/usePlayer'
import type { DeviceKind } from '../../platform/device'
import { Button } from '../../ui/Button'
import { PlayFailureNotice } from './audioMessages'

const TEST_CLIP = { hanzi: '你好，很高兴认识你。', audio: { normal: null, slow: null } }

const SILENT_SWITCH: Partial<Record<DeviceKind, string>> = {
  iphone: 'Tắt chế độ im lặng: gạt nút ở cạnh trái máy, hoặc mở Trung tâm điều khiển rồi chạm hình cái chuông.',
  android: 'Tăng âm lượng “nội dung đa phương tiện”, không phải âm lượng chuông.',
}

/** Nghe thử một câu. Máy tắt tiếng thì app không thể biết, nên chỉ luôn cách tự kiểm tra. */
export function SoundCheck({ label = 'Nghe thử' }: { label?: string }) {
  const player = usePlayer()
  const { device } = useServices()
  const isPlaying = player.playing !== null
  return (
    <div>
      <Button
        variant="secondary"
        icon={isPlaying ? 'stop' : 'play'}
        className="w-full"
        onClick={() => (isPlaying ? player.stop() : void player.play('thu', TEST_CLIP))}
      >
        {label}
      </Button>
      <PlayFailureNotice failure={player.failure} />
      <details className="group mt-1">
        <summary className="flex min-h-12 cursor-pointer list-none items-center justify-center font-medium text-brand [&::-webkit-details-marker]:hidden">
          Không nghe thấy gì?
        </summary>
        <ul className="list-disc space-y-1 pb-2 pl-5 text-base">
          <li>Bấm nghe thử, rồi tăng âm lượng trong lúc máy đang đọc.</li>
          {SILENT_SWITCH[device] && <li>{SILENT_SWITCH[device]}</li>}
          <li>Xem máy có đang nối với tai nghe hay loa Bluetooth khác không.</li>
          <li>Vẫn im thì đóng hẳn app rồi mở lại.</li>
        </ul>
      </details>
    </div>
  )
}
