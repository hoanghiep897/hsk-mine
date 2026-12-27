import { useServices } from '../../app/services'
import type { DeviceKind } from '../../platform/device'
import type { MicFailure } from '../../platform/recorder/recorder'
import { Notice } from '../../ui/Notice'
import { useScrollIntoView } from './useScrollIntoView'

const MIC_MESSAGES: Readonly<Record<MicFailure, { title: string; body: string }>> = {
  denied: { title: 'App chưa được dùng micro', body: 'Bấm biểu tượng cạnh thanh địa chỉ, cho phép Micro rồi tải lại trang.' },
  'no-mic': { title: 'Không tìm thấy micro', body: 'Cắm hoặc bật micro rồi thử lại.' },
  busy: { title: 'Micro đang bận', body: 'Tắt cuộc gọi hoặc ứng dụng khác đang dùng micro rồi thử lại.' },
  insecure: { title: 'Cần mở app qua HTTPS', body: 'Trình duyệt chỉ cho ghi âm khi địa chỉ bắt đầu bằng https://.' },
  unsupported: {
    title: 'Trình duyệt này không ghi âm được',
    body: 'Hãy mở bằng Safari trên iPhone hoặc Chrome trên Android, không mở trong Zalo hay Facebook.',
  },
  failed: { title: 'Không ghi âm được', body: 'Thử lại một lần nữa. Nếu vẫn lỗi, hãy tải lại trang.' },
}
/** Trên điện thoại, chỗ bật lại micro nằm trong cài đặt của máy. */
const ALLOW_MIC: Partial<Record<DeviceKind, string>> = {
  iphone: 'Vào Cài đặt của iPhone, tìm Safari, chọn Micro, Cho phép. Rồi đóng hẳn app và mở lại.',
  android:
    'Trong Chrome: bấm biểu tượng bên trái địa chỉ trang, chọn Quyền, bật Micro rồi tải lại. Đã cài app: giữ biểu tượng app, chọn Thông tin ứng dụng, Quyền, Micro.',
}

/** Thử lại cũng không được, nên bản gọn chỉ nhắc một dòng. */
const MIC_IS_OUT: readonly MicFailure[] = ['insecure', 'unsupported', 'no-mic']

type Props = { failure: MicFailure; isBrief: boolean }

/** Vì sao không ghi âm được và cách sửa trên máy này. */
export function MicFailureNotice({ failure, isBrief }: Props) {
  const { device } = useServices()
  const box = useScrollIntoView(failure)
  const { title, body } = MIC_MESSAGES[failure]
  if (isBrief && MIC_IS_OUT.includes(failure)) {
    return <p className="text-center text-base text-muted">{title}. Bạn cứ nghe rồi nói to theo.</p>
  }
  return (
    <div ref={box} className="scroll-mb-28">
      <Notice title={title} tone="bad">
        <p>{(failure === 'denied' && ALLOW_MIC[device]) || body}</p>
        <p>Bạn vẫn luyện được: nghe mẫu rồi nói to theo.</p>
      </Notice>
    </div>
  )
}

/** Máy này không ghi được, bấm lại cũng vậy. */
export const isMicOut = (failure: MicFailure | null): boolean => failure !== null && MIC_IS_OUT.includes(failure)
