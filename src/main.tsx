import React from 'react'
import ReactDOM from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import App from './App'
import './index.css'
import { AuthProvider } from './state/auth/AuthContext'
import { CaptureProvider } from './state/capture/CaptureContext'

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <BrowserRouter>
      <AuthProvider>
        <CaptureProvider>
          <App />
        </CaptureProvider>
      </AuthProvider>
    </BrowserRouter>
  </React.StrictMode>,
)
