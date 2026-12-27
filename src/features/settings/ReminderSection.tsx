import { useServices } from '../../app/services'

/**
 * App web đã đóng thì không tự báo được, còn file lịch thì iPhone không phải lúc nào cũng nhận. Báo thức của máy là cách
 * chắc chắn nhất.
 */
export function ReminderSection() {
  const { device } = useServices()
  const isPhone = device === 'iphone' || device === 'android'
  if (!isPhone) return null
  return (
    <section className="space-y-3">
      <h2 className="text-xl font-bold">Nhắc học mỗi ngày</h2>
      <p>App không tự báo được khi đang đóng, nên hãy nhờ báo thức của máy:</p>
      <ol className="list-decimal space-y-2 pl-6">
        <li>Mở app Đồng hồ, chọn Báo thức rồi thêm một báo thức mới.</li>
        <li>Chọn giờ bạn hay rảnh, ví dụ sau bữa tối.</li>
        <li>{device === 'iphone' ? 'Ở mục Lặp lại, chọn đủ bảy ngày.' : 'Bấm chọn đủ bảy ngày trong tuần.'}</li>
        <li>Đặt nhãn “Học tiếng Trung”.</li>
      </ol>
    </section>
  )
}
