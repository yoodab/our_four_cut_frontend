import { type FormEvent, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { register } from '../lib/api'

export default function RegisterPage() {
  const navigate = useNavigate()

  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [password2, setPassword2] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setError(null)

    if (!username.trim() || !password) {
      setError('아이디/비밀번호를 입력해 주세요.')
      return
    }
    if (password !== password2) {
      setError('비밀번호 확인이 일치하지 않습니다.')
      return
    }

    setLoading(true)
    try {
      await register(username, password)
      navigate('/login', { replace: true })
    } catch (err: any) {
      setError(err?.message ?? '회원가입에 실패했습니다.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="kiosk-page items-center justify-center p-6">
      <div className="kiosk-panel w-full max-w-sm p-6">
        <h1 className="text-xl font-semibold text-white">회원가입</h1>
        <p className="mt-1 text-sm text-zinc-400">가입 후 관리자 승인이 필요합니다.</p>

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
              autoComplete="new-password"
              placeholder="••••••••"
            />
          </div>

          <div>
            <label className="block text-sm text-zinc-300">비밀번호 확인</label>
            <input
              type="password"
              value={password2}
              onChange={(e) => setPassword2(e.target.value)}
              className="kiosk-input mt-1"
              autoComplete="new-password"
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
            {loading ? '가입 중…' : '가입하기'}
          </button>
        </form>

        <div className="mt-5 text-sm text-zinc-400">
          이미 계정이 있나요?{' '}
          <Link to="/login" className="text-violet-300 hover:underline">
            로그인
          </Link>
        </div>
      </div>
    </div>
  )
}
