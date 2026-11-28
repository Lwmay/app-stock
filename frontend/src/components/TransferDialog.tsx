import { useQuery } from '@tanstack/react-query'
import { ArrowDown, ChevronDown, X } from 'lucide-react'
import { type FormEvent, useRef, useState } from 'react'
import { getItems, updateStockDelta } from '../lib/api'
import type { Item } from '../types'

interface Props {
  onClose: () => void
  onSuccess: () => void
}

const LOC_LABEL: Record<string, string> = { Cave: '🏠 Cave', Cuisine: '🍴 Cuisine' }

export default function TransferDialog({ onClose, onSuccess }: Props) {
  const [itemName, setItemName] = useState('')
  const [search, setSearch] = useState('')
  const [showDropdown, setShowDropdown] = useState(false)
  const [from, setFrom] = useState<'Cave' | 'Cuisine'>('Cave')
  const [quantity, setQuantity] = useState(1)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const inputRef = useRef<HTMLInputElement>(null)

  const to = from === 'Cave' ? 'Cuisine' : 'Cave'

  const { data: items } = useQuery({
    queryKey: ['items'],
    queryFn: () => getItems().then((r) => r.data as Item[]),
  })

  const filtered = items?.filter((it) =>
    it.name.toLowerCase().includes(search.toLowerCase()),
  )

  const selectItem = (name: string) => {
    setItemName(name)
    setSearch(name)
    setShowDropdown(false)
  }

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    if (!itemName || quantity <= 0) return
    setError('')
    setLoading(true)
    try {
      await updateStockDelta(itemName, from, -quantity)
      await updateStockDelta(itemName, to, quantity)
      onSuccess()
    } catch (err: unknown) {
      const detail =
        (err as { response?: { data?: { detail?: string } } }).response?.data?.detail
      setError(detail ?? 'Erreur lors du transfert')
    } finally {
      setLoading(false)
    }
  }

  const fieldLabel = 'block text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1.5'
  const inputCls =
    'w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl text-[#2D2A32] placeholder-gray-400 focus:outline-none focus:bg-white focus:border-[#FF8C42] focus:ring-2 focus:ring-[#FF8C42]/20 transition-all text-[14px]'

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/40 backdrop-blur-[2px] p-0 sm:p-4">
      <div className="w-full sm:max-w-md bg-white rounded-t-2xl sm:rounded-2xl shadow-2xl">

        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 bg-gradient-to-br from-[#FF8C42] to-[#FF6B1A] rounded-lg flex items-center justify-center">
              <ArrowDown size={16} className="text-white" />
            </div>
            <h2 className="text-[17px] font-semibold text-[#2D2A32]">Transfert de stock</h2>
          </div>
          <button onClick={onClose} className="w-9 h-9 flex items-center justify-center rounded-xl hover:bg-gray-100 text-gray-400 transition-colors">
            <X size={19} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-5">
          {error && (
            <div className="bg-red-50 border border-red-100 text-red-600 text-sm rounded-xl px-4 py-3">{error}</div>
          )}

          {/* Article */}
          <div>
            <label className={fieldLabel}>Article</label>
            <div className="relative">
              <input
                ref={inputRef}
                type="text"
                placeholder="Rechercher un article…"
                value={search}
                onChange={(e) => { setSearch(e.target.value); setItemName(''); setShowDropdown(true) }}
                onFocus={() => setShowDropdown(true)}
                required
                autoComplete="off"
                className={inputCls + ' pr-10'}
              />
              <ChevronDown size={16} className="absolute right-3.5 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" />

              {showDropdown && filtered && filtered.length > 0 && (
                <>
                  <div className="fixed inset-0 z-10" onClick={() => setShowDropdown(false)} />
                  <ul className="absolute top-full left-0 right-0 mt-1 bg-white border border-gray-200 rounded-xl shadow-xl z-20 max-h-44 overflow-y-auto">
                    {filtered.map((it) => (
                      <li key={it.name}>
                        <button
                          type="button"
                          onMouseDown={() => selectItem(it.name)}
                          className="w-full text-left px-4 py-2.5 text-[14px] text-[#2D2A32] hover:bg-[#FFF1E6] hover:text-[#FF8C42] transition-colors first:rounded-t-xl last:rounded-b-xl flex items-center justify-between"
                        >
                          <span>{it.name}</span>
                          <span className="text-xs text-gray-400 ml-2">{it.category}</span>
                        </button>
                      </li>
                    ))}
                  </ul>
                </>
              )}
            </div>
          </div>

          {/* Direction */}
          <div>
            <label className={fieldLabel}>De (source)</label>
            <div className="flex gap-2">
              {(['Cave', 'Cuisine'] as const).map((loc) => (
                <button
                  key={loc}
                  type="button"
                  onClick={() => setFrom(loc)}
                  className={`flex-1 py-3 rounded-xl text-[14px] font-semibold border-2 transition-all duration-150 touch-manipulation ${
                    from === loc
                      ? 'bg-[#FF8C42] border-[#FF8C42] text-white shadow-sm shadow-[#FF8C42]/30'
                      : 'bg-gray-50 border-gray-200 text-gray-500 hover:border-gray-300'
                  }`}
                >
                  {LOC_LABEL[loc]}
                </button>
              ))}
            </div>

            <div className="flex justify-center my-2">
              <div className="flex flex-col items-center gap-0.5 text-[#FF8C42]">
                <ArrowDown size={18} />
              </div>
            </div>

            <label className={fieldLabel}>Vers (destination)</label>
            <div className="py-3 px-4 rounded-xl bg-[#FFF1E6] border-2 border-dashed border-[#FFD4A8] text-[14px] font-semibold text-[#FF8C42] text-center">
              {LOC_LABEL[to]}
            </div>
          </div>

          {/* Quantity */}
          <div>
            <label className={fieldLabel}>Quantité</label>
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                className="w-14 h-14 flex-shrink-0 flex items-center justify-center rounded-xl bg-gray-100 text-gray-700 hover:bg-gray-200 active:scale-90 transition-all touch-manipulation text-2xl font-bold"
              >
                −
              </button>
              <input
                type="number"
                min={1}
                value={quantity}
                onChange={(e) => setQuantity(Math.max(1, Number(e.target.value)))}
                className="flex-1 min-w-0 text-center text-[26px] font-bold text-[#2D2A32] bg-gray-50 border border-gray-200 rounded-xl py-3 focus:outline-none focus:border-[#FF8C42] focus:ring-2 focus:ring-[#FF8C42]/20 transition-all"
              />
              <button
                type="button"
                onClick={() => setQuantity((q) => q + 1)}
                className="w-14 h-14 flex-shrink-0 flex items-center justify-center rounded-xl bg-[#FF8C42] text-white hover:bg-[#E6721C] active:scale-90 transition-all touch-manipulation text-2xl font-bold shadow-sm shadow-[#FF8C42]/30"
              >
                +
              </button>
            </div>
          </div>

          {/* Summary */}
          {itemName && (
            <div className="bg-[#FFF1E6] rounded-xl px-4 py-3 text-sm text-[#2D2A32] text-center">
              <strong>{quantity}</strong> × <strong>{itemName}</strong><br />
              <span className="text-[#FF8C42] font-medium">{LOC_LABEL[from]} → {LOC_LABEL[to]}</span>
            </div>
          )}

          <div className="flex gap-3 pb-safe">
            <button type="button" onClick={onClose} className="flex-1 py-3.5 border border-gray-200 rounded-xl text-[14px] font-medium text-gray-600 hover:bg-gray-50 transition-colors">
              Annuler
            </button>
            <button
              type="submit"
              disabled={loading || !itemName}
              className="flex-1 py-3.5 bg-gradient-to-r from-[#FF8C42] to-[#FF6B1A] rounded-xl text-[14px] font-semibold text-white hover:opacity-90 active:scale-[0.98] transition-all disabled:opacity-50 shadow-sm shadow-[#FF8C42]/30"
            >
              {loading ? (
                <span className="flex items-center justify-center gap-2">
                  <span className="w-4 h-4 border-2 border-white/40 border-t-white rounded-full animate-spin" />
                  Transfert…
                </span>
              ) : 'Transférer'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
