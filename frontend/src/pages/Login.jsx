import { useState } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { authService } from '../services/authService'

function Login() {
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const navigate = useNavigate()

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setIsLoading(true)

    try {
      // 로그인 API 호출
      await authService.login(username, password)

      // 사용자 정보 조회
      const userInfo = await authService.getCurrentUser()

      // 비밀번호 변경이 필요한 경우
      if (userInfo.must_change_password) {
        navigate('/change-password')
        return
      }

      // 로그인 전에 있던 페이지로 리다이렉트
      const redirectPath = localStorage.getItem('redirect_after_login') || '/'
      localStorage.removeItem('redirect_after_login')

      navigate(redirectPath)
    } catch (err) {
      console.error('Login error:', err)

      if (err.response?.status === 401) {
        setError('사용자ID(이메일) 또는 비밀번호가 올바르지 않습니다')
      } else if (err.response?.data?.detail) {
        setError(err.response.data.detail)
      } else {
        setError('로그인 중 오류가 발생했습니다. 다시 시도해주세요.')
      }
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-indigo-500 to-purple-600 p-5">
      <div className="bg-white rounded-lg shadow-xl p-10 w-full max-w-md">
        <div className="text-center mb-8">
          <h1 className="text-2xl font-bold text-gray-800 mb-2">전자뇌관 모니터링 시스템</h1>
          <p className="text-sm text-gray-500">[ Electronic Detonator Defect Monitoring System ]</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          <div className="space-y-2">
            <label htmlFor="username" className="block text-sm font-semibold text-gray-700">사용자ID(이메일)</label>
            <input
              type="text"
              id="username"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="이메일을 입력하세요"
              required
              autoFocus
              disabled={isLoading}
              className="w-full px-4 py-3 border-2 border-gray-200 rounded-lg text-sm transition-all focus:outline-none focus:border-indigo-500 focus:ring-4 focus:ring-indigo-100 disabled:bg-gray-100 disabled:cursor-not-allowed"
            />
          </div>

          <div className="space-y-2">
            <label htmlFor="password" className="block text-sm font-semibold text-gray-700">비밀번호</label>
            <input
              type="password"
              id="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="비밀번호를 입력하세요"
              required
              disabled={isLoading}
              className="w-full px-4 py-3 border-2 border-gray-200 rounded-lg text-sm transition-all focus:outline-none focus:border-indigo-500 focus:ring-4 focus:ring-indigo-100 disabled:bg-gray-100 disabled:cursor-not-allowed"
            />
          </div>

          {error && (
            <div className="bg-red-50 border border-red-200 rounded-lg text-red-600 p-3 text-sm text-center">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={isLoading}
            className="w-full mt-3 px-4 py-3 bg-gradient-to-r from-indigo-500 to-purple-600 text-white rounded-lg text-base font-semibold hover:from-indigo-600 hover:to-purple-700 transform hover:-translate-y-0.5 transition-all duration-200 disabled:opacity-60 disabled:cursor-not-allowed disabled:transform-none"
          >
            {isLoading ? '로그인 중...' : '로그인'}
          </button>
        </form>

        <div className="mt-8 pt-5 border-t border-gray-200 text-center">
          <p className="text-sm text-gray-600 mb-2">계정이 없으신가요?</p>
          <Link to="/register" className="text-indigo-600 font-semibold text-sm hover:text-purple-600 hover:underline transition-colors">
            회원가입하기
          </Link>
        </div>
      </div>
    </div>
  )
}

export default Login
