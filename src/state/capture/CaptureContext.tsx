import React, { createContext, useContext, useMemo, useState } from 'react'
import type { SlotMetadata } from '../../lib/framesApi'

export type CaptureMode = 'A' | 'B' // A=일반, B=콜라보
export type FrameLayoutId = 'VERTICAL_4' | 'GRID_2X2'

export type SelectedTemplateFrame = {
  id: number
  frameName: string
  imageUrl: string
  frameMode: CaptureMode
  slotsMetadata: SlotMetadata[]
}

export type CaptureSettings = {
  deviceId: string | null
  shotsCount: number // 4~8
  intervalSec: number // 4~8
}

export type CapturedPhoto = {
  url: string
  blob: Blob
}

export type TimelapseVideo = {
  url: string
  blob: Blob
  mimeType: string
}

export type FrameStyle = {
  backgroundColor: string
  overlayPng: { url: string; blob: Blob } | null
  mirror: boolean
}

// 이 context는 "현재 촬영 세션 전체 상태"를 페이지 간에 공유하기 위한 저장소다.
// 페이지를 잘게 나눴기 때문에, 각 화면은 자기 책임만 처리하고 실제 선택 결과는 여기 모아둔다.
type CaptureState = {
  settings: CaptureSettings
  mode: CaptureMode | null
  selectedTemplate: SelectedTemplateFrame | null
  // 촬영/합성/미리보기가 같은 비율을 보도록 레이아웃 기준을 별도 상태로 둔다.
  selectedLayoutId: FrameLayoutId
  selectedFilterId: string // 편집 단계에서만 변경 (촬영 단계에서는 잠금)
  photos: CapturedPhoto[]
  timelapse: TimelapseVideo | null
  selectedPhotoUrls: string[] // 클릭 순서대로 n장
  frameStyle: FrameStyle
}

type CaptureContextValue = CaptureState & {
  setSettings: (next: CaptureSettings) => void
  setMode: (m: CaptureMode | null) => void
  setSelectedTemplate: (t: SelectedTemplateFrame | null) => void
  setSelectedLayoutId: (id: FrameLayoutId) => void
  setSelectedFilterId: (id: string) => void
  setPhotos: (photos: CapturedPhoto[]) => void
  setTimelapse: (video: TimelapseVideo | null) => void
  setSelectedPhotoUrls: (urls: string[]) => void
  setFrameStyle: React.Dispatch<React.SetStateAction<FrameStyle>>
  /**
   * 촬영 결과(사진/선택/타임랩스)만 초기화.
   * - 모드/프레임 선택/카메라 설정은 유지
   * - 콜라보 프레임(overlayPng)도 유지
   */
  resetResults: () => void

  /** 모든 세션 상태 초기화(모드/프레임/오버레이 포함) */
  resetAll: () => void
}

const STORAGE_KEY = 'our_four_cut_capture_settings'

const defaultSettings: CaptureSettings = {
  deviceId: null,
  shotsCount: 8,
  intervalSec: 6,
}

function readStoredSettings(): CaptureSettings {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return defaultSettings
    const parsed = JSON.parse(raw) as Partial<CaptureSettings>
    return {
      deviceId: parsed.deviceId ?? null,
      shotsCount: clamp(parsed.shotsCount ?? 8, 4, 8),
      intervalSec: clamp(parsed.intervalSec ?? 6, 4, 8),
    }
  } catch {
    return defaultSettings
  }
}

function writeStoredSettings(s: CaptureSettings) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(s))
}

function clamp(n: number, min: number, max: number) {
  return Math.max(min, Math.min(max, n))
}

const CaptureContext = createContext<CaptureContextValue | null>(null)

export function CaptureProvider({ children }: { children: React.ReactNode }) {
  const [settings, setSettingsState] = useState<CaptureSettings>(() => readStoredSettings())
  // 모드 선택을 실제 단계로 강제하기 위해 기본값을 null로 둔다.
  // 그래야 /frame 직접 진입 시 문서 기준대로 /mode로 되돌릴 수 있다.
  const [mode, setMode] = useState<CaptureMode | null>(null)
  const [selectedTemplate, setSelectedTemplate] = useState<SelectedTemplateFrame | null>(null)
  // 프레임 메타데이터로부터 추론한 레이아웃을 저장해,
  // 이후 촬영/편집 단계에서 같은 비율과 같은 grid를 재사용한다.
  const [selectedLayoutId, setSelectedLayoutId] = useState<FrameLayoutId>('VERTICAL_4')
  const [selectedFilterId, setSelectedFilterId] = useState<string>('normal')
  const [photos, setPhotos] = useState<CapturedPhoto[]>([])
  const [timelapse, setTimelapse] = useState<TimelapseVideo | null>(null)
  const [selectedPhotoUrls, setSelectedPhotoUrls] = useState<string[]>([])
  const [frameStyle, setFrameStyle] = useState<FrameStyle>({
    backgroundColor: '#0a0a0a',
    overlayPng: null,
    mirror: true, // 기본: 촬영 프리뷰(거울) 그대로 소장
  })

  const setSettings = (next: CaptureSettings) => {
    // 브라우저 새로고침이 있더라도 카메라/타이머 같은 준비값은 유지되게 저장한다.
    const normalized: CaptureSettings = {
      deviceId: next.deviceId ?? null,
      shotsCount: clamp(next.shotsCount, 4, 8),
      intervalSec: clamp(next.intervalSec, 4, 8),
    }
    setSettingsState(normalized)
    writeStoredSettings(normalized)
  }

  const resetResults = () => {
    // 촬영 결과만 다시 찍을 수 있게 정리하는 함수.
    // 프레임/카메라 선택은 유지하고, 사진/비디오 결과만 비운다.
    photos.forEach((p) => URL.revokeObjectURL(p.url))
    if (timelapse) URL.revokeObjectURL(timelapse.url)
    setPhotos([])
    setTimelapse(null)
    setSelectedPhotoUrls([])
  }

  const resetAll = () => {
    // "처음부터 다시 시작"할 때 쓰는 전체 초기화.
    // 시작 화면으로 돌아가면 이전 세션 흔적이 남지 않게 모드/프레임까지 비운다.
    resetResults()
    if (frameStyle.overlayPng) URL.revokeObjectURL(frameStyle.overlayPng.url)
    setMode(null)
    setSelectedTemplate(null)
    setSelectedLayoutId('VERTICAL_4')
    setSelectedFilterId('normal')
    setFrameStyle({ backgroundColor: '#0a0a0a', overlayPng: null, mirror: true })
  }

  const value = useMemo<CaptureContextValue>(
    () => ({
      settings,
      mode,
      selectedTemplate,
      selectedLayoutId,
      selectedFilterId,
      photos,
      timelapse,
      selectedPhotoUrls,
      frameStyle,
      setSettings,
      setMode,
      setSelectedTemplate,
      setSelectedLayoutId,
      setSelectedFilterId,
      setPhotos,
      setTimelapse,
      setSelectedPhotoUrls,
      setFrameStyle,
      resetResults,
      resetAll,
    }),
    [settings, mode, selectedTemplate, selectedLayoutId, selectedFilterId, photos, timelapse, selectedPhotoUrls, frameStyle],
  )

  return <CaptureContext.Provider value={value}>{children}</CaptureContext.Provider>
}

export function useCapture() {
  const ctx = useContext(CaptureContext)
  if (!ctx) throw new Error('useCapture must be used within CaptureProvider')
  return ctx
}
