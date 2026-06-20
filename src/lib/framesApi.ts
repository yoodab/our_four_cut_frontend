import { API_BASE, API_ORIGIN } from './api'

export type FrameDto = {
  id: number
  frameName: string
  imageUrl: string
  isPublic: boolean
  ownerUsername: string | null
  frameMode?: 'A' | 'B' | 'USER'
  slotsMetadata?: SlotMetadata[]
}

export type SlotMetadata = {
  x_percent: number
  y_percent: number
  width_percent: number
  height_percent: number
  scale: number
  offset_x: number
  offset_y: number
}

function authHeaders(token: string) {
  return { Authorization: `Bearer ${token}` }
}

export async function getStoreFrames(token: string): Promise<FrameDto[]> {
  const res = await fetch(`${API_BASE}/frames/store`, {
    headers: { ...authHeaders(token) },
  })
  if (!res.ok) throw new Error(`스토어 목록 조회 실패 (HTTP ${res.status})`)
  return (await res.json()) as FrameDto[]
}

export async function saveFrame(token: string, frameId: number): Promise<void> {
  const res = await fetch(`${API_BASE}/frames/save`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...authHeaders(token) },
    body: JSON.stringify({ frameId }),
  })
  if (!res.ok) throw new Error(`프레임 소장 실패 (HTTP ${res.status})`)
}

export async function getMyFrames(token: string): Promise<FrameDto[]> {
  const res = await fetch(`${API_BASE}/frames/my`, {
    headers: { ...authHeaders(token) },
  })
  if (!res.ok) throw new Error(`내 프레임 조회 실패 (HTTP ${res.status})`)
  return (await res.json()) as FrameDto[]
}

export async function getTemplateFrames(token: string, mode: 'A' | 'B'): Promise<FrameDto[]> {
  const res = await fetch(`${API_BASE}/frames/templates?mode=${encodeURIComponent(mode)}`, {
    method: 'GET',
    // 템플릿 프레임도 로그인 세션 안에서만 쓰이므로 JWT를 같이 보낸다.
    // 그렇지 않으면 백엔드 SecurityConfig 기준으로 403이 나면서 프레임 단계가 비게 된다.
    headers: { ...authHeaders(token) },
  })
  if (!res.ok) throw new Error(`템플릿 프레임 조회 실패 (HTTP ${res.status})`)
  return (await res.json()) as FrameDto[]
}

export async function uploadMyFrame(
  token: string,
  file: File,
  frameName: string,
  isPublic: boolean,
): Promise<FrameDto> {
  const form = new FormData()
  form.append('file', file)
  form.append('frameName', frameName)
  form.append('isPublic', String(isPublic))

  const res = await fetch(`${API_BASE}/frames/upload`, {
    method: 'POST',
    headers: { ...authHeaders(token) },
    body: form,
  })
  if (!res.ok) throw new Error(`프레임 업로드 실패 (HTTP ${res.status})`)
  return (await res.json()) as FrameDto
}

export function toAbsoluteImageUrl(imageUrl: string) {
  if (imageUrl.startsWith('http://') || imageUrl.startsWith('https://')) return imageUrl
  return `${API_ORIGIN}${imageUrl.startsWith('/') ? '' : '/'}${imageUrl}`
}

export async function fetchFramePngAsBlob(imageUrl: string): Promise<Blob> {
  const absolute = toAbsoluteImageUrl(imageUrl)
  const res = await fetch(absolute, { method: 'GET' })
  if (!res.ok) throw new Error(`프레임 이미지 로드 실패 (HTTP ${res.status})`)
  return await res.blob()
}
