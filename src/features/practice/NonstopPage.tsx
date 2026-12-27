import { useCallback, useEffect, useState } from 'react'
import { useSearchParams } from 'react-router'
import { useLearner } from '../../app/learner'
import { useServices } from '../../app/services'
import { usePlayer } from '../../app/usePlayer'
import type { Utterance } from '../../core/content/schema'
import { talkLines } from '../../core/practice/talks'
import { weakFirst } from '../../core/practice/weakFirst'
import { Button, ButtonLink } from '../../ui/Button'
import { Avatar } from '../../ui/Character'
import { Choices } from '../../ui/Choices'
import { Notice } from '../../ui/Notice'
import { ExercisePage, TabPage } from '../../ui/Shell'
import { Switch } from '../../ui/Switch'
import { PlayFailureNotice } from '../shared/audioMessages'
import { forgottenPhrases, learnedPhrases } from '../shared/learned'
import { UtteranceView } from '../shared/PhraseDetails'
import { isClipPlaying } from '../shared/ListenButtons'
import { finishedTalks, type NonstopLine } from './finishedTalks'
import { useNonstop, type NonstopMode } from './useNonstop'

const MODES: readonly { value: NonstopMode; label: string; hint: string }[] = [
  { value: 'nghe', label: 'Nghe hiểu', hint: 'Nghe tiếng Trung, tự nhớ nghĩa, rồi nghe lại.' },
  { value: 'noi', label: 'Tập nói', hint: 'Có nghĩa tiếng Việt, bạn tự nói, rồi nghe câu mẫu.' },
  { value: 'thoai', label: 'Hội thoại', hint: 'Nghe lại hội thoại các tập đã xong và các đoạn Nghe lén đã nghe.' },
]

/** Địa chỉ mở thẳng danh sách chỉ gồm câu hay quên. */
export const FORGOTTEN_ONLY = '/nghe-lien-tuc?cau=hay-quen'

/** Chọn cách nghe, chỉ hiện khi đang dừng. */
function NonstopOptions({ mode, hasTalks }: { mode: NonstopMode; hasTalks: boolean }) {
  const { settings, updateSettings } = useLearner()
  const { speech } = useServices()
  const { readsMeaning } = settings
  return (
    <div className="my-4 short:my-2">
      <Choices
        name="nonstop"
        options={MODES.filter(({ value }) => hasTalks || value !== 'thoai')}
        value={mode}
        onChange={(nonstop) => updateSettings({ nonstop })}
      />
      <p className="mt-2 text-base text-muted">{MODES.find(({ value }) => value === mode)?.hint}</p>
      {speech.hasVietnamese() && (
        <Switch
          label="Đọc cả nghĩa tiếng Việt"
          isOn={readsMeaning}
          onToggle={() => updateSettings({ readsMeaning: !readsMeaning })}
        />
      )}
    </div>
  )
}

/** Ai đang nói, trong tập nào. */
function Speaker({ line, isPlaying }: { line: NonstopLine; isPlaying: boolean }) {
  return (
    <div className="mb-4 flex items-center gap-3 short:mb-2">
      <Avatar id={line.speaker} mood={isPlaying ? 'noi' : 'vui'} className="size-16 shrink-0 short:size-12" />
      <p className="text-base text-muted">
        Tập {line.talk.order}
        <span className="block text-lg leading-tight font-bold text-ink">{line.talk.title}</span>
      </p>
    </div>
  )
}

type SessionProps = {
  items: readonly Utterance[]
  talks: readonly NonstopLine[]
  mode: NonstopMode
  isForgottenOnly: boolean
}

