import { useMemo } from 'react'
import { useLearner } from '../../app/learner'
import { lessons, missions } from '../../core/content/loadContent'
import { foundEnds } from '../../core/practice/missions'
import { milestones, type Milestone } from '../../core/progress/milestones'
import { isLessonDone } from '../../core/progress/progress'
import { learnedPhrases } from './learned'

export function useMilestones(): Milestone[] {
  const { cards, days, openedAt, lessons: progress, settings } = useLearner()
  return useMemo(
    () =>
      milestones({
        learned: learnedPhrases(cards).length,
        days,
        episodes: lessons.filter((lesson) => isLessonDone(lesson, progress)).length,
        bestSprint: settings.bestSprint,
        endings: missions.reduce((sum, mission) => sum + foundEnds(mission, settings.endings).length, 0),
        now: openedAt,
      }),
    [cards, days, openedAt, progress, settings.bestSprint, settings.endings],
  )
}
