import { API_BASE, API_ORIGIN } from './api'

export type UploadResponse = {
  id: number
  photoUrl: string
  videoUrl: string | null
  expireTime: string // ISO
}

export type DownloadDto = {
  expired: boolean
  message: string | null
  id: number | null
  photoUrl: string | null
  videoUrl: string | null
  expireTime: string | null
}

export function toAbsoluteUrl(pathOrUrl: string) {
  if (pathOrUrl.startsWith('http://') || pathOrUrl.startsWith('https://')) return pathOrUrl
  return `${API_ORIGIN}${pathOrUrl.startsWith('/') ? '' : '/'}${pathOrUrl}`
}

export async function getDownload(id: string): Promise<DownloadDto> {
  const res = await fetch(`${API_BASE}/download/${encodeURIComponent(id)}`)
  if (!res.ok) throw new Error(`다운로드 데이터 조회 실패 (HTTP ${res.status})`)
  return (await res.json()) as DownloadDto
}

/**
 * 업로드 진행률을 얻기 위해 XHR 사용
 */
export function uploadResult(
  token: string,
  photo: Blob,
  video: Blob | null,
  onProgress?: (percent: number) => void,
): Promise<UploadResponse> {
  return new Promise((resolve, reject) => {
    const form = new FormData()
    form.append('photo', new File([photo], 'our_four_cut.png', { type: 'image/png' }))
    if (video) {
      // 브라우저/코덱에 따라 webm/mp4 모두 가능
      const ext = video.type.includes('webm') ? 'webm' : 'mp4'
      form.append('video', new File([video], `timelapse.${ext}`, { type: video.type || 'video/mp4' }))
    }

    const xhr = new XMLHttpRequest()
    xhr.open('POST', `${API_BASE}/upload`)
    xhr.setRequestHeader('Authorization', `Bearer ${token}`)

    xhr.upload.onprogress = (e) => {
      if (!e.lengthComputable) return
      const pct = Math.round((e.loaded / e.total) * 100)
      onProgress?.(pct)
    }

    xhr.onload = () => {
      try {
        if (xhr.status < 200 || xhr.status >= 300) {
          reject(new Error(`업로드 실패 (HTTP ${xhr.status})`))
          return
        }
        const data = JSON.parse(xhr.responseText) as UploadResponse
        resolve(data)
      } catch (err) {
        reject(err)
      }
    }

    xhr.onerror = () => reject(new Error('네트워크 오류로 업로드에 실패했습니다.'))
    xhr.send(form)
  })
}

