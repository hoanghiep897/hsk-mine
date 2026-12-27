import type { PlayFailure, PlayResult, SpeechEngine, Speed, VoiceStatus } from './types'

const RATES: Readonly<Record<Speed, number>> = { normal: 0.95, slow: 0.55 }
const VOICE_WAIT_MS = 2000
/** Có trình duyệt không bao giờ báo đọc xong, nên cần giới hạn thời gian. */
const BASE_TIMEOUT_MS = 6000
const TIMEOUT_PER_CHAR_MS = 1200
/**
 * Hủy một câu chưa kịp bắt đầu có thể làm Chrome kẹt: câu sau không phát, cũng không báo lỗi.
 * Chờ một chút rồi hủy lần nữa thì hết kẹt.
 */
const SETTLE_MS = 60
/**
 * Safari: hủy câu cũ rồi đọc câu mới sau vài mili giây thì câu mới nhận nhầm tin "xong" của câu cũ. Tiếng vẫn phát nhưng
 * trang không theo dõi được nữa. Không câu nào đọc xong nhanh hơn mức này, nên coi đó là tin nhầm: hủy rồi đọc lại.
 */
const STRAY_END_MS = 100

const PREFERRED_VOICES = [/xiaoxiao|yunxi|xiaoyi/i, /google/i, /premium|enhanced|cao cấp|nâng cao/i, /ting-?ting/i]
/** Giọng hiệu ứng của Apple, nghe không tự nhiên. */
const NOVELTY_VOICES = /^(eddy|flo|grandma|grandpa|reed|rocko|sandy|shelley)\b/i

/** Chỉ nhận tiếng phổ thông đại lục. zh-TW và zh-HK bị loại, không dùng thay. */
export function isMainlandMandarin(lang: string): boolean {
  return /^(zh|cmn)([-_]hans)?[-_]cn\b/i.test(lang)
}

export function chooseVoice<T extends Pick<SpeechSynthesisVoice, 'lang' | 'name'>>(voices: readonly T[]): T | null {
  const score = ({ name }: T) => {
    const preferred = PREFERRED_VOICES.findIndex((pattern) => pattern.test(name))
    if (preferred >= 0) return preferred
    return PREFERRED_VOICES.length + (NOVELTY_VOICES.test(name) ? 1 : 0)
  }
  return voices.filter((voice) => isMainlandMandarin(voice.lang)).toSorted((a, b) => score(a) - score(b))[0] ?? null
}

const isVietnamese = ({ lang }: Pick<SpeechSynthesisVoice, 'lang'>) => /^vi\b/i.test(lang.replace('_', '-'))

function toFailure(code: SpeechSynthesisErrorCode): PlayResult {
  if (code === 'canceled' || code === 'interrupted') return { status: 'stopped' }
  const reasons: Partial<Record<SpeechSynthesisErrorCode, PlayFailure>> = {
    'not-allowed': 'blocked',
    'voice-unavailable': 'no-voice',
    'language-unavailable': 'no-voice',
  }
  return { status: 'failed', reason: reasons[code] ?? 'failed' }
}

/** Trang vừa mở, chưa ai chạm vào. iPhone lặng lẽ không đọc lúc này, chẳng báo lỗi, nên phải tự nhận ra. */
const isUntouched = () => globalThis.navigator?.userActivation?.hasBeenActive === false

