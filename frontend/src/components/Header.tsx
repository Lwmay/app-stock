import { LogOut, Menu, Package2, Plus, ShoppingCart, Tag, Users, X } from 'lucide-react'
import { useRef, useState } from 'react'
import type { View } from '../types'

interface Props {
  username: string
  isAdmin: boolean
  view: View
  onViewChange: (v: View) => void
  onAddClick: () => void
  onReorderClick: () => void
  onCategoriesClick: () => void
  onLogout: () => void
}

const TABS: { key: View; label: string }[] = [
  { key: 'tout', label: 'Tout' },
  { key: 'cave', label: 'Cave' },
  { key: 'cuisine', label: 'Cuisine' },
]

export default function Header({
  username,
  isAdmin,
  view,
  onViewChange,
  onAddClick,
  onReorderClick,
  onCategoriesClick,
  onLogout,
}: Props) {
  const [menuOpen, setMenuOpen] = useState(false)
  const menuRef = useRef<HTMLDivElement>(null)

  const closeMenu = () => setMenuOpen(false)

  return (
    <header className="sticky top-0 z-40">
      <div
        className="bg-gradient-to-r from-[#FF8C42] to-[#FF6B1A]"
        style={{ paddingTop: 'env(safe-area-inset-top)' }}
      >
        {/* Title row */}
        <div className="flex items-center justify-between px-4 h-14">
          <div className="flex items-center gap-2">
            <Package2 size={20} className="text-white/90" />
            <span className="text-white font-bold text-[17px] tracking-tight">App-Stock</span>
          </div>

          <div className="relative" ref={menuRef}>
            <button
              onClick={() => setMenuOpen((o) => !o)}
              className="w-10 h-10 flex items-center justify-center rounded-full text-white hover:bg-white/20 active:bg-white/30 transition-colors duration-150 touch-manipulation"
              aria-label="Menu"
            >
              {menuOpen ? <X size={21} /> : <Menu size={21} />}
            </button>

            {menuOpen && (
              <>
                {/* backdrop */}
                <div
                  className="fixed inset-0 z-40"
                  onClick={closeMenu}
                  aria-hidden="true"
                />
                {/* dropdown */}
                <div className="absolute right-0 top-[calc(100%+8px)] w-60 bg-white rounded-2xl shadow-2xl shadow-black/10 border border-gray-100 overflow-hidden z-50 animate-in fade-in slide-in-from-top-2 duration-150">
                  {/* User info */}
                  <div className="px-4 py-3.5 bg-gradient-to-r from-[#FFF1E6] to-[#FFFDF9] border-b border-orange-100">
                    <p className="text-sm font-semibold text-[#2D2A32] truncate">{username}</p>
                    {isAdmin && (
                      <p className="text-xs text-[#FF8C42] font-medium mt-0.5">Administrateur</p>
                    )}
                  </div>

                  {/* Actions */}
                  <div className="py-1.5">
                    <MenuButton
                      icon={<Plus size={16} className="text-[#FF8C42]" />}
                      label="Nouvel article"
                      onClick={() => { onAddClick(); closeMenu() }}
                    />
                    <MenuButton
                      icon={<ShoppingCart size={16} className="text-[#FF8C42]" />}
                      label="À racheter"
                      onClick={() => { onReorderClick(); closeMenu() }}
                    />
                    {isAdmin && (
                      <MenuButton
                        icon={<Tag size={16} className="text-[#FF8C42]" />}
                        label="Catégories"
                        onClick={() => { onCategoriesClick(); closeMenu() }}
                      />
                    )}
                    {isAdmin && (
                      <MenuButton
                        icon={<Users size={16} className="text-[#FF8C42]" />}
                        label="Utilisateurs"
                        onClick={closeMenu}
                      />
                    )}
                  </div>

                  <div className="border-t border-gray-100 py-1.5">
                    <MenuButton
                      icon={<LogOut size={16} className="text-red-400" />}
                      label="Déconnexion"
                      onClick={() => { onLogout(); closeMenu() }}
                      danger
                    />
                  </div>
                </div>
              </>
            )}
          </div>
        </div>

        {/* Tabs */}
        <div className="flex">
          {TABS.map(({ key, label }) => (
            <button
              key={key}
              onClick={() => onViewChange(key)}
              className={`flex-1 py-2.5 text-[13px] font-medium transition-all duration-200 touch-manipulation relative ${
                view === key
                  ? 'text-white'
                  : 'text-white/60 hover:text-white/80'
              }`}
            >
              {label}
              {view === key && (
                <span className="absolute bottom-0 left-1/2 -translate-x-1/2 w-6 h-0.5 bg-white rounded-full" />
              )}
            </button>
          ))}
        </div>
      </div>
    </header>
  )
}

function MenuButton({
  icon,
  label,
  onClick,
  danger = false,
}: {
  icon: React.ReactNode
  label: string
  onClick: () => void
  danger?: boolean
}) {
  return (
    <button
      onClick={onClick}
      className={`w-full flex items-center gap-3 px-4 py-2.5 text-sm font-medium transition-colors duration-150 text-left touch-manipulation ${
        danger
          ? 'text-red-500 hover:bg-red-50'
          : 'text-[#2D2A32] hover:bg-[#FFF1E6]'
      }`}
    >
      {icon}
      {label}
    </button>
  )
}
