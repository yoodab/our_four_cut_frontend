import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../state/auth/AuthContext'
import { useCapture } from '../state/capture/CaptureContext'

export default function StartPage() {
  const navigate = useNavigate()
  const { username, role, logout } = useAuth()
  const { resetAll } = useCapture()

  const start = () => {
    resetAll()
    navigate('/mode')
  }

  return (
    <div className="kiosk-page">
      <header className="kiosk-header border-b-0">
        <div className="text-sm text-zinc-400">
          {username ? (
            <>
              로그인됨: <span className="text-zinc-200">{username}</span>
            </>
          ) : null}
        </div>
        <div className="flex items-center gap-3 text-sm">
          <Link to="/store" className="kiosk-link">
            스토어
          </Link>
          {role === 'ADMIN' && (
            <Link to="/admin" className="kiosk-link">
              관리자
            </Link>
          )}
          <button onClick={logout} className="kiosk-link">
            로그아웃
          </button>
        </div>
      </header>

      <main className="kiosk-main flex items-center justify-center">
        <div className="kiosk-panel w-full max-w-2xl px-8 py-16 text-center">
          <div className="text-sm uppercase tracking-[0.3em] text-violet-300">Our Four Cut</div>
          <h1 className="mt-5 text-4xl font-semibold text-white sm:text-5xl">우리들의 네컷</h1>
          <p className="mt-4 text-sm text-zinc-400 sm:text-base">화면을 터치하고 순서대로 촬영을 진행해 주세요.</p>

          <button
            onClick={start}
            className="kiosk-primary-button mt-10 inline-flex min-w-56 items-center justify-center px-8 py-4 text-lg"
          >
            촬영 시작
          </button>
        </div>
      </main>
    </div>
  )
}
