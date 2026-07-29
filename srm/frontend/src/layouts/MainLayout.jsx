import { useState, useRef, useEffect } from 'react'
import { useNavigate, useLocation } from 'react-router-dom'
import {
  LayoutDashboard, BarChart3, AlertTriangle, Map,
  Activity, ChevronLeft, ChevronRight, Bell, LogOut, AlertCircle, Loader2, Play, Database,
  Timer, LineChart,
} from 'lucide-react'
import { useApp } from '../contexts/AppContext'
import { useAuth } from '../contexts/AuthContext'
import { useNotifications } from '../contexts/NotificationContext'
import { pipelineAPI } from '../api/endpoints'
import NotificationCenter from '../components/NotificationCenter'

const navItems = [
  { label: 'Dashboard', path: '/', icon: LayoutDashboard },
  { label: 'Clients IA', path: '/clients', icon: Activity },
  { label: 'Prévisions', path: '/previsions', icon: BarChart3 },
  { label: 'Anomalies', path: '/anomalies', icon: AlertTriangle },
  { label: 'Carte', path: '/carte', icon: Map },
]

function BrandMark() {
  const [broken, setBroken] = useState(false)

  return (
    <div className="relative shrink-0 w-10 h-10 flex items-center justify-center">
      {!broken ? (
        <img
          src="/logo.png"
          alt="SRM-RSK"
          onError={() => setBroken(true)}
          className="w-full h-full object-contain bg-white"
        />
      ) : (
        <div
          className="w-10 h-10 flex items-center justify-center text-white font-bold text-sm"
          style={{ background: '#012B5B' }}
        >
          SR
        </div>
      )}
    </div>
  )
}

function NotificationBell() {
  const [open, setOpen] = useState(false)
  const ref = useRef(null)
  const { unreadCount } = useNotifications()

  useEffect(() => {
    function handleClick(e) {
      if (ref.current && !ref.current.contains(e.target)) setOpen(false)
    }
    document.addEventListener('mousedown', handleClick)
    return () => document.removeEventListener('mousedown', handleClick)
  }, [])

  return (
    <div className="relative" ref={ref}>
      <button
        onClick={() => setOpen(o => !o)}
        aria-label="Notifications"
        className="relative w-8 h-8 flex items-center justify-center text-gray-300 hover:text-white hover:bg-white/10 transition-colors"
      >
        <Bell size={18} />
        {unreadCount > 0 && (
          <span className="absolute -top-0.5 -right-0.5 flex items-center justify-center min-w-[16px] h-[16px] text-[9px] font-bold text-white bg-oracle-red rounded-sm">
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        )}
      </button>
      <NotificationCenter open={open} onClose={() => setOpen(false)} />
    </div>
  )
}

function ProfileDropdown({ logout, navigate }) {
  const [open, setOpen] = useState(false)
  const ref = useRef(null)
  const { user } = useAuth()

  useEffect(() => {
    function handleClick(e) {
      if (ref.current && !ref.current.contains(e.target)) setOpen(false)
    }
    document.addEventListener('mousedown', handleClick)
    return () => document.removeEventListener('mousedown', handleClick)
  }, [])

  return (
    <div className="relative" ref={ref}>
      <button
        onClick={() => setOpen(!open)}
        className="flex items-center gap-2 px-2 py-1 hover:bg-white/10 transition-colors"
      >
        <div className="w-7 h-7 bg-apex-600 flex items-center justify-center text-white text-xs font-bold">
          {user?.name?.charAt(0).toUpperCase() || user?.email?.charAt(0).toUpperCase() || 'A'}
        </div>
        <ChevronRight size={12} className="text-gray-400 rotate-90" />
      </button>

      {open && (
        <div className="absolute right-0 top-full mt-1 w-52 bg-white border border-oracle-border shadow-apex-lg z-50">
          <div className="px-3 py-2 border-b border-oracle-border bg-oracle-lightgray">
            <p className="text-xs font-bold text-oracle-text truncate">{user?.name || 'Administrateur'}</p>
            <p className="text-[11px] text-oracle-muted truncate">{user?.email}</p>
          </div>
          <button
            onClick={() => { logout(); navigate('/sso/login'); setOpen(false) }}
            className="w-full flex items-center gap-2 px-3 py-2 text-sm text-oracle-red hover:bg-red-50 transition-colors"
          >
            <LogOut size={14} />
            Déconnexion
          </button>
        </div>
      )}
    </div>
  )
}

