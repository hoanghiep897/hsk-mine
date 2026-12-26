import { useSearchParams } from 'react-router'
import { useCallback, useEffect, useRef, useState } from 'react'
import { useLearner } from '../../app/learner'
import { useServices } from '../../app/services'
import { usePlayer } from '../../app/usePlayer'
import { shuffle } from '../../core/practice/quiz'
import { Button, ButtonLink } from '../../ui/Button'
import { ExercisePage, TabPage } from '../../ui/Shell'
import { PlayFailureNotice } from '../shared/audioMessages'
import { forgottenPhrases, learnedPhrases } from '../shared/learned'
import { UtteranceView } from '../shared/PhraseDetails'
import { isClipPlaying } from '../shared/ListenButtons'

/** Khoảng lặng sau lần đọc đầu, đủ để tự nhớ nghĩa hoặc nói theo. */
const THINK_MS = 2500
const NEXT_MS = 1500
/** Nghe hết chừng này câu trong một lần phát thì tính là đã luyện tập hôm nay. */
const ENOUGH_PHRASES = 10
const wait = (milliseconds: number) => new Promise((resolve) => setTimeout(resolve, milliseconds))

/** Địa chỉ mở thẳng danh sách chỉ gồm câu hay quên. */
export const FORGOTTEN_ONLY = '/nghe-lien-tuc?cau=hay-quen'

/** Đọc từng câu hai lần: lần đầu giấu nghĩa, lần sau hiện nghĩa. */
export function NonstopPage() {
  const { cards, finishTask } = useLearner()
  const player = usePlayer()
  const { play, stop } = player
  const [params] = useSearchParams()
  const isForgottenOnly = params.get('cau') === 'hay-quen'
  const [phrases] = useState(() => shuffle(isForgottenOnly ? forgottenPhrases(cards) : learnedPhrases(cards)))
  const [index, setIndex] = useState(0)
  const [isRunning, setIsRunning] = useState(false)
  const [isMeaningShown, setIsMeaningShown] = useState(false)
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
      setIsRunning(true)
      const enough = Math.min(ENOUGH_PHRASES, phrases.length)
      for (let at = from, heard = 1; isActive(); at = (at + 1) % phrases.length, heard++) {
        const phrase = phrases[at]
        setIndex(at)
        setIsMeaningShown(false)
        const first = await play(phrase.id, phrase)
        if (!isActive()) return
        if (first.status === 'failed') return setIsRunning(false)
        await wait(THINK_MS)
        if (!isActive()) return
        setIsMeaningShown(true)
        await play(phrase.id, phrase)
        if (isActive() && heard === enough) finishTask('choi')
        await wait(NEXT_MS)
      }
    },
    [phrases, play, finishTask],
  )
  useEffect(() => () => void (run.current += 1), [])
  const { screen } = useServices()
  useEffect(() => (isRunning ? screen.keepOn() : undefined), [isRunning, screen])

  const phrase = phrases.at(index)
  if (!phrase) {
    return (
      <TabPage>
        <h1 className="text-3xl font-bold">Chưa có câu nào để nghe</h1>
        <p className="my-4 text-xl">Học xong một chặng, các câu của chặng đó sẽ vào đây.</p>
        <ButtonLink isExit to="/">Vào học</ButtonLink>
      </TabPage>
    )
  }
  return (
    <ExercisePage
      title={isForgottenOnly ? 'Câu hay quên' : 'Nghe liên tục'}
      closeTo={isForgottenOnly ? '/so-cau' : '/luyen-tap'}
      step={index}
      total={phrases.length}
      midwayMessage={null}
      footer={
        <div className="flex gap-3">
          <Button className="flex-1" icon={isRunning ? 'stop' : 'play'} onClick={() => (isRunning ? pause() : void start(index))}>
            {isRunning ? 'Tạm dừng' : 'Phát'}
          </Button>
          <Button variant="secondary" onClick={() => void start((index + 1) % phrases.length)}>
            Câu sau
          </Button>
        </div>
      }
    >
      <PlayFailureNotice failure={player.failure} />
      <div className="my-auto">
        {isMeaningShown || !isRunning ? (
          <UtteranceView item={phrase} isPlaying={isClipPlaying(player, phrase.id)} />
        ) : (
          <>
            <p className="text-5xl font-bold">Nghe…</p>
            <p className="mt-3 text-xl text-muted">Nhớ lại nghĩa, hoặc nói theo. Đáp án hiện ngay sau đây.</p>
          </>
        )}
      </div>
      <p className="text-base text-muted">Đừng khóa máy khi nghe, vì trình duyệt có thể dừng đọc.</p>
    </ExercisePage>
  )
}
