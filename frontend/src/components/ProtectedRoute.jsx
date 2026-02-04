import { Navigate, useLocation } from 'react-router-dom'
import { authService } from '../services/authService'

/**
 * 보호된 라우트 컴포넌트
 * 로그인하지 않은 사용자는 로그인 페이지로 리다이렉트
 * 비밀번호 변경이 필요한 사용자는 비밀번호 변경 페이지로 리다이렉트
 */
function ProtectedRoute({ children }) {
  const isAuthenticated = authService.isAuthenticated()
  const location = useLocation()

  if (!isAuthenticated) {
    // 현재 경로를 저장하여 로그인 후 리다이렉트
    const currentPath = window.location.pathname
    localStorage.setItem('redirect_after_login', currentPath)

    return <Navigate to="/login" replace />
  }

  // 비밀번호 변경이 필요한 경우
  const userInfo = authService.getUserInfo()
  if (userInfo?.must_change_password && location.pathname !== '/change-password') {
    return <Navigate to="/change-password" replace />
  }

  return children
}

export default ProtectedRoute
