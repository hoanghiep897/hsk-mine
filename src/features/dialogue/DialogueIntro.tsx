import type { Lesson } from '../../core/content/schema'
import type { findEpisode } from '../../core/content/loadContent'
import { Button } from '../../ui/Button'
import { Scene } from '../../ui/Scene'
import { ExercisePage } from '../../ui/Shell'
import { lessonPath } from '../shared/lessonParts'
import type { DialogueDraft } from './dialogueDraft'
import type { TurnMode } from './LearnerTurn'

type Props = {
  lesson: Lesson
  episode: ReturnType<typeof findEpisode>
  partnerName: string
  /** Đã đóng xong đoạn này ít nhất một lần. */
  hasPlayed: boolean
  /** Lần đóng dở, nếu còn. */
  draft: DialogueDraft | null
  onStart: (mode: TurnMode, shouldSwap?: boolean) => void
  onResume: (draft: DialogueDraft) => void
}

/** Màn mở đầu: tình huống, và chọn cách đóng vai. */
export function DialogueIntro({ lesson, episode, partnerName, hasPlayed, draft, onStart, onResume }: Props) {
  const { dialogue } = lesson
  return (
    <ExercisePage
      title="Đóng vai Minh"
      closeTo={lessonPath(lesson.id)}
      step={0}
      total={dialogue.lines.length}
      isCountHidden
      footer={
        <div className="space-y-2">
          {draft && (
            <Button className="w-full" onClick={() => onResume(draft)}>
              Nói tiếp từ câu {draft.index + 1}/{dialogue.lines.length}
            </Button>
          )}
          {/* Đã đóng một lần thì mời tự nói, vì nhớ ra câu có ích hơn chọn câu. */}
          <Button variant={draft ? 'secondary' : 'primary'} className="w-full" onClick={() => onStart(hasPlayed ? 'tu-noi' : 'chon')}>
            {hasPlayed ? 'Tự nói, không gợi ý' : draft ? 'Bắt đầu lại, có gợi ý' : 'Bắt đầu, có gợi ý'}
          </Button>
          {hasPlayed ? (
            <div className="grid grid-cols-2 gap-2">
              <Button variant="secondary" onClick={() => onStart('chon')}>
                Có gợi ý
              </Button>
              <Button variant="secondary" onClick={() => onStart('chon', true)}>
                Đổi vai
              </Button>
            </div>
          ) : (
            <Button variant="quiet" className="w-full" onClick={() => onStart('tu-noi')}>
              Khó hơn: tự nói, không gợi ý
            </Button>
          )}
        </div>
      }
    >
      <Scene place={episode.place} partner={episode.partner} className="aspect-[400/220] rounded-3xl sideways:hidden" />
      <h2 className="mt-5 text-3xl font-bold">{dialogue.title}</h2>
      <p className="mt-3 text-xl leading-relaxed">{dialogue.situation}</p>
      <p className="mt-3 text-muted">{partnerName} nói trước, bạn đáp lại.</p>
      {hasPlayed && (
        <p className="mt-3 text-muted">Bạn đã đóng đoạn này rồi. Thử tự nói không gợi ý, hoặc đổi sang vai {partnerName}.</p>
      )}
    </ExercisePage>
  )
}
