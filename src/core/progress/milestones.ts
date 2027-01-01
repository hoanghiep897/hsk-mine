import { currentStreak, longestStreak } from './progress'

export type MilestoneKind = 'cau' | 'ngay' | 'tap' | 'thu-thach' | 'ket-cuc'
export type Milestone = { id: string; kind: MilestoneKind; title: string; value: number; target: number; isReached: boolean }
export type MilestoneInput = { learned: number; days: readonly string[]; episodes: number; bestSprint: number; /** Số kết cục đã gặp trong Tự xoay xở. */ endings: number; now: Date }

const TARGETS: Readonly<Record<MilestoneKind, readonly number[]>> = {
  cau: [10, 30, 60, 120, 160, 200, 240],
  ngay: [3, 7, 14, 30, 60, 100],
  tap: [1, 6, 12, 16, 20, 24],
  'thu-thach': [10, 20, 30],
  'ket-cuc': [1, 10, 25, 50],
}
const TITLES: Readonly<Record<MilestoneKind, (target: number) => string>> = {
  cau: (target) => `Biết ${target} câu`,
  ngay: (target) => `Học ${target} ngày liền`,
  tap: (target) => (target === 1 ? 'Xong tập đầu tiên' : `Xong ${target} tập`),
  'thu-thach': (target) => `${target} câu trong 60 giây`,
  'ket-cuc': (target) => (target === 1 ? 'Xoay xở xong một chuyện' : `Gặp ${target} kết cục`),
}
const KINDS = Object.keys(TARGETS) as MilestoneKind[]

/** Cột mốc tính thẳng từ tiến độ, không lưu riêng nên không bao giờ lệch. */
export function milestones({ learned, days, episodes, bestSprint, endings, now }: MilestoneInput): Milestone[] {
  const values: Readonly<Record<MilestoneKind, number>> = {
    cau: learned, ngay: longestStreak(days), tap: episodes, 'thu-thach': bestSprint, 'ket-cuc': endings,
  }
  // Mốc đã đạt thì giữ mãi, còn đang tiến tới mốc sau thì phải đếm từ chuỗi hiện tại.
  const underWay = { ...values, ngay: currentStreak(days, now) }
  return KINDS.flatMap((kind) =>
    TARGETS[kind].map((target) => ({
      id: `${kind}-${target}`,
      kind,
      title: TITLES[kind](target),
      value: values[kind] >= target ? target : underWay[kind],
      target,
      isReached: values[kind] >= target,
    })),
  )
}

/** Chỉ hiện mốc đã đạt và mốc kế tiếp của mỗi loại, để danh sách không dài và xa vời. */
export function visibleMilestones(items: readonly Milestone[]): Milestone[] {
  return KINDS.flatMap((kind) => {
    const sameKind = items.filter((item) => item.kind === kind)
    return [...sameKind.filter((item) => item.isReached), ...sameKind.filter((item) => !item.isReached).slice(0, 1)]
  })
}

/** Nhiều mốc cùng lúc là do vừa nhập file sao lưu, không phải vừa đạt được. */
const MAX_NEW_AT_ONCE = 3

/** Cột mốc vừa đạt giữa hai lần tính, để chúc mừng đúng lúc. */
export function newlyReached(before: readonly Milestone[], after: readonly Milestone[]): Milestone | undefined {
  const known = new Set(before.filter((item) => item.isReached).map((item) => item.id))
  const fresh = after.filter((item) => item.isReached && !known.has(item.id))
  return fresh.length <= MAX_NEW_AT_ONCE ? fresh.at(-1) : undefined
}

/** Cột mốc gần đạt nhất. Người mới tinh thì chưa gợi ý, để trang chủ gọn. */
export function nearestMilestone(items: readonly Milestone[]): Milestone | undefined {
  if (items.every((item) => item.value === 0)) return undefined
  return items
    .filter((item) => !item.isReached)
    .toSorted((a, b) => b.value / b.target - a.value / a.target || a.target - b.target)[0]
}
