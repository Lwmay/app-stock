import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useRef, useState } from 'react'
import { getCategories } from '../lib/api'
import { getStock } from '../lib/offlineApi'
import type { StockItem } from '../types'
import QuantityDialog from './QuantityDialog'

interface Props {
  isAdmin: boolean
  onEdit: (name: string) => void
  searchQuery: string
}

export default function GlobalView({ isAdmin, onEdit, searchQuery }: Props) {
  const queryClient = useQueryClient()
  const [categoryFilter, setCategoryFilter] = useState<string | null>(null)
  const [quantityItem, setQuantityItem] = useState<StockItem | null>(null)
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const longPressTriggered = useRef(false)

  const { data: categories = [] } = useQuery({
    queryKey: ['categories'],
    queryFn: () => getCategories().then((r) => r.data as string[]),
  })

  const { data, isLoading } = useQuery({
    queryKey: ['stock', 'all'],
    queryFn: () => getStock().then((r) => r.data as StockItem[]),
  })

  const filtered = data?.filter((it) => {
    const matchSearch = !searchQuery || it.name.toLowerCase().includes(searchQuery.toLowerCase())
    const matchCategory = !categoryFilter || it.category === categoryFilter
    return matchSearch && matchCategory
  })

  const startPress = (name: string) => {
    longPressTriggered.current = false
    timerRef.current = setTimeout(() => {
      longPressTriggered.current = true
      timerRef.current = null
      if (isAdmin) onEdit(name)
    }, 500)
  }
  const cancelPress = () => {
    if (timerRef.current) { clearTimeout(timerRef.current); timerRef.current = null }
  }

  if (isLoading) {
    return (
      <div className="flex justify-center items-center h-64">
        <div className="w-9 h-9 border-[3px] border-[#FF8C42]/30 border-t-[#FF8C42] rounded-full animate-spin" />
      </div>
    )
  }

  return (
    <>
      {/* Category filter */}
      <div className="px-4 py-3">
        <select
          value={categoryFilter ?? ''}
          onChange={(e) => setCategoryFilter(e.target.value || null)}
          className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl text-[14px] text-[#2D2A32] focus:outline-none focus:border-[#FF8C42] focus:ring-2 focus:ring-[#FF8C42]/20 transition-all appearance-none"
        >
          <option value="">Toutes les catégories</option>
          {categories.map((cat) => (
            <option key={cat} value={cat}>{cat}</option>
          ))}
        </select>
      </div>

      <div className="bg-white border-y border-gray-100 shadow-sm">
        <table className="w-full text-sm border-collapse">
          <thead>
            <tr className="bg-gradient-to-r from-[#FFF1E6] to-[#FFFDF9] border-b border-orange-100">
              <th className="text-left px-4 py-3 text-xs font-semibold text-gray-400 uppercase tracking-wider">Article</th>
              <th className="text-center py-3 text-xs font-semibold text-gray-400 uppercase tracking-wider w-16">Cave</th>
              <th className="text-center py-3 text-xs font-semibold text-gray-400 uppercase tracking-wider w-16">Cuisine</th>
              <th className="text-center py-3 text-xs font-semibold text-gray-400 uppercase tracking-wider w-16">Total</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-50">
            {filtered?.map((item) => (
              <tr
                key={item.name}
                className="hover:bg-[#FFFDF9] transition-colors select-none cursor-pointer"
                onMouseDown={() => startPress(item.name)}
                onMouseUp={cancelPress}
                onMouseLeave={cancelPress}
                onTouchStart={() => startPress(item.name)}
                onTouchEnd={cancelPress}
                onTouchMove={cancelPress}
                onClick={() => {
                  if (!longPressTriggered.current) setQuantityItem(item)
                  longPressTriggered.current = false
                }}
              >
                <td className="px-4 py-3">
                  <span className="font-medium text-[14px] text-[#2D2A32]">{item.name}</span>
                </td>
                <td className="py-3 text-center w-16 text-[14px] text-gray-600">{item.cave}</td>
                <td className="py-3 text-center w-16 text-[14px] text-gray-600">{item.cuisine}</td>
                <td className="py-3 text-center w-16 text-[15px] font-bold text-[#2D2A32]">{item.total}</td>
              </tr>
            ))}
          </tbody>
        </table>

        {!filtered?.length && (
          <div className="text-center py-12 text-gray-400 text-sm">
            {searchQuery ? `Aucun résultat pour « ${searchQuery} »` : 'Aucun article'}
          </div>
        )}
      </div>

      {quantityItem && (
        <QuantityDialog
          item={quantityItem}
          onClose={() => setQuantityItem(null)}
          onSuccess={() => {
            setQuantityItem(null)
            void queryClient.invalidateQueries({ queryKey: ['stock'] })
          }}
        />
      )}
    </>
  )
}
