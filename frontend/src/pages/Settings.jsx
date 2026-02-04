import { useState, useEffect } from 'react'
import { monitoringApi } from '../services/api'
import { authService } from '../services/authService'
import { userService } from '../services/userService'

const Settings = () => {
  const [refreshInterval, setRefreshInterval] = useState(60)
  const [apiStatus, setApiStatus] = useState(null)
  const [loading, setLoading] = useState(false)
  const [users, setUsers] = useState([])
  const [pendingUsers, setPendingUsers] = useState([])
  const [userLoading, setUserLoading] = useState(false)

  const userInfo = authService.getUserInfo()
  const isAdmin = userInfo?.role === 'admin'

  useEffect(() => {
    checkApiHealth()
    if (isAdmin) {
      loadUsers()
    }
  }, [isAdmin])

  const checkApiHealth = async () => {
    try {
      setLoading(true)
      const health = await monitoringApi.healthCheck()
      setApiStatus(health)
    } catch (err) {
      setApiStatus({ status: 'error', message: err.message })
    } finally {
      setLoading(false)
    }
  }

  const loadUsers = async () => {
    try {
      setUserLoading(true)
      const [allUsers, pending] = await Promise.all([
        userService.getAllUsers(),
        userService.getPendingUsers()
      ])
      setUsers(allUsers)
      setPendingUsers(pending)
    } catch (err) {
      console.error('Failed to load users:', err)
    } finally {
      setUserLoading(false)
    }
  }

  const handleApproveUser = async (userId) => {
    if (!confirm('이 사용자를 승인하시겠습니까?')) return

    try {
      await userService.approveUser(userId)
      alert('사용자가 승인되었습니다. 이메일이 발송되었습니다.')
      loadUsers()
    } catch (err) {
      alert('승인 중 오류가 발생했습니다: ' + (err.response?.data?.detail || err.message))
    }
  }

  const handleResetPassword = async (userId) => {
    if (!confirm('이 사용자의 비밀번호를 초기화하시겠습니까?')) return

    try {
      await userService.adminResetPassword(userId)
      alert('비밀번호가 초기화되었습니다. 사용자에게 이메일이 발송되었습니다.')
    } catch (err) {
      alert('비밀번호 초기화 중 오류가 발생했습니다: ' + (err.response?.data?.detail || err.message))
    }
  }

  const handleRoleChange = async (userId, currentRole, newRole) => {
    if (currentRole === newRole) return

    if (!confirm(`이 사용자의 역할을 '${newRole}'로 변경하시겠습니까?`)) return

    try {
      await userService.updateUser(userId, { role: newRole })
      alert('역할이 성공적으로 변경되었습니다.')
      loadUsers()
    } catch (err) {
      alert('역할 변경 중 오류가 발생했습니다: ' + (err.response?.data?.detail || err.message))
    }
  }

  const handleDeleteUser = async (userId, userName, userEmail) => {
    // 자기 자신 삭제 방지 (UI 레벨 검증)
    if (userEmail === userInfo.email) {
      alert('자기 자신은 삭제할 수 없습니다.')
      return
    }

    // 확인 대화상자
    if (!confirm(
      `정말로 '${userName}'님을 삭제하시겠습니까?\n\n` +
      `이메일: ${userEmail}\n` +
      `이 작업은 되돌릴 수 없습니다.`
    )) {
      return
    }

    // API 호출 및 에러 핸들링
    try {
      await userService.deleteUser(userId)
      alert('사용자가 삭제되었습니다.')
      loadUsers()
    } catch (err) {
      const errorMessage = err.response?.data?.detail || err.message
      alert('삭제 중 오류가 발생했습니다: ' + errorMessage)
    }
  }

  const handleRefreshIntervalChange = (e) => {
    const value = parseInt(e.target.value)
    setRefreshInterval(value)
    localStorage.setItem('refreshInterval', value)
  }

  return (
    <div className="min-h-screen bg-gray-50 p-6">
      <div className="max-w-6xl mx-auto">
        <h1 className="text-3xl font-bold text-gray-800 mb-6">설정</h1>

        <div className="space-y-6">
          {/* 관리자 전용: 사용자 관리 */}
          {isAdmin && (
            <>
              {/* 승인 대기 사용자 */}
              {pendingUsers.length > 0 && (
                <div className="bg-yellow-50 border border-yellow-200 rounded-lg shadow p-6">
                  <h2 className="text-xl font-semibold text-gray-800 mb-4 flex items-center">
                    <span className="w-3 h-3 bg-yellow-500 rounded-full mr-2 animate-pulse"></span>
                    승인 대기 사용자 ({pendingUsers.length})
                  </h2>

                  <div className="space-y-3">
                    {pendingUsers.map(user => (
                      <div key={user.id} className="bg-white p-4 rounded border border-yellow-300">
                        <div className="flex justify-between items-center">
                          <div>
                            <p className="font-semibold text-gray-800">{user.name}</p>
                            <p className="text-sm text-gray-600">{user.email}</p>
                            <p className="text-sm text-gray-500">{user.department}</p>
                          </div>
                          <button
                            onClick={() => handleApproveUser(user.id)}
                            className="px-4 py-2 bg-green-600 text-white rounded hover:bg-green-700"
                          >
                            승인
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* 전체 사용자 목록 */}
              <div className="bg-white rounded-lg shadow p-6">
                <h2 className="text-xl font-semibold text-gray-800 mb-4">사용자 관리</h2>

                {userLoading ? (
                  <p className="text-gray-500">로딩 중...</p>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="min-w-full divide-y divide-gray-200">
                      <thead className="bg-gray-50">
                        <tr>
                          <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">이름</th>
                          <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">이메일</th>
                          <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">부서</th>
                          <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">역할</th>
                          <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">상태</th>
                          <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">작업</th>
                        </tr>
                      </thead>
                      <tbody className="bg-white divide-y divide-gray-200">
                        {users.map(user => (
                          <tr key={user.id}>
                            <td className="px-4 py-3 whitespace-nowrap text-sm font-medium text-gray-900">{user.name}</td>
                            <td className="px-4 py-3 whitespace-nowrap text-sm text-gray-500">{user.email}</td>
                            <td className="px-4 py-3 whitespace-nowrap text-sm text-gray-500">{user.department}</td>
                            <td className="px-4 py-3 whitespace-nowrap text-sm text-gray-500">
                              <select
                                value={user.role}
                                onChange={(e) => handleRoleChange(user.id, user.role, e.target.value)}
                                className={`px-2 py-1 rounded text-xs font-semibold border-0 cursor-pointer focus:ring-2 focus:ring-blue-500 ${
                                  user.role === 'admin' ? 'bg-purple-100 text-purple-800' : 'bg-blue-100 text-blue-800'
                                }`}
                              >
                                <option value="user">user</option>
                                <option value="admin">admin</option>
                              </select>
                            </td>
                            <td className="px-4 py-3 whitespace-nowrap text-sm text-gray-500">
                              <span className={`px-2 py-1 rounded text-xs font-semibold ${
                                user.is_active ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'
                              }`}>
                                {user.is_active ? '활성' : '비활성'}
                              </span>
                            </td>
                            <td className="px-4 py-3 whitespace-nowrap text-sm text-gray-500">
                              <div className="flex items-center gap-3">
                                {/* 비밀번호 초기화 버튼 */}
                                <button
                                  onClick={() => handleResetPassword(user.id)}
                                  className="text-blue-600 hover:text-blue-900 text-xs"
                                >
                                  비밀번호 초기화
                                </button>

                                {/* 삭제 버튼 */}
                                <button
                                  onClick={() => handleDeleteUser(user.id, user.name, user.email)}
                                  disabled={user.email === userInfo.email}
                                  className={`text-xs ${
                                    user.email === userInfo.email
                                      ? 'text-gray-400 cursor-not-allowed'
                                      : 'text-red-600 hover:text-red-900'
                                  }`}
                                  title={
                                    user.email === userInfo.email
                                      ? '자기 자신은 삭제할 수 없습니다'
                                      : '사용자 삭제'
                                  }
                                >
                                  삭제
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </>
          )}

          {/* API 상태 */}
          <div className="bg-white rounded-lg shadow p-6">
            <h2 className="text-xl font-semibold text-gray-800 mb-4">시스템 상태</h2>

            <div className="space-y-3">
              <div className="flex justify-between items-center">
                <span className="text-gray-700">API 상태</span>
                <div className="flex items-center">
                  {loading ? (
                    <span className="text-gray-500">확인 중...</span>
                  ) : apiStatus?.status === 'ok' ? (
                    <>
                      <span className="w-3 h-3 bg-green-500 rounded-full mr-2"></span>
                      <span className="text-green-600 font-semibold">정상</span>
                    </>
                  ) : (
                    <>
                      <span className="w-3 h-3 bg-red-500 rounded-full mr-2"></span>
                      <span className="text-red-600 font-semibold">오류</span>
                    </>
                  )}
                </div>
              </div>

              <div className="flex justify-between items-center">
                <span className="text-gray-700">데이터베이스</span>
                <div className="flex items-center">
                  {apiStatus?.database === 'connected' ? (
                    <>
                      <span className="w-3 h-3 bg-green-500 rounded-full mr-2"></span>
                      <span className="text-green-600 font-semibold">연결됨</span>
                    </>
                  ) : apiStatus?.database === 'disconnected' ? (
                    <>
                      <span className="w-3 h-3 bg-yellow-500 rounded-full mr-2"></span>
                      <span className="text-yellow-600 font-semibold">연결 안됨</span>
                    </>
                  ) : (
                    <>
                      <span className="w-3 h-3 bg-gray-400 rounded-full mr-2"></span>
                      <span className="text-gray-500 font-semibold">알 수 없음</span>
                    </>
                  )}
                </div>
              </div>

              <button
                onClick={checkApiHealth}
                disabled={loading}
                className="mt-4 px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700 disabled:bg-gray-400 disabled:cursor-not-allowed"
              >
                {loading ? '확인 중...' : '상태 확인'}
              </button>
            </div>
          </div>

          {/* 새로고침 설정 */}
          <div className="bg-white rounded-lg shadow p-6">
            <h2 className="text-xl font-semibold text-gray-800 mb-4">데이터 새로고침</h2>

            <div className="space-y-3">
              <div>
                <label className="block text-gray-700 mb-2">
                  자동 새로고침 간격 (초)
                </label>
                <select
                  value={refreshInterval}
                  onChange={handleRefreshIntervalChange}
                  className="w-full px-4 py-2 border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value={30}>30초</option>
                  <option value={60}>60초</option>
                  <option value={120}>2분</option>
                  <option value={300}>5분</option>
                  <option value={600}>10분</option>
                </select>
                <p className="text-sm text-gray-500 mt-1">
                  현재 설정: {refreshInterval}초마다 자동 새로고침
                </p>
              </div>
            </div>
          </div>

          {/* 시스템 정보 */}
          <div className="bg-white rounded-lg shadow p-6">
            <h2 className="text-xl font-semibold text-gray-800 mb-4">시스템 정보</h2>

            <div className="space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-gray-600">버전</span>
                <span className="text-gray-800 font-medium">1.0.0</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">마지막 업데이트</span>
                <span className="text-gray-800 font-medium">{new Date().toLocaleDateString()}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">환경</span>
                <span className="text-gray-800 font-medium">
                  {import.meta.env.MODE === 'production' ? '프로덕션' : '개발'}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

export default Settings
