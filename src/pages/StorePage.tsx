import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { getStoreFrames, saveFrame, toAbsoluteImageUrl, type FrameDto } from '../lib/framesApi'
import { useAuth } from '../state/auth/AuthContext'

export default function StorePage() {
  const { token } = useAuth()
  const [items, setItems] = useState<FrameDto[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const load = async () => {
    if (!token) return
    setLoading(true)
    setError(null)
    try {
      const list = await getStoreFrames(token)
      setItems(list)
    } catch (e: any) {
      setError(e?.message ?? '스토어 로드 실패')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    load()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token])

  const onSave = async (frameId: number) => {
    if (!token) return
    try {
      await saveFrame(token, frameId)
      // 저장 성공하면 목록에서 제거(내 보관함에 담겼으니)
      setItems((prev) => prev.filter((x) => x.id !== frameId))
    } catch (e: any) {
      setError(e?.message ?? '담기 실패')
    }
  }

  return (
    <div className="kiosk-page">
      <header className="kiosk-header">
        <div>
          <h1 className="kiosk-heading">프레임 스토어</h1>
          <p className="kiosk-subheading">다른 유저가 공개한 프레임을 둘러보고 내 보관함에 담아보세요.</p>
        </div>
        <div className="flex items-center gap-3 text-sm">
          <Link to="/edit-filter" className="kiosk-link">
            편집으로
          </Link>
          <Link to="/start" className="kiosk-link">
            처음으로
          </Link>
        </div>
      </header>

      <main className="kiosk-main">
        <div className="mx-auto w-full max-w-5xl">
          <div className="mb-3 flex items-center justify-between">
            <button
              onClick={load}
              disabled={loading}
              className="rounded-xl border border-zinc-800 bg-zinc-900 px-3 py-2 text-xs transition hover:bg-zinc-800 disabled:opacity-50"
            >
              {loading ? '불러오는 중…' : '새로고침'}
            </button>
            <div className="text-xs text-zinc-500">총 {items.length}개</div>
          </div>

          {error && (
            <div className="kiosk-error mb-4 rounded-xl px-3 py-2 text-xs">
              {error}
            </div>
          )}

          {items.length === 0 && !loading ? (
            <div className="kiosk-panel p-10 text-center text-sm text-zinc-300">
              현재 볼 수 있는 공개 프레임이 없습니다.
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
              {items.map((f) => (
                <div key={f.id} className="kiosk-panel overflow-hidden rounded-2xl">
                  <img src={toAbsoluteImageUrl(f.imageUrl)} alt="" className="aspect-square w-full object-cover" />
                  <div className="p-3">
                    <div className="text-sm font-medium">{f.frameName}</div>
                    <div className="mt-0.5 text-[11px] text-zinc-500">
                      {f.ownerUsername ? `@${f.ownerUsername}` : '공용'}
                    </div>
                    <button
                      onClick={() => onSave(f.id)}
                      className="kiosk-primary-button mt-3 w-full rounded-xl px-3 py-2 text-xs"
                    >
                      내 보관함에 담기
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </main>
    </div>
  )
}
