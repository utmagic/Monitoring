import React, { useState, useEffect, useMemo, useCallback } from 'react'
import { packagingApi } from '../services/api'
import { useAutoRefresh } from '../hooks/useAutoRefresh'

const PackagingCheckView = ({
  fromTime,
  toTime,
  selectedProductRecipes
}) => {
  const [activeSubTab, setActiveSubTab] = useState('bucket')
  const [data, setData] = useState({
    bucketData: [],
    communicationErrors: [],
    trayDefectStats: [],
    loading: false,
    error: null
  })
  const [hourlyNGData, setHourlyNGData] = useState({
    ngPositions: [],
    hourlyData: [],
    loading: false,
    error: null
  })

  const subTabs = [
    { id: 'bucket', label: '수함수량 / 통신검사이상, 트레이별 불량', icon: '⚠️' },
    { id: 'idCheckFail', label: '시간대별 불량 현황', icon: '🕗' }
  ]

  const fetchData = async () => {
    if (!selectedProductRecipes || selectedProductRecipes.length === 0) {
      setData(prev => ({ ...prev, loading: false }))
      setHourlyNGData(prev => ({ ...prev, loading: false }))
      return
    }

    setData(prev => ({ ...prev, loading: true, error: null }))
    setHourlyNGData(prev => ({ ...prev, loading: true, error: null }))

    try {
      // 제품코드/Recipe 추출 (필터링용)
      // selectedProductRecipes는 ["product_code|||recipe"] 형태의 문자열 배열
      let productCode = null
      let recipe = null
      if (selectedProductRecipes.length === 1) {
        const [pc, rec] = selectedProductRecipes[0].split('|||')
        productCode = pc
        recipe = rec
      }

      // 병렬로 두 API 호출
      const [bucketResult, hourlyResult] = await Promise.all([
        packagingApi.getBucketError(fromTime, toTime, productCode, recipe),
        packagingApi.getHourlyNGStats(fromTime, toTime, productCode, recipe)
      ])

      setData({
        bucketData: bucketResult.bucket_data || [],
        communicationErrors: bucketResult.communication_errors || [],
        idCheckFailData: bucketResult.id_check_fail || [],
        trayDefectStats: bucketResult.tray_defect_stats || [],
        loading: false,
        error: null
      })

      setHourlyNGData({
        ngPositions: hourlyResult.ng_positions || [],
        hourlyData: hourlyResult.hourly_data || [],
        loading: false,
        error: null
      })
    } catch (error) {
      setData(prev => ({
        ...prev,
        loading: false,
        error: error.message || '데이터를 불러오는데 실패했습니다.'
      }))
      setHourlyNGData(prev => ({
        ...prev,
        loading: false,
        error: error.message || '데이터를 불러오는데 실패했습니다.'
      }))
    }
  }

  useEffect(() => {
    fetchData()
  }, [selectedProductRecipes, fromTime, toTime])

  // 60초마다 자동 새로고침
  useAutoRefresh(fetchData, 60000)

  const renderBucketDataTable = () => (
    <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
      {/* 왼쪽 영역 (60%) - 수함 수량 이상 + 통신검사 이상 */}
      <div className="lg:col-span-3 space-y-6">
        {/* 첫 번째: 수함 수량 이상 */}
        <div className="bg-white rounded-lg shadow-md border-2 border-gray-300 overflow-hidden">
          <div className="bg-gradient-to-r from-orange-100 to-white border-b-2 border-orange-300 px-5 py-4">
            <h3 className="text-lg font-bold text-gray-900 flex items-center">
              <span className="w-1.5 h-7 bg-orange-500 mr-3 rounded"></span>
              📦 수함 수량 이상
            </h3>
          </div>
          <div className="overflow-x-auto">
            <table className="min-w-full">
              <thead className="bg-gray-100 border-b-2 border-gray-300">
                <tr>
                  <th className="px-6 py-4 text-center text-base font-bold text-gray-800">#</th>
                  <th className="px-6 py-4 text-left text-base font-bold text-gray-800">박스일자</th>
                  <th className="px-6 py-4 text-left text-base font-bold text-gray-800">팔레트번호</th>
                  <th className="px-6 py-4 text-left text-base font-bold text-gray-800">박스번호</th>
                  <th className="px-6 py-4 text-center text-base font-bold text-gray-800">포장수량</th>
                  <th className="px-6 py-4 text-center text-base font-bold text-gray-800">계획수량</th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {data.bucketData.map((row, index) => (
                  <tr key={index} className="hover:bg-blue-50 transition-colors">
                    <td className="px-6 py-4 whitespace-nowrap text-center text-base font-semibold text-gray-900">{index + 1}</td>
                    <td className="px-6 py-4 whitespace-nowrap text-base text-gray-800">{row.BDATE}</td>
                    <td className="px-6 py-4 whitespace-nowrap text-base text-gray-800">{row.PalletteLotID}</td>
                    <td className="px-6 py-4 whitespace-nowrap text-base text-gray-800">{row.BoxLotID}</td>
                    <td className="px-6 py-4 whitespace-nowrap text-center text-lg font-bold text-blue-600">{row.QRCodeCnt}</td>
                    <td className="px-6 py-4 whitespace-nowrap text-center text-lg font-bold text-gray-900">{row.MasterQty}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            {data.bucketData.length === 0 && !data.loading && (
              <div className="text-center py-12 text-gray-400 text-base">데이터가 없습니다.</div>
            )}
            {data.bucketData.length > 0 && (
              <div className="px-6 py-4 bg-gray-100 border-t-2 border-gray-300 text-right">
                <span className="text-base font-bold text-gray-900">계: {data.bucketData.length}</span>
              </div>
            )}
          </div>
        </div>

        {/* 두 번째: 통신검사 이상 */}
        <div className="bg-white rounded-lg shadow-md border-2 border-gray-300 overflow-hidden">
          <div className="bg-gradient-to-r from-red-100 to-white border-b-2 border-red-300 px-5 py-4">
            <h3 className="text-lg font-bold text-gray-900 flex items-center">
              <span className="w-1.5 h-7 bg-red-500 mr-3 rounded"></span>
              📡 통신검사 이상
            </h3>
          </div>
          <div className="overflow-x-auto">
            <table className="min-w-full">
              <thead className="bg-gray-100 border-b-2 border-gray-300">
                <tr>
                  <th className="px-6 py-4 text-center text-base font-bold text-gray-800">#</th>
                  <th className="px-6 py-4 text-left text-base font-bold text-gray-800">발생일시</th>
                  <th className="px-6 py-4 text-left text-base font-bold text-gray-800">팔레트ID</th>
                  <th className="px-6 py-4 text-left text-base font-bold text-gray-800">박스ID</th>
                  <th className="px-6 py-4 text-left text-base font-bold text-gray-800">뇌관ID</th>
                  <th className="px-6 py-4 text-left text-base font-bold text-gray-800">뇌관ID_ACK</th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {data.communicationErrors.map((row, index) => (
                  <tr key={index} className="hover:bg-red-50 transition-colors">
                    <td className="px-6 py-4 whitespace-nowrap text-center text-base font-semibold text-gray-900">{index + 1}</td>
                    <td className="px-6 py-4 whitespace-nowrap text-base text-gray-800">{row.발생일시}</td>
                    <td className="px-6 py-4 whitespace-nowrap text-base text-gray-800">{row.팔레트ID}</td>
                    <td className="px-6 py-4 whitespace-nowrap text-base text-gray-800">{row.박스ID}</td>
                    <td className="px-6 py-4 whitespace-nowrap text-base text-gray-800">{row.DOAVISION_QR}</td>
                    <td className="px-6 py-4 whitespace-nowrap text-base text-gray-800">{row.DOAVISION_QRACK}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            {data.communicationErrors.length === 0 && !data.loading && (
              <div className="text-center py-12 text-gray-400 text-base">선택한 기간에 통신 에러 데이터가 없습니다.</div>
            )}
            {data.communicationErrors.length > 0 && (
              <div className="px-6 py-4 bg-gray-100 border-t-2 border-gray-300 text-right">
                <span className="text-base font-bold text-gray-900">계: {data.communicationErrors.length}</span>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* 오른쪽 영역 (40%) - 트레이별 불량 현황 */}
      <div className="lg:col-span-2">
        <div className="bg-white rounded-lg shadow-md border-2 border-gray-300 overflow-hidden h-full flex flex-col">
          <div className="bg-gradient-to-r from-purple-100 to-white border-b-2 border-purple-300 px-5 py-4">
            <h3 className="text-lg font-bold text-gray-900 flex items-center">
              <span className="w-1.5 h-7 bg-purple-500 mr-3 rounded"></span>
              📊 트레이별 불량 현황
            </h3>
          </div>
          <div className="overflow-x-auto flex-grow flex flex-col">
            <table className="min-w-full">
              <thead className="bg-gray-100 border-b-2 border-gray-300">
                <tr>
                  <th className="px-6 py-4 text-center text-base font-bold text-gray-800">#</th>
                  <th className="px-6 py-4 text-left text-base font-bold text-gray-800">트레이 번호</th>
                  <th className="px-6 py-4 text-center text-base font-bold text-gray-800">불량 발생 수</th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {Array.from({ length: 5 }).map((_, index) => {
                  const trayData = data.trayDefectStats[index]
                  const hasData = trayData !== undefined
                  return (
                    <tr key={index} className="hover:bg-purple-50 transition-colors">
                      <td className="px-6 py-4 whitespace-nowrap text-center text-base font-semibold text-gray-900">{index + 1}</td>
                      <td className={`px-6 py-4 whitespace-nowrap text-base ${hasData ? 'text-gray-800' : 'text-gray-400'}`}>
                        {hasData ? trayData.트레이번호_파싱 : `${index + 1}위 트레이`}
                      </td>
                      <td className={`px-6 py-4 whitespace-nowrap text-center text-lg ${hasData ? 'font-bold text-red-600' : 'text-gray-300'}`}>
                        {hasData ? trayData.불량수 : '-'}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
            <div className="mt-auto px-6 py-4 bg-gray-100 border-t-2 border-gray-300 text-right">
              <span className="text-base font-bold text-gray-900">
                계: {data.trayDefectStats.reduce((sum, item) => sum + (item.불량수 || 0), 0)}
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  )

  const renderIdCheckFailTable = () => {
    const { ngPositions, hourlyData } = hourlyNGData

    // 헤더 타이틀 결정
    const getHeaderTitle = () => {
      if (!selectedProductRecipes || selectedProductRecipes.length === 0) {
        return '전체(0개 선택)'
      }
      if (selectedProductRecipes.length === 1) {
        // selectedProductRecipes는 ["product_code|||recipe"] 형태
        const [productCode, recipe] = selectedProductRecipes[0].split('|||')
        return `${productCode} / ${recipe}`
      }
      return `전체(${selectedProductRecipes.length}개 선택)`
    }

    const headerTitle = getHeaderTitle()

    // 데이터가 없는 경우
    if (!hourlyData || hourlyData.length === 0) {
      return (
        <div className="bg-white rounded-lg shadow-md border-2 border-gray-300 overflow-hidden">
          <div className="bg-gradient-to-r from-blue-100 to-white border-b-2 border-blue-300 px-5 py-4">
            <h3 className="text-lg font-bold text-gray-900 flex items-center">
              <span className="w-1.5 h-7 bg-blue-500 mr-3 rounded"></span>
              시간대별 불량 발생 현황
            </h3>
          </div>
          <div className="p-12 text-center text-gray-500">
            {hourlyNGData.loading ? '데이터를 불러오는 중...' : '선택한 기간에 데이터가 없습니다.'}
          </div>
        </div>
      )
    }

    // 합계 계산 함수
    const calculateTotal = (data, ngPos) => {
      const jig1Key = `${ngPos}_1번`
      const jig2Key = `${ngPos}_2번`
      const totalKey = `${ngPos}_합계`

      return {
        jig1: data.reduce((sum, d) => sum + (d[jig1Key] || 0), 0),
        jig2: data.reduce((sum, d) => sum + (d[jig2Key] || 0), 0),
        total: data.reduce((sum, d) => sum + (d[totalKey] || 0), 0)
      }
    }

    // 날짜별 주간/야간 데이터 그룹화
    const shiftGroups = []
    let currentDayData = []
    let currentNightData = []

    hourlyData.forEach((row, index) => {
      const time = row.time.split(' ')[1]
      const hour = parseInt(time.split(':')[0])

      // 주간 시간대 (07:00 ~ 18:00)
      if (hour >= 7 && hour <= 18) {
        // 이전 야간 데이터가 있으면 야간 합계 추가
        if (currentNightData.length > 0) {
          // 마지막 야간 행의 날짜에서 -1일
          const lastNightRow = currentNightData[currentNightData.length - 1]
          const lastNightDate = lastNightRow.time.split(' ')[0]
          const [year, month, day] = lastNightDate.split('-').map(Number)
          const date = new Date(year, month - 1, day - 1)
          const nightDateStr = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`

          shiftGroups.push({
            type: 'night',
            date: nightDateStr,
            data: currentNightData,
            insertBeforeIndex: index
          })
          currentNightData = []
        }
        currentDayData.push(row)
      }
      // 야간 시간대 (19:00 ~ 06:00)
      else {
        // 주간에서 야간으로 전환
        if (currentDayData.length > 0 && (hour === 19 || hour >= 0 && hour <= 6)) {
          // 마지막 주간 행의 날짜 사용
          const lastDayRow = currentDayData[currentDayData.length - 1]
          const dayDate = lastDayRow.time.split(' ')[0]

          shiftGroups.push({
            type: 'day',
            date: dayDate,
            data: currentDayData,
            insertBeforeIndex: index
          })
          currentDayData = []
        }
        currentNightData.push(row)
      }
    })

    // 마지막 데이터 처리
    if (currentDayData.length > 0) {
      const lastDayRow = currentDayData[currentDayData.length - 1]
      const dayDate = lastDayRow.time.split(' ')[0]

      shiftGroups.push({
        type: 'day',
        date: dayDate,
        data: currentDayData,
        insertBeforeIndex: hourlyData.length
      })
    }
    if (currentNightData.length > 0) {
      const lastNightRow = currentNightData[currentNightData.length - 1]
      const lastNightDate = lastNightRow.time.split(' ')[0]
      const [year, month, day] = lastNightDate.split('-').map(Number)
      const date = new Date(year, month - 1, day - 1)
      const nightDateStr = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`

      shiftGroups.push({
        type: 'night',
        date: nightDateStr,
        data: currentNightData,
        insertBeforeIndex: hourlyData.length
      })
    }

    // NG위치 타입별 색상 매핑
    const getNGType = (ngName) => {
      const lowerName = ngName.toLowerCase()
      if (lowerName.includes('plug') || lowerName.includes('플러그')) return 'Plug검사'
      if (lowerName.includes('외경')) return '외경검사'
      if (lowerName.includes('커넥터') || lowerName.includes('각선')) return '커넥터'
      if (lowerName.includes('권취') || lowerName.includes('index')) return 'S권취'
      if (lowerName.includes('홀더') || lowerName.includes('삽입')) return '홀더삽입'
      return 'default'
    }

    // 셀 색상 결정 함수
    const getCellColor = (value, ngType) => {
      if (value === 0) return ''

      if (ngType === 'Plug검사') {
        if (value >= 10) return 'bg-blue-400 text-white font-bold'
        if (value >= 5) return 'bg-blue-300 text-white font-bold'
        return 'bg-blue-200 font-bold'
      }
      if (ngType === '외경검사') {
        if (value >= 5) return 'bg-green-500 text-white font-bold'
        if (value >= 3) return 'bg-green-400 text-white font-bold'
        return 'bg-green-300 font-bold'
      }
      if (ngType === '커넥터') {
        if (value >= 7) return 'bg-red-600 text-white font-bold'
        if (value >= 3) return 'bg-red-400 text-white font-bold'
        return 'bg-red-300 font-bold'
      }
      if (ngType === 'S권취') {
        return 'bg-orange-400 text-white font-bold'
      }
      if (ngType === '홀더삽입') {
        return 'bg-pink-600 text-white font-bold'
      }

      return ''
    }

    return (
      <div className="bg-white rounded-lg shadow-md border-2 border-gray-300 overflow-hidden">
        <div className="bg-gradient-to-r from-blue-100 to-white border-b-2 border-blue-300 px-5 py-4">
          <h3 className="text-lg font-bold text-gray-900 flex items-center">
            <span className="w-1.5 h-7 bg-blue-500 mr-3 rounded"></span>
            시간대별 불량 발생 현황
          </h3>
        </div>

        {/* 테이블 */}
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-xs">
            {/* 헤더 */}
            <thead>
              {/* 첫 번째 행: 제품/Recipe 또는 전체 */}
              <tr className="bg-gray-200">
                <th rowSpan={3} className="border border-gray-400 px-3 py-2 font-bold text-sm">시간</th>
                <th colSpan={ngPositions.length * 3} className="border border-gray-400 px-3 py-2 font-bold text-sm">{headerTitle}</th>
                <th rowSpan={3} className="border border-gray-400 px-3 py-2 font-bold text-sm bg-green-100">양품수량</th>
              </tr>

              {/* 두 번째 행: 검사 항목 */}
              <tr className="bg-gray-100">
                {ngPositions.map((ngPos, idx) => (
                  <th key={idx} colSpan={3} className="border border-gray-400 px-2 py-2 font-bold text-xs">{ngPos}</th>
                ))}
              </tr>

              {/* 세 번째 행: 지그 번호 */}
              <tr className="bg-gray-100">
                {ngPositions.map((_, groupIndex) => (
                  <React.Fragment key={groupIndex}>
                    <th className="border border-gray-400 px-2 py-1.5 font-bold text-xs">1번 지그</th>
                    <th className="border border-gray-400 px-2 py-1.5 font-bold text-xs">2번 지그</th>
                    <th className="border border-gray-400 px-2 py-1.5 font-bold text-xs">합계</th>
                  </React.Fragment>
                ))}
              </tr>
            </thead>

            {/* 바디 */}
            <tbody>
              {hourlyData.map((row, index) => {
                // 현재 인덱스에 삽입할 합계가 있는지 확인
                const shiftsToInsert = shiftGroups.filter(g => g.insertBeforeIndex === index)

                return (
                  <React.Fragment key={`fragment-${index}`}>
                    {/* 합계 행 삽입 */}
                    {shiftsToInsert.map((shift, shiftIdx) => {
                      const totals = {}
                      let goodCount = 0

                      ngPositions.forEach(ngPos => {
                        totals[ngPos] = calculateTotal(shift.data, ngPos)
                      })
                      goodCount = shift.data.reduce((sum, d) => sum + (d.good_count || 0), 0)

                      return (
                        <tr key={`${shift.type}-${shift.date}-${shiftIdx}`} className="bg-gray-300">
                          <td className="border border-gray-400 px-3 py-2 font-bold text-center">
                            [{shift.date}] {shift.type === 'day' ? '주간' : '야간'} 합계
                          </td>
                          {ngPositions.map((ngPos, idx) => {
                            const ngType = getNGType(ngPos)
                            const total = totals[ngPos] || { jig1: 0, jig2: 0, total: 0 }
                            return (
                              <React.Fragment key={idx}>
                                <td className={`border border-gray-400 px-2 py-2 text-center ${getCellColor(total.jig1, ngType)}`}>{total.jig1}</td>
                                <td className={`border border-gray-400 px-2 py-2 text-center ${getCellColor(total.jig2, ngType)}`}>{total.jig2}</td>
                                <td className={`border border-gray-400 px-2 py-2 text-center ${getCellColor(total.total, ngType)}`}>{total.total}</td>
                              </React.Fragment>
                            )
                          })}
                          <td className="border border-gray-400 px-2 py-2 text-center font-bold bg-green-200 text-green-900">{goodCount}</td>
                        </tr>
                      )
                    })}

                    {/* 현재 행 */}
                    <tr key={index} className="hover:bg-blue-50">
                      <td className="border border-gray-400 px-3 py-2 text-center bg-blue-100">{row.time}</td>
                      {ngPositions.map((ngPos, idx) => {
                        const ngType = getNGType(ngPos)
                        const jig1 = row[`${ngPos}_1번`] || 0
                        const jig2 = row[`${ngPos}_2번`] || 0
                        const total = row[`${ngPos}_합계`] || 0
                        return (
                          <React.Fragment key={idx}>
                            <td className={`border border-gray-400 px-2 py-2 text-center ${getCellColor(jig1, ngType)}`}>{jig1}</td>
                            <td className={`border border-gray-400 px-2 py-2 text-center ${getCellColor(jig2, ngType)}`}>{jig2}</td>
                            <td className={`border border-gray-400 px-2 py-2 text-center ${getCellColor(total, ngType)}`}>{total}</td>
                          </React.Fragment>
                        )
                      })}
                      <td className="border border-gray-400 px-2 py-2 text-center bg-green-50 text-green-900 font-semibold">{row.good_count || 0}</td>
                    </tr>
                  </React.Fragment>
                )
              })}

              {/* 마지막 합계 행 */}
              {shiftGroups.filter(g => g.insertBeforeIndex === hourlyData.length).map((shift, shiftIdx) => {
                const totals = {}
                let goodCount = 0

                ngPositions.forEach(ngPos => {
                  totals[ngPos] = calculateTotal(shift.data, ngPos)
                })
                goodCount = shift.data.reduce((sum, d) => sum + (d.good_count || 0), 0)

                return (
                  <tr key={`${shift.type}-${shift.date}-${shiftIdx}`} className="bg-gray-300">
                    <td className="border border-gray-400 px-3 py-2 font-bold text-center">
                      [{shift.date}] {shift.type === 'day' ? '주간' : '야간'} 합계
                    </td>
                    {ngPositions.map((ngPos, idx) => {
                      const ngType = getNGType(ngPos)
                      const total = totals[ngPos] || { jig1: 0, jig2: 0, total: 0 }
                      return (
                        <React.Fragment key={idx}>
                          <td className={`border border-gray-400 px-2 py-2 text-center ${getCellColor(total.jig1, ngType)}`}>{total.jig1}</td>
                          <td className={`border border-gray-400 px-2 py-2 text-center ${getCellColor(total.jig2, ngType)}`}>{total.jig2}</td>
                          <td className={`border border-gray-400 px-2 py-2 text-center ${getCellColor(total.total, ngType)}`}>{total.total}</td>
                        </React.Fragment>
                      )
                    })}
                    <td className="border border-gray-400 px-2 py-2 text-center font-bold bg-green-200 text-green-900">{goodCount}</td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50 relative">
      {/* 로딩 오버레이 */}
      {data.loading && (
        <div className="fixed top-0 left-0 right-0 bg-blue-500 text-white px-4 py-2 z-50 flex items-center justify-center gap-2 shadow-lg">
          <svg className="animate-spin h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
          </svg>
          <span className="text-sm font-medium">데이터 갱신 중...</span>
        </div>
      )}

      {/* 본문 */}
      <div className="mx-auto px-4 py-3">
        {/* 서브 탭 */}
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden">
          <div className="flex border-b border-gray-200">
            {subTabs.map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveSubTab(tab.id)}
                className={`
                  flex-1 px-4 py-3 text-sm font-medium transition-all duration-200
                  ${activeSubTab === tab.id
                    ? 'bg-blue-50 text-blue-600 border-b-2 border-blue-500'
                    : 'text-gray-600 hover:bg-gray-50'
                  }
                `}
              >
                <span className="mr-2">{tab.icon}</span>
                {tab.label}
              </button>
            ))}
          </div>

          {/* 테이블 콘텐츠 */}
          <div className="p-6">
            {data.error && (
              <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded">
                {data.error}
              </div>
            )}

            {!data.error && (
              <>
                {activeSubTab === 'bucket' && renderBucketDataTable()}
                {activeSubTab === 'idCheckFail' && renderIdCheckFailTable()}
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

export default PackagingCheckView
