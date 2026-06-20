import { API_BASE, API_ORIGIN } from './api'

export type AdminUserDto = {
  id: number
  username: string
  role: string
  isApproved: boolean
  createdAt: string
}

export type AdminUploadDto = {
  id: number
  userId: number
  username: string
  photoUrl: string
  videoUrl: string | null
  createdAt: string
  expiredAt: string
}

export type CommonFrameDto = {
  id: number
  frameName: string
  imageUrl: string
  isPublic: boolean
  ownerUsername: string | null
}

function authHeaders(token: string) {
  return { Authorization: `Bearer ${token}` }
}

export function toAbsoluteUrl(pathOrUrl: string) {
  if (pathOrUrl.startsWith('http://') || pathOrUrl.startsWith('https://')) return pathOrUrl
  return `${API_ORIGIN}${pathOrUrl.startsWith('/') ? '' : '/'}${pathOrUrl}`
}

export async function getAdminUsers(token: string): Promise<AdminUserDto[]> {
  const res = await fetch(`${API_BASE}/admin/users`, { headers: { ...authHeaders(token) } })
  if (!res.ok) throw new Error(`유저 목록 조회 실패 (HTTP ${res.status})`)
  return (await res.json()) as AdminUserDto[]
}

export async function approveUser(token: string, userId: number): Promise<void> {
  const res = await fetch(`${API_BASE}/admin/users/${userId}/approve`, {
    method: 'PATCH',
    headers: { ...authHeaders(token) },
  })
  if (!res.ok) throw new Error(`유저 승인 실패 (HTTP ${res.status})`)
}

export async function deleteUser(token: string, userId: number): Promise<void> {
  const res = await fetch(`${API_BASE}/admin/users/${userId}`, {
    method: 'DELETE',
    headers: { ...authHeaders(token) },
  })
  if (!res.ok) throw new Error(`유저 삭제 실패 (HTTP ${res.status})`)
}

export async function getAdminUploads(token: string, userId: number | null): Promise<AdminUploadDto[]> {
  const qs = userId ? `?user_id=${encodeURIComponent(String(userId))}` : ''
  const res = await fetch(`${API_BASE}/admin/uploads${qs}`, { headers: { ...authHeaders(token) } })
  if (!res.ok) throw new Error(`업로드 목록 조회 실패 (HTTP ${res.status})`)
  return (await res.json()) as AdminUploadDto[]
}

export async function deleteAdminUpload(token: string, uploadId: number): Promise<void> {
  const res = await fetch(`${API_BASE}/admin/uploads/${uploadId}`, {
    method: 'DELETE',
    headers: { ...authHeaders(token) },
  })
  if (!res.ok) throw new Error(`업로드 삭제 실패 (HTTP ${res.status})`)
}

export async function getCommonFrames(token: string): Promise<CommonFrameDto[]> {
  const res = await fetch(`${API_BASE}/admin/frames/common`, { headers: { ...authHeaders(token) } })
  if (!res.ok) throw new Error(`공용 프레임 목록 조회 실패 (HTTP ${res.status})`)
  return (await res.json()) as CommonFrameDto[]
}

export async function uploadCommonFrame(
  token: string,
  file: File,
  frameName: string,
  isPublic: boolean,
): Promise<CommonFrameDto> {
  const form = new FormData()
  form.append('file', file)
  form.append('frameName', frameName)
  form.append('isPublic', String(isPublic))

  const res = await fetch(`${API_BASE}/admin/frames/common/upload`, {
    method: 'POST',
    headers: { ...authHeaders(token) },
    body: form,
  })
  if (!res.ok) throw new Error(`공용 프레임 업로드 실패 (HTTP ${res.status})`)
  return (await res.json()) as CommonFrameDto
}

export async function deleteCommonFrame(token: string, frameId: number): Promise<void> {
  const res = await fetch(`${API_BASE}/admin/frames/common/${frameId}`, {
    method: 'DELETE',
    headers: { ...authHeaders(token) },
  })
  if (!res.ok) throw new Error(`공용 프레임 삭제 실패 (HTTP ${res.status})`)
}
