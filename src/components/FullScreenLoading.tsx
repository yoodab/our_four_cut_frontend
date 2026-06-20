export default function FullScreenLoading({ title, subtitle }: { title: string; subtitle?: string }) {
  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/70 p-6">
      <div className="w-full max-w-sm rounded-2xl border border-zinc-800 bg-zinc-950/80 p-6 text-center backdrop-blur">
        <div className="mx-auto h-12 w-12 animate-spin rounded-full border-4 border-zinc-700 border-t-violet-500" />
        <div className="mt-4 text-sm font-semibold text-zinc-100">{title}</div>
        {subtitle && <div className="mt-1 text-xs text-zinc-400">{subtitle}</div>}
        <div className="mt-4 text-[11px] text-zinc-500">진행 중에는 브라우저를 종료하지 말아 주세요.</div>
      </div>
    </div>
  )
}

