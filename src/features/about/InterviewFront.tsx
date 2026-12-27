import { useEffect, useState } from 'react'
import type { Player } from '../../app/usePlayer'
import type { InterviewItem } from '../../core/practice/aboutMe'
import { Button } from '../../ui/Button'
import { Avatar } from '../../ui/Character'
import { BigListenButton } from '../shared/BigListenButton'
import { isClipPlaying } from '../shared/ListenButtons'

/** Nghe người khác hỏi, không có chữ, rồi tự đáp về mình. */
export function InterviewFront({ item: { id, question }, player }: { item: InterviewItem; player: Player }) {
  const { play } = player
  const [isShown, setIsShown] = useState(false)
  useEffect(() => void play(id, question), [play, id, question])
  return (
    <div className="flex flex-col items-center">
      <Avatar id="lan" mood={isClipPlaying(player, id) ? 'noi' : 'vui'} className="size-28 short:size-20 sideways:hidden" />
      <div className="mt-4">
        <BigListenButton player={player} name={id} clip={question} />
      </div>
      <p className="mt-5 text-center text-2xl font-bold text-balance">Nghe hỏi rồi trả lời về bạn</p>
      {isShown ? (
        <div className="mt-3 text-center">
          <p className="text-xl font-medium">{question.pinyin}</p>
          <p className="text-muted">{question.meaning}</p>
        </div>
      ) : (
        <Button variant="quiet" className="mt-2 text-base!" onClick={() => setIsShown(true)}>
          Xem họ hỏi gì
        </Button>
      )}
    </div>
  )
}
