import { openDB, type DBSchema, type IDBPDatabase } from 'idb'
import { DEFAULT_SETTINGS, settingsSchema, type Settings, type Snapshot } from '../../core/progress/backup'
import type { LessonProgress } from '../../core/progress/progress'
import type { ReviewCard } from '../../core/srs/scheduler'

export interface ProgressStore {
  load(): Promise<Snapshot>
  /** Ghi thẻ đã ôn. */
  saveCard(card: ReviewCard): Promise<void>
  /** Thêm thẻ mới, bỏ qua thẻ đã có để không mất lịch ôn. */
  addCards(cards: readonly ReviewCard[]): Promise<void>
  saveLesson(progress: LessonProgress): Promise<void>
  addDay(day: string): Promise<void>
  saveSettings(settings: Settings): Promise<void>
  /** Thay toàn bộ dữ liệu trong một giao dịch: lỗi giữa chừng thì giữ nguyên dữ liệu cũ. */
  replaceAll(snapshot: Snapshot): Promise<void>
}

interface Schema extends DBSchema {
  cards: { key: string; value: ReviewCard }
  lessons: { key: string; value: LessonProgress }
  days: { key: string; value: { day: string } }
  settings: { key: string; value: Settings }
}

const DB_VERSION = 1
const SETTINGS_KEY = 'main'
const ALL_STORES = ['cards', 'lessons', 'days', 'settings'] as const

function open(name: string): Promise<IDBPDatabase<Schema>> {
  return openDB<Schema>(name, DB_VERSION, {
    upgrade(db) {
      db.createObjectStore('cards', { keyPath: 'id' })
      db.createObjectStore('lessons', { keyPath: 'lessonId' })
      db.createObjectStore('days', { keyPath: 'day' })
      db.createObjectStore('settings')
    },
  })
}

export async function createProgressStore(name = 'nghe-noi'): Promise<ProgressStore> {
  const db = await open(name)
  return {
    async load() {
      const [cards, lessons, days, settings] = await Promise.all([
        db.getAll('cards'),
        db.getAll('lessons'),
        db.getAllKeys('days'),
        db.get('settings', SETTINGS_KEY),
      ])
      const parsed = settingsSchema.safeParse(settings)
      return { cards, lessons, days, settings: parsed.success ? parsed.data : DEFAULT_SETTINGS }
    },
    async saveCard(card) {
      await db.put('cards', card)
    },
    async addCards(cards) {
      const tx = db.transaction('cards', 'readwrite')
      const existing = new Set(await tx.store.getAllKeys())
      await Promise.all(cards.filter((card) => !existing.has(card.id)).map((card) => tx.store.add(card)))
      await tx.done
    },
    async saveLesson(progress) {
      await db.put('lessons', progress)
    },
    async addDay(day) {
      await db.put('days', { day })
    },
    async saveSettings(settings) {
      await db.put('settings', settings, SETTINGS_KEY)
    },
    async replaceAll({ cards, lessons, days, settings }) {
      const tx = db.transaction(ALL_STORES, 'readwrite')
      await Promise.all([
        ...ALL_STORES.map((store) => tx.objectStore(store).clear()),
        ...cards.map((card) => tx.objectStore('cards').put(card)),
        ...lessons.map((lesson) => tx.objectStore('lessons').put(lesson)),
        ...days.map((day) => tx.objectStore('days').put({ day })),
        tx.objectStore('settings').put(settings, SETTINGS_KEY),
      ])
      await tx.done
    },
  }
}
