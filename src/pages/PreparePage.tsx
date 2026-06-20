import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { getActiveSlot, getOverlayFocusStyle } from '../lib/frameOverlayPreview'
import { getLayoutPreset } from '../lib/layouts'
import { useCapture } from '../state/capture/CaptureContext'

type CameraDevice = {
  deviceId: string
  label: string
}

export default function PreparePage() {
  const navigate = useNavigate()
  const videoRef = useRef<HTMLVideoElement | null>(null)
  const streamRef = useRef<MediaStream | null>(null)
  const {
    selectedTemplate,
    selectedLayoutId,
    settings,
    setSettings,
    frameStyle,
    setFrameStyle,
    setSelectedFilterId,
    resetResults,
  } = useCapture()

  const [devices, setDevices] = useState<CameraDevice[]>([])
  const [loadingDevices, setLoadingDevices] = useState(false)
  const [deviceError, setDeviceError] = useState<string | null>(null)
  const [previewError, setPreviewError] = useState<string | null>(null)

  const preset = useMemo(() => getLayoutPreset(selectedLayoutId), [selectedLayoutId])
  const requiredShots = selectedTemplate?.slotsMetadata.length ?? 0
  const selectedDeviceId = settings.deviceId ?? ''
  const activeSlot = useMemo(() => getActiveSlot(selectedTemplate?.slotsMetadata, 0), [selectedTemplate?.slotsMetadata])
  const overlayFocusStyle = useMemo(() => getOverlayFocusStyle(activeSlot), [activeSlot])

  useEffect(() => {
    // 프레임을 고르지 않았으면 준비 화면에 들어와도 의미가 없다.
    // 준비 화면은 "선택 확인 + 카메라 점검"만 담당한다.
    if (!selectedTemplate) {
      navigate('/frame', { replace: true })
    }
  }, [navigate, selectedTemplate])

  const refreshDevices = async () => {
    setLoadingDevices(true)
    setDeviceError(null)
    try {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: false })
        stream.getTracks().forEach((t) => t.stop())
      } catch {
        // ignore
      }

      const list = await navigator.mediaDevices.enumerateDevices()
      const cams = list
        .filter((d) => d.kind === 'videoinput')
        .map((d, idx) => ({
          deviceId: d.deviceId,
          label: d.label?.trim() ? d.label : `카메라 ${idx + 1}`,
        }))

      setDevices(cams)

      // 사용 가능한 카메라 목록이 바뀌었을 때, 없는 deviceId를 계속 들고 있지 않게 보정한다.
      if (!settings.deviceId && cams[0]) {
        setSettings({ ...settings, deviceId: cams[0].deviceId })
      } else if (settings.deviceId && !cams.some((c) => c.deviceId === settings.deviceId)) {
        setSettings({ ...settings, deviceId: cams[0]?.deviceId ?? null })
      }
    } catch (e: any) {
      setDeviceError(e?.message ?? '카메라 목록을 불러오지 못했습니다.')
    } finally {
      setLoadingDevices(false)
    }
  }

  useEffect(() => {
    refreshDevices()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    const startPreview = async () => {
      if (!settings.deviceId) return
      setPreviewError(null)
      try {
        // deviceId가 바뀔 수 있으므로, 이전 프리뷰 스트림은 항상 먼저 정리한다.
        streamRef.current?.getTracks().forEach((t) => t.stop())
        streamRef.current = null

        const stream = await navigator.mediaDevices.getUserMedia({
          video: { deviceId: { exact: settings.deviceId } },
          audio: false,
        })
        streamRef.current = stream

        const video = videoRef.current
        if (!video) return
        video.srcObject = stream
        await video.play()
      } catch (e: any) {
        setPreviewError(e?.message ?? '카메라 프리뷰를 시작하지 못했습니다.')
      }
    }

    startPreview()
    return () => {
      streamRef.current?.getTracks().forEach((t) => t.stop())
      streamRef.current = null
    }
  }, [settings.deviceId])

  const startShoot = () => {
    // 새 촬영을 시작할 때는 이전 촬영 결과를 비우고, 필터도 기본값으로 되돌린다.
    // 그래야 "이전 세션의 마지막 편집 상태"가 새 촬영에 섞이지 않는다.
    resetResults()
    setSelectedFilterId('normal')
    navigate('/shoot')
  }

  return (
    <div className="kiosk-page">
      <header className="kiosk-header">
        <div>
          <h1 className="kiosk-heading">촬영 준비</h1>
          <p className="kiosk-subheading">카메라와 타이머를 확인한 뒤 촬영을 시작해 주세요.</p>
        </div>
        <Link to="/frame" className="kiosk-link">
          이전
        </Link>
      </header>

      <main className="kiosk-main">
        <div className="mx-auto grid w-full max-w-6xl gap-4 lg:grid-cols-[360px_1fr]">
          <section className="kiosk-panel p-5">
            <div>
              <div className="text-xs uppercase tracking-[0.2em] text-zinc-500">선택 완료</div>
              <div className="mt-3 text-lg font-semibold text-white">{selectedTemplate?.frameName ?? '프레임 선택 필요'}</div>
              <div className="mt-2 text-sm text-zinc-400">
                레이아웃: <span className="text-zinc-200">{preset.label}</span>
              </div>
              <div className="mt-1 text-sm text-zinc-400">
                촬영 장수: <span className="text-zinc-200">{requiredShots}장</span>
              </div>
            </div>

            <div className="mt-6">
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-sm font-medium">카메라 장치</div>
                  <div className="mt-1 text-xs text-zinc-500">촬영에 사용할 카메라를 선택하세요.</div>
                </div>
                <button
                  onClick={refreshDevices}
                  className="rounded-xl border border-zinc-800 bg-zinc-950/40 px-3 py-2 text-xs transition hover:bg-zinc-950/60 disabled:opacity-60"
                  disabled={loadingDevices}
                >
                  {loadingDevices ? '불러오는 중…' : '새로고침'}
                </button>
              </div>

              <select
                value={selectedDeviceId}
                onChange={(e) => setSettings({ ...settings, deviceId: e.target.value || null })}
                className="kiosk-input mt-3"
              >
                <option value="">카메라를 선택해 주세요</option>
                {devices.map((d) => (
                  <option key={d.deviceId} value={d.deviceId}>
                    {d.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="mt-6">
              <div className="flex items-center justify-between">
                <label className="text-sm font-medium">촬영 간격 타이머</label>
                <span className="text-sm text-zinc-300">{settings.intervalSec}초</span>
              </div>
              <input
                type="range"
                min={4}
                max={8}
                step={1}
                value={settings.intervalSec}
                onChange={(e) => setSettings({ ...settings, intervalSec: Number(e.target.value) })}
                className="mt-3 w-full"
              />
              <div className="mt-2 text-xs text-zinc-500">촬영 도중에는 버튼이나 Space / Enter 키로 즉시 촬영할 수 있어요.</div>
            </div>

            <div className="mt-6 rounded-2xl border border-zinc-800 bg-zinc-950/40 px-4 py-3">
              <div className="flex items-center justify-between">
              <div>
                <div className="text-sm font-medium">좌우 반전 저장</div>
                <div className="mt-1 text-xs text-zinc-500">기본값은 거울 모드 그대로 저장입니다.</div>
              </div>
              <button
                onClick={() => setFrameStyle((prev) => ({ ...prev, mirror: !prev.mirror }))}
                className={`relative h-8 w-14 rounded-full border transition ${
                  frameStyle.mirror ? 'border-violet-500 bg-violet-600' : 'border-zinc-700 bg-zinc-900'
                }`}
              >
                <span
                  className={`absolute top-1 h-6 w-6 rounded-full bg-white transition ${
                    frameStyle.mirror ? 'left-7' : 'left-1'
                  }`}
                />
              </button>
              </div>
            </div>

            {deviceError && (
              <div className="kiosk-error mt-4 text-xs">{deviceError}</div>
            )}

            {previewError && (
              <div className="kiosk-error mt-4 text-xs">{previewError}</div>
            )}
          </section>

          <section className="kiosk-panel p-5">
            <div className="text-sm font-medium text-zinc-200">촬영 프리뷰</div>
            <div className="mt-4 flex items-center justify-center rounded-3xl bg-black/50 p-5">
              {/* 이 비율 preset이 실제 ShootPage / EditPage와 동일해야
                  사용자가 본 구도와 최종 결과물이 최대한 비슷해진다. */}
              <div className={`relative w-full max-w-md overflow-hidden rounded-[2rem] border border-zinc-800 bg-black ${preset.shootAspectClass}`}>
                <video ref={videoRef} className="absolute inset-0 h-full w-full object-cover scale-x-[-1]" playsInline muted />
                {frameStyle.overlayPng && overlayFocusStyle && (
                  <img
                    src={frameStyle.overlayPng.url}
                    alt=""
                    style={overlayFocusStyle}
                    className="pointer-events-none absolute max-w-none"
                  />
                )}
                <div className="pointer-events-none absolute inset-0 ring-1 ring-white/10" />
              </div>
            </div>
            <div className="mt-4 text-center text-xs text-zinc-500">
              실제 기계처럼 첫 번째 컷 기준 구도만 미리 보여줍니다.
            </div>
          </section>
        </div>
      </main>

      <footer className="kiosk-footer">
        <div className="mx-auto flex w-full max-w-6xl gap-2">
          <Link to="/frame" className="kiosk-secondary-button">
            이전
          </Link>
          <button
            onClick={startShoot}
            disabled={!settings.deviceId || !selectedTemplate}
            className="kiosk-primary-button flex-1"
          >
            촬영 시작
          </button>
        </div>
      </footer>
    </div>
  )
}
