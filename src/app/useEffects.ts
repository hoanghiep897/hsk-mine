import { useCallback } from 'react'
import type { Effect } from '../platform/sfx/sfx'
import { useLearner } from './learner'
import { useServices } from './services'

/** Âm báo và rung khi trả lời. Mỗi thứ tắt riêng được trong Cài đặt. */
export function useFeedback(): (effect: Effect) => void {
  const { effects, haptics } = useServices()
  const { sounds, vibration } = useLearner().settings
  return useCallback(
    (effect) => {
      if (sounds) effects.play(effect)
      if (vibration) haptics.play(effect)
    },
    [effects, haptics, sounds, vibration],
  )
}