export function createSpeechEngine(
  synth: SpeechSynthesis | undefined = globalThis.speechSynthesis,
  page: Pick<Document, 'visibilityState' | 'addEventListener'> | undefined = globalThis.document,
): SpeechEngine {
  let finishCurrent: ((result: PlayResult) => void) | null = null
  let turn = 0
  let hasStarted = false
  let settled: Promise<unknown> | null = null

  // Android chỉ bắt đầu nạp danh sách giọng khi có người hỏi. Hỏi sớm để lúc cần thì đã có.
  synth?.getVoices()

  const findVoiceNow = () => (synth ? chooseVoice(synth.getVoices()) : null)

  /** Danh sách giọng nạp chậm ở lần mở đầu, nên chờ một lúc rồi mới kết luận là thiếu. */
  const waitForVoice = (): Promise<SpeechSynthesisVoice | null> => {
    const ready = findVoiceNow()
    if (ready || !synth) return Promise.resolve(ready)
    return new Promise((resolve) => {
      const done = (voice: SpeechSynthesisVoice | null) => {
        clearTimeout(timer)
        synth.removeEventListener?.('voiceschanged', check)
        resolve(voice)
      }
      const check = () => {
        const voice = findVoiceNow()
        if (voice) done(voice)
      }
      const timer = setTimeout(() => done(findVoiceNow()), VOICE_WAIT_MS)
      synth.addEventListener?.('voiceschanged', check)
    })
  }

  const stop = () => {
    turn += 1
    if (!finishCurrent) return
    finishCurrent({ status: 'stopped' })
    synth?.cancel()
    if (hasStarted) return
    const settling = new Promise((resolve) => setTimeout(resolve, SETTLE_MS)).then(() => {
      if (settled !== settling) return
      synth?.cancel()
      settled = null
    })
    settled = settling
  }

  const speakWith = (voice: SpeechSynthesisVoice, text: string, rate: number, pitch: number, target: SpeechSynthesis) =>
    new Promise<PlayResult>((resolve) => {
      const utterance = new SpeechSynthesisUtterance(text)
      utterance.voice = voice
      utterance.lang = voice.lang
      utterance.rate = rate
      utterance.pitch = pitch
      const finish = (result: PlayResult) => {
        if (finishCurrent !== finish) return
        finishCurrent = null
        clearTimeout(timer)
        resolve(result)
      }
      const timer = setTimeout(() => {
        // Nhắc tới utterance ở đây để nó được giữ lại tới khi đọc xong. Chrome có lúc dọn mất nó, và không báo 'end' nữa.
        utterance.onend = null
        const isCurrent = finishCurrent === finish
        finish({ status: 'failed', reason: 'failed' })
        if (isCurrent) target.cancel()
      }, BASE_TIMEOUT_MS + text.length * TIMEOUT_PER_CHAR_MS)
      finishCurrent = finish
      hasStarted = false
      utterance.onstart = () => {
        if (finishCurrent === finish) hasStarted = true
      }
      const spokenAt = Date.now()
      let hasRetried = false
      let isWaiting = false
      utterance.onend = () => {
        const isStray = !hasStarted && !hasRetried && Date.now() - spokenAt < STRAY_END_MS
        if (!isStray || finishCurrent !== finish) return finish({ status: 'ended' })
        hasRetried = true
        isWaiting = true
        target.cancel()
        setTimeout(() => {
          isWaiting = false
          if (finishCurrent === finish) target.speak(utterance)
        }, SETTLE_MS)
      }
      utterance.onerror = (event) => {
        // Tin 'canceled' lúc này là do mình vừa hủy để đọc lại.
        if (!isWaiting) finish(toFailure(event.error))
      }
      target.speak(utterance)
    })

  /**
   * Chuyển sang app khác hay có cuộc gọi thì điện thoại ngắt giọng đọc mà không báo. Quay lại thì đọc tiếp nếu còn được,
   * không thì coi như đã dừng, để màn hình không kẹt ở trạng thái đang đọc.
   */
  page?.addEventListener('visibilitychange', () => {
    if (page.visibilityState !== 'visible' || !synth || !finishCurrent) return
    if (synth.paused) synth.resume()
    else if (hasStarted && !synth.speaking) finishCurrent({ status: 'stopped' })
  })

  const findVietnameseVoice = () => synth?.getVoices().find(isVietnamese)

  return {
    stop,
    hasVietnamese: () => findVietnameseVoice() !== undefined,
    async speakVietnamese(text) {
      stop()
      const voice = findVietnameseVoice()
      if (!synth || !voice) return { status: 'failed', reason: 'no-voice' }
      const myTurn = turn
      while (settled) await settled
      return myTurn === turn ? speakWith(voice, text, 1, 1, synth) : { status: 'stopped' }
    },
    async speak(text, speed, { pitch = 1, pace = 1 } = {}) {
      stop()
      if (!synth) return { status: 'failed', reason: 'unsupported' }
      if (isUntouched()) return { status: 'failed', reason: 'blocked' }
      const myTurn = turn
      // Có sẵn giọng thì gọi speak ngay trong lượt bấm, iOS yêu cầu như vậy.
      const voice = findVoiceNow() ?? (await waitForVoice())
      while (settled) await settled
      if (myTurn !== turn) return { status: 'stopped' }
      if (!voice) return { status: 'failed', reason: 'no-voice' }
      return speakWith(voice, text, speed === 'slow' ? RATES.slow : RATES.normal * pace, pitch, synth)
    },
    async voiceStatus(): Promise<VoiceStatus> {
      if (!synth) return { status: 'unsupported' }
      const voice = await waitForVoice()
      return voice ? { status: 'ready', name: voice.name } : { status: 'missing' }
    },
  }
}
