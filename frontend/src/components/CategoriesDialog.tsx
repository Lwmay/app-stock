import { useQuery, useQueryClient } from '@tanstack/react-query'
import { Plus, Trash2, X } from 'lucide-react'
import { type FormEvent, useState } from 'react'
import { addCategory, deleteCategory, getCategories } from '../lib/api'

interface Props {
  onClose: () => void
}

export default function CategoriesDialog({ onClose }: Props) {
  const queryClient = useQueryClient()
  const [newName, setNewName] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const { data: categories = [] } = useQuery({
    queryKey: ['categories'],
    queryFn: () => getCategories().then((r) => r.data as string[]),
  })

  const handleAdd = async (e: FormEvent) => {
    e.preventDefault()
    if (!newName.trim()) return
    setError('')
    setLoading(true)
    try {
      await addCategory(newName.trim())
      setNewName('')
      void queryClient.invalidateQueries({ queryKey: ['categories'] })
    } catch (err: unknown) {
      const detail = (err as { response?: { data?: { detail?: string } } }).response?.data?.detail
      setError(detail || 'Erreur lors de la création')
    } finally {
      setLoading(false)
    }
  }

  const handleDelete = async (name: string) => {
    if (!confirm(`Supprimer la catégorie "${name}" ?\nLes articles conservent leur catégorie actuelle.`)) return
    setError('')
    try {
      await deleteCategory(name)
      void queryClient.invalidateQueries({ queryKey: ['categories'] })
    } catch (err: unknown) {
      const detail = (err as { response?: { data?: { detail?: string } } }).response?.data?.detail
      setError(detail || 'Erreur lors de la suppression')
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/40 backdrop-blur-[2px] p-0 sm:p-4">
      <div className="w-full sm:max-w-md bg-white rounded-t-2xl sm:rounded-2xl shadow-2xl max-h-[80dvh] flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100">
          <h2 className="text-[17px] font-semibold text-[#2D2A32]">Catégories</h2>
          <button onClick={onClose} className="w-9 h-9 flex items-center justify-center rounded-xl hover:bg-gray-100 text-gray-400 transition-colors">
            <X size={19} />
          </button>
        </div>

        {/* List */}
        <div className="flex-1 overflow-y-auto px-5 py-3 space-y-2">
          {categories.length === 0 && (
            <p className="text-center text-gray-400 text-sm py-6">Aucune catégorie</p>
          )}
          {categories.map((cat) => (
            <div key={cat} className="flex items-center justify-between px-4 py-3 bg-gray-50 rounded-xl">
              <span className="text-[14px] font-medium text-[#2D2A32]">{cat}</span>
              <button
                onClick={() => void handleDelete(cat)}
                className="w-8 h-8 flex items-center justify-center rounded-lg text-red-400 hover:bg-red-50 hover:text-red-500 transition-colors touch-manipulation"
              >
                <Trash2 size={15} />
              </button>
            </div>
          ))}
        </div>

        {/* Add form */}
        <div className="border-t border-gray-100 px-5 py-4" style={{ paddingBottom: 'max(env(safe-area-inset-bottom), 20px)' }}>
          {error && <p className="text-red-500 text-sm mb-3">{error}</p>}
          <form onSubmit={handleAdd} className="flex gap-2">
            <input
              type="text"
              placeholder="Nouvelle catégorie…"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              autoFocus
              className="flex-1 px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-[14px] text-[#2D2A32] placeholder-gray-400 focus:outline-none focus:border-[#FF8C42] focus:ring-2 focus:ring-[#FF8C42]/20 transition-all"
            />
            <button
              type="submit"
              disabled={loading || !newName.trim()}
              className="w-11 h-11 flex-shrink-0 flex items-center justify-center rounded-xl bg-[#FF8C42] text-white hover:bg-[#E6721C] transition-colors disabled:opacity-50 touch-manipulation"
            >
              <Plus size={20} />
            </button>
          </form>
        </div>
      </div>
    </div>
  )
}
