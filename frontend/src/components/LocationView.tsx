import { useQuery, useQueryClient } from '@tanstack/react-query'
import { Minus, Package, Plus } from 'lucide-react'
import { useCallback } from 'react'
import { getLocationStock, updateStockDelta } from '../lib/api'
import type { Location, LocationStockItem } from '../types'

interface Props {
  location: Location
  isAdmin: boolean
  onEdit: (name: string) => void
}

const CATEGORY_PILL: Record<string, string> = {
  Boisson: 'bg-blue-50 text-blue-600 ring-1 ring-blue-100',
  Pâtisserie: 'bg-pink-50 text-pink-600 ring-1 ring-pink-100',
  Entretien: 'bg-emerald-50 text-emerald-600 ring-1 ring-emerald-100',
  Hygiène: 'bg-purple-50 text-purple-600 ring-1 ring-purple-100',
  Autre: 'bg-gray-100 text-gray-500 ring-1 ring-gray-200',
}

function StockNumber({ qty, reorder, warning }: { qty: number; reorder: number; warning: number }) {
  if (qty <= reorder)
    return <span className="text-[22px] font-bold tabular-nums text-red-500">{qty}</span>
  if (qty <= warning)
    return <span className="text-[22px] font-bold tabular-nums text-amber-500">{qty}</span>
  return <span className="text-[22px] font-bold tabular-nums text-emerald-600">{qty}</span>
}

function StatusDot({ qty, reorder, warning }: { qty: number; reorder: number; warning: number }) {
  if (qty <= reorder) return <span className="w-2 h-2 rounded-full bg-red-400 flex-shrink-0" />
  if (qty <= warning) return <span className="w-2 h-2 rounded-full bg-amber-400 flex-shrink-0" />
  return null
}

export default function LocationView({ location, isAdmin, onEdit }: Props) {
  const queryClient = useQueryClient()

  const { data, isLoading } = useQuery({
    queryKey: ['stock', location],
    queryFn: () => getLocationStock(location).then((r) => r.data as LocationStockItem[]),
  })

  const handleDelta = useCallback(
    async (name: string, delta: number) => {
      queryClient.setQueryData(
        ['stock', location],
        (old: LocationStockItem[] | undefined) =>
          old?.map((it) =>
            it.name === name ? { ...it, quantity: Math.max(0, it.quantity + delta) } : it,
          ),
      )
      try {
        await updateStockDelta(name, location, delta)
        void queryClient.invalidateQueries({ queryKey: ['stock'] })
      } catch {
        void queryClient.invalidateQueries({ queryKey: ['stock', location] })
      }
    },
    [location, queryClient],
  )

  if (isLoading) {
    return (
      <div className="flex justify-center items-center h-64">
        <div className="w-9 h-9 border-[3px] border-[#FF8C42]/30 border-t-[#FF8C42] rounded-full animate-spin" />
      </div>
    )
  }

  if (!data?.length) {
    return (
      <div className="flex flex-col items-center justify-center h-64 text-gray-300 gap-3">
        <Package size={52} strokeWidth={1.5} />
        <p className="text-sm text-gray-400">Aucun article dans cette zone</p>
      </div>
    )
  }

  return (
    <div className="px-4 py-4 space-y-2.5 max-w-2xl mx-auto">
      {data.map((item) => (
        <div
          key={item.name}
          className="group bg-white rounded-2xl border border-gray-100 shadow-sm hover:shadow-md hover:border-[#FFE4CC] transition-all duration-200 px-4 py-3.5 flex items-center gap-3"
        >
          {/* Status dot */}
          <StatusDot
            qty={item.quantity}
            reorder={item.reorder_threshold}
            warning={item.warning_threshold}
          />

          {/* Info */}
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <span
                className={`font-medium text-[15px] text-[#2D2A32] truncate ${
                  isAdmin ? 'cursor-pointer hover:text-[#FF8C42] transition-colors duration-150' : ''
                }`}
                onClick={() => isAdmin && onEdit(item.name)}
              >
                {item.name}
              </span>
              <span
                className={`text-[11px] px-2 py-0.5 rounded-full font-medium ${
                  CATEGORY_PILL[item.category] ?? CATEGORY_PILL['Autre']
                }`}
              >
                {item.category}
              </span>
            </div>
            {item.quantity <= item.reorder_threshold && (
              <p className="text-[11px] text-red-400 font-medium mt-0.5">À racheter</p>
            )}
          </div>

          {/* Controls */}
          <div className="flex items-center gap-2 flex-shrink-0">
            <button
              onClick={() => void handleDelta(item.name, -1)}
              className="w-11 h-11 flex items-center justify-center rounded-xl bg-gray-50 text-gray-500 hover:bg-[#FFF1E6] hover:text-[#FF8C42] active:scale-90 transition-all duration-150 touch-manipulation select-none"
              aria-label="Retirer 1"
            >
              <Minus size={19} strokeWidth={2.5} />
            </button>

            <div className="w-11 text-center">
              <StockNumber
                qty={item.quantity}
                reorder={item.reorder_threshold}
                warning={item.warning_threshold}
              />
            </div>

            <button
              onClick={() => void handleDelta(item.name, 1)}
              className="w-11 h-11 flex items-center justify-center rounded-xl bg-[#FF8C42] text-white hover:bg-[#E6721C] active:scale-90 transition-all duration-150 touch-manipulation select-none shadow-sm shadow-[#FF8C42]/30"
              aria-label="Ajouter 1"
            >
              <Plus size={19} strokeWidth={2.5} />
            </button>
          </div>
        </div>
      ))}
    </div>
  )
}
