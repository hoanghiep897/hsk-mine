import { useState } from 'react'
import { createHashRouter, Navigate, Route, RouterProvider, Routes, ScrollRestoration } from 'react-router'
import { AlbumPage } from '../features/album/AlbumPage'
import { DialoguePage } from '../features/dialogue/DialoguePage'
import { HomePage } from '../features/home/HomePage'
import { createLegDrafts, LegDraftsContext } from '../features/leg/drafts'
import { LegPage } from '../features/leg/LegPage'
import { LessonPage } from '../features/lesson/LessonPage'
import { StudyPage } from '../features/lesson/StudyPage'
import { ListeningPage } from '../features/listening/ListeningPage'
import { StageTestPage } from '../features/stageTest/StageTestPage'
import { AboutPage } from '../features/about/AboutPage'
import { CallPage } from '../features/call/CallPage'
import { MissionsPage } from '../features/mission/MissionsPage'
import { OverheardPage } from '../features/overheard/OverheardPage'
import { PhrasebookPage } from '../features/phrasebook/PhrasebookPage'
import { CloseListeningPage } from '../features/practice/CloseListeningPage'
import { NonstopPage } from '../features/practice/NonstopPage'
import { NumbersPage } from '../features/practice/NumbersPage'
import { PatternPage } from '../features/practice/PatternPage'
import { PracticePage } from '../features/practice/PracticePage'
import { ReplyPage } from '../features/practice/ReplyPage'
import { SituationPage } from '../features/practice/SituationPage'
import { SprintPage } from '../features/practice/SprintPage'
import { ReviewPage } from '../features/review/ReviewPage'
import { SettingsPage } from '../features/settings/SettingsPage'
import { LessonRoute } from '../features/shared/LessonRoute'
import { MilestoneToast } from '../features/shared/MilestoneToast'
import { SpeakingPage } from '../features/speaking/SpeakingPage'
import { LessonTonesPage } from '../features/tones/LessonTonesPage'
import { LettersPage } from '../features/tones/LettersPage'
import { TonesPage } from '../features/tones/TonesPage'
import { createTrail, TrailContext, TrailRecorder } from '../ui/navigation'
import { ErrorScreen } from './ErrorScreen'
import { useShortcuts } from './useShortcuts'

function Screens() {
  return (
    <>
      <TrailRecorder />
      {/* Trang mới mở từ đầu trang; lùi lại thì về đúng chỗ đang cuộn. */}
      <ScrollRestoration getKey={scrollKey} />
      <MilestoneToast />
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/album" element={<AlbumPage />} />
        <Route path="/thu-suc/:stageId" element={<StageTestPage />} />
        <Route path="/luyen-tap" element={<PracticePage />} />
        <Route path="/nghe-lien-tuc" element={<NonstopPage />} />
        <Route path="/nghe-len" element={<OverheardPage />} />
        <Route path="/nghe-so" element={<NumbersPage />} />
        <Route path="/nghe-ky" element={<CloseListeningPage />} />
        <Route path="/ghep-cau" element={<PatternPage />} />
        <Route path="/gioi-thieu" element={<AboutPage />} />
        <Route path="/dap-ngay" element={<ReplyPage />} />
        <Route path="/tu-xoay-xo" element={<MissionsPage />} />
        <Route path="/cuoc-goi" element={<CallPage />} />
        <Route path="/tinh-huong" element={<SituationPage />} />
        <Route path="/thu-thach" element={<SprintPage />} />
        <Route path="/so-cau" element={<PhrasebookPage />} />
        <Route path="/luyen-thanh" element={<TonesPage />} />
        <Route path="/phien-am" element={<LettersPage />} />
        <Route path="/on-tap" element={<ReviewPage />} />
        <Route path="/cai-dat" element={<SettingsPage />} />
        <Route path="/bai/:lessonId" element={<LessonRoute page={LessonPage} />} />
        <Route path="/bai/:lessonId/chang/:leg" element={<LessonRoute page={LegPage} />} />
        <Route path="/bai/:lessonId/hoc" element={<LessonRoute page={StudyPage} />} />
        <Route path="/bai/:lessonId/thanh" element={<LessonRoute page={LessonTonesPage} />} />
        <Route path="/bai/:lessonId/nghe" element={<LessonRoute page={ListeningPage} />} />
        <Route path="/bai/:lessonId/noi" element={<LessonRoute page={SpeakingPage} />} />
        <Route path="/bai/:lessonId/hoi-thoai" element={<LessonRoute page={DialoguePage} />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </>
  )
}

/** Địa chỉ dạng # chạy được trong Capacitor và khi mở offline mà không cần cấu hình máy chủ. */
const createRouter = () => createHashRouter([{ path: '*', element: <Screens />, errorElement: <ErrorScreen /> }])

/** Mở từ lối tắt thì mọi trang đều mang khóa 'default', phải thêm địa chỉ để không dùng nhầm vị trí cuộn của trang khác. */
const scrollKey = ({ key, pathname }: { key: string; pathname: string }) => (key === 'default' ? pathname : key)

export function App() {
  const [drafts] = useState(createLegDrafts)
  const [trail] = useState(createTrail)
  const [router] = useState(createRouter)
  useShortcuts()
  return (
    <LegDraftsContext value={drafts}>
      <TrailContext value={trail}>
        <RouterProvider router={router} />
      </TrailContext>
    </LegDraftsContext>
  )
}
