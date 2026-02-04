import { useState } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import apiClient from '../services/api'

function Register() {
  const [formData, setFormData] = useState({
    name: '',
    department: '',
    email: ''
  })
  const [error, setError] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [isSuccess, setIsSuccess] = useState(false)
  const navigate = useNavigate()

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    })
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setIsLoading(true)

    try {
      // 회원가입 API 호출
      const response = await apiClient.post('/users/register', formData)

      // 성공
      setIsSuccess(true)

    } catch (err) {
      console.error('Registration error:', err)

      if (err.response?.data?.detail) {
        setError(err.response.data.detail)
      } else {
        setError('회원가입 중 오류가 발생했습니다. 다시 시도해주세요.')
      }
    } finally {
      setIsLoading(false)
    }
  }

  if (isSuccess) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-indigo-500 to-purple-600 p-5">
        <div className="bg-white rounded-lg shadow-xl p-10 w-full max-w-md">
          <div className="text-center">
            <div className="w-20 h-20 mx-auto mb-5 bg-gradient-to-br from-green-500 to-green-600 rounded-full flex items-center justify-center text-5xl text-white font-bold">
              ✓
            </div>
            <h2 className="text-2xl font-bold text-gray-800 mb-4">회원가입 요청이 완료되었습니다</h2>
            <p className="text-gray-600 mb-2 leading-relaxed">관리자 승인 후 이메일로 로그인 정보가 발송됩니다.</p>
            <div className="bg-gray-100 p-3 rounded-lg my-5">
              <p className="text-gray-700">등록하신 이메일: <strong className="text-indigo-600">{formData.email}</strong></p>
            </div>
            <Link
              to="/login"
              className="inline-block mt-8 px-8 py-3 bg-gradient-to-r from-indigo-500 to-purple-600 text-white rounded-lg font-semibold hover:from-indigo-600 hover:to-purple-700 transform hover:-translate-y-0.5 transition-all duration-200"
            >
              로그인 페이지로 돌아가기
            </Link>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-indigo-500 to-purple-600 p-5">
      <div className="bg-white rounded-lg shadow-xl p-10 w-full max-w-md">
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold text-gray-800 mb-2">회원가입</h1>
          <p className="text-sm text-gray-600">전자뇌관 모니터링 시스템</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          <div className="space-y-2">
            <label htmlFor="name" className="block text-sm font-semibold text-gray-700">성명 *</label>
            <input
              type="text"
              id="name"
              name="name"
              value={formData.name}
              onChange={handleChange}
              placeholder="이름을 입력하세요"
              required
              autoFocus
              disabled={isLoading}
              className="w-full px-4 py-3 border-2 border-gray-200 rounded-lg text-sm transition-all focus:outline-none focus:border-indigo-500 focus:ring-4 focus:ring-indigo-100 disabled:bg-gray-100 disabled:cursor-not-allowed"
            />
          </div>

          <div className="space-y-2">
            <label htmlFor="department" className="block text-sm font-semibold text-gray-700">부서 *</label>
            <input
              type="text"
              id="department"
              name="department"
              value={formData.department}
              onChange={handleChange}
              placeholder="부서명을 입력하세요"
              required
              disabled={isLoading}
              className="w-full px-4 py-3 border-2 border-gray-200 rounded-lg text-sm transition-all focus:outline-none focus:border-indigo-500 focus:ring-4 focus:ring-indigo-100 disabled:bg-gray-100 disabled:cursor-not-allowed"
            />
          </div>

          <div className="space-y-2">
            <label htmlFor="email" className="block text-sm font-semibold text-gray-700">이메일 (로그인 ID) *</label>
            <input
              type="email"
              id="email"
              name="email"
              value={formData.email}
              onChange={handleChange}
              placeholder="example@hanwha.com"
              required
              disabled={isLoading}
              className="w-full px-4 py-3 border-2 border-gray-200 rounded-lg text-sm transition-all focus:outline-none focus:border-indigo-500 focus:ring-4 focus:ring-indigo-100 disabled:bg-gray-100 disabled:cursor-not-allowed"
            />
            <small className="block text-xs text-gray-500 mt-1">
              이메일 주소가 로그인 ID로 사용됩니다
            </small>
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
            {isLoading ? '처리 중...' : '가입 신청'}
          </button>
        </form>

        <div className="mt-8 pt-5 border-t border-gray-200 text-center">
          <p className="text-sm text-gray-600 mb-2">이미 계정이 있으신가요?</p>
          <Link to="/login" className="text-indigo-600 font-semibold text-sm hover:text-purple-600 hover:underline transition-colors">
            로그인하기
          </Link>
        </div>
      </div>
    </div>
  )
}

export default Register
