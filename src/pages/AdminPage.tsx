import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  approveUser,
  deleteCommonFrame,
  deleteAdminUpload,
  deleteUser,
  getCommonFrames,
  getAdminUploads,
  getAdminUsers,
  toAbsoluteUrl,
  uploadCommonFrame,
  type AdminUploadDto,
  type AdminUserDto,
  type CommonFrameDto,
} from '../lib/adminApi'
import { useAuth } from '../state/auth/AuthContext'

function formatKoreanDate(iso: string) {
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return iso
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')} ${String(
    d.getHours(),
  ).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`
}

export default function AdminPage() {
  const { token } = useAuth()
  const [users, setUsers] = useState<AdminUserDto[]>([])
  const [uploads, setUploads] = useState<AdminUploadDto[]>([])
  const [selectedUserId, setSelectedUserId] = useState<number | 'ALL'>('ALL')
  const [commonFrames, setCommonFrames] = useState<CommonFrameDto[]>([])
  const [commonFrameName, setCommonFrameName] = useState('')
  const [commonFrameFile, setCommonFrameFile] = useState<File | null>(null)
  const [commonFrameUploading, setCommonFrameUploading] = useState(false)

  const [loadingUsers, setLoadingUsers] = useState(false)
  const [loadingUploads, setLoadingUploads] = useState(false)
  const [loadingCommonFrames, setLoadingCommonFrames] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const approvedUsers = useMemo(() => users.filter((u) => u.isApproved), [users])

  const loadUsers = async () => {
    if (!token) return
    setLoadingUsers(true)
    setError(null)
    try {
      const list = await getAdminUsers(token)
      setUsers(list)
    } catch (e: any) {
      setError(e?.message ?? '유저 목록 로드 실패')
    } finally {
      setLoadingUsers(false)
    }
  }

  const loadUploads = async (uid: number | null) => {
    if (!token) return
    setLoadingUploads(true)
    setError(null)
    try {
      const list = await getAdminUploads(token, uid)
      setUploads(list)
    } catch (e: any) {
      setError(e?.message ?? '업로드 목록 로드 실패')
    } finally {
      setLoadingUploads(false)
    }
  }

  const loadCommonFrames = async () => {
    if (!token) return
    setLoadingCommonFrames(true)
    setError(null)
    try {
      const list = await getCommonFrames(token)
      setCommonFrames(list)
    } catch (e: any) {
      setError(e?.message ?? '공용 프레임 로드 실패')
    } finally {
      setLoadingCommonFrames(false)
    }
  }

  useEffect(() => {
    loadUsers()
    loadCommonFrames()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token])

  useEffect(() => {
    const uid = selectedUserId === 'ALL' ? null : selectedUserId
    loadUploads(uid)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedUserId, token])

  const onApprove = async (id: number) => {
    if (!token) return
    try {
      await approveUser(token, id)
      await loadUsers()
    } catch (e: any) {
      setError(e?.message ?? '승인 실패')
    }
  }

  const onDeleteUser = async (id: number) => {
    if (!token) return
    if (!confirm('정말로 이 유저를 삭제할까요? (업로드/프레임 데이터도 함께 정리됩니다)')) return
    try {
      await deleteUser(token, id)
      setSelectedUserId('ALL')
      await loadUsers()
      await loadUploads(null)
    } catch (e: any) {
      setError(e?.message ?? '유저 삭제 실패')
    }
  }

  const onDeleteUpload = async (id: number) => {
    if (!token) return
    if (!confirm('이 업로드를 즉시 삭제할까요? (디스크 + DB에서 영구 삭제)')) return
    try {
      await deleteAdminUpload(token, id)
      setUploads((prev) => prev.filter((u) => u.id !== id))
    } catch (e: any) {
      setError(e?.message ?? '업로드 삭제 실패')
    }
  }

  const onUploadCommonFrame = async () => {
    if (!token) return
    if (!commonFrameFile) {
      setError('PNG 파일을 선택해 주세요.')
      return
    }
    if (commonFrameFile.type !== 'image/png') {
      setError('공용 프레임은 PNG만 업로드할 수 있어요.')
      return
    }
    if (!commonFrameName.trim()) {
      setError('프레임 이름을 입력해 주세요.')
      return
    }
    setCommonFrameUploading(true)
    setError(null)
    try {
      const created = await uploadCommonFrame(token, commonFrameFile, commonFrameName.trim(), true)
      setCommonFrames((prev) => [created, ...prev])
      setCommonFrameName('')
      setCommonFrameFile(null)
    } catch (e: any) {
      setError(e?.message ?? '공용 프레임 업로드 실패')
    } finally {
      setCommonFrameUploading(false)
    }
  }

  const onDeleteCommonFrame = async (frameId: number) => {
    if (!token) return
    if (!confirm('이 공용 프레임을 삭제할까요?')) return
    try {
      await deleteCommonFrame(token, frameId)
      setCommonFrames((prev) => prev.filter((f) => f.id !== frameId))
    } catch (e: any) {
      setError(e?.message ?? '공용 프레임 삭제 실패')
    }
  }

  return (
    <div className="kiosk-page">
      <header className="kiosk-header">
        <div>
          <h1 className="kiosk-heading">관리자 대시보드</h1>
          <p className="kiosk-subheading">유저 승인/삭제 및 업로드 모니터링(유저별 필터)을 제공합니다.</p>
        </div>
        <div className="flex items-center gap-3 text-sm">
          <Link to="/" className="kiosk-link">
            홈
          </Link>
        </div>
      </header>

      <main className="kiosk-main">
        <div className="mx-auto w-full max-w-6xl space-y-5">
          {error && (
            <div className="kiosk-error">
              {error}
            </div>
          )}

          {/* 유저 관리 */}
          <section className="kiosk-panel p-4">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-sm font-medium">유저 관리</h2>
                <p className="mt-1 text-xs text-zinc-500">
                  승인 대기 계정을 승인하거나, 필요 시 유저/데이터를 삭제할 수 있어요.
                </p>
              </div>
              <button
                onClick={loadUsers}
                disabled={loadingUsers}
                className="rounded-xl border border-zinc-800 bg-zinc-900 px-3 py-2 text-xs transition hover:bg-zinc-800 disabled:opacity-50"
              >
                {loadingUsers ? '불러오는 중…' : '새로고침'}
              </button>
            </div>

            <div className="mt-4 overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="text-zinc-400">
                  <tr className="border-b border-zinc-900">
                    <th className="py-2 pr-3">유저</th>
                    <th className="py-2 pr-3">권한</th>
                    <th className="py-2 pr-3">승인</th>
                    <th className="py-2 pr-3">가입일</th>
                    <th className="py-2 pr-3">액션</th>
                  </tr>
                </thead>
                <tbody>
                  {users.map((u) => (
                    <tr key={u.id} className="border-b border-zinc-950">
                      <td className="py-2 pr-3 font-medium text-zinc-100">{u.username}</td>
                      <td className="py-2 pr-3 text-zinc-300">{u.role}</td>
                      <td className="py-2 pr-3">
                        {u.isApproved ? (
                          <span className="rounded-full bg-emerald-600/20 px-2 py-1 text-[11px] text-emerald-200">
                            승인됨
                          </span>
                        ) : (
                          <span className="rounded-full bg-amber-600/20 px-2 py-1 text-[11px] text-amber-200">
                            대기
                          </span>
                        )}
                      </td>
                      <td className="py-2 pr-3 text-zinc-400">{formatKoreanDate(u.createdAt)}</td>
                      <td className="py-2 pr-3">
                        <div className="flex gap-2">
                          {!u.isApproved && (
                            <button
                              onClick={() => onApprove(u.id)}
                              className="rounded-lg bg-violet-600 px-3 py-1.5 text-[11px] font-semibold hover:bg-violet-500"
                            >
                              승인
                            </button>
                          )}
                          <button
                            onClick={() => onDeleteUser(u.id)}
                            className="rounded-lg border border-rose-900/60 bg-rose-950/30 px-3 py-1.5 text-[11px] font-semibold text-rose-200 hover:bg-rose-950/50"
                          >
                            삭제
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                  {users.length === 0 && (
                    <tr>
                      <td className="py-4 text-zinc-500" colSpan={5}>
                        유저가 없습니다.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </section>

          {/* 업로드 모니터링 */}
          <section className="kiosk-panel p-4">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-sm font-medium">업로드 모니터링</h2>
                <p className="mt-1 text-xs text-zinc-500">유저를 선택해 해당 유저의 업로드만 필터링할 수 있어요.</p>
              </div>
              <div className="flex items-center gap-2">
                <select
                  value={selectedUserId}
                  onChange={(e) => setSelectedUserId(e.target.value === 'ALL' ? 'ALL' : Number(e.target.value))}
                  className="kiosk-input rounded-xl bg-zinc-900 px-3 py-2 text-xs focus:ring-0"
                >
                  <option value="ALL">전체 유저</option>
                  {approvedUsers.map((u) => (
                    <option key={u.id} value={u.id}>
                      {u.username}
                    </option>
                  ))}
                </select>
                <button
                  onClick={() => loadUploads(selectedUserId === 'ALL' ? null : selectedUserId)}
                  disabled={loadingUploads}
                  className="rounded-xl border border-zinc-800 bg-zinc-900 px-3 py-2 text-xs transition hover:bg-zinc-800 disabled:opacity-50"
                >
                  {loadingUploads ? '불러오는 중…' : '새로고침'}
                </button>
              </div>
            </div>

            <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
              {uploads.map((u) => (
                <div key={u.id} className="overflow-hidden rounded-2xl border border-zinc-900 bg-black/30">
                  <img src={toAbsoluteUrl(u.photoUrl)} alt="" className="aspect-square w-full object-cover" />
                  <div className="p-3">
                    <div className="flex items-center justify-between">
                      <div className="text-xs font-semibold text-zinc-100">@{u.username}</div>
                      <button
                        onClick={() => onDeleteUpload(u.id)}
                        className="rounded-lg border border-rose-900/60 bg-rose-950/30 px-2 py-1 text-[11px] font-semibold text-rose-200 hover:bg-rose-950/50"
                      >
                        삭제
                      </button>
                    </div>
                    <div className="mt-1 text-[11px] text-zinc-500">촬영: {formatKoreanDate(u.createdAt)}</div>
                    {u.videoUrl && (
                      <a
                        href={toAbsoluteUrl(u.videoUrl)}
                        target="_blank"
                        rel="noreferrer"
                        className="mt-2 inline-block text-[11px] text-violet-300 hover:text-violet-200"
                      >
                        타임랩스 보기
                      </a>
                    )}
                  </div>
                </div>
              ))}

              {uploads.length === 0 && !loadingUploads && (
                <div className="col-span-2 rounded-2xl border border-zinc-900 bg-black/30 p-6 text-center text-sm text-zinc-300 sm:col-span-3 md:col-span-4">
                  표시할 업로드가 없습니다.
                </div>
              )}
            </div>
          </section>

          {/* 공용 프레임 관리 */}
          <section className="kiosk-panel p-4">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-sm font-medium">공용 프레임 관리</h2>
                <p className="mt-1 text-xs text-zinc-500">모든 유저가 사용할 수 있는 공용 프레임(PNG)을 추가/삭제합니다.</p>
              </div>
              <button
                onClick={loadCommonFrames}
                disabled={loadingCommonFrames}
                className="rounded-xl border border-zinc-800 bg-zinc-900 px-3 py-2 text-xs transition hover:bg-zinc-800 disabled:opacity-50"
              >
                {loadingCommonFrames ? '불러오는 중…' : '새로고침'}
              </button>
            </div>

            <div className="mt-4 grid gap-3 md:grid-cols-[1fr_260px]">
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
                {commonFrames.map((f) => (
                  <div key={f.id} className="overflow-hidden rounded-2xl border border-zinc-900 bg-black/30">
                    <img src={toAbsoluteUrl(f.imageUrl)} alt="" className="aspect-square w-full object-cover" />
                    <div className="p-3">
                      <div className="truncate text-xs font-semibold text-zinc-100">{f.frameName}</div>
                      <button
                        onClick={() => onDeleteCommonFrame(f.id)}
                        className="mt-2 w-full rounded-xl border border-rose-900/60 bg-rose-950/30 px-3 py-2 text-[11px] font-semibold text-rose-200 hover:bg-rose-950/50"
                      >
                        삭제
                      </button>
                    </div>
                  </div>
                ))}
                {commonFrames.length === 0 && !loadingCommonFrames && (
                  <div className="col-span-2 rounded-2xl border border-zinc-900 bg-black/30 p-6 text-center text-sm text-zinc-300 sm:col-span-3 md:col-span-4">
                    공용 프레임이 없습니다.
                  </div>
                )}
              </div>

              <div className="rounded-2xl border border-zinc-900 bg-black/30 p-4">
                <div className="text-sm font-semibold">공용 프레임 업로드</div>
                <div className="mt-1 text-xs text-zinc-500">PNG(투명 배경)를 업로드해 주세요.</div>

                <div className="mt-4 space-y-3">
                  <label className="block text-xs text-zinc-400">
                    프레임 이름
                    <input
                      value={commonFrameName}
                      onChange={(e) => setCommonFrameName(e.target.value)}
                      className="mt-1 w-full rounded-xl border border-zinc-800 bg-zinc-900 px-3 py-2 text-sm text-zinc-100"
                    />
                  </label>

                  <label className="block text-xs text-zinc-400">
                    PNG 파일
                    <input
                      type="file"
                      accept="image/png"
                      onChange={(e) => setCommonFrameFile(e.target.files?.[0] ?? null)}
                      className="mt-1 w-full rounded-xl border border-zinc-800 bg-zinc-900 px-3 py-2 text-sm text-zinc-100 file:mr-3 file:rounded-lg file:border-0 file:bg-zinc-800 file:px-3 file:py-1 file:text-xs file:text-zinc-100"
                    />
                  </label>

                  <button
                    onClick={onUploadCommonFrame}
                    disabled={commonFrameUploading}
                    className="w-full rounded-xl bg-violet-600 px-4 py-3 text-sm font-semibold hover:bg-violet-500 disabled:opacity-50"
                  >
                    {commonFrameUploading ? '업로드 중…' : '업로드'}
                  </button>
                </div>
              </div>
            </div>
          </section>
        </div>
      </main>
    </div>
  )
}
