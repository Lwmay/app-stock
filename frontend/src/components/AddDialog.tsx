import { X } from 'lucide-react'
import { type FormEvent, useState } from 'react'
import { addItem } from '../lib/api'

const CATEGORIES = ['Boisson', 'Pâtisserie', 'Entretien', 'Hygiène', 'Autre']

interface Props {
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

export default function AddDialog({ onClose, onSuccess }: Props) {
  const [name, setName] = useState('')
  const [category, setCategory] = useState('Autre')
  const [reorder, setReorder] = useState(2)
  const [warning, setWarning] = useState(5)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [similar, setSimilar] = useState<string | null>(null)

  const submit = async (force = false) => {
    if (!name.trim()) return
    setError('')
    setLoading(true)
    try {
      await addItem({
        name: name.trim(),
        category,
        reorder_threshold: reorder,
        warning_threshold: warning,
        force,
      })
      onSuccess()
    } catch (err: unknown) {
      const detail =
        (err as { response?: { data?: { detail?: string } } }).response?.data?.detail ?? ''
      if (detail.startsWith('exact:')) {
        setError(`"${detail.slice(6)}" existe déjà.`)
      } else if (detail.startsWith('similar:')) {
        setSimilar(detail.slice(8))
      } else {
        setError(detail || 'Une erreur est survenue.')
      }
    } finally {
      setLoading(false)
    }
  }

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault()
    void submit()
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/40 backdrop-blur-[2px] p-0 sm:p-4">
      <div className="w-full sm:max-w-md bg-white rounded-t-2xl sm:rounded-2xl shadow-2xl max-h-[90dvh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100 sticky top-0 bg-white z-10">
          <h2 className="text-[17px] font-semibold text-[#2D2A32]">Nouvel article</h2>
          <button
            onClick={onClose}
            className="w-9 h-9 flex items-center justify-center rounded-xl hover:bg-gray-100 text-gray-400 transition-colors duration-150"
          >
            <X size={19} />
          </button>
        </div>

        {/* Similar confirmation */}
        {similar ? (
          <div className="p-5 space-y-4">
            <div className="bg-amber-50 border border-amber-100 rounded-xl p-4">
              <p className="text-sm text-[#2D2A32]">
                Article similaire trouvé :{' '}
                <strong className="text-[#FF8C42]">"{similar}"</strong>
              </p>
              <p className="text-sm text-gray-500 mt-1">
                Créer "<strong>{name}</strong>" quand même ?
              </p>
            </div>
            <div className="flex gap-3">
              <button
                onClick={() => setSimilar(null)}
                className="flex-1 py-3 border border-gray-200 rounded-xl text-sm font-medium text-gray-600 hover:bg-gray-50 transition-colors duration-150"
              >
                Annuler
              </button>
              <button
                onClick={() => { setSimilar(null); void submit(true) }}
                className="flex-1 py-3 bg-gradient-to-r from-[#FF8C42] to-[#FF6B1A] rounded-xl text-sm font-semibold text-white hover:opacity-90 active:scale-[0.98] transition-all duration-150"
              >
                Créer quand même
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="p-5 space-y-4">
            {error && (
              <div className="bg-red-50 border border-red-100 text-red-600 text-sm rounded-xl px-4 py-3">
                {error}
              </div>
            )}

            <Field label="Nom de l'article">
              <input
                type="text"
                placeholder="Ex: Eau minérale 1.5L"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
                autoFocus
                className={inputCls}
              />
            </Field>

            <Field label="Catégorie">
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className={`${inputCls} appearance-none`}
              >
                {CATEGORIES.map((c) => (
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
                    Création…
                  </span>
                ) : (
                  'Créer'
                )}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  )
}
