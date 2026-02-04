import { useState } from 'react'
import * as XLSX from 'xlsx'

const NGHistoryTable = ({ data, alertList = [], selectedNGName }) => {
  const [sortConfig, setSortConfig] = useState({ key: null, direction: 'asc' })

  if (!data || data.length === 0) {
    return <div className="text-gray-500 text-center py-4">데이터가 없습니다</div>
  }

  const formatValue = (value) => {
    if (value === null || value === undefined || value === '') return 'None'
    return value
  }

  const formatNGCategory = (value) => {
    if (value === null || value === undefined || value === '' || value === 'None') return ''
    return value
  }

  // 선택된 NG위치로 필터링
  const filteredData = selectedNGName
    ? data.filter(item => item.ng_name === selectedNGName)
    : data

  // 정렬 함수
  const handleSort = (key) => {
    let direction = 'asc'
    if (sortConfig.key === key && sortConfig.direction === 'asc') {
      direction = 'desc'
    }
    setSortConfig({ key, direction })
  }

  // 정렬된 데이터
  const sortedData = [...filteredData].sort((a, b) => {
    if (!sortConfig.key) return 0

    let aValue = a[sortConfig.key]
    let bValue = b[sortConfig.key]

    // 'None' 값 처리
    if (aValue === null || aValue === undefined || aValue === '' || aValue === 'None') aValue = ''
    if (bValue === null || bValue === undefined || bValue === '' || bValue === 'None') bValue = ''

    // 숫자 비교
    if (typeof aValue === 'number' && typeof bValue === 'number') {
      return sortConfig.direction === 'asc' ? aValue - bValue : bValue - aValue
    }

    // 문자열 비교
    const aStr = String(aValue).toLowerCase()
    const bStr = String(bValue).toLowerCase()

    if (aStr < bStr) return sortConfig.direction === 'asc' ? -1 : 1
    if (aStr > bStr) return sortConfig.direction === 'asc' ? 1 : -1
    return 0
  })

  // 정렬 아이콘 표시
  const getSortIcon = (columnKey) => {
    if (sortConfig.key !== columnKey) return ' ⇅'
    return sortConfig.direction === 'asc' ? ' ▲' : ' ▼'
  }

  // 엑셀 다운로드 함수
  const handleExcelDownload = () => {
    // 다운로드할 데이터 준비 (정렬된 데이터 사용)
    const excelData = sortedData.map(item => ({
      'NG구분': formatNGCategory(item.ng_category),
      '제품코드/Recipe': `${formatValue(item.product_code)}/${formatValue(item.recipe_name)}`,
      'NG위치': item.ng_name,
      '발생(배출)시간': formatValue(item.occurrence_time),
      '뇌관ID': formatValue(item.detonator_id),
      '권취기/인텍스번호': formatValue(item.winding_unit_index),
      '사출 CAVITY': formatValue(item.cavity),
      '트레이번호(각선조립/뇌관조립)': formatValue(item.tray_info)
    }))

    // 워크시트 생성
    const worksheet = XLSX.utils.json_to_sheet(excelData)

    // 워크북 생성
    const workbook = XLSX.utils.book_new()
    XLSX.utils.book_append_sheet(workbook, worksheet, 'NG 발생 이력')

    // 파일명 생성 (현재 날짜시간 포함)
    const now = new Date()
    const dateStr = now.toISOString().slice(0, 19).replace(/:/g, '-')
    const filename = selectedNGName
      ? `NG발생이력_${selectedNGName}_${dateStr}.xlsx`
      : `NG발생이력_전체_${dateStr}.xlsx`

    // 파일 다운로드
    XLSX.writeFile(workbook, filename)
  }

  return (
    <div>
      <div className="mb-2 flex justify-end">
        <button
          onClick={handleExcelDownload}
          className="px-4 py-2 bg-green-600 text-white text-sm font-medium rounded hover:bg-green-700 transition-colors flex items-center gap-2 cursor-pointer"
        >
          <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
          </svg>
          엑셀 다운로드
        </button>
      </div>
      <div className="overflow-auto" style={{ maxHeight: '995px' }}>
        <table className="w-full text-xs border-collapse border border-gray-200 bg-white">
        <thead className="bg-gray-100 sticky top-0">
          <tr>
            <th
              className="px-2 py-2 text-center font-bold text-gray-700 border whitespace-nowrap cursor-pointer hover:bg-gray-100 text-base"
              onClick={() => handleSort('ng_category')}
            >
              구분{getSortIcon('ng_category')}
            </th>
            <th
              className="px-2 py-2 text-center font-bold text-gray-700 border whitespace-nowrap cursor-pointer hover:bg-gray-100 text-base"
              onClick={() => handleSort('product_code')}
            >
              제품코드/Recipe{getSortIcon('product_code')}
            </th>
            <th
              className="px-2 py-2 text-center font-bold text-gray-700 border cursor-pointer hover:bg-gray-100 text-base"
              onClick={() => handleSort('ng_name')}
            >
              NG위치{getSortIcon('ng_name')}
            </th>
            <th
              className="px-2 py-2 text-center font-bold text-gray-700 border whitespace-nowrap cursor-pointer hover:bg-gray-100 text-base"
              onClick={() => handleSort('occurrence_time')}
            >
              발생(배출)시간{getSortIcon('occurrence_time')}
            </th>
            <th
              className="px-2 py-2 text-center font-bold text-gray-700 border cursor-pointer hover:bg-gray-100 text-base"
              onClick={() => handleSort('detonator_id')}
            >
              뇌관ID{getSortIcon('detonator_id')}
            </th>
            <th
              className="px-2 py-2 text-center font-bold text-gray-700 border whitespace-nowrap cursor-pointer hover:bg-gray-100 text-base"
              onClick={() => handleSort('winding_unit_index')}
            >
              권취기/인텍스번호{getSortIcon('winding_unit_index')}
            </th>
            <th
              className="px-2 py-2 text-center font-bold text-gray-700 border whitespace-nowrap cursor-pointer hover:bg-gray-100 text-base"
              onClick={() => handleSort('cavity')}
            >
              사출 CAVITY{getSortIcon('cavity')}
            </th>
            <th
              className="px-2 py-2 text-center font-bold text-gray-700 border whitespace-nowrap cursor-pointer hover:bg-gray-100 text-base"
              onClick={() => handleSort('tray_info')}
            >
              트레이번호(각선조립/뇌관조립){getSortIcon('tray_info')}
            </th>
          </tr>
        </thead>
        <tbody>
          {sortedData.map((item, index) => {
            const isAlert = alertList.includes(item.ng_name)
            return (
              <tr key={index} className="hover:bg-gray-50">
                <td
                  className="px-2 py-2 border text-center font-bold text-gray-500"
                  style={{ backgroundColor: item.background_color }}
                >
                  {formatNGCategory(item.ng_category)}
                </td>
                <td className="px-2 py-2 border text-center whitespace-nowrap font-bold text-gray-500">
                  {formatValue(item.product_code)}/{formatValue(item.recipe_name)}
                </td>
                <td
                  className="px-2 py-2 border font-bold text-gray-500"
                  style={{
                    fontWeight: isAlert ? 'bold' : 'bold'
                  }}
                >
                  {item.ng_name}
                </td>
                <td className="px-2 py-2 border text-center whitespace-nowrap font-bold text-gray-500">
                  {formatValue(item.occurrence_time)}
                </td>
                <td className="px-2 py-2 border text-center font-bold text-gray-500">{formatValue(item.detonator_id)}</td>
                <td className="px-2 py-2 border text-center font-bold text-gray-500">{formatValue(item.winding_unit_index)}</td>
                <td className="px-2 py-2 border text-center font-bold text-gray-500">{formatValue(item.cavity)}</td>
                <td className="px-2 py-2 border text-center font-bold text-gray-500">{formatValue(item.tray_info)}</td>
              </tr>
            )
          })}
        </tbody>
      </table>
      </div>
    </div>
  )
}

export default NGHistoryTable
