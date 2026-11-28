import { useQuery } from '@tanstack/react-query'
import { X } from 'lucide-react'
import { type FormEvent, useEffect, useState } from 'react'
import { getCategories, getItems, updateItem } from '../lib/api'
import type { Item } from '../types'

interface Props {
  itemName: string
  onClose: () => void
  onSuccess: () => void
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="space-y-1.5">
      <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wide">
        {label}
      </label>
      {children}
    </div>
  )
}

const inputCls =
  'w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl text-[#2D2A32] placeholder-gray-400 focus:outline-none focus:bg-white focus:border-[#FF8C42] focus:ring-2 focus:ring-[#FF8C42]/20 transition-all duration-200 text-[14px]'

export default function EditDialog({ itemName, onClose, onSuccess }: Props) {
  const { data: categories = [] } = useQuery({
    queryKey: ['categories'],
    queryFn: () => getCategories().then((r) => r.data as string[]),
  })

  const [category, setCategory] = useState('')
  const [reorder, setReorder] = useState(2)
  const [warning, setWarning] = useState(5)
  const [loading, setLoading] = useState(false)
  const [fetching, setFetching] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    getItems()
      .then((r) => {
        const item = (r.data as Item[]).find((i) => i.name === itemName)
        if (item) {
          setCategory(item.category)
          setReorder(item.reorder_threshold)
          setWarning(item.warning_threshold)
        }
      })
      .finally(() => setFetching(false))
  }, [itemName])

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      await updateItem(itemName, {
        category,
        reorder_threshold: reorder,
        warning_threshold: warning,
      })
      onSuccess()
    } catch (err: unknown) {
      const detail =
        (err as { response?: { data?: { detail?: string } } }).response?.data?.detail
      setError(detail ?? 'Une erreur est survenue.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/40 backdrop-blur-[2px] p-0 sm:p-4">
      <div className="w-full sm:max-w-md bg-white rounded-t-2xl sm:rounded-2xl shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100">
          <div>
            <h2 className="text-[17px] font-semibold text-[#2D2A32]">Modifier l'article</h2>
            <p className="text-sm text-[#FF8C42] font-medium mt-0.5 truncate max-w-[220px]">
              {itemName}
            </p>
          </div>
          <button
            onClick={onClose}
            className="w-9 h-9 flex items-center justify-center rounded-xl hover:bg-gray-100 text-gray-400 transition-colors duration-150"
          >
            <X size={19} />
          </button>
        </div>

        {fetching ? (
          <div className="flex justify-center py-14">
            <div className="w-9 h-9 border-[3px] border-[#FF8C42]/30 border-t-[#FF8C42] rounded-full animate-spin" />
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="p-5 space-y-4">
            {error && (
              <div className="bg-red-50 border border-red-100 text-red-600 text-sm rounded-xl px-4 py-3">
                {error}
              </div>
            )}

            <Field label="Catégorie">
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className={`${inputCls} appearance-none`}
              >
                {categories.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </Field>

            <div className="grid grid-cols-2 gap-3">
              <Field label="Seuil racheter">
                <input
                  type="number"
                  min={0}
                  value={reorder}
                  onChange={(e) => setReorder(Number(e.target.value))}
                  className={inputCls}
                />
              </Field>
              <Field label="Seuil alerte">
                <input
                  type="number"
                  min={0}
                  value={warning}
                  onChange={(e) => setWarning(Number(e.target.value))}
                  className={inputCls}
                />
              </Field>
            </div>

            <div className="flex gap-3 pt-2 pb-safe">
              <button
                type="button"
                onClick={onClose}
                className="flex-1 py-3.5 border border-gray-200 rounded-xl text-[14px] font-medium text-gray-600 hover:bg-gray-50 transition-colors duration-150"
              >
                Annuler
              </button>
              <button
                type="submit"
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
          </form>
        )}
      </div>
    </div>
  )
}
