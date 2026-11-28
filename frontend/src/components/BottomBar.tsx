import { ArrowLeftRight, Plus, Search } from 'lucide-react'

interface Props {
  onAdd: () => void
  onSearch: () => void
  onTransfer: () => void
  searchActive: boolean
}

export default function BottomBar({ onAdd, onSearch, onTransfer, searchActive }: Props) {
  return (
    <div
      className="fixed bottom-0 left-0 right-0 z-30 glass border-t border-gray-100 flex items-center gap-2 px-4 py-3"
      style={{ paddingBottom: 'max(env(safe-area-inset-bottom), 12px)' }}
    >
      {/* Search */}
      <button
        onClick={onSearch}
        className={`flex items-center gap-2 px-3 py-3 rounded-xl text-sm font-medium transition-all duration-200 touch-manipulation flex-1 ${
          searchActive
            ? 'bg-[#FFF1E6] text-[#FF8C42] ring-1 ring-[#FF8C42]/30'
            : 'bg-gray-100 text-gray-500 hover:bg-gray-200'
        }`}
      >
        <Search size={18} />
        <span>Rechercher…</span>
      </button>

      {/* Transfer */}
      <button
        onClick={onTransfer}
        className="flex items-center gap-1.5 px-3.5 py-3 rounded-xl bg-gray-100 text-gray-600 text-sm font-medium hover:bg-gray-200 active:scale-95 transition-all duration-150 touch-manipulation flex-shrink-0"
      >
        <ArrowLeftRight size={17} />
        <span>Transfert</span>
      </button>

      {/* Add */}
      <button
        onClick={onAdd}
        className="flex items-center gap-1.5 px-3.5 py-3 rounded-xl bg-gradient-to-r from-[#FF8C42] to-[#FF6B1A] text-white text-sm font-semibold shadow-md shadow-[#FF8C42]/30 hover:opacity-90 active:scale-95 transition-all duration-150 touch-manipulation flex-shrink-0"
      >
        <Plus size={19} strokeWidth={2.5} />
        <span>Ajouter</span>
      </button>
    </div>
  )
}