function NonstopSession({ items, talks, mode, isForgottenOnly }: SessionProps) {
  const { finishTask, settings } = useLearner()
  const player = usePlayer()
  const { screen } = useServices()
  const onEnough = useCallback(() => finishTask('choi'), [finishTask])
  const { index, isRunning, isRevealed, isIdle, start, pause } = useNonstop(player, items, { mode, readsMeaning: settings.readsMeaning, onEnough })
  const [hasStarted, setHasStarted] = useState(false)
  const play = (from: number) => {
    setHasStarted(true)
    void start(from)
  }
  useEffect(() => (isRunning ? screen.keepOn() : undefined), [isRunning, screen])

  const item = items[index]
  const isPlaying = isClipPlaying(player, item.id)
  const isTalk = mode === 'thoai'
  const nextTalk = talks.findIndex(({ talk }, at) => at > index && talk !== talks[index]?.talk)
  const skipTo = isTalk ? Math.max(0, nextTalk) : (index + 1) % items.length
  const talkCount = new Set(talks.map(({ talk }) => talk)).size
  return (
    <ExercisePage
      title={isForgottenOnly ? 'Câu hay quên' : 'Nghe liên tục'}
      closeTo={isForgottenOnly ? '/so-cau' : '/luyen-tap'}
      step={index}
      total={items.length}
      midwayMessage={null}
      footer={
        <div className="flex gap-3">
          <Button className="flex-1" icon={isRunning ? 'stop' : 'play'} onClick={() => (isRunning ? pause() : play(index))}>
            {isRunning ? 'Tạm dừng' : 'Phát'}
          </Button>
          {hasStarted && (
            <Button variant="secondary" onClick={() => play(skipTo)}>
              {isTalk ? 'Đoạn sau' : 'Câu sau'}
            </Button>
          )}
        </div>
      }
    >
      <PlayFailureNotice failure={player.failure} />
      <div className="my-auto">
        {!hasStarted ? (
          <>
            <p className="text-3xl font-bold">{isTalk ? `${talkCount} đoạn` : `${items.length} câu`} đang chờ bạn</p>
            {!isTalk && <p className="mt-2 text-xl text-muted">Câu bạn nhớ chưa chắc được đọc trước.</p>}
          </>
        ) : isRevealed || !isRunning ? (
          <>
            {isTalk && <Speaker line={talks[index]} isPlaying={isPlaying} />}
            <UtteranceView item={item} isPlaying={isPlaying} />
          </>
        ) : mode === 'noi' ? (
          <>
            <p className="text-4xl leading-tight font-bold">{item.meaning}</p>
            <p className="mt-3 text-xl text-muted">Bạn nói đi. Câu mẫu đọc ngay sau đây.</p>
          </>
        ) : (
          <>
            <p className="text-5xl font-bold">Nghe…</p>
            <p className="mt-3 text-xl text-muted">Nhớ lại nghĩa, hoặc nói theo. Đáp án hiện ngay sau đây.</p>
          </>
        )}
      </div>
      {isRunning && (
        <Button variant="quiet" className="w-full" onClick={() => play(index)}>
          Nghe lại câu này
        </Button>
      )}
      {isIdle && <Notice title="Đã tự dừng"><p>30 phút rồi bạn chưa chạm máy. Bấm Phát để nghe tiếp.</p></Notice>}
      {!isRunning && <NonstopOptions mode={mode} hasTalks={talks.length > 0} />}
      <p className="text-base text-muted">Đừng khóa máy khi nghe, vì trình duyệt có thể dừng đọc.</p>
    </ExercisePage>
  )
}

/** Đọc từng câu: lần đầu giấu đáp án, để người học tự nhớ, rồi mới hiện. Hoặc nghe lại hội thoại một mạch. */
export function NonstopPage() {
  const { cards, lessons: progress, settings } = useLearner()
  const [params] = useSearchParams()
  const isForgottenOnly = params.get('cau') === 'hay-quen'
  const [phrases] = useState(() => weakFirst(isForgottenOnly ? forgottenPhrases(cards) : learnedPhrases(cards), cards))
  const [talks] = useState(() => (isForgottenOnly ? [] : talkLines(finishedTalks(progress, settings.heard))))
  const mode = settings.nonstop === 'thoai' && talks.length === 0 ? 'nghe' : settings.nonstop

  if (phrases.length === 0) {
    return (
      <TabPage>
        <h1 className="text-3xl font-bold">Chưa có câu nào để nghe</h1>
        <p className="my-4 text-xl">Học xong một chặng, các câu của chặng đó sẽ vào đây.</p>
        <ButtonLink isExit to="/">Vào học</ButtonLink>
      </TabPage>
    )
  }
  const isTalk = mode === 'thoai'
  // Đổi giữa câu lẻ và hội thoại là đổi cả danh sách, nên bắt đầu lại từ đầu.
  return (
    <NonstopSession key={isTalk ? 'thoai' : 'cau'} items={isTalk ? talks : phrases} talks={talks} mode={mode} isForgottenOnly={isForgottenOnly} />
  )
}
