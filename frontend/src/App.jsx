import { BrowserRouter as Router, Routes, Route } from 'react-router-dom'
import Navigation from './components/Navigation'
import ProtectedRoute from './components/ProtectedRoute'
import Login from './pages/Login'
import Register from './pages/Register'
import ChangePassword from './pages/ChangePassword'
import Dash2_1 from './pages/Dash2_1'
import Dash1 from './pages/Dash1'
import Settings from './pages/Settings'

function App() {
  return (
    <Router>
      <div className="min-h-screen bg-gray-50">
        <Routes>
          {/* 로그인 페이지 (인증 불필요) */}
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />

          {/* 비밀번호 변경 페이지 (인증 필요, Navigation 없음) */}
          <Route
            path="/change-password"
            element={
              <ProtectedRoute>
                <ChangePassword />
              </ProtectedRoute>
            }
          />

          {/* 보호된 라우트 (인증 필요) */}
          <Route
            path="/"
            element={
              <ProtectedRoute>
                <Navigation />
                <Dash2_1 />
              </ProtectedRoute>
            }
          />
          <Route
            path="/dash1"
            element={
              <ProtectedRoute>
                <Navigation />
                <Dash1 />
              </ProtectedRoute>
            }
          />
          <Route
            path="/settings"
            element={
              <ProtectedRoute>
                <Navigation />
                <Settings />
              </ProtectedRoute>
            }
          />
        </Routes>
      </div>
    </Router>
  )
}

export default App
