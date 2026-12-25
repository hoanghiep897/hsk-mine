export type ListenFailure = 'unsupported' | 'insecure' | 'denied' | 'no-speech' | 'network' | 'failed'
export type ListenResult = { ok: true; alternatives: readonly string[] } | { ok: false; reason: ListenFailure }
export type Listening = { stop(): void; result: Promise<ListenResult> }

export interface Recognizer {
  isSupported(): boolean
  listen(): Listening
}

/** TypeScript chưa có kiểu cho bản webkit, nên khai báo phần dùng tới. */
type RecognitionEvent = { results: ArrayLike<ArrayLike<{ transcript: string }>> }
type RecognitionLike = {
  lang: string
  maxAlternatives: number
  interimResults: boolean
  continuous: boolean
  onresult: ((event: RecognitionEvent) => void) | null
  onerror: ((event: { error: string }) => void) | null
  onend: (() => void) | null
  start(): void
  stop(): void
  abort(): void
}
type RecognitionConstructor = new () => RecognitionLike

const LISTEN_TIMEOUT_MS = 12_000
const FAILURES: Readonly<Record<string, ListenFailure>> = {
  'not-allowed': 'denied',
  'service-not-allowed': 'unsupported',
  'language-not-supported': 'unsupported',
  'audio-capture': 'failed',
  'no-speech': 'no-speech',
  aborted: 'no-speech',
  network: 'network',
}

function getConstructor(): RecognitionConstructor | undefined {
  const scope = globalThis as unknown as Record<string, RecognitionConstructor | undefined>
  return scope.SpeechRecognition ?? scope.webkitSpeechRecognition
}

const failed = (reason: ListenFailure): Listening => ({
  stop: () => undefined,
  result: Promise.resolve({ ok: false, reason }),
})

function run(recognition: RecognitionLike): Listening {
  const result = new Promise<ListenResult>((resolve) => {
    const timer = setTimeout(() => {
      resolve({ ok: false, reason: 'no-speech' })
      recognition.abort()
    }, LISTEN_TIMEOUT_MS)
    const finish = (value: ListenResult) => {
      clearTimeout(timer)
      resolve(value)
    }
    recognition.onresult = (event) => {
      const alternatives = Array.from(event.results[0] ?? []).map((item) => item.transcript)
      finish(alternatives.length > 0 ? { ok: true, alternatives } : { ok: false, reason: 'no-speech' })
    }
    recognition.onerror = (event) => finish({ ok: false, reason: FAILURES[event.error] ?? 'failed' })
    recognition.onend = () => finish({ ok: false, reason: 'no-speech' })
  })
  recognition.start()
  return { stop: () => recognition.stop(), result }
}

export function createRecognizer(): Recognizer {
  return {
    isSupported: () => getConstructor() !== undefined,
    listen() {
      const Recognition = getConstructor()
      if (!Recognition) return failed('unsupported')
      if (!globalThis.isSecureContext) return failed('insecure')
      const recognition = new Recognition()
      recognition.lang = 'zh-CN'
      recognition.maxAlternatives = 5
      recognition.interimResults = false
      recognition.continuous = false
      try {
        return run(recognition)
      } catch (cause) {
        console.error('Không bật được nhận giọng nói', cause)
        return failed('failed')
      }
    },
  }
}
