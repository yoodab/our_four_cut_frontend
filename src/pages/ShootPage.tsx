import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import FullScreenLoading from '../components/FullScreenLoading'
import { computeCenterCrop } from '../lib/canvasCompose'
import { getActiveSlot, getOverlayFocusStyle } from '../lib/frameOverlayPreview'
import { isTriggerKey, isTypingInInput } from '../lib/hotkeys'
import { getLayoutPreset } from '../lib/layouts'
import { useCapture } from '../state/capture/CaptureContext'

function sleep(ms: number) {
  return new Promise((r) => setTimeout(r, ms))
}

function playShutterSound() {
  try {
    const AudioCtx = (window as any).AudioContext || (window as any).webkitAudioContext
    if (!AudioCtx) return
    const ctx = new AudioCtx()
    const oscillator = ctx.createOscillator()
    const gain = ctx.createGain()
    oscillator.type = 'square'
    oscillator.frequency.value = 1200
    gain.gain.value = 0.08
    oscillator.connect(gain)
    gain.connect(ctx.destination)
    oscillator.start()
    gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.08)
    oscillator.stop(ctx.currentTime + 0.09)
    oscillator.onended = () => ctx.close()
  } catch {
    // ignore
  }
}

async function canvasToJpegBlob(canvas: HTMLCanvasElement, quality = 0.92): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (!blob) reject(new Error('이미지 생성에 실패했습니다.'))
        else resolve(blob)
      },
      'image/jpeg',
      quality,
    )
  })
}

function pickSupportedVideoMimeType() {
  const candidates = ['video/mp4;codecs=h264', 'video/mp4', 'video/webm;codecs=vp9', 'video/webm;codecs=vp8', 'video/webm']
  for (const type of candidates) {
    if ((window as any).MediaRecorder?.isTypeSupported?.(type)) return type
  }
  return ''
}

