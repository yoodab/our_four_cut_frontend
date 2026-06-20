import { Navigate, Route, Routes } from 'react-router-dom'
import LoginPage from './pages/LoginPage'
import RegisterPage from './pages/RegisterPage'
import RequireAuth from './routes/RequireAuth'
import StartPage from './pages/StartPage'
import ModePage from './pages/ModePage'
import FramePage from './pages/FramePage'
import PreparePage from './pages/PreparePage'
import ShootPage from './pages/ShootPage'
import SelectPage from './pages/SelectPage'
import EditPage from './pages/EditPage'
import StorePage from './pages/StorePage'
import AdminPage from './pages/AdminPage'
import DownloadPage from './pages/DownloadPage'
import RequireAdmin from './routes/RequireAdmin'

export default function App() {
  return (
    <div className="h-dvh w-dvw bg-zinc-950 text-zinc-50">
      <Routes>
        <Route path="/" element={<RequireAuth />}>
          {/* 로그인 후 바로 설정 화면으로 보내지 않고, 키오스크 시작 화면부터 진입시킨다. */}
          <Route index element={<Navigate to="/start" replace />} />

          {/* 키오스크형 단계 흐름 */}
          <Route path="start" element={<StartPage />} />
          <Route path="mode" element={<ModePage />} />
          <Route path="frame" element={<FramePage />} />
          <Route path="prepare" element={<PreparePage />} />
          <Route path="shoot" element={<ShootPage />} />
          <Route path="select-photos" element={<SelectPage />} />
          <Route path="edit-filter" element={<EditPage />} />

          <Route path="store" element={<StorePage />} />

          <Route element={<RequireAdmin />}>
            <Route path="admin" element={<AdminPage />} />
          </Route>

          {/* 예전 경로로 들어와도 새 흐름 안에서 자연스럽게 이어지도록 리다이렉트 */}
          <Route path="select-frame" element={<Navigate to="/frame" replace />} />
          <Route path="settings" element={<Navigate to="/prepare" replace />} />
          <Route path="select" element={<Navigate to="/select-photos" replace />} />
          <Route path="edit" element={<Navigate to="/edit-filter" replace />} />
        </Route>

        {/* QR/공유 링크 진입용: 로그인 없이 접근 가능 */}
        <Route path="/download/:id" element={<DownloadPage />} />

        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </div>
  )
}
