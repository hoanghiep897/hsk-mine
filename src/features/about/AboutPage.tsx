import { useState } from 'react'
import { useLearner } from '../../app/learner'
import { useFeedback } from '../../app/useEffects'
import { usePlayer } from '../../app/usePlayer'
import { aboutMe } from '../../core/content/loadContent'
import { buildSpeech, hasAnswers, interviewItems, type InterviewItem, type SpeechLine } from '../../core/practice/aboutMe'
import { BackLink } from '../../ui/BackLink'
import { Button } from '../../ui/Button'
import { TabPage } from '../../ui/Shell'
import { SayRound } from '../practice/SayRound'
import { PlayFailureNotice } from '../shared/audioMessages'
import { PhraseRow } from '../shared/PhraseRow'
import { PlayAllButton } from '../shared/PlayAllButton'
import { SPEECH_KEEPSAKE } from '../voice/keepsake'
import { Recital } from '../voice/Recital'
import { AboutForm } from './AboutForm'
import { InterviewFront } from './InterviewFront'

const TITLE = 'Tự giới thiệu'
const QUESTIONS = aboutMe.filter(({ ask }) => ask !== null)

type View = 'chon' | 'bai' | 'tung-cau' | 'ca-bai' | 'tra-loi'

function Speech({ speech, onView }: { speech: readonly SpeechLine[]; onView: (view: View) => void }) {
  const player = usePlayer()
  const open = (view: View) => {
    player.stop()
    onView(view)
  }
  return (
    <>
      <PlayFailureNotice failure={player.failure} />
      <PlayAllButton player={player} lines={speech} />
      <ul className="mt-2 divide-y divide-line">
        {speech.map((line) => (
          <PhraseRow key={line.id} phrase={line} player={player} />
        ))}
      </ul>
      <div className="mt-5 grid gap-3">
        <Button onClick={() => open('tung-cau')}>Tập từng câu</Button>
        <Button variant="secondary" onClick={() => open('ca-bai')}>
          Nói liền cả bài
        </Button>
        <Button variant="secondary" onClick={() => open('tra-loi')}>
          Nghe hỏi rồi trả lời
        </Button>
        <Button variant="quiet" onClick={() => open('chon')}>
          Sửa thông tin
        </Button>
      </div>
    </>
  )
}

export function AboutPage() {
  const { settings, updateSettings, finishGame } = useLearner()
  const playEffect = useFeedback()
  const isReady = hasAnswers(aboutMe, settings.about)
  const [view, setView] = useState<View>(isReady ? 'bai' : 'chon')
  const speech = buildSpeech(aboutMe, settings.about)
  const [interview, setInterview] = useState<readonly InterviewItem[]>([])
  const show = (next: View) => {
    if (next === 'tra-loi') setInterview(interviewItems(aboutMe, settings.about))
    setView(next)
    scrollTo(0, 0)
  }
  const finish = (next: View) => {
    playEffect('xong')
    finishGame('/gioi-thieu')
    show(next)
  }

  if (view === 'tung-cau') {
    return (
      <SayRound title={TITLE} items={speech.map((sentence) => ({ id: sentence.id, sentence }))} onClose={() => show('bai')} onDone={() => finish('ca-bai')}>
        {({ sentence }) => (
          <>
            <p className="text-xl font-bold">Nói to bằng tiếng Trung</p>
            <p className="mt-3 text-3xl leading-snug font-bold">{sentence.meaning}</p>
          </>
        )}
      </SayRound>
    )
  }
  if (view === 'ca-bai') return <Recital title={TITLE} keepsake={SPEECH_KEEPSAKE} speech={speech} onClose={() => show('bai')} onDone={() => finish('bai')} />
  if (view === 'tra-loi') {
    return (
      <SayRound title={TITLE} items={interview} onClose={() => show('bai')} onDone={() => finish('bai')}>
        {(item, player) => <InterviewFront item={item} player={player} />}
      </SayRound>
    )
  }
  return (
    <TabPage>
      <BackLink to="/luyen-tap">Luyện tập</BackLink>
      <h1 className="text-4xl font-bold">{TITLE}</h1>
      {view === 'bai' ? (
        <Speech speech={speech} onView={show} />
      ) : (
        <>
          <p className="mt-2 mb-5 text-xl">Chọn vài điều về bạn, app ghép thành một bài nói.</p>
          <AboutForm lines={QUESTIONS} answers={settings.about} onChange={(about) => updateSettings({ about })} />
          <Button className="mt-6 w-full" disabled={!isReady} onClick={() => show('bai')}>
            {isReady ? 'Xem bài của tôi' : 'Chọn ít nhất một mục'}
          </Button>
        </>
      )}
    </TabPage>
  )
}
