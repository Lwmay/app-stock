import { Home, Minus, Plus, Utensils, X } from 'lucide-react'
import { useState } from 'react'
import { setStockQuantity } from '../lib/offlineApi'
import type { StockItem } from '../types'

interface Props {
  item: StockItem
  onClose: () => void
  onSuccess: () => void
}

function QtyRow({
  icon,
  label,
  value,
  onChange,
}: {
  icon: React.ReactNode
  label: string
  value: number
  onChange: (v: number) => void
}) {
  return (
    <div className="flex items-center gap-2">
      <div className="flex items-center gap-1.5 w-[88px] flex-shrink-0">
        {icon}
        <span className="text-[14px] font-medium text-[#2D2A32]">{label}</span>
      </div>
      <button
        type="button"
        onClick={() => onChange(Math.max(0, value - 1))}
        className="w-10 h-10 flex-shrink-0 flex items-center justify-center rounded-xl bg-gray-100 text-gray-500 hover:bg-[#FFF1E6] hover:text-[#FF8C42] active:scale-90 transition-all duration-150 touch-manipulation"
      >
        <Minus size={18} strokeWidth={2.5} />
      </button>
      <input
        type="number"
        min={0}
        value={value}
        onChange={(e) => onChange(Math.max(0, Number(e.target.value)))}
        className="flex-1 min-w-0 w-0 text-center text-[18px] font-semibold text-[#2D2A32] border border-gray-200 rounded-xl py-2.5 bg-white focus:outline-none focus:border-[#FF8C42] focus:ring-2 focus:ring-[#FF8C42]/20 transition-all"
      />
      <button
        type="button"
        onClick={() => onChange(value + 1)}
        className="w-10 h-10 flex-shrink-0 flex items-center justify-center rounded-xl bg-[#FF8C42] text-white hover:bg-[#E6721C] active:scale-90 transition-all duration-150 touch-manipulation shadow-sm shadow-[#FF8C42]/30"
      >
        <Plus size={18} strokeWidth={2.5} />
      </button>
    </div>
  )
}

export default function QuantityDialog({ item, onClose, onSuccess }: Props) {
  const [cave, setCave] = useState(item.cave)
  const [cuisine, setCuisine] = useState(item.cuisine)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const handleSubmit = async () => {
    setError('')
    setLoading(true)
    try {
      await setStockQuantity(item.name, 'Cave', cave)
      await setStockQuantity(item.name, 'Cuisine', cuisine)
      onSuccess()
    } catch {
      setError('Une erreur est survenue.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/40 backdrop-blur-[2px] p-0 sm:p-4">
      <div className="w-full sm:max-w-md bg-white rounded-t-2xl sm:rounded-2xl shadow-2xl">
        <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100">
          <div>
            <h2 className="text-[17px] font-semibold text-[#2D2A32]">Modifier les quantités</h2>
            <p className="text-sm text-[#FF8C42] font-medium mt-0.5 truncate max-w-[220px]">
              {item.name}
            </p>
          </div>
          <button
            onClick={onClose}
            className="w-9 h-9 flex items-center justify-center rounded-xl hover:bg-gray-100 text-gray-400 transition-colors duration-150"
          >
            <X size={19} />
          </button>
        </div>

        <div className="p-5 space-y-4">
          {error && (
            <div className="bg-red-50 border border-red-100 text-red-600 text-sm rounded-xl px-4 py-3">
              {error}
            </div>
          )}

          <QtyRow
            icon={<Home size={16} className="text-gray-400" />}
            label="Cave"
            value={cave}
            onChange={setCave}
          />
          <QtyRow
            icon={<Utensils size={16} className="text-gray-400" />}
            label="Cuisine"
            value={cuisine}
            onChange={setCuisine}
          />

          <div className="flex gap-3 pt-2 pb-safe">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 py-3.5 border border-gray-200 rounded-xl text-[14px] font-medium text-gray-600 hover:bg-gray-50 transition-colors duration-150"
            >
              Annuler
            </button>
            <button
              type="button"
              onClick={() => void handleSubmit()}
              disabled={loading}
              className="flex-1 py-3.5 bg-gradient-to-r from-[#FF8C42] to-[#FF6B1A] rounded-xl text-[14px] font-semibold text-white hover:opacity-90 active:scale-[0.98] transition-all duration-150 disabled:opacity-50 shadow-sm shadow-[#FF8C42]/30"
            >
              {loading ? (
                <span className="flex items-center justify-center gap-2">
                  <span className="w-4 h-4 border-2 border-white/40 border-t-white rounded-full animate-spin" />
                  Sauvegarde…
                </span>
              ) : (
                'Enregistrer'
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
