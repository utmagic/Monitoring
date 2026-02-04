const NGRankingTable = ({ data, showRatio = false, showAvgCycle = false, onRowClick, selectedNGName }) => {
  if (!data || data.length === 0) {
    return <div className="text-gray-500 text-center py-4">데이터가 없습니다</div>
  }

  const formatNGCategory = (value) => {
    if (value === null || value === undefined || value === '' || value === 'None') return ''
    return value
  }

  // 배경색에 따라 적절한 텍스트 색상 계산
  const getTextColor = (backgroundColor) => {
    if (!backgroundColor) return '#000000'

    // hex 색상을 RGB로 변환
    const hex = backgroundColor.replace('#', '')
    const r = parseInt(hex.substr(0, 2), 16)
    const g = parseInt(hex.substr(2, 2), 16)
    const b = parseInt(hex.substr(4, 2), 16)

    // 상대 휘도 계산 (WCAG 기준)
    const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255

    // 밝기에 따라 흰색 또는 검은색 반환
    return luminance > 0.5 ? '#000000' : '#FFFFFF'
  }

  return (
    <div className="overflow-auto max-h-96">
      <table className="w-full text-sm">
        <thead className="bg-gray-50 border-b border-gray-200 sticky top-0">
          <tr>
            <th className="px-2 py-2 text-center font-semibold text-gray-700 text-base">구분</th>
            <th className="px-3 py-2 text-left font-semibold text-gray-700 text-base">#</th>
            <th className="px-3 py-2 text-left font-semibold text-gray-700 text-base">NG위치</th>
            <th className="px-3 py-2 text-right font-semibold text-gray-700 text-base">NG수량</th>
            {showRatio && (
              <th className="px-3 py-2 text-right font-semibold text-gray-700 text-base">비율(%)</th>
            )}
            {showAvgCycle && (
              <th className="px-3 py-2 text-right font-semibold text-gray-700 text-base">평균 발생주기(분)</th>
            )}
          </tr>
        </thead>
        <tbody>
          {data.map((item, index) => {
            const isSelected = selectedNGName === item.ng_name
            const category = formatNGCategory(item.ng_category)
            const textColor = category === '공통' ? '#000000' : getTextColor(item.background_color)

            return (
              <tr
                key={index}
                className={`border-b border-gray-100 hover:bg-gray-50 ${onRowClick ? 'cursor-pointer' : ''} ${isSelected ? 'bg-blue-100' : ''}`}
                onClick={() => onRowClick && onRowClick(item.ng_name)}
              >
                <td
                  className="px-2 py-2 text-xs text-center font-semibold"
                  style={{
                    backgroundColor: item.background_color,
                    color: textColor
                  }}
                >
                  {category}
                </td>
                <td className="px-3 py-2 font-bold text-gray-600">{index + 1}</td>
                <td className={`px-3 py-2 font-bold text-gray-600 ${isSelected ? 'font-bold' : 'font-bold'}`}>{item.ng_name}</td>
                <td className="px-3 py-2 text-right font-bold text-gray-600">{item.ng_count}</td>
                {showRatio && (
                  <td className="px-3 py-2 text-right font-bold text-gray-600">{item.ratio}</td>
                )}
                {showAvgCycle && (
                  <td className="px-3 py-2 text-right font-bold text-gray-600">
                    {item.avg_cycle_minutes != null ? item.avg_cycle_minutes.toFixed(2) : '-'}
                  </td>
                )}
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}

export default NGRankingTable
