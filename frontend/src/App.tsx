import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { useCallback, useState } from 'react'
import AddDialog from './components/AddDialog'
import BottomBar from './components/BottomBar'
import CategoriesDialog from './components/CategoriesDialog'
import EditDialog from './components/EditDialog'
import TransferDialog from './components/TransferDialog'
import GlobalView from './components/GlobalView'
import Header from './components/Header'
import LocationView from './components/LocationView'
import LoginPage from './components/LoginPage'
import OfflineBanner from './components/OfflineBanner'
import ReorderDialog from './components/ReorderDialog'
import SearchBar from './components/SearchBar'
import { useOfflineSync } from './hooks/useOfflineSync'
import type { View } from './types'

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      retry: 1,
      networkMode: 'offlineFirst',
    },
  },
})

interface Auth {
  token: string
  username: string
  is_admin: boolean
}

function getStoredAuth(): Auth | null {
  const token = localStorage.getItem('token')
  const username = localStorage.getItem('username')
  if (!token || !username) return null
  return { token, username, is_admin: localStorage.getItem('is_admin') === 'true' }
}

function AppInner() {
  const [auth, setAuth] = useState<Auth | null>(getStoredAuth)
  const [view, setView] = useState<View>('tout')
  const [showAdd, setShowAdd] = useState(false)
  const [editItem, setEditItem] = useState<string | null>(null)
  const [showReorder, setShowReorder] = useState(false)
  const [showTransfer, setShowTransfer] = useState(false)
  const [showCategories, setShowCategories] = useState(false)
  const [searchActive, setSearchActive] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')

  const handleSynced = useCallback(() => {
    void queryClient.invalidateQueries()
  }, [])

  const { isOnline, pendingCount, syncing } = useOfflineSync(handleSynced)

  const handleLogin = (token: string, username: string, is_admin: boolean) => {
    localStorage.setItem('token', token)
    localStorage.setItem('username', username)
    localStorage.setItem('is_admin', String(is_admin))
    setAuth({ token, username, is_admin })
  }

  const handleLogout = () => {
    localStorage.clear()
    queryClient.clear()
    setAuth(null)
  }

  if (!auth) {
    return <LoginPage onLogin={handleLogin} />
  }

  const closeAdd = () => setShowAdd(false)
  const closeEdit = () => setEditItem(null)
  const closeReorder = () => setShowReorder(false)

  const handleSearch = () => {
    setSearchActive(true)
  }
  const closeSearch = () => {
    setSearchActive(false)
    setSearchQuery('')
  }

  const onAddSuccess = () => {
    void queryClient.invalidateQueries()
    setShowAdd(false)
  }

  const onEditSuccess = () => {
    void queryClient.invalidateQueries()
    setEditItem(null)
  }

  return (
    <div className="min-h-screen bg-[#FFFDF9]">
      <OfflineBanner isOnline={isOnline} pendingCount={pendingCount} syncing={syncing} />
      <Header
        username={auth.username}
        isAdmin={auth.is_admin}
        view={view}
        onViewChange={(v) => { setView(v); closeSearch() }}
        onAddClick={() => setShowAdd(true)}
        onReorderClick={() => setShowReorder(true)}
        onCategoriesClick={() => setShowCategories(true)}
        onLogout={handleLogout}
      />

      {searchActive && (
        <SearchBar value={searchQuery} onChange={setSearchQuery} onClose={closeSearch} />
      )}

      <main className="pb-24">
        {view === 'cave' && (
          <LocationView location="Cave" isAdmin={auth.is_admin} onEdit={setEditItem} searchQuery={searchQuery} />
        )}
        {view === 'cuisine' && (
          <LocationView location="Cuisine" isAdmin={auth.is_admin} onEdit={setEditItem} searchQuery={searchQuery} />
        )}
        {view === 'tout' && (
          <GlobalView isAdmin={auth.is_admin} onEdit={setEditItem} searchQuery={searchQuery} />
        )}
      </main>

      <BottomBar
        onAdd={() => setShowAdd(true)}
        onSearch={handleSearch}
        onTransfer={() => setShowTransfer(true)}
        searchActive={searchActive}
      />

      {showAdd && <AddDialog onClose={closeAdd} onSuccess={onAddSuccess} />}
      {editItem && (
        <EditDialog itemName={editItem} onClose={closeEdit} onSuccess={onEditSuccess} />
      )}
      {showReorder && <ReorderDialog onClose={closeReorder} />}
      {showCategories && <CategoriesDialog onClose={() => setShowCategories(false)} />}
      {showTransfer && (
        <TransferDialog
          onClose={() => setShowTransfer(false)}
          onSuccess={() => { void queryClient.invalidateQueries(); setShowTransfer(false) }}
        />
      )}
    </div>
  )
}

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <AppInner />
    </QueryClientProvider>
  )
}
