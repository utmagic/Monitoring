import apiClient from './api'

/**
 * 사용자 관리 API 서비스
 */
export const userService = {
  /**
   * 전체 사용자 조회 (관리자 전용)
   */
  getAllUsers: async () => {
    const response = await apiClient.get('/users/users')
    return response.data
  },

  /**
   * 승인 대기 사용자 조회 (관리자 전용)
   */
  getPendingUsers: async () => {
    const response = await apiClient.get('/users/users/pending')
    return response.data
  },

  /**
   * 사용자 승인 (관리자 전용)
   */
  approveUser: async (userId) => {
    const response = await apiClient.post(`/users/users/${userId}/approve`)
    return response.data
  },

  /**
   * 사용자 정보 수정 (관리자 전용)
   */
  updateUser: async (userId, data) => {
    const response = await apiClient.put(`/users/users/${userId}`, data)
    return response.data
  },

  /**
   * 사용자 삭제 (관리자 전용)
   */
  deleteUser: async (userId) => {
    const response = await apiClient.delete(`/users/users/${userId}`)
    return response.data
  },

  /**
   * 비밀번호 변경
   */
  changePassword: async (currentPassword, newPassword) => {
    const response = await apiClient.post('/users/password/change', {
      current_password: currentPassword,
      new_password: newPassword
    })
    return response.data
  },

  /**
   * 비밀번호 초기화 요청
   */
  requestPasswordReset: async (email) => {
    const response = await apiClient.post('/users/password/reset/request', {
      email
    })
    return response.data
  },

  /**
   * 관리자의 사용자 비밀번호 초기화 (관리자 전용)
   */
  adminResetPassword: async (userId) => {
    const response = await apiClient.post(`/users/users/${userId}/password/reset`)
    return response.data
  }
}

export default userService
