import { useNavigate } from 'react-router-dom'
import { useCapture, type CaptureMode } from '../state/capture/CaptureContext'

export default function ModePage() {
  const navigate = useNavigate()
  const { mode, setMode, setSelectedTemplate, setSelectedLayoutId, frameStyle, setFrameStyle, resetResults } = useCapture()

  const selectMode = (nextMode: CaptureMode) => {
    resetResults()
    if (frameStyle.overlayPng) {
      URL.revokeObjectURL(frameStyle.overlayPng.url)
    }
    setFrameStyle((prev) => ({ ...prev, overlayPng: null, backgroundColor: '#0a0a0a' }))
    setSelectedTemplate(null)
    setSelectedLayoutId('VERTICAL_4')
    setMode(nextMode)
    navigate('/frame')
  }

  const cards: { mode: CaptureMode; title: string; description: string }[] = [
    { mode: 'A', title: '일반 프레임', description: '컬러 프레임과 기본 디자인으로 자유롭게 촬영합니다.' },
    { mode: 'B', title: '콜라보 프레임', description: '연예인·캐릭터 누끼가 고정된 프레임으로 함께 촬영합니다.' },
  ]

  return (
    <div className="kiosk-page">
      <header className="kiosk-header block">
        <h1 className="kiosk-heading">촬영 모드 선택</h1>
        <p className="kiosk-subheading">이번 촬영에서 사용할 방식을 하나 선택해 주세요.</p>
      </header>

      <main className="kiosk-main flex items-center justify-center">
        <div className="grid w-full max-w-5xl gap-4 md:grid-cols-2">
          {cards.map((card) => {
            const active = mode === card.mode
            return (
              <button
                key={card.mode}
                onClick={() => selectMode(card.mode)}
                className={`kiosk-panel px-8 py-10 text-left transition ${
                  active ? 'border-violet-500 bg-violet-500/10' : 'hover:border-violet-600/60'
                }`}
              >
                <div className="text-xs uppercase tracking-[0.2em] text-zinc-400">{card.mode}</div>
                <div className="mt-4 text-3xl font-semibold text-white">{card.title}</div>
                <p className="mt-4 text-sm leading-6 text-zinc-400">{card.description}</p>
              </button>
            )
          })}
        </div>
      </main>
    </div>
  )
}
