import { useLearner } from '../../app/learner'
import type { Mission } from '../../core/content/schema'
import { foundEnds } from '../../core/practice/missions'
import { Icon } from '../../ui/icons'

/** Kết cục đã gặp thì hiện tên, chưa gặp thì để trống cho người học tò mò. */
export function EndingList({ mission }: { mission: Mission }) {
  const { settings } = useLearner()
  const found = foundEnds(mission, settings.endings)
  return (
    <section className="mt-6">
      <h2 className="text-xl font-bold">
        Đã gặp {found.length}/{mission.ends.length} kết cục
      </h2>
      <ul className="mt-2 divide-y divide-line">
        {mission.ends.map((end) => {
          const isFound = found.includes(end)
          return (
            <li key={end.id} className={`flex min-h-12 items-center gap-3 py-2 text-lg ${isFound ? '' : 'text-muted'}`}>
              <Icon name={isFound ? 'check' : 'path'} className={`size-5 shrink-0 ${isFound ? 'text-good' : ''}`} />
              {isFound ? end.title : 'Chưa gặp'}
            </li>
          )
        })}
      </ul>
    </section>
  )
}
