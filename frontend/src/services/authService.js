import apiClient from './api'

/**
 * 인증 관련 API 서비스
 */
export const authService = {
  /**
   * 로그인
   * @param {string} username - 사용자명
   * @param {string} password - 비밀번호
   * @returns {Promise<{access_token: string, token_type: string}>}
   */
  login: async (username, password) => {
    try {
      const response = await apiClient.post('/auth/login', {
        username,
        password
      })

      const { access_token, token_type } = response.data

      // 토큰을 localStorage에 저장
      localStorage.setItem('access_token', access_token)
      localStorage.setItem('token_type', token_type)

      return response.data
    } catch (error) {
      console.error('Login failed:', error)
      throw error
    }
  },

  /**
   * 로그아웃
   */
  logout: () => {
    localStorage.removeItem('access_token')
    localStorage.removeItem('token_type')
    localStorage.removeItem('user_info')
  },

  /**
   * 현재 로그인한 사용자 정보 조회
   * @returns {Promise<{username: string, role: string, disabled: boolean}>}
   */
  getCurrentUser: async () => {
    try {
      const response = await apiClient.get('/auth/me')

      // 사용자 정보를 localStorage에 저장
      localStorage.setItem('user_info', JSON.stringify(response.data))

      return response.data
    } catch (error) {
      console.error('Get current user failed:', error)
      throw error
    }
  },

  /**
   * 토큰 갱신
   * @returns {Promise<{access_token: string, token_type: string}>}
   */
  refreshToken: async () => {
    try {
      const response = await apiClient.post('/auth/refresh')

      const { access_token, token_type } = response.data

      // 새 토큰을 localStorage에 저장
      localStorage.setItem('access_token', access_token)
      localStorage.setItem('token_type', token_type)

      return response.data
    } catch (error) {
      console.error('Token refresh failed:', error)
      // 토큰 갱신 실패 시 로그아웃 처리
      authService.logout()
      throw error
    }
  },

  /**
   * 저장된 토큰 가져오기
   * @returns {string|null}
   */
  getToken: () => {
    return localStorage.getItem('access_token')
  },

  /**
   * 로그인 상태 확인
   * @returns {boolean}
   */
  isAuthenticated: () => {
    const token = localStorage.getItem('access_token')
    return !!token
  },

  /**
   * 저장된 사용자 정보 가져오기
   * @returns {object|null}
   */
  getUserInfo: () => {
    const userInfo = localStorage.getItem('user_info')
    return userInfo ? JSON.parse(userInfo) : null
  }
}

export default authService
