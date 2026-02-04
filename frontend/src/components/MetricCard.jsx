const MetricCard = ({ title, value, color = 'blue', compact = false }) => {
  const colorClasses = {
    blue: 'bg-blue-600',
    cyan: 'bg-cyan-500',
    green: 'bg-green-500',
    pink: 'bg-pink-500',
    purple: 'bg-purple-600',
    gray: 'bg-gray-100 text-gray-800'
  }

  const bgClass = colorClasses[color] || colorClasses.blue
  const textClass = color === 'gray' ? 'text-gray-800' : 'text-white'

  if (compact) {
    return (
      <div
        className={`${bgClass} ${textClass} rounded-lg p-2 shadow-sm
        flex flex-col items-center justify-center text-center`}
      >
        {/* Title */}
        <div className="text-lg font-semibold opacity-90 mb-2">
          {title}
        </div>

        {/* Value */}
        <div className="text-xl font-bold">
          {value}
        </div>
      </div>
    )
  }

  return (
    <div
      className={`${bgClass} ${textClass} rounded-lg p-6 shadow-sm
      flex flex-col items-center justify-center text-center`}
    >
      {/* Title */}
      <div className="text-xl font-semibold opacity-90 mb-4">
        {title}
      </div>

      {/* Value */}
      <div className="text-4xl font-bold">
        {value}
      </div>
    </div>
  )
}

export default MetricCard
