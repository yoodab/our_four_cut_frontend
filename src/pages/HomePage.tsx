import { useAuth } from '../state/auth/AuthContext'
import { Link } from 'react-router-dom'

export default function HomePage() {
  const { username, role, logout } = useAuth()

  return (
    <div className="h-dvh w-dvw flex flex-col items-center justify-center gap-4 p-6">
      <div className="text-center">
        <h1 className="text-2xl font-semibold">우리들의 네컷</h1>
        <p className="mt-1 text-sm text-zinc-400">
          로그인됨: {username} ({role})
        </p>
      </div>

      <div className="flex flex-wrap justify-center gap-2">
        <Link
          to="/settings"
          className="rounded-xl bg-violet-600 px-4 py-2 text-sm font-medium hover:bg-violet-500"
        >
          촬영 설정
        </Link>
        <Link
          to="/shoot"
          className="rounded-xl border border-zinc-700 bg-zinc-900 px-4 py-2 text-sm hover:bg-zinc-800"
        >
          촬영 시작
        </Link>
        <Link
          to="/store"
          className="rounded-xl border border-zinc-700 bg-zinc-900 px-4 py-2 text-sm hover:bg-zinc-800"
        >
          프레임 스토어
        </Link>
        {role === 'ADMIN' && (
          <Link
            to="/admin"
            className="rounded-xl border border-amber-700 bg-amber-950/40 px-4 py-2 text-sm hover:bg-amber-950/60"
          >
            관리자
          </Link>
        )}
      </div>

      <button
        onClick={logout}
        className="rounded-xl border border-zinc-700 bg-zinc-900 px-4 py-2 text-sm hover:bg-zinc-800"
      >
        로그아웃
      </button>
    </div>
  )
}
