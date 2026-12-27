import { useState } from 'react'
import { useLearner } from '../../app/learner'
import { findEpisode } from '../../core/content/loadContent'
import type { Lesson } from '../../core/content/schema'
import { doneParts } from '../../core/progress/progress'
import { DialogueDone } from './DialogueDone'
import { findDialogueDraft, removeDialogueDraft, saveDialogueDraft, type DialogueDraft } from './dialogueDraft'
import { DialogueIntro } from './DialogueIntro'
import { DialogueRun } from './DialogueRun'
import type { TurnMode } from './LearnerTurn'

export function DialoguePage({ lesson }: { lesson: Lesson }) {
  const { dialogue } = lesson
  const episode = findEpisode(lesson.id)
  const { finishPart, lessons: progress } = useLearner()
  const [draft] = useState(() => findDialogueDraft(lesson.id, dialogue.lines.length))
  /** Đang ở câu nào, theo cách nào. null là chưa bắt đầu; hết câu là đóng xong. isSwapped: người học nói lời của người kia. */
  const [run, setRun] = useState<DialogueDraft | null>(null)
  const partnerRole = dialogue.roles.find((role) => role.id !== dialogue.learnerRole) ?? dialogue.roles[0]

  const start = (mode: TurnMode, isSwapped = false) => {
    setRun({ index: 0, mode, isSwapped })
    scrollTo(0, 0)
  }
  if (!run) {
    return (
      <DialogueIntro
        lesson={lesson}
        episode={episode}
        partnerName={partnerRole.name}
        hasPlayed={doneParts(progress, lesson.id).includes('hoi-thoai')}
        draft={draft}
        onStart={start}
        onResume={setRun}
      />
    )
  }
  if (run.index >= dialogue.lines.length) {
    return (
      <DialogueDone
        lesson={lesson}
        episode={episode}
        swapLabel={run.isSwapped ? 'Đóng lại vai Minh' : `Đổi vai: bạn là ${partnerRole.name}`}
        onSwap={() => start('chon', !run.isSwapped)}
      />
    )
  }
  const next = () => {
    const following = { ...run, index: run.index + 1 }
    setRun(following)
    if (following.index < dialogue.lines.length) return saveDialogueDraft(lesson.id, following)
    removeDialogueDraft(lesson.id)
    scrollTo(0, 0)
    finishPart(lesson, 'hoi-thoai')
  }
  return (
    <DialogueRun
      lesson={lesson}
      episode={episode}
      index={run.index}
      mode={run.mode}
      learnerRole={run.isSwapped ? partnerRole.id : dialogue.learnerRole}
      onNext={next}
    />
  )
}