export default function MainLayout({ children }) {
  const navigate = useNavigate()
  const location = useLocation()
  const { state, fetchDashboard } = useApp()
  const { logout } = useAuth()
  const { notify } = useNotifications()
  const [drawerOpen, setDrawerOpen] = useState(true)
  const [bannerLoading, setBannerLoading] = useState(false)

  const currentPage = navItems.find((item) => item.path === location.pathname)
  const PageIcon = currentPage?.icon

  const handleLaunchFromBanner = async () => {
    setBannerLoading(true)
    try {
      const res = await pipelineAPI.launch()
      const pipelineId = res.data.pipeline_id
      notify({
        title: 'Pipeline lancé',
        description: `Pipeline #${pipelineId} lancé pour synchroniser les données CSV.`,
        type: 'info',
        important: true,
      })
      for (let i = 0; i < 180; i++) {
        await new Promise(r => setTimeout(r, 3000))
        try {
          const statusRes = await pipelineAPI.status(pipelineId)
          if (statusRes.data.status === 'completed') {
            notify({ title: 'Pipeline terminé', description: 'Les données ont été mises à jour.', type: 'success', important: true })
            fetchDashboard(true)
            return
          } else if (statusRes.data.status === 'failed') {
            notify({ title: 'Pipeline échoué', description: 'Consultez les logs pour plus de détails.', type: 'error', important: true })
            return
          }
        } catch { /* retry */ }
      }
      notify({ title: 'Pipeline expiré', description: "Délai d'attente dépassé.", type: 'warning', important: true })
    } catch (err) {
      const detail = err.response?.data?.detail || err.message || 'Erreur inconnue'
      notify({ title: 'Erreur pipeline', description: detail, type: 'error', important: true })
    } finally {
      setBannerLoading(false)
    }
  }

  return (
    <div className="flex min-h-screen bg-oracle-lightgray">
      {/* Sidebar - Oracle APEX Dark Navigation */}
      <aside
        className={`fixed top-0 left-0 z-50 h-full flex flex-col transition-all duration-200 ${
          drawerOpen ? 'w-56' : 'w-12'
        }`}
        style={{ background: '#001A3A' }}
      >
        {/* Brand */}
        <div className={`flex items-center h-12 shrink-0 px-3 transition-all ${drawerOpen ? 'justify-between' : 'justify-center'}`}>
          {drawerOpen && (
            <div className="flex items-center gap-2 overflow-hidden">
              <BrandMark />
              <div className="leading-tight min-w-0">
                <div className="text-xs font-bold text-white tracking-wide truncate">SRM-RSK</div>
                <div className="text-[9px] text-gray-400 uppercase tracking-widest">Intelligence</div>
              </div>
            </div>
          )}
          {!drawerOpen && <BrandMark />}
        </div>

        <div className="h-px bg-white/10 mx-2" />

        {/* Navigation */}
        <nav className="flex-1 py-2 space-y-0.5 overflow-y-auto">
          {navItems.map((item) => {
            const active = location.pathname === item.path
            return (
              <button
                key={item.path}
                onClick={() => navigate(item.path)}
                title={!drawerOpen ? item.label : undefined}
                className={`group relative w-full flex items-center gap-2.5 text-[13px] font-medium transition-colors ${
                  drawerOpen ? 'px-3 py-2' : 'py-2.5 justify-center'
                } ${
                  active
                    ? 'bg-apex-600/30 text-white border-l-3 border-apex-600'
                    : 'text-gray-400 hover:bg-white/5 hover:text-gray-200 border-l-3 border-transparent'
                }`}
              >
                <item.icon size={16} className="flex-shrink-0" />
                {drawerOpen && <span className="truncate">{item.label}</span>}
              </button>
            )
          })}
        </nav>

        {/* Toggle button */}
        <div className="p-2 border-t border-white/10">
          <button
            onClick={() => setDrawerOpen(d => !d)}
            className="w-full flex items-center justify-center py-1.5 text-gray-500 hover:text-gray-300 hover:bg-white/5 transition-colors"
          >
            {drawerOpen ? <ChevronLeft size={14} /> : <ChevronRight size={14} />}
          </button>
        </div>

      </aside>

      {/* Header Bar - Oracle APEX Dark Blue Toolbar */}
      <header
        className={`fixed top-0 right-0 z-40 h-12 flex items-center transition-all duration-200 ${
          drawerOpen ? 'left-56' : 'left-12'
        }`}
        style={{ background: '#012B5B' }}
      >
        <div className="flex items-center justify-between w-full px-4">
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2">
              {PageIcon && <PageIcon size={16} className="text-gray-300" />}
              <div>
                <h1 className="text-sm font-bold text-white">
                  {currentPage?.label || 'Tableau de bord'}
                </h1>
              </div>
            </div>
            <div className="h-4 w-px bg-white/20" />
            <span className="text-[11px] text-gray-400">SRM-RSK</span>
          </div>

          <div className="flex items-center gap-2">
            {state.pipelineRunning && (
              <div className="px-3 py-1 text-xs font-medium text-white bg-apex-600/50 flex items-center gap-1.5">
                <div className="w-1.5 h-1.5 bg-white rounded-full animate-pulse" />
                Pipeline en cours...
              </div>
            )}

            <NotificationBell />
            <ProfileDropdown logout={logout} navigate={navigate} />
          </div>
        </div>
      </header>

      {/* Data Outdated Banner */}
      {state.dataStatus?.is_outdated && (
        <div
          className={`fixed right-0 z-30 h-10 bg-amber-500 flex items-center transition-all duration-200 ${
            drawerOpen ? 'left-56' : 'left-12'
          }`}
          style={{ top: '48px' }}
        >
          <div className="flex items-center justify-between w-full px-4">
            <div className="flex items-center gap-2">
              <AlertCircle size={14} className="text-white shrink-0" />
              <p className="text-xs text-white font-medium">
                Données obsolètes — Le fichier CSV a été modifié mais le pipeline n'a pas été relancé.
              </p>
            </div>
            <button
              onClick={handleLaunchFromBanner}
              disabled={bannerLoading || state.pipelineRunning}
              className="inline-flex items-center gap-1.5 px-3 py-1 text-xs font-bold text-amber-700 bg-white border border-amber-600 hover:bg-amber-50 transition-colors disabled:opacity-60 disabled:cursor-wait"
            >
              {bannerLoading ? <Loader2 size={12} className="animate-spin" /> : <Play size={12} />}
              Relancer
            </button>
          </div>
        </div>
      )}

      {/* Main Content */}
      <main
        className={`flex-1 transition-all duration-200 ${drawerOpen ? 'ml-56' : 'ml-12'} bg-oracle-lightgray`}
        style={{
          paddingTop: state.dataStatus?.is_outdated ? '88px' : '48px',
        }}
      >
        <div className="p-5">{children}</div>
      </main>
    </div>
  )
}
