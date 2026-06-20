import { getFilterCssById } from './filters'

export type ComposeOptions = {
  width: number
  cellAspect: number // width/height
  grid?: { rows: number; cols: number } // default: 4x1(세로4컷)
  padding: number
  gap: number
  backgroundColor: string
  filterId: string
  mirror: boolean
  overlayPng?: HTMLImageElement | null
}

export async function loadImageFromBlob(blob: Blob): Promise<HTMLImageElement> {
  const url = URL.createObjectURL(blob)
  try {
    const img = new Image()
    img.decoding = 'async'
    img.src = url
    await img.decode()
    return img
  } finally {
    URL.revokeObjectURL(url)
  }
}

export async function loadImageFromUrl(url: string): Promise<HTMLImageElement> {
  const img = new Image()
  img.decoding = 'async'
  img.src = url
  await img.decode()
  return img
}

export function drawCenterCrop(
  ctx: CanvasRenderingContext2D,
  img: CanvasImageSource,
  sx: number,
  sy: number,
  sw: number,
  sh: number,
  dx: number,
  dy: number,
  dw: number,
  dh: number,
) {
  // drawImage wrapper; cropping 계산은 computeCenterCrop에서 한다.
  ctx.drawImage(img, sx, sy, sw, sh, dx, dy, dw, dh)
}

export function computeCenterCrop(sw: number, sh: number, dw: number, dh: number) {
  const srcRatio = sw / sh
  const dstRatio = dw / dh

  if (srcRatio > dstRatio) {
    // 소스가 더 넓음 → 좌우를 크롭
    const newSw = sh * dstRatio
    const sx = (sw - newSw) / 2
    return { sx, sy: 0, sWidth: newSw, sHeight: sh }
  }

  // 소스가 더 높음 → 상하를 크롭
  const newSh = sw / dstRatio
  const sy = (sh - newSh) / 2
  return { sx: 0, sy, sWidth: sw, sHeight: newSh }
}

export async function composeFourCutPng(
  images: HTMLImageElement[],
  options: ComposeOptions,
): Promise<Blob> {
  if (images.length !== 4) throw new Error('합성은 정확히 4장의 사진이 필요합니다.')

  const { width, cellAspect, grid, padding, gap, backgroundColor, filterId, mirror, overlayPng } = options

  const rows = grid?.rows ?? 4
  const cols = grid?.cols ?? 1
  if (rows * cols !== 4) throw new Error('현재 합성은 4컷(4장) 레이아웃만 지원합니다.')

  const innerW = width - padding * 2
  const cellWidth = Math.round((innerW - gap * (cols - 1)) / cols)
  const cellHeight = Math.round(cellWidth / cellAspect)
  const height = padding * 2 + cellHeight * rows + gap * (rows - 1)

  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('Canvas 초기화에 실패했습니다.')

  // 배경(프레임 컬러)
  ctx.save()
  ctx.fillStyle = backgroundColor
  ctx.fillRect(0, 0, width, height)
  ctx.restore()

  const filterCss = getFilterCssById(filterId)

  // 사진 4장 (bake-in)
  for (let i = 0; i < 4; i++) {
    const img = images[i]
    const r = Math.floor(i / cols)
    const c = i % cols
    const dx = padding + c * (cellWidth + gap)
    const dy = padding + r * (cellHeight + gap)
    const dw = cellWidth
    const dh = cellHeight

    // 필터 bake-in
    ctx.save()
    ctx.filter = filterCss

    if (!mirror) {
      // "미러 해제": 촬영 시 거울모드(미러)로 찍힌 이미지를 다시 뒤집어 정상 방향으로
      // (촬영 단계에서 미러로 캡처했기 때문에, 여기서는 옵션 OFF일 때만 뒤집는다)
      ctx.translate(dx + dw, dy)
      ctx.scale(-1, 1)
      const crop = computeCenterCrop(img.naturalWidth, img.naturalHeight, dw, dh)
      drawCenterCrop(ctx, img, crop.sx, crop.sy, crop.sWidth, crop.sHeight, 0, 0, dw, dh)
      ctx.restore()
      continue
    }

    const crop = computeCenterCrop(img.naturalWidth, img.naturalHeight, dw, dh)
    drawCenterCrop(ctx, img, crop.sx, crop.sy, crop.sWidth, crop.sHeight, dx, dy, dw, dh)
    ctx.restore()
  }

  // 오버레이(커스텀 PNG 프레임)
  if (overlayPng) {
    ctx.save()
    ctx.filter = 'none'
    ctx.drawImage(overlayPng, 0, 0, width, height)
    ctx.restore()
  }

  // Blob 변환
  const blob: Blob = await new Promise((resolve, reject) => {
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('PNG 생성에 실패했습니다.'))), 'image/png')
  })
  return blob
}
