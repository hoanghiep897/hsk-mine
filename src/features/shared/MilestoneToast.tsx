import { useEffect, useRef, useState } from 'react'
import { newlyReached, type Milestone } from '../../core/progress/milestones'
import { Icon } from '../../ui/icons'
import { useMilestones } from './useMilestones'

const SHOW_MS = 4500

/** Báo cột mốc ngay lúc vừa đạt. Không chặn thao tác bên dưới. */
export function MilestoneToast() {
  const items = useMilestones()
  const previous = useRef(items)
  const [milestone, setMilestone] = useState<Milestone | null>(null)

  useEffect(() => {
    const fresh = newlyReached(previous.current, items)
    previous.current = items
    if (fresh) setMilestone(fresh)
  }, [items])

  useEffect(() => {
    if (!milestone) return
    const timer = setTimeout(() => setMilestone(null), SHOW_MS)
    return () => clearTimeout(timer)
  }, [milestone])

  return (
    <div role="status" className="pointer-events-none fixed inset-x-0 top-0 z-10 px-5 pt-[max(0.75rem,env(safe-area-inset-top))]">
      {milestone && (
        <div key={milestone.id} className="pop-in mx-auto flex w-fit max-w-full items-center gap-3 rounded-full bg-sun py-2 pr-6 pl-2 text-[#231f2e] shadow-lg">
          <span className="grid size-11 shrink-0 place-items-center rounded-full bg-[#231f2e] text-sun">
            <Icon name="star" />
          </span>
          <span className="leading-tight">
            <span className="block text-base">Cột mốc mới</span>
            <span className="block text-lg font-bold">{milestone.title}</span>
          </span>
        </div>
      )}
    </div>
  )
}
