type Device = Pick<Navigator, 'userAgent' | 'maxTouchPoints'>

/** iPad đời mới tự nhận là máy Mac, chỉ khác ở chỗ có màn hình cảm ứng. */
export function isAppleMobile({ userAgent, maxTouchPoints }: Device = navigator): boolean {
  return /iPhone|iPad|iPod/.test(userAgent) || (/Macintosh/.test(userAgent) && maxTouchPoints > 1)
}

export const isAndroid = ({ userAgent }: Device = navigator): boolean => /Android/.test(userAgent)
