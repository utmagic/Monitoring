import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { userService } from '../services/userService'
import { authService } from '../services/authService'

const ChangePassword = () => {
  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const navigate = useNavigate()

  const validatePassword = (password) => {
    // 비밀번호 검증: 최소 8자, 영문, 숫자, 특수문자 포함
    if (password.length < 8) {
      return '비밀번호는 최소 8자 이상이어야 합니다'
    }
    if (!/[a-zA-Z]/.test(password)) {
      return '비밀번호에 영문자가 포함되어야 합니다'
    }
    if (!/[0-9]/.test(password)) {
      return '비밀번호에 숫자가 포함되어야 합니다'
    }
    if (!/[!@#$%^&*]/.test(password)) {
      return '비밀번호에 특수문자(!@#$%^&*)가 포함되어야 합니다'
    }
    return null
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')

    // 입력 검증
    if (!currentPassword || !newPassword || !confirmPassword) {
      setError('모든 필드를 입력해주세요')
      return
    }

    // 비밀번호 검증
    const passwordError = validatePassword(newPassword)
    if (passwordError) {
      setError(passwordError)
      return
    }

    // 비밀번호 확인
    if (newPassword !== confirmPassword) {
      setError('새 비밀번호가 일치하지 않습니다')
      return
    }

    // 현재 비밀번호와 동일한지 확인
    if (currentPassword === newPassword) {
      setError('새 비밀번호는 현재 비밀번호와 달라야 합니다')
      return
    }

    try {
      setLoading(true)
      await userService.changePassword(currentPassword, newPassword)
      alert('비밀번호가 성공적으로 변경되었습니다')

      // 사용자 정보 갱신
      await authService.getCurrentUser()

      // 대시보드로 이동
      navigate('/')
    } catch (err) {
      setError(err.response?.data?.detail || '비밀번호 변경 중 오류가 발생했습니다')
    } finally {
      setLoading(false)
    }
  }

  const handleLogout = () => {
    authService.logout()
    navigate('/login')
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center p-6">
      <div className="max-w-md w-full">
        <div className="bg-white rounded-lg shadow-xl p-8">
          <div className="mb-6">
            <div className="flex items-center justify-center mb-4">
              <div className="w-16 h-16 bg-yellow-100 rounded-full flex items-center justify-center">
                <svg className="w-8 h-8 text-yellow-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                </svg>
              </div>
            </div>
            <h2 className="text-2xl font-bold text-center text-gray-800">비밀번호 변경 필수</h2>
            <p className="text-center text-gray-600 mt-2">
              보안을 위해 비밀번호를 변경해주세요
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            {error && (
              <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded">
                {error}
              </div>
            )}

            <div>
              <label className="block text-gray-700 text-sm font-semibold mb-2">
                현재 비밀번호
              </label>
              <input
                type="password"
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                className="w-full px-4 py-2 border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="현재 비밀번호를 입력하세요"
                disabled={loading}
              />
            </div>

            <div>
              <label className="block text-gray-700 text-sm font-semibold mb-2">
                새 비밀번호
              </label>
              <input
                type="password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                className="w-full px-4 py-2 border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="새 비밀번호를 입력하세요"
                disabled={loading}
              />
              <p className="text-xs text-gray-500 mt-1">
                최소 8자, 영문, 숫자, 특수문자(!@#$%^&*) 포함
              </p>
            </div>

            <div>
              <label className="block text-gray-700 text-sm font-semibold mb-2">
                새 비밀번호 확인
              </label>
              <input
                type="password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                className="w-full px-4 py-2 border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="새 비밀번호를 다시 입력하세요"
                disabled={loading}
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full bg-blue-600 text-white py-2 rounded hover:bg-blue-700 transition-colors disabled:bg-gray-400 disabled:cursor-not-allowed font-semibold"
            >
              {loading ? '변경 중...' : '비밀번호 변경'}
            </button>

            <button
              type="button"
              onClick={handleLogout}
              disabled={loading}
              className="w-full bg-gray-200 text-gray-700 py-2 rounded hover:bg-gray-300 transition-colors disabled:bg-gray-100 disabled:cursor-not-allowed"
            >
              로그아웃
            </button>
          </form>
        </div>
      </div>
    </div>
  )
}

export default ChangePassword
