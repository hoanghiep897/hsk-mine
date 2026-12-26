type Device = Pick<Navigator, 'userAgent' | 'maxTouchPoints'>

/** iPad đời mới tự nhận là máy Mac, chỉ khác ở chỗ có màn hình cảm ứng. */
export function isAppleMobile({ userAgent, maxTouchPoints }: Device = navigator): boolean {
  return /iPhone|iPad|iPod/.test(userAgent) || (/Macintosh/.test(userAgent) && maxTouchPoints > 1)
}

export const isAndroid = ({ userAgent }: Device = navigator): boolean => /Android/.test(userAgent)

const HOST_APPS = /Zalo|FBAN|FBAV|FB_IAB|Instagram|TikTok|musical_ly|BytedanceWebview/i

/** Trang đang mở trong trình duyệt nhúng của Zalo, Facebook, TikTok… khi bấm link trong tin nhắn. */
export const isInsideOtherApp = ({ userAgent }: Device = navigator): boolean => HOST_APPS.test(userAgent)

export type DeviceKind = 'iphone' | 'android' | 'mac' | 'windows' | 'khac'

/** Loại máy, để chỉ đưa ra hướng dẫn của đúng máy đó. */
export function deviceKind(device: Device = navigator): DeviceKind {
  if (isAppleMobile(device)) return 'iphone'
  if (isAndroid(device)) return 'android'
  if (/Macintosh/.test(device.userAgent)) return 'mac'
  return /Windows/.test(device.userAgent) ? 'windows' : 'khac'
}
