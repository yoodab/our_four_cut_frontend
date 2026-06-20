import { useEffect, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { fetchFramePngAsBlob, getTemplateFrames, toAbsoluteImageUrl, type FrameDto } from '../lib/framesApi'
import { inferLayoutIdFromSlots } from '../lib/layouts'
import { useAuth } from '../state/auth/AuthContext'
import { useCapture, type CaptureMode, type SelectedTemplateFrame } from '../state/capture/CaptureContext'

function normalizeTemplateFrame(dto: FrameDto): SelectedTemplateFrame {
  const mode = (dto.frameMode ?? 'A') as CaptureMode
  return {
    id: dto.id,
    frameName: dto.frameName,
    imageUrl: dto.imageUrl,
    frameMode: mode,
    slotsMetadata: dto.slotsMetadata ?? [],
  }
}

export default function FramePage() {
  const navigate = useNavigate()
  const location = useLocation()
  const { token, logout } = useAuth()
  const {
    mode,
    selectedTemplate,
    setSelectedTemplate,
    setSelectedLayoutId,
    frameStyle,
    setFrameStyle,
    settings,
    setSettings,
  } = useCapture()

  const [frames, setFrames] = useState<FrameDto[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    // 이 화면은 모드 선택 이후에만 의미가 있다.
    // 어떤 종류(A/B)의 프레임을 불러올지 모르면 이전 단계로 돌려보낸다.
    if (!mode) {
      navigate('/mode', { replace: true })
      return
    }
    const currentMode = mode
    const load = async () => {
      if (!token) {
        navigate('/login', { replace: true })
        return
      }
      setLoading(true)
      setError(null)
      try {
        // 이 단계는 로그인 이후 보호된 흐름 안에 있으므로,
        // 템플릿 프레임 조회도 현재 로그인 토큰을 같이 사용한다.
        const list = await getTemplateFrames(token, currentMode)
        setFrames(list)
      } catch (e: any) {
        const message = e?.message ?? '프레임 목록을 불러오지 못했습니다.'

        // localStorage에 예전 토큰이 남아 있거나 서버 쪽 secret이 바뀐 경우
        // 프론트는 로그인 상태처럼 보여도 템플릿 조회에서 401/403이 날 수 있다.
        // 이때는 세션을 정리하고 다시 로그인하도록 돌려보낸다.
        if (message.includes('HTTP 401') || message.includes('HTTP 403')) {
          logout()
          navigate('/login', { replace: true, state: { from: location } })
          return
        }

        setError(message)
      } finally {
        setLoading(false)
      }
    }
    load()
  }, [location, logout, mode, navigate, token])

  const applyTemplateFrame = async (dto: FrameDto) => {
    const template = normalizeTemplateFrame(dto)
    // 선택한 프레임 PNG는 이후 준비/촬영/편집에서 계속 공통으로 쓰이므로
    // 여기서 blob으로 한 번 받아 object URL로 관리한다.
    const blob = await fetchFramePngAsBlob(template.imageUrl)
    const url = URL.createObjectURL(blob)

    if (frameStyle.overlayPng) {
      URL.revokeObjectURL(frameStyle.overlayPng.url)
    }

    setFrameStyle((prev) => ({
      ...prev,
      overlayPng: { url, blob },
      // 콜라보 프레임은 배경 자유 변경보다 "정해진 프레임 그대로"가 중요해서
      // 기본 배경색도 검정으로 고정한다.
      backgroundColor: template.frameMode === 'B' ? '#0a0a0a' : prev.backgroundColor,
    }))
    setSelectedTemplate(template)
    // 프레임 슬롯 구조를 보고 세로 4컷 / 2x2 중 어떤 레이아웃인지 추론한다.
    setSelectedLayoutId(inferLayoutIdFromSlots(template.slotsMetadata))
    // 현재 shotsCount는 실제 촬영 로직의 주 기준은 아니지만,
    // 준비 화면에서 표시값이 어긋나지 않게 슬롯 수에 맞춰 같이 맞춘다.
    setSettings({ ...settings, shotsCount: Math.max(4, template.slotsMetadata.length || 4) })
  }

  const canGoNext = Boolean(selectedTemplate) && (selectedTemplate?.slotsMetadata.length ?? 0) > 0

  return (
    <div className="kiosk-page">
      <header className="kiosk-header">
        <div>
          <h1 className="kiosk-heading">프레임 선택</h1>
          <p className="kiosk-subheading">
            {mode === 'B' ? '콜라보 프레임을 고르면 촬영 중 오버레이가 고정됩니다.' : '원하는 프레임을 하나 고른 뒤 촬영 준비로 넘어갑니다.'}
          </p>
        </div>
        <Link to="/mode" className="kiosk-link">
          이전
        </Link>
      </header>

      <main className="kiosk-main">
        <div className="mx-auto w-full max-w-6xl space-y-4">
          {loading && (
            <div className="kiosk-panel p-6 text-center text-sm text-zinc-300">프레임을 불러오는 중…</div>
          )}

          {!loading && frames.length === 0 && (
            <div className="kiosk-panel p-6 text-center text-sm text-zinc-300">등록된 프레임이 없습니다.</div>
          )}

          {!loading && frames.length > 0 && (
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
              {frames.map((frame) => {
                const active = selectedTemplate?.id === frame.id
                return (
                  <button
                    key={frame.id}
                    onClick={() => applyTemplateFrame(frame)}
                    className={`kiosk-panel overflow-hidden text-left transition ${
                      active ? 'border-violet-500' : 'hover:border-violet-600/70'
                    }`}
                  >
                    <img src={toAbsoluteImageUrl(frame.imageUrl)} alt="" className="aspect-square w-full bg-black object-cover" />
                    <div className="px-4 py-3">
                      <div className="truncate text-sm font-medium text-zinc-100">{frame.frameName}</div>
                    </div>
                  </button>
                )
              })}
            </div>
          )}

          {error && (
            <div className="kiosk-error">{error}</div>
          )}
        </div>
      </main>

      <footer className="kiosk-footer">
        <div className="mx-auto flex w-full max-w-6xl gap-2">
          <Link to="/mode" className="kiosk-secondary-button">
            이전
          </Link>
          <button
            onClick={() => navigate('/prepare')}
            disabled={!canGoNext}
            className="kiosk-primary-button flex-1"
          >
            촬영 준비
          </button>
        </div>
      </footer>
    </div>
  )
}
