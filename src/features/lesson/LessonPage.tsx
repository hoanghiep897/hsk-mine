import { Link } from 'react-router'
import { useLearner } from '../../app/learner'
import { findEpisode } from '../../core/content/loadContent'
import type { Episode, Lesson } from '../../core/content/schema'
import { doneParts, extraParts, nextPathPart, PATH_PARTS, type PathPart } from '../../core/progress/progress'
import { Avatar } from '../../ui/Character'
import { Icon } from '../../ui/icons'
import { Scene } from '../../ui/Scene'
import { TabPage } from '../../ui/Shell'
import { EXTRA_INFO, extraPath, pathPartPath, pathPartTitle } from '../shared/lessonParts'

type NodeState = 'xong' | 'tiep' | 'sau'

function nodeDetail(episode: Episode, part: PathPart, lesson: Lesson): string {
  if (part === 'hoi-thoai') return lesson.dialogue.title
  return `${episode.legs[PATH_PARTS.indexOf(part)].phrases.length} câu mới`
}

function PathNode({ lesson, episode, part, state }: { lesson: Lesson; episode: Episode; part: PathPart; state: NodeState }) {
  const isNext = state === 'tiep'
  return (
    <li className="relative pb-3 pl-16 last:pb-0 not-last:before:absolute not-last:before:top-12 not-last:before:bottom-0 not-last:before:left-[1.4rem] not-last:before:w-1 not-last:before:rounded-full not-last:before:bg-line">
      <span
        className={`absolute top-3 left-0 grid size-12 place-items-center rounded-full text-lg font-bold ${
          state === 'xong' ? 'bg-good-bg text-good' : isNext ? 'bg-brand text-on-brand' : 'bg-sunken text-muted'
        }`}
      >
        {state === 'xong' ? <Icon name="check" /> : part === 'hoi-thoai' ? <Avatar id={episode.partner} className="size-12" /> : PATH_PARTS.indexOf(part) + 1}
      </span>
      <Link
        to={pathPartPath(lesson.id, part)}
        className={`flex min-h-18 items-center gap-3 rounded-2xl px-4 py-3 transition-transform active:scale-[0.98] ${isNext ? 'bg-brand text-on-brand' : 'bg-surface'}`}
      >
        <span className="flex-1">
          <span className="block text-xl leading-tight font-bold">{pathPartTitle(episode, part)}</span>
          <span className={`text-base ${isNext ? '' : 'text-muted'}`}>{nodeDetail(episode, part, lesson)}</span>
        </span>
        <span className="text-base font-bold">{state === 'xong' ? 'Học lại' : isNext ? 'Học' : ''}</span>
        <Icon name="next" className="size-5" />
      </Link>
    </li>
  )
}

export function LessonPage({ lesson }: { lesson: Lesson }) {
  const { lessons } = useLearner()
  const episode = findEpisode(lesson.id)
  const done = doneParts(lessons, lesson.id)
  const next = nextPathPart(lesson.id, lessons)
  const stateOf = (part: PathPart): NodeState => (done.includes(part) ? 'xong' : part === next ? 'tiep' : 'sau')
  return (
    <TabPage>
      <Link to="/" className="-ml-2 inline-flex min-h-12 items-center gap-1 text-muted">
        <Icon name="back" className="size-5" />
        Trang chủ
      </Link>
      <Scene place={episode.place} partner={episode.partner} className="aspect-[400/220] rounded-3xl" />
      <p className="mt-4 text-muted">
        Tập {lesson.order}: {lesson.title}
      </p>
      <h1 className="text-4xl font-bold">{episode.title}</h1>
      <p className="mt-2 text-xl">{lesson.goal}</p>
      <ol className="mt-6">
        {PATH_PARTS.map((part) => (
          <PathNode key={part} lesson={lesson} episode={episode} part={part} state={stateOf(part)} />
        ))}
      </ol>
      <h2 className="mt-8 text-xl font-bold">Luyện thêm</h2>
      <p className="text-base text-muted">Không bắt buộc. Dành cho lúc bạn muốn tập kỹ hơn.</p>
      <ul className="mt-3 border-b border-line">
        {extraParts(lesson).map((part) => (
          <li key={part} className="border-t border-line">
            <Link to={extraPath(lesson.id, part)} className="flex min-h-16 items-center gap-4 py-2">
              <span className="flex-1">
                <span className="block text-lg font-bold">{EXTRA_INFO[part].title}</span>
                <span className="text-base text-muted">{EXTRA_INFO[part].detail}</span>
              </span>
              <Icon name="next" className="size-5 text-muted" />
            </Link>
          </li>
        ))}
      </ul>
    </TabPage>
  )
}
