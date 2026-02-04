import { useState, useEffect, useCallback } from 'react'
import { useAutoRefresh } from '../hooks/useAutoRefresh'
import NGRankingTable from './NGRankingTable'
import NGHistoryTable from './NGHistoryTable'
import MetricCard from './MetricCard'

const DashboardLayout = ({
  fetchDataFn,
  periodMode,
  fromTime,
  toTime,
  selectedProductRecipes,
  isAllSelected,
  getRealtimeRange,
  convertToBackendFormat,
  onDataFetched
}) => {
  const [dashboardData, setDashboardData] = useState(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)
  const [selectedNGName, setSelectedNGName] = useState(null)

  const fetchDashboard = useCallback(async () => {
    if (!selectedProductRecipes || selectedProductRecipes.length === 0) {
      setLoading(false)
      return
    }

    try {
      setLoading(true)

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

      // 전체 선택인 경우 product_code와 recipe를 null로 전달
      let productCode = null
      let recipe = null

      if (!isAllSelected && selectedProductRecipes.length === 1) {
        // 단일 선택인 경우에만 파라미터 전달
        const [pc, rec] = selectedProductRecipes[0].split('|||')
        productCode = pc
        recipe = rec
      }

      const data = await fetchDataFn(apiFromTime, apiToTime, productCode, recipe)
      setDashboardData(data)
      setError(null)

      // 데이터 조회 성공 시 부모 컴포넌트에 알림
      if (onDataFetched) {
        onDataFetched()
      }
    } catch (err) {
      setError(err.message)
      console.error('Failed to fetch dashboard data:', err)
    } finally {
      setLoading(false)
    }
  }, [selectedProductRecipes, isAllSelected, periodMode, fromTime, toTime, fetchDataFn, getRealtimeRange, convertToBackendFormat, onDataFetched])

  useEffect(() => {
    fetchDashboard()
  }, [fetchDashboard])

  // 60초마다 자동 새로고침
  useAutoRefresh(fetchDashboard, 60000)

  // NG위치 클릭 핸들러
  const handleNGNameClick = (ngName) => {
    setSelectedNGName((prevSelected) => (prevSelected === ngName ? null : ngName))
  }

  if (loading && !dashboardData) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-xl text-gray-600">로딩중...</div>
      </div>
    )
  }

  if (error && !dashboardData) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-xl text-red-600">에러: {error}</div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50 relative">
      {/* 로딩 오버레이 */}
      {loading && dashboardData && (
        <div className="fixed top-0 left-0 right-0 bg-blue-500 text-white px-4 py-2 z-50 flex items-center justify-center gap-2 shadow-lg">
          <svg className="animate-spin h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
          </svg>
          <span className="text-sm font-medium">데이터 갱신 중...</span>
        </div>
      )}

      {/* 본문 */}
      <div className="mx-auto px-3 py-2">
        <div className="grid grid-cols-20 gap-3">
          {/* 왼쪽 패널 - 35% */}
          <div className="col-span-7 space-y-3">
            <div className="grid grid-cols-3 gap-2">
              <MetricCard
                title="양품"
                value={dashboardData?.metrics.ok_count || 0}
                color="blue"
                compact={false}
              />
              <MetricCard
                title="불량"
                value={dashboardData?.metrics.ng_count || 0}
                color="pink"
                compact={false}
              />
              <MetricCard
                title="양품률"
                value={`${dashboardData?.metrics.ok_ratio || 0}%`}
                color="green"
                compact={false}
              />
            </div>

            {/* 일일 NG 발생 순위 */}
            <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-3">
              <h2 className="text-base font-bold text-gray-800 mb-2">일일 NG 발생 순위</h2>
              <NGRankingTable
                data={dashboardData?.ng_ranking || []}
                showRatio={true}
                showAvgCycle={true}
                onRowClick={handleNGNameClick}
                selectedNGName={selectedNGName}
              />
            </div>

            {/* PCB 조립 */}
            <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-3">
              <details open>
                <summary className="text-base font-bold text-gray-800 mb-2 cursor-pointer">PCB 조립</summary>
                <NGRankingTable
                  data={dashboardData?.pcb_ng_list || []}
                  showAvgCycle={true}
                  onRowClick={handleNGNameClick}
                  selectedNGName={selectedNGName}
                />
                <div className="mt-2 text-right text-sm font-semibold text-gray-700">
                  계: {dashboardData?.pcb_ng_total || 0}
                </div>
              </details>
            </div>

            {/* 예외 목록 */}
            <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-3">
              <details>
                <summary className="text-base font-bold text-gray-800 mb-2 cursor-pointer">예외 목록</summary>
                <NGRankingTable
                  data={dashboardData?.exception_list || []}
                  showAvgCycle={true}
                  onRowClick={handleNGNameClick}
                  selectedNGName={selectedNGName}
                />
                <div className="mt-2 text-right text-sm font-semibold text-gray-700">
                  계: {dashboardData?.exception_total || 0}
                </div>
              </details>
            </div>
          </div>

          {/* 오른쪽 패널 - 65% */}
          <div className="col-span-13">
            <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-3">
              <div className="flex justify-between items-center mb-2">
                <h2 className="text-base font-bold text-gray-800">NG 발생 이력 (PCB 조립 과정 NG 포함)</h2>
                <div className="text-sm text-gray-600">
                  {selectedNGName ? (
                    <>
                      <span className="font-semibold text-blue-600">{selectedNGName}</span>{' '}
                      필터링:{' '}
                      {dashboardData?.ng_history?.filter((item) => item.ng_name === selectedNGName).length || 0}건
                      {' / 전체: '}
                      {dashboardData?.ng_history?.length || 0}건
                    </>
                  ) : (
                    <>총 {dashboardData?.ng_history?.length || 0}건</>
                  )}
                </div>
              </div>

              <NGHistoryTable
                data={dashboardData?.ng_history || []}
                alertList={dashboardData?.alert_ng_list || []}
                selectedNGName={selectedNGName}
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

export default DashboardLayout
