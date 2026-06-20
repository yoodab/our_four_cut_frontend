import { useEffect, useMemo, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import QRCode from 'qrcode'
import FullScreenLoading from '../components/FullScreenLoading'
import { getDownload, toAbsoluteUrl, type DownloadDto } from '../lib/uploadApi'

export default function DownloadPage() {
  const { id } = useParams()
  const [data, setData] = useState<DownloadDto | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [qrDataUrl, setQrDataUrl] = useState<string | null>(null)
  const [copyMessage, setCopyMessage] = useState<string | null>(null)

  const load = async () => {
    if (!id) return
    setLoading(true)
    setError(null)
    try {
      const d = await getDownload(id)
      setData(d)
    } catch (e: any) {
      setError(e?.message ?? '조회 실패')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    load()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id])

  const expired = data?.expired
  const shareUrl = useMemo(() => {
    if (typeof window === 'undefined') return ''
    return window.location.href
  }, [id])

  useEffect(() => {
    let cancelled = false

    const makeQr = async () => {
      if (!data?.photoUrl || expired || !shareUrl) {
        setQrDataUrl(null)
        return
      }
      try {
        // QR은 현재 다운로드 페이지 주소 자체를 인코딩한다.
        // 배포 도메인이 바뀌어도 사용자가 실제 접속한 URL 기준으로 열리게 한다.
        const url = await QRCode.toDataURL(shareUrl, {
          margin: 1,
          width: 320,
          color: {
            dark: '#0a0a0a',
            light: '#ffffff',
          },
        })
        if (!cancelled) setQrDataUrl(url)
      } catch {
        if (!cancelled) setQrDataUrl(null)
      }
    }

    makeQr()
    return () => {
      cancelled = true
    }
  }, [data?.photoUrl, expired, shareUrl])

  const copyShareLink = async () => {
    if (!shareUrl) return
    try {
      await navigator.clipboard.writeText(shareUrl)
      setCopyMessage('링크를 복사했어요.')
    } catch {
      setCopyMessage('링크 복사에 실패했어요. 주소창 URL을 직접 복사해 주세요.')
    }
  }

  return (
    <div className="kiosk-page">
      <header className="kiosk-header">
        <div>
          <h1 className="kiosk-heading">다운로드</h1>
          <p className="kiosk-subheading">유효기간(24시간) 내에 저장해 주세요.</p>
        </div>
        <div className="flex items-center gap-3 text-sm">
          <Link to="/" className="kiosk-link">
            홈
          </Link>
        </div>
      </header>

      <main className="kiosk-main">
        <div className="mx-auto w-full max-w-lg space-y-4">
          {error && (
            <div className="kiosk-error">
              {error}
            </div>
          )}

          {expired ? (
            <div className="kiosk-panel p-6 text-center">
              <div className="text-base font-semibold">만료된 링크입니다</div>
              <div className="mt-2 text-sm text-zinc-300">
                {data?.message ??
                  '본 사진은 개인정보 보호 및 유효기간(24시간) 정책에 따라 안전하게 영구 파기되었습니다.'}
              </div>
              <div className="mt-4 text-xs text-zinc-500">새로운 촬영을 진행하려면 홈으로 돌아가 주세요.</div>
              <Link to="/" className="kiosk-primary-button mt-4 inline-flex rounded-xl px-4 py-2">
                홈으로
              </Link>
            </div>
          ) : data?.photoUrl ? (
            <>
              <div className="overflow-hidden rounded-2xl border border-zinc-900 bg-black">
                <img src={toAbsoluteUrl(data.photoUrl)} alt="" className="w-full object-contain" />
              </div>

              <div className="kiosk-panel p-4">
                <div className="text-xs text-zinc-400">QR 공유</div>
                <div className="mt-3 grid gap-4 sm:grid-cols-[160px_1fr] sm:items-center">
                  <div className="flex justify-center">
                    <div className="rounded-2xl bg-white p-3 shadow-inner shadow-black/10">
                      {qrDataUrl ? (
                        <img src={qrDataUrl} alt="다운로드 페이지 QR 코드" className="h-36 w-36" />
                      ) : (
                        <div className="flex h-36 w-36 items-center justify-center text-center text-xs text-zinc-500">QR 생성 중…</div>
                      )}
                    </div>
                  </div>
                  <div>
                    <div className="text-sm text-zinc-200">휴대폰으로 바로 열 수 있도록 QR 코드를 제공합니다.</div>
                    <div className="mt-2 break-all rounded-xl border border-zinc-800 bg-zinc-950/40 px-3 py-2 text-[11px] text-zinc-400">
                      {shareUrl}
                    </div>
                    <div className="mt-3 flex flex-col gap-2 sm:flex-row">
                      <button onClick={copyShareLink} className="kiosk-secondary-button rounded-xl px-4 py-2 text-xs font-semibold">
                        링크 복사
                      </button>
                      <a
                        href={shareUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="kiosk-primary-button rounded-xl px-4 py-2 text-center text-xs"
                      >
                        새 창으로 열기
                      </a>
                    </div>
                    {copyMessage && <div className="mt-2 text-[11px] text-zinc-400">{copyMessage}</div>}
                  </div>
                </div>
              </div>

              <div className="kiosk-panel p-4">
                <div className="text-xs text-zinc-400">저장</div>
                <div className="mt-3 flex flex-col gap-2">
                  <a
                    href={toAbsoluteUrl(data.photoUrl)}
                    download
                    className="kiosk-primary-button w-full rounded-xl px-4 text-center"
                  >
                    사진(PNG) 다운로드
                  </a>
                  {data.videoUrl && (
                    <a
                      href={toAbsoluteUrl(data.videoUrl)}
                      download
                      className="kiosk-secondary-button w-full rounded-xl px-4 text-center font-semibold"
                    >
                      타임랩스 비디오 다운로드
                    </a>
                  )}
                </div>

                {data.expireTime && (
                  <div className="mt-3 text-[11px] text-zinc-500">
                    만료 시각: {new Date(data.expireTime).toLocaleString()}
                  </div>
                )}
              </div>
            </>
          ) : (
            <div className="kiosk-panel p-6 text-center text-sm text-zinc-300">
              데이터를 불러오는 중입니다…
            </div>
          )}
        </div>
      </main>

      {/* 모바일 저장 안내 배너 */}
      {!expired && data?.photoUrl && (
        <footer className="kiosk-footer">
          <div className="mx-auto w-full max-w-lg">
            <div className="rounded-2xl border border-zinc-800 bg-zinc-900/40 px-4 py-3 text-xs text-zinc-200">
              모바일(iOS 사파리/카카오 인앱 브라우저 등) 환경에서 직접 다운로드가 안 되는 경우, 결과물 이미지를 길게
              터치(Long-Tap)하여 &apos;사진첩에 저장&apos; 또는 &apos;사진첩에 추가&apos;를 클릭해 주세요.
            </div>
          </div>
        </footer>
      )}

      {loading && <FullScreenLoading title="다운로드 정보를 불러오는 중…" />}
    </div>
  )
}
