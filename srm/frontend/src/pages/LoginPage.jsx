import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Mail, Lock, EyeOff } from 'lucide-react'
import { useAuth } from '../contexts/AuthContext'
import { useNotifications } from '../contexts/NotificationContext'

export default function LoginPage() {
  const { login } = useAuth()
  const { notify } = useNotifications()
  const navigate = useNavigate()

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)

  const handleSubmit = async (e) => {
    e.preventDefault()
    setLoading(true)

    try {
      await login(email, password)

      notify({
        title: 'Connexion réussie',
        description: 'Bienvenue sur SRM-RSK',
        type: 'success',
      })

      navigate('/')
    } catch (err) {
      notify({
        title: 'Échec de connexion',
        description: err.message || 'Email ou mot de passe incorrect',
        type: 'error',
      })
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen flex" style={{ background: 'linear-gradient(135deg, #012B5B 0%, #001A3A 50%, #023764 100%)' }}>
      {/* Left panel - Branding */}
      <div className="hidden lg:flex lg:w-1/2 items-center justify-center p-12">
        <div className="max-w-md">
          <div className="mb-8">
            <img
              src="/logo.png"
              alt="SRM-RSK"
              className="h-14 object-contain mb-6 bg-white p-1"
              onError={(e) => { e.target.style.display = 'none' }}
            />
          </div>
          <h1 className="text-3xl font-bold text-white mb-4 leading-tight">
            SRM-RSK
          </h1>
          <p className="text-base text-gray-300 mb-8 leading-relaxed">
            Système de Gestion Intelligente de l'Énergie
          </p>
          <div className="space-y-3">
            {['Prévisions énergétiques par IA', 'Détection d\'anomalies en temps réel', 'Analyse cartographique avancée'].map((item, i) => (
              <div key={i} className="flex items-center gap-3">
                <div className="w-1.5 h-1.5 bg-apex-600 flex-shrink-0" />
                <span className="text-sm text-gray-300">{item}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Right panel - Login form */}
      <div className="flex-1 flex items-center justify-center p-8">
        <div className="w-full max-w-sm">
          {/* Mobile logo */}
          <div className="lg:hidden mb-8">
            <img
              src="/logo.png"
              alt="SRM-RSK"
              className="h-10 object-contain bg-white p-0.5"
              onError={(e) => { e.target.style.display = 'none' }}
            />
          </div>

          <div className="bg-white border border-oracle-border shadow-apex-lg p-8">
            <div className="mb-6">
              <h2 className="text-lg font-bold text-oracle-text">
                Connexion
              </h2>
              <p className="text-xs text-oracle-muted mt-1">
                Connectez-vous à votre compte SRM-RSK
              </p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block mb-1.5 text-xs font-bold text-oracle-text uppercase tracking-wider">
                  Adresse e-mail
                </label>
                <div className="relative">
                  <Mail size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-oracle-muted" />
                  <input
                    type="email"
                    placeholder="votre.email@exemple.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                    className="apex-input pl-9"
                  />
                </div>
              </div>

              <div>
                <label className="block mb-1.5 text-xs font-bold text-oracle-text uppercase tracking-wider">
                  Mot de passe
                </label>
                <div className="relative">
                  <Lock size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-oracle-muted" />
                  <input
                    type="password"
                    placeholder="••••••••"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                    className="apex-input pl-9 pr-9"
                  />
                  <EyeOff size={14} className="absolute right-3 top-1/2 -translate-y-1/2 text-oracle-muted cursor-pointer" />
                </div>
                <div className="mt-2 text-right">
                  <button
                    type="button"
                    className="text-xs font-medium text-apex-600 hover:text-apex-700 hover:underline"
                  >
                    Mot de passe oublié ?
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full apex-btn-primary py-2.5 text-sm font-bold uppercase tracking-wider disabled:opacity-60 disabled:cursor-not-allowed"
              >
                {loading ? (
                  <div className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
                ) : (
                  'Se connecter'
                )}
              </button>
            </form>
          </div>

          <p className="mt-4 text-center text-[11px] text-gray-400">
            © {new Date().getFullYear()} SRM-RSK — Intelligence Énergétique
          </p>
        </div>
      </div>
    </div>
  )
}
