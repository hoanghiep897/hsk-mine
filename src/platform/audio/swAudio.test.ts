import { readFileSync } from 'node:fs'
import { expect, test, vi } from 'vitest'

type Handler = (event: unknown) => void
const SOURCE = readFileSync('public/sw-audio.js', 'utf8')

/** Chạy file của service worker với bộ nhớ đệm giả, trả về câu trả lời cho một yêu cầu. */
async function ask(url: string, range: string | null, cached: Response | undefined) {
  let handler: Handler = () => {}
  const self = { addEventListener: (_type: string, listener: Handler) => void (handler = listener) }
  const fromNetwork = new Response('mạng')
  new Function('self', 'caches', 'fetch', SOURCE)(self, { match: async () => cached }, async () => fromNetwork)
  let answer: Promise<Response> | undefined
  const stop = vi.fn()
  handler({
    request: { url, headers: new Headers(range ? { range } : {}) },
    respondWith: (response: Promise<Response>) => void (answer = response),
    stopImmediatePropagation: stop,
  })
  return { response: await answer, stop, fromNetwork }
}
const FILE = 'https://app.test/audio/l01/xin-chao.mp3'
const cachedFile = () => new Response('0123456789', { headers: { 'content-type': 'audio/mpeg' } })

test.each([
  ['bytes=0-1', '01', 'bytes 0-1/10'],
  ['bytes=4-', '456789', 'bytes 4-9/10'],
  ['bytes=-3', '789', 'bytes 7-9/10'],
  ['bytes=8-99', '89', 'bytes 8-9/10'],
])('xin %s thì trả đúng đoạn đó của file đã lưu', async (range, body, contentRange) => {
  const { response, stop } = await ask(FILE, range, cachedFile())
  expect(response?.status).toBe(206)
  expect(await response?.text()).toBe(body)
  expect(response?.headers.get('content-range')).toBe(contentRange)
  expect(response?.headers.get('content-length')).toBe(String(body.length))
  expect(response?.headers.get('content-type')).toBe('audio/mpeg')
  expect(stop).toHaveBeenCalled()
})

test('đoạn nằm ngoài file thì báo 416', async () => {
  const { response } = await ask(FILE, 'bytes=50-60', cachedFile())
  expect(response?.status).toBe(416)
})

test('chưa lưu file thì lấy từ mạng', async () => {
  const { response, fromNetwork } = await ask(FILE, 'bytes=0-1', undefined)
  expect(response).toBe(fromNetwork)
})

test('không xin theo đoạn, hoặc không phải file âm thanh, thì để phần offline thường lo', async () => {
  expect((await ask(FILE, null, cachedFile())).response).toBeUndefined()
  expect((await ask('https://app.test/index.html', 'bytes=0-1', cachedFile())).stop).not.toHaveBeenCalled()
})
