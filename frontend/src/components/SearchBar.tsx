import { Search, X } from 'lucide-react'
import { useEffect, useRef } from 'react'

interface Props {
  value: string
  onChange: (v: string) => void
  onClose: () => void
}

export default function SearchBar({ value, onChange, onClose }: Props) {
  const ref = useRef<HTMLInputElement>(null)

  useEffect(() => {
    ref.current?.focus()
  }, [])

  return (
    <div className="bg-white border-b border-gray-100 px-4 py-2.5 flex items-center gap-2 shadow-sm">
      <Search size={17} className="text-[#FF8C42] flex-shrink-0" />
      <input
        ref={ref}
        type="search"
        placeholder="Rechercher un article…"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="flex-1 text-[15px] text-[#2D2A32] placeholder-gray-400 bg-transparent outline-none"
      />
      {value && (
        <button
          onClick={() => onChange('')}
          className="text-gray-400 hover:text-[#2D2A32] transition-colors p-1"
        >
          <X size={16} />
        </button>
      )}
      <button
        onClick={onClose}
        className="text-sm text-[#FF8C42] font-medium px-1 touch-manipulation"
      >
        Annuler
      </button>
    </div>
  )
}
