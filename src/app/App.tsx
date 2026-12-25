import { HashRouter, Navigate, Route, Routes } from 'react-router'
import { DialoguePage } from '../features/dialogue/DialoguePage'
import { HomePage } from '../features/home/HomePage'
import { LessonPage } from '../features/lesson/LessonPage'
import { StudyPage } from '../features/lesson/StudyPage'
import { ListeningPage } from '../features/listening/ListeningPage'
import { ReviewPage } from '../features/review/ReviewPage'
import { SettingsPage } from '../features/settings/SettingsPage'
import { LessonRoute } from '../features/shared/LessonRoute'
import { SpeakingPage } from '../features/speaking/SpeakingPage'
import { LessonTonesPage, TonesPage } from '../features/tones/TonesPage'

/** HashRouter chạy được trong Capacitor và khi mở offline mà không cần cấu hình máy chủ. */
export function App() {
  return (
    <HashRouter>
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/luyen-thanh" element={<TonesPage />} />
        <Route path="/on-tap" element={<ReviewPage />} />
        <Route path="/cai-dat" element={<SettingsPage />} />
        <Route path="/bai/:lessonId" element={<LessonRoute page={LessonPage} />} />
        <Route path="/bai/:lessonId/hoc" element={<LessonRoute page={StudyPage} />} />
        <Route path="/bai/:lessonId/thanh" element={<LessonRoute page={LessonTonesPage} />} />
        <Route path="/bai/:lessonId/nghe" element={<LessonRoute page={ListeningPage} />} />
        <Route path="/bai/:lessonId/noi" element={<LessonRoute page={SpeakingPage} />} />
        <Route path="/bai/:lessonId/hoi-thoai" element={<LessonRoute page={DialoguePage} />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </HashRouter>
  )
}
