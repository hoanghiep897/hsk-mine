import { existsSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs'
import { createServer, request, type Server } from 'node:http'
import type { AddressInfo } from 'node:net'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, expect, test } from 'vitest'
import { createStudio } from './studio'

const lines = [{ file: 'l01/xin-chao', hanzi: '你好！', pinyin: 'Nǐ hǎo!', meaning: 'Xin chào!', spoken: 'Ní hǎo!', needsCheck: false }]
const voice = Buffer.alloc(2_000, 1)
let server: Server
let audioDir: string
let base: string

beforeEach(async () => {
  audioDir = mkdtempSync(join(tmpdir(), 'thu-am-'))
  server = createServer(createStudio({ lines, audioDir, page: '<h1>Thu âm</h1>' }))
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve))
  base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`
})
afterEach(() => server.close())

const put = (file: string, body: Buffer, headers = {}) =>
  fetch(`${base}/am-thanh?file=${encodeURIComponent(file)}`, { method: 'PUT', body: new Uint8Array(body), headers })

test('thu xong thì lưu đúng tên, danh sách báo đã thu, nghe lại được', async () => {
  expect(await (await fetch(`${base}/danh-sach`)).json()).toEqual([{ ...lines[0], isDone: false }])
  expect((await put('l01/xin-chao', voice)).status).toBe(200)
  expect(readFileSync(join(audioDir, 'l01/xin-chao.m4a'))).toEqual(voice)
  expect(await (await fetch(`${base}/danh-sach`)).json()).toEqual([{ ...lines[0], isDone: true }])
  const saved = await fetch(`${base}/am-thanh?file=l01/xin-chao`)
  expect(saved.headers.get('content-type')).toBe('audio/mp4')
  expect((await saved.arrayBuffer()).byteLength).toBe(voice.length)
})

test('tên ngoài bảng thu âm thì từ chối, kể cả tên trỏ ra ngoài thư mục', async () => {
  for (const file of ['../../src/main', 'l01/khac', '']) expect((await put(file, voice)).status).toBe(404)
  expect(existsSync(join(audioDir, 'l01'))).toBe(false)
})

test('bản quá ngắn, quá dài, hoặc câu đã có mp3 thì không ghi đè', async () => {
  await put('l01/xin-chao', voice)
  expect((await put('l01/xin-chao', Buffer.alloc(10))).status).toBe(400)
  expect((await put('l01/xin-chao', Buffer.alloc(6_000_000)).catch(() => ({ status: 413 }))).status).toBe(413)
  expect(readFileSync(join(audioDir, 'l01/xin-chao.m4a'))).toEqual(voice)
  writeFileSync(join(audioDir, 'l01/xin-chao.mp3'), voice)
  const answer = await put('l01/xin-chao', voice)
  expect([answer.status, await answer.text()]).toEqual([409, expect.stringContaining('.mp3')])
})

test('trang web khác không ghi được vào máy', async () => {
  expect((await put('l01/xin-chao', voice, { origin: 'https://trang-la.example' })).status).toBe(403)
  const status = await new Promise((resolve) => {
    request(`${base}/danh-sach`, { headers: { host: 'trang-la.example' } }, (answer) => resolve(answer.resume().statusCode)).end()
  })
  expect(status).toBe(403)
})
