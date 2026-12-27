/*
 * Chạy trong service worker, trước phần offline của Workbox.
 * Safari trên iPhone chỉ phát âm thanh khi máy chủ trả lời đúng từng đoạn (206).
 * Phần offline của Workbox luôn trả cả file (200), nên file thu âm đã lưu sẽ không phát được.
 */
const AUDIO_FILE = /\/audio\/.+\.(mp3|m4a)$/

/** "bytes=0-1", "bytes=5-" hoặc "bytes=-3". null nghĩa là đoạn nằm ngoài file. */
function parseRange(header, size) {
  const [, first, last] = /^bytes=(\d*)-(\d*)$/.exec(header) ?? []
  if (!first && !last) return null
  const start = first ? Number(first) : Math.max(0, size - Number(last))
  const end = first && last ? Math.min(Number(last), size - 1) : size - 1
  return start <= end ? { start, end } : null
}

async function answerPart(request) {
  // Tên file trong bộ nhớ offline có thêm mã phiên bản ở phần "?…".
  const cached = await caches.match(request.url, { ignoreSearch: true })
  if (!cached) return fetch(request)
  const file = await cached.blob()
  const range = parseRange(request.headers.get('range'), file.size)
  if (!range) return new Response(null, { status: 416, headers: { 'content-range': `bytes */${file.size}` } })
  const part = file.slice(range.start, range.end + 1)
  return new Response(part, {
    status: 206,
    headers: {
      'accept-ranges': 'bytes',
      'content-length': String(part.size),
      'content-range': `bytes ${range.start}-${range.end}/${file.size}`,
      'content-type': cached.headers.get('content-type') ?? 'audio/mpeg',
    },
  })
}

self.addEventListener('fetch', (event) => {
  const { request } = event
  if (!request.headers.has('range') || !AUDIO_FILE.test(new URL(request.url).pathname)) return
  // Workbox cũng nghe sự kiện này. Hai nơi cùng trả lời thì trình duyệt báo lỗi.
  event.stopImmediatePropagation()
  event.respondWith(answerPart(request))
})
