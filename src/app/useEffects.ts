import { useCallback } from 'react'
import type { Effect } from '../platform/sfx/sfx'
import { useLearner } from './learner'
import { useServices } from './services'

/** Phát âm báo, trừ khi người học đã tắt trong Cài đặt. */
export function useSoundEffect(): (effect: Effect) => void {
  const { effects } = useServices()
  const { sounds } = useLearner().settings
  return useCallback((effect) => sounds && effects.play(effect), [effects, sounds])
}
