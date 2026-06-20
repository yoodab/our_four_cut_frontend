import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import FullScreenLoading from '../components/FullScreenLoading'
import { composeFourCutPng, loadImageFromBlob } from '../lib/canvasCompose'
import { FILTERS } from '../lib/filters'
import { getLayoutPreset } from '../lib/layouts'
import { uploadResult } from '../lib/uploadApi'
import { useAuth } from '../state/auth/AuthContext'
import { useCapture } from '../state/capture/CaptureContext'

const COLOR_CHIPS: { name: string; value: string }[] = [
  { name: '블랙', value: '#0a0a0a' },
  { name: '화이트', value: '#f7f7f8' },
  { name: '베이비핑크', value: '#ffd7e5' },
  { name: '스카이블루', value: '#cfe9ff' },
  { name: '그레이', value: '#d7d7db' },
]

export default function EditPage() {
  const navigate = useNavigate()
  const { token } = useAuth()
  const {
    photos,
    timelapse,
    selectedPhotoUrls,
    selectedTemplate,
    selectedLayoutId,
    selectedFilterId,
    setSelectedFilterId,
    frameStyle,
    setFrameStyle,
    mode,
  } = useCapture()

  const [resultUrl, setResultUrl] = useState<string | null>(null)
  const [resultBlob, setResultBlob] = useState<Blob | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [rendering, setRendering] = useState(false)
  const [resultUploading, setResultUploading] = useState(false)
  const [resultUploadProgress, setResultUploadProgress] = useState(0)

  // 예전처럼 "무조건 4장"으로 고정하지 않고, 현재 프레임 슬롯 수를 기준으로 삼는다.
  const requiredCount = selectedTemplate?.slotsMetadata.length ?? 4
  const preset = useMemo(() => getLayoutPreset(selectedLayoutId), [selectedLayoutId])
  const isCollabLocked = mode === 'B'

  const selectedBlobs = useMemo(() => {
    // 선택된 URL 순서를 그대로 유지해야 최종 합성 순서가 사용자가 고른 순서와 같아진다.
    const map = new Map(photos.map((p) => [p.url, p.blob] as const))
    return selectedPhotoUrls.map((url) => map.get(url) ?? null)
  }, [photos, selectedPhotoUrls])

  const readyToCompose = selectedPhotoUrls.length === requiredCount && selectedBlobs.every(Boolean)

  useEffect(() => {
    // 편집 화면은 "프레임 선택 + 사진 선택"이 끝난 뒤에만 의미가 있다.
    if (!selectedTemplate) {
      navigate('/frame', { replace: true })
      return
    }
    if (!readyToCompose) {
      navigate('/select-photos', { replace: true })
    }
  }, [navigate, readyToCompose, selectedTemplate])

  useEffect(() => {
    let cancelled = false

    const run = async () => {
      if (!readyToCompose) return
      setRendering(true)
      setError(null)
      try {
        const images = await Promise.all(selectedBlobs.map((blob) => loadImageFromBlob(blob!)))
        const overlayImage = frameStyle.overlayPng ? await loadImageFromBlob(frameStyle.overlayPng.blob) : null
        const blob = await composeFourCutPng(images, {
          width: 1080,
          // 레이아웃 preset을 여기서 다시 쓰는 이유는
          // 촬영 프리뷰 / 촬영 저장 / 최종 합성의 비율을 한 기준으로 맞추기 위해서다.
          cellAspect: preset.cellAspect,
          grid: preset.grid,
          padding: 60,
          gap: 36,
          backgroundColor: frameStyle.backgroundColor,
          filterId: selectedFilterId,
          mirror: frameStyle.mirror,
          overlayPng: overlayImage,
        })

        if (cancelled) return
        const url = URL.createObjectURL(blob)
        setResultBlob(blob)
        setResultUrl((prev) => {
          if (prev) URL.revokeObjectURL(prev)
          return url
        })
      } catch (e: any) {
        if (!cancelled) setError(e?.message ?? '합성에 실패했습니다.')
      } finally {
        if (!cancelled) setRendering(false)
      }
    }

    run()
    return () => {
      cancelled = true
    }
  }, [frameStyle.backgroundColor, frameStyle.mirror, frameStyle.overlayPng, preset.cellAspect, preset.grid, readyToCompose, selectedBlobs, selectedFilterId])

  useEffect(() => {
    return () => {
      if (resultUrl) URL.revokeObjectURL(resultUrl)
    }
  }, [resultUrl])

  const uploadFinalResult = async () => {
    if (!token) {
      setError('로그인이 필요합니다.')
      return
    }
    if (!resultBlob) {
      setError('업로드할 결과물이 없습니다.')
      return
    }

    setResultUploading(true)
    setResultUploadProgress(0)
    setError(null)
    try {
      // 이 단계에서 서버에 업로드가 끝나야 download/:id 경로가 생긴다.
      // 즉, 편집 완료 버튼은 "로컬 저장"이 아니라 "최종 업로드 + 공유 링크 생성" 역할이다.
      const result = await uploadResult(token, resultBlob, timelapse?.blob ?? null, (pct) => setResultUploadProgress(pct))
      navigate(`/download/${result.id}`)
    } catch (e: any) {
      setError(e?.message ?? '업로드 실패')
    } finally {
      setResultUploading(false)
    }
  }

  return (
    <div className="kiosk-page">
      <header className="kiosk-header">
        <div>
          <h1 className="kiosk-heading">필터 편집</h1>
          <p className="kiosk-subheading">
            {isCollabLocked ? '콜라보 모드에서는 필터만 변경할 수 있어요.' : '필터와 기본 프레임 컬러를 조정해 최종 이미지를 완성합니다.'}
          </p>
        </div>
        <div className="flex items-center gap-3 text-sm">
          <Link to="/select-photos" className="kiosk-link">
            사진 다시 선택
          </Link>
          <Link to="/start" className="kiosk-link">
            처음으로
          </Link>
        </div>
      </header>

      <main className="kiosk-main">
        <div className="mx-auto grid w-full max-w-5xl gap-4 lg:grid-cols-[320px_1fr]">
          <section className="kiosk-panel p-4">
            <h2 className="text-sm font-medium">필터</h2>
            <div className="mt-3 flex flex-wrap gap-2">
              {FILTERS.map((filter) => {
                const active = filter.id === selectedFilterId
                return (
                  <button
                    key={filter.id}
                    onClick={() => setSelectedFilterId(filter.id)}
                    className={`rounded-full border px-3 py-2 text-xs transition ${
                      active ? 'border-violet-500 bg-violet-500/10 text-violet-200' : 'border-zinc-800 bg-zinc-900 hover:border-zinc-700'
                    }`}
                  >
                    {filter.label}
                  </button>
                )
              })}
            </div>

            {!isCollabLocked && (
              <>
                <h2 className="mt-6 text-sm font-medium">프레임 컬러</h2>
                {/* 일반 모드만 최소한의 스타일 변경을 허용한다.
                    콜라보 모드는 프레임 이미지를 다시 바꾸면 구도 자체가 어긋날 수 있어서 잠근다. */}
                <div className="mt-3 flex flex-wrap gap-2">
                  {COLOR_CHIPS.map((chip) => {
                    const active = frameStyle.backgroundColor === chip.value
                    return (
                      <button
                        key={chip.value}
                        onClick={() => setFrameStyle((prev) => ({ ...prev, backgroundColor: chip.value }))}
                        className={`flex items-center gap-2 rounded-full border px-3 py-2 text-xs transition ${
                          active ? 'border-violet-500 bg-violet-500/10' : 'border-zinc-800 bg-zinc-900 hover:border-zinc-700'
                        }`}
                      >
                        <span className="h-4 w-4 rounded-full border border-black/10" style={{ background: chip.value }} />
                        {chip.name}
                      </button>
                    )
                  })}
                </div>
              </>
            )}

            {!isCollabLocked && (
              <div className="mt-6 flex items-center justify-between rounded-2xl border border-zinc-800 bg-zinc-950/40 px-4 py-3">
                <div>
                  <div className="text-sm font-medium">좌우 반전 저장</div>
                  <div className="mt-1 text-[11px] text-zinc-500">OFF로 하면 최종 이미지가 정상 방향으로 저장됩니다.</div>
                </div>
                <button
                  onClick={() => setFrameStyle((prev) => ({ ...prev, mirror: !prev.mirror }))}
                  className={`relative h-8 w-14 rounded-full border transition ${
                    frameStyle.mirror ? 'border-violet-500 bg-violet-600' : 'border-zinc-700 bg-zinc-900'
                  }`}
                >
                  <span className={`absolute top-1 h-6 w-6 rounded-full bg-white transition ${frameStyle.mirror ? 'left-7' : 'left-1'}`} />
                </button>
              </div>
            )}

            {error && <div className="kiosk-error mt-4 text-xs">{error}</div>}
          </section>

          <section className="kiosk-panel p-4">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-medium">합성 결과 (PNG)</h2>
              {resultUrl && resultBlob && (
                <div className="flex items-center gap-2">
                  <a
                    href={resultUrl}
                    download="our_four_cut.png"
                    className="kiosk-primary-button rounded-xl px-4 py-2 text-xs"
                  >
                    미리 저장
                  </a>
                  <button
                    onClick={uploadFinalResult}
                    className="kiosk-secondary-button rounded-xl px-4 py-2 text-xs font-semibold"
                  >
                    완료
                  </button>
                </div>
              )}
            </div>

            <div className="mt-4 flex min-h-[50dvh] flex-col items-center justify-center gap-3 rounded-2xl border border-zinc-900 bg-black/30 p-4">
              {rendering && <div className="text-xs text-zinc-400">렌더링 중…</div>}
              {resultUrl && <img src={resultUrl} alt="" className="max-h-[70dvh] w-auto rounded-2xl border border-zinc-900 bg-black object-contain" />}
              {!resultUrl && !rendering && <div className="text-xs text-zinc-500">결과가 아직 생성되지 않았습니다.</div>}
            </div>
          </section>
        </div>
      </main>

      {(rendering || resultUploading) && (
        <FullScreenLoading title={rendering ? '고해상도 합성 중…' : '서버로 업로드 중…'} subtitle={resultUploading ? `진행률: ${resultUploadProgress}%` : undefined} />
      )}
    </div>
  )
}