export default function ShootPage() {
  const navigate = useNavigate()
  const videoRef = useRef<HTMLVideoElement | null>(null)
  const streamRef = useRef<MediaStream | null>(null)
  const isCapturingRef = useRef(false)
  const immediateResolverRef = useRef<null | (() => void)>(null)
  const timelapseFramesRef = useRef<ImageBitmap[]>([])
  const frameGrabTimerRef = useRef<number | null>(null)

  const { settings, mode, selectedTemplate, selectedLayoutId, frameStyle, setPhotos, setTimelapse, resetResults } = useCapture()

  const [error, setError] = useState<string | null>(null)
  const [ready, setReady] = useState(false)
  const [countdown, setCountdown] = useState<number | null>(null)
  const [flash, setFlash] = useState(false)
  const [running, setRunning] = useState(false)
  const [shotIndex, setShotIndex] = useState(0)
  const [processingTitle, setProcessingTitle] = useState<string | null>(null)

  const preset = useMemo(() => getLayoutPreset(selectedLayoutId), [selectedLayoutId])
  const shotsCount = selectedTemplate?.slotsMetadata.length ?? 0
  // 실제 캡처 크롭 비율도 화면 프리뷰와 동일한 기준을 사용한다.
  const cellAspect = preset.cellAspect
  const activeShotIndex = running ? Math.max(0, shotIndex - 1) : 0
  const activeSlot = useMemo(() => getActiveSlot(selectedTemplate?.slotsMetadata, activeShotIndex), [activeShotIndex, selectedTemplate?.slotsMetadata])
  const overlayFocusStyle = useMemo(() => getOverlayFocusStyle(activeSlot), [activeSlot])

  useEffect(() => {
    // 촬영 화면은 "준비 완료된 상태"에서만 들어와야 한다.
    // 프레임/카메라가 없으면 각각 맞는 이전 단계로 되돌린다.
    if (!selectedTemplate || !frameStyle.overlayPng) {
      navigate('/frame', { replace: true })
      return
    }
    if (!settings.deviceId || shotsCount <= 0) {
      navigate('/prepare', { replace: true })
    }
  }, [navigate, selectedTemplate, frameStyle.overlayPng, settings.deviceId, shotsCount])

  useEffect(() => {
    const start = async () => {
      if (!settings.deviceId) return
      setError(null)
      setReady(false)
      try {
        streamRef.current?.getTracks().forEach((track) => track.stop())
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
        setReady(true)
      } catch (e: any) {
        setError(e?.message ?? '카메라를 시작할 수 없습니다.')
      }
    }

    start()
    return () => {
      streamRef.current?.getTracks().forEach((track) => track.stop())
      streamRef.current = null
    }
  }, [settings.deviceId])

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      // 입력창 타이핑 중에는 핫키가 발동하면 안 된다.
      // 사용자는 촬영 화면에서만 Space / Enter / 리모컨으로 찍는다고 가정한다.
      if (!isTriggerKey(e) || isTypingInInput()) return
      e.preventDefault()
      if (running) immediateResolverRef.current?.()
      else startCapture()
    }

    window.addEventListener('keydown', onKeyDown, { passive: false })
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [ready, running, settings.intervalSec, shotsCount])

  const startFrameGrabbing = () => {
    timelapseFramesRef.current.forEach((bitmap) => bitmap.close())
    timelapseFramesRef.current = []

    const grab = async () => {
      const video = videoRef.current
      if (!video?.videoWidth || !video.videoHeight) return

      const width = 360
      const height = Math.round(width / cellAspect)
      const canvas = document.createElement('canvas')
      canvas.width = width
      canvas.height = height
      const ctx = canvas.getContext('2d')
      if (!ctx) return

      // 타임랩스도 최종 결과와 최대한 비슷한 구도로 남기기 위해
      // 촬영 이미지와 같은 중앙 크롭 비율을 적용한다.
      const crop = computeCenterCrop(video.videoWidth, video.videoHeight, width, height)
      ctx.save()
      ctx.translate(width, 0)
      ctx.scale(-1, 1)
      ctx.drawImage(video, crop.sx, crop.sy, crop.sWidth, crop.sHeight, 0, 0, width, height)
      ctx.restore()

      try {
        const bitmap = await createImageBitmap(canvas)
        timelapseFramesRef.current.push(bitmap)
      } catch {
        // ignore
      }
    }

    frameGrabTimerRef.current = window.setInterval(grab, 400)
  }

  const stopFrameGrabbing = () => {
    if (frameGrabTimerRef.current != null) {
      window.clearInterval(frameGrabTimerRef.current)
      frameGrabTimerRef.current = null
    }
  }

  const encodeTimelapse = async (): Promise<{ blob: Blob; url: string; mimeType: string } | null> => {
    const frames = timelapseFramesRef.current
    if (!frames.length) return null

    const width = frames[0].width
    const height = frames[0].height
    const mimeType = pickSupportedVideoMimeType()
    const canvas = document.createElement('canvas')
    canvas.width = width
    canvas.height = height
    const ctx = canvas.getContext('2d')
    if (!ctx) return null

    const stream = canvas.captureStream(15)
    const recorder = new MediaRecorder(stream, mimeType ? { mimeType } : undefined)
    const chunks: BlobPart[] = []

    recorder.ondataavailable = (e) => {
      if (e.data && e.data.size > 0) chunks.push(e.data)
    }

    const done = new Promise<Blob>((resolve) => {
      recorder.onstop = () => resolve(new Blob(chunks, { type: recorder.mimeType }))
    })

    recorder.start()
    for (const frame of frames) {
      ctx.drawImage(frame, 0, 0, width, height)
      await sleep(1000 / 15)
    }
    recorder.stop()

    const blob = await done
    const url = URL.createObjectURL(blob)
    return { blob, url, mimeType: recorder.mimeType }
  }

  const captureOnePhoto = async (): Promise<{ blob: Blob; url: string } | null> => {
    const video = videoRef.current
    if (!video?.videoWidth || !video.videoHeight) return null

    const width = 1080
    const height = Math.round(width / cellAspect)
    const canvas = document.createElement('canvas')
    canvas.width = width
    canvas.height = height
    const ctx = canvas.getContext('2d')
    if (!ctx) return null

    // 여기서는 필터를 입히지 않는다.
    // 실제 필터 bake-in은 EditPage 합성 단계에서 처리해서,
    // 촬영 원본 자체는 최대한 깔끔하게 유지한다.
    const crop = computeCenterCrop(video.videoWidth, video.videoHeight, width, height)
    ctx.save()
    ctx.translate(width, 0)
    ctx.scale(-1, 1)
    ctx.drawImage(video, crop.sx, crop.sy, crop.sWidth, crop.sHeight, 0, 0, width, height)
    ctx.restore()

    const blob = await canvasToJpegBlob(canvas, 0.94)
    const url = URL.createObjectURL(blob)
    return { blob, url }
  }

  const flashOnce = async () => {
    setFlash(true)
    await sleep(80)
    setFlash(false)
  }

  const startCapture = async () => {
    if (!ready || isCapturingRef.current) return

    isCapturingRef.current = true
    setRunning(true)
    setError(null)
    setCountdown(null)
    setShotIndex(0)
    resetResults()

    try {
      // 첫 촬영이 시작되는 시점부터 타임랩스를 수집한다.
      startFrameGrabbing()
      const nextPhotos: { blob: Blob; url: string }[] = []

      for (let i = 0; i < shotsCount; i++) {
        setShotIndex(i + 1)

        // 타이머 자동 촬영을 기본으로 하되,
        // 중간에 버튼/핫키가 들어오면 기다리지 않고 바로 촬영한다.
        for (let t = settings.intervalSec; t >= 0; t--) {
          setCountdown(t)
          if (t === 0) break

          const result = await new Promise<'tick' | 'immediate'>((resolve) => {
            const timer = window.setTimeout(() => {
              immediateResolverRef.current = null
              resolve('tick')
            }, 1000)
            immediateResolverRef.current = () => {
              window.clearTimeout(timer)
              immediateResolverRef.current = null
              resolve('immediate')
            }
          })

          if (result === 'immediate') {
            setCountdown(0)
            break
          }
        }

        await flashOnce()
        playShutterSound()

        const shot = await captureOnePhoto()
        if (shot) nextPhotos.push(shot)
        // 컷과 컷 사이 템포를 아주 짧게 두어 UI가 한 박자 쉬게 만든다.
        await sleep(120)
      }

      stopFrameGrabbing()
      setCountdown(null)
      setProcessingTitle('타임랩스 비디오 병합 중…')
      const timelapse = await encodeTimelapse()
      setProcessingTitle(null)

      if (timelapse) setTimelapse(timelapse)
      setPhotos(nextPhotos)
      navigate('/select-photos')
      timelapseFramesRef.current.forEach((bitmap) => bitmap.close())
      timelapseFramesRef.current = []
    } catch (e: any) {
      setError(e?.message ?? '촬영 중 오류가 발생했습니다.')
    } finally {
      stopFrameGrabbing()
      setProcessingTitle(null)
      setRunning(false)
      isCapturingRef.current = false
    }
  }

  return (
    <div className="kiosk-page relative overflow-hidden">
      <div className="mx-auto flex h-full w-full max-w-6xl flex-col">
        <div className="kiosk-header">
          <div>
            <div className="text-sm font-semibold">촬영</div>
            <div className="mt-1 text-xs text-zinc-400">
              {mode === 'B' ? `콜라보 모드 · ${selectedTemplate?.frameName ?? '프레임 선택 필요'}` : `일반 모드 · ${selectedTemplate?.frameName ?? '프레임 선택 필요'}`}
            </div>
          </div>
          <div className="flex items-center gap-3 text-sm">
            <Link to="/prepare" className="kiosk-link">
              촬영 준비
            </Link>
          </div>
        </div>

        <div className="kiosk-main">
          <div className="mx-auto w-full max-w-3xl">
            <div className={`relative w-full overflow-hidden rounded-3xl border border-zinc-800 bg-black ${preset.shootAspectClass}`}>
              {/* scale-x-[-1]로 거울 프리뷰를 보여준다.
                  사용자는 보통 셀카처럼 거울 화면에 익숙해서 포즈를 잡기 쉽다. */}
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

            {error && (
              <div className="kiosk-error mt-4">{error}</div>
            )}
          </div>
        </div>

        <div className="kiosk-footer">
          <div className="mx-auto w-full max-w-3xl">
            <div className="mb-2 flex items-center justify-between text-xs text-zinc-400">
              <span>{running ? <>촬영 중… {shotIndex}/{shotsCount}</> : <>준비 완료되면 촬영을 시작해 주세요.</>}</span>
              <span>현재 컷: {Math.min(activeShotIndex + 1, Math.max(shotsCount, 1))}/{Math.max(shotsCount, 1)}</span>
              {countdown != null && <span>타이머: {countdown}s</span>}
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={startCapture}
                disabled={!ready || running}
                className="kiosk-primary-button flex-1 px-4"
              >
                {running ? '촬영 진행 중…' : '촬영 시작'}
              </button>

              <button
                onClick={() => immediateResolverRef.current?.()}
                disabled={!running}
                className="kiosk-secondary-button border-zinc-700 px-4"
              >
                즉시 촬영
              </button>
            </div>

            <div className="mt-2 text-center text-[11px] text-zinc-500">핫키: Space / Enter / Volume 키</div>
          </div>
        </div>
      </div>

      <div className={`pointer-events-none absolute inset-0 bg-white transition-opacity duration-200 ${flash ? 'opacity-80' : 'opacity-0'}`} />

      {countdown != null && (
        <div className="absolute inset-0 z-10 flex items-center justify-center">
          <div className="rounded-full bg-black/50 px-10 py-8 text-6xl font-bold text-white backdrop-blur">{countdown}</div>
        </div>
      )}

      {processingTitle && <FullScreenLoading title={processingTitle} />}
    </div>
  )
}
