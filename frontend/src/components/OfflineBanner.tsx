import { CloudOff, RefreshCw, Wifi } from 'lucide-react'

interface Props {
  isOnline: boolean
  pendingCount: number
  syncing: boolean
}

export default function OfflineBanner({ isOnline, pendingCount, syncing }: Props) {
  if (isOnline && pendingCount === 0 && !syncing) return null

  if (syncing) {
    return (
      <div className="flex items-center justify-center gap-2 px-4 py-2 bg-blue-500 text-white text-[13px] font-medium">
        <RefreshCw size={14} className="animate-spin" />
        Synchronisation en cours…
      </div>
    )
  }

  if (isOnline && pendingCount > 0) {
    return (
      <div className="flex items-center justify-center gap-2 px-4 py-2 bg-amber-500 text-white text-[13px] font-medium">
        <Wifi size={14} />
        {pendingCount} modification{pendingCount > 1 ? 's' : ''} en attente de sync
      </div>
    )
  }

  return (
    <div className="flex items-center justify-center gap-2 px-4 py-2 bg-gray-700 text-white text-[13px] font-medium">
      <CloudOff size={14} />
      Hors ligne — modifications sauvegardées localement
      {pendingCount > 0 && ` (${pendingCount} en attente)`}
    </div>
  )
}
