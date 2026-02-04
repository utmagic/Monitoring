import { useState, useEffect, useCallback, useRef } from 'react'
import { monitoringApi } from '../services/api'
import DashboardLayout from '../components/DashboardLayout'
import PackagingCheckView from '../components/PackagingCheckView'

const Dash2_1 = () => {
  const [activeTab, setActiveTab] = useState('dashboard')

  // 생산기간 모드: 실시간 / 선택
  const [periodMode, setPeriodMode] = useState('realtime')
  const [fromTime, setFromTime] = useState('')
  const [toTime, setToTime] = useState('')
  const [fromDate, setFromDate] = useState('')
  const [toDate, setToDate] = useState('')

  // 제품코드/Recipe 선택
  const [productRecipes, setProductRecipes] = useState([])
  const [selectedProductRecipes, setSelectedProductRecipes] = useState([])
  const [isAllSelected, setIsAllSelected] = useState(true)
  const [isDropdownOpen, setIsDropdownOpen] = useState(false)
  const [lastUpdate, setLastUpdate] = useState(null)
  const dropdownRef = useRef(null)

  const tabs = [
    { id: 'dashboard', label: '불량현황 모니터링', icon: '📊' },
    { id: 'packaging', label: '불량 상세', icon: '📦' }
  ]

  // 드롭다운 외부 클릭 감지
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setIsDropdownOpen(false)
      }
    }

    if (isDropdownOpen) {
      document.addEventListener('mousedown', handleClickOutside)
    }

    return () => {
      document.removeEventListener('mousedown', handleClickOutside)
    }
  }, [isDropdownOpen])

  // 실시간 조회 기간 계산
  // 현재 시간이 07:00 이전이면 전일 17:00부터 현재까지
  // 현재 시간이 07:00 이후면 당일 07:00부터 현재까지
  const getRealtimeRange = useCallback(() => {
    const now = new Date()
    const currentHour = now.getHours()

    let startTime
    if (currentHour < 7) {
      // 07:00 이전이면 전일 17:00
      const yesterday = new Date(now)
      yesterday.setDate(yesterday.getDate() - 1)
      startTime = new Date(yesterday.getFullYear(), yesterday.getMonth(), yesterday.getDate(), 17, 0, 0)
    } else {
      // 07:00 이후면 당일 07:00
      startTime = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 7, 0, 0)
    }

    const formatDateTime = (date) => {
      const year = date.getFullYear()
      const month = String(date.getMonth() + 1).padStart(2, '0')
      const day = String(date.getDate()).padStart(2, '0')
      const hours = String(date.getHours()).padStart(2, '0')
      const minutes = String(date.getMinutes()).padStart(2, '0')
      const seconds = String(date.getSeconds()).padStart(2, '0')
      return `${year}-${month}-${day} ${hours}:${minutes}:${seconds}`
    }

    return {
      from: formatDateTime(startTime),
      to: formatDateTime(now)
    }
  }, [])

  // datetime-local 값을 백엔드 형식으로 변환
  const convertToBackendFormat = useCallback((datetimeLocalValue) => {
    if (!datetimeLocalValue) return null
    return datetimeLocalValue.replace('T', ' ') + ':00'
  }, [])

  // 날짜 선택 시 자동으로 07:00 설정
  const handleFromDateChange = useCallback((e) => {
    const date = e.target.value // YYYY-MM-DD 형식
    setFromDate(date)
    if (date) {
      setFromTime(date + 'T07:00') // datetime-local 형식으로 저장
    } else {
      setFromTime('')
    }
  }, [])

  const handleToDateChange = useCallback((e) => {
    const date = e.target.value // YYYY-MM-DD 형식
    setToDate(date)
    if (date) {
      setToTime(date + 'T07:00') // datetime-local 형식으로 저장
    } else {
      setToTime('')
    }
  }, [])

  // 제품코드/Recipe 목록 조회
  const fetchProductRecipes = useCallback(async (fromTime, toTime) => {
    try {
      const data = await monitoringApi.getProductRecipes(fromTime, toTime)
      setProductRecipes(data.items || [])

      if (data.items && data.items.length > 0) {
        // 전체 선택으로 초기화
        const allKeys = data.items.map((item) => `${item.product_code}|||${item.recipe}`)
        setSelectedProductRecipes(allKeys)
        setIsAllSelected(true)
        return allKeys
      } else {
        setSelectedProductRecipes([])
        setIsAllSelected(false)
        return []
      }
    } catch (err) {
      console.error('Failed to fetch product recipes:', err)
      setProductRecipes([])
      setSelectedProductRecipes([])
      setIsAllSelected(false)
      return []
    }
  }, [])

  // 체크박스 핸들러
  const handleToggleAll = useCallback(() => {
    if (isAllSelected) {
      setSelectedProductRecipes([])
      setIsAllSelected(false)
    } else {
      const allKeys = productRecipes.map((item) => `${item.product_code}|||${item.recipe}`)
      setSelectedProductRecipes(allKeys)
      setIsAllSelected(true)
    }
  }, [isAllSelected, productRecipes])

  const handleToggleItem = useCallback((key) => {
    setSelectedProductRecipes((prev) => {
      const newSelected = prev.includes(key)
        ? prev.filter((k) => k !== key)
        : [...prev, key]

      setIsAllSelected(newSelected.length === productRecipes.length)
      return newSelected
    })
  }, [productRecipes.length])

  // 초기 로드
  useEffect(() => {
    const initialize = async () => {
      let apiFromTime = null
      let apiToTime = null

      if (periodMode === 'realtime') {
        const range = getRealtimeRange()
        apiFromTime = range.from
        apiToTime = range.to
      }

      await fetchProductRecipes(apiFromTime, apiToTime)
      setLastUpdate(new Date())
    }

    initialize()
  }, [])

  // 조회 버튼 클릭 핸들러
  const handleSearch = useCallback(async () => {
    let apiFromTime = null
    let apiToTime = null

    if (periodMode === 'realtime') {
      const range = getRealtimeRange()
      apiFromTime = range.from
      apiToTime = range.to
    } else if (periodMode === 'select' && fromTime && toTime) {
      apiFromTime = convertToBackendFormat(fromTime)
      apiToTime = convertToBackendFormat(toTime)
    }

    await fetchProductRecipes(apiFromTime, apiToTime)
    setLastUpdate(new Date())
  }, [periodMode, fromTime, toTime, getRealtimeRange, convertToBackendFormat, fetchProductRecipes])

  // periodMode 변경 시
  useEffect(() => {
    if (periodMode === 'realtime') {
      handleSearch()
    }
  }, [periodMode, handleSearch])

  // 선택 모드에서 날짜가 변경될 때 자동으로 조회
  useEffect(() => {
    if (periodMode === 'select' && fromTime && toTime) {
      handleSearch()
    }
  }, [fromTime, toTime, periodMode, handleSearch])

  // 데이터 조회 성공 시 업데이트 시간 갱신
  const handleDataFetched = useCallback(() => {
    setLastUpdate(new Date())
  }, [])

  return (
    <div className="min-h-screen bg-gray-50">
      {/* 조회조건 헤더 */}
      <div className="bg-gray-50 px-4 py-3">
        <div className="mx-auto">
          <div className="grid grid-cols-8 gap-3 items-center">
            {/* 제품코드 + Recipe: col-span-2 */}
            <div className="col-span-2">
              <div className="bg-white rounded-2xl border border-gray-200 px-4 py-3 shadow-sm">
                <div className="text-xs text-gray-600 mb-2">제품코드 / Recipe 선택</div>
                {productRecipes.length > 0 ? (
                  <div className="relative" ref={dropdownRef}>
                    <button
                      onClick={() => setIsDropdownOpen(!isDropdownOpen)}
                      className="w-full px-3 py-2 bg-white text-gray-900 text-sm font-semibold rounded-lg border border-gray-300 shadow-sm hover:bg-gray-50 focus:outline-none focus:border-blue-500 text-left flex justify-between items-center"
                    >
                      <span>
                        {isAllSelected
                          ? `전체 (${productRecipes.length}개 제품)`
                          : selectedProductRecipes.length === 1
                          ? (() => {
                              const [pc, rec] = selectedProductRecipes[0].split('|||')
                              return `${pc} / ${rec}`
                            })()
                          : `${selectedProductRecipes.length}개 선택됨`}
                      </span>
                      <span className="text-gray-400">{isDropdownOpen ? '▲' : '▼'}</span>
                    </button>
                    {isDropdownOpen && (
                      <div className="absolute z-10 w-full mt-1 bg-white border border-gray-300 rounded-lg shadow-lg max-h-64 overflow-y-auto">
                        <label className="flex items-center px-3 py-2 hover:bg-gray-50 cursor-pointer border-b border-gray-200">
                          <input
                            type="checkbox"
                            checked={isAllSelected}
                            onChange={handleToggleAll}
                            className="mr-2 w-4 h-4"
                          />
                          <span className="text-sm font-semibold text-gray-900">전체 선택</span>
                        </label>
                        {productRecipes.map((item, index) => {
                          const key = `${item.product_code}|||${item.recipe}`
                          return (
                            <label
                              key={index}
                              className="flex items-center px-3 py-2 hover:bg-gray-50 cursor-pointer"
                            >
                              <input
                                type="checkbox"
                                checked={selectedProductRecipes.includes(key)}
                                onChange={() => handleToggleItem(key)}
                                className="mr-2 w-4 h-4"
                              />
                              <span className="text-sm text-gray-800">
                                {item.product_code} / {item.recipe} ({item.total_qty}건)
                              </span>
                            </label>
                          )
                        })}
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="text-sm text-gray-500">조회된 제품이 없습니다</div>
                )}
              </div>
            </div>

            {/* 생산기간: col-span-5 */}
            <div className="col-span-5 flex items-center justify-center gap-3">
              {/* 라디오 박스 */}
              <div className="bg-white rounded-xl border border-gray-200 px-3 py-2 shadow-sm">
                <div className="flex items-center gap-4 text-sm text-gray-700">
                  <label className="flex items-center gap-2 cursor-pointer select-none">
                    <input
                      type="radio"
                      name="periodMode"
                      value="realtime"
                      checked={periodMode === 'realtime'}
                      onChange={() => setPeriodMode('realtime')}
                    />
                    <span>실시간</span>
                  </label>

                  <label className="flex items-center gap-2 cursor-pointer select-none">
                    <input
                      type="radio"
                      name="periodMode"
                      value="select"
                      checked={periodMode === 'select'}
                      onChange={() => setPeriodMode('select')}
                    />
                    <span>선택</span>
                  </label>
                </div>
              </div>

              {/* 생산기간 라벨 */}
              <div className="text-base font-bold text-gray-800 whitespace-nowrap">
                생산기간:
              </div>

              {/* 실시간: 입력 숨김 + 라벨 */}
              {periodMode === 'realtime' && (
                <div className="px-3 py-1.5 rounded-full bg-blue-50 text-blue-700 text-sm font-medium border border-blue-200">
                  {new Date().getHours() < 7 ? '전일 오후 5시 ~ 현재' : '당일 오전 7시 ~ 현재'}
                </div>
              )}

              {/* 선택: 입력 표시 */}
              {periodMode === 'select' && (
                <>
                  <div className="flex flex-col gap-1">
                    <input
                      type="date"
                      className="w-[190px] px-3 py-1.5 bg-white text-gray-800 text-sm rounded-lg border border-gray-300 shadow-sm focus:outline-none focus:border-blue-500"
                      value={fromDate}
                      onChange={handleFromDateChange}
                    />
                    {fromTime && (
                      <div className="text-xs text-gray-600 px-1">
                        {fromTime.replace('T', ' ')}:00
                      </div>
                    )}
                  </div>

                  <span className="text-base font-bold text-gray-800">-</span>

                  <div className="flex flex-col gap-1">
                    <input
                      type="date"
                      className="w-[190px] px-3 py-1.5 bg-white text-gray-800 text-sm rounded-lg border border-gray-300 shadow-sm focus:outline-none focus:border-blue-500"
                      value={toDate}
                      onChange={handleToDateChange}
                    />
                    {toTime && (
                      <div className="text-xs text-gray-600 px-1">
                        {toTime.replace('T', ' ')}:00
                      </div>
                    )}
                  </div>

                  <button
                    onClick={handleSearch}
                    className="px-4 py-1.5 bg-blue-600 text-white text-sm font-medium rounded-lg hover:bg-blue-700 transition-colors shadow-sm cursor-pointer"
                  >
                    조회
                  </button>
                </>
              )}
            </div>

            {/* 업데이트 시간: col-span-1 */}
            <div className="col-span-1">
              <div className="bg-white rounded-2xl border border-gray-200 px-4 py-3 shadow-sm text-right">
                <div className="text-xs text-gray-600 mb-1">업데이트 일시</div>
                <div className="text-sm font-semibold text-gray-800">
                  {lastUpdate ? lastUpdate.toLocaleString('ko-KR', {
                    year: 'numeric',
                    month: '2-digit',
                    day: '2-digit',
                    hour: '2-digit',
                    minute: '2-digit',
                    second: '2-digit',
                    hour12: false
                  }) : '-'}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* 탭 헤더 */}
      <div className="bg-white shadow-md">
        <div className="max-w-full mx-auto px-4">
          <div className="flex space-x-1 border-b border-gray-200">
            {tabs.map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`
                  px-6 py-3 text-sm font-medium transition-all duration-200 cursor-pointer
                  ${activeTab === tab.id
                    ? 'border-b-2 border-blue-500 text-blue-600 bg-blue-50'
                    : 'text-gray-600 hover:text-gray-900 hover:bg-gray-50'
                  }
                `}
              >
                <span className="mr-2">{tab.icon}</span>
                {tab.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* 탭 콘텐츠 */}
      <div className="w-full">
        {activeTab === 'dashboard' && (
          <DashboardLayout
            title="전자뇌관 2-1호기 불량현황 모니터링"
            fetchDataFn={monitoringApi.getDashboard}
            periodMode={periodMode}
            fromTime={fromTime}
            toTime={toTime}
            selectedProductRecipes={selectedProductRecipes}
            isAllSelected={isAllSelected}
            getRealtimeRange={getRealtimeRange}
            convertToBackendFormat={convertToBackendFormat}
            onDataFetched={handleDataFetched}
          />
        )}
        {activeTab === 'packaging' && (
          <PackagingCheckView
            periodMode={periodMode}
            fromTime={fromTime}
            toTime={toTime}
            selectedProductRecipes={selectedProductRecipes}
            isAllSelected={isAllSelected}
            getRealtimeRange={getRealtimeRange}
            convertToBackendFormat={convertToBackendFormat}
          />
        )}
      </div>
    </div>
  )
}

export default Dash2_1
