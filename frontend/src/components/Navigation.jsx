import { Link, useLocation, useNavigate } from 'react-router-dom'
import { authService } from '../services/authService'

const Navigation = () => {
  const location = useLocation()
  const navigate = useNavigate()
  const userInfo = authService.getUserInfo()

  const navItems = [
    { path: '/', label: '2-1호기', icon: '📊' },
    { path: '/dash1', label: '1호기', icon: '📈' },
    { path: '/settings', label: 'Settings', icon: '⚙️' }
  ]

  const isActive = (path) => {
    if (path === '/') {
      return location.pathname === '/'
    }
    return location.pathname.startsWith(path)
  }

  const handleLogout = () => {
    authService.logout()
    navigate('/login')
  }

  return (
    <nav className="bg-gradient-to-r from-blue-700 via-blue-800 to-blue-950 shadow-lg">
      <div className="max-w-full mx-auto px-4">
        <div className="flex items-center justify-between h-16">
          {/* 좌측: 타이틀 */}
          <div className="flex items-center">
            <h1 className="text-xl font-bold text-white drop-shadow-md">
              전자뇌관 모니터링 시스템
            </h1>
          </div>

          {/* 중앙: 네비게이션 메뉴 */}
          <div className="flex space-x-1">
            {navItems.map((item) => (
              <Link
                key={item.path}
                to={item.path}
                className={`
                  px-4 py-2 rounded-md text-sm font-medium transition-all duration-200
                  ${isActive(item.path)
                    ? 'bg-white text-blue-700 shadow-md font-semibold'
                    : 'text-white hover:bg-blue-400 hover:shadow-md'
                  }
                `}
              >
                <span className="mr-2">{item.icon}</span>
                {item.label}
              </Link>
            ))}
          </div>

          {/* 우측: 사용자 정보 및 로그아웃 */}
          <div className="flex items-center space-x-4">
            {userInfo && (
              <div className="text-white text-sm">
                <span className="font-semibold">{userInfo.username}</span>
                <span className="ml-2 text-blue-200">({userInfo.role})</span>
              </div>
            )}
            <button
              onClick={handleLogout}
              className="px-4 py-2 bg-red-500 hover:bg-red-600 text-white text-sm font-medium rounded-md transition-all duration-200 shadow-md hover:shadow-lg"
            >
              로그아웃
            </button>
          </div>
        </div>
      </div>
    </nav>
  )
}

export default Navigation
