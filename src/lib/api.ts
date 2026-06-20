export type ApiError = { message?: string }

const RAW_API_URL = (import.meta.env.VITE_API_URL as string) ?? ''
const normalized = RAW_API_URL.replace(/\/$/, '')

// API_BASE: .../api
export const API_BASE = normalized.endsWith('/api') ? normalized : `${normalized}/api`

// API_ORIGIN: ... (no /api)  → 정적 리소스(/uploads/**) 접근에 사용
export const API_ORIGIN = normalized.endsWith('/api') ? normalized.replace(/\/api$/, '') : normalized

async function parseError(res: Response): Promise<string> {
  try {
    const data = (await res.json()) as ApiError
    if (data?.message) return data.message
  } catch {
    // ignore
  }
  return `요청에 실패했습니다. (HTTP ${res.status})`
}

export async function register(username: string, password: string): Promise<void> {
  const res = await fetch(`${API_BASE}/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username, password }),
  })

  if (!res.ok) throw new Error(await parseError(res))
}

export type LoginResponse = {
  token: string
  tokenType: string
  username: string
  role: string
}

export async function login(username: string, password: string): Promise<LoginResponse> {
  const res = await fetch(`${API_BASE}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username, password }),
  })

  if (!res.ok) throw new Error(await parseError(res))
  return (await res.json()) as LoginResponse
}
