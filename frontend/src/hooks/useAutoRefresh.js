import { useEffect, useRef } from 'react'

/**
 * 자동 새로고침 훅
 * @param {Function} callback - 실행할 콜백 함수
 * @param {number} interval - 새로고침 간격 (밀리초)
 */
export const useAutoRefresh = (callback, interval = 60000) => {
  const savedCallback = useRef()

  useEffect(() => {
    savedCallback.current = callback
  }, [callback])

  useEffect(() => {
    const tick = () => {
      savedCallback.current()
    }

    if (interval !== null) {
      const id = setInterval(tick, interval)
      return () => clearInterval(id)
    }
  }, [interval])
}
