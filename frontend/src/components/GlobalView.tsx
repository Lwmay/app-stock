import { useQuery, useQueryClient } from '@tanstack/react-query'
import { Pencil, Trash2 } from 'lucide-react'
import { deleteItem, getStock } from '../lib/api'
import type { StockItem } from '../types'

interface Props {
  isAdmin: boolean
  onEdit: (name: string) => void
}

const CATEGORY_PILL: Record<string, string> = {
  Boisson: 'bg-blue-50 text-blue-600',
  Pâtisserie: 'bg-pink-50 text-pink-600',
  Entretien: 'bg-emerald-50 text-emerald-600',
  Hygiène: 'bg-purple-50 text-purple-600',
  Autre: 'bg-gray-100 text-gray-500',
}

export default function GlobalView({ isAdmin, onEdit }: Props) {
  const queryClient = useQueryClient()

  const { data, isLoading } = useQuery({
    queryKey: ['stock', 'all'],
    queryFn: () => getStock().then((r) => r.data as StockItem[]),
  })

  const handleDelete = async (name: string) => {
    if (!confirm(`Supprimer "${name}" définitivement ?`)) return
    await deleteItem(name)
    void queryClient.invalidateQueries({ queryKey: ['stock'] })
  }

  if (isLoading) {
    return (
      <div className="flex justify-center items-center h-64">
        <div className="w-9 h-9 border-[3px] border-[#FF8C42]/30 border-t-[#FF8C42] rounded-full animate-spin" />
      </div>
    )
  }

  return (
    <div className="px-4 py-4 max-w-4xl mx-auto">
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
        {/* Header row */}
        <div className="grid grid-cols-[1fr_auto_auto_auto] sm:grid-cols-[1fr_140px_auto_auto_auto] bg-gradient-to-r from-[#FFF1E6] to-[#FFFDF9] border-b border-orange-100 px-4 py-3 gap-2">
          <span className="text-xs font-semibold text-gray-400 uppercase tracking-wider">Article</span>
          <span className="text-xs font-semibold text-gray-400 uppercase tracking-wider hidden sm:block">Catégorie</span>
          <span className="text-xs font-semibold text-gray-400 uppercase tracking-wider text-center w-12">Cave</span>
          <span className="text-xs font-semibold text-gray-400 uppercase tracking-wider text-center w-16">Cuisine</span>
          <span className="text-xs font-semibold text-gray-400 uppercase tracking-wider text-center w-12">Total</span>
        </div>

        {/* Rows */}
        <div className="divide-y divide-gray-50">
          {data?.map((item) => (
            <div
              key={item.name}
              className="grid grid-cols-[1fr_auto_auto_auto] sm:grid-cols-[1fr_140px_auto_auto_auto] items-center px-4 py-3 gap-2 hover:bg-[#FFFDF9] transition-colors duration-100"
            >
              <div className="flex flex-col min-w-0">
                <span className="font-medium text-[14px] text-[#2D2A32] truncate">{item.name}</span>
                <span
                  className={`mt-0.5 text-[11px] px-2 py-0.5 rounded-full font-medium w-fit sm:hidden ${
                    CATEGORY_PILL[item.category] ?? CATEGORY_PILL['Autre']
                  }`}
                >
                  {item.category}
                </span>
              </div>

              <div className="hidden sm:block">
                <span
                  className={`text-[11px] px-2 py-0.5 rounded-full font-medium ${
                    CATEGORY_PILL[item.category] ?? CATEGORY_PILL['Autre']
                  }`}
                >
                  {item.category}
                </span>
              </div>

              <span className="w-12 text-center text-[14px] font-medium text-gray-600">{item.cave}</span>
              <span className="w-16 text-center text-[14px] font-medium text-gray-600">{item.cuisine}</span>
              <div className="flex items-center justify-end gap-1 w-20">
                <span className="text-[14px] font-bold text-[#2D2A32] mr-1">{item.total}</span>
                {isAdmin && (
                  <>
                    <button
                      onClick={() => onEdit(item.name)}
                      className="w-7 h-7 flex items-center justify-center rounded-lg text-gray-300 hover:text-[#FF8C42] hover:bg-[#FFF1E6] transition-all duration-150"
                      aria-label={`Éditer ${item.name}`}
                    >
                      <Pencil size={13} />
                    </button>
                    <button
                      onClick={() => void handleDelete(item.name)}
                      className="w-7 h-7 flex items-center justify-center rounded-lg text-gray-300 hover:text-red-500 hover:bg-red-50 transition-all duration-150"
                      aria-label={`Supprimer ${item.name}`}
                    >
                      <Trash2 size={13} />
                    </button>
                  </>
                )}
              </div>
            </div>
          ))}
        </div>

        {!data?.length && (
          <div className="text-center py-12 text-gray-400 text-sm">Aucun article</div>
        )}
      </div>
    </div>
  )
}
