import axios from 'axios'

const API_BASE_URL = import.meta.env.VITE_API_URL || '/api'

const apiClient = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
})

// Request 인터셉터: 모든 요청에 JWT 토큰 자동 추가
apiClient.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('access_token')
    if (token) {
      config.headers.Authorization = `Bearer ${token}`
    }
    return config
  },
  (error) => {
    return Promise.reject(error)
  }
)

// Response 인터셉터: 401 에러 시 로그인 페이지로 리다이렉트
apiClient.interceptors.response.use(
  (response) => {
    return response
  },
  (error) => {
    if (error.response?.status === 401) {
      // 토큰이 만료되었거나 유효하지 않은 경우
      localStorage.removeItem('access_token')
      localStorage.removeItem('token_type')
      localStorage.removeItem('user_info')

      // 로그인 페이지로 리다이렉트 (현재 페이지 URL을 저장)
      const currentPath = window.location.pathname
      if (currentPath !== '/login') {
        localStorage.setItem('redirect_after_login', currentPath)
        window.location.href = '/login'
      }
    }
    return Promise.reject(error)
  }
)

// 기본 시간 범위 상수
const DEFAULT_FROM_TIME = import.meta.env.VITE_DEFAULT_FROM_TIME
const DEFAULT_TO_TIME = import.meta.env.VITE_DEFAULT_TO_TIME

// 공통 파라미터 빌드 함수
const buildParams = (fromTime, toTime, productCode = null, recipe = null, useDefaults = false) => {
  const params = {}

  const finalFromTime = useDefaults ? (fromTime || DEFAULT_FROM_TIME) : fromTime
  const finalToTime = useDefaults ? (toTime || DEFAULT_TO_TIME) : toTime

  if (finalFromTime) params.from_time = finalFromTime
  if (finalToTime) params.to_time = finalToTime
  if (productCode) params.product_code = productCode
  if (recipe) params.recipe = recipe

  return params
}

export const monitoringApi = {
  // 제품코드/Recipe 목록 조회
  getProductRecipes: async (fromTime = null, toTime = null) => {
    const params = buildParams(fromTime, toTime)
    const response = await apiClient.get('/product-recipes', { params })
    return response.data
  },

  // 2-1호기 대시보드
  getDashboard: async (fromTime = null, toTime = null, productCode = null, recipe = null) => {
    const params = buildParams(fromTime, toTime, productCode, recipe, true)
    const response = await apiClient.get('/dashboard', { params })
    return response.data
  },

  // 1호기 대시보드 (Analytics 페이지용)
  getMachine1Dashboard: async (fromTime = null, toTime = null, productCode = null, recipe = null) => {
    const params = buildParams(fromTime, toTime, productCode, recipe, true)
    // TODO: 백엔드에 1호기용 엔드포인트 구현 필요
    // 예: const response = await apiClient.get('/dashboard/machine1', { params })
    const response = await apiClient.get('/dashboard', { params })
    return response.data
  },

  healthCheck: async () => {
    const response = await apiClient.get('/health')
    return response.data
  },
}

export const packagingApi = {
  // 박스 수량 불일치 및 통신 에러 조회
  getBucketError: async (fromTime = null, toTime = null, productCode = null, recipe = null) => {
    const params = buildParams(fromTime, toTime, productCode, recipe)
    const response = await apiClient.get('/packaging/bucket-error', { params })
    return response.data
  },

  // 시간대별 불량 발생 현황 조회
  getHourlyNGStats: async (fromTime = null, toTime = null, productCode = null, recipe = null) => {
    const params = buildParams(fromTime, toTime, productCode, recipe)
    const response = await apiClient.get('/packaging/hourly-ng-stats', { params })
    return response.data
  },
}

export default apiClient
