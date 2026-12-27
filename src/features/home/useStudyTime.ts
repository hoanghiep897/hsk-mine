import { useLearner } from '../../app/learner'
import { useServices } from '../../app/services'
import { studyMinutes } from '../../core/progress/studyTime'

type StudyTime = {
  today: number
  week: number
  /** Mục tiêu mỗi ngày, 0 là không đặt. */
  goal: number
  /** Còn bao nhiêu phút nữa mới đủ mục tiêu. */
  left: number
}

/** Số phút đã học, so với mục tiêu trong Cài đặt. */
export function useStudyTime(now: Date): StudyTime {
  const { settings } = useLearner()
  const { clock } = useServices()
  const { today, week } = studyMinutes(clock.read(), now)
  const goal = Number(settings.goal)
  return { today, week, goal, left: Math.max(0, goal - today) }
}
