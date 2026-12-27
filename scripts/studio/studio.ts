import { existsSync, mkdirSync, readFileSync, renameSync, statSync, writeFileSync } from 'node:fs'
import type { IncomingMessage, ServerResponse } from 'node:http'
import { dirname, join } from 'node:path'
import type { StudioLine } from './lines'

type StudioOptions = { lines: readonly StudioLine[]; audioDir: string; page: string }

const MAX_BYTES = 5_000_000
/** Có tiếng thì ít nhất cũng cỡ này. Nhỏ hơn là bấm nhầm. */
const MIN_BYTES = 1_000
const LOCAL_HOST = /^(localhost|127\.0\.0\.1)(:\d+)?$/
const TYPES = { '.m4a': 'audio/mp4', '.mp3': 'audio/mpeg' } as const

class RequestError extends Error {
  constructor(readonly status: number, message: string) {
    super(message)
  }
}

async function readBody(request: IncomingMessage): Promise<Buffer> {
  const chunks: Buffer[] = []
  let size = 0
  for await (const chunk of request) {
    size += (chunk as Buffer).length
    if (size > MAX_BYTES) throw new RequestError(413, 'Bản thu quá dài.')
    chunks.push(chunk as Buffer)
  }
  if (size < MIN_BYTES) throw new RequestError(400, 'Bản thu ngắn quá, chưa có tiếng.')
  return Buffer.concat(chunks)
}

/**
 * Trang thu âm chạy trên máy tính, không nằm trong app. Mỗi câu thu xong được lưu thẳng vào `public/audio` với đúng tên file.
 * Chỉ nhận yêu cầu từ chính máy này, và chỉ ghi những tên có trong bảng thu âm.
 */
export function createStudio({ lines, audioDir, page }: StudioOptions) {
  const known = new Set(lines.map(({ file }) => file))
  const savedPath = (file: string) =>
    (['.mp3', '.m4a'] as const).map((extension) => ({ extension, path: join(audioDir, file + extension) })).find(({ path }) => existsSync(path) && statSync(path).size > 0)

  const save = async (file: string, request: IncomingMessage) => {
    // App ưu tiên mp3, nên bản m4a mới thu sẽ không bao giờ được dùng.
    if (savedPath(file)?.extension === '.mp3') throw new RequestError(409, `Câu này đã có file ${file}.mp3. Xóa file đó rồi thu lại.`)
    const body = await readBody(request)
    const path = join(audioDir, `${file}.m4a`)
    mkdirSync(dirname(path), { recursive: true })
    // Ghi ra file tạm rồi mới đổi tên, để lỗi giữa chừng không làm hỏng bản cũ.
    writeFileSync(`${path}.tmp`, body)
    renameSync(`${path}.tmp`, path)
  }

  const answer = async (request: IncomingMessage, response: ServerResponse) => {
    const { host = '', origin } = request.headers
    if (!LOCAL_HOST.test(host) || (origin !== undefined && origin !== `http://${host}`)) throw new RequestError(403, 'Chỉ dùng được trên máy này.')
    const url = new URL(request.url ?? '/', `http://${host}`)
    const send = (type: string, body: string | Buffer) => response.writeHead(200, { 'content-type': type, 'cache-control': 'no-store' }).end(body)
    if (request.method === 'GET' && url.pathname === '/') return send('text/html; charset=utf-8', page)
    if (request.method === 'GET' && url.pathname === '/danh-sach') {
      return send('application/json', JSON.stringify(lines.map((item) => ({ ...item, isDone: savedPath(item.file) !== undefined }))))
    }
    const file = url.searchParams.get('file') ?? ''
    if (url.pathname !== '/am-thanh' || !known.has(file)) throw new RequestError(404, 'Không có câu này trong bảng thu âm.')
    if (request.method === 'PUT') {
      await save(file, request)
      return send('application/json', '{}')
    }
    const saved = savedPath(file)
    if (request.method !== 'GET' || !saved) throw new RequestError(404, 'Câu này chưa thu.')
    return send(TYPES[saved.extension], readFileSync(saved.path))
  }

  return (request: IncomingMessage, response: ServerResponse): void => {
    answer(request, response).catch((cause: unknown) => {
      const isKnown = cause instanceof RequestError
      if (!isKnown) console.error(cause)
      response
        .writeHead(isKnown ? cause.status : 500, { 'content-type': 'text/plain; charset=utf-8', connection: 'close' })
        .end(isKnown ? cause.message : 'Không lưu được. Xem lỗi trong cửa sổ Terminal.')
    })
  }
}
