import type { FrameLayoutId } from '../state/capture/CaptureContext'
import type { SlotMetadata } from './framesApi'

export type LayoutPreset = {
  id: FrameLayoutId
  label: string
  /**
   * 각 슬롯(1컷)의 가로/세로 비율 (width/height)
   * - 촬영(/shoot) 카메라 컨테이너 비율 및 저장 크롭에 사용
   */
  cellAspect: number
  /** 합성 레이아웃 */
  grid: { rows: number; cols: number }
  /** Tailwind aspect class (요구사항: aspect-[3/4] 등) */
  shootAspectClass: string
}

export const LAYOUT_PRESETS: LayoutPreset[] = [
  {
    id: 'VERTICAL_4',
    label: '세로 4컷 (3:4)',
    cellAspect: 3 / 4,
    grid: { rows: 4, cols: 1 },
    shootAspectClass: 'aspect-[3/4]',
  },
  {
    id: 'GRID_2X2',
    label: '2×2 (1:1)',
    cellAspect: 1,
    grid: { rows: 2, cols: 2 },
    shootAspectClass: 'aspect-square',
  },
]

export function getLayoutPreset(id: FrameLayoutId): LayoutPreset {
  return LAYOUT_PRESETS.find((p) => p.id === id) ?? LAYOUT_PRESETS[0]
}

function roundBucket(n: number) {
  return Math.round(n * 20) / 20
}

export function inferLayoutIdFromSlots(slots: SlotMetadata[] | undefined): FrameLayoutId {
  if (!slots || slots.length === 0) return 'VERTICAL_4'

  const distinctRows = new Set(slots.map((slot) => roundBucket(slot.y_percent))).size
  const distinctCols = new Set(slots.map((slot) => roundBucket(slot.x_percent))).size

  if (slots.length === 4 && distinctRows <= 2 && distinctCols <= 2) {
    const first = slots[0]
    const cellAspect = first.width_percent / first.height_percent
    if (cellAspect >= 0.9) return 'GRID_2X2'
  }

  return 'VERTICAL_4'
}
