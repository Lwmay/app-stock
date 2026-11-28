import { Eye, EyeOff, Lock, Package2, User } from 'lucide-react'
import { type FormEvent, useState } from 'react'
import { confirmReset, login, requestReset } from '../lib/api'

interface Props {
  onLogin: (token: string, username: string, is_admin: boolean) => void
}

type Mode = 'login' | 'reset-request' | 'reset-confirm'

function InputField({
  icon,
  type,
  placeholder,
  value,
  onChange,
  required = true,
  suffix,
}: {
  icon: React.ReactNode
  type: string
  placeholder: string
  value: string
  onChange: (v: string) => void
  required?: boolean
  suffix?: React.ReactNode
}) {
  return (
    <div className="relative group">
      <div className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400 group-focus-within:text-[#FF8C42] transition-colors duration-200">
        {icon}
      </div>
      <input
        type={type}
        placeholder={placeholder}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        required={required}
        className="w-full pl-11 pr-11 py-3.5 bg-gray-50 border border-gray-200 rounded-xl text-[#2D2A32] placeholder-gray-400 focus:outline-none focus:bg-white focus:border-[#FF8C42] focus:ring-2 focus:ring-[#FF8C42]/20 transition-all duration-200 text-[15px]"
      />
      {suffix && (
        <div className="absolute right-3.5 top-1/2 -translate-y-1/2">{suffix}</div>
      )}
    </div>
  )
}

function SubmitButton({ loading, label }: { loading: boolean; label: string }) {
  return (
    <button
      type="submit"
      disabled={loading}
      className="w-full py-3.5 bg-gradient-to-r from-[#FF8C42] to-[#FF6B1A] text-white font-semibold rounded-xl hover:from-[#FF7A2A] hover:to-[#E55C0A] active:scale-[0.98] transition-all duration-200 shadow-md hover:shadow-lg disabled:opacity-60 disabled:cursor-not-allowed text-[15px] tracking-wide"
    >
      {loading ? (
        <span className="flex items-center justify-center gap-2">
          <span className="w-4 h-4 border-2 border-white/40 border-t-white rounded-full animate-spin" />
          Chargement…
        </span>
      ) : (
        label
      )}
    </button>
  )
}

export default function LoginPage({ onLogin }: Props) {
  const [mode, setMode] = useState<Mode>('login')
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [showPass, setShowPass] = useState(false)
  const [resetUsername, setResetUsername] = useState('')
  const [code, setCode] = useState('')
  const [newPass, setNewPass] = useState('')
  const [error, setError] = useState('')
  const [info, setInfo] = useState('')
  const [loading, setLoading] = useState(false)

  const handleLogin = async (e: FormEvent) => {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      const res = await login(username, password)
      onLogin(res.data.access_token, res.data.username, res.data.is_admin)
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : ''
      const detail = (err as { response?: { data?: { detail?: string } } }).response?.data?.detail
      setError(detail ?? msg ?? 'Identifiants incorrects')
    } finally {
      setLoading(false)
    }
  }

  const handleResetRequest = async (e: FormEvent) => {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      await requestReset(resetUsername)
      setInfo('Code envoyé par email.')
      setMode('reset-confirm')
    } catch (err: unknown) {
      const detail = (err as { response?: { data?: { detail?: string } } }).response?.data?.detail
      setError(detail ?? 'Erreur')
    } finally {
      setLoading(false)
    }
  }

  const handleResetConfirm = async (e: FormEvent) => {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      const res = await confirmReset(resetUsername, code, newPass)
      onLogin(res.data.access_token, res.data.username, res.data.is_admin)
    } catch (err: unknown) {
      const detail = (err as { response?: { data?: { detail?: string } } }).response?.data?.detail
      setError(detail ?? 'Code invalide')
    } finally {
      setLoading(false)
    }
  }

  const switchMode = (m: Mode) => {
    setMode(m)
    setError('')
    setInfo('')
  }

  return (
    <div className="min-h-screen min-h-[100dvh] flex items-center justify-center p-4 overflow-hidden relative bg-[#FFFDF9]">
      {/* Decorative blobs */}
      <div className="absolute top-0 right-0 w-96 h-96 bg-[#FF8C42]/10 rounded-full blur-3xl -translate-y-1/2 translate-x-1/2 pointer-events-none" />
      <div className="absolute bottom-0 left-0 w-96 h-96 bg-[#FFB347]/10 rounded-full blur-3xl translate-y-1/2 -translate-x-1/2 pointer-events-none" />

      <div className="w-full max-w-sm relative">
        {/* Logo */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-16 h-16 bg-gradient-to-br from-[#FF8C42] to-[#FF6B1A] rounded-2xl shadow-lg shadow-[#FF8C42]/30 mb-4">
            <Package2 size={30} className="text-white" />
          </div>
          <h1 className="text-2xl font-bold text-[#2D2A32] tracking-tight">App-Stock</h1>
          <p className="text-sm text-gray-400 mt-1">Gestion de stock familial</p>
        </div>

        {/* Card */}
        <div className="bg-white/90 backdrop-blur-sm rounded-2xl shadow-xl shadow-black/8 border border-white/60 p-6">
          {mode === 'login' && (
            <form onSubmit={handleLogin} className="space-y-4">
              <h2 className="text-[17px] font-semibold text-[#2D2A32] mb-5">Connexion</h2>

              {error && (
                <div className="flex items-center gap-2 bg-red-50 border border-red-100 text-red-600 text-sm rounded-lg px-3 py-2.5">
                  <span className="text-red-400">⚠</span> {error}
                </div>
              )}

              <InputField
                icon={<User size={17} />}
                type="text"
                placeholder="Nom d'utilisateur"
                value={username}
                onChange={setUsername}
              />

              <InputField
                icon={<Lock size={17} />}
                type={showPass ? 'text' : 'password'}
                placeholder="Mot de passe"
                value={password}
                onChange={setPassword}
                suffix={
                  <button
                    type="button"
                    onClick={() => setShowPass(!showPass)}
                    className="text-gray-400 hover:text-[#2D2A32] transition-colors duration-150 p-1"
                  >
                    {showPass ? <EyeOff size={17} /> : <Eye size={17} />}
                  </button>
                }
              />

              <SubmitButton loading={loading} label="Se connecter" />

              <button
                type="button"
                onClick={() => switchMode('reset-request')}
                className="w-full text-sm text-gray-400 hover:text-[#FF8C42] transition-colors duration-150 py-1"
              >
                Mot de passe oublié ?
              </button>
            </form>
          )}

          {mode === 'reset-request' && (
            <form onSubmit={handleResetRequest} className="space-y-4">
              <div className="mb-5">
                <h2 className="text-[17px] font-semibold text-[#2D2A32]">Réinitialisation</h2>
                <p className="text-sm text-gray-400 mt-1">Entrez votre email pour recevoir un code</p>
              </div>

              {error && (
                <div className="bg-red-50 border border-red-100 text-red-600 text-sm rounded-lg px-3 py-2.5">
                  {error}
                </div>
              )}

              <InputField
                icon={<User size={17} />}
                type="text"
                placeholder="Nom d'utilisateur / Email"
                value={resetUsername}
                onChange={setResetUsername}
              />

              <SubmitButton loading={loading} label="Envoyer le code" />

              <button
                type="button"
                onClick={() => switchMode('login')}
                className="w-full text-sm text-gray-400 hover:text-[#2D2A32] transition-colors duration-150 py-1"
              >
                ← Retour
              </button>
            </form>
          )}

          {mode === 'reset-confirm' && (
            <form onSubmit={handleResetConfirm} className="space-y-4">
              <div className="mb-5">
                <h2 className="text-[17px] font-semibold text-[#2D2A32]">Nouveau mot de passe</h2>
                {info && <p className="text-sm text-green-600 mt-1">{info}</p>}
              </div>

              {error && (
                <div className="bg-red-50 border border-red-100 text-red-600 text-sm rounded-lg px-3 py-2.5">
                  {error}
                </div>
              )}

              <InputField
                icon={<Lock size={17} />}
                type="text"
                placeholder="Code reçu par email"
                value={code}
                onChange={setCode}
              />

              <InputField
                icon={<Lock size={17} />}
                type="password"
                placeholder="Nouveau mot de passe"
                value={newPass}
                onChange={setNewPass}
              />

              <SubmitButton loading={loading} label="Changer le mot de passe" />
            </form>
          )}
        </div>
      </div>
    </div>
  )
}
