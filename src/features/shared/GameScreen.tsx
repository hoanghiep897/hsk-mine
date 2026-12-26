import type { ReactNode } from 'react'
import { ButtonLink } from '../../ui/Button'
import { Avatar, type Mood } from '../../ui/Character'
import { TabPage } from '../../ui/Shell'

type Props = { title: string; mood: Mood; children?: ReactNode; /** Các nút bấm. */ actions: ReactNode }

/** Màn mở đầu và màn kết quả chung của các trò trong mục Luyện tập. */
export function GameScreen({ title, mood, children, actions }: Props) {
  return (
    <TabPage>
      <div className="flex min-h-[70dvh] flex-col items-center justify-center text-center">
        <Avatar id="minh" mood={mood} className="size-32" />
        <h1 className="mt-5 text-4xl font-bold">{title}</h1>
        <div className="mt-2 w-full space-y-2 text-xl">{children}</div>
        <div data-enter className="mt-7 flex w-full flex-col gap-2">
          {actions}
          <ButtonLink isExit to="/luyen-tap" variant="quiet">
            Quay lại
          </ButtonLink>
        </div>
      </div>
    </TabPage>
  )
}

/** Lời nhận xét theo tỉ lệ đúng, dùng chung cho các trò có số câu cố định. */
export function scoreRemark(correct: number, total: number): string {
  if (correct === total) return 'Không sai câu nào!'
  if (correct >= total * 0.7) return 'Tốt lắm. Thêm một lượt nữa là quen tai.'
  return 'Chơi lại một lượt nữa, bạn sẽ thấy dễ hơn.'
}
