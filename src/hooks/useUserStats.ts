import { useCallback, useMemo, useState } from 'react'
import {
  calculateStats,
  clearStoredStats,
  getStoredStats,
  recordStat,
  type StatRecord,
} from '../utils/stats'

export function useUserStats() {
  const [records, setRecords] = useState<StatRecord[]>(getStoredStats)

  const stats = useMemo(() => calculateStats(records), [records])

  const recordLloro = useCallback((text: string, dramaScore: number) => {
    const updated = recordStat(text, dramaScore)
    setRecords(updated)
  }, [])

  const clearStats = useCallback(() => {
    clearStoredStats()
    setRecords([])
  }, [])

  return {
    records,
    stats,
    recordLloro,
    clearStats,
  }
}

export default useUserStats
