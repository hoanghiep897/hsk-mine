import { createContext, useContext, useEffect, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { Button } from '../../ui/Button'

export type FooterTone = 'good' | 'bad' | undefined
type Slot = { element: HTMLElement | null; setTone: (tone: FooterTone) => void }

export const FooterContext = createContext<Slot | null>(null)

/** Mỗi bước tự quyết định nút của mình, nhưng nút luôn nằm ở đáy màn hình chung. */
export function StepFooter({ tone, children }: { tone?: FooterTone; children: ReactNode }) {
  const slot = useContext(FooterContext)
  if (!slot) throw new Error('Thiếu FooterContext')
  const { element, setTone } = slot
  useEffect(() => {
    setTone(tone)
    return () => setTone(undefined)
  }, [tone, setTone])
  return element && createPortal(children, element)
}

type VerdictProps = { isCorrect: boolean; title: string; detail?: string; onNext: () => void }

/** Đáy màn hình sau khi trả lời: nói rõ đúng hay sai rồi cho đi tiếp. */
export function VerdictFooter({ isCorrect, title, detail, onNext }: VerdictProps) {
  return (
    <StepFooter tone={isCorrect ? 'good' : 'bad'}>
      <div role="status" className="mb-3">
        <p className={`text-xl font-bold ${isCorrect ? 'text-good' : 'text-bad'}`}>{title}</p>
        {detail && <p>{detail}</p>}
      </div>
      <Button className="w-full" autoFocus onClick={onNext}>
        Tiếp
      </Button>
    </StepFooter>
  )
}
