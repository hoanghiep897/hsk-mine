import { useCallback, useEffect, useRef, useState } from 'react'
import type { Player } from '../../app/usePlayer'
import type { Utterance } from '../../core/content/schema'
import type { Settings } from '../../core/progress/backup'

/** Khoảng lặng sau lần đọc đầu, đủ để tự nhớ nghĩa hoặc nói theo. */
const THINK_MS = 2500
const NEXT_MS = 1500
/** Hội thoại thì người kia đáp gần như ngay. */
const TALK_GAP_MS = 500
/** Tập nói: thời gian nhớ ra câu, cộng thêm thời gian nói từng chữ. */
const RECALL_MS = 2000
const PER_CHAR_MS = 350
/** Nghe hết chừng này câu trong một lần phát thì tính là đã luyện tập hôm nay. */
const ENOUGH_PHRASES = 10
/** Lâu vậy mà không chạm máy thì chắc đã ngủ quên: dừng, để máy không đọc và sáng màn cả đêm. */
const IDLE_MINUTES = 30
const MINUTE_MS = 60_000
const wait = (milliseconds: number) => new Promise((resolve) => setTimeout(resolve, milliseconds))

export type NonstopMode = Settings['nonstop']
type Options = { mode: NonstopMode; readsMeaning: boolean; onEnough: () => void }

/** Đọc hết câu này sang câu khác. `isRevealed` là đã tới lúc hiện đáp án của câu đang đọc. */
export function useNonstop({ play, playMeaning, stop }: Player, phrases: readonly Utterance[], { mode, readsMeaning, onEnough }: Options) {
  const [index, setIndex] = useState(0)
  const [isRunning, setIsRunning] = useState(false)
  const [isRevealed, setIsRevealed] = useState(false)
  const [isIdle, setIsIdle] = useState(false)
  const run = useRef(0)

  const pause = useCallback(() => {
    run.current += 1
    stop()
    setIsRunning(false)
  }, [stop])

  const start = useCallback(
    async (from: number) => {
      run.current += 1
      const mine = run.current
      const isActive = () => run.current === mine
      const meaningOf = (phrase: Utterance) => (readsMeaning ? playMeaning(phrase.meaning) : Promise.resolve(null))
      const listen = async (phrase: Utterance) => (await play(phrase.id, phrase)).status !== 'failed'
      /** Phần trước khi hiện đáp án. Trả về false khi máy không đọc được. */
      const ask = async (phrase: Utterance) => {
        if (mode === 'noi') {
          await meaningOf(phrase)
          if (isActive()) await wait(RECALL_MS + phrase.hanzi.length * PER_CHAR_MS)
          return true
        }
        const isHeard = await listen(phrase)
        if (isHeard && isActive()) await wait(THINK_MS)
        return isHeard
      }
      const answer = async (phrase: Utterance) => {
        setIsRevealed(true)
        if (mode === 'thoai') {
          const isHeard = await listen(phrase)
          if (isHeard && isActive()) await meaningOf(phrase)
          return isHeard
        }
        if (mode === 'nghe') await meaningOf(phrase)
        return !isActive() || listen(phrase)
      }

      setIsRunning(true)
      setIsIdle(false)
      const stopAt = Date.now() + IDLE_MINUTES * MINUTE_MS
      const enough = Math.min(ENOUGH_PHRASES, phrases.length)
      for (let at = from, heard = 1; isActive(); at = (at + 1) % phrases.length, heard++) {
        setIndex(at)
        setIsRevealed(false)
        const canGoOn = mode === 'thoai' || (await ask(phrases[at]))
        if (!isActive()) return
        if (!canGoOn || !(await answer(phrases[at]))) return setIsRunning(false)
        if (isActive() && heard === enough) onEnough()
        if (isActive() && Date.now() >= stopAt) {
          setIsIdle(true)
          return setIsRunning(false)
        }
        await wait(mode === 'thoai' ? TALK_GAP_MS : NEXT_MS)
      }
    },
    [mode, onEnough, phrases, play, playMeaning, readsMeaning],
  )
  useEffect(() => () => void (run.current += 1), [])
  return { index, isRunning, isRevealed, isIdle, start, pause }
}
