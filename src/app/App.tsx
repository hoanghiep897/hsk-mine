import { useLayoutEffect, useState } from 'react'
import { HashRouter, Navigate, Route, Routes, useLocation } from 'react-router'
import { AlbumPage } from '../features/album/AlbumPage'
import { DialoguePage } from '../features/dialogue/DialoguePage'
import { HomePage } from '../features/home/HomePage'
import { createLegDrafts, LegDraftsContext } from '../features/leg/drafts'
import { LegPage } from '../features/leg/LegPage'
import { LessonPage } from '../features/lesson/LessonPage'
import { StudyPage } from '../features/lesson/StudyPage'
import { ListeningPage } from '../features/listening/ListeningPage'
import { OverheardPage } from '../features/overheard/OverheardPage'
import { PhrasebookPage } from '../features/phrasebook/PhrasebookPage'
import { NonstopPage } from '../features/practice/NonstopPage'
import { NumbersPage } from '../features/practice/NumbersPage'
import { PatternPage } from '../features/practice/PatternPage'
import { PracticePage } from '../features/practice/PracticePage'
import { SituationPage } from '../features/practice/SituationPage'
import { SprintPage } from '../features/practice/SprintPage'
import { ReviewPage } from '../features/review/ReviewPage'
import { SettingsPage } from '../features/settings/SettingsPage'
import { LessonRoute } from '../features/shared/LessonRoute'
import { MilestoneToast } from '../features/shared/MilestoneToast'
import { SpeakingPage } from '../features/speaking/SpeakingPage'
import { LessonTonesPage, TonesPage } from '../features/tones/TonesPage'
import { useShortcuts } from './useShortcuts'

/** Trang mới luôn mở từ đầu trang, không giữ vị trí cuộn của trang trước. */
function ScrollToTop() {
  const { pathname } = useLocation()
  // Có ngoặc nhọn vì Chrome mới trả về Promise từ scrollTo, mà effect chỉ được trả về hàm dọn dẹp.
  useLayoutEffect(() => {
    scrollTo(0, 0)
  }, [pathname])
  return null
}

/** HashRouter chạy được trong Capacitor và khi mở offline mà không cần cấu hình máy chủ. */
export function App() {
  const [drafts] = useState(createLegDrafts)
  useShortcuts()
  return (
    <LegDraftsContext value={drafts}>
      <HashRouter>
        <ScrollToTop />
        <MilestoneToast />
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/album" element={<AlbumPage />} />
          <Route path="/luyen-tap" element={<PracticePage />} />
          <Route path="/nghe-lien-tuc" element={<NonstopPage />} />
          <Route path="/nghe-len" element={<OverheardPage />} />
          <Route path="/nghe-so" element={<NumbersPage />} />
          <Route path="/ghep-cau" element={<PatternPage />} />
          <Route path="/tinh-huong" element={<SituationPage />} />
          <Route path="/thu-thach" element={<SprintPage />} />
          <Route path="/so-cau" element={<PhrasebookPage />} />
          <Route path="/luyen-thanh" element={<TonesPage />} />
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
      </HashRouter>
    </LegDraftsContext>
  )
}
