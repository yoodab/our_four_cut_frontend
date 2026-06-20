import { type FormEvent, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { login } from '../lib/api'
import { useAuth } from '../state/auth/AuthContext'

export default function LoginPage() {
  const navigate = useNavigate()
  const location = useLocation()
  const { setAuth } = useAuth()

  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  const from = (location.state as any)?.from?.pathname ?? '/'

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setError(null)
    setLoading(true)
    try {
      const res = await login(username, password)
      setAuth({ token: res.token, username: res.username, role: res.role })
      navigate(from, { replace: true })
    } catch (err: any) {
      setError(err?.message ?? '로그인에 실패했습니다.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="kiosk-page items-center justify-center p-6">
      <div className="kiosk-panel w-full max-w-sm p-6">
        <h1 className="text-xl font-semibold text-white">로그인</h1>
        <p className="mt-1 text-sm text-zinc-400">관리자 승인 완료 계정만 로그인할 수 있어요.</p>

        <form onSubmit={onSubmit} className="mt-6 space-y-4">
          <div>
            <label className="block text-sm text-zinc-300">아이디</label>
            <input
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              className="kiosk-input mt-1"
              autoComplete="username"
              placeholder="username"
            />
          </div>

          <div>
            <label className="block text-sm text-zinc-300">비밀번호</label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="kiosk-input mt-1"
              autoComplete="current-password"
              placeholder="••••••••"
            />
          </div>

          {error && (
            <div className="kiosk-error rounded-xl px-3 py-2">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="kiosk-primary-button w-full rounded-xl px-4 py-2 font-medium"
          >
            {loading ? '로그인 중…' : '로그인'}
          </button>
        </form>

        <div className="mt-5 text-sm text-zinc-400">
          아직 계정이 없나요?{' '}
          <Link to="/register" className="text-violet-300 hover:underline">
            회원가입
          </Link>
        </div>
      </div>
    </div>
  )
}
