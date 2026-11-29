import { useEffect, useRef, useState } from 'react'
import { getPendingCount } from '../lib/offlineStore'
import { syncPendingOps } from '../lib/sync'

export function useOfflineSync(onSynced: () => void) {
  const [isOnline, setIsOnline] = useState(navigator.onLine)
  const [pendingCount, setPendingCount] = useState(0)
  const [syncing, setSyncing] = useState(false)
  const onSyncedRef = useRef(onSynced)
  onSyncedRef.current = onSynced

  const refreshCount = async () => {
    const count = await getPendingCount()
    setPendingCount(count)
  }

  useEffect(() => {
    void refreshCount()

    const handleOnline = async () => {
      setIsOnline(true)
      const count = await getPendingCount()
      if (count > 0) {
        setSyncing(true)
        try {
          await syncPendingOps()
          setPendingCount(0)
          onSyncedRef.current()
        } finally {
          setSyncing(false)
        }
      }
    }

    const handleOffline = () => {
      setIsOnline(false)
      void refreshCount()
    }

    const onlineWrapper = () => void handleOnline()
    window.addEventListener('online', onlineWrapper)
    window.addEventListener('offline', handleOffline)
    return () => {
      window.removeEventListener('online', onlineWrapper)
      window.removeEventListener('offline', handleOffline)
    }
  }, [])

  return { isOnline, pendingCount, syncing, refreshCount }
}
