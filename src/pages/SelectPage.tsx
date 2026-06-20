import { Link, useNavigate } from 'react-router-dom'
import { useEffect } from 'react'
import { useCapture } from '../state/capture/CaptureContext'
import { getFilterCssById } from '../lib/filters'

export default function SelectPage() {
  const navigate = useNavigate()
  const { photos, selectedPhotoUrls, setSelectedPhotoUrls, selectedFilterId, selectedTemplate } = useCapture()
  const filterCss = getFilterCssById(selectedFilterId)
  const requiredCount = selectedTemplate?.slotsMetadata.length ?? 4

  // 동선 가드: 촬영 전에는 접근 불가
  useEffect(() => {
    if (!selectedTemplate) {
      navigate('/frame', { replace: true })
      return
    }
    if (photos.length === 0) navigate('/shoot', { replace: true })
  }, [navigate, photos.length, selectedTemplate])

  const toggle = (url: string) => {
    const idx = selectedPhotoUrls.indexOf(url)
    if (idx >= 0) {
      const next = [...selectedPhotoUrls]
      next.splice(idx, 1)
      setSelectedPhotoUrls(next)
      return
    }

    if (selectedPhotoUrls.length >= requiredCount) return
    setSelectedPhotoUrls([...selectedPhotoUrls, url])
  }

  const canGoNext = selectedPhotoUrls.length === requiredCount

  return (
    <div className="kiosk-page">
      <header className="kiosk-header">
        <div>
          <h1 className="kiosk-heading">사진 선택</h1>
          <p className="kiosk-subheading">최종 결과에 들어갈 사진 {requiredCount}장을 순서대로 선택해 주세요.</p>
        </div>
        <div className="flex items-center gap-3 text-sm">
          <Link to="/shoot" className="kiosk-link">
            다시 촬영
          </Link>
          <Link to="/start" className="kiosk-link">
            처음으로
          </Link>
        </div>
      </header>

      <main className="kiosk-main">
        {photos.length === 0 ? (
          <div className="kiosk-panel mx-auto w-full max-w-md p-6 text-center">
            <div className="text-sm text-zinc-200">아직 촬영된 사진이 없습니다.</div>
            <div className="mt-1 text-xs text-zinc-500">먼저 촬영을 진행해 주세요.</div>
            <Link to="/shoot" className="kiosk-primary-button mt-4 inline-flex px-4 py-2 font-medium">
              촬영하러 가기
            </Link>
          </div>
        ) : (
          <div className="mx-auto w-full max-w-3xl">
            <div className="mb-3 flex items-center justify-between text-xs text-zinc-400">
              <span>
                선택됨: <span className="text-zinc-100">{selectedPhotoUrls.length}</span>/{requiredCount}
              </span>
              <button
                onClick={() => setSelectedPhotoUrls([])}
                className="rounded-lg border border-zinc-800 bg-zinc-900 px-3 py-1.5 transition hover:bg-zinc-800"
              >
                선택 초기화
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
              {photos.map((p) => {
                const order = selectedPhotoUrls.indexOf(p.url)
                const selected = order >= 0

                return (
                  <button
                    key={p.url}
                    onClick={() => toggle(p.url)}
                    className={`relative overflow-hidden rounded-2xl border ${
                      selected ? 'border-violet-500' : 'border-zinc-900'
                    } bg-black`}
                  >
                    <img
                      src={p.url}
                      alt=""
                      style={{ filter: filterCss }}
                      className="aspect-square w-full object-cover"
                    />

                    {/* 선택 번호 배지 */}
                    {selected && (
                      <div className="absolute left-2 top-2 flex h-7 w-7 items-center justify-center rounded-full bg-violet-600 text-sm font-bold text-white shadow">
                        {order + 1}
                      </div>
                    )}

                    {/* 클릭 유도 오버레이 */}
                    <div
                      className={`absolute inset-0 transition ${
                        selected ? 'bg-violet-500/10' : 'bg-black/0 hover:bg-black/10'
                      }`}
                    />
                  </button>
                )
              })}
            </div>
          </div>
        )}
      </main>

      <footer className="kiosk-footer">
        <div className="mx-auto w-full max-w-3xl">
          <button
            disabled={!canGoNext}
            onClick={() => navigate('/edit-filter')}
            className="kiosk-primary-button w-full px-4"
          >
            프레임 꾸미기
          </button>
          {!canGoNext && (
            <div className="mt-2 text-center text-xs text-zinc-500">정확히 {requiredCount}장을 선택해야 다음으로 진행됩니다.</div>
          )}
        </div>
      </footer>
    </div>
  )
}
