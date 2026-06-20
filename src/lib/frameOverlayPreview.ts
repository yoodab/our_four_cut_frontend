import type { SlotMetadata } from './framesApi'

export function getActiveSlot(slots: SlotMetadata[] | undefined, index: number): SlotMetadata | null {
  if (!slots || slots.length === 0) return null
  return slots[Math.max(0, Math.min(index, slots.length - 1))] ?? null
}

export function getOverlayFocusStyle(slot: SlotMetadata | null) {
  if (!slot) return null

  // 실제 포토부스처럼 "현재 찍는 한 컷"만 보이게 하려면
  // 전체 프레임 PNG를 슬롯 영역 기준으로 확대해서 보여주면 된다.
  // width/height를 슬롯 퍼센트의 역수만큼 키우고, x/y만큼 반대로 이동하면
  // 사용자는 현재 활성 슬롯 부분만 보게 된다.
  return {
    width: `${100 / slot.width_percent}%`,
    height: `${100 / slot.height_percent}%`,
    left: `-${(slot.x_percent / slot.width_percent) * 100}%`,
    top: `-${(slot.y_percent / slot.height_percent) * 100}%`,
  }
}
