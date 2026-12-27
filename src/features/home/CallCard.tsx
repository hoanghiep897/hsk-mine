import { Link } from 'react-router'
import { useLearner } from '../../app/learner'
import { calls, lessons, lineIndex } from '../../core/content/loadContent'
import { isCallWaiting, nextCall, openCalls } from '../../core/practice/calls'
import { Avatar } from '../../ui/Character'
import { Icon } from '../../ui/icons'
import { learnedPhrases } from '../shared/learned'

/** Mỗi ngày một người trong truyện gọi tới. Nghe máy hoặc bấm "Để sau" thì hôm nay thôi. */
export function CallCard() {
  const { cards, settings } = useLearner()
  const now = new Date()
  if (!isCallWaiting(settings.lastCallDay, now)) return null
  const call = nextCall(openCalls(calls, lineIndex, lessons, learnedPhrases(cards)), settings.calls, now)
  if (!call) return null
  return (
    <Link to="/cuoc-goi" className="mt-5 flex items-center gap-4 rounded-3xl bg-call p-4 text-white transition-transform active:scale-[0.98]">
      <Avatar id={call.caller.character} className="size-14 shrink-0" />
      <span className="min-w-0 flex-1">
        <span className="block text-lg leading-tight font-bold">{call.caller.name}</span>
        <span className="block text-base">đang gọi cho bạn</span>
      </span>
      <span className="ringing grid size-12 shrink-0 place-items-center rounded-full bg-[#1f8a55]">
        <Icon name="phone" />
      </span>
    </Link>
  )
}
