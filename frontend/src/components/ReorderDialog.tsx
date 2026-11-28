import { useQuery } from '@tanstack/react-query'
import { ShoppingCart, X } from 'lucide-react'
import { getReorderList } from '../lib/api'
import type { ReorderItem } from '../types'

interface Props {
  onClose: () => void
}

export default function ReorderDialog({ onClose }: Props) {
  const { data, isLoading } = useQuery({
    queryKey: ['reorder'],
    queryFn: () => getReorderList().then((r) => r.data as ReorderItem[]),
  })

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/40 backdrop-blur-[2px] p-0 sm:p-4">
      <div className="w-full sm:max-w-md bg-white rounded-t-2xl sm:rounded-2xl shadow-2xl flex flex-col max-h-[80dvh]">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100 flex-shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 bg-gradient-to-br from-[#FF8C42] to-[#FF6B1A] rounded-lg flex items-center justify-center">
              <ShoppingCart size={16} className="text-white" />
            </div>
            <h2 className="text-[17px] font-semibold text-[#2D2A32]">À racheter</h2>
            {data && data.length > 0 && (
              <span className="bg-red-100 text-red-600 text-xs font-bold px-2 py-0.5 rounded-full">
                {data.length}
              </span>
            )}
          </div>
          <button
            onClick={onClose}
            className="w-9 h-9 flex items-center justify-center rounded-xl hover:bg-gray-100 text-gray-400 transition-colors duration-150"
          >
            <X size={19} />
          </button>
        </div>

        {/* Body */}
        <div className="overflow-y-auto flex-1 pb-safe">
          {isLoading && (
            <div className="flex justify-center py-12">
              <div className="w-9 h-9 border-[3px] border-[#FF8C42]/30 border-t-[#FF8C42] rounded-full animate-spin" />
            </div>
          )}

          {!isLoading && (!data || data.length === 0) && (
            <div className="flex flex-col items-center justify-center py-14 gap-3">
              <div className="text-4xl">✅</div>
              <p className="text-[15px] font-medium text-[#2D2A32]">Tout est en stock !</p>
              <p className="text-sm text-gray-400">Aucun article sous le seuil de réapprovisionnement.</p>
            </div>
          )}

          {data && data.length > 0 && (
            <div className="divide-y divide-gray-50">
              {data.map((item) => (
                <div key={item.name} className="flex items-center gap-3 px-5 py-3.5">
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-[14px] text-[#2D2A32] truncate">{item.name}</p>
                    <p className="text-xs text-gray-400 mt-0.5">{item.category}</p>
                  </div>
                  <div className="text-right flex-shrink-0">
                    <div className="flex items-baseline gap-1">
                      <span className="text-[20px] font-bold text-red-500 tabular-nums">
                        {item.total}
                      </span>
                      <span className="text-xs text-gray-400">/ {item.reorder_threshold}</span>
                    </div>
                    <div className="text-xs text-gray-400 flex gap-2 justify-end mt-0.5">
                      <span>🏠 {item.cave}</span>
                      <span>🍳 {item.cuisine}</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
