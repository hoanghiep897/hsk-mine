import { Link } from 'react-router'
import { useLearner } from '../../app/learner'
import { findEpisode, lessons } from '../../core/content/loadContent'
import type { Lesson } from '../../core/content/schema'
import { visibleMilestones, type Milestone, type MilestoneKind } from '../../core/progress/milestones'
import { isLessonDone } from '../../core/progress/progress'
import { Icon, type IconName } from '../../ui/icons'
import { Scene } from '../../ui/Scene'
import { TabPage } from '../../ui/Shell'
import { lessonPath } from '../shared/lessonParts'
import { useMilestones } from '../shared/useMilestones'

const KIND_ICONS: Readonly<Record<MilestoneKind, IconName>> = { cau: 'book', ngay: 'flame', tap: 'star', 'thu-thach': 'play' }

function Postcard({ lesson }: { lesson: Lesson }) {
  const { lessons: progress } = useLearner()
  const episode = findEpisode(lesson.id)
  const isDone = isLessonDone(lesson, progress)
  return (
    <li>
      <Link to={lessonPath(lesson.id)} className="block rounded-xl bg-surface p-2 pb-3 transition-transform active:scale-[0.98]">
        <Scene
          place={episode.place}
          partner={episode.partner}
          minhMood={isDone ? 'mung' : 'vui'}
          partnerMood={isDone ? 'mung' : 'vui'}
          className={`aspect-[400/220] rounded-lg ${isDone ? '' : 'opacity-35 grayscale'}`}
        />
        <span className="mt-2 block leading-tight font-bold">{episode.title}</span>
        <span className="block text-base text-muted">{isDone ? `Tập ${lesson.order}` : 'Chưa xong'}</span>
      </Link>
    </li>
  )
}

function MilestoneRow({ item }: { item: Milestone }) {
  return (
    <li className="flex items-center gap-4 py-3">
      <span className={`grid size-12 place-items-center rounded-full ${item.isReached ? 'bg-sun text-[#231f2e]' : 'bg-sunken text-muted'}`}>
        <Icon name={KIND_ICONS[item.kind]} />
      </span>
      <span className="flex-1">
        <span className="block text-lg leading-tight font-bold">{item.title}</span>
        {item.isReached ? (
          <span className="text-base text-muted">Đã đạt</span>
        ) : (
          <span className="mt-2 flex items-center gap-3 text-base text-muted">
            <span className="h-2 flex-1 overflow-hidden rounded-full bg-sunken">
              <span className="block h-full rounded-full bg-brand" style={{ width: `${(item.value / item.target) * 100}%` }} />
            </span>
            <span className="tabular-nums">
              {item.value}/{item.target}
            </span>
          </span>
        )}
      </span>
    </li>
  )
}

export function AlbumPage() {
  const items = useMilestones()
  return (
    <TabPage>
      <Link to="/" className="-ml-2 inline-flex min-h-12 items-center gap-1 text-muted">
        <Icon name="back" className="size-5" />
        Trang chủ
      </Link>
      <h1 className="text-4xl font-bold">Album của Minh</h1>
      <p className="mt-2 text-xl">Xong mỗi tập, tấm bưu thiếp của tập đó hiện màu.</p>
      <ul className="mt-5 grid grid-cols-2 gap-3">
        {lessons.map((lesson) => (
          <Postcard key={lesson.id} lesson={lesson} />
        ))}
      </ul>
      <h2 className="mt-8 text-2xl font-bold">Cột mốc</h2>
      <ul className="mt-2 divide-y divide-line">
        {visibleMilestones(items).map((item) => (
          <MilestoneRow key={item.id} item={item} />
        ))}
      </ul>
    </TabPage>
  )
}
