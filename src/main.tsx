import '@fontsource/alegreya-sans/400.css'
import '@fontsource/alegreya-sans/500.css'
import '@fontsource/alegreya-sans/700.css'
import './index.css'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { App } from './app/App'
import { LearnerProvider } from './app/learner'
import { createWebServices, ServicesContext } from './app/services'
import { UpdateBanner } from './app/UpdateBanner'
import { DEFAULT_SETTINGS, type Snapshot } from './core/progress/backup'
import { createProgressStore, type ProgressStore } from './platform/storage/progressStore'

const EMPTY: Snapshot = { cards: [], lessons: [], days: [], settings: DEFAULT_SETTINGS }

async function openProgress(): Promise<{ store: ProgressStore | null; initial: Snapshot }> {
  try {
    const store = await createProgressStore()
    return { store, initial: await store.load() }
  } catch (cause) {
    console.error('Không mở được IndexedDB', cause)
    return { store: null, initial: EMPTY }
  }
}

const root = document.getElementById('root')
if (!root) throw new Error('Thiếu phần tử #root')

// Tạo trước khi chờ dữ liệu, để không lỡ lời mời cài app của trình duyệt.
const services = createWebServices()
const { store, initial } = await openProgress()
// Xin trình duyệt đừng tự xóa dữ liệu. Bị từ chối cũng không ảnh hưởng việc học.
void navigator.storage?.persist?.().catch((cause: unknown) => console.warn('Không xin được lưu lâu dài', cause))

createRoot(root).render(
  <StrictMode>
    <ServicesContext value={services}>
      <LearnerProvider initial={initial} store={store}>
        <UpdateBanner />
        <App />
      </LearnerProvider>
    </ServicesContext>
  </StrictMode>,
)
