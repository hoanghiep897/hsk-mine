/** Mở trang thu âm: npm run thu-am. */
import { readFileSync } from 'node:fs'
import { createServer } from 'node:http'
import { join } from 'node:path'
import { readStudioLines } from './lines'
import { createStudio } from './studio'

const PORT = 5180
const page = readFileSync(join(import.meta.dirname, 'studio.html'), 'utf8')

createServer(createStudio({ lines: readStudioLines('content'), audioDir: 'public/audio', page })).listen(PORT, '127.0.0.1', () => {
  console.log(`Trang thu âm: http://localhost:${PORT}  (bấm Ctrl+C để tắt)`)
})
